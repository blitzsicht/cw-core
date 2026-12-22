// @ts-check
/**
 * Ausfälle fremder Dienste dürfen keine Anfrage kosten, und ein Defekt muss auffallen.
 * Alle Fälle laufen durch den echten createContactHandler, nur `fetch` ist ersetzt.
 * Gemessen vor dem Fix (22.12.2026): siteverify-Ausfall → 500 ohne Meldung, falsches Secret →
 * 400 ohne Meldung, ein 503 von Resend → Fehler beim Besucher, 11 von 21 Nachrichtenlängen
 * ergaben eine von Telegram abgelehnte Rettungsmeldung.
 */
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createContactHandler } from '../../src/api/contact-handler.js';
import { sendeMail } from '../../src/api/zustellung.js';

const O = 'https://kunde.de';
const ENV = {
  TURNSTILE_SECRET_KEY: 's', RESEND_API_KEY: 'r', CONTACT_EMAIL: 'info@kunde.de',
  TELEGRAM_BOT_TOKEN: 't', TELEGRAM_CHAT_ID: '1', GLITCHTIP_DSN: 'https://k@g.de/1', PROJECT_NAME: 'probe',
};
const ANFRAGE = { name: 'Eva', email: 'eva@example.org', message: 'Bitte um ein Angebot', 'cf-turnstile-response': 'tok' };
const antwort = (/** @type {number} */ status, /** @type {unknown} */ json = {}) => new Response(JSON.stringify(json), { status });
const netzfehler = () => { throw new TypeError('fetch failed'); };

const echt = { fetch: globalThis.fetch, env: { ...process.env }, error: console.error, warn: console.warn, log: console.log };
beforeEach(() => { console.error = console.warn = console.log = () => {}; });
afterEach(() => {
  globalThis.fetch = echt.fetch;
  Object.assign(console, { error: echt.error, warn: echt.warn, log: echt.log });
  for (const k of [...Object.keys(ENV), 'KV_REST_API_TOKEN', 'KV_REST_API_URL', 'UPSTASH_REDIS_REST_URL']) {
    if (echt.env[k] === undefined) delete process.env[k]; else process.env[k] = echt.env[k];
  }
});

let ip = 0;
/**
 * @param {{ env?: Record<string, string | undefined>, config?: object, req?: object, body?: object,
 *   upstash?: () => Response, siteverify?: () => Response, resend?: (n: number) => Response, domains?: () => Response,
 *   telegram?: (n: number, b: any) => Response }} [o]
 */
async function lauf(o = {}) {
  for (const k of ['KV_REST_API_URL', 'UPSTASH_REDIS_REST_URL', 'KV_REST_API_TOKEN']) delete process.env[k];
  for (const [k, v] of Object.entries({ ...ENV, ...o.env })) if (v === undefined) delete process.env[k]; else process.env[k] = v;
  /** @type {{ resend: any[], schluessel: string[], telegram: any[], glitchtip: string[] }} */
  const z = { resend: [], schluessel: [], telegram: [], glitchtip: [] };
  globalThis.fetch = /** @type {any} */ (async (/** @type {any} */ u, /** @type {any} */ init) => {
    const url = String(u);
    if (url.includes('upstash')) return (o.upstash ?? (() => antwort(200, { result: 1 })))();
    if (url.includes('siteverify')) return (o.siteverify ?? (() => antwort(200, { success: true })))();
    if (url.endsWith('/domains')) return (o.domains ?? (() => antwort(401, { name: 'restricted_api_key' })))();
    const b = JSON.parse(init.body);
    if (url.includes('api.resend.com')) {
      z.resend.push(b); z.schluessel.push(init.headers['Idempotency-Key']);
      return (o.resend ?? (() => antwort(200, { id: 'x' })))(z.resend.length);
    }
    if (url.includes('telegram')) { z.telegram.push(b); return (o.telegram ?? (() => antwort(200)))(z.telegram.length, b); }
    z.glitchtip.push(b.exception.values[0].value);
    return antwort(200);
  });
  ip += 1;
  /** @type {{ status: number, json: any, html: string, kopf: Record<string, string> }} */
  const a = { status: 0, json: undefined, html: '', kopf: {} };
  const res = {
    status(/** @type {number} */ s) { a.status = s; return this; },
    json(/** @type {any} */ j) { a.json = j; return this; },
    send(/** @type {string} */ h) { a.html = h; return this; },
    setHeader(/** @type {string} */ k, /** @type {string} */ v) { a.kopf[k] = v; },
  };
  const handler = createContactHandler({ allowedOrigins: [O], fromName: 'Kunde <GmbH>', subject: 'Anfrage', ...o.config });
  await handler({ method: 'POST', url: '/api/contact', body: { ...ANFRAGE, ...o.body }, ...o.req,
    headers: { origin: O, 'x-vercel-forwarded-for': `10.9.0.${ip}`, .../** @type {any} */ (o.req)?.headers } }, res);
  return { ...a, ...z };
}

test('Kontrolle: alles gesund → eine Mail, eine Meldung, kein Alarm', async () => {
  const r = await lauf();
  assert.deepEqual([r.status, r.resend.length, r.telegram.length, r.glitchtip.length], [200, 1, 1, 0]);
});

test('Resend einmal 503, 429 oder Netzfehler → zweiter Versuch, Besucher sieht Erfolg', async () => {
  for (const erster of [() => antwort(503), () => antwort(429), netzfehler]) {
    const r = await lauf({ resend: (n) => (n === 1 ? erster() : antwort(200)) });
    assert.deepEqual([r.status, r.resend.length, r.glitchtip.length], [200, 2, 0]);
    assert.equal(new Set(r.schluessel).size, 1, 'gleicher Idempotency-Key, sonst kämen zwei Mails an');
  }
});

test('Resend lehnt endgültig ab (422) → kein zweiter Versuch, aber Alarm', async () => {
  const r = await lauf({ resend: () => antwort(422) });
  assert.deepEqual([r.status, r.resend.length, r.telegram.length, r.glitchtip.length], [400, 1, 1, 1]);
});

test('hängende Verbindung zu Resend endet im Zeitbudget', async () => {
  globalThis.fetch = /** @type {any} */ ((/** @type {any} */ _u, /** @type {any} */ i) =>
    new Promise((_, nein) => i.signal.addEventListener('abort', () => nein(i.signal.reason))));
  const start = Date.now();
  const lebendig = setTimeout(() => {}, 5000); // AbortSignal.timeout hält Node nicht am Leben
  await assert.rejects(sendeMail('k', { a: 1 }, { budgetMs: 300, versuchMs: 100, pausen: [20, 20] }));
  clearTimeout(lebendig);
  assert.ok(Date.now() - start < 1500);
});

test('Cloudflare antwortet nicht oder Secret falsch → Anfrage kommt an, Störung gemeldet', async () => {
  for (const [siteverify, grund] of /** @type {Array<[() => Response, string]>} */ ([
    [netzfehler, 'nicht-erreichbar'],
    [() => antwort(400, { success: false, 'error-codes': ['invalid-input-secret'] }), 'invalid-input-secret'],
  ])) {
    const r = await lauf({ siteverify });
    assert.deepEqual([r.status, r.resend.length], [200, 1]);
    assert.deepEqual(r.glitchtip, [`contact-turnstile-gestoert:${grund}`]);
  }
});

test('Gegenprobe: ein wirklich ungültiges Token bleibt draußen', async () => {
  const r = await lauf({ siteverify: () => antwort(200, { success: false, 'error-codes': ['invalid-input-response'] }) });
  assert.deepEqual([r.status, r.resend.length, r.glitchtip.length], [400, 0, 0]);
});

test('fehlendes Token: nur mit der Angabe „blockiert“ geht ein Alarm raus', async () => {
  const still = await lauf({ body: { 'cf-turnstile-response': '' } });
  assert.deepEqual([still.status, still.glitchtip.length], [400, 0]);
  const laut = await lauf({ body: { 'cf-turnstile-response': '', cw_botschutz: 'blockiert' } });
  assert.deepEqual([laut.status, laut.glitchtip], [400, ['contact-drop:turnstile-laedt-nicht']]);
  assert.match(laut.json.error, /Werbeblocker/);
});

test('Rettungsmeldung: kein Text endet mitten im Escape, und die ganze Nachricht steht drin', async () => {
  for (let l = 380; l <= 400; l++) {
    const r = await lauf({ resend: () => antwort(422), body: { name: 'E'.repeat(l - 300), company: '-'.repeat(80), message: '-'.repeat(l) } });
    assert.equal(/(^|[^\\])(\\\\)*\\$/.test(r.telegram[0].text), false, `Länge ${l}`);
  }
  // Bis an die Obergrenze: Rettungsmeldung (4000) und normale Meldung (1024), beide Paritäten.
  for (const l of [1, 2]) for (const status of [200, 422]) {
    const r = await lauf({ resend: () => antwort(status), body: { name: 'E'.repeat(l), company: '-'.repeat(400), message: '-'.repeat(3000) } });
    assert.ok(r.telegram[0].text.length >= (status === 200 ? 1023 : 3999), 'Obergrenze erreicht');
    assert.equal(/(^|[^\\])(\\\\)*\\$/.test(r.telegram[0].text), false, `Status ${status}, Versatz ${l}`);
  }
  const lang = await lauf({ resend: () => antwort(422), body: { message: `${'Wort '.repeat(300)}ENDE` } });
  assert.match(lang.telegram[0].text, /ENDE/);
  const normal = await lauf({ body: { message: `${'Wort '.repeat(300)}ENDE` } });
  assert.doesNotMatch(normal.telegram[0].text, /ENDE/, 'im Normalfall bleibt die Vorschau kurz');
});

test('Telegram lehnt die Formatierung ab → dieselbe Meldung ohne Formatierung', async () => {
  const r = await lauf({ telegram: (_n, b) => antwort(b.parse_mode ? 400 : 200) });
  assert.equal(r.telegram.length, 2);
  assert.equal(r.telegram[1].parse_mode, undefined);
  assert.match(r.telegram[1].text, /eva@example\.org/);
});

test('fehlende Konfiguration geht auch an GlitchTip', async () => {
  assert.deepEqual((await lauf({ env: { RESEND_API_KEY: undefined } })).glitchtip, ['contact-config:resend-key-fehlt']);
  assert.deepEqual((await lauf({ env: { CONTACT_EMAIL: undefined } })).glitchtip, ['contact-config:empfaenger-fehlt']);
});

const probe = (/** @type {any} */ o = {}) => lauf({ ...o, body: {}, req: { method: 'POST', url: '/api/contact?selbsttest' } });

test('Selbsttest: gesund → 200, sendet nichts', async () => {
  const r = await probe({ siteverify: () => antwort(200, { success: false, 'error-codes': ['invalid-input-response'] }) });
  assert.equal(r.status, 200);
  assert.deepEqual(r.json, { ok: true, pruefungen: { empfaenger: 'ok', mail: 'ok', botschutz: 'ok', meldeweg: 'ok' } });
  assert.deepEqual([r.resend.length, r.telegram.length, r.glitchtip.length], [0, 0, 0]);
});

test('Selbsttest: jeder Defekt macht genau sein Feld rot', async () => {
  const domains = (/** @type {string} */ status) => () => antwort(200, { data: [{ name: 'blitzsicht.com', status }] });
  for (const [o, feld, befund] of /** @type {Array<[any, string, string]>} */ ([
    [{ env: { RESEND_API_KEY: undefined } }, 'mail', 'fehlt'],
    [{ domains: () => antwort(400, { name: 'validation_error', message: 'API key is invalid' }) }, 'mail', 'ungueltig'],
    [{ domains: domains('failed') }, 'mail', 'absender-nicht-verifiziert'],
    [{ env: { CONTACT_EMAIL: ' ' } }, 'empfaenger', 'fehlt'],
    [{ siteverify: () => antwort(400, { success: false, 'error-codes': ['invalid-input-secret'] }) }, 'botschutz', 'ungueltig'],
    [{ env: { TELEGRAM_CHAT_ID: undefined } }, 'meldeweg', 'fehlt'],
  ])) {
    const r = await probe(o);
    assert.equal(r.status, 503, feld);
    const rot = Object.entries(r.json.pruefungen).filter(([, b]) => b !== 'ok');
    assert.deepEqual(rot, [[feld, befund]]);
  }
  assert.equal((await probe({ domains: domains('verified') })).status, 200);
});

test('Selbsttest: fremder Dienst antwortet nicht → kein Fehlalarm', async () => {
  const r = await probe({ siteverify: netzfehler, domains: netzfehler });
  assert.equal(r.status, 200);
  assert.deepEqual([r.json.pruefungen.mail, r.json.pruefungen.botschutz], ['nicht-pruefbar', 'nicht-pruefbar']);
});

test('ohne Skript abgeschickt → lesbare Seite statt JSON, Name maskiert', async () => {
  const headers = { 'content-type': 'application/x-www-form-urlencoded', accept: 'text/html,*/*' };
  const gut = await lauf({ req: { headers } });
  assert.deepEqual([gut.status, gut.json, gut.resend.length], [200, undefined, 1]);
  assert.match(gut.html, /Vielen Dank/);
  assert.ok(!gut.html.includes('<GmbH>'));
  const ohneToken = await lauf({ req: { headers }, body: { 'cf-turnstile-response': '' } });
  assert.equal(ohneToken.status, 400);
  assert.match(ohneToken.html, /Bitte zurückgehen/);
});

test('Selbsttest: Telegram gar nicht eingerichtet → kein Defekt', async () => {
  const r = await probe({ env: { TELEGRAM_BOT_TOKEN: undefined, TELEGRAM_CHAT_ID: undefined } });
  assert.deepEqual([r.status, r.json.pruefungen.meldeweg], [200, 'aus']);
});

test('gleiche Anfrage später noch einmal → zweite Mail; neuer Versuch derselben → keine', async () => {
  const a = await lauf({ body: { cw_vorgang: 'v1' } });
  const wiederholt = await lauf({ body: { cw_vorgang: 'v1' } });
  const spaeter = await lauf({ body: { cw_vorgang: 'v2' } });
  assert.equal(a.schluessel[0], wiederholt.schluessel[0]);
  assert.notEqual(a.schluessel[0], spaeter.schluessel[0]);
  assert.notEqual((await lauf()).schluessel[0], (await lauf()).schluessel[0], 'ohne Vorgang nie gleich');
});

test('Telegram antwortet zu spät oder mit 429 → keine doppelte Meldung', async () => {
  for (const telegram of [netzfehler, () => antwort(429)]) assert.equal((await lauf({ telegram })).telegram.length, 1);
});

test('Turnstile lässt sich nicht mit einem kaputten Token umgehen', async () => {
  const html = (/** @type {number} */ s) => () => new Response('<html>', { status: s });
  const lang = await lauf({ body: { 'cf-turnstile-response': 'x'.repeat(2049) }, siteverify: netzfehler });
  assert.deepEqual([lang.status, lang.resend.length], [400, 0]);
  assert.deepEqual([(await lauf({ siteverify: html(413) })).status, (await lauf({ siteverify: html(502) })).status], [400, 200]);
});

test('Resend 409 bis zuletzt → Meldung sagt „unklar“, nicht „nicht zugestellt“', async () => {
  const r = await lauf({ resend: () => antwort(409) });
  assert.equal(r.status, 400);
  assert.match(r.telegram[0].text, /Zustellung unklar/);
});

test('Rate-Limit-Dienst antwortet mit Fehler → Besucher wird nicht gesperrt', async () => {
  const env = { KV_REST_API_URL: 'https://upstash.test', KV_REST_API_TOKEN: 'k' };
  assert.equal((await lauf({ env, upstash: () => antwort(401, { error: 'WRONGPASS' }) })).status, 200);
  assert.equal((await lauf({ env, upstash: () => antwort(200, { result: 99 }) })).status, 429, 'echte Sperre bleibt');
});

test('alles hängt wirklich: Alarm und Antwort kommen innerhalb von 15 s', async () => {
  for (const [k, v] of Object.entries({ ...ENV, KV_REST_API_URL: 'https://upstash.test', KV_REST_API_TOKEN: 'k' })) process.env[k] = v;
  /** @type {string[]} */ const ziele = [];
  globalThis.fetch = /** @type {any} */ ((/** @type {any} */ u, /** @type {any} */ i) => {
    ziele.push(new URL(String(u)).hostname);
    return new Promise((_, nein) => i.signal.addEventListener('abort', () => nein(i.signal.reason)));
  });
  let status = 0;
  const res = { status(/** @type {number} */ c) { status = c; return this; }, json() { return this; }, setHeader() {} };
  const lebendig = setInterval(() => {}, 1000); // AbortSignal.timeout hält Node nicht am Leben
  const start = Date.now();
  await createContactHandler({ allowedOrigins: [O], fromName: 'K', subject: 'A' })(
    { method: 'POST', url: '/api/contact', body: ANFRAGE, headers: { origin: O, 'x-vercel-forwarded-for': '10.8.0.1' } }, res);
  clearInterval(lebendig);
  assert.equal(status, 500);
  assert.ok(ziele.includes('api.telegram.org'));
  assert.equal(ziele.filter((z) => z === 'g.de').length, 2, 'Störung und Mailausfall gemeldet');
  assert.ok(Date.now() - start < 15_000, `${Date.now() - start} ms`);
});
