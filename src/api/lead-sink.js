// @ts-check

/**
 * @cw/core – emitLead
 *
 * Optionaler Side-Channel für erfolgreiche Form-Submits — pusht den Lead
 * fire-and-forget an Telegram. Kein Throw, kein Block der HTTP-Response.
 *
 * Stille Degradation: wenn TELEGRAM_BOT_TOKEN oder TELEGRAM_CHAT_ID fehlen,
 * tut die Funktion nichts. Resend-Mail-Pfad bleibt davon unberührt.
 *
 * Benötigte Env-Vars (Production, optional):
 *   - TELEGRAM_BOT_TOKEN   — vom @BotFather
 *   - TELEGRAM_CHAT_ID     — Owner-DM- oder Group-Chat-ID
 *   - PROJECT_NAME         — Customer-Slug für Message-Header
 *                            (Fallback: VERCEL_GIT_REPO_SLUG)
 */

/**
 * @typedef {Object} Lead
 * @property {string} project
 * @property {string} fromName
 * @property {string} [name]
 * @property {string} email
 * @property {string} [company]
 * @property {string} [studio]  – Studio-/Betriebsname (Wartelisten-Formular)
 * @property {string} [phone]
 * @property {string} [website]
 * @property {string} [message]
 * @property {string} [zeitfenster] – gewünschtes Rückruf-Zeitfenster (kind 'rueckruf')
 * @property {string} [empfohlen] – Vorname oder Firma der empfohlenen Person (kind 'empfehlung')
 * @property {string} [subject] – nur `ctx.minimal`: Betreff der Anfrage
 * @property {string} [paket]   – nur `ctx.minimal`: Wert des Feldes `paket`
 * @property {'contact-form'|'audit'|'bewerbung'|'briefing-form'|'waitlist'|'rueckruf'|'empfehlung'} [kind]
 * @property {[string, string][]} [zusatzfelder] – nur bei `ctx.deliveryError`: Label und Wert der `extraFields`.
 * @property {Record<string,string>} [attribution] – gclid + utm_* (Ad-Herkunft), cookielos durchgereicht.
 * @property {string} [customerName]              – Briefing-only: Anzeigename des Kunden.
 * @property {number} [requiredFilled]            – Briefing-only: ausgefuellte Pflichtfelder.
 * @property {number} [requiredTotal]             – Briefing-only: Gesamt-Pflichtfelder.
 * @property {Record<string,string>} [briefingPayload] – Briefing-only: Form-Payload fuer Preview.
 */

/**
 * @typedef {Object} LeadCtx
 * @property {string} [ip]
 * @property {string} [ua]
 * @property {string} [origin]
 * @property {boolean} [minimal] – Datenschutz-Modus (contact-handler `leadSink: 'minimal'`):
 *   die Telegram-Nachricht enthält nur Projekt, Art/Betreff, `lead.paket`, Zeitstempel, Origin.
 * @property {string} [deliveryError] – Wenn gesetzt: Mail-Zustellung schlug fehl (z.B.
 *   fehlende Env-Var). Lead wird trotzdem mit Warn-Header gesendet (Alarm + kein Lead-Verlust).
 */

/**
 * @param {Lead} lead
 * @param {LeadCtx} ctx
 * @returns {Promise<boolean>} ob Telegram die Meldung angenommen hat
 */
export async function emitLead(lead, ctx) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return false;

  // Eine Frist für alle Versuche: Danach kann Vercel die Function beenden (Zeitbudget in zustellung.js).
  const ende = Date.now() + 5_000;
  const text = formatTelegramMessage(lead, ctx);
  // Die Grenze von Telegram zählt ohne die Escapes.
  const roh = text.replace(/\\(.)/g, '$1');
  if (roh.length > TELEGRAM_MAX) {
    // Nur bei gescheitertem Versand: Dann ist das die einzige Kopie, und nichts darf fehlen. Ohne
    // Formatierung, weil ein Schnitt mitten in einem Escape die ganze Nachricht kippen kann.
    const teile = roh.match(TEIL) ?? [];
    const ok = await Promise.all(teile.map((t, i) => zustellen(token,
      { chat_id: chatId, text: `(${i + 1}/${teile.length}) ${t}` }, ende)));
    return ok.every((s) => s === 200);
  }
  // Lehnt Telegram die Formatierung ab, kommt dieselbe Meldung ohne Formatierung. Vorher las
  // niemand die Antwort: Ein abgewiesener Text war weg, auch der Rettungsweg bei Mailausfall.
  const status = await zustellen(token, { chat_id: chatId, text, parse_mode: 'MarkdownV2' }, ende);
  if (status !== 400) return status === 200;
  return 200 === await sende(token, { chat_id: chatId, text: roh }, ende);
}

const TELEGRAM_MAX = 4096;
/** Mit `u` zerschneidet es kein Emoji. 2000 Zeichen sind höchstens 4000 Einheiten. */
const TEIL = /[^]{1,2000}/gu;

/**
 * 429 und 5xx: sicher nicht im Chat, also einmal neu. Nach einer Zeitüberschreitung (0) nicht:
 * Dann kann die Meldung längst im Chat stehen.
 * @param {string} token @param {Record<string, unknown>} nachricht @param {number} ende
 */
async function zustellen(token, nachricht, ende) {
  const status = await sende(token, nachricht, ende);
  if (status !== 429 && status < 500) return status;
  await new Promise((fertig) => { setTimeout(fertig, 400); });
  return sende(token, nachricht, ende);
}

/**
 * @param {string} token
 * @param {Record<string, unknown>} nachricht
 * @param {number} ende  Zeitpunkt in ms, danach kein Versuch mehr
 * @returns {Promise<number>} HTTP-Status, 0 wenn nicht erreichbar
 */
async function sende(token, nachricht, ende) {
  const rest = ende - Date.now();
  if (rest < 100) return 0;
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...nachricht, disable_web_page_preview: true }),
      signal: AbortSignal.timeout(Math.min(2_500, rest)),
    });
    if (!r.ok) console.error('[lead-sink] Telegram lehnte ab, status=', r.status);
    return r.ok ? 200 : r.status;
  } catch {
    console.error('[lead-sink] Telegram nicht erreichbar');
  }
  return 0; // never block form-response on TG outage
}

/**
 * Kürzt fertigen MarkdownV2-Text, ohne ein Escape zu zerschneiden. Ein `\\` am Ende ohne sein
 * Zeichen lässt Telegram die ganze Nachricht ablehnen.
 * Auch ein Emoji bleibt ganz: Ein halbes ist kein gültiges Zeichen mehr.
 * @param {string} s
 * @param {number} max
 */
function kuerzen(s, max) {
  let laenge = 0;
  let ende = 0;
  for (const zeichen of s.match(/\\[^]|[^]/gu) ?? []) {
    laenge += zeichen.length;
    if (laenge > max) break;
    ende += zeichen.length;
  }
  return s.slice(0, ende);
}

/**
 * Telegram MarkdownV2 verlangt Escape für: _ * [ ] ( ) ~ ` > # + - = | { } . !
 * @param {string} [s]
 * @returns {string}
 */
function esc(s = '') {
  return String(s).replace(/[_*\[\]()~`>#+\-=|{}.!\\]/g, '\\$&');
}

/**
 * @param {Lead} lead
 * @param {LeadCtx} ctx
 * @returns {string}
 */
function formatTelegramMessage(lead, ctx) {
  const project = esc(lead.project || 'unknown');
  const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');

  // Datenschutz-Modus: keine Personendaten, keine IP, kein UA, keine Freitextfelder.
  if (ctx.minimal) {
    const art = lead.kind === 'waitlist' ? '📋 *Warteliste*'
      : lead.kind === 'rueckruf' ? '📞 *Rückruf*'
        : lead.kind === 'empfehlung' ? '🤝 *Empfehlung*'
          : '🆕 *Anfrage*';
    const min = [ctx.deliveryError
      ? `⚠️ *ZUSTELLUNG FEHLGESCHLAGEN* · ${project}\n_${esc(ctx.deliveryError)}_`
      : `${art} · ${project}`];
    if (lead.subject) min.push(`*Betreff:* ${esc(lead.subject)}`);
    if (lead.paket) min.push(`*Paket:* ${esc(lead.paket.slice(0, 80))}`);
    min.push('', `_${esc(stamp + ' UTC')} · ${esc(ctx.origin || '')}_`, ctx.deliveryError ? 'Ohne Kontaktdaten, Datenschutz\\-Modus' : 'Details im Postfach');
    return kuerzen(min.join('\n'), 1024);
  }

  // Briefing-Form bekommt eine kompakte eigene Darstellung (≤200 Zeichen Pflicht aus CRIT-2).
  if (lead.kind === 'briefing-form') {
    const customer = esc(lead.customerName || lead.fromName || project);
    const filled = typeof lead.requiredFilled === 'number' ? lead.requiredFilled : 0;
    const total = typeof lead.requiredTotal === 'number' ? lead.requiredTotal : 0;

    // Preview: erste 2 ausgefuellte Felder aus dem Briefing-Payload — IDs wie
    // 'firmenname_offiziell', 'ansprechpartner', 'geschaeftsfuehrung' bevorzugen.
    /** @type {string[]} */
    const previewItems = [];
    const payload = lead.briefingPayload || {};
    const preferredKeys = ['firmenname_offiziell', 'firma', 'ansprechpartner', 'geschaeftsfuehrung', 'name'];
    for (const k of preferredKeys) {
      if (previewItems.length >= 2) break;
      const v = (payload[k] || '').trim();
      if (v) {
        const short = v.length > 40 ? v.slice(0, 40) + '…' : v;
        previewItems.push(`${esc(k)}: ${esc(short)}`);
      }
    }

    const lines = [
      ...(ctx.deliveryError ? [`⚠️ *NICHT ZUGESTELLT:* ${esc(ctx.deliveryError)}`] : []),
      `📋 *Briefing* · ${esc(customer)} · ${filled}/${total} Pflicht`,
    ];
    if (previewItems.length > 0) {
      lines.push('', ...previewItems);
    }
    // Footer-Zeile mit Stamp+Origin (gespiegelt vom Contact-Path)
    lines.push('', `_${esc(stamp + ' UTC')} · ${esc(ctx.origin || '')}_`);
    // Hard-Cap auf 200 Zeichen (inkl. Markdown-Escapes) wie in CRIT-2 spezifiziert
    return kuerzen(lines.join('\n'), 200);
  }

  // Default: Contact-Form / audit / bewerbung / waitlist — bisheriger Renderer;
  // waitlist bekommt nur einen eigenen Header + Studio-Zeile.
  // Bei deliveryError (z.B. RESEND_API_KEY/CONTACT_EMAIL fehlt) wird der Lead trotzdem
  // gesendet, mit Warn-Header — Ops wird alarmiert UND der Lead geht nicht verloren.
  const header = lead.kind === 'waitlist'
    ? `📋 *Warteliste* · ${project}`
    : lead.kind === 'rueckruf'
      ? `📞 *Rückruf* · ${project}`
      : lead.kind === 'empfehlung'
        ? `🤝 *Empfehlung* · ${project}`
        : `🆕 *Lead* · ${project}`;
  const lines = ctx.deliveryError
    ? [
        `⚠️ *ZUSTELLUNG FEHLGESCHLAGEN* · ${project}`,
        `_${esc(ctx.deliveryError)} — Lead per Mail nicht zugestellt, bitte manuell bearbeiten:_`,
        '',
        `*Name:*  ${esc(lead.name || '—')}`,
        `*Email:* ${esc(lead.email || '—')}`,
      ]
    : [
        header,
        '',
        `*Name:*  ${esc(lead.name || '—')}`,
        `*Email:* ${esc(lead.email || '—')}`,
      ];
  if (lead.studio)  lines.push(`*Studio:* ${esc(lead.studio)}`);
  if (lead.company) lines.push(`*Co\\.:*   ${esc(lead.company)}`);
  if (lead.phone)   lines.push(`*Tel:*   ${esc(lead.phone)}`);
  if (lead.zeitfenster) lines.push(`*Zeitfenster:* ${esc(lead.zeitfenster)}`);
  if (lead.empfohlen) lines.push(`*Empfohlen:* ${esc(lead.empfohlen)}`);
  if (lead.message) {
    // Kam die Mail nicht an, ist diese Meldung die einzige Kopie: dann nicht kürzen, emitLead teilt sie.
    const max = ctx.deliveryError ? 20_000 : 400;
    const trimmed = lead.message.length > max
      ? lead.message.slice(0, max).replace(/[\uD800-\uDBFF]$/, '') + '…'
      : lead.message;
    lines.push('', esc(trimmed));
  }
  if (ctx.deliveryError) for (const [label, wert] of lead.zusatzfelder ?? []) lines.push(`*${esc(label)}:* ${esc(wert)}`);
  // Ad-Herkunft kompakt: macht bezahlte Leads im Telegram sofort erkennbar.
  if (lead.attribution) {
    const a = lead.attribution;
    /** @type {string[]} */
    const bits = [];
    if (a.utm_source) bits.push(esc(a.utm_source + (a.utm_medium ? '/' + a.utm_medium : '')));
    if (a.utm_campaign) bits.push(esc(a.utm_campaign));
    if (a.gclid || a.gbraid || a.wbraid) bits.push('gclid');
    else if (a.msclkid) bits.push('msclkid');
    else if (a.fbclid) bits.push('fbclid');
    if (bits.length) lines.push('', `📣 ${bits.join(' · ')}`);
  }
  lines.push('', `_${esc(stamp + ' UTC')} · ${esc(ctx.origin || '')}_`);
  return ctx.deliveryError ? lines.join('\n') : kuerzen(lines.join('\n'), 1024);
}
