// @ts-check
/**
 * @cw/core/integrations/ai-discovery/bewegung-pause-check
 *
 * Build-time-Guard (Soft-Warn): Bewegung, die länger als 5 s von selbst läuft, braucht eine Pause-Steuerung
 * (WCAG 2.2.2 „Pausieren, Stoppen, Ausblenden“). Reine Logik je Seite; das Einsammeln von HTML und CSS
 * passiert im Aufrufer (index.ts). Daneben `videosAusHtml` für den Hero-Video-Guard in perf-check.js
 * (blitzsicht-ops#1472), weil beide denselben Baum lesen.
 *
 * ## Auslöser (blitzsicht-ops#1473, Live-HTML 21.12.2026)
 *
 * - `<video autoplay loop>` ohne `controls` und ohne Pause-Knopf: soleno 5 Seiten, donau-profi 1.
 * - Endlos-Laufbänder (CSS `infinite`, 26–50 s) ohne Pause: blitzsicht 16, digital-direkt 2 und weitere.
 *
 * ## Was als Bewegung zählt
 *
 * - `<video>` mit `autoplay`, ohne `controls`. Ohne `loop` steht „Dauer unbekannt“ im Befund: Ob der Clip unter 5 s
 *   bleibt, verrät das Markup nicht (Review 2 cw-core#329; vorher nur mit `loop`).
 * - `<video>` im cw-core-Baustein HeroVideo (`[data-hero-video]`): Er hat seit cw-core#320 kein `autoplay`
 *   im Markup, das Skript startet ihn. Ein Guard, der nur `autoplay` sucht, sähe ihn nie.
 * - Eine CSS-Animation mit `infinite` und einer Dauer über 5 s, deren Zielelement auf der Seite steht.
 *   Benutzerdefinierte Eigenschaften (`var(--x)`) werden aus den CSS-Texten der Seite aufgelöst.
 *   Nicht gezählt: Regeln unter `prefers-reduced-motion: reduce`, Regeln mit `:hover`, `:focus…` oder
 *   `:active` (vom Besucher ausgelöst) und Animationen mit endlicher Wiederholung. Variablen, die erst unter
 *   `reduce` gesetzt werden, gelten nur dort; sie lösen keine normale Regel auf (Review cw-core#329).
 *   Verneint (`@media not (prefers-reduced-motion: reduce)`) ist das Gegenteil und zählt; `:not(:hover)` läuft
 *   gerade ohne Hover und zählt ebenfalls (Review 2 cw-core#329).
 * - Eine Dauer, die sich zur Build-Zeit nicht lesen lässt (`calc()`, `min()`, `max()`, `clamp()`, unbekannte
 *   Variable), zählt als „Dauer unlesbar“ und warnt, statt still als 0 s zu gelten. Ebenso eine Endlos-Animation
 *   ohne Dauer im Block: Die Dauer kann aus einem `style`-Attribut oder einer anderen Regel kommen, die der Guard
 *   nicht liest. Besteht die Kurzschreibweise nur aus einer unaufgelösten Variable, ist auch die Wiederholung
 *   unbekannt: Befund „Wiederholung unlesbar“ statt still verworfen (Review 2 cw-core#329).
 * - Tailwind-Varianten mit maskiertem Doppelpunkt (`.motion-safe\:animate-marquee`) sind eine Klasse.
 *
 * ## Grenzen (bekannt, bewusst so)
 *
 * - `animation-play-state: paused` wird nicht ausgewertet. Startet ein Skript die Animation erst nach einem
 *   Klick, warnt der Guard trotzdem; das ist die Logzeile zu viel, die der Abschnitt unten in Kauf nimmt.
 * - Kaskade und Vererbung bildet die Variablenauflösung nicht ab (letzte Definition gewinnt).
 *
 * ## Was als Pause zählt (Entscheidung 22.12.2026: Vertrag statt Raten)
 *
 * Nur ein Element mit `data-bewegung-pause` oder `data-hero-video-pause` (cw-core#320), und nur im selben
 * `<section>` wie die Bewegung. Steht die Bewegung in keinem `<section>`, zählt jede Pause der Seite
 * außerhalb eines `<section>`. Bei einem weichen Guard kostet eine Warnung zu viel eine Logzeile, ein
 * falsches Schweigen dagegen einen unsichtbaren Verstoß; deshalb wird nicht nach Knopftexten geraten.
 * Pausieren bei Fokus oder Hover (`animation-play-state: paused` unter `:focus-within`) ist kein
 * Mechanismus im Sinn von WCAG 2.2.2 und zählt nicht: Touch-Geräte erreichen beides nicht (#1389).
 *
 * @typedef {{ dauer: number | null, endlos: boolean | null, name: string }} Animation
 * @typedef {{ selektor: string, subjekt: Subjekt, animation: Animation, kontext: string | null }} EndlosRegel
 * @typedef {{ tag: string | null, klassen: string[], id: string | null, attribute: string[] }} Subjekt
 * @typedef {{ art: 'video' | 'animation', was: string, dauer: number | null, anzahl: number }} BewegungFund
 * @typedef {{ src: string | null, quellen: string[], preload: string | null, autoplay: boolean, hero: boolean, controls: boolean, zeile: number }} VideoFund
 */

import { elementeAusHtml } from './html-resources.js';
import { loesePfad } from './motion-js-budget-check.js';

/** Ab dieser Dauer in Sekunden braucht eine Endlos-Bewegung eine Pause (WCAG 2.2.2). */
export const GRENZE_SEKUNDEN = 5;

/** Attribute, die als Pause-Steuerung zählen (Vertrag). */
export const PAUSE_ATTRIBUTE = ['data-bewegung-pause', 'data-hero-video-pause'];

/** Pseudoklassen, die eine Animation an eine Handlung des Besuchers binden. Nur gegen Selektoren testen:
 * `@media (hover:hover)` enthält `:hover`, bindet aber nichts an eine Handlung. */
const VOM_BESUCHER = /:(?:hover|focus|focus-within|focus-visible|active|checked|target)\b/i;

/** Reduced-Motion-Merkmal: `(prefers-reduced-motion: reduce)` oder die boolesche Form `(prefers-reduced-motion)`. */
const REDUZIERT = /prefers-reduced-motion\s*(?::\s*reduce\s*)?\)/i;

/** Zeitwerte, die erst der Browser ausrechnet. */
const ZEIT_FUNKTION = /^(?:calc|min|max|clamp)\(/i;

/**
 * Entfernt Kommentare und ersetzt Zeichenketten durch `""`, damit `{`, `}` oder `;` in `content: "…"` den
 * Block-Parser nicht aus dem Tritt bringen. Ein Durchgang von links nach rechts: Was zuerst beginnt, gewinnt.
 * Getrennte Durchgänge brechen in einer der beiden Reihenfolgen: erst Kommentare, dann frisst `content:"/*"` alles
 * bis zum nächsten `*\/` (Review 2 cw-core#329, R11); erst Zeichenketten, dann öffnet `/* don't *\/` eine.
 * (Gleiche Aufgabe wie `bereinige` in transition-stern-check.js aus cw-core#322; nach beiden Merges zusammenlegen.)
 * @param {string} css
 */
export function bereinige(css) {
  return String(css ?? '').replace(
    /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\/\*[\s\S]*?\*\//g,
    (_treffer, zeichenkette) => (zeichenkette ? '""' : ''),
  );
}

/**
 * Teilt an einem Trennzeichen auf oberster Ebene (nicht in Klammern).
 * @param {string} text
 * @param {string} trenner
 */
function teileOben(text, trenner) {
  /** @type {string[]} */
  const teile = [];
  let tiefe = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const z = text[i];
    if (z === '(' || z === '[') tiefe++;
    else if (z === ')' || z === ']') tiefe = Math.max(0, tiefe - 1);
    else if (tiefe === 0 && (trenner === ' ' ? /\s/.test(z) : z === trenner)) {
      teile.push(text.slice(start, i));
      start = i + 1;
    }
  }
  teile.push(text.slice(start));
  return teile.map((t) => t.trim()).filter(Boolean);
}

/**
 * Gilt eine Regel unter diesem Kontext nur bei Reduced Motion? Nur `@media`, und nur wenn JEDE Abfrage der Liste
 * das Merkmal verlangt und es nicht verneint. `@media not (prefers-reduced-motion: reduce)` ist das Gegenteil
 * (Review 2 cw-core#329). Fehlerrichtung: ein `not` irgendwo vor dem Merkmal gilt als Verneinung, im Zweifel wird
 * also geprüft und eher gewarnt.
 * @param {string} kopf
 */
export function nurReduziert(kopf) {
  const m = /^@media\b([\s\S]*)$/i.exec(String(kopf ?? '').trim());
  if (!m) return false;
  const abfragen = teileOben(m[1], ',');
  return abfragen.length > 0 && abfragen.every((q) => {
    const stelle = q.search(REDUZIERT);
    return stelle >= 0 && !/(?:^|[\s(])not\b/i.test(q.slice(0, stelle));
  });
}

/**
 * Bindet ein Selektor die Animation an eine Handlung des Besuchers? Maskierte Zeichen gehören zum Namen
 * (`.lg\:active-slide`), und `:not(:hover)` läuft gerade OHNE Handlung (Review 2 cw-core#329).
 * @param {string} selektor
 */
function vomBesucher(selektor) {
  const ohne = String(selektor)
    .replace(/\\./g, '_')
    .replace(/:not\((?:[^()]|\([^()]*\))*\)/gi, '');
  return VOM_BESUCHER.test(ohne);
}

/**
 * Deklarationen eines Blocks ohne verschachtelte Blöcke, Eigenschaft klein geschrieben.
 * @param {string} rumpf
 * @returns {Array<[string, string]>}
 */
function deklarationen(rumpf) {
  let tiefe = 0;
  let flach = '';
  for (const z of rumpf) {
    if (z === '{') tiefe++;
    else if (z === '}') tiefe = Math.max(0, tiefe - 1);
    else if (tiefe === 0) flach += z;
  }
  /** @type {Array<[string, string]>} */
  const paare = [];
  for (const teil of flach.split(';')) {
    const dp = teil.indexOf(':');
    if (dp < 0) continue;
    const eigenschaft = teil.slice(0, dp).trim();
    const wert = teil.slice(dp + 1).replace(/!\s*important\s*$/i, '').trim();
    if (eigenschaft) paare.push([eigenschaft.startsWith('--') ? eigenschaft : eigenschaft.toLowerCase(), wert]);
  }
  return paare;
}

/**
 * Läuft über alle Stilregeln eines CSS-Texts, auch in `@media`, `@supports`, `@layer` und verschachtelt.
 * `@keyframes`-Blöcke werden übersprungen.
 * @param {string} css
 * @param {(selektoren: string, rumpf: string, kontext: string[]) => void} besuche
 */
function jedeRegel(css, besuche) {
  const text = bereinige(css);
  /** @param {string} stueck @param {string[]} kontext */
  const lauf = (stueck, kontext) => {
    let kopfStart = 0;
    for (let i = 0; i < stueck.length; i++) {
      const z = stueck[i];
      if (z === ';') {
        kopfStart = i + 1;
      } else if (z === '{') {
        let tiefe = 1;
        let j = i + 1;
        for (; j < stueck.length && tiefe > 0; j++) {
          if (stueck[j] === '{') tiefe++;
          else if (stueck[j] === '}') tiefe--;
        }
        const kopf = stueck.slice(kopfStart, i).trim().replace(/\s+/g, ' ');
        const rumpf = stueck.slice(i + 1, j - 1);
        if (kopf.startsWith('@')) {
          if (!/^@(?:-webkit-)?keyframes\b/i.test(kopf)) lauf(rumpf, [...kontext, kopf]);
        } else if (kopf) {
          besuche(kopf, rumpf, kontext);
          // CSS Nesting: innere Regeln mit dem äußeren Selektor als Kontext.
          if (rumpf.includes('{')) lauf(rumpf, [...kontext, kopf]);
        }
        i = j - 1;
        kopfStart = j;
      } else if (z === '}') {
        kopfStart = i + 1;
      }
    }
  };
  lauf(text, []);
}

/**
 * Benutzerdefinierte Eigenschaften aller CSS-Texte einer Seite (letzte gewinnt). Reicht für Tailwind v4
 * (`--animate-…` in `@theme`/`:root`) und eigene Dauer-Variablen; Kaskade und Vererbung bildet es nicht ab.
 * @param {string[]} cssTexte
 * @returns {Map<string, string>}
 */
export function eigeneEigenschaften(cssTexte) {
  /** @type {Map<string, string>} */
  const werte = new Map();
  for (const css of cssTexte ?? []) {
    jedeRegel(css, (_s, rumpf, kontext) => {
      // Unter `reduce` gesetzte Werte gelten nur dort; sie dürfen die normale Regel nicht entschärfen.
      if (kontext.some(nurReduziert)) return;
      for (const [e, w] of deklarationen(rumpf)) if (e.startsWith('--')) werte.set(e, w);
    });
  }
  return werte;
}

/**
 * Setzt `var(--x)` und `var(--x, rückfall)` ein, bis zu fünf Ebenen tief. Unbekannt ohne Rückfall bleibt stehen.
 * @param {string} wert
 * @param {Map<string, string>} werte
 */
export function loeseVariablen(wert, werte) {
  let text = wert;
  for (let runde = 0; runde < 5 && text.includes('var('); runde++) {
    text = text.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\)[^()]*)*))?\)/g, (ganz, name, rueckfall) => {
      if (werte.has(name)) return /** @type {string} */ (werte.get(name));
      return rueckfall !== undefined ? rueckfall.trim() : ganz;
    });
  }
  return text;
}

/**
 * Dauer in Sekunden aus `40s`, `.5s`, `2600ms`; sonst `null`.
 * @param {string} token
 */
export function dauerSekunden(token) {
  const m = /^(-?(?:\d+\.?\d*|\.\d+))(ms|s)$/i.exec(String(token ?? '').trim());
  if (!m) return null;
  const zahl = Number(m[1]);
  return m[2].toLowerCase() === 'ms' ? zahl / 1000 : zahl;
}

const SCHLUESSELWOERTER = new Set([
  'linear', 'ease', 'ease-in', 'ease-out', 'ease-in-out', 'step-start', 'step-end', 'normal', 'reverse', 'alternate',
  'alternate-reverse', 'none', 'forwards', 'backwards', 'both', 'running', 'paused', 'infinite', 'initial', 'inherit',
  'unset', 'revert',
]);

/**
 * Animationen eines Blocks aus `animation` und den Langformen (Index für Index überschrieben).
 * @param {Array<[string, string]>} paare  Deklarationen, Variablen schon aufgelöst
 * @returns {Animation[]}
 */
export function animationenAusBlock(paare) {
  /** @type {Animation[]} */
  let liste = [];
  for (const [e, w] of paare) {
    if (e === 'animation') {
      liste = teileOben(w, ',').map((einzeln) => {
        const tokens = teileOben(einzeln, ' ');
        // Der erste Zeitwert ist die Dauer, der zweite die Verzögerung; auch `calc()` zählt als Zeitwert.
        const zeit = tokens.find((t) => dauerSekunden(t) !== null || ZEIT_FUNKTION.test(t));
        const name = tokens.find((t) => dauerSekunden(t) === null && !SCHLUESSELWOERTER.has(t.toLowerCase())
          && !/^\d/.test(t) && !/^(?:cubic-bezier|steps|var|calc|min|max|clamp)\(/i.test(t)) ?? '';
        const ohneName = tokens.some((t) => t.toLowerCase() === 'none') && !name;
        // Nur unaufgelöste Variablen: Die Variable kann die ganze Animation tragen, auch `infinite`.
        const nurVariable = tokens.length > 0 && tokens.every((t) => /^var\(/i.test(t));
        return {
          // Ohne Zeitwert im Block: unlesbar, nicht 0 s (Dauer aus `style` oder anderer Regel, Review 2).
          dauer: ohneName ? 0 : (zeit !== undefined ? dauerSekunden(zeit) : null),
          endlos: tokens.some((t) => t.toLowerCase() === 'infinite') ? true : (nurVariable ? null : false),
          name,
        };
      });
    }
  }
  const lang = (/** @type {string} */ name) => {
    const treffer = paare.filter(([e]) => e === name).pop();
    return treffer ? teileOben(treffer[1], ',') : null;
  };
  const namen = lang('animation-name');
  const dauern = lang('animation-duration');
  const wiederholungen = lang('animation-iteration-count');
  const anzahl = Math.max(liste.length, namen?.length ?? 0, dauern?.length ?? 0, wiederholungen?.length ?? 0);
  for (let i = 0; i < anzahl; i++) {
    /** @type {Animation} */
    const a = liste[i] ?? { dauer: null, endlos: false, name: '' };
    if (namen) a.name = namen[i % namen.length];
    if (dauern) {
      const d = dauerSekunden(dauern[i % dauern.length]);
      a.dauer = d ?? (/(?:var|calc|min|max|clamp)\(/i.test(dauern[i % dauern.length]) ? null : a.dauer);
    }
    if (wiederholungen) {
      const w = wiederholungen[i % wiederholungen.length];
      a.endlos = w.toLowerCase() === 'infinite' ? true : (/var\(/i.test(w) ? null : false);
    }
    liste[i] = a;
  }
  return liste.filter((a) => a.name.toLowerCase() !== 'none');
}

/**
 * Das Subjekt eines Selektors: der letzte Verbund nach dem letzten Kombinator, ohne Pseudoklassen.
 * @param {string} selektor
 * @returns {Subjekt | null}
 */
export function subjektVon(selektor) {
  const teile = teileOben(selektor.replace(/\s*([>+~])\s*/g, ' '), ' ');
  // `(?<!\\)`: ein maskierter Doppelpunkt gehört zum Klassennamen (Tailwind `.md\:animate-x`).
  const letzter = (teile.pop() ?? '').replace(/(?<!\\)::?[\w-]+(?:\([^)]*\))?/g, '');
  if (!letzter || letzter === '*') return null;
  const tag = /^[a-z][\w-]*/i.exec(letzter)?.[0]?.toLowerCase() ?? null;
  const klassen = [...letzter.matchAll(/\.((?:\\.|[\w-])+)/g)].map((m) => m[1].replace(/\\(.)/g, '$1'));
  const id = /#((?:\\.|[\w-])+)/.exec(letzter)?.[1] ?? null;
  const attribute = [...letzter.matchAll(/\[\s*([\w-]+)/g)].map((m) => m[1].toLowerCase());
  if (!tag && klassen.length === 0 && !id && attribute.length === 0) return null;
  return { tag, klassen, id, attribute };
}

/**
 * Regeln mit Endlos-Animation über der Grenze (oder mit unlesbarer Dauer) aus den CSS-Texten einer Seite.
 * @param {string[]} cssTexte
 * @param {number} [grenze=GRENZE_SEKUNDEN]
 * @returns {EndlosRegel[]}
 */
export function endlosRegeln(cssTexte, grenze = GRENZE_SEKUNDEN) {
  const werte = eigeneEigenschaften(cssTexte);
  /** @type {EndlosRegel[]} */
  const regeln = [];
  for (const css of cssTexte ?? []) {
    jedeRegel(css, (selektoren, rumpf, kontext) => {
      if (kontext.some(nurReduziert)) return;
      const paare = deklarationen(rumpf)
        .filter(([e]) => e === 'animation' || e.startsWith('animation-'))
        .map(([e, w]) => /** @type {[string, string]} */ ([e, loeseVariablen(w, werte)]));
      if (paare.length === 0) return;
      for (const animation of animationenAusBlock(paare)) {
        // `endlos === null`: Wiederholung unlesbar, zählt wie endlos (Fehlerrichtung „warnen“).
        if (animation.endlos === false || (animation.dauer !== null && animation.dauer <= grenze)) continue;
        for (const selektor of teileOben(selektoren, ',')) {
          if (vomBesucher(selektor) || kontext.some((k) => !k.startsWith('@') && vomBesucher(k))) continue;
          const subjekt = subjektVon(selektor);
          if (subjekt) regeln.push({ selektor, subjekt, animation, kontext: kontext.length ? kontext.join(' › ') : null });
        }
      }
    });
  }
  return regeln;
}

/**
 * @param {Subjekt} s
 * @param {{ tag: string, attrs: Record<string, string> }} el
 */
function passt(s, el) {
  if (s.tag && s.tag !== el.tag) return false;
  if (s.id && el.attrs.id !== s.id) return false;
  const klassen = new Set(String(el.attrs.class ?? '').split(/\s+/).filter(Boolean));
  if (!s.klassen.every((k) => klassen.has(k))) return false;
  return s.attribute.every((a) => a in el.attrs);
}

/**
 * Nächster `<section>`-Vorfahr eines parse5-Knotens, sonst `null`.
 * @param {any} knoten
 */
function abschnittVon(knoten) {
  for (let k = knoten?.parentNode; k; k = k.parentNode) {
    if (String(k.tagName ?? '').toLowerCase() === 'section') return k;
  }
  return null;
}

/**
 * Quellen eines `<video>`: `src`/`data-src` am Video (dann ignoriert der Browser die `<source>`-Kinder), sonst
 * jede `<source src|data-src>` in Reihenfolge. Alle, nicht nur die erste: HeroVideo (cw-core#320) nennt die WebM
 * zuerst, Safari und iOS laden die MP4 (Review 2 cw-core#329).
 * @param {{ attrs: Record<string, string>, el: any }} e
 * @returns {string[]}
 */
function quellenVon(e) {
  const direkt = e.attrs.src ?? e.attrs['data-src'];
  if (direkt) return [direkt];
  /** @type {string[]} */
  const quellen = [];
  for (const k of e.el.childNodes ?? []) {
    if (String(k.tagName ?? '').toLowerCase() !== 'source') continue;
    const a = Object.fromEntries((k.attrs ?? []).map((/** @type {any} */ x) => [String(x.name).toLowerCase(), x.value]));
    const q = a.src ?? a['data-src'];
    if (q) quellen.push(q);
  }
  return quellen;
}

/**
 * Bewegungen über 5 s ohne Pause-Steuerung im selben Abschnitt.
 * @param {string} html
 * @param {string[]} cssTexte  Inline-`<style>` und verlinkte Stylesheets der Seite
 * @returns {BewegungFund[]}
 */
export function bewegungOhnePause(html, cssTexte) {
  const elemente = [...elementeAusHtml(html)].filter((e) => !e.ohneJs);
  /** @type {Set<any>} Abschnitte mit Pause; `null` steht für „außerhalb jedes Abschnitts“ */
  const mitPause = new Set();
  for (const e of elemente) {
    if (PAUSE_ATTRIBUTE.some((a) => a in e.attrs)) mitPause.add(abschnittVon(e.el));
  }
  const ohnePause = (/** @type {any} */ el) => !mitPause.has(abschnittVon(el));

  /** @type {BewegungFund[]} */
  const funde = [];
  for (const e of elemente) {
    if (e.tag !== 'video' || 'controls' in e.attrs) continue;
    const imHero = (() => {
      for (let k = e.el.parentNode; k; k = k.parentNode) {
        if ((k.attrs ?? []).some((/** @type {any} */ a) => a.name === 'data-hero-video')) return true;
      }
      return false;
    })();
    if (!('autoplay' in e.attrs || imHero)) continue;
    if (ohnePause(e.el)) {
      const src = quellenVon(e)[0];
      const schleife = 'loop' in e.attrs;
      const art = imHero ? ' (HeroVideo)' : (schleife ? ' autoplay loop' : ' autoplay');
      const wo = imHero || schleife ? `Zeile ${e.zeile}` : `Dauer unbekannt, Zeile ${e.zeile}`;
      funde.push({ art: 'video', was: `<video${art}>${src ? ` ${src}` : ''} (${wo})`, dauer: null, anzahl: 1 });
    }
  }
  for (const regel of endlosRegeln(cssTexte)) {
    const treffer = elemente.filter((e) => passt(regel.subjekt, e));
    const offen = treffer.filter((e) => ohnePause(e.el)).length;
    if (offen > 0) {
      const d = regel.animation.dauer === null ? 'Dauer unlesbar' : `${regel.animation.dauer} s`;
      const w = regel.animation.endlos === null ? 'Wiederholung unlesbar' : 'infinite';
      funde.push({
        art: 'animation',
        was: `${regel.selektor} (${regel.animation.name || 'Animation'}, ${d}, ${w})`,
        dauer: regel.animation.dauer,
        anzahl: offen,
      });
    }
  }
  // Dieselbe Regel kann über mehrere Stylesheets doppelt kommen; je Beschreibung einmal.
  return [...new Map(funde.map((f) => [f.was, f])).values()];
}

/**
 * Alle `<video>` einer Seite mit den Angaben für den Hero-Video-Guard (blitzsicht-ops#1472).
 * `quellen`: alle Dateien, die der Browser wählen kann (`quellenVon`); `src` ist die erste davon, für die Meldung.
 * @param {string} html
 * @returns {VideoFund[]}
 */
export function videosAusHtml(html) {
  /** @type {VideoFund[]} */
  const videos = [];
  for (const e of elementeAusHtml(html)) {
    if (e.tag !== 'video' || e.ohneJs) continue;
    const quellen = quellenVon(e);
    let hero = false;
    for (let k = e.el.parentNode; k && !hero; k = k.parentNode) {
      hero = (k.attrs ?? []).some((/** @type {any} */ a) => a.name === 'data-hero-video');
    }
    videos.push({
      src: quellen[0] ?? null,
      quellen,
      preload: 'preload' in e.attrs ? String(e.attrs.preload).toLowerCase() : null,
      autoplay: 'autoplay' in e.attrs,
      hero,
      controls: 'controls' in e.attrs,
      zeile: e.zeile,
    });
  }
  return videos;
}

/**
 * Pfade (ab Web-Root) der lokal verlinkten Stylesheets einer Seite. Relative `href` löst der Browser gegen die
 * Seite auf, hier ebenso (Review 2 cw-core#329; vorher verworfen). Fremde Hosts bleiben draußen. (Gleiche Aufgabe
 * wie `verlinkteStylesheets` aus cw-core#322; nach beiden Merges zusammenlegen.)
 * @param {string} html
 * @param {string} [seitenPfad='/index.html']  Pfad der Seite ab Web-Root
 * @returns {string[]}
 */
export function lokaleStylesheets(html, seitenPfad = '/index.html') {
  /** @type {string[]} */
  const hrefs = [];
  for (const e of elementeAusHtml(html)) {
    if (e.tag !== 'link' || !/\bstylesheet\b/i.test(e.attrs.rel ?? '')) continue;
    const href = (e.attrs.href ?? '').trim();
    if (!href || /^(?:[a-z][\w+.-]*:|\/\/)/i.test(href)) continue;
    const pfad = loesePfad(href.startsWith('/') ? href : `./${href}`, seitenPfad);
    if (pfad) hrefs.push(pfad);
  }
  return hrefs;
}
