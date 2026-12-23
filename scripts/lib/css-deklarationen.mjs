// @ts-check
/** CSS lesen für die statischen Wächter (textbreite-bausteine, gestaltung-bausteine). */

/** Wert ohne `var(…)` (samt verschachtelter Fallbacks). @param {string} wert */
export function ohneVar(wert) {
  let aus = '';
  for (let i = 0; i < wert.length; i++) {
    if (wert.startsWith('var(', i)) {
      let tiefe = 0;
      for (; i < wert.length; i++) {
        if (wert[i] === '(') tiefe++;
        else if (wert[i] === ')' && --tiefe === 0) break;
      }
    } else aus += wert[i];
  }
  return aus;
}

/**
 * Alle Deklarationen eines CSS-Textes mit Selektor (bei @media und Verschachtelung alle Ebenen vorangestellt).
 * Kein vollständiger Parser: Kommentare raus, Klammern zählen. Reicht für Astro-<style>-Blöcke.
 * `regel` ist derselbe Selektor ohne @-Regeln und mit aufgelöstem `&`: Das Element, das die Deklaration wirklich trifft.
 * @param {string} css
 * @returns {Array<{ selektor: string, regel: string, eigenschaft: string, wert: string }>}
 */
export function deklarationen(css) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  /** @type {string[]} */
  const stapel = [];
  /** @type {Array<{ selektor: string, regel: string, eigenschaft: string, wert: string }>} */
  const aus = [];
  /** @param {string} stueck */
  const dekl = (stueck) => {
    const m = /^\s*(--[\w-]+|[a-z-]+)\s*:\s*([\s\S]+?)\s*$/.exec(stueck);
    if (m && stapel.length) aus.push({ selektor: stapel.join(' '), regel: stapel.filter((s) => !s.startsWith('@')).join(' ').replace(/ &/g, ''), eigenschaft: m[1], wert: m[2].replace(/\s+/g, ' ') });
  };
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '{') stapel.push(text.slice(start, i).trim().replace(/\s+/g, ' '));
    else if (c === '}' || c === ';') dekl(text.slice(start, i));
    else continue;
    if (c === '}') stapel.pop();
    start = i + 1;
  }
  return aus;
}
