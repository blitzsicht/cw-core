// @ts-check
/**
 * HeroVideo.astro, echt gerendert: kein Laden ohne Skript, Poster als eigenes Bild, Pause-Knopf.
 *
 * Lauf: `node --test tests/blocks/hero-video.test.js`
 *
 * Anlass (blitzsicht-ops#1476, cw-core#254, gemessen 21.12.2026): `autoplay loop
 * preload="metadata"` ohne Pause (WCAG 2.2.2), unter Reduced Motion lud der Browser die MP4
 * trotz `display:none` (1 Anfrage), und das Poster hing nur am `<video>` und verschwand mit.
 *
 * Was hier geprüft wird, ist das Markup, das ohne Skript beim Browser ankommt: ohne `src`
 * keine Anfrage, ohne `autoplay` kein Start. Ob das Skript im Browser richtig schaltet, prüft
 * `e2e/hero-video.spec.ts`.
 *
 * Gegenprobe (gemessen 22.12.2026): HeroVideo aus v0.202.0 macht die Fälle 1–5 rot (6 bleibt grün,
 * weil das alte Markup `src` trägt); die Prüfungen ohne `data-src`-Lesen machen Fall 6 rot, 7 bleibt grün.
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { renderer, schliessen, normalize } from './_render-astro.js';
import { bilderAusHtml } from '../../src/integrations/ai-discovery/ai-label-check.js';
import { extractResources } from '../../src/integrations/ai-discovery/html-resources.js';

after(schliessen);

const HERO = 'src/components/blocks/HeroVideo.astro';
const BASIS = {
  videoSrc: '/videos/hero.mp4',
  videoSrcWebm: '/videos/hero.webm',
  poster: '/videos/hero-poster.jpg',
  headline: 'Sauberkeit.<br/>Zuverlässigkeit.',
  siteName: 'Beispiel GmbH',
};

/** @param {Record<string, unknown>} props */
async function html(props) {
  const r = await renderer();
  return normalize(await r.render(HERO, props));
}

/** @param {string} h */
function videoTag(h) {
  const m = h.match(/<video\b[^>]*>/);
  assert.ok(m, 'kein <video> gerendert');
  return m[0];
}

/** @param {string} h */
function knopfTag(h) {
  const m = h.match(/<button\b[^>]*data-hero-video-pause[^>]*>/);
  assert.ok(m, 'kein Pause-Knopf mit data-hero-video-pause gerendert');
  return m[0];
}

test('1. Video ohne autoplay, preload=none, stumm, Schleife, aus dem Barrierebaum', async () => {
  const v = videoTag(await html(BASIS));
  assert.doesNotMatch(v, /autoplay/, v);
  for (const a of ['preload="none"', 'muted', 'loop', 'playsinline', 'tabindex="-1"', 'aria-hidden="true"']) {
    assert.ok(v.includes(a), `fehlt: ${a} in ${v}`);
  }
  assert.doesNotMatch(v, /poster=/, 'Poster gehört ans <img>, nicht ans <video>');
});

test('2. Quellen nur als data-src, WebM vor MP4: ohne Skript keine Anfrage', async () => {
  const h = await html(BASIS);
  const quellen = [...h.matchAll(/<source\b[^>]*>/g)].map((m) => m[0]);
  assert.equal(quellen.length, 2, h);
  for (const q of quellen) assert.doesNotMatch(q, /\ssrc=/, `<source> mit src lädt sofort: ${q}`);
  assert.match(quellen[0], /data-src="\/videos\/hero\.webm"[^>]*type="video\/webm"/);
  assert.match(quellen[1], /data-src="\/videos\/hero\.mp4"[^>]*type="video\/mp4"/);
});

test('3. Poster als eigenes <img>: hohe Priorität, dekorativ, vor dem Video', async () => {
  const h = await html(BASIS);
  const img = h.match(/<img\b[^>]*class="hero-video-poster"[^>]*>/)?.[0] ?? '';
  assert.ok(img, 'kein Poster-<img>');
  for (const a of ['src="/videos/hero-poster.jpg"', 'alt=""', 'fetchpriority="high"', 'decoding="async"']) {
    assert.ok(img.includes(a), `fehlt: ${a} in ${img}`);
  }
  assert.ok(h.indexOf(img) < h.indexOf('<video'), 'Poster muss im Markup vor dem Video stehen (Ebene dahinter)');
});

test('4. Pause-Knopf: verborgen bis das Video läuft, Umschaltknopf mit festem Namen', async () => {
  const k = knopfTag(await html(BASIS));
  for (const a of ['type="button"', 'aria-pressed="false"', 'aria-label="Hintergrundvideo anhalten"', 'hidden']) {
    assert.ok(k.includes(a), `fehlt: ${a} in ${k}`);
  }
});

test('5. Ohne WebM nur die MP4-Quelle; Markup-Vertrag und Klassen für die Flotten-Checks bleiben', async () => {
  const h = await html({ ...BASIS, videoSrcWebm: undefined });
  assert.equal([...h.matchAll(/<source\b/g)].length, 1);
  assert.match(h, /<section class="hero-video"[^>]*data-hero-video/);
  // checks/flotte-textbreite.mjs misst `.hero-video h1`.
  assert.match(h, /<h1>Sauberkeit\.<br\/>Zuverlässigkeit\.<\/h1>/);
});

test('6. KI-Kennzeichnung und CSP-Prüfung sehen Videodateien und Poster trotz data-src', async () => {
  const h = await html(BASIS);
  const bilder = bilderAusHtml(h);
  for (const u of ['/videos/hero.webm', '/videos/hero.mp4', '/videos/hero-poster.jpg']) {
    assert.ok(bilder.includes(u), `ai-label-check übersieht ${u}: ${JSON.stringify(bilder)}`);
  }
  const res = extractResources(h);
  const d = (/** @type {string} */ u) => res.find((r) => r.url === u)?.directive;
  assert.equal(d('/videos/hero.webm'), 'media-src');
  assert.equal(d('/videos/hero.mp4'), 'media-src');
  assert.equal(d('/videos/hero-poster.jpg'), 'img-src');
});

test('7. Gegenprobe der Prüfungen: data-src außerhalb von <video>/<audio> zählt nicht', () => {
  // Lazy-Load-Bibliotheken schreiben `data-src` an alles; nur im Medien-Kontext lädt cw-core es selbst.
  const h = '<div><source data-src="/kein.mp4"></div><img data-src="/kein.jpg" src="/ja.jpg">';
  assert.deepEqual(bilderAusHtml(h), ['/ja.jpg']);
  assert.equal(extractResources(h).some((r) => /kein/.test(r.url ?? '')), false);
});
