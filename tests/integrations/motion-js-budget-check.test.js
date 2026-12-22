// @ts-check
/**
 * Motion-JS-Budget 15 KB gzip je Seite (blitzsicht-ops#1474, Issue: 10 KB; Herleitung im Modulkopf) — Logik-Proben.
 *
 * Lauf: `node --test tests/integrations/motion-js-budget-check.test.js`
 *
 * AC: Seite mit GSAP + ScrollTrigger (≈ 45 KB gzip) warnt; Seite mit Motion-Runtime (≈ 2 KB) warnt nicht;
 * Ausnahmen Plausible, Turnstile, Cal-Embed begründet (Modulkopf) und hier getestet.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  seitenJs, ueberJsBudget, statischeImporte, loesePfad, gzipBytes, ausnahmeFuer, MAX_JS_KB,
} from '../../src/integrations/ai-discovery/motion-js-budget-check.js';

/**
 * Schwer komprimierbarer Code fester Größe (Pseudo-Zufall, deterministisch), damit die gzip-Größe planbar ist.
 * @param {number} zeichen
 * @param {number} [saat]
 */
function code(zeichen, saat = 7) {
  let x = saat;
  let s = '';
  const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  while (s.length < zeichen) {
    // xorshift32: rechnet exakt in 32 Bit. Ein LCG mit `x * 1103515245` sprengt die Genauigkeit von
    // Number und entartet (gemessen: 60 000 Zeichen ergaben 18,6 statt ≈ 44 KB gzip).
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    x >>>= 0;
    s += alphabet[x % alphabet.length];
  }
  return `var q="${s}";`;
}

/** @param {string} kopf @param {string} [body] */
const seite = (kopf, body = '') => `<!doctype html><html><head><title>t</title>${kopf}</head><body>${body}</body></html>`;

/** @param {Record<string, string>} dateien */
const leser = (dateien) => (/** @type {string} */ pfad) => (pfad in dateien ? dateien[pfad] : null);

test('AC: Seite mit GSAP + ScrollTrigger (≈ 45 KB gzip) warnt', () => {
  const dateien = {
    '/_astro/seite.js': 'import{gsap as g}from"./gsap.js";import"./ScrollTrigger.js";g.to(".a",{x:1});',
    '/_astro/gsap.js': code(41000, 3),
    '/_astro/ScrollTrigger.js': code(19000, 5),
  };
  const messung = seitenJs(seite('<script type="module" src="/_astro/seite.js"></script>'), leser(dateien));
  const kb = messung.gzipBytes / 1024;
  assert.ok(kb > 40 && kb < 50, `gzip ${kb.toFixed(1)} KB, erwartet ≈ 45`);
  const ueber = ueberJsBudget([{ seite: 'index.html', messung }]);
  assert.equal(ueber.length, 1);
  assert.equal(ueber[0].groesste[0].quelle, '/_astro/gsap.js');
});

test('AC: Seite mit Motion-Runtime (≈ 2 KB gzip) warnt nicht', () => {
  const dateien = { '/_astro/motion.js': code(2600, 11) };
  const messung = seitenJs(seite('<script type="module" src="/_astro/motion.js"></script>'), leser(dateien));
  assert.ok(messung.gzipBytes > 1500 && messung.gzipBytes < 2600, `gzip ${messung.gzipBytes} B`);
  assert.deepEqual(ueberJsBudget([{ seite: 'index.html', messung }]), []);
});

test('AC Ausnahmen: Plausible, Turnstile und Cal-Embed zählen nicht, auch wenn lokal ausgeliefert', () => {
  const gross = code(20000, 13);
  const dateien = { '/js/script.js': gross, '/vendor/turnstile/api.js': gross, '/vendor/cal/embed/embed.js': gross };
  const html = seite('<script defer data-domain="x.de" src="/js/script.js"></script>'
    + '<script src="/vendor/turnstile/api.js"></script><script src="https://app.cal.com/embed/embed.js"></script>'
    + '<script src="/vendor/cal/embed/embed.js"></script>');
  const messung = seitenJs(html, leser(dateien));
  assert.equal(messung.gzipBytes, 0);
  assert.deepEqual(messung.extern, []);
  assert.deepEqual(messung.ausgenommen.map((a) => a.split(':')[0]), ['Plausible', 'Turnstile', 'Cal-Embed', 'Cal-Embed']);
  assert.equal(ausnahmeFuer('/_astro/hero.js'), null);
});

test('Gegenprobe zu den Ausnahmen: dieselbe Datei unter anderem Namen zählt', () => {
  const gross = code(26000, 13);
  const messung = seitenJs(seite('<script src="/_astro/analytics.js"></script>'), leser({ '/_astro/analytics.js': gross }));
  assert.ok(messung.gzipBytes > MAX_JS_KB * 1024);
});

test('Statische Importe rekursiv und je Datei einmal; dynamische nicht', () => {
  const dateien = {
    '/_astro/a.js': 'import{b}from"./b.js";import"./c.js";const l=()=>import("./spaeter.js");',
    '/_astro/b.js': 'import"./c.js";export const b=1;',
    '/_astro/c.js': 'export*from"../shared/d.js";',
    '/shared/d.js': 'export const d=1;',
    '/_astro/spaeter.js': code(30000),
  };
  const messung = seitenJs(seite('<script type="module" src="/_astro/a.js"></script>'), leser(dateien));
  assert.deepEqual(messung.teile.map((t) => t.quelle), ['/_astro/a.js', '/_astro/b.js', '/_astro/c.js', '/shared/d.js']);
  assert.deepEqual(statischeImporte('import{x as y}from"./x.js";export*from"./z.js";import"./w.js"'), ['./x.js', './z.js', './w.js']);
});

test('Inline-Skripte zählen, Daten-Skripte nicht; fehlende Dateien werden gemeldet', () => {
  const html = seite('<script type="application/ld+json">{"@type":"Organization","name":"' + 'x'.repeat(30000) + '"}</script>'
    + '<script type="speculationrules">{"prerender":[]}</script>', '<script>document.documentElement.dataset.js="1"</script>'
    + '<script src="/_astro/fehlt.js"></script>');
  const messung = seitenJs(html, leser({}));
  assert.deepEqual(messung.teile.map((t) => t.quelle), ['inline ×1']);
  assert.deepEqual(messung.fehlend, ['/_astro/fehlt.js']);
});

test('loesePfad und gzipBytes', () => {
  assert.equal(loesePfad('./b.js', '/_astro/a.js'), '/_astro/b.js');
  assert.equal(loesePfad('../x/c.js', '/_astro/a.js'), '/x/c.js');
  assert.equal(loesePfad('/_astro/d.js?v=2', '/'), '/_astro/d.js');
  assert.equal(loesePfad('https://cdn.example/e.js', '/'), null);
  assert.equal(loesePfad('lodash', '/_astro/a.js'), null);
  assert.ok(gzipBytes('a'.repeat(10000)) < 100);
});

test('Externes Skript (GSAP vom CDN) wird nicht still zu 0 KB, sondern als extern gemeldet; relative src gegen die Seite', () => {
  const html = seite('<script src="https://cdn.jsdelivr.net/npm/gsap@3/dist/gsap.min.js"></script><script src="js/app.js"></script>');
  const messung = seitenJs(html, leser({ '/leistungen/js/app.js': 'var a=1;' }), '/leistungen/index.html');
  assert.deepEqual(messung.extern, ['https://cdn.jsdelivr.net/npm/gsap@3/dist/gsap.min.js']);
  assert.deepEqual(messung.teile.map((t) => t.quelle), ['/leistungen/js/app.js']);
});

test('Inline-Skripte als ein Strom (wie im HTML übertragen), nicht je Skript einzeln summiert', () => {
  // 14 kleine Skripte wie auf blitzsicht /websites/ (22.12.2026): einzeln gezippt fast doppelt so groß.
  const stuecke = Array.from({ length: 14 }, (_, i) => `document.querySelectorAll("[data-x${i}]").forEach((el)=>el.classList.add("bereit-${i}"));`);
  const html = seite(stuecke.map((c) => `<script>${c}</script>`).join(''));
  const messung = seitenJs(html, leser({}));
  assert.deepEqual(messung.teile.map((t) => t.quelle), ['inline ×14']);
  assert.equal(messung.gzipBytes, gzipBytes(stuecke.join('\n')));
  const einzeln = stuecke.reduce((s, c) => s + gzipBytes(c), 0);
  assert.ok(messung.gzipBytes * 2 < einzeln, `Strom ${messung.gzipBytes} B, einzeln ${einzeln} B`);
});

test('Schwelle 15 KB: größte Seite der Flotte heute (10,9 KB, zink-baeckerei 22.12.2026) bleibt still, 16 KB warnt', () => {
  assert.equal(MAX_JS_KB, 15);
  const kb = (/** @type {number} */ n) => ({ gzipBytes: n * 1024, teile: [], ausgenommen: [], fehlend: [], extern: [] });
  assert.deepEqual(ueberJsBudget([{ seite: 'index.html', messung: kb(10.9) }]), []);
  assert.deepEqual(ueberJsBudget([{ seite: 'index.html', messung: kb(16) }]).map((u) => u.kb), [16]);
  assert.deepEqual(ueberJsBudget([{ seite: 'index.html', messung: kb(10.9) }], 10).map((u) => u.kb), [10.9]);
});


// ---- Review cw-core#329 (22.12.2026) ----

test('Review 5: relativer Import aus einem Inline-Modul wird gegen die Seite aufgelöst, nicht gegen die Wurzel', () => {
  const html = seite('<script type="module">import"./motion.js";</script>');
  const gross = code(26000, 11);
  const messung = seitenJs(html, leser({ '/blog/motion.js': gross, '/motion.js': 'var x=1;' }), '/blog/index.html');
  assert.ok(messung.teile.some((t) => t.quelle === '/blog/motion.js'), JSON.stringify(messung.teile));
  assert.ok(!messung.teile.some((t) => t.quelle === '/motion.js'));
  assert.ok(messung.gzipBytes > MAX_JS_KB * 1024);
});

test('Review 8: Ausnahmen an Host und Pfad verankert; eigene Chunks mit „turnstile“ oder „plausible“ im Namen zählen', () => {
  assert.equal(ausnahmeFuer('/_astro/TurnstileLazy.abc123.js'), null);
  assert.equal(ausnahmeFuer('/_astro/plausible-events.abc123.js'), null);
  // Gegenprobe: die echten Dateien bleiben ausgenommen, auch lokal ausgeliefert.
  assert.equal(ausnahmeFuer('https://challenges.cloudflare.com/turnstile/v0/api.js'), 'Turnstile');
  assert.equal(ausnahmeFuer('/vendor/turnstile/api.js'), 'Turnstile');
  assert.equal(ausnahmeFuer('/js/script.js'), 'Plausible');
  assert.equal(ausnahmeFuer('/js/script.outbound-links.js'), 'Plausible');
  assert.equal(ausnahmeFuer('https://plausible.io/js/pa-abc.js'), 'Plausible');
});

// ---- Review 2 cw-core#329 (22.12.2026) ----

test('Review 2/R1: Insel-JavaScript (astro-island component-url/renderer-url) zählt mit', () => {
  // Muster aus dem Review: React-Insel mit GSAP, im HTML nur der kleine Insel-Lader.
  const html = seite('<script>(()=>{var a=1;})();</script>',
    '<astro-island uid="x" component-url="/_astro/Laufband.abc.js" renderer-url="/_astro/client.def.js" client="load"></astro-island>');
  const dateien = { '/_astro/Laufband.abc.js': 'import"./gsap.js";', '/_astro/gsap.js': code(41000, 3), '/_astro/client.def.js': code(500, 9) };
  const messung = seitenJs(html, leser(dateien));
  const quellen = messung.teile.map((t) => t.quelle);
  assert.ok(quellen.includes('/_astro/Laufband.abc.js') && quellen.includes('/_astro/gsap.js') && quellen.includes('/_astro/client.def.js'), quellen.join(','));
  assert.equal(ueberJsBudget([{ seite: 'index.html', messung }]).length, 1);
});

test('Review 2/R1: modulepreload zählt, andere preloads nicht; Insel von fremdem Host landet in extern', () => {
  const html = seite('<link rel="modulepreload" href="/_astro/chunk.js"><link rel="preload" as="image" href="/bild.webp">',
    '<astro-island component-url="https://esm.example.com/c.js" renderer-url="/_astro/client.js"></astro-island>');
  const messung = seitenJs(html, leser({ '/_astro/chunk.js': code(800, 4), '/_astro/client.js': code(300, 6), '/bild.webp': 'x' }));
  assert.deepEqual(messung.teile.map((t) => t.quelle).sort(), ['/_astro/chunk.js', '/_astro/client.js']);
  assert.deepEqual(messung.extern, ['https://esm.example.com/c.js']);
  // Gegenprobe: dieselbe Datei als Skript und als modulepreload zählt einmal.
  const doppelt = seitenJs(seite('<link rel="modulepreload" href="/_astro/chunk.js"><script type="module" src="/_astro/chunk.js"></script>'), leser({ '/_astro/chunk.js': code(800, 4) }));
  assert.equal(doppelt.teile.length, 1);
});
