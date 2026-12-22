// @ts-check
/**
 * Unentscheidbare Kontraste — die Zähllogik zum Abschnitt „Unentscheidbare Kontraste“ in a11y-audit.spec.ts.
 *
 * ANLASS (blitzsicht-ops#1475, Befund 21.12.2026). Das Gate wertete nur `results.violations` aus. Kann axe den
 * Kontrast eines Textknotens nicht entscheiden, landet der Knoten in `results.incomplete` und das Gate blieb grün.
 * Laborprobe: fünf absichtlich zu blasse Absätze unter einem Vorfahren mit `::before`-Hintergrund ergaben
 * 0 Verstöße, alle unentscheidbar; dieselben Absätze auf einem echten Element ergaben 5 Verstöße. Gerade bewegte
 * Hintergründe und Linien entstehen oft aus Pseudo-Elementen. Auf 17 von 19 Live-Startseiten gab es solche Knoten,
 * meist wegen Farbverläufen (`bgGradient`) und Emojis (`nonBmp`).
 *
 * ENTSCHEIDUNG (Operator, 22.12.2026): je Seite zählen, nach Grund gruppieren, als Warnung ausgeben, nie rot.
 * Rot würde die Flotte sofort sperren, und ein Teil der Gründe (Emojis) bleibt für axe immer unentscheidbar.
 * Deshalb gibt es bewusst keinen Schalter „streng“.
 *
 * Der Grund steht in `node.any[].data.messageKey` (axe 4.x). In der Flotte gemessen: bgGradient, nonBmp,
 * pseudoContent, bgOverlap, bgImage, imgNode, complexTextShadows, elmPartiallyObscuring, shortTextContent,
 * emptyValue (customer-websites `docs/bewegung/2027/messwerte/axe-flotte.txt`).
 */

import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * @typedef {{ grund: string, anzahl: number, beispiele: string[] }} GrundZahl
 * @typedef {{ anzahl: number, jeGrund: GrundZahl[] }} UnentscheidbarBefund
 */

/** Grund, wenn axe keinen `messageKey` mitliefert. */
export const GRUND_UNBEKANNT = 'unbekannt';

/** Höchstens so viele Selektoren je Grund im Log. */
export const BEISPIELE_JE_GRUND = 2;

/**
 * Grund eines unentscheidbaren Knotens aus dem ersten Check mit `messageKey`.
 * @param {any} knoten
 * @returns {string}
 */
export function grundVon(knoten) {
  for (const pruefung of knoten?.any ?? []) {
    const schluessel = pruefung?.data?.messageKey;
    if (typeof schluessel === 'string' && schluessel !== '') return schluessel;
  }
  return GRUND_UNBEKANNT;
}

/**
 * Selektor eines Knotens als Text. In `target` steht je Frame-Stufe ein Eintrag (`['iframe.karte', 'p']`: Absatz
 * im iframe), ein verschachteltes Array ist ein Pfad durch Shadow-DOM. Frame-Stufen trennt `→`, Shadow-Grenzen `>>>`.
 * Ein Leerzeichen zwischen Frame-Stufen sähe aus wie ein Nachfahren-Selektor, der nichts trifft (Review #327).
 * @param {any} knoten
 */
export function selektor(knoten) {
  return (knoten?.target ?? []).map((t) => (Array.isArray(t) ? t.join(' >>> ') : String(t))).join(' → ');
}

/**
 * Zählt die unentscheidbaren Knoten der Regel `color-contrast`, gruppiert nach Grund, absteigend nach Anzahl
 * (bei Gleichstand alphabetisch). Verstöße und andere Regeln zählen nicht mit: die einen wertet das Gate
 * schon aus, die anderen sind kein Kontrast.
 * @param {{ incomplete?: Array<{ id: string, nodes?: any[] }> } | null | undefined} ergebnis axe-Ergebnis
 * @returns {UnentscheidbarBefund}
 */
export function unentscheidbareKontraste(ergebnis) {
  /** @type {Map<string, GrundZahl>} */
  const jeGrund = new Map();
  for (const regel of ergebnis?.incomplete ?? []) {
    if (regel?.id !== 'color-contrast') continue;
    for (const knoten of regel.nodes ?? []) {
      const grund = grundVon(knoten);
      const eintrag = jeGrund.get(grund) ?? { grund, anzahl: 0, beispiele: [] };
      eintrag.anzahl += 1;
      if (eintrag.beispiele.length < BEISPIELE_JE_GRUND) eintrag.beispiele.push(selektor(knoten));
      jeGrund.set(grund, eintrag);
    }
  }
  const liste = [...jeGrund.values()].sort((a, b) => b.anzahl - a.anzahl || a.grund.localeCompare(b.grund));
  return { anzahl: liste.reduce((summe, e) => summe + e.anzahl, 0), jeGrund: liste };
}

/**
 * Kurzfassung für Annotation und Log: `16 (nonBmp 10, bgGradient 4, bgOverlap 2)`, ohne Befund `0`.
 * @param {UnentscheidbarBefund} befund
 */
export function kurzfassung(befund) {
  if (befund.anzahl === 0) return '0';
  return `${befund.anzahl} (${befund.jeGrund.map((e) => `${e.grund} ${e.anzahl}`).join(', ')})`;
}

/**
 * Gründe, die für axe immer unentscheidbar bleiben: Emojis (`nonBmp`). Sie stehen in Annotation und Log, aber nicht
 * in der Laufzusammenfassung. Sonst trüge eine Seite mit Emoji-Aufzählung auf jeder Seite und in jedem Projekt eine
 * Zeile, die nie verschwindet, und eine neue echte Lücke (`pseudoContent`, `bgGradient`) ginge darin unter
 * (Review 2 von #327, Befund 4).
 */
export const IMMER_UNENTSCHEIDBAR = new Set(['nonBmp']);

/**
 * Eine Zeile für die Zusammenfassung des CI-Schritts (`GITHUB_STEP_SUMMARY`). Der Reporter `github` zeigt
 * Annotationen nicht an, und der a11y-Schritt ist in den meisten Kundenrepos `continue-on-error`: ohne diese Zeile
 * stünde die Warnung nur im Roh-Log (Review #327). Je Zeile vollständig, weil mehrere Worker parallel anhängen.
 * Leer, wenn die Seite nur Gründe aus `IMMER_UNENTSCHEIDBAR` hat; sonst stehen diese am Ende als Zusatz.
 * @param {string} projekt Playwright-Projekt (mobile, tablet)
 * @param {string} route
 * @param {UnentscheidbarBefund} befund
 */
export function zusammenfassungsZeile(projekt, route, befund) {
  const echt = befund.jeGrund.filter((e) => !IMMER_UNENTSCHEIDBAR.has(e.grund));
  if (echt.length === 0) return '';
  const zahlEcht = echt.reduce((summe, e) => summe + e.anzahl, 0);
  const rest = befund.anzahl - zahlEcht;
  const zusatz = rest > 0 ? ` · dazu ${rest} Emoji (nonBmp)` : '';
  return `- ⚠️ Kontrast für axe unentscheidbar · ${projekt} · \`${route}\`: ${kurzfassung({ anzahl: zahlEcht, jeGrund: echt })}${zusatz}\n`;
}

/**
 * Wahr nur beim ersten Aufruf je Schlüssel und Ordner, auch über Wiederholungen und parallele Worker hinweg: legt
 * eine Markerdatei mit `wx` an, das scheitert, wenn es sie schon gibt. Für die Laufzusammenfassung je Projekt und
 * Seite. `retry === 0` allein ließ eine Seite ganz weg, deren erster Versuch vorher scheiterte, etwa am
 * goto-Timeout (Review 2 von #327, Befund 1). Der Ordner liegt im Ausgabeordner von Playwright, der zu Beginn
 * jedes Laufs geleert wird.
 * @param {string} ordner
 * @param {string} schluessel
 */
export function zumErstenMal(ordner, schluessel) {
  mkdirSync(ordner, { recursive: true });
  const datei = join(ordner, createHash('sha256').update(schluessel).digest('hex').slice(0, 32));
  try {
    writeFileSync(datei, schluessel, { flag: 'wx' });
    return true;
  } catch (fehler) {
    if (/** @type {NodeJS.ErrnoException} */ (fehler).code === 'EEXIST') return false;
    throw fehler;
  }
}

// Gegenprobe im selben Lauf (a11y-audit.spec.ts): derselbe blasse Text (#3a3b55 auf #1d1e3b, rund 1,5:1),
// einmal auf einem Hintergrund aus `::before`, einmal auf dem Element selbst. axe muss den ersten Fall als
// unentscheidbar (pseudoContent) melden und den zweiten als Verstoß. Kippt das, hat sich axe geändert, und
// das Gate muss neu kalibriert werden.
const ABSAETZE = Array.from({ length: 5 }, (_, i) => `<p>Absatz ${i + 1}: zu blasser Text auf dunklem Grund.</p>`).join('');
/** @param {string} stil */
const KOPF = (stil) => `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Kontrastprobe</title><style>
body { margin: 0; background: #fff; font: 16px/1.5 system-ui, sans-serif; }
.buehne { position: relative; z-index: 0; padding: 24px; }
.buehne p { color: #3a3b55; margin: 0 0 8px; }
${stil}
</style></head>`;

/** Fünf blasse Absätze, Hintergrund aus `::before` → für axe unentscheidbar. */
export const PSEUDO_BLASS = `${KOPF(`.buehne::before { content: ''; position: absolute; inset: 0; z-index: -1; background: #1d1e3b; }`)}
<body><main><div class="buehne">${ABSAETZE}</div></main></body></html>`;

/** Dieselben Absätze, Hintergrund auf dem Element → fünf Verstöße. */
export const ECHT_BLASS = `${KOPF(`.buehne { background: #1d1e3b; }`)}
<body><main><div class="buehne">${ABSAETZE}</div></main></body></html>`;
