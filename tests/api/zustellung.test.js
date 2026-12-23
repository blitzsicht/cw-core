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
import { createBriefingHandler } from '../../src/api/briefing-handler.js';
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
 *   handler?: (req: any, res: any) => Promise<void>, langsam?: number, upstash?: (befehle: any[][]) => Response, siteverify?: () => Response, resend?: (n: number) => Response, domains?: () => Response, chat?: () => Response, glitchtip?: () => Response,
 *   telegram?: (n: number, b: any) => Response }} [o]
 */
async function lauf(o = {}) {
  for (const k of ['KV_REST_API_URL', 'UPSTASH_REDIS_REST_URL', 'KV_REST_API_TOKEN']) delete process.env[k];
  for (const [k, v] of Object.entries({ ...ENV, ...o.env })) if (v === undefined) delete process.env[k]; else process.env[k] = v;
  /** @type {{ resend: any[], schluessel: string[], telegram: any[], glitchtip: string[], getChat: number }} */
  const z = { resend: [], schluessel: [], telegram: [], glitchtip: [], getChat: 0 };
  globalThis.fetch = /** @type {any} */ (async (/** @type {any} */ u, /** @type {any} */ init) => {
    const url = String(u);
    if (url.includes('upstash')) return (o.upstash ?? (() => antwort(200, [{ result: 1 }, { result: 1 }])))(JSON.parse(init.body));
    if (url.includes('siteverify')) return (o.siteverify ?? (() => antwort(200, { success: true })))();
    if (url.endsWith('/domains')) return (o.domains ?? (() => antwort(401, { name: 'restricted_api_key' })))();
    if (url.includes('/getChat')) { z.getChat += 1; return (o.chat ?? (() => antwort(200, { ok: true })))(); }
    const b = JSON.parse(init.body);
    if (url.includes('api.resend.com')) {
      z.resend.push(b); z.schluessel.push(init.headers['Idempotency-Key']);
      return (o.resend ?? (() => antwort(200, { id: 'x' })))(z.resend.length);
    }
    if (url.includes('telegram')) { z.telegram.push(b); return (o.telegram ?? (() => antwort(200)))(z.telegram.length, b); }
    if (o.langsam) await new Promise((r) => { setTimeout(r, o.langsam); });
    z.glitchtip.push(b.exception.values[0].value);
    return (o.glitchtip ?? (() => antwort(200)))();
  });
  ip += 1;
  /** @type {{ status: number, json: any, html: string, kopf: Record<string, string>, gemeldetVorAntwort: number }} */
  const a = { status: 0, json: undefined, html: '', kopf: {}, gemeldetVorAntwort: 0 };
  const res = {
    status(/** @type {number} */ s) { a.status = s; a.gemeldetVorAntwort = z.glitchtip.length; return this; },
    json(/** @type {any} */ j) { a.json = j; return this; },
    send(/** @type {string} */ h) { a.html = h; return this; },
    setHeader(/** @type {string} */ k, /** @type {string} */ v) { a.kopf[k] = v; },
  };
  const handler = o.handler ?? createContactHandler({ allowedOrigins: [O], fromName: 'Kunde <GmbH>', subject: 'Anfrage', ...o.config });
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
  // Bis an die Obergrenze der normalen Meldung (1024), beide Paritäten.
  for (const l of [1, 2]) {
    const r = await lauf({ body: { name: 'E'.repeat(l), company: '-'.repeat(400), message: '-'.repeat(3000) } });
    assert.ok(r.telegram[0].text.length >= 1023, 'Obergrenze erreicht');
    assert.equal(/(^|[^\\])(\\\\)*\\$/.test(r.telegram[0].text), false, `Versatz ${l}`);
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
  assert.deepEqual(r.json, { ok: true, pruefungen: { empfaenger: 'ok', mail: 'ok', botschutz: 'ok', meldeweg: 'ok', fehlermeldung: 'ok' } });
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
    [{ env: { CONTACT_EMAIL: 'info@kunde' } }, 'empfaenger', 'ungueltig'],
    [{ env: { CONTACT_EMAIL: 'a@kunde.de, b kunde.de' } }, 'empfaenger', 'ungueltig'],
    [{ env: { CONTACT_EMAIL: '"info@kunde.de"' } }, 'empfaenger', 'ungueltig'],
    [{ env: { TELEGRAM_CHAT_ID: undefined } }, 'meldeweg', 'fehlt'],
    [{ chat: () => antwort(401) }, 'meldeweg', 'ungueltig'],
    [{ chat: () => antwort(400, { description: 'Bad Request: chat not found' }) }, 'meldeweg', 'ungueltig'],
    [{ chat: () => antwort(403) }, 'meldeweg', 'ungueltig'],
    [{ env: { GLITCHTIP_DSN: 'kaputt' } }, 'fehlermeldung', 'ungueltig'],
  ])) {
    const r = await probe(o);
    assert.equal(r.status, 503, feld);
    const rot = Object.entries(r.json.pruefungen).filter(([, b]) => b !== 'ok');
    assert.deepEqual(rot, [[feld, befund]]);
  }
  assert.equal((await probe({ domains: domains('verified') })).status, 200);
});

test('Selbsttest: gültige Schreibweisen des Empfängers sind kein Fehlalarm', async () => {
  for (const e of ['info@kunde.de', 'a@kunde.de, b@sub.kunde.versicherung', 'Kunde GmbH <info@kunde.de>', "o'neil+web@kunde.de"]) {
    assert.equal((await probe({ env: { CONTACT_EMAIL: e } })).json.pruefungen.empfaenger, 'ok', e);
  }
});

test('Selbsttest: eine gesetzte Rückruf-Adresse verdeckt kein leeres CONTACT_EMAIL', async (t) => {
  process.env.CONTACT_EMAIL_RUECKRUF = 'a@kunde.de';
  t.after(() => { delete process.env.CONTACT_EMAIL_RUECKRUF; });
  const r = await probe({ env: { CONTACT_EMAIL: undefined }, config: { allowRueckruf: true } });
  assert.deepEqual([r.status, r.json.pruefungen.empfaenger], [503, 'fehlt']);
});

test('Selbsttest: kein GlitchTip → benannt, aber kein Defekt', async () => {
  const r = await probe({ env: { GLITCHTIP_DSN: undefined } });
  assert.deepEqual([r.status, r.json.pruefungen.fehlermeldung], [200, 'aus']);
});

test('Spamverdacht: keine Bestätigung an die fremde Adresse', async () => {
  const r = await lauf({ config: { confirmation: { subject: 'Danke', text: () => 'Angekommen' } }, body: { message: 'casino' } });
  assert.deepEqual([r.status, r.resend.length], [200, 1]);
  assert.match(r.resend[0].subject, /^\[Spamverdacht\] /);
});

test('GlitchTip lehnt die Meldung ab → steht im Log, Besucher merkt nichts', async () => {
  /** @type {string[]} */ const log = [];
  console.error = (...a) => { log.push(a.join(' ')); };
  const echtLauf = lauf({ siteverify: netzfehler, glitchtip: () => antwort(403) });
  assert.equal((await echtLauf).status, 200);
  assert.ok(log.some((z) => z.includes('GlitchTip lehnte ab, status= 403')), log.join('\n'));
});

test('Selbsttest: fremder Dienst antwortet nicht → kein Fehlalarm', async () => {
  const r = await probe({ siteverify: netzfehler, domains: netzfehler, chat: netzfehler });
  assert.equal(r.status, 200);
  assert.deepEqual([r.json.pruefungen.mail, r.json.pruefungen.botschutz, r.json.pruefungen.meldeweg], ['nicht-pruefbar', 'nicht-pruefbar', 'nicht-pruefbar']);
  assert.equal((await probe({ chat: () => antwort(429) })).status, 200);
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

test('Telegram antwortet zu spät → keine doppelte Meldung; 429 und 502 → genau ein neuer Versuch', async () => {
  assert.equal((await lauf({ telegram: netzfehler })).telegram.length, 1);
  for (const s of [429, 502]) {
    const r = await lauf({ resend: () => antwort(422), telegram: (n) => antwort(n === 1 ? s : 200) });
    assert.equal(r.telegram.length, 2, `Status ${s}`);
    assert.match(r.telegram[1].text, /eva@example/);
    assert.equal((await lauf({ telegram: () => antwort(s) })).telegram.length, 2, 'nicht endlos');
  }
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
  assert.equal((await lauf({ env, upstash: () => antwort(200, [{ result: 99 }, { result: 0 }]) })).status, 429, 'echte Sperre bleibt');
});

test('alles hängt wirklich: Alarm und Antwort kommen innerhalb von 15 s', { timeout: 20_000 }, async (t) => {
  for (const [k, v] of Object.entries({ ...ENV, KV_REST_API_URL: 'https://upstash.test', KV_REST_API_TOKEN: 'k' })) process.env[k] = v;
  /** @type {string[]} */ const ziele = [];
  globalThis.fetch = /** @type {any} */ ((/** @type {any} */ u, /** @type {any} */ i) => {
    ziele.push(new URL(String(u)).hostname);
    // Ohne Frist hängt der Aufruf für immer, dann läuft der Test in sein Zeitlimit.
    return new Promise((_, nein) => i.signal?.addEventListener('abort', () => nein(i.signal.reason)));
  });
  let status = 0;
  const res = { status(/** @type {number} */ c) { status = c; return this; }, json() { return this; }, setHeader() {} };
  const lebendig = setInterval(() => {}, 1000); // AbortSignal.timeout hält Node nicht am Leben
  t.after(() => clearInterval(lebendig)); // auch im Fehlerfall, sonst hängt der ganze Lauf statt rot zu werden
  const start = Date.now();
  await createContactHandler({ allowedOrigins: [O], fromName: 'K', subject: 'A' })(
    { method: 'POST', url: '/api/contact', body: ANFRAGE, headers: { origin: O, 'x-vercel-forwarded-for': '10.8.0.1' } }, res);
  assert.equal(status, 500);
  assert.ok(ziele.includes('api.telegram.org'));
  assert.equal(ziele.filter((z) => z === 'g.de').length, 2, 'Störung und Mailausfall gemeldet');
  assert.ok(Date.now() - start < 15_000, `${Date.now() - start} ms`);
});

// ---- Befunde des Multiagenten-Reviews vom 22.12.2026 ----
const GESTOERT = () => antwort(400, { success: false, 'error-codes': ['invalid-input-secret'] });
const bestaetigung = { confirmation: { subject: 'Danke', text: () => 'Angekommen' } };

test('Rate-Limit: Zählen und Ablauf in einem Aufruf, ein Zähler ohne Ablauf sperrt niemanden dauerhaft', async () => {
  const env = { KV_REST_API_URL: 'https://upstash.test', KV_REST_API_TOKEN: 'k' };
  /** @type {any[][][]} */ const aufrufe = [];
  await lauf({ env, upstash: (b) => { aufrufe.push(b); return antwort(200, [{ result: 1 }, { result: 1 }]); } });
  assert.equal(aufrufe.length, 1);
  const [[incr, key], ablauf] = aufrufe[0];
  assert.equal(incr, 'INCR');
  assert.deepEqual(ablauf, ['EXPIRE', key, 600, 'NX']);
  const kaputt = await lauf({ env, upstash: () => antwort(200, [{ result: 99 }, { error: 'ERR' }]) });
  assert.equal(kaputt.status, 200, 'ohne gesetzten Ablauf gilt der Zähler nicht');
});

test('Bot-Schutz gestört: keine Bestätigung an fremde Adressen, sonst schon', async () => {
  assert.equal((await lauf({ config: bestaetigung })).resend.length, 2);
  const r = await lauf({ config: bestaetigung, siteverify: GESTOERT });
  assert.deepEqual([r.status, r.resend.length], [200, 1]);
});

test('Bot-Schutz gestört: die Meldung ist auch bei einer Absage vor der Antwort draußen', async () => {
  for (const body of [{ email: 'keine' }, { email: '' }, { message: 'casino' }]) {
    const r = await lauf({ siteverify: GESTOERT, langsam: 30, body });
    assert.ok(r.gemeldetVorAntwort >= 1, JSON.stringify(body));
  }
  const spam = await lauf({ siteverify: GESTOERT, body: { message: 'casino' } });
  assert.deepEqual(spam.glitchtip, ['contact-turnstile-gestoert:invalid-input-secret']);
});

test('Bot-Schutz gestört und Spamverdacht → kommt mit Vermerk an, Cloudflare nur einmal gefragt', async () => {
  for (const body of [{ message: 'https://a.example https://b.example' }, { url_honey: 'x' }]) {
    let fragen = 0;
    const r = await lauf({ siteverify: () => { fragen += 1; return GESTOERT(); }, body });
    assert.deepEqual([r.status, r.resend.length, fragen], [200, 1, 1], JSON.stringify(body));
    assert.match(r.resend[0].subject, /^\[Spamverdacht\] /);
    assert.deepEqual(r.glitchtip, ['contact-turnstile-gestoert:invalid-input-secret']);
  }
});

test('Rettungsmeldung: lange Zusatzfelder kommen vollständig an, in mehreren Teilen', async () => {
  const config = { extraFields: ['a', 'b', 'c'] };
  const body = { message: `${'.'.repeat(2900)}M-ENDE`, a: `${'a'.repeat(1900)}A-ENDE`, b: `${'b'.repeat(1900)}B-ENDE`, c: `${'c'.repeat(1900)}C-ENDE` };
  const r = await lauf({ config, resend: () => antwort(422), body });
  assert.ok(r.telegram.length > 1);
  assert.ok(r.telegram.every((t) => t.text.length <= 4096 && !t.parse_mode));
  const alles = r.telegram.map((t) => t.text.replace(/^\(\d+\/\d+\) /, '')).join('');
  for (const m of ['M-ENDE', 'A-ENDE', 'B-ENDE', 'C-ENDE', 'eva@example.org']) assert.ok(alles.includes(m), m);
});

test('Telegram antwortet immer langsam mit Fehler → nach 5 s ist Schluss', async () => {
  const start = Date.now();
  await lauf({ telegram: (_n) => new Promise((f) => { setTimeout(() => f(antwort(_n < 2 ? 429 : 400)), 2_300); }) });
  assert.ok(Date.now() - start < 5_800, `${Date.now() - start} ms`);
});

test('gleicher Vorgang: auch die Bestätigung trägt denselben Schlüssel, geänderter Text einen neuen', async () => {
  const a = await lauf({ config: bestaetigung, body: { cw_vorgang: 'v1' } });
  const b = await lauf({ config: bestaetigung, body: { cw_vorgang: 'v1' } });
  assert.deepEqual(a.schluessel, b.schluessel);
  assert.equal(new Set(a.schluessel).size, 2, 'Anfrage und Bestätigung sind zwei Mails');
  const c = await lauf({ body: { cw_vorgang: 'v1', message: 'doch etwas anderes' } });
  assert.notEqual(c.schluessel[0], a.schluessel[0]);
});

test('Selbsttest: Zwischenstände der Absender-Domain sind kein Fehlalarm', async () => {
  const mit = async (/** @type {object} */ liste) => (await probe({ domains: () => antwort(200, liste) }));
  const status = async (/** @type {string} */ s) => { const r = await mit({ data: [{ name: 'blitzsicht.com', status: s }] }); return [r.status, r.json.pruefungen.mail]; };
  assert.deepEqual(await status('partially_verified'), [200, 'ok']);
  assert.deepEqual(await status('temporary_failure'), [200, 'nicht-pruefbar']);
  assert.deepEqual(await status('partially_failed'), [200, 'nicht-pruefbar']);
  for (const s of ['failed', 'not_started', 'pending']) assert.equal((await status(s))[0], 503, s);
  assert.equal((await mit({ data: [], has_more: true })).status, 200);
  assert.equal((await mit({ data: [] })).status, 503);
});

test('Selbsttest: das Ergebnis gilt 4 Minuten, fremde Aufrufe belasten Resend nicht', async () => {
  let abfragen = 0;
  const handler = createContactHandler({ allowedOrigins: [O], fromName: 'K', subject: 'A' });
  const domains = () => { abfragen += 1; return antwort(401, { name: 'restricted_api_key' }); };
  for (let i = 0; i < 3; i++) assert.equal((await probe({ handler, domains })).status, 200);
  assert.equal(abfragen, 1);
});

test('Rettungsmeldung: Zusatzfelder drin, volle Länge, kein halbes Emoji, keine Adresse in GlitchTip', async () => {
  const config = { extraFields: ['paket'], extraFieldLabels: { paket: 'Paket' } };
  const kaputt = () => antwort(422, { message: 'Invalid `to`: info@kunde.de' });
  const r = await lauf({ config, resend: kaputt, body: { paket: 'Business', message: `${'-'.repeat(2990)}ENDE` } });
  assert.match(r.telegram[0].text, /Paket:\* Business/);
  assert.match(r.telegram[0].text, /ENDE/, 'Escapes zählen bei Telegram nicht zur Länge');
  assert.doesNotMatch(r.glitchtip.join(), /info@kunde\.de/);
  assert.match(r.glitchtip.join(), /<adresse>/);
  for (const versatz of [0, 1]) for (const resend of [kaputt, () => antwort(200)]) {
    const e = await lauf({ resend, body: { message: 'x'.repeat(versatz) + '😀'.repeat(2500) } });
    for (const t of e.telegram) assert.ok(t.text.isWellFormed() && t.text.length <= 4096, `Versatz ${versatz}`);
  }
  assert.doesNotMatch((await lauf({ config, body: { paket: 'Business' } })).telegram[0].text, /Business/, 'im Normalfall wie bisher');
});

test('Datenschutz-Modus: bei Ausfall kein Verweis auf eine Mail, die nie kam', async () => {
  const config = { leadSink: 'minimal' };
  assert.match((await lauf({ config })).telegram[0].text, /Details im Postfach/);
  const r = await lauf({ config, resend: () => antwort(422) });
  assert.doesNotMatch(r.telegram[0].text, /Postfach|eva@/);
  assert.match(r.telegram[0].text, /Ohne Kontaktdaten/);
});

test('Krypto-Adresse: jede Nachricht wird erkannt, nicht nur jede zweite', async () => {
  for (let i = 0; i < 4; i++) {
    const r = await lauf({ body: { message: 'an 0x52908400098527886E0F7030069857D2E4169EE7' } });
    assert.match(r.resend[0].subject, /^\[Spamverdacht\] /, `Lauf ${i}`);
  }
});

test('„blockiert“ setzt der Browser: höchstens eine Meldung je Instanz und 10 Minuten', async () => {
  const handler = createContactHandler({ allowedOrigins: [O], fromName: 'K', subject: 'A' });
  const body = { 'cf-turnstile-response': '', cw_botschutz: 'blockiert' };
  assert.equal((await lauf({ handler, body })).glitchtip.length, 1);
  assert.equal((await lauf({ handler, body })).glitchtip.length, 0);
});

test('Body `null` ist gültiges JSON und kein interner Fehler', async () => {
  const r = await lauf({ req: { body: 'null' } });
  assert.deepEqual([r.status, r.glitchtip.length], [400, 0]);
});

test('Resend 409: fragt bis zum Budget weiter, die späte Zusage zählt', async () => {
  const r = await lauf({ resend: (n) => antwort(n < 4 ? 409 : 200) });
  assert.deepEqual([r.status, r.resend.length], [200, 4]);
});

test('ein hängender Versuch verbraucht nicht das ganze Budget', { timeout: 5000 }, async (t) => {
  let n = 0;
  globalThis.fetch = /** @type {any} */ ((/** @type {any} */ _u, /** @type {any} */ i) => {
    n += 1;
    return n > 1 ? Promise.resolve(antwort(200)) : new Promise((_, nein) => i.signal.addEventListener('abort', () => nein(i.signal.reason)));
  });
  const lebendig = setInterval(() => {}, 100);
  t.after(() => clearInterval(lebendig));
  const r = await sendeMail('k', { a: 1 }, { budgetMs: 2000, versuchMs: 100, pausen: [20] });
  assert.deepEqual([r.status, n], [200, 2]);
});

const briefing = () => createBriefingHandler({
  allowedOrigins: [O], fromName: 'K', customerName: 'Kunde GmbH', submissionUrl: `${O}/onboarding`,
  sections: /** @type {any} */ ([{ id: 's', priority: 'pflicht', emoji: '', title: 'S', fields: [{ id: 'firma', label: 'Firma', type: 'text', required: true }] }]),
});
const BRIEF = { firma: 'Kunde GmbH', email: 'eva@example.org' };

test('Briefing: Ausfall oder fehlender Schlüssel geht an Telegram und GlitchTip', async () => {
  const gut = await lauf({ handler: briefing(), body: BRIEF });
  assert.deepEqual([gut.status, gut.resend.length, gut.telegram.length, gut.glitchtip.length], [200, 2, 1, 0]);
  for (const o of [{ resend: () => antwort(422) }, { env: { RESEND_API_KEY: undefined } }]) {
    const r = await lauf({ handler: briefing(), body: BRIEF, langsam: 20, ...o });
    assert.deepEqual([r.status, r.telegram.length, r.glitchtip.length, r.gemeldetVorAntwort], [500, 1, 1, 1]);
    assert.match(r.telegram[0].text, /NICHT ZUGESTELLT/);
  }
});

test('Briefing: gleicher Vorgang, gleiche Schlüssel; unerwarteter Fehler wird gemeldet', async () => {
  const a = await lauf({ handler: briefing(), body: { ...BRIEF, cw_vorgang: 'b1' } });
  const b = await lauf({ handler: briefing(), body: { ...BRIEF, cw_vorgang: 'b1' } });
  assert.deepEqual(a.schluessel, b.schluessel);
  const kaputt = await lauf({ handler: briefing(), body: { ...BRIEF, email: /** @type {any} */ (7) } });
  assert.deepEqual([kaputt.status, kaputt.glitchtip.length], [500, 1]);
});

test('Rettungsmeldung: ein riesiger Name flutet Telegram nicht, die Kontaktdaten kommen trotzdem an', async () => {
  const body = { formType: 'rueckruf', email: '', telefon: '0941 123456', name: 'x'.repeat(4_000_000) };
  const r = await lauf({ body });
  assert.equal(r.status, 400);
  assert.equal(r.telegram.length, 1);
  assert.match(r.telegram[0].text, /0941 123456/);
  // Viele Zusatzfelder: höchstens 20 Teile, und der Schnitt ist sichtbar.
  const felder = Array.from({ length: 30 }, (_, i) => `f${i}`);
  const viel = await lauf({ config: { extraFields: felder }, resend: () => antwort(422), body: Object.fromEntries(felder.map((f) => [f, 'y'.repeat(2000)])) });
  assert.equal(viel.telegram.length, 20);
  assert.match(viel.telegram[19].text, /gekürzt$/);
});

test('Rettungsmeldung in Teilen: nacheinander, nie zwei zugleich', async () => {
  let offen = 0; let zugleich = 0;
  const telegram = /** @type {any} */ (async () => {
    offen += 1; zugleich = Math.max(zugleich, offen);
    await new Promise((f) => { setTimeout(f, 5); });
    offen -= 1; return antwort(200);
  });
  const r = await lauf({ resend: () => antwort(422), telegram, body: { message: 'z'.repeat(9000) } });
  assert.ok(r.telegram.length > 3);
  assert.equal(zugleich, 1);
});

test('429: Telegram nennt die Wartezeit → so lange warten, oder gar nicht, wenn sie zu lang ist', async () => {
  const gebremst = (/** @type {number} */ s) => antwort(429, { parameters: { retry_after: s } });
  /** @type {number[]} */
  const zeiten = [];
  const r = await lauf({ telegram: (n) => { zeiten.push(Date.now()); return n === 1 ? gebremst(1) : antwort(200); } });
  assert.equal(r.telegram.length, 2);
  assert.ok(zeiten[1] - zeiten[0] >= 990, `${zeiten[1] - zeiten[0]} ms`);
  const start = Date.now();
  assert.equal((await lauf({ telegram: () => gebremst(30) })).telegram.length, 1);
  assert.ok(Date.now() - start < 1_000);
});

test('Spamverdacht steht auch in der Telegram-Meldung, in beiden Modi und bei Mailausfall', async () => {
  const body = { message: 'https://a.example https://b.example' };
  for (const config of [{}, { leadSink: 'minimal' }]) for (const resend of [() => antwort(200), () => antwort(422)]) {
    assert.match((await lauf({ config, resend, body })).telegram[0].text, /Spamverdacht/);
    assert.doesNotMatch((await lauf({ config, resend })).telegram[0].text, /Spamverdacht/);
  }
});
