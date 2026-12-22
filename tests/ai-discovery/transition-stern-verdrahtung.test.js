// @ts-check
/**
 * Verdrahtung des Transition-Stern-Guards im echten `astro:build:done`-Hook (blitzsicht-ops#1477).
 *
 * Lauf: `node --test tests/ai-discovery/transition-stern-verdrahtung.test.js`
 *
 * Die Logik-Proben stehen in `src/integrations/ai-discovery/transition-stern-check.test.mjs`.
 * Hier zählt, ob `index.ts` die Funktion aufruft, ob sie Inline-<style> UND verlinkte
 * Stylesheets aus `dist/` liest, ob sie Seiten zählt und ob der Schalter sie abschaltet.
 * Die Regel im Testprojekt ist wörtlich die von gympanzen.com (22.12.2026).
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { renderer, schliessen } from '../blocks/_render-astro.js';

/** @type {string[]} */
const tempDirs = [];
const start = process.cwd();
after(async () => {
  process.chdir(start);
  for (const d of tempDirs) rmSync(d, { recursive: true, force: true });
  await schliessen();
});

const GYMPANZEN =
  '@media (prefers-reduced-motion:reduce){*,:before,:after{transition-duration:.001ms!important;animation-duration:.001ms!important}}';
const AUF_KLASSE = GYMPANZEN.replace('*,:before,:after', '.karte');

/** @param {string} kopf */
const seite = (kopf) =>
  `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>Test</title>${kopf}</head>` +
  '<body><main><p>Inhalt</p></main><footer><a href="tel:+49941123">0941 123</a></footer></body></html>';

const SITE_DATA = {
  name: 'Test',
  url: 'https://t.de',
  description: 'Test',
  tagline: 'T',
  leistungen: [],
  faqs: [],
  legal: { owner: 'Max Test', form: 'Einzelunternehmen', street: 'Str. 1', zip: '93047', city: 'Regensburg', country: 'DE', email: 'a@t.de', phone: '+49941123' },
  contact: { email: 'a@t.de', phone: '+49941123' },
  seo: { knowsAbout: [] },
  nav: { main: [] },
};

/**
 * @param {{ seiten: Record<string, string>, dateien?: Record<string, string>, optionen?: Record<string, unknown> }} fall
 */
async function lauf({ seiten, dateien = {}, optionen = {} }) {
  const r = await renderer();
  const { default: aiDiscovery } = await r.laden('src/integrations/ai-discovery/index.ts');
  const projekt = mkdtempSync(join(tmpdir(), 'cw-stern-verdrahtung-'));
  tempDirs.push(projekt);
  const dist = join(projekt, 'dist');
  for (const [pfad, inhalt] of Object.entries({ ...seiten, ...dateien })) {
    const ziel = join(dist, pfad);
    mkdirSync(join(ziel, '..'), { recursive: true });
    writeFileSync(ziel, inhalt);
  }
  /** @type {string[]} */
  const warnungen = [];
  /** @type {string[]} */
  const infos = [];
  /** @type {any} */
  const logger = {
    debug() {},
    info: (/** @type {unknown} */ m) => infos.push(String(m)),
    warn: (/** @type {unknown} */ m) => warnungen.push(String(m)),
    error: (/** @type {unknown} */ m) => warnungen.push(String(m)),
  };
  logger.fork = () => logger;
  const integ = aiDiscovery({ siteData: async () => SITE_DATA, ...optionen });
  let fehler = null;
  process.chdir(projekt);
  try {
    await integ.hooks['astro:build:done']({ dir: pathToFileURL(`${dist}/`), logger, pages: [], routes: [] });
  } catch (e) {
    fehler = /** @type {Error} */ (e).message;
  } finally {
    process.chdir(start);
  }
  // Die Folgezeilen (Risiko, Seitenliste) beginnen mit zwei Leerzeichen.
  const eigene = (/** @type {string[]} */ l) => {
    const i = l.findIndex((z) => z.startsWith('Transition-Stern:'));
    if (i < 0) return [];
    let j = i + 1;
    while (j < l.length && l[j].startsWith('  ')) j++;
    return l.slice(i, j);
  };
  return { warnungen: eigene(warnungen), infos: infos.filter((z) => z.startsWith('Transition-Stern:')), fehler };
}

test('Inline-<style>: meldet betroffene Seiten mit Zählwert, Build läuft weiter', async () => {
  const e = await lauf({
    seiten: {
      'index.html': seite(`<style>${GYMPANZEN}</style>`),
      'kontakt/index.html': seite(`<style>${GYMPANZEN}</style>`),
      'impressum/index.html': seite('<style>.x{color:red}</style>'),
    },
  });
  assert.match(e.warnungen[0] ?? '', /^Transition-Stern: 2 von 3 Seite\(n\) setzen `transition-duration` auf den Universalselektor/);
  assert.match(e.warnungen[0], /prefers-reduced-motion/);
  assert.ok(e.warnungen.some((w) => w.trim() === 'kontakt/index.html'), e.warnungen.join(' | '));
  assert.ok(!e.warnungen.some((w) => w.includes('impressum')), 'saubere Seite steht nicht in der Liste');
  assert.equal(e.fehler, null);
});

test('verlinktes Stylesheet aus dist/_astro wird gelesen', async () => {
  const e = await lauf({
    seiten: { 'index.html': seite('<link rel="stylesheet" href="/_astro/basis.abc.css">') },
    dateien: { '_astro/basis.abc.css': GYMPANZEN },
    // Verlinktes CSS ist render-blockend: der Perf-Linter würde vorher abbrechen.
    optionen: { strictInlineCss: false },
  });
  assert.equal(e.fehler, null);
  assert.match(e.warnungen[0] ?? '', /^Transition-Stern: 1 von 1 Seite/);
});

test('GEGENPROBE: dieselbe Regel auf einer Klasse meldet nicht, Häkchen mit Grundgesamtheit', async () => {
  const e = await lauf({
    seiten: {
      'index.html': seite(`<style>${AUF_KLASSE}</style>`),
      'kontakt/index.html': seite('<link rel="stylesheet" href="/_astro/b.css">'),
    },
    dateien: { '_astro/b.css': AUF_KLASSE },
    optionen: { strictInlineCss: false },
  });
  assert.deepEqual(e.warnungen, []);
  assert.match(e.infos[0] ?? '', /✓ .*\(2 Seite\(n\), 2 Stylesheet-Vorkommen geprüft\)/);
});

test('checkTransitionStern: false schaltet den Guard ab', async () => {
  const e = await lauf({ seiten: { 'index.html': seite(`<style>${GYMPANZEN}</style>`) }, optionen: { checkTransitionStern: false } });
  assert.deepEqual(e.warnungen, []);
  assert.deepEqual(e.infos, []);
});

test('ohne Stylesheet: übersprungen statt Häkchen', async () => {
  const e = await lauf({ seiten: { 'index.html': seite('') } });
  assert.deepEqual(e.warnungen, []);
  assert.match(e.infos[0] ?? '', /übersprungen/);
});

test('Review 2 von #322: verlinktes Stylesheet fehlt im Build → genannt, kein Häkchen', async () => {
  const e = await lauf({
    seiten: { 'index.html': seite('<style>.x{color:red}</style><link rel=stylesheet href=/_astro/fehlt.css>') },
    optionen: { strictInlineCss: false },
  });
  assert.equal(e.fehler, null);
  assert.match(e.warnungen[0] ?? '', /^Transition-Stern: 1 verlinkte\(s\) Stylesheet\(s\) nicht im Build gefunden, nicht geprüft: \/_astro\/fehlt\.css/);
  assert.ok(!e.infos.some((z) => z.includes('✓')), e.infos.join(' | '));
  assert.match(e.infos[0] ?? '', /1 Stylesheet\(s\) nicht lesbar/);
});

