// @ts-check
/**
 * Drittland und Frist für Anfragen im Block nach Art. 13: je Seite angebbar, ohne Angabe unverändert.
 *
 * Lauf: `node --test tests/blocks/infopflicht-drittland-frist.test.js`
 *
 * ANLASS (Fund 31.12.2026, blitzsicht-ops#1619): Beide Sätze standen fest im Baustein. blitzsicht.com sagte dadurch auf
 * derselben Seite „Übermittlung außerhalb der EU grundsätzlich nicht, Ausnahme Vercel“ und eine Liste mit sieben
 * Empfängern in den USA, dazu „3 Jahre“ hier und „6 Monate“ dort.
 *
 * Die Vorgabe ist wörtlich festgehalten: Ändert sie sich, ändern sich die Rechtstexte aller Kundenseiten.
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { renderer, schliessen, normalize } from './_render-astro.js';

after(schliessen);

const INFO = 'src/components/blocks/InformationspflichtBlock.astro';
const LEGAL = {
  owner: 'Erika Muster', company: 'Muster GbR', form: 'GbR', street: 'Musterweg 1', zip: '12345', city: 'Musterstadt',
  country: 'DE', phone: '+49 30 123456', rechtsform: 'gbr', register: 'none', hasUstId: false, aufsichtspflichtig: false,
  kammerMitglied: false, vsbgPflichtig: false,
};

const text = (/** @type {string} */ html) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
async function render(props = {}) {
  const r = await renderer();
  return normalize(await r.render(INFO, { legal: LEGAL, email: 'info@muster.example', ...props }));
}

const VORGABE_DRITTLAND = 'Eine Datenübermittlung in Länder außerhalb der EU/EWR findet grundsätzlich nicht statt. Ausnahme: '
  + 'Web-Hosting bei Vercel Inc. (USA) im Rahmen unserer Website. Vercel ist nach dem EU-US Data Privacy Framework (DPF) '
  + 'zertifiziert; die Übermittlung basiert auf Art. 45 DSGVO (Angemessenheitsbeschluss). Details siehe Datenschutzerklärung.';
const VORGABE_FRIST = 'Angebote / Anfragen ohne Vertragsabschluss: in der Regel 3 Jahre (Verjährungsfrist nach § 195 BGB).';

test('ohne Angabe bleiben beide Sätze wörtlich wie bisher', async () => {
  const t = text(await render());
  assert.ok(t.includes(VORGABE_DRITTLAND), t.slice(t.indexOf('6. Übermittlung'), t.indexOf('7. Speicherdauer')));
  assert.ok(t.includes(VORGABE_FRIST));
});

test('drittland ersetzt den ganzen Satz, der Verweis auf die Datenschutzerklärung bleibt', async () => {
  const html = await render({ drittland: 'Einige Empfänger verarbeiten Daten auch in den USA.' });
  const t = text(html);
  assert.ok(t.includes('Einige Empfänger verarbeiten Daten auch in den USA. Details siehe Datenschutzerklärung.'));
  assert.ok(!t.includes('grundsätzlich nicht statt') && !t.includes('Ausnahme: Web-Hosting'), 'die Vorgabe steht noch daneben');
  assert.ok(t.includes(VORGABE_FRIST), 'die andere Angabe darf sich nicht mitändern');
});

test('anfragenFrist ersetzt nur die Frist für Anfragen ohne Vertrag', async () => {
  const t = text(await render({ anfragenFrist: '6 Monate nach dem letzten Kontakt' }));
  assert.ok(t.includes('Angebote / Anfragen ohne Vertragsabschluss: 6 Monate nach dem letzten Kontakt.'));
  assert.ok(!t.includes('3 Jahre'), 'die Vorgabe steht noch daneben');
  assert.ok(t.includes(VORGABE_DRITTLAND) && t.includes('6 Jahre nach § 257 Abs. 4 HGB'), 'andere Sätze haben sich mitgeändert');
});

test('genau ein Punkt am Ende, gleich wie die Angabe aufhört', async () => {
  for (const [drittland, anfragenFrist] of [['Einige Daten gehen in die USA', '6 Monate'], ['Einige Daten gehen in die USA. ', '6 Monate. ']]) {
    const t = text(await render({ drittland, anfragenFrist }));
    assert.ok(t.includes('Einige Daten gehen in die USA. Details siehe'), t.slice(t.indexOf('6. Übermittlung'), t.indexOf('7. Speicherdauer')));
    assert.ok(t.includes('ohne Vertragsabschluss: 6 Monate. Nach Ablauf'), t.slice(t.indexOf('Angebote / Anfragen'), t.indexOf('Angebote / Anfragen') + 90));
  }
});

test('leere Angaben zählen wie keine: nie eine Überschrift ohne Text', async () => {
  const t = text(await render({ drittland: '', anfragenFrist: '  ' }));
  assert.ok(t.includes(VORGABE_DRITTLAND) && t.includes(VORGABE_FRIST));
});

test('Angaben sind Text, kein HTML', async () => {
  const html = await render({ drittland: '<img src=x>', anfragenFrist: '<b>nie</b>' });
  assert.ok(!html.includes('<img src=x') && !html.includes('<b>nie'));
});
