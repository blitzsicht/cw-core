// @ts-check
/**
 * Die Datenschutzerklärung sagt, was der Zähler mit der IP-Adresse tut (blitzsicht-ops#1514).
 * Lauf: `node --test tests/blocks/datenschutz-zaehler-adresse.test.js`
 *
 * Seit die Website die Adresse mitschickt, geht sie in die Tageskennung ein. „ohne Erfassung personenbezogener Daten“ stimmt
 * dann nicht. Geprüft wird gerendertes HTML; ohne Zählung darf der Absatz nicht erscheinen.
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { renderer, schliessen, normalize } from './_render-astro.js';

after(schliessen);

const LEGAL = {
  owner: 'Muster GmbH', company: 'Muster GmbH', form: 'GmbH', street: 'Musterweg 1', zip: '93047', city: 'Regensburg', country: 'DE',
  phone: '+49 941 000000', rechtsform: 'gmbh', register: 'none', hasUstId: false, aufsichtspflichtig: false, kammerMitglied: false,
  vsbgPflichtig: false,
};
const html = async (/** @type {boolean} */ hasPlausible) => {
  const r = await renderer();
  const aus = await r.render('src/components/blocks/DatenschutzBlock.astro', { legal: LEGAL, domain: 'muster.de', hasPlausible });
  return normalize(aus).replace(/\s+/g, ' ');
};

test('mit Zählung: Prüfsumme, Ort und Löschfrist stehen da, die alte Zusage nicht mehr', async () => {
  const h = await html(true);
  assert.match(h, /aus Ihrer IP-Adresse, der Browserkennung, der Domain dieser Site und einem täglich wechselnden Schlüssel eine Prüfsumme/);
  assert.match(h, /den ungefähren Ort ab/);
  assert.match(h, /spätestens nach drei Tagen gelöscht/);
  assert.match(h, /Art\. 6 Abs\. 1 lit\. f DSGVO/);
  assert.doesNotMatch(h, /ohne Erfassung personenbezogener Daten/);
});

test('ohne Zählung: kein Wort davon', async () => {
  assert.doesNotMatch(await html(false), /Prüfsumme|Zählserver/);
});
