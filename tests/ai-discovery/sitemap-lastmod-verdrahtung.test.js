// @ts-check
/**
 * Verdrahtung des Sitemap-Datums im echten `astro:build:done`-Hook: Ruft `index.ts` das Modul auf,
 * liest es die Datei DIESES Projekts, und greifen beide Optionen?
 *
 * Lauf: `node --test tests/ai-discovery/sitemap-lastmod-verdrahtung.test.js`
 * Die Logik-Proben stehen in `src/integrations/ai-discovery/sitemap-lastmod.test.mjs`.
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { renderer, schliessen } from '../blocks/_render-astro.js';
import { pruefsumme, schreibeStand } from '../../src/integrations/ai-discovery/sitemap-lastmod.js';

/** @type {string[]} */
const tempDirs = [];
const start = process.cwd();
after(async () => {
  process.chdir(start);
  for (const d of tempDirs) rmSync(d, { recursive: true, force: true });
  await schliessen();
});

const HTML = '<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>Test</title></head>'
  + '<body><main><h1>Start</h1></main><footer><a href="tel:+49941123">0941 123</a></footer></body></html>';
const SITEMAP = '<?xml version="1.0"?><urlset><url><loc>https://t.de/</loc></url></urlset>';
const DATUM = '2026-05-04T08:15:00+00:00';
const SITE_DATA = {
  name: 'Test', url: 'https://t.de', description: 'Test', tagline: 'T', leistungen: [], faqs: [],
  legal: { owner: 'Max Test', form: 'Einzelunternehmen', street: 'Str. 1', zip: '93047', city: 'Regensburg', country: 'DE', email: 'a@t.de', phone: '+49941123' },
  contact: { email: 'a@t.de', phone: '+49941123' },
  seo: { knowsAbout: [] },
  nav: { main: [] },
};

/** @param {{ datei?: string | null, summe?: string | null, optionen?: Record<string, unknown> }} [fall] */
async function lauf({ datei = 'src/data/sitemap-lastmod.json', summe = pruefsumme(HTML), optionen = {} } = {}) {
  const r = await renderer();
  const { default: aiDiscovery } = await r.laden('src/integrations/ai-discovery/index.ts');
  const projekt = mkdtempSync(join(tmpdir(), 'cw-lastmod-verdrahtung-'));
  tempDirs.push(projekt);
  mkdirSync(join(projekt, 'src/data'), { recursive: true });
  if (datei !== null) writeFileSync(join(projekt, datei), schreibeStand({ '/': { pruefsumme: String(summe), datum: DATUM } }));
  const dist = join(projekt, 'dist');
  mkdirSync(dist);
  writeFileSync(join(dist, 'index.html'), HTML);
  writeFileSync(join(dist, 'sitemap-0.xml'), SITEMAP);

  /** @type {string[]} */
  const warnungen = [];
  /** @type {any} */
  const logger = { debug() {}, info() {}, warn: (/** @type {unknown} */ m) => warnungen.push(String(m)), error() {} };
  logger.fork = () => logger;
  process.chdir(projekt);
  try {
    await aiDiscovery({ siteData: async () => SITE_DATA, ...optionen }).hooks['astro:build:done']({ dir: pathToFileURL(`${dist}/`), logger, pages: [], routes: [] });
  } finally {
    process.chdir(start);
  }
  return { xml: readFileSync(join(dist, 'sitemap-0.xml'), 'utf-8'), warnungen: warnungen.filter((w) => w.startsWith('Sitemap-Datum:')) };
}

test('Default: passende Prüfsumme bringt das Datum in die Sitemap', async () => {
  const e = await lauf();
  assert.ok(e.xml.includes(`<loc>https://t.de/</loc><lastmod>${DATUM}</lastmod>`), e.xml);
  assert.deepEqual(e.warnungen, []);
});

test('GEGENPROBE: andere Prüfsumme, kein Datum, eine Warnung', async () => {
  const e = await lauf({ summe: '0000000000000000' });
  assert.equal(e.xml, SITEMAP);
  assert.equal(e.warnungen.length, 1, e.warnungen.join(' | '));
});

test('ohne Datei: Sitemap bytegleich, keine Warnung', async () => {
  const e = await lauf({ datei: null });
  assert.equal(e.xml, SITEMAP);
  assert.deepEqual(e.warnungen, []);
});

test('sitemapLastmodDatei zeigt auf einen anderen Ort, sitemapLastmod: false schaltet ab', async () => {
  const anders = await lauf({ datei: 'src/stand.json', optionen: { sitemapLastmodDatei: 'src/stand.json' } });
  assert.match(anders.xml, /<lastmod>/);
  const aus = await lauf({ summe: '0000000000000000', optionen: { sitemapLastmod: false } });
  assert.deepEqual(aus.warnungen, []);
  assert.equal(aus.xml, SITEMAP);
});
