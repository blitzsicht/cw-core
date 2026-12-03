// @ts-check
/**
 * contact-handler: Empfänger je Lead-Art (`CONTACT_EMAIL_<ART>`).
 *
 * Lauf: `node --test tests/api/contact-handler-empfaenger.test.js`
 *
 * Anlass (03.12.2026): customer-spedition-steller wollte Transportanfragen an anfrage@ und die
 * Kurzbewerbung (ContactForm `formType="rueckruf"`) an bewerbung@ zustellen. Dort wird die
 * Variable am Ende nicht gesetzt (kein Kunden-Sonderfall, der Betrieb teilt per Regel auf);
 * die Funktion bleibt für Projekte, die mehrere Listen wirklich brauchen.
 *
 * Regel: `CONTACT_EMAIL_RUECKRUF`, `CONTACT_EMAIL_EMPFEHLUNG`, `CONTACT_EMAIL_WAITLIST` gelten
 * für die Lead-Art, wenn sie mindestens eine Adresse enthalten. Sonst gilt `CONTACT_EMAIL`
 * wie bisher. Die Lead-Art ist die, die der Handler festlegt (Opt-in `allowRueckruf` /
 * `allowEmpfehlung`, `kind` des Endpoints), nicht das rohe `formType` des Clients.
 *
 * Nach der Annahme durch Resend schreibt der Handler eine Logzeile mit dem NAMEN der
 * verwendeten Variablen, ohne Adresse. Daran lässt sich in `vercel logs` belegen, welche
 * Liste gegriffen hat.
 *
 * Mocks nach dem Muster von contact-handler-rueckruf.test.js.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createContactHandler } from '../../src/api/contact-handler.js';

let reqCounter = 0;
function makeReq(body = {}) {
  reqCounter += 1;
  // Eigene IP je Request — sonst greift der in-memory Rate-Limit (max 3 / 10 min).
  const ip = `10.98.${(reqCounter >> 8) & 0xff}.${reqCounter & 0xff}`;
  return {
    method: 'POST',
    headers: { origin: 'https://example.com', 'x-vercel-forwarded-for': ip, 'user-agent': 'node-test' },
    body,
    socket: { remoteAddress: '127.0.0.1' },
  };
}

function makeRes() {
  const captured = { statusCode: 0, body: /** @type {any} */ (null) };
  return {
    status(code) { captured.statusCode = code; return this; },
    json(payload) { captured.body = payload; return this; },
    end() { /* noop */ },
    _captured: captured,
  };
}

/** @param {{ resendOk?: boolean }} [opts] */
function installFakeFetch({ resendOk = true } = {}) {
  const calls = /** @type {Array<{url: string, body: any}>} */ ([]);
  const original = global.fetch;
  global.fetch = /** @type {any} */ (async (url, init) => {
    const u = String(url);
    calls.push({ url: u, body: init && init.body ? JSON.parse(String(init.body)) : null });
    if (u.includes('resend.com') && !resendOk) {
      return { ok: false, status: 422, text: async () => 'invalid to', json: async () => ({}) };
    }
    return { ok: true, status: 200, text: async () => 'OK', json: async () => ({ success: true }) };
  });
  return { calls, restore() { global.fetch = original; } };
}

const ENV_KEYS = [
  'RESEND_API_KEY', 'CONTACT_EMAIL', 'CONTACT_EMAIL_RUECKRUF', 'CONTACT_EMAIL_EMPFEHLUNG',
  'CONTACT_EMAIL_WAITLIST', 'TURNSTILE_SECRET_KEY', 'LEAD_BCC_EMAIL', 'TELEGRAM_BOT_TOKEN',
  'TELEGRAM_CHAT_ID', 'GLITCHTIP_DSN',
];

const basis = { allowedOrigins: ['https://example.com'], fromName: 'Testkunde GmbH', subject: 'Neue Anfrage' };
const mitRueckruf = createContactHandler({ ...basis, allowRueckruf: true });
const mitEmpfehlung = createContactHandler({ ...basis, allowEmpfehlung: true });
const ohneOptIn = createContactHandler(basis);
const warteliste = createContactHandler({ ...basis, kind: 'waitlist' });

/**
 * @param {Record<string, unknown>} body
 * @param {(req: any, res: any) => Promise<void>} h
 * @param {Record<string, string | undefined>} env
 * @param {{ resendOk?: boolean }} [fetchOpts]
 */
async function run(body, h, env = {}, fetchOpts = {}) {
  const saved = Object.fromEntries(ENV_KEYS.map((k) => [k, process.env[k]]));
  for (const k of ENV_KEYS) delete process.env[k];
  Object.assign(process.env, { RESEND_API_KEY: 'fake', CONTACT_EMAIL: 'info@testkunde.de' });
  for (const [k, v] of Object.entries(env)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  const fx = installFakeFetch(fetchOpts);
  const res = makeRes();
  const logs = /** @type {string[]} */ ([]);
  const fehler = /** @type {string[]} */ ([]);
  const origLog = console.log;
  const origError = console.error;
  console.log = (...args) => { logs.push(args.map(String).join(' ')); };
  console.error = (...args) => { fehler.push(args.map(String).join(' ')); };
  try {
    await h(makeReq(body), res);
    return {
      res: res._captured,
      resend: fx.calls.find((c) => c.url.includes('resend.com'))?.body ?? null,
      glitchtip: fx.calls.filter((c) => c.url.includes('/api/1/store/')).map((c) => c.body),
      zustellLog: logs.filter((l) => l.startsWith('[contact-handler] an Resend übergeben')),
      fehlerLog: fehler,
      telegram: fx.calls.filter((c) => c.url.includes('api.telegram.org')).map((c) => c.body),
    };
  } finally {
    console.log = origLog;
    console.error = origError;
    fx.restore();
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

const kontakt = { name: 'Michaela Test', email: 'lead@example.org', message: 'Transport nach Ulm, bitte Angebot.' };
const rueckruf = { formType: 'rueckruf', name: 'Anna Test', telefon: '+49 941 123456' };
const empfehlung = { formType: 'empfehlung', name: 'Anna Test', telefon: '+49 941 123456', empfohlen: 'Firma Huber' };
const wartelisteLead = { name: 'Michaela Test', studio: 'Victory Gym', email: 'studio@example.org', message: 'Herbst.' };

test('Rückruf mit CONTACT_EMAIL_RUECKRUF → geht an diese Liste, Logzeile nennt die Variable', async () => {
  const { res, resend, zustellLog } = await run(rueckruf, mitRueckruf, { CONTACT_EMAIL_RUECKRUF: 'bewerbung@testkunde.de' });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(resend.to, ['bewerbung@testkunde.de']);
  assert.deepEqual(zustellLog, ['[contact-handler] an Resend übergeben, Empfänger aus CONTACT_EMAIL_RUECKRUF']);
});

test('Rückruf ohne CONTACT_EMAIL_RUECKRUF → CONTACT_EMAIL wie bisher', async () => {
  const { res, resend, zustellLog } = await run(rueckruf, mitRueckruf);
  assert.equal(res.statusCode, 200);
  assert.deepEqual(resend.to, ['info@testkunde.de']);
  assert.deepEqual(zustellLog, ['[contact-handler] an Resend übergeben, Empfänger aus CONTACT_EMAIL']);
});

test('normaler Kontakt bleibt bei CONTACT_EMAIL, auch wenn CONTACT_EMAIL_RUECKRUF gesetzt ist', async () => {
  const { res, resend, zustellLog } = await run(kontakt, mitRueckruf, { CONTACT_EMAIL_RUECKRUF: 'bewerbung@testkunde.de' });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(resend.to, ['info@testkunde.de']);
  assert.deepEqual(zustellLog, ['[contact-handler] an Resend übergeben, Empfänger aus CONTACT_EMAIL']);
});

test('formType=rueckruf ohne Opt-in lenkt nicht auf CONTACT_EMAIL_RUECKRUF um', async () => {
  // Ohne allowRueckruf ist das ein normaler Kontakt (mit E-Mail). Ein handgebauter POST darf
  // die Empfängerliste nicht wählen.
  const { res, resend } = await run({ ...rueckruf, email: 'lead@example.org' }, ohneOptIn, { CONTACT_EMAIL_RUECKRUF: 'bewerbung@testkunde.de' });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(resend.to, ['info@testkunde.de']);
});

test('leerer Wert (nur Komma und Leerraum) → Rückfall auf CONTACT_EMAIL', async () => {
  for (const leer of ['', '  ', ' , ']) {
    const { res, resend, zustellLog } = await run(rueckruf, mitRueckruf, { CONTACT_EMAIL_RUECKRUF: leer });
    assert.equal(res.statusCode, 200, `Wert ${JSON.stringify(leer)}`);
    assert.deepEqual(resend.to, ['info@testkunde.de'], `Wert ${JSON.stringify(leer)}`);
    assert.deepEqual(zustellLog, ['[contact-handler] an Resend übergeben, Empfänger aus CONTACT_EMAIL']);
  }
});

test('Komma-Liste und Leerraum in CONTACT_EMAIL_RUECKRUF werden wie bei CONTACT_EMAIL behandelt', async () => {
  const { resend } = await run(rueckruf, mitRueckruf, { CONTACT_EMAIL_RUECKRUF: ' bewerbung@testkunde.de , nico@testkunde.de\n' });
  assert.deepEqual(resend.to, ['bewerbung@testkunde.de', 'nico@testkunde.de']);
});

test('BCC-Filter läuft gegen die verwendete Liste, nicht gegen CONTACT_EMAIL', async () => {
  const { resend } = await run(rueckruf, mitRueckruf, {
    CONTACT_EMAIL_RUECKRUF: 'bewerbung@testkunde.de',
    LEAD_BCC_EMAIL: 'mitschnitt@agentur.example, BEWERBUNG@testkunde.de, info@testkunde.de',
  });
  assert.deepEqual(resend.to, ['bewerbung@testkunde.de']);
  // bewerbung@ steht schon im `to` → raus; info@ steht nicht im `to` → bleibt als Kopie.
  assert.deepEqual(resend.bcc, ['mitschnitt@agentur.example', 'info@testkunde.de']);
});

test('Empfehlung mit CONTACT_EMAIL_EMPFEHLUNG → geht an diese Liste', async () => {
  const { res, resend, zustellLog } = await run(empfehlung, mitEmpfehlung, { CONTACT_EMAIL_EMPFEHLUNG: 'empfehlung@testkunde.de' });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(resend.to, ['empfehlung@testkunde.de']);
  assert.deepEqual(zustellLog, ['[contact-handler] an Resend übergeben, Empfänger aus CONTACT_EMAIL_EMPFEHLUNG']);
});

test('Warteliste mit CONTACT_EMAIL_WAITLIST → geht an diese Liste', async () => {
  const { res, resend, zustellLog } = await run(wartelisteLead, warteliste, { CONTACT_EMAIL_WAITLIST: 'warteliste@testkunde.de' });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(resend.to, ['warteliste@testkunde.de']);
  assert.deepEqual(zustellLog, ['[contact-handler] an Resend übergeben, Empfänger aus CONTACT_EMAIL_WAITLIST']);
});

test('eine fremde Art-Variable greift nicht: Rückruf ignoriert CONTACT_EMAIL_EMPFEHLUNG', async () => {
  const { resend } = await run(rueckruf, mitRueckruf, { CONTACT_EMAIL_EMPFEHLUNG: 'empfehlung@testkunde.de' });
  assert.deepEqual(resend.to, ['info@testkunde.de']);
});

test('nur CONTACT_EMAIL_RUECKRUF, CONTACT_EMAIL fehlt → Rückruf geht raus, Kontakt endet wie bisher in 500', async () => {
  const r = await run(rueckruf, mitRueckruf, { CONTACT_EMAIL: undefined, CONTACT_EMAIL_RUECKRUF: 'bewerbung@testkunde.de' });
  assert.equal(r.res.statusCode, 200);
  assert.deepEqual(r.resend.to, ['bewerbung@testkunde.de']);
  const k = await run(kontakt, mitRueckruf, { CONTACT_EMAIL: undefined, CONTACT_EMAIL_RUECKRUF: 'bewerbung@testkunde.de' });
  assert.equal(k.res.statusCode, 500);
  assert.equal(k.resend, null);
});

test('Resend lehnt ab → keine Logzeile, GlitchTip nennt die Variable, keine Adresse', async () => {
  const { res, zustellLog, glitchtip } = await run(
    rueckruf, mitRueckruf,
    { CONTACT_EMAIL_RUECKRUF: 'bewerbung@testkunde.de', GLITCHTIP_DSN: 'https://k@errors.example/1' },
    { resendOk: false },
  );
  assert.equal(res.statusCode, 400);
  assert.deepEqual(zustellLog, []);
  const ev = glitchtip.find((g) => JSON.stringify(g).includes('resend-rejected'));
  assert.ok(ev, 'GlitchTip-Meldung zum abgelehnten Versand');
  const roh = JSON.stringify(ev);
  assert.ok(roh.includes('CONTACT_EMAIL_RUECKRUF'), 'Variable in der Meldung');
  assert.ok(!roh.includes('bewerbung@testkunde.de'), 'keine Empfängeradresse in GlitchTip');
});

// Review #310, Befund 4: Fehlt jeder Empfänger, nannte der Alarm nur CONTACT_EMAIL, auch wenn
// eine Art-Variable gesetzt, aber leer war. Ops setzte dann CONTACT_EMAIL und die Rückrufe
// liefen still in die allgemeine Liste statt in die gemeinte.
const TG = { TELEGRAM_BOT_TOKEN: 'dummy-token', TELEGRAM_CHAT_ID: '1' }; // Platzhalter laut pre-commit-Guard

test('kein Empfänger, Art-Variable leer → Log und Alarm nennen beide Variablen', async () => {
  const r = await run(rueckruf, mitRueckruf, { ...TG, CONTACT_EMAIL: undefined, CONTACT_EMAIL_RUECKRUF: ' , ' });
  assert.equal(r.res.statusCode, 500);
  assert.equal(r.resend, null);
  assert.ok(r.fehlerLog.some((l) => l.includes('CONTACT_EMAIL_RUECKRUF')), r.fehlerLog.join('\n'));
  const alarm = r.telegram.map((t) => t.text).join(' ').replace(/\\/g, ''); // MarkdownV2-Escapes weg
  assert.ok(alarm.includes('CONTACT_EMAIL_RUECKRUF'), alarm);
  assert.ok(alarm.includes('CONTACT_EMAIL'), alarm);
});

test('Kontrolle: kein Empfänger beim normalen Kontakt → Alarm nennt nur CONTACT_EMAIL', async () => {
  const r = await run(kontakt, mitRueckruf, { ...TG, CONTACT_EMAIL: undefined });
  assert.equal(r.res.statusCode, 500);
  assert.ok(r.fehlerLog.some((l) => l.includes('CONTACT_EMAIL')), r.fehlerLog.join('\n'));
  assert.ok(!r.fehlerLog.join(' ').includes('CONTACT_EMAIL_'), r.fehlerLog.join('\n'));
  const alarm = r.telegram.map((t) => t.text).join(' ').replace(/\\/g, ''); // MarkdownV2-Escapes weg
  assert.ok(alarm.includes('CONTACT_EMAIL'), alarm);
  assert.ok(!alarm.includes('CONTACT_EMAIL_'), alarm);
});
