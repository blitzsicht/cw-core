import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildOutboundUrl } from '../src/utils/outbound-url.js';

const UTM = { source: 'siluri.de', campaign: 'referenzen', content: 'kachel' };
const KENNUNG = 'utm_source=siluri.de&utm_medium=referral&utm_campaign=referenzen&utm_content=kachel';

test('hängt die Kennung an eine schlichte URL', () => {
  assert.equal(buildOutboundUrl('https://www.kunde.de/', UTM), `https://www.kunde.de/?${KENNUNG}`);
});

test('bestehende Parameter bleiben wörtlich, die Kennung kommt mit & dahinter', () => {
  const url = 'https://wa.me/49170?text=Hallo!%20Frage';
  assert.equal(buildOutboundUrl(url, UTM), `${url}&${KENNUNG}`);
});

test('der #anker bleibt am Ende', () => {
  assert.equal(
    buildOutboundUrl('https://kunde.de/seite?x=1#kontakt', UTM),
    `https://kunde.de/seite?x=1&${KENNUNG}#kontakt`,
  );
  assert.equal(buildOutboundUrl('https://kunde.de/#oben', UTM), `https://kunde.de/?${KENNUNG}#oben`);
});

test('endet die URL auf ? oder &, kommt kein zweiter Trenner dazu', () => {
  assert.equal(buildOutboundUrl('https://kunde.de/?', UTM), `https://kunde.de/?${KENNUNG}`);
  assert.equal(buildOutboundUrl('https://kunde.de/?a=1&', UTM), `https://kunde.de/?a=1&${KENNUNG}`);
});

test('eine vorhandene utm-Kennung bleibt unangetastet (auch in Großschreibung)', () => {
  const url = 'https://blitzsicht.com/?utm_source=x.de&utm_medium=footer';
  assert.equal(buildOutboundUrl(url, UTM), url);
  assert.equal(buildOutboundUrl('https://a.de/?UTM_Source=y', UTM), 'https://a.de/?UTM_Source=y');
});

test('relative Pfade, mailto, tel, protokollrelativ und Unsinn bleiben unverändert', () => {
  for (const url of ['/kontakt', '#anker', 'mailto:a@b.de', 'tel:+49941', '//kunde.de/', 'https://', '']) {
    assert.equal(buildOutboundUrl(url, UTM), url, url);
  }
});

test('medium ist überschreibbar, content optional', () => {
  assert.equal(
    buildOutboundUrl('https://a.de/', { source: 's.de', campaign: 'c', medium: 'partner' }),
    'https://a.de/?utm_source=s.de&utm_medium=partner&utm_campaign=c',
  );
});

test('Werte werden kodiert', () => {
  assert.equal(
    buildOutboundUrl('https://a.de/', { source: 's.de', campaign: 'a b&c', content: 'ä/ö' }),
    'https://a.de/?utm_source=s.de&utm_medium=referral&utm_campaign=a%20b%26c&utm_content=%C3%A4%2F%C3%B6',
  );
});

test('ohne source oder campaign bricht der Aufruf (sonst ginge still ein Link ohne Kennung raus)', () => {
  assert.throws(() => buildOutboundUrl('https://a.de/', { source: '', campaign: 'c' }), TypeError);
  assert.throws(() => buildOutboundUrl('https://a.de/', { source: 's.de', campaign: ' ' }), TypeError);
  // Nicht-http bleibt auch ohne utm-Angaben ruhig: der Aufrufer darf jeden href durchreichen.
  assert.equal(buildOutboundUrl('/intern', /** @type {any} */ ({})), '/intern');
});

test('Leerraum vorn und hinten fällt weg, die Kennung hängt an der sauberen URL (Review cw-core#315)', () => {
  // Hinten: sonst stünde das Leerzeichen vor `?utm_…`, der Browser machte daraus den Pfad `/%20` (404).
  // Vorn: sonst schlüge die Schema-Prüfung fehl und der Link ginge still ohne Kennung raus.
  for (const url of ['https://www.kunde.de/ ', 'https://www.kunde.de/\n', 'https://www.kunde.de/\t', 'https://www.kunde.de/ ', ' https://www.kunde.de/', '\n https://www.kunde.de/ \n']) {
    assert.equal(buildOutboundUrl(url, UTM), `https://www.kunde.de/?${KENNUNG}`, JSON.stringify(url));
  }
  assert.equal(buildOutboundUrl(' https://kunde.de/seite?x=1#kontakt ', UTM), `https://kunde.de/seite?x=1&${KENNUNG}#kontakt`);
  // Was unverändert zurückkommt, bleibt byte-gleich (auch mit Leerraum): die Funktion bessert nur, was sie kennzeichnet.
  assert.equal(buildOutboundUrl(' /kontakt ', UTM), ' /kontakt ');
  assert.equal(buildOutboundUrl(' https://a.de/?utm_source=x ', UTM), ' https://a.de/?utm_source=x ');
});
