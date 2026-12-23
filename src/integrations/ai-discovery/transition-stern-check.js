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
 * - Der Block ergibt eine Transition: Dauer oder Verzögerung über 0 (aus
 *   `transition-duration`, `transition-delay` oder dem Kurzwert `transition`)
 *   und eine Eigenschaft außer `none`. Ausgewertet wird wie im Browser: in
 *   Reihenfolge, `!important` vor normal, der Kurzwert setzt alle drei Teile.
 *   `transition-property: none` vor einem späteren `transition: all …` hebt
 *   also nichts auf.
 * - Dauer 0 (`0s`, `0ms`) bleibt ohne Befund: in der Tabelle oben in allen
 *   drei Engines sicher.
 * - Verschachtelte Blöcke zählen mit: `*{@media (…){transition-duration:…}}`
 *   und `*{&::before{…}}` (CSS Nesting). Nachfahren wie `*{& .x{…}}` nicht.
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
 * Ein Durchgang mit Alternation: Wer zuerst steht, gewinnt. Erst Kommentare,
 * dann Zeichenketten hieß, dass `content:"/*"` einen Kommentar eröffnete, der
 * bis zum nächsten `*∕` alles fraß, auch eine Regel dazwischen (Review 2
 * von #322, Befund 1).
 *
 * @param {string} css
 * @returns {string}
 */
export function bereinige(css) {
  return css.replace(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\/\*[\s\S]*?\*\//g, (_, zeichenkette) =>
    zeichenkette ? '""' : '',
  );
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
 * Zerlegt einen Rumpf in Deklarationen und verschachtelte Blöcke, in der
 * Reihenfolge, in der sie stehen.
 *
 * @param {string} rumpf
 * @returns {Array<{ art: 'dekl', eigenschaft: string, wert: string } | { art: 'block', kopf: string, rumpf: string }>}
 */
function teileRumpf(rumpf) {
  /** @type {Array<{ art: 'dekl', eigenschaft: string, wert: string } | { art: 'block', kopf: string, rumpf: string }>} */
  const teile = [];
  let start = 0;
  /** @param {string} text */
  const dekl = (text) => {
    const doppelpunkt = text.indexOf(':');
    if (doppelpunkt < 0) return;
    const eigenschaft = text.slice(0, doppelpunkt).trim().toLowerCase();
    if (eigenschaft) teile.push({ art: 'dekl', eigenschaft, wert: text.slice(doppelpunkt + 1).trim() });
  };
  for (let i = 0; i < rumpf.length; i++) {
    const z = rumpf[i];
    if (z === ';') {
      dekl(rumpf.slice(start, i));
      start = i + 1;
    } else if (z === '{') {
      let tiefe = 1;
      let j = i + 1;
      for (; j < rumpf.length && tiefe > 0; j++) {
        if (rumpf[j] === '{') tiefe++;
        else if (rumpf[j] === '}') tiefe--;
      }
      teile.push({ art: 'block', kopf: rumpf.slice(start, i).trim().replace(/\s+/g, ' '), rumpf: rumpf.slice(i + 1, j - 1) });
      i = j - 1;
      start = j;
    }
  }
  dekl(rumpf.slice(start));
  return teile;
}

/** Eigenschaften, die über eine Transition entscheiden. */
const TRANSITION_TEILE = new Set(['transition', 'transition-property', 'transition-duration', 'transition-delay']);

/**
 * Zeit in Millisekunden, `null`, wenn nicht lesbar (z. B. `var(--d)`): dann
 * gilt der Wert als „nicht 0“ und der Guard warnt lieber.
 *
 * @param {string} token
 * @returns {number | null}
 */
function zeitMs(token) {
  const m = /^([+-]?(?:\d+\.?\d*|\.\d+))(ms|s)?$/i.exec(token.trim());
  if (!m) return null;
  const zahl = Number(m[1]);
  if (!m[2]) return zahl === 0 ? 0 : null;
  return m[2].toLowerCase() === 's' ? zahl * 1000 : zahl;
}

/** @param {string} liste */
const listenWerte = (liste) => teileSelektoren(liste);

/**
 * @typedef {{ null: boolean, wichtig: boolean, eigenschaft: string, wert: string }} Teil
 * @typedef {{ eigenschaft?: Teil, dauer?: Teil, verzug?: Teil }} Zustand
 */

/**
 * Wendet eine Deklaration auf den Zustand an, wie die Kaskade im selben Block:
 * spätere gewinnt, `!important` schlägt normal.
 *
 * @param {Zustand} zustand
 * @param {string} eigenschaft
 * @param {string} wertRoh
 */
function anwenden(zustand, eigenschaft, wertRoh) {
  const wichtig = /!\s*important\s*$/i.test(wertRoh);
  const wert = wertRoh.replace(/!\s*important\s*$/i, '').trim();
  const klein = wert.toLowerCase();
  /** @param {'eigenschaft' | 'dauer' | 'verzug'} teil @param {boolean} istNull */
  const setze = (teil, istNull) => {
    const alt = zustand[teil];
    if (alt && alt.wichtig && !wichtig) return;
    zustand[teil] = { null: istNull, wichtig, eigenschaft, wert: wertRoh };
  };
  const zeitNull = (/** @type {string} */ z) => klein === 'initial' || klein === 'unset' || zeitMs(z) === 0;
  const verzugNull = (/** @type {string} */ z) => {
    const ms = zeitMs(z);
    return klein === 'initial' || klein === 'unset' || (ms !== null && ms <= 0);
  };
  if (eigenschaft === 'transition-property') {
    setze('eigenschaft', klein === 'none');
  } else if (eigenschaft === 'transition-duration') {
    setze('dauer', listenWerte(wert).every(zeitNull));
  } else if (eigenschaft === 'transition-delay') {
    setze('verzug', listenWerte(wert).every(verzugNull));
  } else if (eigenschaft === 'transition') {
    // Kurzwert: setzt Eigenschaft, Dauer und Verzögerung; was fehlt, ist der
    // Anfangswert (all, 0s, 0s). Erste Zeit = Dauer, zweite = Verzögerung.
    const eintraege = listenWerte(wert).map((e) => {
      const tokens = e.split(/\s+(?![^(]*\))/).filter(Boolean);
      const zeiten = tokens.filter((tk) => /^[+-]?(?:\d+\.?\d*|\.\d+)m?s$/i.test(tk));
      return {
        ohne: tokens.some((tk) => tk.toLowerCase() === 'none'),
        dauerNull: zeiten.length === 0 ? !/var\(/i.test(e) : zeitMs(zeiten[0]) === 0,
        verzugNull: zeiten.length < 2 ? true : (zeitMs(zeiten[1]) ?? 1) <= 0,
      };
    });
    setze('eigenschaft', eintraege.every((e) => e.ohne));
    setze('dauer', eintraege.every((e) => e.dauerNull));
    setze('verzug', eintraege.every((e) => e.verzugNull));
  }
}

/**
 * Prüft den Rumpf einer Regel, deren Selektor den Universalselektor trifft,
 * samt verschachtelter Blöcke (CSS Nesting).
 *
 * @param {string} selektor Anzeigeform für den Befund
 * @param {string} rumpf
 * @param {string[]} kontext at-Regel-Köpfe außen nach innen
 * @param {Zustand} vorher Zustand aus dem umgebenden Block
 * @param {TransitionSternFund[]} funde
 */
function pruefeRumpf(selektor, rumpf, kontext, vorher, funde) {
  /** @type {Zustand} */
  const zustand = { ...vorher };
  const teile = teileRumpf(rumpf);
  let eigene = false;
  for (const t of teile) {
    if (t.art !== 'dekl' || !TRANSITION_TEILE.has(t.eigenschaft)) continue;
    eigene = true;
    anwenden(zustand, t.eigenschaft, t.wert);
  }
  const ohneEigenschaft = zustand.eigenschaft?.null === true;
  const zeitTeil = [zustand.dauer, zustand.verzug].find((teil) => teil && !teil.null);
  // Nur melden, was dieser Block selbst beiträgt: der äußere Block hat seinen
  // Befund schon, ein `@media` darin soll ihn nicht doppeln.
  if (eigene && !ohneEigenschaft && zeitTeil) {
    funde.push({
      type: 'transition_stern',
      selektor,
      eigenschaft: zeitTeil.eigenschaft,
      wert: zeitTeil.wert,
      kontext: kontext.length > 0 ? kontext.join(' › ') : null,
    });
  }
  for (const t of teile) {
    if (t.art !== 'block') continue;
    if (t.kopf.startsWith('@')) {
      // Bedingte Gruppe im Stilblock: ihre Deklarationen gehören zum selben Selektor.
      pruefeRumpf(selektor, t.rumpf, [...kontext, t.kopf], zustand, funde);
    } else if (teileSelektoren(t.kopf).some((s) => /^&(?:::?(?:before|after))?$/i.test(s))) {
      // `&` oder `&::before` trifft weiter jedes Element; `& .x` nur einen Teilbaum.
      pruefeRumpf(`${selektor} › ${t.kopf}`, t.rumpf, kontext, {}, funde);
    }
  }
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
  /** @type {string[]} Köpfe der offenen at-Regeln; Stilregeln überspringt die Schleife als Ganzes */
  const stapel = [];
  let kopfStart = 0;

  for (let i = 0; i < text.length; i++) {
    const z = text[i];
    if (z === ';') {
      // Ende einer at-Anweisung ohne Block (@import, @charset): Stilregeln
      // werden als Ganzes übersprungen, ein `;` hier liegt also nie in einer.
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
      const selektoren = teileSelektoren(kopf);
      if (selektoren.some(istUniversal)) {
        pruefeRumpf(selektoren.join(', '), text.slice(i + 1, j - 1), stapel, {}, funde);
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
    // Auch ohne Anführungszeichen: Minifizierer schreiben `href=/_astro/a.css` (Review 2 von #322, Befund 5).
    const m2 = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i.exec(tag);
    const href = m2?.[1] ?? m2?.[2] ?? m2?.[3];
    if (href && href.startsWith('/') && !href.startsWith('//')) hrefs.push(href.split(/[?#]/)[0]);
  }
  return hrefs;
}

/**
 * Pfad eines verlinkten Stylesheets relativ zu `dist/`. Mit Astros `base`
 * (z. B. `/de`) beginnt jeder Href mit diesem Präfix, die Datei liegt aber
 * ohne ihn in `dist/` (Review 2 von #322, Befund 6). `null`, wenn der Href
 * außerhalb von `base` liegt.
 *
 * @param {string} href
 * @param {string} [base]
 * @returns {string | null}
 */
export function cssPfadImDist(href, base = '/') {
  const praefix = base.replace(/\/+$/, '');
  if (!praefix) return href.replace(/^\/+/, '');
  if (href === praefix || href.startsWith(`${praefix}/`)) return href.slice(praefix.length).replace(/^\/+/, '');
  return null;
}
