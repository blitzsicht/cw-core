// @ts-check
import { createHash, randomUUID } from 'node:crypto';
import { dsnLesbar } from './error-sink.js';

/**
 * @cw/core – Zustellung einer Anfrage: Mailversand mit Wiederholung, Bot-Prüfung mit
 * eigenem Zustand für „Cloudflare antwortet nicht“, Selbsttest der Konfiguration.
 *
 * Gemessen am 22.12.2026 am contact-handler mit nachgestellten Diensten:
 * - Ein einzelnes 503 von Resend, und der Besucher sah „Email konnte nicht gesendet werden“.
 * - War Cloudflare siteverify nicht erreichbar oder das Turnstile-Secret falsch, war jede
 *   Anfrage weg, ohne Meldung an Telegram oder GlitchTip.
 * - Fehlte RESEND_API_KEY, blieb die Probe `POST {}` von cw-uptime grün: Sie endet bei
 *   Turnstile mit 400, bevor die Mail-Konfiguration an der Reihe ist.
 *
 * Zeitbudget, wenn alles hängt: Rate-Limit 1,5 s, Turnstile 2,5 s, Versand 6 s, danach Telegram,
 * GlitchTip und Bestätigung gleichzeitig (höchstens 5 s), zusammen 15 s. Danach kann Vercel die
 * Function beenden, und dann ginge auch der Alarm verloren. Neue Aufrufe nie dahinterhängen.
 */

const RESEND = 'https://api.resend.com';

/** @param {number} ms */
const warten = (ms) => new Promise((fertig) => setTimeout(fertig, ms));

/** Lohnt ein neuer Versuch? 409 = derselbe Versand läuft bei Resend noch. @param {number} status */
const voruebergehend = (status) => status === 409 || status === 429 || status >= 500;

/**
 * Fehlertexte von Resend zitieren Adressen. In Log und GlitchTip haben sie nichts verloren.
 * @param {string} text
 */
export const ohneAdressen = (text) => text.replace(/[^\s"'<>@]+@[^\s"'<>@]+/g, '<adresse>');

/**
 * Sendet eine Mail über Resend und versucht es bei Netzfehlern, 409, 429 und 5xx erneut.
 * Der Idempotency-Key besteht aus Inhalt und Vorgang. Den Vorgang vergibt der Browser je
 * Absendung und behält ihn nach einem Fehler: Ein neuer Versuch stellt keine zweite Mail zu,
 * eine spätere gleichlautende Anfrage schon. Ohne Vorgang gilt der Schutz nur in diesem Aufruf.
 * Liefert die letzte Antwort oder wirft den letzten Netzfehler.
 * @param {string} apiKey
 * @param {Record<string, unknown>} mail
 * @param {{ vorgang?: string, budgetMs?: number, versuchMs?: number, pausen?: number[] }} [optionen]
 * @returns {Promise<Response>}
 */
export async function sendeMail(apiKey, mail, { vorgang, budgetMs = 6000, versuchMs = 3500, pausen = [300, 900] } = {}) {
  const body = JSON.stringify(mail);
  const schluessel = createHash('sha256').update(`${vorgang || randomUUID()}\n${body}`).digest('hex');
  const ende = Date.now() + budgetMs;
  for (let versuch = 0; ; versuch += 1) {
    /** @type {Response | undefined} */
    let antwort;
    /** @type {unknown} */
    let fehler;
    try {
      antwort = await fetch(`${RESEND}/emails`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'Idempotency-Key': schluessel,
        },
        body,
        signal: AbortSignal.timeout(Math.max(1, Math.min(versuchMs, ende - Date.now()))),
      });
      if (!voruebergehend(antwort.status)) return antwort;
    } catch (err) {
      fehler = err;
    }
    // 409: Der erste Versuch läuft bei Resend noch. Weiterfragen bis zum Budget, sonst bleibt es unklar.
    const pause = pausen[versuch] ?? (antwort?.status === 409 ? 900 : undefined);
    if (pause === undefined || Date.now() + pause >= ende) {
      if (antwort) return antwort;
      throw fehler;
    }
    console.warn('[zustellung] Versuch', versuch + 1, 'gescheitert:', antwort?.status ?? 'Netzfehler');
    await warten(pause);
  }
}

/**
 * Fragt Cloudflare nach einem Turnstile-Token.
 * `gestoert` heißt: Das Token wurde nicht beurteilt, weil Cloudflare nicht antwortet oder
 * unser Secret falsch ist. Der Besucher kann dafür nichts und es nicht beheben.
 * @param {string} secret
 * @param {string} token
 * @param {string} [ip]
 * @returns {Promise<{ urteil: 'gueltig' | 'ungueltig' | 'gestoert', grund: string }>}
 */
export async function pruefeTurnstile(secret, token, ip) {
  // Cloudflare vergibt höchstens 2048 Zeichen. Ein längeres Token könnte sonst eine Antwort
  // provozieren, die wie eine Störung aussieht, und die Prüfung umgehen.
  if (token.length > 2048) return { urteil: 'ungueltig', grund: 'token-zu-lang' };
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, response: token, ...(ip ? { remoteip: ip } : {}) }),
      signal: AbortSignal.timeout(2500),
    });
    /** @type {{ success?: boolean, 'error-codes'?: string[] } | null} */
    const daten = await r.json().catch(() => null);
    // Ohne JSON: Ein 4xx liegt an der Anfrage, alles andere an Cloudflare.
    if (!daten) return { urteil: r.status >= 400 && r.status < 500 && r.status !== 429 ? 'ungueltig' : 'gestoert', grund: `http-${r.status}` };
    if (daten.success === true) return { urteil: 'gueltig', grund: '' };
    const codes = daten['error-codes'] ?? [];
    const eigenerFehler = codes.find((c) => c === 'invalid-input-secret' || c === 'missing-input-secret' || c === 'internal-error');
    if (eigenerFehler) return { urteil: 'gestoert', grund: eigenerFehler };
    if (r.status >= 500) return { urteil: 'gestoert', grund: `http-${r.status}` };
    return { urteil: 'ungueltig', grund: codes[0] ?? '' };
  } catch {
    return { urteil: 'gestoert', grund: 'nicht-erreichbar' };
  }
}

/**
 * @typedef {'ok' | 'aus' | 'fehlt' | 'ungueltig' | 'absender-nicht-verifiziert' | 'nicht-pruefbar'} Befund
 * @typedef {{ ok: boolean, pruefungen: { empfaenger: Befund, mail: Befund, botschutz: Befund, meldeweg: Befund, fehlermeldung: Befund } }} Selbsttest
 */

/**
 * Gilt der Resend-Schlüssel noch? Sendet nichts. Ein auf „nur senden“ beschränkter Schlüssel
 * darf die Domain-Liste nicht lesen und sagt genau das (401 restricted_api_key): gültig.
 * @param {string | undefined} apiKey
 * @param {string} fromEmail
 * @returns {Promise<Befund>}
 */
async function pruefeMail(apiKey, fromEmail) {
  if (!apiKey) return 'fehlt';
  try {
    const r = await fetch(`${RESEND}/domains`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(4000),
    });
    const daten = await r.json().catch(() => ({}));
    if (r.ok) {
      const absender = fromEmail.split('@')[1]?.toLowerCase();
      const domain = (daten.data ?? []).find((/** @type {{ name?: string }} */ d) => d.name?.toLowerCase() === absender);
      // Nicht in der Liste kann auch „zweite Seite“ heißen: das ist kein Beleg für einen Fehler.
      if (!domain) return daten.has_more ? 'nicht-pruefbar' : 'absender-nicht-verifiziert';
      // `partially_verified` sendet normal. Bei einer Nachprüfung (`temporary_failure`) sendet Resend
      // bis zu 72 h weiter: Rot wäre ein Fehlalarm auf allen Seiten mit demselben Absender zugleich.
      if (domain.status === 'verified' || domain.status === 'partially_verified') return 'ok';
      return ['failed', 'not_started', 'pending'].includes(domain.status) ? 'absender-nicht-verifiziert' : 'nicht-pruefbar';
    }
    if (r.status === 401 && daten.name === 'restricted_api_key') return 'ok';
    return [400, 401, 403].includes(r.status) ? 'ungueltig' : 'nicht-pruefbar';
  } catch {
    return 'nicht-pruefbar';
  }
}

/**
 * Käme eine Telegram-Meldung an? `getChat` sendet nichts, scheitert aber bei falschem Token,
 * falscher Chat-ID und wenn der Bot aus dem Chat geworfen wurde.
 * @param {string | undefined} token
 * @param {string | undefined} chat
 * @returns {Promise<Befund>}
 */
async function pruefeTelegram(token, chat) {
  // Optional: Fehlen beide Variablen, ist es nicht eingerichtet. Eine allein ist ein Fehler.
  if (!token && !chat) return 'aus';
  if (!token || !chat) return 'fehlt';
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/getChat?chat_id=${encodeURIComponent(chat)}`, { signal: AbortSignal.timeout(4000) });
    if (r.ok) return 'ok';
    return [400, 401, 403, 404].includes(r.status) ? 'ungueltig' : 'nicht-pruefbar';
  } catch {
    return 'nicht-pruefbar';
  }
}

/**
 * Sieht jede Adresse aus wie eine? Am 01.12.2026 stand bei einem Kunden eine ungültige
 * Adresse in CONTACT_EMAIL: Resend lehnte die erste Anfrage mit 422 ab. Der Selbsttest hätte
 * „ok“ gemeldet, weil er nur sah, dass etwas eingetragen war.
 * @param {string[][]} empfaenger  je Lead-Art eine Liste
 * @returns {Befund}
 */
function pruefeEmpfaenger(empfaenger) {
  if (empfaenger.some((liste) => liste.length === 0)) return 'fehlt';
  return empfaenger.flat().every((a) => /^(?:[^<>]*<)?[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;".]{2,}>?$/.test(a)
    && a.includes('<') === a.endsWith('>')) ? 'ok' : 'ungueltig';
}

/**
 * Prüft, ob eine Anfrage jetzt ankäme, ohne eine zu senden. Nennt nur Befunde, keine Werte
 * und keine Adressen. `nicht-pruefbar` (fremder Dienst antwortet nicht) zählt nicht als Fehler.
 * @param {{ empfaenger: string[][], fromEmail: string, telegram: boolean }} lage
 * @returns {Promise<Selbsttest>}
 */
export async function selbsttest({ empfaenger, fromEmail, telegram }) {
  const { TURNSTILE_SECRET_KEY: secret, TELEGRAM_BOT_TOKEN: tgToken, TELEGRAM_CHAT_ID: tgChat } = process.env;
  const [mail, bot, meldeweg] = await Promise.all([
    pruefeMail(process.env.RESEND_API_KEY, fromEmail),
    secret ? pruefeTurnstile(secret, 'selbsttest') : undefined,
    telegram ? pruefeTelegram(tgToken, tgChat) : /** @type {Befund} */ ('aus'),
  ]);
  /** @type {Befund} */
  let botschutz = 'aus';
  if (bot) {
    botschutz = bot.urteil !== 'gestoert' ? 'ok' : bot.grund.endsWith('-input-secret') ? 'ungueltig' : 'nicht-pruefbar';
  }
  const pruefungen = {
    empfaenger: pruefeEmpfaenger(empfaenger),
    mail,
    botschutz,
    meldeweg,
    // Sind `meldeweg` und `fehlermeldung` beide aus, erfährt niemand von einem gescheiterten Versand.
    fehlermeldung: /** @type {Befund} */ (!process.env.GLITCHTIP_DSN ? 'aus' : dsnLesbar(process.env.GLITCHTIP_DSN) ? 'ok' : 'ungueltig'),
  };
  const ok = Object.values(pruefungen).every((b) => b === 'ok' || b === 'aus' || b === 'nicht-pruefbar');
  return { ok, pruefungen };
}

/** @param {string} s */
const html = (s) => s.replace(/[&<>"]/g, (z) => `&#${z.charCodeAt(0)};`);

/**
 * Antwort für Besucher, deren Browser das Formular ohne unser Skript abschickt (Skript noch
 * nicht geladen oder blockiert). Statt rohem JSON bekommen sie eine lesbare Seite.
 * @param {any} req
 * @param {any} res
 * @param {string} name  Anzeigename der Website
 * @returns {any} `res`, bei normalen Anfragen unverändert
 */
export function antwortAlsSeite(req, res, name) {
  const typ = String(req.headers['content-type'] ?? '');
  const will = String(req.headers.accept ?? '');
  if (!typ.startsWith('application/x-www-form-urlencoded') || !will.includes('text/html')) return res;
  return {
    status(/** @type {number} */ code) { res.status(code); return this; },
    json(/** @type {{ ok?: boolean, error?: string }} */ daten) {
      const titel = daten.ok ? 'Vielen Dank!' : 'Das hat nicht geklappt';
      const text = daten.ok ? 'Die Anfrage ist angekommen.'
        : `${daten.error ?? 'Interner Fehler.'} Bitte zurückgehen und noch einmal absenden.`;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.send(`<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>${titel} · ${html(name)}</title><body style="font:18px/1.5 system-ui;max-width:34rem;margin:15vh auto;padding:0 1.25rem"><h1>${titel}</h1><p>${html(text)}</p><p><a href="/">Zur Startseite von ${html(name)}</a></p>`);
      return this;
    },
  };
}
