// @ts-check
// Abnahme für layout-regeln.mjs — läuft die Messfunktion in echtem Chromium gegen Mini-Seiten.
// Jede Probe kann rot werden, und zu jedem Befundtyp stehen Gegenfälle daneben, die NICHT melden
// dürfen: ein Guard, der nur anschlägt, ist so wertlos wie einer, der nie anschlägt.
//
//   pnpm test:regeln-logik        (≈ 10 s, braucht Chromium aus checks/node_modules)
//
// Aufbau:
//   1. Positivkontrolle: KAPUTT meldet alle vier Typen, HEIL (samt jeder Ausnahme) nichts.
//   2. Fälle je Befundtyp (Tabelle unten), mit dem echten Fund von blitzsicht.com als erstem Fall.
//   3. Sabotage mit DISJUNKTEN Fehlermengen: HEIL, je eine Sache kaputt gemacht — es darf genau
//      der betroffene Typ anschlagen, alle anderen schweigen. Ein Guard, der bei jeder
//      Sabotage alles meldet, unterscheidet nichts.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { layoutRegeln, anzahlBefunde, befundZeilen, KAPUTT, HEIL } from './layout-regeln.mjs';

/** @type {import('@playwright/test').Browser} */
let browser;
/** @type {import('@playwright/test').Page} */
let page;

before(async () => {
  browser = await chromium.launch();
  page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
});
after(async () => {
  await browser?.close();
});

/** @param {string} html */
async function messe(html) {
  await page.setContent(html);
  return page.evaluate(layoutRegeln);
}

const LANG = 'Dieser Absatz ist absichtlich länger als hundertzehn Zeichen, damit die Regel ihn überhaupt anfasst und die Breite zählt, nicht die Länge.';
/** Seite mit 1100 px breitem Container; `inhalt` kommt hinein. */
const seite = (/** @type {string} */ inhalt, /** @type {string} */ css = '') => `<!doctype html><html><head><meta charset="utf-8"><style>
  body { margin: 0; font: 16px/24px sans-serif; }
  .c { width: 1100px; margin: 0 auto; }
  h2 { font-size: 36px; margin: 0 0 16px; } p { margin: 0 0 16px; }
  .g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; } .k { background: #eee; padding: 16px; }
  ${css}
</style></head><body><main><div class="c">${inhalt}</div></main></body></html>`;

test('Positivkontrolle: KAPUTT meldet alle vier Typen', async () => {
  const b = await messe(KAPUTT);
  assert.equal(b.leads.length, 1, `Lead: ${JSON.stringify(b.leads)}`);
  assert.equal(b.h2.length, 1, `H2: ${JSON.stringify(b.h2)}`);
  assert.equal(b.kachelreihen.length, 1, `Kacheln: ${JSON.stringify(b.kachelreihen)}`);
  assert.equal(b.figuren.length, 1, `Figur: ${JSON.stringify(b.figuren)}`);
});

test('Gegenprobe: HEIL samt allen Ausnahmen meldet nichts', async () => {
  const b = await messe(HEIL);
  assert.deepEqual(befundZeilen(b), []);
});

/**
 * @typedef {{ was: string, html: string, css?: string, erwartet: number }} Fall
 * @type {Record<'leads' | 'h2' | 'kachelreihen' | 'figuren', Fall[]>}
 */
const FAELLE = {
  leads: [
    // Der echte Fund: `.sw__lead { max-width: 60ch }` unter ganzbreiter H2 (blitzsicht.com /diagnose, 620 von 1104 px).
    { was: 'Befund: 60ch unter ganzbreiter H2 (blitzsicht /diagnose)', html: `<h2>Titel</h2><p class="l">${LANG}</p>`, css: '.l{max-width:60ch}', erwartet: 1 },
    { was: 'Gegenfall: 48rem-Lesespalte (70 %, bewusst gesetzte Lesebreite auf Inhaltsseiten; Flottenscan 09.12.2026)', html: `<p class="l">${LANG}</p>`, css: '.l{max-width:48rem}', erwartet: 0 },
    { was: 'Befund: 44rem-Deckel', html: `<p class="l">${LANG}</p>`, css: '.l{max-width:44rem}', erwartet: 1 },
    { was: 'Gegenfall: volle Breite', html: `<p>${LANG}</p>`, erwartet: 0 },
    { was: 'Gegenfall: zentriert (text-align)', html: `<p class="l">${LANG}</p>`, css: '.l{max-width:60ch;text-align:center}', erwartet: 0 },
    { was: 'Gegenfall: margin-inline auto', html: `<p class="l">${LANG}</p>`, css: '.l{max-width:60ch;margin-inline:auto}', erwartet: 0 },
    { was: 'Gegenfall: zentrierte Lesespalte (Wrapper mit margin auto, Text linksbündig darin)', html: `<div style="width:720px;margin-inline:auto"><p>${LANG}</p></div>`, erwartet: 0 },
    { was: 'Befund: linksbündige Spalte im selben Container (kein Zentrieren)', html: `<div style="width:600px"><p>${LANG}</p></div>`, erwartet: 1 },
    { was: 'Gegenfall: Text neben Bild (Flex-Zeile)', html: `<div style="display:flex;gap:24px"><div style="width:400px;height:100px;background:#ccc"></div><p class="l">${LANG}</p></div>`, css: '.l{max-width:60ch}', erwartet: 0 },
    { was: 'Gegenfall: Text neben Siegel (Grid 2fr/1fr)', html: `<div style="display:grid;grid-template-columns:2fr 1fr;gap:24px"><p class="l">${LANG}</p><div style="height:100px;background:#ccc"></div></div>`, css: '.l{max-width:60ch}', erwartet: 0 },
    { was: 'Gegenfall: kürzer als 110 Zeichen', html: '<p class="l">Kurzer Satz, der nicht gemeint ist.</p>', css: '.l{max-width:20ch}', erwartet: 0 },
    { was: 'Gegenfall: im Hero', html: `<section class="hero"><p class="l">${LANG}</p></section>`, css: '.l{max-width:30ch}', erwartet: 0 },
    { was: 'Gegenfall: im Artikel (bewusste Zeilenlänge)', html: `<article><p class="l">${LANG}</p></article>`, css: '.l{max-width:60ch}', erwartet: 0 },
    { was: 'Gegenfall: data-zeilenlaenge am Vorfahren', html: `<div data-zeilenlaenge="bewusst"><p class="l">${LANG}</p></div>`, css: '.l{max-width:60ch}', erwartet: 0 },
    { was: 'Gegenfall: in der Karte (Raster mit drei Spalten)', html: `<div class="g"><div class="k"><p>${LANG}</p></div><div class="k">b</div><div class="k">c</div></div>`, erwartet: 0 },
    { was: 'Gegenfall: Container unter 600 px (mobil)', html: `<div style="width:420px"><p class="l">${LANG}</p></div>`, css: '.l{max-width:20ch}', erwartet: 0 },
  ],
  h2: [
    { was: 'Befund: 36 / 36 / 28 px', html: '<h2>a</h2><h2>b</h2><h2 style="font-size:28px">c</h2>', erwartet: 1 },
    { was: 'Befund: zwei Ausreißer', html: '<h2>a</h2><h2>b</h2><h2>c</h2><h2 style="font-size:30px">d</h2><h2 style="font-size:40px">e</h2>', erwartet: 2 },
    { was: 'Gegenfall: FAQ-Frage (20 px) und Kartentitel (24 px) neben 36er', html: '<h2>a</h2><h2>b</h2><h2 style="font-size:20px">Frage?</h2><h2 style="font-size:24px">Titel</h2>', erwartet: 0 },
    { was: 'Gegenfall: alle gleich', html: '<h2>a</h2><h2>b</h2><h2>c</h2>', erwartet: 0 },
    { was: 'Gegenfall: nur eine H2', html: '<h2 style="font-size:28px">a</h2>', erwartet: 0 },
    { was: 'Gegenfall: 0,5 px Unterschied (Rundung)', html: '<h2>a</h2><h2 style="font-size:35.5px">b</h2>', erwartet: 0 },
    { was: 'Gegenfall: Überschrift in der Karte', html: '<h2>a</h2><h2>b</h2><div class="k card"><h2 style="font-size:20px">c</h2></div>', erwartet: 0 },
    { was: 'Gegenfall: data-h2-groesse="eigen"', html: '<h2>a</h2><h2>b</h2><h2 data-h2-groesse="eigen" style="font-size:20px">c</h2>', erwartet: 0 },
    { was: 'Gegenfall: H2 im <details> und <footer>', html: '<h2>a</h2><h2>b</h2><details><h2 style="font-size:18px">c</h2></details>', erwartet: 0 },
  ],
  kachelreihen: [
    // Der echte Fund: `.referenzen-stats { max-width: 48rem }` (blitzsicht.com /referenzen, 768 von 1104 px).
    { was: 'Befund: 48rem-Deckel, drei Kacheln (blitzsicht /referenzen)', html: '<div class="g" style="max-width:48rem"><div class="k">14</div><div class="k">7</div><div class="k">0</div></div>', erwartet: 1 },
    { was: 'Befund: zwei Spalten, 60 % breit', html: '<div class="g" style="grid-template-columns:1fr 1fr;max-width:660px"><div class="k">a</div><div class="k">b</div></div>', erwartet: 1 },
    { was: 'Gegenfall: volle Breite', html: '<div class="g"><div class="k">a</div><div class="k">b</div><div class="k">c</div></div>', erwartet: 0 },
    { was: 'Gegenfall: zentriert (margin auto)', html: '<div class="g" style="max-width:48rem;margin-inline:auto"><div class="k">a</div><div class="k">b</div><div class="k">c</div></div>', erwartet: 0 },
    { was: 'Gegenfall: ein Kind', html: '<div class="g" style="max-width:48rem"><div class="k">a</div></div>', erwartet: 0 },
    { was: 'Gegenfall: sieben Kinder', html: `<div class="g" style="max-width:48rem">${'<div class="k">x</div>'.repeat(7)}</div>`, erwartet: 0 },
    { was: 'Gegenfall: neben einer zweiten Spalte', html: '<div style="display:flex;gap:24px"><div class="g" style="width:600px"><div class="k">a</div><div class="k">b</div></div><div style="width:300px;height:80px;background:#ccc"></div></div>', erwartet: 0 },
    { was: 'Gegenfall: Eltern mit viel Innenabstand, Raster füllt den Inhaltsbereich', html: '<div style="padding:0 150px"><div class="g"><div class="k">a</div><div class="k">b</div><div class="k">c</div></div></div>', erwartet: 0 },
  ],
  figuren: [
    // Der echte Fund: `.ap { margin: 2rem 0 0 }` (blitzsicht.com, alle fünf Diagramme).
    { was: 'Befund: Figur direkt vor der Karte (blitzsicht .ap)', html: '<figure style="margin:32px 0 0"><div style="height:60px;background:#ccc"></div></figure><div class="k">Karte</div>', erwartet: 1 },
    { was: 'Befund: 23 px (Grenze)', html: '<figure style="margin:0 0 23px"><div style="height:60px;background:#ccc"></div></figure><div class="k">Karte</div>', erwartet: 1 },
    { was: 'Gegenfall: 24 px (Grenze)', html: '<figure style="margin:0 0 24px"><div style="height:60px;background:#ccc"></div></figure><div class="k">Karte</div>', erwartet: 0 },
    { was: 'Gegenfall: 48 px', html: '<figure style="margin:0 0 48px"><div style="height:60px;background:#ccc"></div></figure><div class="k">Karte</div>', erwartet: 0 },
    { was: 'Gegenfall: Figur ist das letzte Kind', html: '<div class="k">Karte</div><figure style="margin:0"><div style="height:60px;background:#ccc"></div></figure>', erwartet: 0 },
    { was: 'Gegenfall: Abstand kommt vom gap des Flex-Elternteils', html: '<div style="display:flex;flex-direction:column;gap:8px"><figure style="margin:0"><div style="height:40px;background:#ccc"></div></figure><div class="k">Karte</div></div>', erwartet: 0 },
    { was: 'Gegenfall: Nachbar ist absolut positioniert', html: '<figure style="margin:0"><div style="height:60px;background:#ccc"></div></figure><div class="k" style="position:absolute;top:0">Karte</div>', erwartet: 0 },
    { was: 'Gegenfall: Figur im Artikel', html: '<article><figure style="margin:0"><div style="height:60px;background:#ccc"></div></figure><p>danach</p></article>', erwartet: 0 },
  ],
};

for (const [typ, faelle] of Object.entries(FAELLE)) {
  for (const f of faelle) {
    test(`${typ}: ${f.was}`, async () => {
      const b = await messe(seite(f.html, f.css));
      const treffer = /** @type {Record<string, unknown[]>} */ (b)[typ];
      assert.equal(treffer.length, f.erwartet, `${typ}: ${JSON.stringify(treffer)}`);
      // Die übrigen drei Typen dürfen nicht anschlagen, außer der Fall verlangt es: kein Fall der
      // Tabelle baut mehr als einen Fehler ein. (Ausnahme: H2-Fälle sind absichtlich ohne Absätze.)
      const fremd = Object.entries(b).filter(([k]) => k !== typ).flatMap(([, v]) => v);
      assert.deepEqual(fremd, [], `Nebenbefund außerhalb von ${typ}`);
    });
  }
}

/**
 * Sabotage mit disjunkten Fehlermengen: Jede Mutation macht GENAU EINE Sache an HEIL kaputt.
 * Es muss genau der zugehörige Typ anschlagen; die Fehlermengen der vier Proben sind paarweise
 * disjunkt, sonst würde ein Guard bestehen, der bei jedem Fehler alles meldet.
 */
const SABOTAGE = /** @type {Array<{ typ: 'leads' | 'h2' | 'kachelreihen' | 'figuren', mutiere: (h: string) => string }>} */ ([
  { typ: 'leads', mutiere: (h) => h.replace('<h2>Abschnitt eins</h2><p>', '<h2>Abschnitt eins</h2><p class="lead">') },
  { typ: 'h2', mutiere: (h) => h.replace('<h2>Abschnitt zwei</h2>', '<h2 style="font-size:32px">Abschnitt zwei</h2>') },
  { typ: 'kachelreihen', mutiere: (h) => h.replace('<div class="raster"><div class="kachel">14</div>', '<div class="raster" style="max-width:700px"><div class="kachel">14</div>') },
  { typ: 'figuren', mutiere: (h) => h.replace('margin:0 0 48px', 'margin:0') },
]);

for (const s of SABOTAGE) {
  test(`Sabotage ${s.typ}: nur dieser Typ schlägt an`, async () => {
    const kaputt = s.mutiere(HEIL);
    assert.notEqual(kaputt, HEIL, 'Mutation hat nichts verändert — die Probe wäre ohne Wirkung');
    const b = await messe(kaputt);
    for (const typ of /** @type {const} */ (['leads', 'h2', 'kachelreihen', 'figuren'])) {
      if (typ === s.typ) assert.equal(b[typ].length, 1, `${typ} soll genau einmal anschlagen: ${JSON.stringify(b[typ])}`);
      else assert.deepEqual(b[typ], [], `${typ} darf bei Sabotage von ${s.typ} nicht anschlagen`);
    }
    assert.equal(anzahlBefunde(b), 1);
  });
}
