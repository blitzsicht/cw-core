// @ts-check
/**
 * Rendert eine cw-core-Astro-Komponente unter `node --test` zu HTML.
 *
 * Weg: Vite-Dev-Server im Middleware-Modus mit Astros eigener Vite-Konfiguration
 * (`getViteConfig`, derselbe Weg, den Astro für Vitest vorsieht) lädt die `.astro`-Datei,
 * der Container-Renderer (`astro/container`) macht daraus einen String. Kein Vitest,
 * kein Build. Dauer ca. 1 s pro Testdatei.
 *
 * `vite` ist keine direkte Abhängigkeit von cw-core (pnpm strict), deshalb wird es über
 * das installierte `astro` aufgelöst.
 *
 * `normalize()` entfernt, was sich mit JEDER Quelltextänderung verschiebt, ohne das
 * ausgelieferte Markup zu betreffen: Dev-Annotationen (`data-astro-source-file/-loc`,
 * gibt es im Build nicht) und den Scope-Hash (`data-astro-cid-…`, wandert mit dem
 * Dateiinhalt) sowie den absoluten Checkout-Pfad im Skript-`src` (sonst hinge der
 * Vergleich am Worktree). Alles andere bleibt Byte für Byte stehen.
 */
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { getViteConfig } from 'astro/config';
import { experimental_AstroContainer } from 'astro/container';

const ROOT = resolve(import.meta.dirname, '../..');

/**
 * `@/…` ist in Kundenrepos deren `src/` (tsconfig `paths`); BaseLayout.astro importiert so
 * `@/styles/tokens.css` des Kunden. In cw-core gibt es die Datei nicht, der Container-Server
 * löste den Alias gar nicht auf (03.11.2026, Render von BaseLayout brach ab). Deshalb zeigt
 * `@/` im Test auf ein Kunden-Fixture; was es dort nicht gibt, fällt auf cw-core `src/` zurück.
 * @param {any} resolveCfg
 */
function mitKundenAlias(resolveCfg) {
  const kunde = resolve(ROOT, 'tests/blocks/fixtures/kunde-src');
  const eintraege = [
    { find: '@/styles/tokens.css', replacement: resolve(kunde, 'styles/tokens.css') },
    { find: /^@\//, replacement: `${resolve(ROOT, 'src')}/` },
  ];
  const alias = resolveCfg?.alias;
  const vorhanden = Array.isArray(alias) ? alias : Object.entries(alias ?? {}).map(([find, replacement]) => ({ find, replacement }));
  return { ...resolveCfg, alias: [...eintraege, ...vorhanden] };
}

/** @type {Promise<{ render: (datei: string, props?: Record<string, unknown>, site?: string) => Promise<string>, laden: (datei: string) => Promise<Record<string, any>>, close: () => Promise<void> }> | null} */
let instanz = null;

/**
 * Setzt `Astro.site`. Der Container-Renderer kennt die Angabe nicht (astro 5.18: `createManifest`
 * lässt `site` weg), im echten Build steht dort `site` aus astro.config.
 * @param {any} komponente @param {string} site
 */
function mitSite(komponente, site) {
  const huelle = (/** @type {any} */ result, /** @type {any[]} */ ...rest) => {
    const echt = result.createAstro;
    result.createAstro = (/** @type {any[]} */ ...a) => Object.defineProperty(echt(...a), 'site', { value: new URL(site) });
    return komponente(result, ...rest);
  };
  return Object.assign(huelle, komponente);
}

async function starten() {
  const astroReq = createRequire(createRequire(import.meta.url).resolve('astro/package.json'));
  const { createServer } = await import(pathToFileURL(astroReq.resolve('vite')).href);
  const inline = /** @type {any} */ ({ root: ROOT, logLevel: 'silent' });
  const cfg = await getViteConfig(inline, inline)({ mode: 'test', command: 'serve' });
  const server = await createServer({
    ...cfg,
    root: ROOT,
    logLevel: 'silent',
    resolve: mitKundenAlias(cfg.resolve),
    server: { middlewareMode: true, hmr: false, watch: null },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  const container = await experimental_AstroContainer.create();
  return {
    /**
     * @param {string} datei Pfad relativ zum Repo-Root, z. B. 'src/components/forms/ContactForm.astro'
     * @param {Record<string, unknown>} [props]
     * @param {string} [site] Wert für `Astro.site`, ohne Angabe `undefined`
     */
    async render(datei, props = {}, site) {
      const mod = await server.ssrLoadModule(resolve(ROOT, datei));
      return container.renderToString(site ? mitSite(mod.default, site) : mod.default, { props });
    },
    /**
     * Lädt ein Modul über denselben Vite-Server — für TypeScript mit endungslosen
     * Imports (z. B. `src/utils/analytics/auto-events.ts`), das `node --test` allein
     * nicht auflösen kann.
     * @param {string} datei Pfad relativ zum Repo-Root
     */
    laden: (datei) => server.ssrLoadModule(resolve(ROOT, datei)),
    close: () => server.close(),
  };
}

/** Ein Server pro Testdatei; `close()` im `after`-Hook aufrufen. */
export function renderer() {
  instanz ??= starten();
  return instanz;
}

export async function schliessen() {
  if (!instanz) return;
  const r = await instanz;
  instanz = null;
  await r.close();
}

/** @param {string} html */
export function normalize(html) {
  return html
    .replace(/\s+data-astro-source-(?:file|loc)="[^"]*"/g, '')
    .replace(/\s+data-astro-cid-[a-z0-9]+/g, '')
    // Footer gibt die cw-core-Version aus. Ohne Normalisierung bricht jeder
    // Versions-Bump die Schnappschüsse (v0.162.0: release/cw-core war rot, weil
    // die Fixture 0.160.0 enthielt und der Kopf schon auf 0.161.0 stand).
    .replace(/(cwCoreVersion = )"\d+\.\d+\.\d+[^"]*"/g, '$1"<VERSION>"')
    // Das Lade-Skript für Turnstile ist kein Markup. Sein Verhalten prüfen e2e/turnstile.spec.ts im
    // Browser und tests/utils/formular-absenden.test.js; in den Schnappschüssen steht derselbe Platzhalter.
    .replace(/<script>(?:(?!<\/script>)[\s\S])*?__cwTsLoad[\s\S]*?<\/script>/g, '<script><TURNSTILE-LADER></script>')
    .split(ROOT).join('<ROOT>');
}
