/**
 * Einblendungen in ihren Endzustand zwingen, bevor ein Guard misst (cw-core #202).
 *
 * cw-core-Seiten halten eingeblendete Blöcke bis zum Scrollen auf `opacity: 0`, bis
 * `motion-runtime.ts` `.is-visible` setzt. axe wertet unsichtbare Knoten nicht, und
 * mobile-audit und layout-audit messen eine zu niedrige Seite. Vom 28.08. bis 22.12.2026
 * kannte die Regel nur `[data-reveal]`; die Motion-Bausteine rendern aber
 * `data-motion-reveal` (ScrollReveal, FullBleed), `data-motion-stagger` (StaggerGroup)
 * und `data-motion-text-unit` (TextReveal). Auf einer Live-Startseite der Flotte lagen so 32 serious
 * `color-contrast` in Blöcken, die das Gate nie sah.
 *
 * Zwei Sicherungen, jede für sich wirksam:
 *   1. Die Config setzt Reduced Motion über `use.contextOptions` (`use.reducedMotion` gibt
 *      es in Playwright Test nicht, die Zeile kam nie beim Browser an). Dann hebt
 *      `tokens-base.css` die Vorzustände selbst auf.
 *   2. Diese Regel, damit das Gate nicht davon abhängt, ob eine Kundenseite Reduced Motion
 *      richtig behandelt.
 *
 * Beide prüft die Positivkontrolle in a11y-audit.spec.ts mit VERBORGEN_KAPUTT/HEIL.
 */
export const ENDZUSTAND_CSS = `
  *, *::before, *::after { animation-duration: 0s !important; transition-duration: 0s !important; }
  [data-reveal],
  [data-motion-reveal],
  [data-motion-stagger] > *,
  [data-motion-text-unit] { opacity: 1 !important; transform: none !important; }
`;

/** Vorzustände wie in tokens-base.css und TextReveal.astro, ohne deren Reduced-Motion-Ausnahme:
 *  Die Fixtures prüfen die Regel oben allein, nicht die Behandlung der Seite. */
const VORZUSTAND = `
  @media (scripting: enabled) {
    [data-motion-reveal] { opacity: 0; transform: translate3d(0, 2rem, 0); }
    [data-motion-stagger] > * { opacity: 0; transform: translate3d(0, 2rem, 0); }
    [data-motion-text-unit] { display: inline-block; opacity: 0; transform: translate3d(0, 0.6em, 0); }
  }
`;

const seite = (farbe) => `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Einblendungen</title>
<style>body { margin: 0; font: 16px/1.5 sans-serif; background: #ffffff; } p, h2 { color: ${farbe}; } ${VORZUSTAND}</style>
</head><body><main>
  <section data-motion-reveal="up"><p>Block mit ScrollReveal</p></section>
  <ul data-motion-stagger="up" style="list-style: none; padding: 0;"><li><p>Kind einer StaggerGroup</p></li></ul>
  <h2 class="motion-text-reveal"><span data-motion-text-unit>Überschrift</span></h2>
</main></body></html>`;

/** Drei verborgene Einblendungen mit Text in #aaaaaa auf Weiß (2,32:1): axe muss 3 Knoten melden. */
export const VERBORGEN_KAPUTT = seite('#aaaaaa');
/** Dieselbe Seite lesbar (#333333, 12,6:1): axe darf nichts melden. */
export const VERBORGEN_HEIL = seite('#333333');
