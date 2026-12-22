/**
 * @cw/core – scripts/bewegung-pause
 *
 * Laufzeit des Pause-Bausteins `components/motion/BewegungPause.astro`
 * (blitzsicht-ops#1479). WCAG 2.2.2 verlangt für jede Bewegung, die länger als
 * 5 s läuft, einen Weg, sie anzuhalten. Anhalten bei Hover oder Fokus zählt
 * nicht: Wer die Maus nicht über das Band führt oder nicht hineintabbt, hat
 * keinen Weg (ops#1389, Laufbänder).
 *
 * ## Vertrag (derselbe, den der Guard prüft, cw-core#329)
 *
 * - Die Taste trägt `data-bewegung-pause` und steht im selben `<section>` wie
 *   die Bewegung. Ohne `<section>` gilt der Elternknoten.
 * - Gedrückt setzt sie `data-bewegung-angehalten` am Abschnitt; die Regel in
 *   `BewegungPause.astro` (`is:global`) hält damit jede CSS-Animation darin an.
 *   Bewegung aus JavaScript erfasst sie nicht.
 * - Videos im Abschnitt, die gerade laufen, werden angehalten und beim
 *   Fortsetzen wieder gestartet. Ein Video, das schon stand (eigene Pause von
 *   HeroVideo, zu Ende gelaufen), bleibt stehen.
 * - Der Zustand wird nirgends gespeichert. Ein Seitenwechsel startet frisch.
 *
 * Diese Datei reagiert nur auf `data-bewegung-pause="abschnitt"`. Eine eigene
 * Taste einer Kundenseite mit anderem Wert (oder ohne Wert) erfüllt den Guard,
 * wird hier aber nicht ein zweites Mal umgeschaltet.
 */

const ANGEHALTEN = 'data-bewegung-angehalten';
const LIEF = 'data-bewegung-lief';
const TASTE = 'button[data-bewegung-pause="abschnitt"]';

function abschnittVon(taste: Element): Element {
  return taste.closest('section') ?? taste.parentElement ?? document.body;
}

function umschalten(taste: HTMLButtonElement): void {
  const an = taste.getAttribute('aria-pressed') !== 'true';
  const abschnitt = abschnittVon(taste);

  // Mehrere Tasten im selben Abschnitt zeigen denselben Zustand.
  abschnitt.querySelectorAll<HTMLButtonElement>(TASTE).forEach((t) => {
    if (abschnittVon(t) === abschnitt) t.setAttribute('aria-pressed', String(an));
  });
  abschnitt.toggleAttribute(ANGEHALTEN, an);

  abschnitt.querySelectorAll('video').forEach((v) => {
    if (an) {
      if (!v.paused) {
        v.setAttribute(LIEF, '');
        v.pause();
      }
    } else if (v.hasAttribute(LIEF)) {
      v.removeAttribute(LIEF);
      void v.play().catch(() => {
        /* Autoplay-Sperre des Browsers: dann bleibt es eben stehen. */
      });
    }
  });
}

let verdrahtet = false;

/**
 * Einmal je Seite verdrahten. Ein Klick-Delegat am Dokument statt eines
 * Listeners je Taste: übersteht View-Transition-Wechsel ohne neues Aufsetzen.
 * Tastatur kommt von selbst, weil es ein echter `<button>` ist.
 */
export function initBewegungPause(): void {
  if (verdrahtet) return;
  verdrahtet = true;
  document.addEventListener('click', (e) => {
    const taste = (e.target as Element | null)?.closest?.(TASTE);
    if (taste instanceof HTMLButtonElement) umschalten(taste);
  });
}
