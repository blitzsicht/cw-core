// @ts-check
/**
 * AddOnsSection.astro: Die Kategorie-Knöpfe sind ein Filter und melden ihren Zustand.
 *
 * Lauf: `node --test tests/blocks/addons-filter.test.js`
 *
 * Bis v0.204.0 gaben sich die Knöpfe als Reiter aus (`role="tab"`), ohne `aria-selected`: Welches
 * Thema aktiv war, sah man nur. Das alte Markup liegt als Fixture bei und muss hier durchfallen.
 * Sonst wäre die Prüfung auch dann grün, wenn sie gar keine Knöpfe mehr fände.
 *
 * Das Verhalten beim Klicken prüft e2e/faq-filter.spec.ts.
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderer, schliessen, normalize } from './_render-astro.js';

after(schliessen);

const DATEI = 'src/components/blocks/AddOnsSection.astro';
const ALT = readFileSync(resolve(import.meta.dirname, 'fixtures/addons-filter-v0.204.0.html'), 'utf8');
const ITEMS = [
  { slug: 'termin', name: 'Termin', description: 'a', price: '29 €', priceModel: 'monthly', category: 'booking' },
  { slug: 'artikel', name: 'Artikel', description: 'b', price: '80 €', priceModel: 'one-time', category: 'content' },
  { slug: 'standort', name: 'Standort', description: 'c', price: '200 €', priceModel: 'one-time', category: 'seo' },
];

/** @param {Record<string, unknown>} [props] */
async function html(props = {}) {
  const r = await renderer();
  return normalize(await r.render(DATEI, { items: ITEMS, ...props }));
}

/** Alle Filterknöpfe als Start-Tags. @param {string} h */
const knoepfe = (h) => [...h.matchAll(/<button[^>]*class="category-tab"[^>]*>/g)].map((m) => m[0]);

/** Mängel am Filter-Markup; leer heißt in Ordnung. @param {string} h @returns {string[]} */
function maengel(h) {
  const m = [];
  const k = knoepfe(h);
  if (k.length === 0) m.push('keine Filterknöpfe');
  if (/role="tab(list)?"/.test(h)) m.push('gibt sich als Reiter aus');
  if (!/<div[^>]*role="group"[^>]*aria-label="[^"]+"/.test(h)) m.push('Gruppe ohne Namen');
  if (k.some((t) => !/aria-pressed="(true|false)"/.test(t))) m.push('Knopf ohne aria-pressed');
  if (k.filter((t) => /aria-pressed="true"/.test(t)).length !== 1) m.push('nicht genau ein aktiver Knopf');
  if (k.some((t) => !/type="button"/.test(t))) m.push('Knopf ohne type="button"');
  return m;
}

test('1. Filterknöpfe: benannte Gruppe, genau einer aktiv, keine Reiter', async () => {
  const h = await html();
  assert.deepEqual(maengel(h), []);
  assert.equal(knoepfe(h).length, 4, '„Alle“ plus drei Themen');
});

test('2. Gegenprobe: das Markup aus v0.204.0 fällt durch', () => {
  assert.equal(knoepfe(ALT).length, 3, 'Fixture enthält keine Knöpfe mehr, die Gegenprobe prüft nichts');
  assert.deepEqual(maengel(ALT), [
    'gibt sich als Reiter aus',
    'Gruppe ohne Namen',
    'Knopf ohne aria-pressed',
    'nicht genau ein aktiver Knopf',
    'Knopf ohne type="button"',
  ]);
});

test('3. Am Anfang ist „Alle“ aktiv und steht vorn', async () => {
  const erster = knoepfe(await html())[0];
  assert.match(erster, /data-category="alle"/);
  assert.match(erster, /aria-pressed="true"/);
});

test('4. Ein einziges Thema: kein Filter', async () => {
  assert.equal(knoepfe(await html({ filterCategory: 'content' })).length, 0);
  assert.equal(knoepfe(await html({ items: ITEMS.slice(0, 1) })).length, 0);
});

test('5. Sprungziel: „addons“ als Standard, eigene id möglich', async () => {
  assert.match(await html(), /<section[^>]*id="addons"/);
  assert.match(await html({ id: 'extras' }), /<section[^>]*id="extras"/);
});
