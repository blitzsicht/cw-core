// @ts-check
/**
 * Spaltenzahl eines Kartenrasters am Desktop, damit in der letzten Reihe keine einzelne Karte steht.
 * 4 Karten stehen 2 + 2. Sonst gilt der Wunsch; bliebe eine Karte übrig, die nächste passende Zahl.
 *
 * @param {number} anzahl
 * @param {2 | 3 | 4} [wunsch]
 * @returns {2 | 3 | 4}
 */
export function rasterSpalten(anzahl, wunsch = 3) {
  if (anzahl === 4 && wunsch === 3) return 2;
  const reihenfolge = /** @type {Array<2 | 3 | 4>} */ ([wunsch, ...[3, 4, 2].filter((s) => s !== wunsch)]);
  return reihenfolge.find((s) => !(anzahl > s && anzahl % s === 1)) ?? wunsch;
}
