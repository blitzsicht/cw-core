// @ts-check
/**
 * Selbsttest.astro, echt gerendert (blitzsicht-ops#1481).
 *
 * Lauf: `node --test tests/blocks/selbsttest.test.js`
 *
 * Das Verhalten im Browser (Fokus, Einblendung, Plausible-Aufrufe zur Laufzeit) prüft
 * e2e/selbsttest.spec.ts. Hier steht, was sich am ausgelieferten Markup und am Quelltext des
 * Bausteins entscheiden lässt.
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderer, schliessen, normalize } from './_render-astro.js';
import { analyze } from '../../scripts/lint/cta-double-fire-check.mjs';
import { OPTIONAL_GOALS, CORE_GOALS } from '../../scripts/onboard/plausible-goals.mjs';

after(schliessen);

const DATEI = 'src/components/blocks/Selbsttest.astro';
const FRAGEN = [
  { text: 'Erste Frage?', antworten: [{ text: 'Nein', punkte: 0 }, { text: 'Ja', punkte: 1 }] },
  { text: 'Zweite Frage?', antworten: [{ text: 'Nein', punkte: 0 }, { text: 'Ja', punkte: 1 }] },
];
const FRAGEN_ANDERS = [
  { text: 'Ganz andere Frage?', antworten: [{ text: 'A', punkte: 0 }, { text: 'B', punkte: 2 }] },
];
const ERGEBNISSE = [
  { ab: 0, titel: 'Wenig', text: 'Text eins' },
  { ab: 2, titel: 'Viel', text: 'Text zwei', link: { href: '/kontakt/', text: 'Anfrage senden' } },
];

/** @param {Record<string, unknown>} props */
async function html(props) {
  const r = await renderer();
  return normalize(await r.render(DATEI, { fragen: FRAGEN, ergebnisse: ERGEBNISSE, ...props }));
}

/** Alle `name`-Werte der Radios. @param {string} h */
const radioNamen = (h) =>
  [...h.matchAll(/<input[^>]*type="radio"[^>]*>/g)].map((m) => m[0].match(/name="([^"]*)"/)?.[1] ?? '');

test('1. Vier Tests auf einer Seite: jede Frage ist eine eigene Radio-Gruppe, Präfixe verschieden', async () => {
  const r = await renderer();
  const h = normalize(await r.render('tests/blocks/fixtures/selbsttest-zwei.astro'));
  const namen = radioNamen(h);
  // 3 Tests mit 2 Fragen à 2 Antworten, 1 Test mit 1 Frage à 2 Antworten.
  assert.equal(namen.length, 3 * 4 + 2);
  assert.equal(new Set(namen).size, 3 * 2 + 1, 'gleiche Namen würden zwei Tests zu einer Gruppe verschmelzen');
  const ids = [...h.matchAll(/class="selbsttest-block" id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(ids.length, 4);
  assert.equal(new Set(ids).size, 4, `Präfixe: ${ids.join(', ')}`);
  assert.ok(ids.includes('mit-id'));
});

test('2. Ohne id: Präfix ist deterministisch, mit verschiedenen Fragen verschieden', async () => {
  const a = radioNamen(await html({}));
  const b = radioNamen(await html({}));
  assert.deepEqual(a, b);
  assert.ok(a.every((n) => n.startsWith('selbsttest-')), a.join());
  assert.notEqual(a[0], radioNamen(await html({ fragen: FRAGEN_ANDERS }))[0]);
});

test('3. Mit id: id ist Präfix der Radio-Namen und Anker', async () => {
  const h = await html({ id: 'mein-test' });
  assert.deepEqual(radioNamen(h), ['mein-test-frage-0', 'mein-test-frage-0', 'mein-test-frage-1', 'mein-test-frage-1']);
  assert.match(h, /id="mein-test"/);
});

test('4. Ohne Überschrift sind die Ergebnistitel h2, mit Überschrift h3 unter einer h2', async () => {
  const ohne = await html({});
  assert.equal([...ohne.matchAll(/<h2\b/g)].length, 2, 'zwei Ergebnistitel als h2');
  assert.equal([...ohne.matchAll(/<h3\b/g)].length, 0);
  assert.doesNotMatch(ohne, /class="selbsttest-ueberschrift"/);

  const mit = await html({ ueberschrift: 'Welche Seite passt?', einleitung: 'Zwei Fragen.' });
  assert.equal([...mit.matchAll(/<h2\b/g)].length, 1, 'genau eine h2: die Überschrift');
  assert.equal([...mit.matchAll(/<h3\b[^>]*data-titel/g)].length, 2, 'Ergebnistitel als h3');
  assert.match(mit, /<h2 class="selbsttest-ueberschrift"[^>]*>Welche Seite passt\?<\/h2>/);
  assert.match(mit, /<p class="selbsttest-einleitung">Zwei Fragen\.<\/p>/);
  assert.match(mit, /aria-labelledby="[^"]+-titel"/);
  // Jeder Ergebnistitel bleibt fokussierbar, sonst geht der Fokus beim Ergebnis ins Leere.
  assert.equal([...mit.matchAll(/<h3\b[^>]*tabindex="-1"/g)].length, 2);
});

test('5. Link nur an dem Ergebnis, das einen hat, als normales <a> im Ergebnis', async () => {
  const h = await html({});
  const links = [...h.matchAll(/<a\b[^>]*class="selbsttest-link"[^>]*>([^<]*)<\/a>/g)];
  assert.equal(links.length, 1);
  assert.match(links[0][0], /href="\/kontakt\/"/);
  assert.equal(links[0][1], 'Anfrage senden');
  assert.match(h, /<section class="selbsttest-ergebnis"[^>]*data-ab="2"[^>]*>(?:(?!<\/section>)[\s\S])*<a class="selbsttest-link"/);
  const ohne = await html({ ergebnisse: ERGEBNISSE.map(({ link, ...rest }) => rest) });
  assert.doesNotMatch(ohne, /selbsttest-link/);
});

test('6. Formular: method="dialog", novalidate, kein action, Skript direkt dahinter', async () => {
  const h = await html({});
  const form = h.match(/<form\b[^>]*>/)?.[0] ?? '';
  assert.match(form, /method="dialog"/);
  assert.match(form, /novalidate/);
  assert.doesNotMatch(form, /\baction=/);
  assert.match(h, /<\/form>\s*<script>/);
  assert.match(h, /<form\b[^>]*>\s*<script>/, 'Ansicht steht fest, bevor die erste Frage eingelesen ist (ops#1493)');
  assert.match(h, /document\.currentScript\?\.previousElementSibling/);
  assert.equal([...h.matchAll(/<fieldset\b/g)].length, 2);
  assert.equal([...h.matchAll(/<legend>/g)].length, 2);
});

test('7. Ohne `ereignisse` steht kein Ereignisname im Formular; mit ihnen genau die gesetzten', async () => {
  assert.doesNotMatch(await html({}), /data-ereignis-/);
  assert.doesNotMatch(await html({ ereignisse: {} }), /data-ereignis-/);
  const nurFertig = await html({ ereignisse: { fertig: 'Selbsttest fertig' } });
  assert.match(nurFertig, /data-ereignis-fertig="Selbsttest fertig"/);
  assert.doesNotMatch(nurFertig, /data-ereignis-gestartet/);
  const beide = await html({ ereignisse: { gestartet: 'Selbsttest gestartet', fertig: 'Selbsttest fertig' } });
  assert.match(beide, /data-ereignis-gestartet="Selbsttest gestartet"/);
  assert.match(beide, /data-ereignis-fertig="Selbsttest fertig"/);
});

test('8. Skript meldet nur den Namen: kein zweites Argument, kein Speicher, kein Netz', () => {
  const quelle = readFileSync(DATEI, 'utf8');
  const skripte = [...quelle.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  assert.equal(skripte.length, 2, 'eins wählt die Ansicht, eins verdrahtet');
  const skript = skripte.join('\n');
  assert.ok(skript.length > 500, 'Skript gefunden');
  const aufrufe = [...skript.matchAll(/window\.plausible\(([^)]*)\)/g)];
  assert.equal(aufrufe.length, 1, 'genau ein Aufruf');
  assert.equal(aufrufe[0][1].trim(), 'name', 'nur der Name, kein props');
  assert.doesNotMatch(skript, /props|localStorage|sessionStorage|document\.cookie|fetch\(|sendBeacon|XMLHttpRequest/);
});

test('9. Reduced Motion: Transition nur auf den bewegten Elementen, nie auf `*`', () => {
  const quelle = readFileSync(DATEI, 'utf8');
  const stil = quelle.match(/<style>([\s\S]*)<\/style>/)?.[1] ?? '';
  const block = stil.match(/@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n  \}/)?.[1] ?? '';
  assert.match(block, /transition-duration/, 'Regel unter Reduced Motion gefunden');
  const selektoren = block.replace(/\/\*[\s\S]*?\*\//g, '').split('{')[0];
  assert.doesNotMatch(selektoren, /(^|[\s,])\*([\s,]|$)/, `Selektor unter Reduced Motion: ${selektoren.trim()}`);
  assert.match(selektoren, /\.selbsttest--bewegt/);
});

test('10. Nullfassung: bewegung={false} setzt die Bewegungsklasse nicht', async () => {
  assert.match(await html({}), /class="selbsttest selbsttest--bewegt"/);
  assert.doesNotMatch(await html({ bewegung: false }), /selbsttest--bewegt/);
});

test('11. Plausible-SSOT: Konstanten und optionale Goals tragen dieselben zwei Namen, kein Kern-Goal', async () => {
  const { PlausibleEvents } = await (await renderer()).laden('src/components/analytics/plausible-events.ts');
  assert.equal(PlausibleEvents.SelbsttestGestartet, 'Selbsttest gestartet');
  assert.equal(PlausibleEvents.SelbsttestFertig, 'Selbsttest fertig');
  for (const name of [PlausibleEvents.SelbsttestGestartet, PlausibleEvents.SelbsttestFertig]) {
    assert.ok(OPTIONAL_GOALS.some((g) => g.type === 'event' && g.value === name), `${name} fehlt in OPTIONAL_GOALS`);
    assert.ok(!CORE_GOALS.some((g) => g.value === name), `${name} darf kein Kern-Goal sein`);
  }
  for (const g of OPTIONAL_GOALS.filter((g) => g.value.startsWith('Selbsttest'))) {
    assert.match(g.note, /keine Props, nie Antworten/);
  }
});

test('12. Das Formular trägt `data-cw-form-tracked`: „Weiter“ zählt nicht als „Form Submit“ (Conversion)', async () => {
  assert.match(await html({}), /<form\b[^>]*\sdata-cw-form-tracked[\s>=]/);
  const quelle = readFileSync(DATEI, 'utf8');
  const befund = analyze(DATEI, quelle);
  assert.equal(befund.formViolation, false, 'cta-double-fire-check: submit-Listener ohne Marker');
  assert.equal(befund.violation, false);
});

test('13. Jede mögliche Punktsumme hat ein Ergebnis, sonst bricht der Build ab (Review #321)', async () => {
  // Kleinste Summe hier 0 + 0 = 0. Ergebnisse erst ab 1: Wer zweimal „Nein“ wählt, sähe eine leere Karte.
  await assert.rejects(
    html({ ergebnisse: [{ ab: 1, titel: 'Etwas', text: 'x' }, { ab: 2, titel: 'Viel', text: 'y' }] }),
    /Selbsttest: kleinste mögliche Punktsumme 0 liegt unter dem kleinsten `ab` 1/,
  );
  await assert.rejects(html({ ergebnisse: [] }), /Selbsttest: `ergebnisse` ist leer/);
  // Grenzfall: kleinste Summe 2 (nur Antworten mit Punkten), kleinstes `ab` 2 ist gültig.
  const nurPunkte = [{ text: 'F?', antworten: [{ text: 'A', punkte: 2 }, { text: 'B', punkte: 3 }] }];
  const h = await html({ fragen: nurPunkte, ergebnisse: [{ ab: 2, titel: 'Zwei', text: 'z' }] });
  assert.match(h, /data-ab="2"/);
});
