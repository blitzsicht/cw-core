/**
 * @cw/core/utils/outbound-url — Herkunftskennung (UTM) für Links auf fremde Websites.
 *
 * Wozu: Verlinkt eine Kundenseite auf eine fremde Firma (Referenzkunde, Marke, Partner), soll das
 * Ziel in seiner Statistik sehen, dass der Besucher von dieser Seite kam. Der Referrer reicht dafür
 * nicht: Bei `strict-origin-when-cross-origin` kommt nur der Host an, bei `rel="noreferrer"` gar
 * nichts, und manche Umleitungen verlieren ihn. UTM-Parameter überstehen das und tragen zusätzlich
 * die Seite (`campaign`) und den Platz (`content`).
 *
 * Konvention (SSOT: docs/utm-event-conventions.md, Teil C):
 *   utm_source   = Hostname der eigenen Seite (z. B. `siluri.de`), wie beim Footer-Backlink
 *   utm_medium   = `referral` (Standard; GA4 ordnet das dem Kanal „Referral“ zu)
 *   utm_campaign = Seitentyp (z. B. `referenzen`, `startseite`)
 *   utm_content  = Platz auf der Seite (z. B. `kachel`, `logo-leiste`), optional
 *
 * Verhalten:
 *   - Nur absolute http(s)-URLs bekommen die Kennung. Relative Pfade, `mailto:`, `tel:`,
 *     protokollrelative (`//host`) und ungültige URLs kommen unverändert zurück.
 *   - Trägt die URL schon einen `utm_*`-Parameter, bleibt sie unverändert (keine Doppelung,
 *     keine überschriebene Fremdkennung).
 *   - Leerraum vorn und hinten fällt weg, bevor die Kennung angehängt wird (sonst stünde ein
 *     Leerzeichen vor `?utm_…`). Was unverändert zurückkommt, bleibt byte-gleich.
 *   - Die Kennung wird **angehängt**, nicht über `URLSearchParams` neu serialisiert: Bestehende
 *     Parameter behalten ihre Schreibweise (`%20` bleibt `%20`), ein `#anker` bleibt hinten.
 *   - Fehlt `source` oder `campaign`, wirft die Funktion. Ein Fehlaufruf soll den Build brechen,
 *     nicht still einen Link ohne Kennung ausliefern.
 *
 * Welche Ziele **keine** Kennung bekommen (eigener Shop, Rechtstexte, Behörden …), entscheidet
 * die Kundenseite. Diese Funktion kennt keine Ausnahmen.
 *
 * Reines `.js` (keine I/O): per node:test testbar und in Kunden-Repos über
 * `@cw/core/utils/outbound-url` importierbar.
 *
 * @example
 *   buildOutboundUrl('https://www.kunde.de/', { source: 'siluri.de', campaign: 'referenzen', content: 'kachel' })
 *   // → 'https://www.kunde.de/?utm_source=siluri.de&utm_medium=referral&utm_campaign=referenzen&utm_content=kachel'
 */

/**
 * @param {string} url  Ziel-URL, wie sie in den Daten steht
 * @param {{ source: string, medium?: string, campaign: string, content?: string }} utm
 * @returns {string}
 */
export function buildOutboundUrl(url, utm) {
  if (typeof url !== 'string') return url;
  // Leerraum aus den Daten (kopierter Wert mit Leerzeichen) nicht mitnehmen: hinten landete er vor
  // `?utm_…` (Pfad `/%20`, 404), vorn schlüge die Schema-Prüfung fehl und die Kennung fehlte still.
  const ziel = url.trim();
  if (!/^https?:\/\//i.test(ziel)) return url;
  const source = utm?.source?.trim();
  const campaign = utm?.campaign?.trim();
  if (!source || !campaign) {
    throw new TypeError(`buildOutboundUrl: source und campaign sind Pflicht (Link ${url})`);
  }

  let geparst;
  try {
    geparst = new URL(ziel);
  } catch {
    return url;
  }
  for (const schluessel of geparst.searchParams.keys()) {
    if (schluessel.toLowerCase().startsWith('utm_')) return url;
  }

  const paare = [
    ['utm_source', source],
    ['utm_medium', utm.medium?.trim() || 'referral'],
    ['utm_campaign', campaign],
  ];
  const content = utm.content?.trim();
  if (content) paare.push(['utm_content', content]);
  const kennung = paare.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');

  const raute = ziel.indexOf('#');
  const vorn = raute >= 0 ? ziel.slice(0, raute) : ziel;
  const anker = raute >= 0 ? ziel.slice(raute) : '';
  const trenner = !vorn.includes('?') ? '?' : vorn.endsWith('?') || vorn.endsWith('&') ? '' : '&';
  return `${vorn}${trenner}${kennung}${anker}`;
}
