// @ts-check
/**
 * Bewegung über 5 s ohne Pause-Steuerung (blitzsicht-ops#1473, WCAG 2.2.2) — Logik-Proben.
 *
 * Lauf: `node --test tests/integrations/bewegung-pause-check.test.js`
 *
 * Die AC-Fälle aus dem Issue zuerst: soleno-Muster warnt, Video mit Pause-Knopf nicht, Laufband 40 s
 * warnt, Puls 2,6 s nicht. Danach die Grenzen des Vertrags (Abschnitt, Fokus-Pause, Reduced Motion).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  bewegungOhnePause, endlosRegeln, dauerSekunden, subjektVon, videosAusHtml, lokaleStylesheets, loeseVariablen,
} from '../../src/integrations/ai-discovery/bewegung-pause-check.js';

/** @param {string} body */
const seite = (body) => `<!doctype html><html lang="de"><head><title>t</title></head><body><main>${body}</main></body></html>`;

// Wörtlich das Muster von soleno.de (21.12.2026): eigene Kopie von HeroVideo mit autoplay loop, ohne controls.
const SOLENO = '<section class="hero"><video autoplay muted loop playsinline preload="metadata" poster="/videos/hero.webp">'
  + '<source src="/videos/hero.mp4" type="video/mp4"></video><h1>Solar</h1></section>';
const LAUFBAND_CSS = '.track{display:flex;animation:marquee 40s linear infinite}@keyframes marquee{to{transform:translateX(-50%)}}';
const LAUFBAND = '<section><div class="track"><p>Kundenstimme</p></div></section>';

test('AC: soleno-Muster (autoplay loop ohne Steuerung) warnt', () => {
  const funde = bewegungOhnePause(seite(SOLENO), []);
  assert.equal(funde.length, 1);
  assert.equal(funde[0].art, 'video');
  assert.match(funde[0].was, /^<video autoplay loop> \/videos\/hero\.mp4 \(Zeile \d+\)$/);
});

test('AC: Video mit Pause-Knopf im selben Abschnitt warnt nicht', () => {
  const mitKnopf = SOLENO.replace('</section>', '<button type="button" data-bewegung-pause aria-pressed="false">Pause</button></section>');
  assert.deepEqual(bewegungOhnePause(seite(mitKnopf), []), []);
});

test('AC: Laufband 40 s ohne Pause warnt, mit Dauer und Selektor', () => {
  const funde = bewegungOhnePause(seite(LAUFBAND), [LAUFBAND_CSS]);
  assert.equal(funde.length, 1);
  assert.equal(funde[0].art, 'animation');
  assert.equal(funde[0].dauer, 40);
  assert.match(funde[0].was, /^\.track \(marquee, 40 s, infinite\)$/);
});

test('AC: Puls 2,6 s warnt nicht (unter der Grenze von 5 s)', () => {
  const css = '.puls{animation:puls 2.6s ease-in-out infinite}';
  assert.deepEqual(bewegungOhnePause(seite('<section><span class="puls"></span></section>'), [css]), []);
});

test('HeroVideo aus cw-core#320 (kein autoplay im Markup): ohne Knopf Befund, mit data-hero-video-pause keiner', () => {
  const hero = (knopf) => '<section class="hero-video" data-hero-video><video muted loop playsinline preload="none">'
    + `<source data-src="/videos/hero.mp4" type="video/mp4"></video>${knopf}</section>`;
  const ohne = bewegungOhnePause(seite(hero('')), []);
  assert.equal(ohne.length, 1);
  assert.match(ohne[0].was, /HeroVideo/);
  assert.deepEqual(bewegungOhnePause(seite(hero('<button data-hero-video-pause aria-pressed="false">Pause</button>')), []), []);
});

test('Pause in einem anderen Abschnitt spricht das Laufband nicht frei', () => {
  const html = seite(`${SOLENO.replace('</section>', '<button data-bewegung-pause>Pause</button></section>')}${LAUFBAND}`);
  const funde = bewegungOhnePause(html, [LAUFBAND_CSS]);
  assert.deepEqual(funde.map((f) => f.art), ['animation']);
});

test('Pausieren bei Fokus oder Hover zählt nicht als Pause', () => {
  const css = `${LAUFBAND_CSS}.track:focus-within,.track:hover{animation-play-state:paused}`;
  assert.equal(bewegungOhnePause(seite(LAUFBAND), [css]).length, 1);
});

test('Reduced Motion: Regel unter reduce zählt nicht, unter no-preference schon', () => {
  const reduce = '@media (prefers-reduced-motion: reduce){.track{animation:marquee 40s linear infinite}}';
  const noPref = '@media (prefers-reduced-motion:no-preference){.track{animation:marquee 30s linear infinite}}';
  assert.equal(bewegungOhnePause(seite(LAUFBAND), [reduce]).length, 0);
  assert.equal(bewegungOhnePause(seite(LAUFBAND), [noPref]).length, 1);
});

test('Tailwind v4: Dauer über var(--animate-…) aufgelöst; spin 1 s bleibt still', () => {
  const css = ':root,:host{--animate-spin:spin 1s linear infinite;--animate-marquee:marquee 40s linear infinite}'
    + '.animate-spin{animation:var(--animate-spin)}.animate-marquee{animation:var(--animate-marquee)}';
  const html = seite('<section><i class="animate-spin"></i><div class="animate-marquee"></div></section>');
  const funde = bewegungOhnePause(html, [css]);
  assert.equal(funde.length, 1);
  assert.match(funde[0].was, /^\.animate-marquee \(marquee, 40 s/);
  assert.equal(loeseVariablen('var(--fehlt, 12s) linear', new Map()), '12s linear');
});

test('Regel ohne Element auf der Seite zählt nicht', () => {
  assert.deepEqual(bewegungOhnePause(seite('<section><p>ohne Laufband</p></section>'), [LAUFBAND_CSS]), []);
});

test('Langformen und vom Besucher ausgelöste Animation', () => {
  const lang = '.blob{animation-name:wobble;animation-duration:8s;animation-iteration-count:infinite}';
  const hover = '.karte:hover .icon{animation:wiggle 6s infinite}';
  const html = seite('<section><div class="blob"></div><div class="karte"><i class="icon"></i></div></section>');
  const funde = bewegungOhnePause(html, [lang, hover]);
  assert.deepEqual(funde.map((f) => f.was), ['.blob (wobble, 8 s, infinite)']);
});

test('Video mit controls oder ohne loop ist keine Endlos-Bewegung ohne Steuerung', () => {
  const html = seite('<section><video autoplay loop controls src="/a.mp4"></video><video autoplay muted src="/b.mp4"></video></section>');
  assert.deepEqual(bewegungOhnePause(html, []), []);
});

test('endlosRegeln: Anzahl Elemente, endliche Wiederholung, Pseudo-Element im Subjekt', () => {
  const css = '.siegel::before{animation:drehen 20s linear infinite}.einmal{animation:fade 9s 3}';
  const regeln = endlosRegeln([css]);
  assert.deepEqual(regeln.map((r) => r.selektor), ['.siegel::before']);
  assert.deepEqual(subjektVon('.siegel::before'), { tag: null, klassen: ['siegel'], id: null, attribute: [] });
  const html = seite('<section><span class="siegel"></span><span class="siegel"></span></section>');
  assert.equal(bewegungOhnePause(html, [css])[0].anzahl, 2);
});

test('dauerSekunden', () => {
  assert.equal(dauerSekunden('2600ms'), 2.6);
  assert.equal(dauerSekunden('.5s'), 0.5);
  assert.equal(dauerSekunden('40s'), 40);
  assert.equal(dauerSekunden('linear'), null);
});

test('videosAusHtml: Quelle aus <source>, preload, HeroVideo erkannt', () => {
  const html = seite(`${SOLENO}<section data-hero-video><video loop muted preload="none"><source data-src="/v/h.mp4"></video></section>`
    + '<video controls src="/v/erklaer.mp4"></video>');
  assert.deepEqual(videosAusHtml(html).map(({ zeile, ...v }) => v), [
    { src: '/videos/hero.mp4', preload: 'metadata', autoplay: true, hero: false, controls: false },
    { src: '/v/h.mp4', preload: 'none', autoplay: false, hero: true, controls: false },
    { src: '/v/erklaer.mp4', preload: null, autoplay: false, hero: false, controls: true },
  ]);
});

test('lokaleStylesheets: nur lokale Pfade ohne Query', () => {
  const html = '<html><head><link rel="stylesheet" href="/_astro/a.css?v=1"><link rel="stylesheet" href="https://x.de/b.css">'
    + '<link rel="preload" href="/c.css"></head><body></body></html>';
  assert.deepEqual(lokaleStylesheets(html), ['/_astro/a.css']);
});

// ---- Review cw-core#329 (22.12.2026): Fälle, in denen der Guard still blieb, obwohl ein Laufband ohne Pause lief ----

test('Review 1: Tailwind-Variante mit maskiertem Doppelpunkt ist eine Klasse und warnt', () => {
  const css = '@media (prefers-reduced-motion:no-preference){.motion-safe\\:animate-marquee{animation:marquee 40s linear infinite}}';
  const html = seite('<section><div class="motion-safe:animate-marquee"><p>Stimme</p></div></section>');
  assert.deepEqual(subjektVon('.motion-safe\\:animate-marquee')?.klassen, ['motion-safe:animate-marquee']);
  assert.deepEqual(subjektVon('.md\\:animate-x:hover')?.klassen, ['md:animate-x']);
  assert.equal(bewegungOhnePause(html, [css]).length, 1);
  // Gegenprobe: echte Pseudoklassen fallen weiter weg.
  assert.deepEqual(subjektVon('.track::before')?.klassen, ['track']);
});

test('Review 2: Dauer per calc() gilt als unlesbar und warnt, auch vor einer festen Verzögerung', () => {
  const html = seite(LAUFBAND);
  for (const css of [
    '.track{--n:10;animation:marquee calc(var(--n) * 4s) linear infinite}',
    '.track{animation:marquee calc(10 * 4s) 1s linear infinite}',
    '.track{animation-name:marquee;animation-duration:min(40s, 50s);animation-iteration-count:infinite}',
  ]) {
    const funde = bewegungOhnePause(html, [css]);
    assert.equal(funde.length, 1, css);
    assert.match(funde[0].was, /\(marquee, Dauer unlesbar, infinite\)$/, css);
  }
  // Gegenprobe: feste kurze Dauer bleibt still.
  assert.deepEqual(bewegungOhnePause(html, ['.track{animation:marquee 2s 1s linear infinite}']), []);
});

test('Review 3: Variable, die nur unter Reduced Motion auf 0 s steht, entschärft die normale Regel nicht', () => {
  const css = ':root{--marquee-dur:40s}@media (prefers-reduced-motion:reduce){:root{--marquee-dur:0s}}'
    + '.track{animation:scroll var(--marquee-dur) linear infinite}';
  const funde = bewegungOhnePause(seite(LAUFBAND), [css]);
  assert.equal(funde.length, 1);
  assert.match(funde[0].was, /\(scroll, 40 s, infinite\)$/);
});

test('Review 6: @media (hover:hover) ist kein Besucher-Auslöser, :hover am Selektor bleibt einer', () => {
  const html = seite('<section><div class="ticker">x</div></section>');
  assert.equal(bewegungOhnePause(html, ['@media (hover:hover){.ticker{animation:tick 30s linear infinite}}']).length, 1);
  assert.equal(bewegungOhnePause(html, ['@media (any-hover:hover){.ticker{animation:tick 30s linear infinite}}']).length, 1);
  assert.deepEqual(bewegungOhnePause(html, ['@media (hover:hover){.ticker:hover{animation:tick 30s linear infinite}}']), []);
});
