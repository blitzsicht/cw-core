// @ts-check
/**
 * @cw/core/integrations/ai-discovery/transition-stern-check
 *
 * Build-time-Guard: warnt, wenn ein Stylesheet `transition-duration` oder
 * `transition` auf den Universalselektor setzt (`*`, `*::before`, `:after` …).
 *
 * Reine String-Logik pro CSS-Text — das Einsammeln der Stylesheets je Seite
 * passiert im Aufrufer (index.ts, dort ist `walkHtml` in Scope). Gleicher
 * Split wie `perf-check.js` und `motion-consent-check.js`.
 *
 * ## Auslöser (blitzsicht-ops#1477, 21.12.2026)
 *
 * Der verbreitete Reduced-Motion-Reset
 * `*, ::before, ::after { transition-duration: .01ms !important }` gibt JEDEM
 * Element eine Transition. Die Eigenschaft bleibt dabei auf ihrem Default
 * `all` — also auch auf `visibility`. Ein `focus()` auf ein Element, das
 * gerade sichtbar wird, fällt dann auf `<body>`: in der Laborseite 6 von 6
 * Läufen mit Reduced Motion fehlerhaft, 0 von 6 ohne. Tastatur- und
 * Screenreader-Nutzer verlieren die Stelle — ausgerechnet die, für die der
 * Reset gedacht war. Live am 21.12.2026: gympanzen auf 16 von 16 Seiten
 * (`*,:before,:after{transition-duration:.001ms!important;…}`).
 *
 * Gemessen 22.12.2026 (Playwright 1.62, Läufe à 6 Versuche, Fokus gelandet;
 * WebKit schwankt von Lauf zu Lauf, deshalb 5 Läufe):
 *
 * | Dauer    | Chromium | WebKit | Firefox |
 * |----------|----------|--------|---------|
 * | 0s       | 12/12    | 30/30  | 12/12   |
 * | 0,001 ms | 12/12    | 17/30  | 0/12    |
 * | 0,01 ms  | 0/12     | 17/30  | 0/12    |
 * | 1 ms     | 0/12     | 16/30  | 0/12    |
 *
 * Live auf gympanzen.com mit Reduced Motion: Chromium 6/6, WebKit 0/6,
 * Firefox 0/6; ohne Reduced Motion überall 6/6. Deshalb warnt der Guard bei
 * jedem Wert — ein kleinerer Wert hilft nur in Chromium.
 *
 * ## Was als Befund zählt
 *
 * - Selektorliste enthält einen reinen Universalselektor: `*`, `*::before`,
 *   `*::after`, `::before`, `::after`, `:before`, `:after` (auch `*:before`).
 * - Im selben Block steht `transition-duration` (jeder Wert) oder
 *   `transition` mit einem Wert außer `none`.
 * - Ausnahme: derselbe Block setzt `transition-property: none` — dann gibt es
 *   keine Transition, die Dauer ist wirkungslos.
 *
 * Bewusst NICHT erfasst: Nachfahren-Selektoren wie `.galerie *`. Sie treffen
 * nur einen Teilbaum; ob dort etwas fokussiert wird, weiß der Guard nicht.
 * `[data-motion-stagger] > * { transition: none }` in tokens-base.css wäre
 * sonst ein Fehlalarm in jedem Build.
 *
 * Der sichere Reset lautet `transition: none` (oder `transition-property:
 * none`) — der bleibt hier ohne Befund.
 *
 * @typedef {{ type: 'transition_stern', selektor: string, eigenschaft: string, wert: string, kontext: string | null }} TransitionSternFund
 */

/** Reiner Universalselektor, optional mit Pseudo-Element vorn oder hinten. */
const UNIVERSAL = /^(?:\*|\*?::?(?:before|after))$/i;

/**
 * Entfernt Kommentare und ersetzt Zeichenketten durch `""`, damit `{` oder `}`
 * in `content: "…"` den Block-Parser nicht aus dem Tritt bringen.
 *
 * @param {string} css
 * @returns {string}
 */
export function bereinige(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '""');
}

/**
 * Teilt eine Selektorliste an Kommas auf oberster Ebene (nicht in `:is(…)`).
 *
 * @param {string} liste
 * @returns {string[]}
 */
export function teileSelektoren(liste) {
  /** @type {string[]} */
  const teile = [];
  let tiefe = 0;
  let start = 0;
  for (let i = 0; i < liste.length; i++) {
    const z = liste[i];
    if (z === '(') tiefe++;
    else if (z === ')') tiefe = Math.max(0, tiefe - 1);
    else if (z === ',' && tiefe === 0) {
      teile.push(liste.slice(start, i));
      start = i + 1;
    }
  }
  teile.push(liste.slice(start));
  return teile.map((t) => t.trim().replace(/\s+/g, ' ')).filter(Boolean);
}

/**
 * @param {string} selektor
 * @returns {boolean}
 */
export function istUniversal(selektor) {
  return UNIVERSAL.test(selektor.trim());
}

/**
 * Zerlegt einen Deklarationsblock in [eigenschaft, wert]-Paare. Verschachtelte
 * Blöcke (CSS Nesting) werden übersprungen; sie prüft der Aufrufer getrennt.
 *
 * @param {string} rumpf
 * @returns {Array<[string, string]>}
 */
function deklarationen(rumpf) {
  /** @type {Array<[string, string]>} */
  const paare = [];
  let tiefe = 0;
  let flach = '';
  for (const z of rumpf) {
    if (z === '{') tiefe++;
    else if (z === '}') tiefe = Math.max(0, tiefe - 1);
    else if (tiefe === 0) flach += z;
  }
  for (const teil of flach.split(';')) {
    const doppelpunkt = teil.indexOf(':');
    if (doppelpunkt < 0) continue;
    const eigenschaft = teil.slice(0, doppelpunkt).trim().toLowerCase();
    const wert = teil.slice(doppelpunkt + 1).trim();
    if (eigenschaft) paare.push([eigenschaft, wert]);
  }
  return paare;
}

/**
 * @param {string} wert
 * @returns {string}
 */
function ohneImportant(wert) {
  return wert.replace(/!\s*important\s*$/i, '').trim();
}

/**
 * Findet Transitionen auf dem Universalselektor in einem CSS-Text.
 *
 * Kleiner Block-Parser statt Regex: Regeln stecken in `@media`, `@supports`
 * und `@layer`, minifiziert ohne jeden Leerraum. Eine Regex über
 * `*{…}` verpasst `*,:before,:after{…}` oder schlägt auf `.x *{…}` an.
 *
 * @param {string} css
 * @returns {TransitionSternFund[]}
 */
export function findeTransitionAufStern(css) {
  const text = bereinige(css);
  /** @type {TransitionSternFund[]} */
  const funde = [];
  /** @type {Array<string | null>} Kontext-Stapel: at-Regel-Kopf oder null für Stilregeln */
  const stapel = [];
  let kopfStart = 0;

  for (let i = 0; i < text.length; i++) {
    const z = text[i];
    if (z === ';' && stapel.every((s) => s !== null)) {
      // Ende einer at-Anweisung ohne Block (@import, @charset) auf Regelebene.
      kopfStart = i + 1;
    } else if (z === '{') {
      const kopf = text.slice(kopfStart, i).trim();
      if (kopf.startsWith('@')) {
        stapel.push(kopf.replace(/\s+/g, ' '));
        kopfStart = i + 1;
        continue;
      }
      // Stilregel: passenden Schluss suchen (Nesting mitzählen).
      let tiefe = 1;
      let j = i + 1;
      for (; j < text.length && tiefe > 0; j++) {
        if (text[j] === '{') tiefe++;
        else if (text[j] === '}') tiefe--;
      }
      const rumpf = text.slice(i + 1, j - 1);
      const selektoren = teileSelektoren(kopf);
      if (selektoren.some(istUniversal)) {
        const paare = deklarationen(rumpf);
        const ohneEigenschaft = paare.some(
          ([e, w]) => e === 'transition-property' && ohneImportant(w).toLowerCase() === 'none',
        );
        if (!ohneEigenschaft) {
          for (const [eigenschaft, wertRoh] of paare) {
            const wert = ohneImportant(wertRoh);
            const treffer =
              eigenschaft === 'transition-duration' ||
              (eigenschaft === 'transition' && wert.toLowerCase() !== 'none');
            if (treffer) {
              const kontext = /** @type {string[]} */ (stapel.filter((s) => s !== null));
              funde.push({
                type: 'transition_stern',
                selektor: selektoren.join(', '),
                eigenschaft,
                wert: wertRoh,
                kontext: kontext.length > 0 ? kontext.join(' › ') : null,
              });
            }
          }
        }
      }
      i = j - 1;
      kopfStart = j;
    } else if (z === '}') {
      stapel.pop();
      kopfStart = i + 1;
    }
  }
  return funde;
}

/**
 * Hrefs der verlinkten Stylesheets einer Seite (für CSS, das nicht inline
 * ausgeliefert wird). Nur lokale Pfade; externe Hosts prüft der Guard nicht.
 *
 * @param {string} html
 * @returns {string[]}
 */
export function verlinkteStylesheets(html) {
  /** @type {string[]} */
  const hrefs = [];
  const linkRe = /<link\b[^>]*>/gi;
  let m;
  while ((m = linkRe.exec(html)) !== null) {
    const tag = m[0];
    if (!/\brel\s*=\s*["']?stylesheet\b/i.test(tag)) continue;
    const href = /\bhref\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1];
    if (href && href.startsWith('/') && !href.startsWith('//')) hrefs.push(href.split(/[?#]/)[0]);
  }
  return hrefs;
}
