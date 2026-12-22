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
  }));

test('AC: Autoplay mit preload="metadata" (soleno, 21.12.2026) warnt', () => {
  const v = aus('<video autoplay muted loop playsinline preload="metadata"><source src="/videos/hero.mp4"></video>', { '/videos/hero.mp4': 1.2 * MB });
  const issues = checkHeroVideoBudget(v);
  assert.deepEqual(issues.map((i) => i.type), ['hero_video_preload']);
  assert.match(issues[0].details, /preload="metadata"/);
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

test('Autoplay ohne preload-Attribut zählt wie ein falscher Wert', () => {
  const v = aus('<video autoplay muted src="/a.mp4"></video>', { '/a.mp4': 0.5 * MB });
  const issues = checkHeroVideoBudget(v);
  assert.deepEqual(issues.map((i) => i.type), ['hero_video_preload']);
  assert.match(issues[0].details, /\(fehlt\)/);
});

test('Externe Quelle: Größe unbekannt, nur preload wird geprüft; genau 2 MB ist noch erlaubt', () => {
  const extern = aus('<video autoplay muted preload="none" src="https://blob.example/a.mp4"></video>');
  assert.deepEqual(checkHeroVideoBudget(extern), []);
  const grenze = aus('<video autoplay muted preload="none" src="/b.mp4"></video>', { '/b.mp4': 2 * MB });
  assert.deepEqual(checkHeroVideoBudget(grenze), []);
});

test('Beides falsch ergibt zwei Befunde; leere Eingabe keinen', () => {
  const v = aus('<video autoplay loop src="/c.mp4"></video>', { '/c.mp4': 3 * MB });
  assert.deepEqual(checkHeroVideoBudget(v).map((i) => i.type), ['hero_video_preload', 'hero_video_over_budget']);
  assert.deepEqual(checkHeroVideoBudget(undefined), []);
});
