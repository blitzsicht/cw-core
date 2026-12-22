/**
 * Guard gegen Transitionen auf dem Universalselektor (blitzsicht-ops#1477).
 *
 * Lauf: `node --test src/integrations/ai-discovery/transition-stern-check.test.mjs`
 *
 * Geeicht am echten Fall: gympanzen liefert am 22.12.2026 auf gympanzen.com
 * inline `*,:before,:after{transition-duration:.001ms!important;…}` aus
 * (gelesen per curl). Diese Datei verlangt, dass genau dieser Fall meldet und
 * dieselbe Regel auf einer Klasse still bleibt.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  findeTransitionAufStern,
  istUniversal,
  teileSelektoren,
  verlinkteStylesheets,
} from './transition-stern-check.js';

/** Wörtlich aus dem ausgelieferten HTML von gympanzen.com (22.12.2026). */
const GYMPANZEN =
  '@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}*,:before,:after{transition-duration:.001ms!important;animation-duration:.001ms!important;animation-iteration-count:1!important}}';

test('meldet den gympanzen-Reset (minifiziert, in @media)', () => {
  const funde = findeTransitionAufStern(GYMPANZEN);
  assert.equal(funde.length, 1);
  assert.equal(funde[0].eigenschaft, 'transition-duration');
  assert.equal(funde[0].selektor, '*, :before, :after');
  assert.match(funde[0].kontext ?? '', /prefers-reduced-motion/);
});

test('Gegenprobe: dieselbe Regel auf einer Klasse meldet nicht', () => {
  const css = GYMPANZEN.replace('*,:before,:after', '.karte');
  assert.equal(findeTransitionAufStern(css).length, 0);
});

test('meldet `*{transition:…}` ausser bei none', () => {
  assert.equal(findeTransitionAufStern('*{transition:all .2s}').length, 1);
  assert.equal(findeTransitionAufStern('*{transition: none !important}').length, 0);
  assert.equal(findeTransitionAufStern('*::before{transition:opacity 1s}').length, 1);
});

test('transition-property: none im selben Block hebt den Befund auf', () => {
  const css = '* { transition-property: none; transition-duration: 0s; }';
  assert.equal(findeTransitionAufStern(css).length, 0);
});

test('Nachfahren-Selektoren bleiben aussen vor', () => {
  assert.equal(findeTransitionAufStern('.galerie *{transition-duration:.1s}').length, 0);
  assert.equal(findeTransitionAufStern('[data-motion-stagger] > *{transition:opacity 1s}').length, 0);
});

test('Kommentare und Zeichenketten bringen den Parser nicht aus dem Tritt', () => {
  const css = `/* *{transition-duration:1s} */ .a::after{content:"}{*{"} .b{color:red}`;
  assert.equal(findeTransitionAufStern(css).length, 0);
  const mitTreffer = `.a::after{content:"}"} *{transition-duration:1s}`;
  assert.equal(findeTransitionAufStern(mitTreffer).length, 1);
});

test('verschachtelte at-Regeln liefern den ganzen Kontext', () => {
  const css = '@layer basis{@media (prefers-reduced-motion:reduce){*{transition-duration:.01ms}}}.x{color:red}';
  const funde = findeTransitionAufStern(css);
  assert.equal(funde.length, 1);
  assert.equal(funde[0].kontext, '@layer basis › @media (prefers-reduced-motion:reduce)');
});

test('@import vor der Regel stört die Selektorerkennung nicht', () => {
  const css = '@import url("a.css");*{transition-duration:1ms}';
  const funde = findeTransitionAufStern(css);
  assert.equal(funde.length, 1);
  assert.equal(funde[0].selektor, '*');
});

test('tokens-base.css von cw-core selbst ist sauber', () => {
  const pfad = fileURLToPath(new URL('../../styles/tokens-base.css', import.meta.url));
  const css = readFileSync(pfad, 'utf-8');
  // Grundgesamtheit statt blosser Fehlerfreiheit: die Datei hat Transitionen
  // und einen Universalselektor, beides muss der Test tatsächlich sehen.
  assert.match(css, /transition-duration/);
  assert.match(css, /\*, \*::before, \*::after/);
  assert.deepEqual(findeTransitionAufStern(css), []);
});

test('Selektorliste: Kommas in :is() trennen nicht', () => {
  assert.deepEqual(teileSelektoren(':is(a, b), *'), [':is(a, b)', '*']);
  assert.equal(istUniversal('*:before'), true);
  assert.equal(istUniversal('*:focus'), false);
});

test('verlinkte Stylesheets: nur lokale Pfade, ohne Query', () => {
  const html =
    '<link rel="stylesheet" href="/_astro/a.css?v=1"><link href="/b.css" rel=stylesheet>' +
    '<link rel="stylesheet" href="https://cdn.example/c.css"><link rel="preload" href="/d.css">' +
    '<link rel="stylesheet" href="//cdn.example/e.css">';
  assert.deepEqual(verlinkteStylesheets(html), ['/_astro/a.css', '/b.css']);
});
