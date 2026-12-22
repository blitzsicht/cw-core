// @ts-check
/**
 * @cw/core/integrations/ai-discovery/motion-js-budget-check
 *
 * Build-time-Guard (Soft-Warn): ausgeliefertes JavaScript einer Seite, gzip, höchstens 15 KB.
 *
 * ## Auslöser (blitzsicht-ops#1474, 21.12.2026)
 *
 * Bewegung soll mit der eigenen Runtime laufen (Probe 2: Scroll-Geschichte, eigene Runtime ≈ 2 KB gegen
 * GSAP mit ScrollTrigger ≈ 45 KB). Ein Budget soll heute niemanden treffen und melden, wenn eine Bibliothek
 * dazukommt.
 *
 * ## Warum 15 KB und nicht 10 KB wie im Issue (Entscheidung 22.12.2026, umkehrbar über `maxMotionJsKb`)
 *
 * Das Issue leitete 10 KB aus einem Flottenmaximum von 6,2 KB ab. Diese Vormessung zählte nur Inline-Skripte
 * (Feld `inline_js_gzip_max_kb`). Mit Modulen und deren statischen Importen liegt das Maximum bei 10,9 KB
 * (zink-baeckerei /, 483 Seiten auf 22 Sites, 22.12.2026); 10 KB träfe heute 4 Seiten auf 3 Sites, die keine
 * Bewegungsbibliothek laden. 15 KB hält den Abstand, den das Issue vorsah (+3,8 KB über dem Maximum), und
 * GSAP (≈ 45 KB) warnt weiter, die eigene Motion-Runtime (≈ 2 KB) nicht.
 *
 * ## Was gezählt wird
 *
 * - Inline-`<script>` ohne `src`, außer Daten (`application/ld+json`, `application/json`, `importmap`,
 *   `speculationrules`, `text/template` …).
 * - Lokale `<script src>` (auch `type="module"`) und alles, was sie statisch importieren, rekursiv und je
 *   Datei einmal. Dynamische `import()` laden später und zählen nicht.
 * - Astro-Inseln (`<astro-island>`): `component-url`, `renderer-url` und `before-hydration-url` als eigene
 *   Einstiegsmodule samt statischer Importe, gleich welche `client:`-Direktive. Der Insel-Lader holt sie per
 *   `import()`, kein `<script>` nennt sie; ohne diese Zeile blieb GSAP in einer React-Insel unsichtbar (Review 2
 *   cw-core#329). `client:visible` lädt erst beim Scrollen und zählt trotzdem: im Zweifel zu viel gemessen.
 * - `<link rel="modulepreload">`: lädt beim Seitenaufruf mit, also gezählt (je Datei einmal, auch wenn ein
 *   Skript sie ebenfalls nennt).
 * - Gemessen wird so, wie übertragen wird: alle Inline-Skripte einer Seite zusammen als **ein** gzip-Strom
 *   (sie reisen im HTML-Dokument mit), jede externe Datei als eigener Strom (eigene Antwort). Leicht über
 *   der echten Übertragung (Brotli statt gzip, ohne HTML-Kontext), also auf der sicheren Seite.
 *   Nicht je Inline-Skript einzeln: Das verdoppelte den Wert (blitzsicht /websites/ 22.12.2026: 14 Skripte
 *   einzeln 8,3 KB, als ein Strom deutlich weniger), weil jedes Stück Header und kein gemeinsames Wörterbuch hat.
 *
 * ## Ausnahmen (begründet, getestet)
 *
 * - **Plausible** (`/js/script.js`, `plausible`): Messung, keine Bewegung; per Rewrite auf Vercel, oft gar
 *   nicht im `dist/`.
 * - **Turnstile** (`challenges.cloudflare.com`): Spamschutz, lädt cw-core erst bei Interaktion nach.
 * - **Cal-Embed** (`cal.com`): Terminbuchung des Kunden, fremdes Paket, nicht steuerbar.
 * Die Liste greift auch, wenn ein Kunde eine dieser Dateien lokal ausliefert. Die Muster sind an Host und
 * Dateipfad verankert, nicht an ein Wort im Namen: Ein eigener Chunk `TurnstileLazy.abc.js` oder cw-cores
 * `plausible-events` zählt mit, weil er Code der Seite bündeln kann (Review cw-core#329).
 *
 * ## Grenze: externe Skripte
 *
 * Fremde Hosts (z. B. GSAP vom CDN) liegen nicht im `dist/` und lassen sich zur Build-Zeit nicht messen.
 * Sie landen in `extern` und werden im Log genannt, statt still als 0 KB zu zählen. Ebenso lokale Pfade,
 * die im `dist/` fehlen (`fehlend`).
 *
 * ## Grenze: Importe per Muster
 *
 * `statischeImporte` liest den Code per regulärem Ausdruck, ohne Zeichenketten zu erkennen. Ein String mit
 * `import"./x.js"` darin würde als Import gelesen, wenn die Datei im `dist/` liegt; dann misst der Guard
 * mehr, nie weniger. Ein JS-Parser wäre dafür zu schwer (Review cw-core#329, bewusst nicht gebaut).
 *
 * @typedef {{ quelle: string, gzipBytes: number }} JsTeil
 * @typedef {{ gzipBytes: number, teile: JsTeil[], ausgenommen: string[], fehlend: string[], extern: string[] }} JsMessung
 */

import { gzipSync } from 'node:zlib';
import { elementeAusHtml, textVon } from './html-resources.js';

/** Schwelle in KB (gzip) je Seite. Herleitung im Modulkopf. */
export const MAX_JS_KB = 15;

/** Ausgenommene Skripte: Muster gegen `src` bzw. Importpfad. */
export const AUSNAHMEN = [
  { name: 'Plausible', muster: /plausible\.io\/|\/js\/(?:script|plausible)(?:\.[\w.-]+)?\.js$/i },
  { name: 'Turnstile', muster: /challenges\.cloudflare\.com|\/turnstile\/(?:v\d+\/)?api\.js$/i },
  { name: 'Cal-Embed', muster: /(?:^|\/\/|\.)cal\.com\b|\/embed\/embed\.js$/i },
];

/** Script-Typen, die kein ausführbares JavaScript sind. */
const KEIN_JS = /^(?:application\/(?:ld\+)?json|importmap|speculationrules|text\/(?:template|x-template|plain|html)|application\/x-template)$/i;

/** @param {string} pfad */
export function ausnahmeFuer(pfad) {
  return AUSNAHMEN.find((a) => a.muster.test(pfad))?.name ?? null;
}

/** @param {string} text */
export function gzipBytes(text) {
  return gzipSync(Buffer.from(String(text ?? ''), 'utf-8')).length;
}

/**
 * Statische Importe eines Moduls: `import … from "x"`, `import "x"`, `export … from "x"`.
 * @param {string} code
 * @returns {string[]}
 */
export function statischeImporte(code) {
  const ziele = new Set();
  const re = /(?:^|[;}\s])(?:import|export)\s*(?:[\w*{}\s,$]+?\s*from\s*)?["']([^"']+)["']/g;
  let m;
  while ((m = re.exec(String(code ?? ''))) !== null) ziele.add(m[1]);
  return [...ziele];
}

/**
 * Löst einen Importpfad gegen die Datei auf, aus der er kommt. Nur lokale Pfade; sonst `null`.
 * @param {string} ziel
 * @param {string} von  Pfad der importierenden Datei ab Web-Root, z. B. `/_astro/a.js`
 */
export function loesePfad(ziel, von) {
  if (/^(?:[a-z]+:)?\/\//i.test(ziel)) return null;
  if (ziel.startsWith('/')) return ziel.split(/[?#]/)[0];
  if (!ziel.startsWith('.')) return null;
  const basis = von.split('/').slice(0, -1);
  for (const teil of ziel.split(/[?#]/)[0].split('/')) {
    if (teil === '..') basis.pop();
    else if (teil !== '.') basis.push(teil);
  }
  return basis.join('/') || '/';
}

/**
 * JavaScript einer Seite messen.
 * @param {string} html
 * @param {(pfad: string) => string | null} lies  liest eine Datei ab Web-Root (`/_astro/x.js`), `null` wenn fehlt
 * @param {string} [seitenPfad='/index.html']  Pfad der Seite ab Web-Root, für relative `src` und relative
 *   Importe aus Inline-Modulen (der Browser löst beide gegen die Seite auf, nicht gegen die Wurzel)
 * @returns {JsMessung}
 */
export function seitenJs(html, lies, seitenPfad = '/index.html') {
  /** @type {JsTeil[]} */
  const teile = [];
  /** @type {string[]} */
  const ausgenommen = [];
  /** @type {string[]} */
  const fehlend = [];
  /** @type {string[]} */
  const extern = [];
  const gesehen = new Set();

  /** @param {string} pfad */
  const datei = (pfad) => {
    if (gesehen.has(pfad)) return;
    gesehen.add(pfad);
    const ausnahme = ausnahmeFuer(pfad);
    if (ausnahme) {
      ausgenommen.push(`${ausnahme}: ${pfad}`);
      return;
    }
    const code = lies(pfad);
    if (code === null) {
      fehlend.push(pfad);
      return;
    }
    teile.push({ quelle: pfad, gzipBytes: gzipBytes(code) });
    for (const ziel of statischeImporte(code)) {
      const naechster = loesePfad(ziel, pfad);
      if (naechster) datei(naechster);
    }
  };

  /** Ein Einstiegsmodul aus dem HTML (`<script src>`, Insel, modulepreload). @param {string} src */
  const einstieg = (src) => {
    const ausnahme = ausnahmeFuer(src);
    if (ausnahme) {
      ausgenommen.push(`${ausnahme}: ${src}`);
      return;
    }
    if (/^(?:[a-z][\w+.-]*:|\/\/)/i.test(src)) {
      extern.push(src);
      return;
    }
    const pfad = loesePfad(src.startsWith('/') ? src : `./${src}`, seitenPfad);
    if (pfad) datei(pfad);
  };

  /** @type {string[]} */
  const inline = [];
  for (const e of elementeAusHtml(html)) {
    if (e.ohneJs) continue;
    if (e.tag === 'astro-island') {
      for (const a of ['component-url', 'renderer-url', 'before-hydration-url']) {
        const url = (e.attrs[a] ?? '').trim();
        if (url) einstieg(url);
      }
      continue;
    }
    if (e.tag === 'link') {
      const href = (e.attrs.href ?? '').trim();
      if (href && /\bmodulepreload\b/i.test(e.attrs.rel ?? '')) einstieg(href);
      continue;
    }
    if (e.tag !== 'script') continue;
    if (KEIN_JS.test((e.attrs.type ?? '').trim())) continue;
    const src = e.attrs.src;
    if (src) {
      einstieg(src);
      continue;
    }
    const code = textVon(e.el);
    if (!code.trim()) continue;
    inline.push(code);
    for (const ziel of statischeImporte(code)) {
      const pfad = loesePfad(ziel, seitenPfad);
      if (pfad) datei(pfad);
    }
  }
  if (inline.length > 0) teile.unshift({ quelle: `inline ×${inline.length}`, gzipBytes: gzipBytes(inline.join('\n')) });
  return { gzipBytes: teile.reduce((s, t) => s + t.gzipBytes, 0), teile, ausgenommen, fehlend, extern };
}

/**
 * Seiten über dem Budget.
 * @param {{ seite: string, messung: JsMessung }[]} seiten
 * @param {number} [maxKb=MAX_JS_KB]
 * @returns {{ seite: string, kb: number, groesste: JsTeil[] }[]}
 */
export function ueberJsBudget(seiten, maxKb = MAX_JS_KB) {
  return (seiten ?? [])
    .filter((s) => s.messung.gzipBytes > maxKb * 1024)
    .map((s) => ({
      seite: s.seite,
      kb: Math.round((s.messung.gzipBytes / 1024) * 10) / 10,
      groesste: [...s.messung.teile].sort((a, b) => b.gzipBytes - a.gzipBytes).slice(0, 3),
    }));
}
