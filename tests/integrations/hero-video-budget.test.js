// @ts-check
/**
 * Hero- und Autoplay-Videos: höchstens 2 MB und preload="none" (blitzsicht-ops#1472) — Logik-Proben.
 *
 * Lauf: `node --test tests/integrations/hero-video-budget.test.js`
 *
 * AC: echter Befund (Autoplay mit preload="metadata") warnt; Klick-Video 4,25 MB warnt nicht;
 * Hero-Video 2,1 MB warnt. Die Videos kommen wie im Build aus `videosAusHtml`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkHeroVideoBudget, checkVideoBudget } from '../../src/integrations/ai-discovery/perf-check.js';
import { videosAusHtml } from '../../src/integrations/ai-discovery/bewegung-pause-check.js';

const MB = 1024 * 1024;

/**
 * @param {string} body
 * @param {Record<string, number>} groessen
 */
const aus = (body, groessen = {}) =>
  videosAusHtml(`<!doctype html><html><head><title>t</title></head><body>${body}</body></html>`).map((v) => ({
    ...v,
    seite: 'index.html',
    sizeBytes: v.src && v.src in groessen ? groessen[v.src] : null,
    quellen: (v.quellen ?? []).map((q) => ({ src: q, sizeBytes: q in groessen ? groessen[q] : null })),
  }));

test('AC (seit Review 2 cw-core#329): Autoplay mit preload="metadata" (soleno, 21.12.2026) zählt nur nach Größe', () => {
  // `autoplay` überstimmt `preload` (HTML-Standard): Die Datei lädt beim Seitenaufruf, egal was dort steht.
  // Der frühere Rat „auf none setzen“ half also nicht. Ab 2 MB warnt es, mit dem richtigen Rat.
  const klein = aus('<video autoplay muted loop playsinline preload="metadata"><source src="/videos/hero.mp4"></video>', { '/videos/hero.mp4': 1.2 * MB });
  assert.deepEqual(checkHeroVideoBudget(klein), []);
  const gross = aus('<video autoplay muted loop playsinline preload="metadata"><source src="/videos/hero.mp4"></video>', { '/videos/hero.mp4': 2.1 * MB });
  const issues = checkHeroVideoBudget(gross);
  assert.deepEqual(issues.map((i) => i.type), ['hero_video_over_budget']);
  assert.match(issues[0].details, /autoplay lädt die Datei beim Seitenaufruf/);
});

test('AC: Klick-Video 4,25 MB (donau-profi) warnt hier nicht, und auch nicht im alten 5-MB-Budget', () => {
  const v = aus('<video controls preload="none" src="/videos/erklaer.mp4"></video>', { '/videos/erklaer.mp4': 4.25 * MB });
  assert.deepEqual(checkHeroVideoBudget(v), []);
  assert.deepEqual(checkVideoBudget([{ path: 'videos/erklaer.mp4', sizeBytes: 4.25 * MB }]), []);
});

test('AC: Hero-Video 2,1 MB warnt, auch mit preload="none"', () => {
  const v = aus('<section data-hero-video><video muted loop preload="none"><source data-src="/videos/hero.mp4"></video></section>', { '/videos/hero.mp4': 2.1 * MB });
  assert.deepEqual(checkHeroVideoBudget(v).map((i) => i.type), ['hero_video_over_budget']);
});

test('HeroVideo aus cw-core#320 mit 1 MB und preload="none" ist sauber', () => {
  const v = aus('<section data-hero-video><video muted loop playsinline preload="none"><source data-src="/videos/hero.mp4"></video></section>', { '/videos/hero.mp4': 1 * MB });
  assert.deepEqual(checkHeroVideoBudget(v), []);
});

test('HeroVideo ohne preload-Attribut zählt wie ein falscher Wert; bei Autoplay ist preload bedeutungslos', () => {
  const v = aus('<section data-hero-video><video muted loop src="/a.mp4"></video></section>', { '/a.mp4': 0.5 * MB });
  const issues = checkHeroVideoBudget(v);
  assert.deepEqual(issues.map((i) => i.type), ['hero_video_preload']);
  assert.match(issues[0].details, /\(fehlt\)/);
  assert.deepEqual(checkHeroVideoBudget(aus('<video autoplay muted src="/a.mp4"></video>', { '/a.mp4': 0.5 * MB })), []);
});

test('Externe Quelle: Größe unbekannt, nur preload wird geprüft; genau 2 MB ist noch erlaubt', () => {
  const extern = aus('<video autoplay muted preload="none" src="https://blob.example/a.mp4"></video>');
  assert.deepEqual(checkHeroVideoBudget(extern), []);
  const grenze = aus('<video autoplay muted preload="none" src="/b.mp4"></video>', { '/b.mp4': 2 * MB });
  assert.deepEqual(checkHeroVideoBudget(grenze), []);
});

test('Beides falsch ergibt zwei Befunde; leere Eingabe keinen', () => {
  const v = aus('<section data-hero-video><video muted loop src="/c.mp4"></video></section>', { '/c.mp4': 3 * MB });
  assert.deepEqual(checkHeroVideoBudget(v).map((i) => i.type), ['hero_video_preload', 'hero_video_over_budget']);
  assert.deepEqual(checkHeroVideoBudget(undefined), []);
});

// ---- Review 2 cw-core#329 (22.12.2026) ----

test('Review 2/R6: HeroVideo mit WebM vor MP4 misst jede Quelle; die 8-MB-MP4 für Safari/iOS warnt', () => {
  const html = '<section data-hero-video><video muted loop playsinline preload="none">'
    + '<source data-src="/videos/hero.webm" type="video/webm"><source data-src="/videos/hero.mp4" type="video/mp4"></video></section>';
  const issues = checkHeroVideoBudget(aus(html, { '/videos/hero.webm': 1.5 * MB, '/videos/hero.mp4': 8 * MB }));
  assert.deepEqual(issues.map((i) => i.type), ['hero_video_over_budget']);
  assert.match(issues[0].details, /HeroVideo \/videos\/hero\.mp4: 8\.0 MB > 2\.0 MB/);
  // Gegenprobe: beide klein, nichts.
  assert.deepEqual(checkHeroVideoBudget(aus(html, { '/videos/hero.webm': 1.5 * MB, '/videos/hero.mp4': 1.9 * MB })), []);
});

test('Review 2/R8: Autoplay mit preload="none" und 1,9 MB ist sauber, 2,5 MB warnt trotz preload="none"', () => {
  assert.deepEqual(checkHeroVideoBudget(aus('<video autoplay loop muted preload="none" src="/f.mp4"></video>', { '/f.mp4': 1.9 * MB })), []);
  const issues = checkHeroVideoBudget(aus('<video autoplay loop muted preload="none" src="/f.mp4"></video>', { '/f.mp4': 2.5 * MB }));
  assert.deepEqual(issues.map((i) => i.type), ['hero_video_over_budget']);
  assert.match(issues[0].details, /preload` ändert daran nichts/);
  // Gegenprobe: HeroVideo (startet per Skript) bekommt weiter den preload-Rat, ohne den Autoplay-Satz.
  const hero = checkHeroVideoBudget(aus('<section data-hero-video><video muted preload="metadata" src="/f.mp4"></video></section>', { '/f.mp4': 2.5 * MB }));
  assert.deepEqual(hero.map((i) => i.type), ['hero_video_preload', 'hero_video_over_budget']);
  assert.doesNotMatch(hero[1].details, /autoplay/);
});
