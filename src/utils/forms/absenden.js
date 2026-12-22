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
const tokenDa = (form) => {
  const feld = /** @type {HTMLInputElement | null} */ (form.querySelector('[name="cf-turnstile-response"]'));
  return !!feld && feld.value !== '';
};

/**
 * Wartet, bis Turnstile einen Token geliefert hat. Ohne Widget sofort `true`. Nach
 * `maxMs` `false`: Dann wird trotzdem gesendet, und der Server entscheidet.
 * @param {ParentNode} form
 * @param {{ maxMs?: number, schrittMs?: number }} [optionen]
 * @returns {Promise<boolean>}
 */
export async function aufTokenWarten(form, { maxMs = 8000, schrittMs = 100 } = {}) {
  if (!form.querySelector('.cf-turnstile')) return true;
  for (let gewartet = 0; !tokenDa(form); gewartet += schrittMs) {
    if (gewartet >= maxMs) return false;
    await new Promise((fertig) => setTimeout(fertig, schrittMs));
  }
  return true;
}

/**
 * Fordert nach einem Fehlversuch einen frischen Token an.
 * @param {ParentNode} form
 * @param {{ reset(widget: Element): void } | undefined} turnstile  `window.turnstile`
 * @returns {boolean} ob erneuert wurde
 */
export function tokenErneuern(form, turnstile) {
  const widget = form.querySelector('.cf-turnstile');
  if (!widget || !turnstile) return false;
  try {
    turnstile.reset(widget);
    return true;
  } catch {
    return false; // Widget noch nicht gerendert: es gibt keinen verbrauchten Token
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
