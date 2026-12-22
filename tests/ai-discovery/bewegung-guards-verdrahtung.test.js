// @ts-check
/**
 * Verdrahtung der Bewegungs-Guards im echten `astro:build:done`-Hook (blitzsicht-ops#1473, #1472, #1474).
 *
 * Lauf: `node --test tests/ai-discovery/bewegung-guards-verdrahtung.test.js`
 *
 * Die Logik-Proben stehen in `tests/integrations/bewegung-pause-check.test.js`, `hero-video-budget.test.js`
 * und `motion-js-budget-check.test.js`. Hier zählt, ob `index.ts` die drei Prüfungen aufruft, verlinktes CSS
 * und JS aus `dist/` liest, die Videogröße aus `dist/` misst, Seiten zählt und ob die Schalter sie abschalten.
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { renderer, schliessen } from '../blocks/_render-astro.js';

/** @type {string[]} */
const tempDirs = [];
const start = process.cwd();
after(async () => {
  process.chdir(start);
  for (const d of tempDirs) rmSync(d, { recursive: true, force: true });
  await schliessen();
});

const MB = 1024 * 1024;
const KOEPFE = ['Bewegung ohne Pause:', 'Hero-Video:', 'Motion-JS-Budget:'];

/** @param {string} kopf @param {string} body */
const seite = (kopf, body) =>
  `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>Test</title>${kopf}</head>` +
  `<body><main>${body}</main><footer><a href="tel:+49941123">0941 123</a></footer></body></html>`;

// soleno-Muster (21.12.2026): autoplay loop, preload="metadata", ohne Steuerung.
const SOLENO = '<section><video autoplay muted loop playsinline preload="metadata"><source src="/videos/hero.mp4" type="video/mp4"></video></section>';
const LAUFBAND_CSS = '.track{animation:marquee 40s linear infinite}@keyframes marquee{to{transform:translateX(-50%)}}';
const LAUFBAND = '<section><div class="track"><p>Stimme</p></div></section>';

/** Schwer komprimierbarer Code fester Länge (xorshift32). @param {number} n */
function code(n) {
  let x = 2463534242;
  let s = '';
  const a = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  while (s.length < n) {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    x >>>= 0;
    s += a[x % a.length];
  }
  return `var q="${s}";`;
}

const SITE_DATA = {
  name: 'Test',
  url: 'https://t.de',
  description: 'Test',
  tagline: 'T',
  leistungen: [],
  faqs: [],
  legal: { owner: 'Max Test', form: 'Einzelunternehmen', street: 'Str. 1', zip: '93047', city: 'Regensburg', country: 'DE', email: 'a@t.de', phone: '+49941123' },
  contact: { email: 'a@t.de', phone: '+49941123' },
  seo: { knowsAbout: [] },
  nav: { main: [] },
};

/**
 * @param {{ seiten: Record<string, string>, dateien?: Record<string, string | Buffer>, optionen?: Record<string, unknown> }} fall
 */
async function lauf({ seiten, dateien = {}, optionen = {} }) {
  const r = await renderer();
  const { default: aiDiscovery } = await r.laden('src/integrations/ai-discovery/index.ts');
  const projekt = mkdtempSync(join(tmpdir(), 'cw-bewegung-verdrahtung-'));
  tempDirs.push(projekt);
  const dist = join(projekt, 'dist');
  for (const [pfad, inhalt] of Object.entries({ ...seiten, ...dateien })) {
    const ziel = join(dist, pfad);
    mkdirSync(join(ziel, '..'), { recursive: true });
    writeFileSync(ziel, inhalt);
  }
  /** @type {string[]} */
  const warnungen = [];
  /** @type {string[]} */
  const infos = [];
  /** @type {any} */
  const logger = {
    debug() {},
    info: (/** @type {unknown} */ m) => infos.push(String(m)),
    warn: (/** @type {unknown} */ m) => warnungen.push(String(m)),
    error: (/** @type {unknown} */ m) => warnungen.push(String(m)),
  };
  logger.fork = () => logger;
  // Verlinktes CSS ist render-blockend: der Perf-Linter würde sonst vorher abbrechen.
  const integ = aiDiscovery({ siteData: async () => SITE_DATA, strictInlineCss: false, ...optionen });
  let fehler = null;
  process.chdir(projekt);
  try {
    await integ.hooks['astro:build:done']({ dir: pathToFileURL(`${dist}/`), logger, pages: [], routes: [] });
  } catch (e) {
    fehler = /** @type {Error} */ (e).message;
  } finally {
    process.chdir(start);
  }
  /** Zeilen eines Guards: Kopfzeile plus Folgezeilen mit zwei Leerzeichen. @param {string} kopf */
  const block = (kopf) => {
    /** @type {string[]} */
    const zeilen = [];
    for (let i = 0; i < warnungen.length; i++) {
      if (!warnungen[i].startsWith(kopf)) continue;
      zeilen.push(warnungen[i]);
      for (let j = i + 1; j < warnungen.length && warnungen[j].startsWith('  '); j++) zeilen.push(warnungen[j]);
    }
    return zeilen;
  };
  return {
    pause: block(KOEPFE[0]),
    hero: block(KOEPFE[1]),
    js: block(KOEPFE[2]),
    infos: infos.filter((z) => KOEPFE.some((k) => z.startsWith(k))),
    fehler,
  };
}

test('soleno-Muster: Pause-Guard und Hero-Video-Guard melden mit Zählwert, Build läuft weiter', async () => {
  const e = await lauf({
    seiten: {
      'index.html': seite('', SOLENO),
      'leistungen/index.html': seite('', SOLENO),
      'impressum/index.html': seite('', '<p>ruhig</p>'),
    },
    dateien: { 'videos/hero.mp4': Buffer.alloc(Math.round(2.1 * MB)) },
  });
  assert.equal(e.fehler, null);
  assert.match(e.pause[0] ?? '', /^Bewegung ohne Pause: 2 von 3 Seite\(n\)/);
  assert.ok(e.pause.some((z) => /leistungen\/index\.html: <video autoplay loop> \/videos\/hero\.mp4/.test(z)), e.pause.join(' | '));
  assert.ok(!e.pause.some((z) => z.includes('impressum')));
  // Seit Review 2: `autoplay` überstimmt `preload`, deshalb kein preload-Befund mehr, nur die Größe (je Seite einer).
  assert.match(e.hero[0] ?? '', /^Hero-Video: 2 Befund\(e\) auf 2 Seite\(n\)/);
  assert.ok(e.hero.some((z) => /\[hero_video_over_budget\] index\.html: Autoplay-Video \/videos\/hero\.mp4: 2\.1 MB.*autoplay lädt die Datei/.test(z)), e.hero.join(' | '));
  assert.ok(!e.hero.some((z) => z.includes('[hero_video_preload]')), e.hero.join(' | '));
});

test('Laufband aus verlinktem Stylesheet wird gelesen; Pause im selben Abschnitt spricht frei', async () => {
  const link = '<link rel="stylesheet" href="/_astro/basis.abc.css">';
  const mitPause = LAUFBAND.replace('</section>', '<button type="button" data-bewegung-pause>Pause</button></section>');
  const e = await lauf({
    seiten: { 'index.html': seite(link, LAUFBAND), 'kontakt/index.html': seite(link, mitPause) },
    dateien: { '_astro/basis.abc.css': LAUFBAND_CSS },
  });
  assert.equal(e.fehler, null);
  assert.match(e.pause[0] ?? '', /^Bewegung ohne Pause: 1 von 2 Seite\(n\)/);
  assert.ok(e.pause.some((z) => z.trim() === 'index.html: .track (marquee, 40 s, infinite)'), e.pause.join(' | '));
});

test('Motion-JS-Budget: Modul mit statischem Import über 15 KB meldet, kleine Seite nicht', async () => {
  const e = await lauf({
    seiten: {
      'index.html': seite('<script type="module" src="/_astro/seite.js"></script>', '<p>x</p>'),
      'kontakt/index.html': seite('<script>document.documentElement.dataset.js="1"</script>', '<p>y</p>'),
    },
    dateien: { '_astro/seite.js': 'import"./gsap.js";', '_astro/gsap.js': code(30000) },
  });
  assert.equal(e.fehler, null);
  assert.match(e.js[0] ?? '', /^Motion-JS-Budget: 1 von 2 Seite\(n\) liefern mehr als 15 KB JavaScript \(gzip\)/);
  assert.ok(e.js.some((z) => /^ {2}index\.html: \d+(\.\d)? KB, größte: \/_astro\/gsap\.js/.test(z)), e.js.join(' | '));
});

test('GEGENPROBE: ruhige Seite mit HeroVideo nach Vertrag — drei Häkchen, keine Warnung', async () => {
  const hero = '<section data-hero-video><video muted loop playsinline preload="none"><source data-src="/videos/hero.mp4" type="video/mp4"></video>'
    + '<button type="button" data-hero-video-pause aria-pressed="false">Pause</button></section>';
  const e = await lauf({
    seiten: { 'index.html': seite('<style>.puls{animation:p 2.6s infinite}</style>', `${hero}<span class="puls"></span>`) },
    dateien: { 'videos/hero.mp4': Buffer.alloc(1 * MB) },
  });
  assert.equal(e.fehler, null);
  assert.deepEqual([...e.pause, ...e.hero, ...e.js], []);
  assert.equal(e.infos.length, 3, e.infos.join(' | '));
  assert.match(e.infos.join('\n'), /Bewegung ohne Pause: ✓ .*\(1 Seite\(n\) geprüft\)/);
  assert.match(e.infos.join('\n'), /Hero-Video: ✓ 1 Video-Vorkommen geprüft/);
  assert.match(e.infos.join('\n'), /Motion-JS-Budget: ✓ alle 1 Seite\(n\) ≤ 15 KB gzip/);
});

test('Schalter: checkBewegungPause, checkHeroVideo, checkMotionJsBudget = false schalten ab; maxMotionJsKb wirkt', async () => {
  const seiten = { 'index.html': seite('<script type="module" src="/_astro/a.js"></script>', SOLENO) };
  const dateien = { 'videos/hero.mp4': Buffer.alloc(3 * MB), '_astro/a.js': code(4000) };
  const aus = await lauf({ seiten, dateien, optionen: { checkBewegungPause: false, checkHeroVideo: false, checkMotionJsBudget: false } });
  assert.deepEqual([...aus.pause, ...aus.hero, ...aus.js, ...aus.infos], []);
  const streng = await lauf({ seiten, dateien, optionen: { checkBewegungPause: false, checkHeroVideo: false, maxMotionJsKb: 1 } });
  assert.match(streng.js[0] ?? '', /^Motion-JS-Budget: 1 von 1 Seite\(n\) liefern mehr als 1 KB/);
});

// ---- Review cw-core#329 (22.12.2026) ----

test('Review 4 und 7: Hinweis nennt BewegungPause; Video-Quelle URL-kodiert oder relativ wird gemessen, fremder Host genannt', async () => {
  const kodiert = '<section><video autoplay muted loop preload="none" src="/videos/Hero%20Film.mp4"></video></section>';
  const relativ = '<section><video autoplay muted loop preload="none" src="hero.mp4"></video></section>';
  const fremd = '<section><video autoplay muted loop preload="none" src="https://cdn.example.com/h.mp4"></video></section>';
  const e = await lauf({
    seiten: { 'index.html': seite('', kodiert), 'leistungen/index.html': seite('', relativ), 'kontakt/index.html': seite('', fremd) },
    dateien: { 'videos/Hero Film.mp4': Buffer.alloc(Math.round(2.5 * MB)), 'leistungen/hero.mp4': Buffer.alloc(3 * MB) },
  });
  assert.equal(e.fehler, null);
  assert.ok(e.pause.some((z) => z.includes('`BewegungPause`') && z.includes('ab cw-core#320')), e.pause.join(' | '));
  assert.ok(!e.pause.some((z) => z.includes('HeroVideo aus cw-core bringt ihn mit')));
  assert.ok(e.hero.some((z) => /\[hero_video_over_budget\] index\.html: Autoplay-Video \/videos\/Hero%20Film\.mp4: 2\.5 MB/.test(z)), e.hero.join(' | '));
  assert.ok(e.hero.some((z) => /\[hero_video_over_budget\] leistungen\/index\.html: Autoplay-Video hero\.mp4: 3\.0 MB/.test(z)), e.hero.join(' | '));
  assert.ok(e.infos.some((z) => z.startsWith('Hero-Video: Größe von 1 ') && z.includes('https://cdn.example.com/h.mp4')), e.infos.join(' | '));
});

test('Review 5: lokales Skript, das im dist/ fehlt, wird genannt statt still als 0 KB gezählt', async () => {
  const e = await lauf({ seiten: { 'index.html': seite('<script type="module" src="/_astro/weg.js"></script>', '<p>x</p>') } });
  assert.equal(e.fehler, null);
  assert.ok(e.infos.some((z) => z.startsWith('Motion-JS-Budget: 1 lokale(s) Skript(e) nicht im dist/') && z.includes('/_astro/weg.js')), e.infos.join(' | '));
});

// ---- Review 2 cw-core#329 (22.12.2026) ----

test('Review 2/R9: relatives Stylesheet einer Unterseite wird aus dist/ gelesen, Laufband meldet', async () => {
  const e = await lauf({
    seiten: { 'angebot/index.html': seite('<link rel="stylesheet" href="marquee.css">', LAUFBAND) },
    dateien: { 'angebot/marquee.css': LAUFBAND_CSS },
  });
  assert.equal(e.fehler, null);
  assert.match(e.pause[0] ?? '', /^Bewegung ohne Pause: 1 von 1 Seite\(n\)/);
  assert.ok(e.pause.some((z) => z.trim() === 'angebot/index.html: .track (marquee, 40 s, infinite)'), e.pause.join(' | '));
});

test('Review 2/R6: HeroVideo mit WebM vor MP4 — die MP4 wird aus dist/ gemessen und gemeldet, fehlende Quelle genannt', async () => {
  const hero = (mp4) => '<section data-hero-video><video muted loop playsinline preload="none">'
    + `<source data-src="/videos/hero.webm" type="video/webm"><source data-src="${mp4}" type="video/mp4"></video>`
    + '<button type="button" data-hero-video-pause aria-pressed="false">Pause</button></section>';
  const e = await lauf({
    seiten: { 'index.html': seite('', hero('/videos/hero.mp4')), 'kontakt/index.html': seite('', hero('/videos/fehlt.mp4')) },
    dateien: { 'videos/hero.webm': Buffer.alloc(Math.round(1.5 * MB)), 'videos/hero.mp4': Buffer.alloc(8 * MB) },
  });
  assert.equal(e.fehler, null);
  assert.match(e.hero[0] ?? '', /^Hero-Video: 1 Befund\(e\) auf 1 Seite\(n\)/);
  assert.ok(e.hero.some((z) => /\[hero_video_over_budget\] index\.html: HeroVideo \/videos\/hero\.mp4: 8\.0 MB/.test(z)), e.hero.join(' | '));
  assert.ok(e.infos.some((z) => z.includes('nicht gemessen') && z.includes('/videos/fehlt.mp4')), e.infos.join(' | '));
});
