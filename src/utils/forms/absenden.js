// @ts-check
/**
 * @cw/core – Absenden des ContactForm: Bot-Prüfung abwarten und erneuern, Meldung ins Bild
 *
 * Gemessen am 22.12.2026 auf digital-direkt.com (Handygröße, nachgestellte Serverantwort):
 * - Ein Turnstile-Token gilt für genau eine Prüfung. Nach einer Fehlermeldung schickte der
 *   zweite Versuch denselben Token, der Server lehnte ihn ab, bis der Besucher neu lud.
 * - Wer schneller absendete, als Turnstile lädt, bekam „Bot-Schutz-Prüfung fehlt.“.
 * - Die Erfolgsmeldung stand 153 px über dem Bildrand: Das hohe Formular verschwindet, der
 *   kurze Block rückt an dessen Anfang.
 */

/** @param {ParentNode} form */
const token = (form) =>
  /** @type {HTMLInputElement | null} */ (form.querySelector('[name="cf-turnstile-response"]'))?.value ?? '';

/**
 * Wartet, bis Turnstile einen Token geliefert hat. Ohne Widget sofort `true`. Nach
 * `maxMs` `false`: Dann wird trotzdem gesendet, und der Server entscheidet. Dasselbe
 * sofort, wenn api.js nicht laden konnte (Werbeblocker, CSP): Dann kommt kein Token mehr.
 * @param {ParentNode} form
 * @param {{ maxMs?: number, schrittMs?: number, gescheitert?: () => boolean }} [optionen]
 * @returns {Promise<boolean>}
 */
export async function aufTokenWarten(form, { maxMs = 8000, schrittMs = 100, gescheitert = () => false } = {}) {
  if (!form.querySelector('.cf-turnstile')) return true;
  for (let gewartet = 0; !token(form); gewartet += schrittMs) {
    if (gewartet >= maxMs || gescheitert()) return false;
    await new Promise((fertig) => setTimeout(fertig, schrittMs));
  }
  return true;
}

/**
 * Fordert nach einem Fehlversuch einen frischen Token an, aber nur, wenn der im Feld
 * mitgeschickt wurde. Eine erst danach gelöste Prüfung ist unverbraucht und bleibt.
 * @param {ParentNode} form
 * @param {{ reset(widget: Element): void } | undefined} turnstile  `window.turnstile`
 * @param {string} gesendet  mitgeschickter Token, leer wenn ohne gesendet wurde
 * @returns {boolean} ob erneuert wurde
 */
export function tokenErneuern(form, turnstile, gesendet) {
  const widget = form.querySelector('.cf-turnstile');
  if (!widget || !turnstile || !gesendet || token(form) !== gesendet) return false;
  try {
    turnstile.reset(widget);
    return true;
  } catch {
    return false; // Widget noch nicht gerendert: es gibt keinen verbrauchten Token
  }
}

/**
 * `fetch` mit Frist. Ohne Frist drehte sich „Wird gesendet…“ bei hängender Verbindung ohne
 * Ende, ohne Meldung und ohne Ausweg. 30 s liegen über dem Zeitbudget des Servers (15 s).
 * @param {string} url
 * @param {RequestInit} init
 * @param {number} [ms]
 * @returns {Promise<{ status: number, json: any }>} gelesen, die Frist gilt also auch für den Inhalt
 */
export async function sendenMitFrist(url, init, ms = 30_000) {
  const abbruch = new AbortController();
  const uhr = setTimeout(() => abbruch.abort(), ms);
  try {
    const r = await fetch(url, { ...init, signal: abbruch.signal });
    return { status: r.status, json: await r.json() };
  } finally {
    clearTimeout(uhr);
  }
}

/**
 * Holt eine Meldung ins Bild, wenn sie nicht vollständig zu sehen ist.
 * @param {Element} el
 * @param {number} bildhoehe  `window.innerHeight`
 * @returns {boolean} ob gescrollt wurde
 */
export function insBildHolen(el, bildhoehe) {
  const { top, bottom } = el.getBoundingClientRect();
  if (top >= 0 && bottom <= bildhoehe) return false;
  el.scrollIntoView({ block: 'center' });
  return true;
}
