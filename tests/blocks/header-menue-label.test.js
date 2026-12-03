// @ts-check
/**
 * Header.astro — der Menüknopf sagt, was er tut, und zeigt offen ein × (v0.199.1).
 *
 * Lauf: `node --test tests/blocks/header-menue-label.test.js`
 *
 * ANLASS (Filialfinder-Plan Zink, U8, 03.12.2026): Das offene Menü hieß für Screenreader weiter
 * „Menü öffnen“, und der Knopf zeigte drei Striche. Nur `aria-expanded` wechselte.
 *
 * Geprüft wird das Verhalten, nicht der Wortlaut: Das Klick-Skript aus der Komponente läuft gegen
 * ein Mini-DOM (Knopf, Menü, MutationObserver) mit einem Platzhalter für `track`. Nur das × wird
 * am Quelltext geprüft.
 *
 * Gegenprobe: `HEADER_DATEI=<andere Header.astro> node --test tests/blocks/header-menue-label.test.js`
 * Gemessen am 03.12.2026: Mit dem Stand von v0.199.0 schlagen alle drei Tests fehl. Setzt der Klick
 * das Label selbst und fehlt der Observer, schlägt genau der Fenster-Umbau-Test fehl.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '../..');
const DATEI = process.env.HEADER_DATEI ?? resolve(ROOT, 'src/components/layout/Header.astro');
const QUELLE = readFileSync(DATEI, 'utf8');

/** Das gebündelte Klick-Skript (`<script>` ohne `is:inline`). */
const KLICK = [...QUELLE.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n');
/** Das Inline-Skript mit dem Fit- und Resize-Handler. */
const INLINE = [...QUELLE.matchAll(/<script is:inline>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n');
const CSS = [...QUELLE.replace(/<noscript>[\s\S]*?<\/noscript>/g, '').matchAll(/<style>([\s\S]*?)<\/style>/g)]
  .map((m) => m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');

/**
 * Knopf und Menü mit genau den Methoden, die das Skript benutzt, dazu ein MutationObserver,
 * der wie der echte erst im nächsten Microtask meldet und nur die beobachteten Attribute.
 */
function miniDom() {
  /** @type {Record<string, string>} */
  const attr = { 'aria-expanded': 'false', 'aria-label': 'Menü öffnen' };
  /** @type {Array<() => void>} */
  const klicks = [];
  /** @type {Array<{ fn: () => void, filter: string[] }>} */
  const beobachter = [];
  const toggle = {
    /** @param {string} k */
    getAttribute: (k) => attr[k] ?? null,
    /** @param {string} k @param {string} v */
    setAttribute: (k, v) => {
      attr[k] = v;
      for (const b of beobachter) if (b.filter.includes(k)) queueMicrotask(b.fn);
    },
    /** @param {string} typ @param {() => void} fn */
    addEventListener: (typ, fn) => { if (typ === 'click') klicks.push(fn); },
  };
  let offen = false;
  const nav = { classList: { toggle: () => (offen = !offen) } };
  const document = {
    /** @param {string} id */
    getElementById: (id) => (id === 'nav-toggle' ? toggle : id === 'main-nav' ? nav : null),
  };
  class MutationObserver {
    /** @param {() => void} fn */
    constructor(fn) { this.fn = fn; }
    /** @param {unknown} _ziel @param {{ attributeFilter?: string[] }} opt */
    observe(_ziel, opt) { beobachter.push({ fn: this.fn, filter: opt.attributeFilter ?? [] }); }
  }
  /** @type {string[]} */
  const getrackt = [];
  const code = KLICK.replace(/^\s*import\s+.*$/gm, '');
  new Function('document', 'track', 'MutationObserver', code)(document, (/** @type {string} */ e) => getrackt.push(e), MutationObserver);
  const ruhe = () => new Promise((r) => setTimeout(r, 0));
  return { attr, toggle, getrackt, ruhe, klick: () => klicks.forEach((fn) => fn()) };
}

test('Klick öffnet: Label „Menü schließen“, aria-expanded true; zweiter Klick setzt zurück', async () => {
  const { attr, getrackt, ruhe, klick } = miniDom();

  klick();
  await ruhe();
  assert.equal(attr['aria-expanded'], 'true');
  assert.equal(attr['aria-label'], 'Menü schließen');
  assert.deepEqual(getrackt, ['Mobile Nav Open'], 'Öffnen wird weiter gezählt');

  klick();
  await ruhe();
  assert.equal(attr['aria-expanded'], 'false');
  assert.equal(attr['aria-label'], 'Menü öffnen');
  assert.deepEqual(getrackt, ['Mobile Nav Open'], 'Schließen zählt nicht');
});

test('Fenster-Umbau schließt das Menü: Label geht mit auf „Menü öffnen“', async () => {
  // Der Resize-Handler im Inline-Skript setzt nur aria-expanded zurück. Das muss er weiter tun,
  // sonst modelliert der Rest dieses Tests nichts Echtes.
  assert.match(INLINE, /setAttribute\('aria-expanded',\s*'false'\)/, 'Resize-Handler nicht gefunden');
  const { attr, toggle, ruhe, klick } = miniDom();
  klick();
  await ruhe();
  assert.equal(attr['aria-label'], 'Menü schließen');
  toggle.setAttribute('aria-expanded', 'false'); // genau das, was der Resize-Handler tut
  await ruhe();
  assert.equal(attr['aria-label'], 'Menü öffnen', 'nach dem Drehen hieße der Knopf sonst „Menü schließen“ bei zuem Menü');
});

test('Offenes Menü zeigt ein ×: obere und untere Linie gedreht, mittlere ausgeblendet', () => {
  const regel = (/** @type {number} */ n) =>
    CSS.match(new RegExp(`#nav-toggle\\[aria-expanded="true"\\]\\s+span:nth-child\\(${n}\\)\\s*\\{([^}]*)\\}`))?.[1] ?? '';
  assert.match(regel(1), /rotate\(45deg\)/);
  assert.match(regel(2), /opacity:\s*0/);
  assert.match(regel(3), /rotate\(-45deg\)/);
});
