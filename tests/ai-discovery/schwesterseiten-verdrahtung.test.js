// @ts-check
/**
 * Verdrahtung des Ortsseiten-Schutzes im echten `astro:build:done`-Hook: Ruft `index.ts` das
 * Modul auf, und greifen die drei Optionen?
 *
 * Lauf: `node --test tests/ai-discovery/schwesterseiten-verdrahtung.test.js`
 * Die Logik-Proben stehen in `src/integrations/ai-discovery/schwesterseiten-check.test.mjs`.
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
after(async () => {
  for (const d of tempDirs) rmSync(d, { recursive: true, force: true });
  await schliessen();
});

/** @param {string} name @param {number} n */
const text = (name, n) => Array.from({ length: n }, (_, i) => `${name}${i}`).join(' ');
/** @param {string} inhalt */
const html = (inhalt) => '<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>Test</title></head>'
  + `<body><main><h1>Seite</h1><p>${inhalt}</p></main><footer><a href="tel:+49941123">0941 123</a></footer></body></html>`;
const ORTE = ['adorf', 'bdorf', 'cdorf', 'ddorf'];
/** Dieselbe Vorlage, nur der Ort wechselt. */
const GLEICH = Object.fromEntries(ORTE.map((o) => [`dach/${o}`, html(`${text('satz', 150)} ${o} ${text('rest', 150)}`)]));
/** Eigener Text je Ort. */
const EIGEN = Object.fromEntries(ORTE.map((o) => [`dach/${o}`, html(text(o, 300))]));
const SITE_DATA = {
  name: 'Test', url: 'https://t.de', description: 'Test', tagline: 'T', leistungen: [], faqs: [],
  legal: { owner: 'Max Test', form: 'Einzelunternehmen', street: 'Str. 1', zip: '93047', city: 'Regensburg', country: 'DE', email: 'a@t.de', phone: '+49941123' },
  contact: { email: 'a@t.de', phone: '+49941123' },
  seo: { knowsAbout: [] },
  nav: { main: [] },
};

/** @param {Record<string, string>} seiten @param {Record<string, unknown>} [optionen] */
async function lauf(seiten, optionen = {}) {
  const r = await renderer();
  const { default: aiDiscovery } = await r.laden('src/integrations/ai-discovery/index.ts');
  const dist = mkdtempSync(join(tmpdir(), 'cw-schwesterseiten-'));
  tempDirs.push(dist);
  for (const [pfad, inhalt] of Object.entries({ '': html(text('start', 200)), ...seiten })) {
    mkdirSync(join(dist, pfad), { recursive: true });
    writeFileSync(join(dist, pfad, 'index.html'), inhalt);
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
    error() {},
  };
  logger.fork = () => logger;
  const hook = aiDiscovery({ siteData: async () => SITE_DATA, ...optionen }).hooks['astro:build:done'];
  /** @type {Error | null} */
  let fehler = null;
  try {
    await hook({ dir: pathToFileURL(`${dist}/`), logger, pages: [], routes: [] });
  } catch (e) {
    fehler = /** @type {Error} */ (e);
  }
  const nur = (/** @type {string[]} */ z) => z.filter((w) => w.startsWith('Ortsseiten-Schutz:'));
  return { warnungen: nur(warnungen), infos: nur(infos), fehler };
}

test('Default: Serie fast gleicher Seiten gibt eine Warnung, der Build läuft weiter', async () => {
  const e = await lauf(GLEICH);
  assert.equal(e.fehler, null);
  assert.equal(e.warnungen.length, 1, e.warnungen.join(' | '));
  assert.match(e.warnungen[0], /4 fast gleiche Seiten unter \/dach\//);
  assert.deepEqual(e.infos, []);
});

test('GEGENPROBE: eigener Text je Ort, keine Warnung, grüne Zeile mit Seitenzahl', async () => {
  const e = await lauf(EIGEN, { strictSchwesterseiten: true });
  assert.equal(e.fehler, null);
  assert.deepEqual(e.warnungen, []);
  assert.match(e.infos.join(), /✓ 5 Seite\(n\)/);
});

test('strictSchwesterseiten bricht den Build ab', async () => {
  const e = await lauf(GLEICH, { strictSchwesterseiten: true });
  assert.match(String(e.fehler?.message), /strictSchwesterseiten=true/);
});

test('checkSchwesterseiten: false und eine Ausnahme schalten ab', async () => {
  const aus = await lauf(GLEICH, { checkSchwesterseiten: false, strictSchwesterseiten: true });
  assert.deepEqual([aus.fehler, aus.warnungen, aus.infos], [null, [], []]);
  const ausnahme = await lauf(GLEICH, { schwesterseitenAusnahmen: ['dach/'], strictSchwesterseiten: true });
  assert.deepEqual([ausnahme.fehler, ausnahme.warnungen], [null, []]);
});

test('ohne genug Text: „nicht geprüft“ statt grün', async () => {
  const e = await lauf({ '': html('kurz') });
  assert.match(e.infos.join(), /\? keine Seite .* nicht geprüft/);
});
