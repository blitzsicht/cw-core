// @ts-check
/**
 * Antwort-Knopf in der Lead-Mail: Das Zitat „Ursprüngliche Anfrage“ geht an den Kunden zurück.
 * Seit `messageRequired: false` (blitzsicht-ops#1486) kann die Nachricht leer sein, obwohl alle
 * Klick-Fragen beantwortet sind. Vorher stand dann „(keine Nachricht)“ im Zitat (Review von #339).
 *
 * Lauf: `node --test tests/api/contact-handler-antwortzitat.test.js`
 */
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createContactHandler } from '../../src/api/contact-handler.js';

const O = 'https://kunde.de';
const ENV = { TURNSTILE_SECRET_KEY: 's', RESEND_API_KEY: 'r', CONTACT_EMAIL: 'info@kunde.de' };
const FREMD = ['TELEGRAM_BOT_TOKEN', 'TELEGRAM_CHAT_ID', 'GLITCHTIP_DSN', 'KV_REST_API_URL', 'KV_REST_API_TOKEN', 'UPSTASH_REDIS_REST_URL', 'LEAD_BCC_EMAIL'];
const echt = { fetch: globalThis.fetch, env: { ...process.env }, log: console.log, warn: console.warn };
beforeEach(() => {
  console.log = console.warn = () => {};
  for (const k of FREMD) delete process.env[k];
  Object.assign(process.env, ENV);
});
afterEach(() => {
  globalThis.fetch = echt.fetch;
  Object.assign(console, { log: echt.log, warn: echt.warn });
  for (const k of [...FREMD, ...Object.keys(ENV)]) {
    if (echt.env[k] === undefined) delete process.env[k]; else process.env[k] = echt.env[k];
  }
});

let ip = 0;
/**
 * Schickt eine Anfrage durch den echten Handler, gibt Mailtext und Zitat zurück.
 * @param {Record<string, string>} body
 */
async function mail(body) {
  /** @type {any[]} */
  const mails = [];
  globalThis.fetch = /** @type {any} */ (async (/** @type {any} */ u, /** @type {any} */ init) => {
    if (String(u).includes('api.resend.com')) mails.push(JSON.parse(init.body));
    return new Response(JSON.stringify({ success: true }), { status: 200 });
  });
  const handler = createContactHandler({
    allowedOrigins: [O], fromName: 'Kunde', subject: 'Anfrage',
    extraFields: ['anliegen', 'format', 'Seite'],
    extraFieldLabels: { anliegen: 'Anliegen', format: 'Papierformat' },
  });
  const res = { status() { return this; }, json() { return this; }, send() { return this; }, setHeader() {} };
  ip += 1;
  await handler(/** @type {any} */ ({
    method: 'POST', url: '/api/contact', headers: { origin: O, 'x-vercel-forwarded-for': `10.8.0.${ip}` },
    body: { name: 'Eva', email: 'eva@example.org', 'cf-turnstile-response': 'tok', ...body },
  }), /** @type {any} */ (res));
  assert.equal(mails.length, 1, 'genau eine Lead-Mail');
  const href = /Direkt antworten: (mailto:\S+)/.exec(mails[0].text)?.[1];
  assert.ok(href, 'kein Antwort-Link in der Mail');
  const zitat = (new URL(href).searchParams.get('body') ?? '').split('Ursprüngliche Anfrage:\n')[1];
  return { text: /** @type {string} */ (mails[0].text), zitat };
}

test('nur Klick-Fragen beantwortet: das Zitat enthält die Antworten', async () => {
  const { zitat } = await mail({ anliegen: 'Kaufen', format: 'A4 und A3' });
  assert.equal(zitat, 'Anliegen: Kaufen\nPapierformat: A4 und A3');
});

test('Antworten und Nachricht: beides steht im Zitat', async () => {
  const { zitat } = await mail({ anliegen: 'Kaufen', message: 'Bitte bis Freitag.' });
  assert.equal(zitat, 'Anliegen: Kaufen\n\nBitte bis Freitag.');
});

test('Feld ohne Label (Seitenpfad) steht in der Lead-Mail, aber nicht im Zitat', async () => {
  const { text, zitat } = await mail({ anliegen: 'Kaufen', Seite: '/rueckruf/' });
  assert.match(text, /^Seite: \/rueckruf\/$/m);
  assert.equal(zitat, 'Anliegen: Kaufen');
});

test('Gegenprobe: nur Nachricht wie bisher, ganz ohne Angaben „(keine Nachricht)“', async () => {
  assert.equal((await mail({ message: 'Hallo' })).zitat, 'Hallo');
  assert.equal((await mail({ Seite: '/kontakt/' })).zitat, '(keine Nachricht)');
});
