// @ts-check
/**
 * Die eine gewollte Markup-Änderung aus v0.201.0 (Containerbreite, Operator 10.12.2026): DankePage markiert ihre
 * Vollbild-Karte als bewusst schmal, `data-zeilenlaenge="einzelkarte"`. Die Layout-Regel `textbreite` lässt sie
 * dann aus (checks/layout-regeln.mjs, docs/containerbreite.md).
 *
 * Wie `_antwortfrist-v0172.js`: Der alte Schnappschuss bleibt die Gegenprobe. Ersetzt wird genau dieses eine
 * Start-Tag, alles andere muss weiter Zeichen für Zeichen gleich sein. Steht es nicht genau einmal darin, wirft die
 * Funktion.
 */
export const ALT_TAG = '<div class="danke-content">';
export const NEU_TAG = '<div class="danke-content" data-zeilenlaenge="einzelkarte">';

/** @param {string} html */
export function mitZeilenlaengeV0201(html) {
  const n = html.split(ALT_TAG).length - 1;
  if (n !== 1) throw new Error(`${ALT_TAG} ${n}× statt 1× im Schnappschuss`);
  return html.replace(ALT_TAG, NEU_TAG);
}
