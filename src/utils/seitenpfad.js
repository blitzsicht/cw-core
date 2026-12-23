// @ts-check
/**
 * Breadcrumb-Stufen aus einem Seitenbaum ableiten, statt sie in jeder Seite von Hand zu tippen.
 *
 * Ein Breadcrumb zeigt den Platz in der Struktur, nicht den Klickweg. Das Menü taugt nicht als Quelle, es kennt keine
 * Unterpunkte. Deshalb ein eigener kleiner Baum in den Seitendaten:
 *
 *   export const seitenbaum = {
 *     '/ablauf': { titel: 'Ablauf', eigenstaendig: 'Hauptseite im Menü' },
 *     '/muster': { titel: 'Muster', eltern: '/ablauf' },
 *   };
 *   <Breadcrumbs {...pfadFuer('/muster', seitenbaum)} siteUrl={siteData.url} />
 *
 * Fehler brechen den Build: unbekannte Seite, unbekannte Elternseite, Kreis, weder Elternseite noch Grund.
 * Ob es die Elternseite im Build gibt, prüft checks/breadcrumb-regeln.mjs.
 *
 * @typedef {{ titel: string, eltern?: string, eigenstaendig?: string }} Seite
 * @param {string} pfad
 * @param {Record<string, Seite>} seitenbaum
 * @param {{ start?: string }} [optionen]
 */
export function pfadFuer(pfad, seitenbaum, { start = 'Startseite' } = {}) {
  const glatt = (/** @type {string} */ p) => p.replace(/[?#].*$/, '').replace(/\/+$/, '') || '/';
  const baum = new Map(Object.entries(seitenbaum).map(([k, v]) => [glatt(k), v]));
  const ziel = glatt(pfad);
  /** @type {Array<{ label: string, href?: string }>} */
  const stufen = [];
  const gesehen = new Set();
  /** @type {string | undefined} */
  let hier = ziel;
  // Die Startseite steht immer vorn. Als Elternseite genannt, käme sie sonst doppelt in den Pfad.
  while (hier && hier !== '/') {
    if (gesehen.has(hier)) throw new Error(`[seitenpfad] Kreis bei ${hier}`);
    gesehen.add(hier);
    const s = baum.get(hier);
    if (!s) throw new Error(`[seitenpfad] ${hier} fehlt im Seitenbaum${hier === ziel ? '' : ` (Elternseite von ${ziel})`}`);
    if (!s.eltern && !s.eigenstaendig?.trim()) throw new Error(`[seitenpfad] ${hier} braucht „eltern“ oder „eigenstaendig“ mit Grund`);
    stufen.unshift(hier === ziel ? { label: s.titel } : { label: s.titel, href: hier });
    hier = s.eltern && glatt(s.eltern);
  }
  return {
    items: [{ label: start, href: '/' }, ...stufen],
    ausSeitenbaum: true,
    eigenstaendig: baum.get(ziel)?.eigenstaendig,
  };
}
