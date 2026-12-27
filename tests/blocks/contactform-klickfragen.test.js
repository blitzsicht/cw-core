// @ts-check
/**
 * Klick-Fragen im Kontaktformular: `extraFields` mit `type: 'radio'`,
 * `extraFieldsPosition: 'zuerst'` und `messageRequired: false` (nur `formType="contact"`).
 *
 * Lauf: `node --test tests/blocks/contactform-klickfragen.test.js`
 *
 * ANLASS (27.12.2026): Vergleich mit zwei Lead-Portalen für Kopierer. Beide fragen zuerst
 * per Klick nach dem Bedarf und erst danach nach den Kontaktdaten. Unser Formular verlangt
 * einen selbst geschriebenen Text. Ob Klick-Fragen mehr Anfragen bringen, ist NICHT gemessen.
 *
 * Geprüft wird GERENDERTES HTML (Astro-Container, s. `_render-astro.js`). Dass das Markup
 * ohne die neuen Props gleich bleibt, prüfen die Schnappschüsse in
 * `contactform-pflichtfelder.test.js`; hier steht nur die Gegenprobe der Defaults.
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { renderer, schliessen, normalize } from './_render-astro.js';
import { checkWebMcpForms } from '../../src/integrations/ai-discovery/webmcp-form-check.js';

after(schliessen);

const FORM = 'src/components/forms/ContactForm.astro';
const BASIS = { actionUrl: '/api/contact', turnstileSiteKey: 'test-sitekey', fallbackEmail: 'info@example.org', siteName: 'Testkunde' };
const FRAGEN = [
  { name: 'Format', label: 'Welches Format brauchen Sie?', type: 'radio', options: ['A4', 'A3 und A4'] },
  { name: 'Farbe', label: 'Farbe oder Schwarzweiß?', type: 'radio', required: true, options: ['Farbe', 'Schwarzweiß'] },
];

/** @param {Record<string, unknown>} props */
async function form(props) {
  const r = await renderer();
  const html = normalize(await r.render(FORM, { ...BASIS, ...props }));
  const m = /<form\b[\s\S]*?<\/form>/.exec(html);
  assert.ok(m, 'kein <form> im Markup');
  return m[0];
}

/** Sichtbare Feldnamen in Markup-Reihenfolge, Radios je Gruppe einmal. @param {string} html */
function reihenfolge(html) {
  const namen = [...html.matchAll(/<(?:input|textarea|select)\b([^>]*)>/g)]
    .filter(([, a]) => !/type="hidden"/.test(a))
    .map(([, a]) => /\bname="([^"]*)"/.exec(a)?.[1] ?? '')
    .filter((n) => n !== 'botcheck' && n !== 'url_honey');
  return namen.filter((n, i) => namen.indexOf(n) === i);
}

/** @param {string} html @param {string} name */
const radios = (html, name) => [...html.matchAll(/<input\b([^>]*type="radio"[^>]*)>/g)].map(([, a]) => a).filter((a) => a.includes(`name="${name}"`));

test('radio: je Frage eine Gruppe mit legend, je Antwort ein Radio mit Wert, keine Vorauswahl', async () => {
  const html = await form({ extraFields: FRAGEN });
  assert.equal((html.match(/<fieldset\b/g) ?? []).length, 2);
  assert.match(html, /<legend[^>]*>Welches Format brauchen Sie\?/);
  const format = radios(html, 'Format');
  assert.deepEqual(format.map((a) => /\bvalue="([^"]*)"/.exec(a)?.[1]), ['A4', 'A3 und A4']);
  assert.ok(format.every((a) => !/\schecked/.test(a)), 'eine Vorauswahl würde als Antwort gesendet');
});

test('radio: Pflicht setzt required und Stern, sonst steht „(optional)“ in der legend', async () => {
  const html = await form({ extraFields: FRAGEN });
  assert.ok(radios(html, 'Farbe').every((a) => /\srequired/.test(a)));
  assert.ok(radios(html, 'Format').every((a) => !/\srequired/.test(a)));
  const legenden = [...html.matchAll(/<legend[^>]*>([\s\S]*?)<\/legend>/g)].map((m) => m[1]);
  assert.match(legenden[0], /\(optional\)/);
  assert.match(legenden[1], /aria-hidden="true"[^>]*>\*/);
  assert.doesNotMatch(legenden[1], /\(optional\)/);
});

test('radio: jede Antwort hat ein eigenes Label, das den Klick auf den Text annimmt', async () => {
  const html = await form({ extraFields: [FRAGEN[0]] });
  const labels = [...html.matchAll(/<label\b[^>]*>\s*<input\b[^>]*type="radio"[^>]*>\s*<span[^>]*>([^<]*)<\/span>\s*<\/label>/g)].map((m) => m[1]);
  assert.deepEqual(labels, ['A4', 'A3 und A4']);
});

test('extraFieldsPosition „zuerst“: Fragen vor den Kontaktdaten, Nachricht am Ende', async () => {
  const html = await form({ extraFields: FRAGEN, extraFieldsPosition: 'zuerst', phone: 'optional' });
  assert.deepEqual(reihenfolge(html), ['Format', 'Farbe', 'name', 'email', 'telefon', 'company', 'message']);
});

test('Gegenprobe: ohne extraFieldsPosition stehen die Felder wie bisher vor der Nachricht', async () => {
  const html = await form({ extraFields: FRAGEN, phone: 'optional' });
  assert.deepEqual(reihenfolge(html), ['name', 'email', 'telefon', 'company', 'Format', 'Farbe', 'message']);
});

test('messageRequired: false macht nur die Nachricht freiwillig', async () => {
  const html = await form({ messageRequired: false });
  const ta = /<textarea\b[^>]*name="message"[^>]*>/.exec(html)?.[0] ?? '';
  assert.ok(ta, 'Nachricht muss als Feld bleiben');
  assert.doesNotMatch(ta, /\srequired/);
  assert.match(html, /<label for="cf-message"[^>]*>Nachricht <span class="optional"[^>]*>\(optional\)/);
  for (const n of ['name', 'email']) assert.match(html, new RegExp(`<input[^>]*name="${n}"[^>]*\\srequired`));
});

test('Gegenprobe: ohne messageRequired bleibt die Nachricht Pflicht', async () => {
  assert.match(await form({}), /<textarea\b[^>]*name="message"[^>]*\srequired/);
});

test('agentTool: Radios tragen eine Beschreibung, der WebMCP-Guard meldet nichts', async () => {
  const html = await form({ extraFields: FRAGEN, agentTool: true });
  assert.ok(radios(html, 'Format').every((a) => /toolparamdescription="Welches Format brauchen Sie\? \(optional\)"/.test(a)));
  assert.deepEqual(checkWebMcpForms([{ page: '/kontakt', html }]), []);
});

/**
 * Dunkle Seiten überschreiben nur `.contact-form label` und die Textfelder (customer-platzfrei,
 * tokens.css). Eine feste helle Fläche unter der Antwort ergäbe dort Hell auf Weiß (Review #339).
 * Geprüft wird die Quelle, die Farben im Browser misst dieser Test nicht.
 */
test('radio: Antwort ohne eigene Fläche, Frage und Label teilen sich eine Farbvariable', async () => {
  const css = /<style>([\s\S]*?)<\/style>/.exec(await readFile(new URL(`../../${FORM}`, import.meta.url), 'utf8'))?.[1] ?? '';
  const regeln = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .map(([, s, d]) => ({ sel: s.split(',').map((t) => t.trim()), dekl: d }));
  /** Letzter Wert einer Eigenschaft für genau diesen Selektor. @param {string} sel @param {string} prop */
  const wert = (sel, prop) => regeln.filter((r) => r.sel.includes(sel))
    .flatMap((r) => [...r.dekl.matchAll(new RegExp(`(?:^|[;\\s])${prop}:\\s*([^;]+)`, 'g'))].map((m) => m[1].trim())).at(-1);
  assert.equal(wert('.contact-form input', 'background'), '#fff', 'Kontrolle: der Leser findet Regeln');
  assert.equal(wert('.contact-form .form-choice-option', 'background'), 'transparent');
  const label = wert('.contact-form label', 'color');
  assert.match(label ?? '', /^var\(--form-label-color,/);
  assert.equal(wert('.contact-form .form-choice legend', 'color'), label);
});
