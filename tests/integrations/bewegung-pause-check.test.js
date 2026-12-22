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
  bewegungOhnePause, endlosRegeln, dauerSekunden, subjektVon, videosAusHtml, lokaleStylesheets, loeseVariablen, bereinige,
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

test('Video mit controls oder ohne autoplay ist keine Bewegung ohne Steuerung (ohne loop seit Review 2: siehe R7)', () => {
  const html = seite('<section><video autoplay loop controls src="/a.mp4"></video><video loop muted src="/b.mp4"></video></section>');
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
    { src: '/videos/hero.mp4', quellen: ['/videos/hero.mp4'], preload: 'metadata', autoplay: true, hero: false, controls: false },
    { src: '/v/h.mp4', quellen: ['/v/h.mp4'], preload: 'none', autoplay: false, hero: true, controls: false },
    { src: '/v/erklaer.mp4', quellen: ['/v/erklaer.mp4'], preload: null, autoplay: false, hero: false, controls: true },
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

// ---- Review 2 cw-core#329 (22.12.2026): weitere Fälle, in denen der Guard still blieb ----

test('Review 2/R2: @media not (prefers-reduced-motion: reduce) ist normale Bewegung, auch für Variablen', () => {
  const html = seite('<section><div class="marquee">x</div></section>');
  const css = '@media not (prefers-reduced-motion: reduce){.marquee{animation:scroll 40s linear infinite}}';
  const funde = bewegungOhnePause(html, [css]);
  assert.equal(funde.length, 1, 'verneinte Abfrage darf nicht als reduce gelten');
  assert.match(funde[0].was, /\(scroll, 40 s, infinite\)$/);
  // Level-4-Form und `not all and …` meinen dasselbe.
  assert.equal(bewegungOhnePause(html, ['@media (not (prefers-reduced-motion: reduce)){.marquee{animation:scroll 40s linear infinite}}']).length, 1);
  assert.equal(bewegungOhnePause(html, ['@media not all and (prefers-reduced-motion: reduce){.marquee{animation:scroll 40s linear infinite}}']).length, 1);
  // Variable aus dem verneinten Block löst die normale Regel auf.
  const varCss = '@media not (prefers-reduced-motion: reduce){:root{--dur:40s}}.marquee{animation:scroll var(--dur) linear infinite}';
  assert.match(bewegungOhnePause(html, [varCss])[0]?.was ?? '', /\(scroll, 40 s, infinite\)$/);
  // Gegenprobe: echte reduce-Abfragen (auch mit Medientyp und boolescher Form) bleiben still.
  for (const q of ['(prefers-reduced-motion: reduce)', 'screen and (prefers-reduced-motion:reduce)', '(prefers-reduced-motion)']) {
    assert.deepEqual(bewegungOhnePause(html, [`@media ${q}{.marquee{animation:scroll 40s linear infinite}}`]), [], q);
  }
  // Liste mit einer Abfrage, die auch ohne reduce greift: normale Bewegung.
  assert.equal(bewegungOhnePause(html, ['@media (prefers-reduced-motion: reduce), screen{.marquee{animation:scroll 40s linear infinite}}']).length, 1);
});

test('Review 2/R3: :not(:hover) und maskierte Doppelpunkte im Klassennamen sind kein Besucher-Auslöser', () => {
  const ticker = seite('<section><div class="ticker">x</div></section>');
  const funde = bewegungOhnePause(ticker, ['.ticker:not(:hover){animation:run 30s linear infinite}']);
  assert.equal(funde.length, 1, ':not(:hover) läuft gerade ohne Hover');
  const slide = seite('<section><div class="lg:active-slide">x</div></section>');
  assert.equal(bewegungOhnePause(slide, ['.lg\\:active-slide{animation:run 30s linear infinite}']).length, 1);
  // Gegenprobe: echter Hover-Auslöser bleibt still, auch neben einem :not().
  assert.deepEqual(bewegungOhnePause(ticker, ['.ticker:hover{animation:run 30s linear infinite}']), []);
  assert.deepEqual(bewegungOhnePause(ticker, ['.ticker:hover:not(.aus){animation:run 30s linear infinite}']), []);
});

test('Review 2/R4: Kurzschreibweise nur aus unaufgelöster Variable meldet „unlesbar“, ohne „infinite“ zu behaupten', () => {
  const html = seite('<section><div class="marquee">x</div></section>');
  const funde = bewegungOhnePause(html, ['.marquee{animation:var(--animate-marquee)}']);
  assert.equal(funde.length, 1);
  assert.equal(funde[0].dauer, null);
  assert.match(funde[0].was, /^\.marquee \(Animation, Dauer unlesbar, Wiederholung unlesbar\)$/);
  // Langform: Wiederholung aus unaufgelöster Variable, Dauer lesbar über der Grenze.
  const lang = bewegungOhnePause(html, ['.marquee{animation-name:scroll;animation-duration:40s;animation-iteration-count:var(--n)}']);
  assert.match(lang[0]?.was ?? '', /\(scroll, 40 s, Wiederholung unlesbar\)$/);
  // Gegenprobe: aufgelöste Variable mit endlicher Animation bleibt still; Name plus Variable ist eine Komponente.
  assert.deepEqual(bewegungOhnePause(html, [':root{--animate-marquee:fade 1s ease}.marquee{animation:var(--animate-marquee)}']), []);
  assert.deepEqual(bewegungOhnePause(html, ['.marquee{animation:fade var(--dur) ease}']), []);
  assert.deepEqual(bewegungOhnePause(html, ['.marquee{animation-name:scroll;animation-duration:2s;animation-iteration-count:var(--n)}']), []);
});

test('Review 2/R5: Endlos-Animation ohne Dauer im Block gilt als „Dauer unlesbar“ statt 0 s', () => {
  // Muster aus dem Review: Dauer im style-Attribut, das der Guard nicht liest.
  const html = seite('<section><div class="marquee" style="animation-duration:45s">x</div></section>');
  const funde = bewegungOhnePause(html, ['.marquee{animation:scroll linear infinite}']);
  assert.equal(funde.length, 1);
  assert.match(funde[0].was, /^\.marquee \(scroll, Dauer unlesbar, infinite\)$/);
  const lang = bewegungOhnePause(html, ['.marquee{animation-name:scroll;animation-iteration-count:infinite}']);
  assert.match(lang[0]?.was ?? '', /\(scroll, Dauer unlesbar, infinite\)$/);
  // Gegenprobe: ohne infinite, mit kurzer Dauer oder mit `none` bleibt es still.
  assert.deepEqual(bewegungOhnePause(html, ['.marquee{animation:scroll linear}']), []);
  assert.deepEqual(bewegungOhnePause(html, ['.marquee{animation:scroll 2s linear infinite}']), []);
  assert.deepEqual(bewegungOhnePause(html, ['.marquee{animation:none}']), []);
});

test('Review 2/R7: <video autoplay> ohne loop und ohne controls meldet mit „Dauer unbekannt“', () => {
  const funde = bewegungOhnePause(seite('<section><video autoplay muted playsinline src="/img/film.mp4"></video></section>'), []);
  assert.equal(funde.length, 1);
  assert.equal(funde[0].art, 'video');
  assert.match(funde[0].was, /^<video autoplay> \/img\/film\.mp4 \(Dauer unbekannt, Zeile \d+\)$/);
  // Gegenprobe: mit controls, ohne autoplay oder mit Pause-Knopf still.
  assert.deepEqual(bewegungOhnePause(seite('<section><video autoplay muted controls src="/a.mp4"></video></section>'), []), []);
  assert.deepEqual(bewegungOhnePause(seite('<section><video muted src="/a.mp4"></video></section>'), []), []);
  assert.deepEqual(bewegungOhnePause(seite('<section><video autoplay muted src="/a.mp4"></video><button data-bewegung-pause>Pause</button></section>'), []), []);
});

test('Review 2/R6: videosAusHtml liefert alle Quellen; src am Video schlägt die <source>-Kinder', () => {
  const [v] = videosAusHtml(seite('<section data-hero-video><video muted loop preload="none">'
    + '<source data-src="/videos/hero.webm" type="video/webm"><source data-src="/videos/hero.mp4" type="video/mp4"></video></section>'));
  assert.deepEqual(v.quellen, ['/videos/hero.webm', '/videos/hero.mp4']);
  assert.equal(v.src, '/videos/hero.webm');
  const [d] = videosAusHtml(seite('<video autoplay src="/a.mp4"><source src="/b.mp4"></video>'));
  assert.deepEqual(d.quellen, ['/a.mp4']);
  const [leer] = videosAusHtml(seite('<video autoplay></video>'));
  assert.deepEqual(leer.quellen, []);
  assert.equal(leer.src, null);
});

test('Review 2/R9: relative Stylesheets werden gegen die Seite aufgelöst, fremde Hosts nicht', () => {
  const html = seite('<link rel="stylesheet" href="marquee.css"><link rel="stylesheet" href="../basis.css?v=2">'
    + '<link rel="stylesheet" href="https://cdn.example.com/x.css"><link rel="stylesheet" href="//cdn.example.com/y.css">'
    + '<link rel="stylesheet" href="/_astro/a.css">');
  assert.deepEqual(lokaleStylesheets(html, '/angebot/index.html'), ['/angebot/marquee.css', '/basis.css', '/_astro/a.css']);
  // Ohne Seitenpfad gilt die Wurzel.
  assert.deepEqual(lokaleStylesheets(seite('<link rel="stylesheet" href="marquee.css">')), ['/marquee.css']);
});

test('Review 2/R11: "/*" in einer Zeichenkette frisst keine Regel; echte Kommentare bleiben entfernt', () => {
  // Fehlerbild aus dem Review von #322: Kommentare wurden VOR dem Maskieren der Zeichenketten entfernt, die
  // Kommentar-Regex lief vom "/*" im content bis zum nächsten "*/" und verschluckte das Laufband.
  const css = '.a::before{content:"/*"} .marquee{animation:scroll 40s linear infinite} /* x */';
  const html = seite('<section><span class="a"></span><div class="marquee"></div></section>');
  assert.deepEqual(bewegungOhnePause(html, [css]).map((f) => f.was), ['.marquee (scroll, 40 s, infinite)']);
  assert.equal(bereinige(css), '.a::before{content:""} .marquee{animation:scroll 40s linear infinite} ');
  // Auch in einfachen Anführungszeichen und mit maskiertem Anführungszeichen davor.
  assert.equal(bereinige(".b{content:'\\'/*'}.c{x:1}/*y*/"), '.b{content:""}.c{x:1}');
  // Negativfall: Ein echter Kommentar um das Laufband schaltet es weiter ab, "*/" in einer Zeichenkette beendet ihn nicht.
  const auskommentiert = '/* .marquee{animation:scroll 40s linear infinite} */ .a::before{content:"*/"}';
  assert.deepEqual(bewegungOhnePause(html, [auskommentiert]), []);
  // Gegenrichtung: ein Apostroph im Kommentar öffnet keine Zeichenkette (Reihenfolge „erst Zeichenketten“ bräche hier).
  const apostroph = "/* don't */ .marquee{animation:scroll 40s linear infinite} .a::before{content:'x'}";
  assert.deepEqual(bewegungOhnePause(html, [apostroph]).map((f) => f.was), ['.marquee (scroll, 40 s, infinite)']);
});
