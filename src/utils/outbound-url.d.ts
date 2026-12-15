/**
 * Typen zu `outbound-url.js` (Implementierung bleibt reines `.js`, damit node:test sie ohne
 * Übersetzung prüft; ohne diese Datei meldet `astro check` im Kundenrepo ts7016).
 */

export interface OutboundUtm {
  /** Hostname der eigenen Seite, z. B. `siluri.de`. Pflicht. */
  source: string;
  /** Standard `referral`. */
  medium?: string;
  /** Seitentyp, z. B. `referenzen`. Pflicht. */
  campaign: string;
  /** Platz auf der Seite, z. B. `kachel`. */
  content?: string;
}

/**
 * Hängt die Herkunftskennung an eine absolute http(s)-URL. Andere Eingaben (relativ, `mailto:`,
 * `tel:`, ungültig) und URLs mit vorhandenem `utm_*` kommen unverändert zurück.
 * Leerraum vorn und hinten fällt vor dem Anhängen weg (sonst stünde ein Leerzeichen vor `?utm_…`).
 */
export function buildOutboundUrl(url: string, utm: OutboundUtm): string;
