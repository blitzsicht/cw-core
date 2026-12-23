// @ts-check
/**
 * Abschnittsüberschrift mit betontem Wort (cw-core#178): `heading="Der Weg <b>zu uns</b>"`.
 *
 * Erlaubt sind nur geschlossene Paare <b>…</b> und <strong>…</strong> ohne Attribute. Alles andere bleibt Text, genau wie bei
 * `{heading}`. Nur Paare, weil ein offenes <b> den Rest der Seite fett setzen würde: Der Browser trägt es über das
 * Ende der Überschrift hinaus weiter.
 * Stärke: --section-heading-weight und --section-heading-em-weight (tokens-base.css).
 *
 * @param {unknown} text
 * @returns {string} HTML für `set:html`
 */
export function ueberschrift(text) {
  if (text === null || text === undefined || text === false) return '';
  return String(text)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
    .replace(/&lt;(b|strong)&gt;(.*?)&lt;\/\1&gt;/gs, '<$1>$2</$1>');
}

/**
 * Dieselbe Überschrift ohne Betonung, für JSON-LD und Attribute: Suchmaschinen läsen sonst „<b>“ mit.
 * @param {string} text
 */
export const ohneBetonung = (text) => text.replace(/<(b|strong)>(.*?)<\/\1>/gs, '$2');
