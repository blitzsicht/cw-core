// @ts-check
import { buildLeadEmail } from '../utils/forms/build-lead-email.js';
import { getClientIp } from '../utils/net/get-client-ip.js';
import { emitLead } from './lead-sink.js';
import { recordConversion } from './conversion-store.js';
import { captureError } from './error-sink.js';
import { ohneAdressen, antwortAlsSeite, pruefeTurnstile, selbsttest, sendeMail } from './zustellung.js';
import { erstelleRateLimit } from './rate-limit.js';

/**
 * @cw/core – createContactHandler
 *
 * Zentraler Form-Handler fuer alle Customer-Websites mit eigenem Vercel-Function-
 * Endpoint (api/contact.ts). Kapselt die komplette Spam-Defense-in-Depth in einem
 * Aufruf — keine inline-Logik mehr in den Customer-Repos.
 *
 * Schichten (in Pruef-Reihenfolge):
 *   1. Method-Check    — nur POST
 *   2. Origin-Check    — nur erlaubte Domains (verhindert Cross-Site-Submission)
 *   3. Rate-Limit      — pro IP (Upstash Redis wenn konfiguriert, sonst in-memory)
 *   4. Body-Parsing
 *   5. Honeypot        — botcheck + url_honey -> silent drop (200 ok); mit gültigem
 *                        Turnstile-Token Zustellung mit Betreff „[Spamverdacht] …“
 *   6. Turnstile       — optional: erzwungen NUR wenn TURNSTILE_SECRET_KEY gesetzt ist,
 *                        sonst übersprungen (Schichten 1-5 + 7-9 bleiben aktiv). Antwortet
 *                        Cloudflare nicht oder ist das Secret falsch, läuft die Anfrage weiter
 *                        und GlitchTip meldet die Störung
 *   7. Email-Validation — bei `formType=rueckruf` UND `allowRueckruf: true` stattdessen
 *                        Telefon Pflicht, E-Mail freiwillig (wenn angegeben, muss sie
 *                        plausibel sein). Ohne Opt-in bleibt die E-Mail Pflicht, s. u.
 *                        Telefon + Zeitfenster werden in jedem Formular geprüft, sobald
 *                        sie gesendet werden (Telefon: nur Ziffern, Leerzeichen, + ( ) / - .
 *                        und ein Durchwahl-Trenner).
 *                        Bei `formType=empfehlung` UND `allowEmpfehlung: true`: Name
 *                        Pflicht, E-Mail ODER Telefon (mindestens eins), `empfohlen`
 *                        freiwillig und max. 80 Zeichen.
 *                        `requiredFields` (Kontaktformular, nicht Rückruf/Empfehlung):
 *                        jedes genannte Feld muss Text enthalten, sonst 400.
 *   8. Content-Filter  — Spam-Keywords / mehrere URLs / BTC/ETH / Cyrillic-Anteil
 *                        -> nach bestandenem Turnstile Zustellung mit Betreff
 *                        „[Spamverdacht] …“, sonst silent drop (200 ok)
 *   9. Resend-Versand  — bis zu drei Versuche, s. zustellung.js
 *
 * `?selbsttest` (GET oder POST) prüft die Konfiguration, ohne zu senden (200 gesund, 503 defekt).
 *
 * Erforderliche Vercel Env-Vars (Production):
 *   - CONTACT_EMAIL            — Empfaenger-Adresse (z.B. info@kunde.de). Muss die Adresse
 *                                DES KUNDEN sein, nicht die von Blitzsicht — sonst bekommt
 *                                der Kunde seine Leads nie (Vorfall zink-baeckerei 2026-07-17,
 *                                Guard: scripts/validate-form-backend.mjs im prebuild).
 *                                Komma-Liste erlaubt; Whitespace wird getrimmt.
 *   - RESEND_API_KEY           — Resend API Key
 *
 * Optional (eigener Empfänger je Lead-Art — ohne die Var gilt CONTACT_EMAIL):
 *   - CONTACT_EMAIL_RUECKRUF   — für `kind: 'rueckruf'` (nur mit `allowRueckruf: true`)
 *   - CONTACT_EMAIL_EMPFEHLUNG — für `kind: 'empfehlung'` (nur mit `allowEmpfehlung: true`)
 *   - CONTACT_EMAIL_WAITLIST   — für Endpoints mit `kind: 'waitlist'`
 *                                Gleiches Format und gleiche Regeln wie CONTACT_EMAIL (Adresse
 *                                des Kunden, Komma-Liste). Leer oder nur Leerraum → Rückfall auf
 *                                CONTACT_EMAIL. Maßgeblich ist die Lead-Art, die der Handler
 *                                festlegt, nicht das `formType` des Clients. Nach der Annahme
 *                                durch Resend steht in den Vercel-Logs
 *                                „[contact-handler] an Resend übergeben, Empfänger aus <VAR>“
 *                                (nur der Name, keine Adresse).
 *                                Die Variablen gelten für das ganze Vercel-Projekt, nicht je
 *                                Endpoint: Jedes Formular derselben Lead-Art geht an dieselbe
 *                                Liste. Ein zweites Rückruf-Formular mit anderem Zweck landet
 *                                also ebenfalls in CONTACT_EMAIL_RUECKRUF.
 *
 * Optional (Blitzsicht-Mitschnitt — Handler funktioniert auch ohne):
 *   - LEAD_BCC_EMAIL           — bcc-Kopie jedes Leads (z.B. servus@blitzsicht.com), sinnvoll
 *                                als Shared Env auf Team-Ebene. Adressen, die schon im `to`
 *                                stehen, werden automatisch uebersprungen.
 *
 * Optional (Bot-Schutz-Verstärkung — Handler funktioniert auch ohne):
 *   - TURNSTILE_SECRET_KEY     — Cloudflare Turnstile Secret (+ PUBLIC_TURNSTILE_SITE_KEY
 *                                im Build + challenges.cloudflare.com in der CSP).
 *                                Fehlt der Key, wird Turnstile übersprungen.
 *
 * Optional (fuer persistenten Rate-Limit ueber alle Vercel-Function-Instances):
 *   - UPSTASH_REDIS_REST_URL
 *   - UPSTASH_REDIS_REST_TOKEN
 *
 * @example Customer-Repo api/contact.ts:
 *   import { createContactHandler } from '@cw/core/api/contact-handler';
 *
 *   export default createContactHandler({
 *     allowedOrigins: ['https://kunde.de', 'https://www.kunde.de'],
 *     fromName: 'Kunde GmbH',
 *     subject: 'Neue Anfrage ueber kunde.de',
 *   });
 */

/**
 * @typedef {Object} ContactHandlerConfig
 * @property {string[]} allowedOrigins
 * @property {string} fromName
 * @property {string} [fromEmail]
 * @property {string} subject
 * @property {number} [rateLimitMax]
 * @property {number} [rateLimitWindowMs]
 * @property {string[]} [extraSpamKeywords]
 * @property {'contact-form'|'waitlist'} [kind] – Lead-Art des Endpoints. Default
 *   'contact-form' (bisheriges Verhalten). 'waitlist' für Wartelisten-Formulare
 *   (ContactForm formType="waitlist"): extrahiert zusätzlich `studio` und labelt
 *   den Telegram-Push als Warteliste.
 * @property {boolean} [allowRueckruf] – Opt-in für ContactForm formType="rueckruf".
 *   Default false. Nur mit `true` nimmt der Endpoint einen Rückruf-Wunsch OHNE E-Mail
 *   an (Telefon ist dann Pflicht) und labelt den Lead als `kind: 'rueckruf'`. Grund:
 *   `formType` kommt vom Client — ohne Opt-in könnte ein handgebauter POST an jedem
 *   Endpoint die E-Mail-Pflicht aufheben und `kind` (z. B. 'waitlist') überschreiben.
 *   Ohne Opt-in wird `formType=rueckruf` wie ein normaler Kontakt behandelt; fehlt dann
 *   die E-Mail, antwortet der Endpoint 400, meldet den Lead aber als Zustellfehler an
 *   Telegram + GlitchTip (eingebautes Formular, vergessenes Opt-in → kein stiller Verlust).
 * @property {string[]} [extraFields] – Whitelist zusätzlicher Body-Felder (Strings, getrimmt,
 *   je max. 2000 Zeichen). Erscheinen als "Feld: Wert"-Block in der Mail ans Postfach (Reihenfolge
 *   der Whitelist) und fließen in den Spam-Haystack ein. Nicht in Telegram/Conversion-Store.
 * @property {boolean} [requireConsent] – true: `body.consent` muss true/"on"/"true" sein, sonst 400.
 * @property {'full'|'minimal'|false} [leadSink] – Telegram-Push (emitLead). Default 'full' =
 *   bisheriges Verhalten. 'minimal': nur Projekt, Art/Betreff, `paket` (falls in extraFields),
 *   Zeitstempel, Origin + "Details im Postfach" — keine Personendaten, keine IP/UA.
 *   false: kein Telegram-Aufruf. Conversion-Store und GlitchTip bleiben unberührt.
 * @property {ConfirmationConfig} [confirmation] – Text-Bestätigungsmail an `body.email` nach
 *   erfolgreicher Postfach-Mail (nur wenn eine E-Mail angegeben wurde). Kein Bcc, kein zweiter
 *   Lead-/Conversion-/GlitchTip-Eintrag; Fehler → console.error, Antwort bleibt 200.
 * @property {boolean} [allowEmpfehlung] – Opt-in für ContactForm formType="empfehlung".
 *   Default false, Begründung wie bei `allowRueckruf`. Nur mit `true` gilt: Name Pflicht,
 *   E-Mail ODER Telefon (mindestens eins), Feld `empfohlen` (max. 80 Zeichen, läuft durch
 *   den Inhaltsfilter), Lead als `kind: 'empfehlung'`. Ohne Opt-in wie ein Kontakt; eine
 *   Empfehlung ohne E-Mail, aber mit Telefon → 400 + Alarm an Telegram und GlitchTip.
 * @property {string[]} [requiredFields] – Pflichtfelder des Kontaktformulars am Server, z. B.
 *   `['telefon', 'anliegen', 'ausfuehrungsort']`. Default `[]`. Fehlt ein Feld oder ist es
 *   nur Leerraum → 400 „<Label> fehlt.“. Gilt NICHT für `formType` 'rueckruf'/'empfehlung'
 *   (die haben ihre eigenen Regeln), wohl aber für jede andere Anfrage an diesen Endpoint —
 *   auch Audit/Bewerbung/Warteliste, die kein `formType` senden. Namen aus `extraFields`
 *   oder feste Felder (`telefon`, `zeitfenster`, `company` …).
 * @property {Record<string, string>} [extraFieldLabels] – Anzeigename je Feld aus `extraFields`
 *   in der Mail ans Postfach (Text und HTML) und in der Meldung von `requiredFields`. Ohne
 *   Eintrag bleibt der Feldname, und das Feld fehlt im Zitat des Antwort-Knopfs (es geht an
 *   den Kunden zurück). Telegram zeigt Zusatzfelder nicht (außer `paket` im
 *   Minimalmodus, mit festem Label); die Bestätigungsmail bekommt sie weiter unter dem Feldnamen.
 */

/**
 * @typedef {Object} ConfirmationConfig
 * @property {string} subject
 * @property {(fields: Record<string, string>) => string} text
 * @property {string} [replyTo]   Default: erster Empfänger der verwendeten Liste (CONTACT_EMAIL bzw. CONTACT_EMAIL_<ART>)
 */

/**
 * @typedef {Object} FormPayload
 * @property {string} [name]
 * @property {string} [email]
 * @property {string} [company]
 * @property {string} [phone]
 * @property {string} [message]
 * @property {string} [website]
 * @property {string} [studio]  – Studio-/Betriebsname (formType="waitlist")
 * @property {string} [formType] – nur 'rueckruf' und 'empfehlung' werden ausgewertet (Hidden-Feld)
 * @property {string} [telefon]  – Rückrufnummer (formType="rueckruf"), mind. 6 Ziffern
 * @property {string} [zeitfenster] – gewünschtes Rückruf-Zeitfenster, max. 60 Zeichen
 * @property {string} [empfohlen] – Vorname oder Firma der empfohlenen Person (formType="empfehlung"), max. 80 Zeichen
 * @property {string|boolean} [botcheck]
 * @property {string} [url_honey]
 * @property {string|boolean} [consent]  – Einwilligung (nur mit `requireConsent`)
 * @property {string} [cf-turnstile-response]
 * @property {string} [gclid]   – Ad-Attribution (Google-Klick-ID), s. ATTRIBUTION_KEYS
 * @property {string} [utm_source]
 * @property {string} [utm_medium]
 * @property {string} [utm_campaign]
 * @property {string|boolean} [marketing_consent]  – Einwilligung für Ads-Conversion-Messung (gclid-Upload). Default-Deny.
 * @property {string} [marketing_consent_version]  – Version des angezeigten Consent-Textes (DSGVO-Rechenschaft).
 */

/**
 * @typedef {Record<string, string>} Attribution
 * Gesammelte Ad-/Kampagnen-Attribution (gclid + utm_*). Wird cookielos über
 * Hidden-Form-Felder eingesammelt (URL-Parameter, kein Cookie/kein Consent-Banner)
 * und in Lead-Mail + Telegram-Payload durchgereicht → ermöglicht Offline-Conversion-
 * Zuordnung in Google Ads ohne Browser-Tag.
 */

const EXTRA_FIELD_MAX = 2000;

const DEFAULT_SPAM_KEYWORDS = [
  'seo services', 'seo service', 'link building', 'backlink',
  'cooperation proposal', 'guest post', 'collaboration partnership',
  'crypto', 'bitcoin', 'btc wallet', 'eth wallet',
  'casino', 'viagra', 'cialis',
  'сотрудничество', 'продвижение', 'предложение',
  'click here now', 'limited time offer', 'act now',
];

/**
 * Zerlegt eine Env-Adressliste (`CONTACT_EMAIL`, `LEAD_BCC_EMAIL`) in saubere Einzeladressen.
 *
 * Robust gegen zwei real aufgetretene Konfig-Artefakte:
 *   - Trailing-`\n` durch `echo "adresse@x.de" | vercel env add …` (das alte Onboarding-Howto
 *     schrieb genau das — mehrere Projekte trugen den Newline im Wert).
 *   - Komma-Liste, wenn ein Kunde mehrere Empfaenger will.
 *
 * @param {string|undefined} raw
 * @returns {string[]}
 */
function parseAddressList(raw) {
  return String(raw || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Env-Variable mit eigenem Empfänger je Lead-Art. `contact-form` hat keine eigene, dort
 * gilt immer CONTACT_EMAIL.
 */
const RECIPIENT_ENV_BY_KIND = /** @type {const} */ ({
  rueckruf: 'CONTACT_EMAIL_RUECKRUF',
  empfehlung: 'CONTACT_EMAIL_EMPFEHLUNG',
  waitlist: 'CONTACT_EMAIL_WAITLIST',
});

/**
 * Empfängerliste für eine Lead-Art: die Art-Variable, wenn sie mindestens eine Adresse
 * enthält, sonst CONTACT_EMAIL. `varName` ist der Name der verwendeten Variablen (für die
 * Logzeile und GlitchTip — nie die Adresse selbst loggen). `artVar` ist die geprüfte
 * Art-Variable, auch wenn sie leer war (`null` bei `contact-form`) — für den Alarm, wenn
 * gar kein Empfänger da ist.
 *
 * @param {string} kind Lead-Art aus `leadData.kind`
 * @returns {{ varName: string, recipients: string[], artVar: string | null }}
 */
function resolveRecipients(kind) {
  const artVar = Object.prototype.hasOwnProperty.call(RECIPIENT_ENV_BY_KIND, kind)
    ? RECIPIENT_ENV_BY_KIND[/** @type {keyof typeof RECIPIENT_ENV_BY_KIND} */ (kind)]
    : null;
  if (artVar) {
    const liste = parseAddressList(process.env[artVar]);
    if (liste.length > 0) return { varName: artVar, recipients: liste, artVar };
  }
  return { varName: 'CONTACT_EMAIL', recipients: parseAddressList(process.env.CONTACT_EMAIL), artVar };
}

const URL_PATTERN = /https?:\/\/[^\s<>"]+/gi;
const BTC_PATTERN = /\b(bc1|[13])[a-zA-HJ-NP-Z0-9]{25,62}\b/;
// Ohne `g`: Mit `g` merkt sich .test() die Stelle und lässt jede zweite Nachricht durch.
const ETH_PATTERN = /\b0x[a-fA-F0-9]{40}\b/;

// Ad-Klick-IDs + UTM-Parameter, die aus dem Formular-Body als Attribution
// durchgereicht werden. Whitelist (nie beliebige Keys übernehmen). Google:
// gclid/gbraid/wbraid · Microsoft/Bing: msclkid · Meta: fbclid.
const ATTRIBUTION_KEYS = [
  'gclid', 'gbraid', 'wbraid', 'msclkid', 'fbclid',
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
];
const ATTRIBUTION_MAX_LEN = 512; // harte Kappung gegen Payload-Missbrauch

// Rückruf-Wunsch (ContactForm formType="rueckruf").
const TELEFON_MIN_ZIFFERN = 6;
const TELEFON_MAX_LEN = 40;     // „+49 (0) 941 123 456-78 Durchwahl 12“ passt, ein Roman nicht
const ZEITFENSTER_MAX_LEN = 60;
// Empfehlung (ContactForm formType="empfehlung"): nur Vorname oder Firma — mehr über
// Dritte soll das Formular nicht erheben. Gleiche Grenze wie `maxlength` im Formular.
const EMPFOHLEN_MAX_LEN = 80;
// Anzeigename fester Felder in der `requiredFields`-Meldung („Telefonnummer fehlt.“ wie beim
// Rückruf). Zusatzfelder nehmen ihr Label aus `extraFieldLabels`.
/** @type {Record<string, string>} */
const FESTE_FELD_LABELS = {
  telefon: 'Telefonnummer',
  name: 'Name',
  company: 'Unternehmen',
  message: 'Nachricht',
  zeitfenster: 'Zeitfenster',
  phone: 'Telefonnummer',
  website: 'Website',
};
// Erlaubte Zeichen: Ziffern, Leerzeichen, + ( ) / - . — optional EIN Durchwahl-Trenner
// („ext“, „ext.“, „x“, „DW“, „Durchwahl“) mit Ziffern dahinter. Buchstaben sonst nie:
// die Nummer steht in der Lead-Mail als tel:-Link, dort hat Text nichts verloren.
const TELEFON_ZEICHEN = /^[\d +()\/.-]+(?:(?:ext\.?|x|dw\.?|durchwahl)[ ]*[\d -]+)?$/i;

/**
 * Plausible Telefonnummer: nur erlaubte Zeichen (s. TELEFON_ZEICHEN), max. 40 Zeichen,
 * und nach dem Entfernen aller Zeichen außer Ziffern und `+` bleiben mindestens 6 Ziffern.
 * @param {string} telefon – bereits getrimmt
 * @returns {boolean}
 */
export function telefonGueltig(telefon) {
  if (!telefon || telefon.length > TELEFON_MAX_LEN) return false;
  if (!TELEFON_ZEICHEN.test(telefon)) return false;
  const ziffern = telefon.replace(/[^\d+]/g, '').replace(/\+/g, '');
  return ziffern.length >= TELEFON_MIN_ZIFFERN;
}

/**
 * Sammelt nur die Whitelist-Attribution-Keys aus dem Body, getrimmt + gekappt.
 * Gibt undefined zurück, wenn keine Attribution vorhanden ist (abwärtskompatibel).
 * @param {Record<string, unknown>} body
 * @returns {Attribution | undefined}
 */
function collectAttribution(body) {
  /** @type {Attribution} */
  const out = {};
  for (const key of ATTRIBUTION_KEYS) {
    const raw = body[key];
    if (typeof raw !== 'string') continue;
    const val = raw.trim().slice(0, ATTRIBUTION_MAX_LEN);
    if (val) out[key] = val;
  }
  return Object.keys(out).length ? out : undefined;
}

const checkRateLimit = erstelleRateLimit('contact');

/**
 * Warum der Inhaltsfilter anschlägt — oder `null`, wenn nicht. Der Grund geht in die
 * Drop-Meldung an GlitchTip: nur die Kategorie, nie der Inhalt.
 * @param {string} message
 * @param {string[]} extraKeywords
 * @returns {'keyword'|'urls'|'crypto'|'script'|null}
 */
function spamGrund(message, extraKeywords) {
  if (!message) return null;
  const lower = message.toLowerCase();
  const keywords = [...DEFAULT_SPAM_KEYWORDS, ...(extraKeywords || [])];
  if (keywords.some(kw => lower.includes(kw))) return 'keyword';
  const urls = message.match(URL_PATTERN);
  if (urls && urls.length >= 2) return 'urls';
  if (BTC_PATTERN.test(message) || ETH_PATTERN.test(message)) return 'crypto';
  const cyrillicCount = (message.match(/[Ѐ-ӿ]/g) || []).length;
  const cjkCount = (message.match(/[一-鿿぀-ヿ]/g) || []).length;
  const totalLetters = (message.match(/\p{L}/gu) || []).length;
  if (totalLetters > 20 && (cyrillicCount + cjkCount) / totalLetters > 0.3) return 'script';
  return null;
}

/** Customer-Slug für GlitchTip-Events. */
function projektSlug() {
  return process.env.PROJECT_NAME || process.env.VERCEL_GIT_REPO_SLUG || '';
}

/**
 * @param {string} url
 * @returns {string}
 */
function safeOrigin(url) {
  try { return new URL(url).origin; }
  catch { return ''; }
}

/**
 * Bestätigungsmail an den Absender (nur Text, kein Bcc). Wirft nie: Fehler werden ohne
 * Secrets geloggt, die Antwort an den Browser bleibt 200. Bewusst KEIN captureError —
 * die Bestellung ist angekommen, es soll kein zweiter GlitchTip-Eintrag entstehen.
 * @param {{ confirmation: ConfirmationConfig, apiKey: string, fromName: string, fromEmail: string, to: string, defaultReplyTo: string, vorgang?: string, fields: Record<string, string> }} p
 * @returns {Promise<void>}
 */
async function sendConfirmation(p) {
  try {
    const text = p.confirmation.text(p.fields);
    const displayName = p.fromName.replace(/[\r\n]+/g, ' ').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    // Mit Vorgang: Schickt der Besucher nach einem Verbindungsfehler noch einmal ab, bekommt er
    // keine zweite Bestätigung. Kurzes Budget, denn die Anfrage selbst ist schon angekommen.
    const r = await sendeMail(p.apiKey, {
      from: `"${displayName}" <${p.fromEmail}>`,
      to: p.to,
      reply_to: p.confirmation.replyTo || p.defaultReplyTo,
      subject: p.confirmation.subject.replace(/[\r\n]+/g, ' '),
      text,
    }, { vorgang: p.vorgang, budgetMs: 4000, pausen: [300] });
    if (!r.ok) {
      console.error('[contact-handler] confirmation mail failed, status=', r.status);
    }
  } catch (err) {
    console.error('[contact-handler] confirmation mail error:', err instanceof Error ? err.message : 'unknown');
  }
}

/**
 * @param {ContactHandlerConfig} config
 * @returns {(req: any, res: any) => Promise<void>}
 */
export function createContactHandler(config) {
  const allowedOrigins = config.allowedOrigins;
  const fromName = config.fromName;
  const fromEmail = config.fromEmail || 'noreply@blitzsicht.com';
  const subject = config.subject;
  const rateLimitMax = config.rateLimitMax ?? 3;
  const rateLimitWindowMs = config.rateLimitWindowMs ?? 10 * 60 * 1000;
  const extraSpamKeywords = config.extraSpamKeywords || [];
  const kind = config.kind || 'contact-form';
  const allowRueckruf = config.allowRueckruf === true;
  const allowEmpfehlung = config.allowEmpfehlung === true;
  const extraFieldNames = config.extraFields || [];
  const requireConsent = config.requireConsent === true;
  const confirmation = config.confirmation;
  const leadSink = config.leadSink === 'minimal' || config.leadSink === false ? config.leadSink : 'full';
  const requiredFields = Array.isArray(config.requiredFields) ? config.requiredFields : [];
  const extraFieldLabels = config.extraFieldLabels || {};
  /**
   * Anzeigename eines Zusatzfelds (`extraFieldLabels`), sonst der Feldname.
   * @param {string} feld
   * @returns {string}
   */
  const labelFuer = (feld) => {
    const l = Object.hasOwn(extraFieldLabels, feld) ? extraFieldLabels[feld] : undefined;
    return typeof l === 'string' && l.trim() ? l.trim() : feld;
  };
  /**
   * Meldung für ein fehlendes Pflichtfeld: eigenes Label, sonst festes Label, sonst Feldname.
   * @param {string} feld
   * @returns {string}
   */
  const pflichtfeldFehlt = (feld) => {
    const eigenes = labelFuer(feld);
    if (eigenes !== feld) return `${eigenes} fehlt.`;
    if (Object.hasOwn(FESTE_FELD_LABELS, feld)) return `${FESTE_FELD_LABELS[feld]} fehlt.`;
    return `Pflichtfeld „${feld}“ fehlt.`;
  };

  /**
   * Telegram-Push je nach `leadSink`. 'full' ruft emitLead unverändert auf.
   * @param {import('./lead-sink.js').Lead} lead
   * @param {import('./lead-sink.js').LeadCtx} ctx
   * @returns {Promise<boolean>} ob Telegram die Meldung angenommen hat
   */
  const emit = async (lead, ctx) => {
    if (leadSink === false) return false;
    if (leadSink === 'full') return emitLead(lead, ctx);
    const paket = lead.paket;
    return emitLead(
      { project: lead.project, fromName: lead.fromName, email: '', kind: lead.kind, subject, ...(paket ? { paket } : {}) },
      { origin: ctx.origin, ...(ctx.verdacht ? { verdacht: true } : {}), ...(ctx.deliveryError ? { deliveryError: ctx.deliveryError } : {}), minimal: true },
    );
  };

  /** @type {{ bis: number, ergebnis: Promise<import('./zustellung.js').Selbsttest> } | undefined} */
  let letzterSelbsttest;
  let blockadeStummBis = 0;

  const inner = async function handleContact(req, antwort) {
    const res = antwortAlsSeite(req, antwort, fromName);
    // Selbsttest für cw-uptime: `/api/contact?selbsttest`, per GET oder POST. Sendet nichts.
    // Der Wächter nutzt POST, weil ältere Versionen dieselbe Anfrage mit 400 beantworten. Das
    // Ergebnis gilt 4 min, damit fremde Aufrufe Resend und Cloudflare nicht belasten.
    if ((req.method === 'GET' || req.method === 'POST') && /[?&]selbsttest\b/.test(String(req.url ?? ''))) {
      if (!letzterSelbsttest || letzterSelbsttest.bis < Date.now()) {
        letzterSelbsttest = {
          bis: Date.now() + 4 * 60_000,
          ergebnis: selbsttest({
            // Je Lead-Art dieses Endpoints eine Liste: Eine gefüllte darf eine leere nicht verdecken.
            empfaenger: [kind, ...(allowRueckruf ? ['rueckruf'] : []), ...(allowEmpfehlung ? ['empfehlung'] : [])]
              .map((art) => resolveRecipients(art).recipients),
            fromEmail,
            telegram: leadSink !== false,
          }),
        };
      }
      const ergebnis = await letzterSelbsttest.ergebnis;
      antwort.setHeader?.('Cache-Control', 'no-store');
      res.status(ergebnis.ok ? 200 : 503).json(ergebnis);
      return;
    }
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method Not Allowed' });
      return;
    }

    // Origin-Check
    const originHeader = req.headers.origin;
    const refererHeader = req.headers.referer;
    const origin = typeof originHeader === 'string' ? originHeader : '';
    const referer = typeof refererHeader === 'string' ? refererHeader : '';
    const sourceUrl = origin || (referer ? safeOrigin(referer) : '');
    if (sourceUrl && !allowedOrigins.includes(sourceUrl)) {
      console.warn('[contact-handler] blocked foreign origin:', sourceUrl);
      res.status(403).json({ ok: false, error: 'Forbidden origin.' });
      return;
    }

    // Rate-Limit
    const ip = getClientIp(req);
    const allowed = await checkRateLimit(ip, rateLimitMax, rateLimitWindowMs);
    if (!allowed) {
      res.status(429).json({ ok: false, error: 'Zu viele Anfragen. Bitte später erneut versuchen.' });
      return;
    }

    // Body parsen
    /** @type {FormPayload} */
    const body = (req.body && typeof req.body === 'object')
      ? req.body
      : (() => {
          try {
            const gelesen = JSON.parse(req.body);
            return gelesen && typeof gelesen === 'object' ? gelesen : {}; // `null` und Zahlen sind gültiges JSON
          } catch { return {}; }
        })();
    const vorgang = typeof body.cw_vorgang === 'string' ? body.cw_vorgang.slice(0, 64) : undefined;

    // Honeypot — silent drop. Bringt die Anfrage aber ein gültiges Turnstile-Token mit, saß ein
    // Browser davor (Autofill oder ein KI-Agent, der das versteckte Feld mitfüllt). Bis v0.205.0
    // sah dieser Mensch „Vielen Dank“, und die Anfrage war weg. Jetzt kommt sie mit dem Vermerk
    // „Spamverdacht“ an. GlitchTip hatte seit September 2026 genau einen solchen Fall (Inhaltsfilter).
    // Antwortet Cloudflare nicht, gilt dasselbe: lieber ein Spam zu viel im Postfach.
    let verdacht = '';
    /** @type {Awaited<ReturnType<typeof pruefeTurnstile>> | undefined} */
    let pruefung;
    if (body.botcheck || body.url_honey) {
      console.log('[contact-handler] honeypot triggered, ip=', ip);
      const secret = process.env.TURNSTILE_SECRET_KEY;
      const token = typeof body['cf-turnstile-response'] === 'string' ? body['cf-turnstile-response'] : '';
      // Ein Token gilt nur einmal: Das Ergebnis gilt auch für die Turnstile-Schicht unten.
      if (secret && token) pruefung = await pruefeTurnstile(secret, token, ip);
      if (pruefung && pruefung.urteil !== 'ungueltig') {
        verdacht = `honeypot:${body.url_honey ? 'url_honey' : 'botcheck'}`;
      } else {
        res.status(200).json({ ok: true });
        return;
      }
    }

    // Turnstile — OPTIONAL: nur erzwingen, wenn TURNSTILE_SECRET_KEY gesetzt ist.
    // Ohne Secret degradiert der Schutz bewusst auf Honeypot + Rate-Limit + Origin-Check
    // + Content-Filter (vier aktive Schichten) — ein funktionierendes Formular ist besser
    // als ein totes. Turnstile ist jederzeit per Env (+ Widget + CSP-Host) nachrüstbar,
    // ohne Code-Änderung. Mit gesetztem Secret ist die Prüfung weiterhin Pflicht.
    const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
    let turnstileBestanden = false;
    /** @type {Promise<void> | undefined} */
    let stoerungsmeldung;
    if (turnstileSecret) {
      const token = typeof body['cf-turnstile-response'] === 'string'
        ? body['cf-turnstile-response'] : '';
      if (!token) {
        // `cw_botschutz` setzt das ContactForm, wenn api.js nicht laden konnte (Werbeblocker,
        // CSP). Das ist die einzige Spur eines Formulars, das für alle Besucher tot ist.
        if (body.cw_botschutz === 'blockiert') {
          // Einmal je 10 min und Instanz: Das Feld setzt der Browser, jeder könnte sonst GlitchTip fluten.
          if (Date.now() >= blockadeStummBis) {
            blockadeStummBis = Date.now() + 10 * 60_000;
            await captureError(new Error('contact-drop:turnstile-laedt-nicht'), {
              project: projektSlug(),
              where: 'contact-handler:turnstile-blockiert',
              extra: { formular: kind },
            });
          }
          res.status(400).json({ ok: false, error: 'Der Bot-Schutz konnte nicht laden, oft liegt das an einem Werbeblocker.' });
          return;
        }
        res.status(400).json({ ok: false, error: 'Bot-Schutz-Prüfung fehlt.' });
        return;
      }
      const { urteil, grund: stoerung } = pruefung ?? await pruefeTurnstile(turnstileSecret, token, ip);
      if (urteil === 'ungueltig') {
        res.status(400).json({ ok: false, error: 'Bot-Schutz-Prüfung fehlgeschlagen.' });
        return;
      }
      if (urteil === 'gestoert') {
        // Cloudflare antwortet nicht oder unser Secret ist falsch. Die Anfrage läuft weiter wie
        // auf einer Seite ohne Turnstile (die übrigen Schichten bleiben aktiv): Ein Spam mehr
        // kostet weniger als jede echte Anfrage, solange die Störung dauert.
        console.error('[contact-handler] Turnstile nicht prüfbar:', stoerung);
        // Läuft neben dem Versand, damit die Meldung kein Zeitbudget kostet.
        stoerungsmeldung = captureError(new Error(`contact-turnstile-gestoert:${stoerung}`), {
          project: projektSlug(),
          where: 'contact-handler:turnstile-gestoert',
          extra: { grund: stoerung, formular: kind },
        });
      }
      turnstileBestanden = urteil === 'gueltig';
    } else {
      console.warn('[contact-handler] TURNSTILE_SECRET_KEY nicht gesetzt — Turnstile übersprungen (Honeypot + Rate-Limit + Origin-Check + Content-Filter bleiben aktiv).');
    }

    /**
     * Absage an den Browser. Wartet die Störungsmeldung ab: Nach der Antwort beendet Vercel die Function.
     * @param {number} status
     * @param {string} error
     */
    const absage = async (status, error) => {
      await stoerungsmeldung;
      res.status(status).json({ ok: false, error });
    };

    // Email-Validation. Beim Rückruf-Wunsch ist die E-Mail freiwillig — wer zurück-
    // gerufen werden will, gibt eine Nummer an, keine Adresse. `formType` kommt aber vom
    // Client: es wirkt nur an Endpoints mit `allowRueckruf: true`. Alle anderen Formulare
    // senden kein `formType` und laufen exakt durch die bisherige Prüfung.
    const rueckrufAngefragt = body.formType === 'rueckruf';
    const istRueckruf = rueckrufAngefragt && allowRueckruf;
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const telefon = typeof body.telefon === 'string' ? body.telefon.trim() : '';
    // Rückruf-Formular an einem Endpoint ohne Opt-in: vermutlich ein vergessenes
    // `allowRueckruf`. Nicht annehmen, aber auch nicht still verlieren — der Lead geht
    // unten als Zustellfehler an Telegram (+ GlitchTip), der Nutzer bekommt 400.
    const rueckrufNichtFreigeschaltet = rueckrufAngefragt && !allowRueckruf && !email && !!telefon;
    // Empfehlung: dasselbe Muster mit eigenem Opt-in `allowEmpfehlung`. Die beiden
    // Opt-ins sind getrennt — ein Rückruf-Endpoint nimmt keine Empfehlung an und umgekehrt.
    const empfehlungAngefragt = body.formType === 'empfehlung';
    const istEmpfehlung = empfehlungAngefragt && allowEmpfehlung;
    const empfehlungNichtFreigeschaltet = empfehlungAngefragt && !allowEmpfehlung && !email && !!telefon;
    if (istRueckruf) {
      if (email && !email.includes('@')) {
        await absage(400, 'E-Mail-Adresse ist ungültig.');
        return;
      }
    } else if (istEmpfehlung) {
      if (!email && !telefon) {
        await absage(400, 'Bitte E-Mail-Adresse oder Telefonnummer angeben.');
        return;
      }
      if (email && !email.includes('@')) {
        await absage(400, 'E-Mail-Adresse ist ungültig.');
        return;
      }
    } else if (!rueckrufNichtFreigeschaltet && !empfehlungNichtFreigeschaltet && (!email || !email.includes('@'))) {
      await absage(400, 'E-Mail-Adresse fehlt oder ist ungültig.');
      return;
    }

    // Telefon + Zeitfenster (Rückruf). Geprüft, sobald gesendet; Pflicht nur beim Rückruf.
    if (istRueckruf && !telefon) {
      await absage(400, 'Telefonnummer fehlt.');
      return;
    }
    if (telefon && !telefonGueltig(telefon)) {
      await absage(400, 'Telefonnummer ist ungültig.');
      return;
    }
    const zeitfenster = typeof body.zeitfenster === 'string' ? body.zeitfenster.trim() : '';
    if (zeitfenster.length > ZEITFENSTER_MAX_LEN) {
      await absage(400, 'Zeitfenster ist zu lang.');
      return;
    }

    // Pflichtfelder des Kontaktformulars (`requiredFields`). Rückruf und Empfehlung haben
    // eigene Regeln (oben) und bleiben unberührt, auch an einem Endpoint ohne Opt-in. Jeder
    // andere `formType` (kein anderes cw-core-Formular sendet einen) zählt als Kontakt: ein
    // handgebauter POST soll die Pflicht nicht mit einem erfundenen Typ umgehen.
    if (!rueckrufAngefragt && !empfehlungAngefragt) {
      for (const feld of requiredFields) {
        const roh = Object.hasOwn(body, feld) ? /** @type {Record<string, unknown>} */ (body)[feld] : undefined;
        if (typeof roh === 'string' && roh.trim()) continue;
        await absage(400, pflichtfeldFehlt(feld));
        return;
      }
    }

    // Einwilligung (nur wenn konfiguriert)
    if (requireConsent) {
      const c = /** @type {unknown} */ (body.consent);
      const consentGiven = c === true || (typeof c === 'string' && ['on', 'true'].includes(c.trim().toLowerCase()));
      if (!consentGiven) {
        await absage(400, 'Einwilligung fehlt.');
        return;
      }
    }

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (istEmpfehlung && !name) {
      await absage(400, 'Name fehlt.');
      return;
    }
    // `empfohlen` nur mit Opt-in auswerten — ohne bleibt die Anfrage ein Kontakt, und
    // der kennt das Feld nicht.
    const empfohlen = istEmpfehlung && typeof body.empfohlen === 'string' ? body.empfohlen.trim() : '';
    if (empfohlen.length > EMPFOHLEN_MAX_LEN) {
      await absage(400, 'Angabe zur empfohlenen Person ist zu lang (höchstens 80 Zeichen).');
      return;
    }
    const company = typeof body.company === 'string' ? body.company.trim() : '';
    // `telefon` (Rückruf) vor `phone` (Bewerbung) — beide landen im selben Lead-Feld.
    const phone = telefon || (typeof body.phone === 'string' ? body.phone.trim() : '');
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const website = typeof body.website === 'string' ? body.website.trim() : '';
    const studio = typeof body.studio === 'string' ? body.studio.trim() : '';
    /** @type {Array<[string, string]>} */
    const extras = [];
    for (const key of extraFieldNames) {
      const raw = Object.hasOwn(body, key) ? /** @type {Record<string, unknown>} */ (body)[key] : undefined;
      extras.push([key, typeof raw === 'string' ? raw.trim().slice(0, EXTRA_FIELD_MAX) : '']);
    }
    // Ad-Attribution (gclid + utm_*) cookielos aus Hidden-Feldern durchreichen.
    const attribution = collectAttribution(/** @type {Record<string, unknown>} */ (body));
    // Marketing-Consent-Signal (WS-E liefert die Checkbox/Consent-Mode-Flag). Gatet NUR
    // den conversion_queue-Write (gclid-Upload = einwilligungspflichtig). Default-Deny.
    const marketingConsent = body.marketing_consent === true
      || body.marketing_consent === 'true' || body.marketing_consent === '1';
    // Version des angezeigten Consent-Textes (WS-E liefert sie) — für DSGVO-Rechenschaft
    // (Art. 5(2)/7(1)) zusammen mit dem Zeitstempel in der conversion_queue protokolliert.
    const consentVersion = typeof body.marketing_consent_version === 'string'
      ? body.marketing_consent_version
      : undefined;

    // Content-Filter. Nach bestandenem Turnstile saß ein Browser davor: Die Anfrage kommt mit dem
    // Vermerk „Spamverdacht“ an, denn zwei Links schreibt auch ein Interessent. Bei
    // gestörtem Turnstile genauso. Ohne Turnstile silent drop. Das Log trägt keine Inhalte.
    const haystack = [name, company, studio, message, website, zeitfenster, telefon, empfohlen, ...extras.map(([, v]) => v)].filter(Boolean).join(' ');
    const grund = spamGrund(haystack, extraSpamKeywords);
    if (grund) console.log('[contact-handler] spam pattern matched, ip=', ip, 'grund=', grund);
    if (grund && (turnstileBestanden || stoerungsmeldung)) verdacht ||= `inhalt:${grund}`;
    else if (grund) {
      res.status(200).json({ ok: true });
      return;
    }

    // Lead-Objekt (für Versand + für den Fehlmeldungs-Alarm bei fehlender Env).
    const leadData = {
      project: process.env.PROJECT_NAME || process.env.VERCEL_GIT_REPO_SLUG || '',
      fromName, name, email, company, phone, website, message,
      kind: istRueckruf
        ? /** @type {const} */ ('rueckruf')
        : istEmpfehlung ? /** @type {const} */ ('empfehlung') : kind,
      ...(studio ? { studio } : {}),
      ...(zeitfenster ? { zeitfenster } : {}),
      ...(empfohlen ? { empfohlen } : {}),
      ...(attribution ? { attribution } : {}),
      zusatzfelder: extras.filter(([, v]) => v).map(([k, v]) => /** @type {[string, string]} */ ([labelFuer(k), v])),
      // Nur für den minimalen Telegram-Push (s. `emit`); im Default bleibt das Lead-Objekt unverändert.
      ...(leadSink === 'minimal' && extras.some(([k, v]) => k === 'paket' && v)
        ? { paket: (extras.find(([k]) => k === 'paket') || ['', ''])[1] } : {}),
    };
    const leadCtx = {
      ip,
      ua: typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : undefined,
      origin: sourceUrl,
      ...(verdacht ? { verdacht: true } : {}),
    };

    // Rückruf ohne Opt-in (s. o.): kein Versand, aber Alarm mit dem Lead statt stillem Verlust.
    if (rueckrufNichtFreigeschaltet) {
      console.error('[contact-handler] formType=rueckruf ohne allowRueckruf — Lead nur per Telegram gemeldet');
      await emit(leadData, {
        ...leadCtx,
        deliveryError: 'Rückruf-Formular an diesem Endpoint nicht freigeschaltet (allowRueckruf fehlt in api/contact)',
      });
      await captureError(new Error('contact-drop:rueckruf-ohne-opt-in'), {
        project: leadData.project,
        where: 'contact-handler:rueckruf-ohne-opt-in',
        extra: { formular: kind },
      });
      await absage(400, 'Rückruf-Formular ist hier nicht freigeschaltet.');
      return;
    }

    // Empfehlung ohne Opt-in: wie beim Rückruf kein Versand, aber Alarm statt Verlust.
    if (empfehlungNichtFreigeschaltet) {
      console.error('[contact-handler] formType=empfehlung ohne allowEmpfehlung — Lead nur per Telegram gemeldet');
      await emit(leadData, {
        ...leadCtx,
        deliveryError: 'Empfehlungs-Formular an diesem Endpoint nicht freigeschaltet (allowEmpfehlung fehlt in api/contact)',
      });
      await captureError(new Error('contact-drop:empfehlung-ohne-opt-in'), {
        project: leadData.project,
        where: 'contact-handler:empfehlung-ohne-opt-in',
        extra: { formular: kind },
      });
      await absage(400, 'Empfehlungs-Formular ist hier nicht freigeschaltet.');
      return;
    }

    // Resend-Versand. Fehlt eine Env-Var, wird der Lead trotzdem via Telegram gemeldet
    // (deliveryError) → Ops wird aktiv alarmiert UND der Lead geht nicht verloren.
    // Empfänger je Lead-Art (CONTACT_EMAIL_<ART>), sonst CONTACT_EMAIL — siehe Kopfkommentar.
    const { varName: recipientVar, recipients, artVar } = resolveRecipients(leadData.kind);
    if (recipients.length === 0) {
      // Beide Namen nennen: Ist die Art-Variable gesetzt, aber leer, soll Ops nicht nur
      // CONTACT_EMAIL setzen (dann liefen diese Leads still in die allgemeine Liste).
      const fehlt = artVar ? `CONTACT_EMAIL (und ${artVar})` : 'CONTACT_EMAIL';
      console.error(`[contact-handler] ${fehlt} missing`);
      await emit(leadData, { ...leadCtx, deliveryError: `${fehlt} nicht in Vercel-Env gesetzt` });
      await captureError(new Error('contact-config:empfaenger-fehlt'), { project: leadData.project, where: 'contact-handler:konfiguration' });
      await absage(500, 'Empfänger nicht konfiguriert.');
      return;
    }

    // Optionale Blitzsicht-Kopie: `LEAD_BCC_EMAIL` (Shared Env auf Team-Ebene). Ohne die
    // Var verhaelt sich der Handler exakt wie vorher. Adressen, die ohnehin schon im
    // `to` stehen, werden rausgefiltert — sonst bekaeme z.B. customer-blitzsicht
    // (CONTACT_EMAIL == LEAD_BCC_EMAIL) jeden Lead doppelt. Gefiltert wird gegen die
    // tatsaechlich verwendete Liste (bei CONTACT_EMAIL_<ART> also gegen diese).
    const toLower = new Set(recipients.map((a) => a.toLowerCase()));
    const bccList = parseAddressList(process.env.LEAD_BCC_EMAIL)
      .filter((a) => !toLower.has(a.toLowerCase()));
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      console.error('[contact-handler] RESEND_API_KEY missing');
      await emit(leadData, { ...leadCtx, deliveryError: 'RESEND_API_KEY nicht in Vercel-Env gesetzt' });
      await captureError(new Error('contact-config:resend-key-fehlt'), { project: leadData.project, where: 'contact-handler:konfiguration' });
      await absage(500, 'Email-Versand nicht konfiguriert.');
      return;
    }

    const mail = buildLeadEmail({
      siteName: fromName,
      fromAddress: fromEmail,
      leadName: name,
      leadEmail: email,
      leadCompany: company,
      leadStudio: studio,
      leadPhone: phone,
      leadWebsite: website,
      leadMessage: message,
      leadCallbackSlot: zeitfenster,
      leadEmpfohlen: empfohlen,
      leadAttribution: attribution,
      subject: verdacht ? `[Spamverdacht] ${subject}` : subject,
      ...(extras.length
        ? {
            extraFields: extras.filter(([, v]) => v).map(([k, v]) => /** @type {[string, string]} */ ([labelFuer(k), v])),
            // Ins Zitat an den Kunden nur Felder mit eigenem Label. Ohne Label ist es ein technisches
            // Feld (z. B. der Seitenpfad), das nur das Postfach angeht.
            quoteFields: extras.filter(([k, v]) => v && labelFuer(k) !== k).map(([k, v]) => /** @type {[string, string]} */ ([labelFuer(k), v])),
          }
        : {}),
    });

    try {
      const versand = sendeMail(apiKey, {
        from: mail.fromHeader,
        to: recipients,
        ...(bccList.length ? { bcc: bccList } : {}),
        // Ohne Lead-Adresse (Rückruf) kein reply_to — Resend lehnt einen leeren Wert ab.
        ...(email ? { reply_to: email } : {}),
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
      }, { vorgang });
      await Promise.allSettled([versand, stoerungsmeldung]);
      const r = await versand;
      if (!r.ok) {
        const errText = ohneAdressen(await r.text().catch(() => 'Unknown'));
        console.error('[contact-handler] Resend error', r.status, errText);
        // Bis hierher ging der Lead an dieser Stelle komplett verloren: kein emitLead,
        // kein Alarm — nur eine Fehlermeldung im Browser des Interessenten. Resend lehnt
        // u.a. ungueltige Empfaenger ab, also genau die Faelle, die man mitbekommen muss.
        await Promise.all([emit(leadData, {
          ...leadCtx,
          // 409: Resend arbeitet noch am ersten Versuch, die Mail kann also trotzdem ankommen.
          deliveryError: r.status === 409 ? 'Zustellung unklar (Resend HTTP 409), zuerst im Postfach nachsehen'
            : `Resend lehnte den Versand ab (HTTP ${r.status})`,
        }), captureError(new Error(`Resend ${r.status}: ${String(errText).slice(0, 300)}`), {
          project: leadData.project,
          where: 'contact-handler:resend-rejected',
          extra: { status: r.status, recipients: recipients.length, recipientVar },
        })]);
        res.status(400).json({ ok: false, error: 'Email konnte nicht gesendet werden.' });
        return;
      }
      // Beleg, welche Liste gegriffen hat (nur der Variablenname, keine Adresse). „Übergeben“,
      // nicht „zugestellt“: Resend hat angenommen, ein Bounce beim Empfänger kommt erst später.
      console.log(`[contact-handler] an Resend übergeben, Empfänger aus ${recipientVar}${verdacht ? `, Spamverdacht ${verdacht}` : ''}`);
      // emitLead BEFORE res.json — sonst killt Vercel die Function bevor der Telegram-fetch
      // fertig ist. AbortSignal in lead-sink begrenzt das auf max 5s, normal ~200ms.
      // Alle Side-Channels parallel + gekapselt: Promise.allSettled rejected nie, also
      // kann weder ein Telegram- noch ein Store-Fehler die bereits gesendete Mail in ein
      // falsches 500 verwandeln; Worst-Case-Latenz bleibt ~5s statt 2×5s sequenziell.
      // recordConversion ist No-op ohne CW_CONVERSION_STORE_URL oder ohne Consent.
      await Promise.allSettled([
        emit(leadData, leadCtx),
        ...(verdacht ? [] : [recordConversion(leadData, { ...leadCtx, marketingConsent, consentVersion })]),
        // Bestätigung erst NACH erfolgreicher Postfach-Mail, nur mit Absender-Adresse (Rückruf
        // ohne E-Mail: nichts zu bestätigen). Honeypot/Spam/Turnstile-Fehler kehren weiter oben
        // zurück und erreichen diese Stelle nie.
        // Bei gestörtem Turnstile keine: Bots könnten sonst über uns Mails an fremde Adressen schicken.
        ...(confirmation && email && !stoerungsmeldung && !verdacht ? [sendConfirmation({
          confirmation, apiKey, fromName, fromEmail, to: email, defaultReplyTo: recipients[0], vorgang,
          fields: { name, email, company, phone, message, website, ...Object.fromEntries(extras) },
        })] : []),
      ]);
      res.status(200).json({ ok: true });
    } catch (err) {
      console.error('[contact-handler] Resend fetch error:', err);
      await Promise.all([
        emit(leadData, { ...leadCtx, deliveryError: 'Resend nicht erreichbar' }),
        captureError(err, { project: leadData.project, where: 'contact-handler:resend-fetch' }),
      ]);
      res.status(500).json({ ok: false, error: 'Email konnte nicht gesendet werden.' });
    }
  };

  // Aeusseres Netz: alles, was die Schichten oben NICHT selbst abfangen (Upstash-Ausfall,
  // kaputter Body, Config-Drift), endete bisher als nackter Vercel-500 — ohne Log-Eintrag,
  // den jemand sieht, und ohne Alarm. Der Interessent bekam eine Fehlermeldung, Blitzsicht
  // erfuhr nie davon. Genau diese Klasse faengt GlitchTip ab.
  return async function handler(req, res) {
    try {
      await inner(req, res);
    } catch (err) {
      console.error('[contact-handler] uncaught:', err);
      await captureError(err, {
        project: process.env.PROJECT_NAME || process.env.VERCEL_GIT_REPO_SLUG || '',
        where: 'contact-handler:uncaught',
      });
      try {
        res.status(500).json({ ok: false, error: 'Interner Fehler.' });
      } catch {
        // Response war schon raus — nichts mehr zu tun.
      }
    }
  };
}
