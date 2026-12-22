/**
 * @cw/core – scripts/motion-runtime
 *
 * Das gesamte Laufzeitverhalten des Motion-Layers in EINEM Modul. Jede
 * Motion-Komponente bindet es über einen zeichengleichen `<script>`-Block ein:
 *
 *   <script>
 *     import { initMotion } from '../../scripts/motion-runtime';
 *     initMotion();
 *   </script>
 *
 * Zeichengleich ist Bedingung, nicht Kosmetik: Astro fasst identische
 * `<script>`-Blöcke zu einem Bundle zusammen. Weicht einer ab, liefert die
 * Seite dasselbe Modul mehrfach aus.
 *
 * ## Warum es dieses Modul gibt (blitzsicht-ops#650)
 *
 * StaggerGroup, CountUp, TextReveal und ParallaxImage trugen bis 11.08.2026 je
 * ein eigenes `is:inline`-Script im HTML, das sich per `document.getElementById`
 * selbst wiederfand. Die dafür nötige ID kam aus `Math.random()` — zwei Builds
 * derselben Quelle erzeugten dadurch unterschiedliche Bytes, jeder Deploy
 * entwertete den Cache jeder Seite mit Motion. Nebenbei lag der komplette
 * IIFE-Rumpf pro Instanz im HTML (blitzsicht: ~300 Kopien).
 *
 * Attributgesteuert braucht niemand eine ID: die Konfiguration stand ohnehin
 * schon als `data-*` am Element.
 *
 * ## Zeitpunkt
 *
 * Dieses Modul läuft nach dem Parsen, nicht während. Alles hier drin darf
 * deshalb das Layout NICHT verändern — sonst entsteht ein sichtbarer Sprung.
 * Die zwei Stellen, die das früher taten, sind bewusst nicht hierher gewandert:
 * die Wort-Zerlegung von TextReveal passiert jetzt im Build
 * (`utils/text/split-text-units.js`), der Vorzustand der Stagger-Kinder kommt
 * aus `tokens-base.css`. Wer hier eine DOM-Mutation ergänzt, die Höhe oder
 * Umbruch beeinflusst, holt sich CLS zurück.
 */

/** Marker, damit ein zweiter Lauf (View Transitions) nichts doppelt aufsetzt. */
const READY = 'data-motion-ready';

/**
 * Elemente, die beim Viewport-Eintritt `.is-visible` bekommen.
 * `[data-motion-stagger]` und `[data-motion-text-reveal]` stehen hier mit
 * drin: die Staffelung der Kinder bzw. der Wort-Einheiten hängt allein an
 * dieser Klasse am Wurzelelement.
 */
const REVEAL_SELECTOR = [
  '[data-motion-reveal]',
  '[data-motion-stagger]',
  '[data-motion-text-reveal]',
]
  .map((s) => `${s}:not(.is-visible):not([${READY}])`)
  .join(', ');

/**
 * Marker für „versteckt, bis es ins Bild kommt“. Nur dieses Attribut trägt den
 * Vorzustand in `tokens-base.css` (opacity 0, Versatz) — und nur diese Datei
 * setzt es.
 *
 * ## Umgedreht (blitzsicht-ops#1479, 22.12.2026)
 *
 * Bis v0.204.0 stand der Vorzustand an jedem `[data-motion-reveal]` ab dem
 * ersten Bild, und erst dieses Modul nahm ihn zurück. Weil es nach dem Parsen
 * läuft, war Inhalt im ersten Bildschirm so lange unsichtbar: gedrosselt
 * ~1 s (cw-core#259, Punkt 3), eine einzige Einblendung oben schob den LCP um
 * 151 ms (Probe 3, ops#1479). Jetzt ist alles sichtbar, und dieses Modul
 * versteckt beim Start nur, was unterhalb des Bildschirms liegt — dort sieht
 * niemand das Verstecken.
 */
const WARTET = 'data-motion-wartet';

/** Schaltet die Übergänge für einen Frame ab (Sprungmarke, Druck). */
const SOFORT = 'data-motion-sofort';

function reduziert(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function zeigen(el: Element): void {
  el.removeAttribute(WARTET);
  el.classList.add('is-visible');
}

/** Schwelle und unterer Rand des Reveal-Beobachters. */
const SCHWELLE = 0.15;
const RAND_UNTEN = 0.1;

let beobachter: IntersectionObserver | null = null;

function io(): IntersectionObserver {
  beobachter ??= new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          zeigen(entry.target);
          beobachter?.unobserve(entry.target);
        }
      });
    },
    { threshold: SCHWELLE, rootMargin: `0px 0px -${RAND_UNTEN * 100}% 0px` },
  );
  return beobachter;
}

/** Das Element, auf das `location.hash` zeigt, oder null. */
function hashZiel(hash: string = location.hash): Element | null {
  if (hash.length < 2) return null;
  let id = hash.slice(1);
  try {
    id = decodeURIComponent(id);
  } catch {
    /* kaputte Kodierung: roh versuchen */
  }
  return document.getElementById(id);
}

/**
 * Zeigt das Ziel einer Sprungmarke und jeden wartenden Vorfahren SOFORT, ohne
 * Übergang. Sonst steht der Wrapper beim Sprung noch auf `translate(0, 2rem)`
 * und das Ziel landet 32 px daneben, unter dem Sticky-Header (cw-core#259,
 * Punkt 2, gemessen 5 von 5 Läufen). Gibt zurück, ob etwas gewartet hatte.
 */
function zielZeigen(ziel: Element | null): boolean {
  if (!ziel) return false;
  const wartende: Element[] = [];
  for (let el: Element | null = ziel; el; el = el.parentElement) {
    if (el.hasAttribute(WARTET)) wartende.push(el);
  }
  if (!wartende.length) return false;
  wartende.forEach((el) => {
    el.setAttribute(SOFORT, '');
    zeigen(el);
    beobachter?.unobserve(el);
  });
  // Zwei Frames: der erste malt ohne Übergang, danach dürfen Hover & Co. wieder.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => wartende.forEach((el) => el.removeAttribute(SOFORT))),
  );
  return true;
}

/**
 * Kann der Beobachter dieses Element je melden? Nicht, wenn es höher als sechs
 * Bildschirme ist (mehr als 90 % der Höhe passen nie auf einmal hinein, die
 * Schwelle von 15 % wird nie erreicht) oder so weit unten liegt, dass es auch
 * ganz heruntergescrollt im unteren Rand von 10 % bleibt. Ein solches Element
 * bliebe für immer unsichtbar: in Chromium gemessen, 7000 px hoch und 40 px am
 * Seitenende melden nie, 400 px meldet bei 0,175 (Review cw-core#331, Befund 2).
 * Der Faktor 1,1 gibt Luft für Rundung; im Zweifel bleibt das Element sichtbar.
 *
 * `oben` ist die Lage im Dokument, nicht im Bildschirm.
 */
function revealErreichbar(oben: number, hoehe: number, seite: number, bild: number): boolean {
  if (!(hoehe >= 1)) return false;
  const sichtbar = Math.min(hoehe, bild * (1 - RAND_UNTEN), seite - bild * RAND_UNTEN - oben);
  return sichtbar >= hoehe * SCHWELLE * 1.1;
}

/**
 * Versteckt beim Start, was unterhalb des Bildschirms liegt, und blendet es
 * beim Eintritt ein. Alles andere bekommt sofort `.is-visible`: Kundenseiten
 * hängen eigene Vorzustände daran (blitzsicht `ablaufplan.css`), die blieben
 * sonst stehen.
 *
 * Fehlerrichtung „sichtbar“: Ohne `IntersectionObserver`, unter
 * `prefers-reduced-motion` und wo der Beobachter nie melden könnte
 * (`revealErreichbar`) wartet nichts.
 */
function observeReveals(): void {
  const els = Array.from(document.querySelectorAll<HTMLElement>(REVEAL_SELECTOR));
  if (!els.length) return;

  const verstecken = 'IntersectionObserver' in window && !reduziert();
  const hoehe = window.innerHeight || document.documentElement.clientHeight;
  const ziel = hashZiel();

  // Erst alles lesen, dann schreiben: ein Layout statt eines je Element.
  const seite = document.documentElement.scrollHeight;
  const y = window.scrollY;
  const unten = verstecken
    ? els.map((el) => {
        const r = el.getBoundingClientRect();
        return (
          r.top >= hoehe && !(ziel && el.contains(ziel)) && revealErreichbar(r.top + y, r.height, seite, hoehe)
        );
      })
    : els.map(() => false);

  els.forEach((el, i) => {
    el.setAttribute(READY, '');
    if (unten[i]) {
      el.setAttribute(WARTET, '');
      io().observe(el);
    } else {
      // Auch ein `data-motion-wartet`, das schon im HTML stand, fällt hier: was im
      // ersten Bildschirm steht, wartet nie.
      zeigen(el);
    }
  });
}

/**
 * Prüft `revealErreichbar` für alles, was noch wartet, erneut. Beim Start ist die
 * Seite oft noch nicht fertig: Bilder und Schriften laden nach, auf dem Handy
 * blendet die Adressleiste aus und der Bildschirm wird höher. Wird ein wartendes
 * Element dadurch unerreichbar, meldete der Beobachter es nie, und es bliebe für
 * immer unsichtbar (Review cw-core#331, Runde 2, Befund 1). Dann jetzt zeigen.
 */
function wartendeNachpruefen(): void {
  const els = Array.from(document.querySelectorAll<HTMLElement>(`[${WARTET}][${READY}]`));
  if (!els.length) return;
  const bild = window.innerHeight || document.documentElement.clientHeight;
  const seite = document.documentElement.scrollHeight;
  const y = window.scrollY;
  // Erst alles lesen, dann schreiben (wie in `observeReveals`).
  const raus = els.filter((el) => {
    const r = el.getBoundingClientRect();
    return !revealErreichbar(r.top + y, r.height, seite, bild);
  });
  raus.forEach((el) => {
    zeigen(el);
    beobachter?.unobserve(el);
  });
}

let nachpruefenGeplant = false;

/** Höchstens eine Nachprüfung je Frame, egal wie viele Größenänderungen kommen. */
function nachpruefenPlanen(): void {
  if (nachpruefenGeplant) return;
  nachpruefenGeplant = true;
  requestAnimationFrame(() => {
    nachpruefenGeplant = false;
    wartendeNachpruefen();
  });
}

/**
 * Nach einem Seitenwechsel mit Astros ClientRouter: Der alte Beobachter hielte die
 * ausgetauschten Elemente fest, der Speicher wüchse mit jedem Wechsel (Review
 * cw-core#331, Runde 2, Befund 3). Deshalb neu aufsetzen. Was per
 * `transition:persist` mitkam und noch wartet, trägt schon `data-motion-ready` und
 * fiele aus `REVEAL_SELECTOR` heraus; es wird hier wieder beobachtet.
 */
function nachWechsel(): void {
  beobachter?.disconnect();
  beobachter = null;
  document
    .querySelectorAll(`[${WARTET}][${READY}]`)
    .forEach((el) => io().observe(el));
}

/**
 * Klick auf eine Sprungmarke derselben Seite: Ziel vor dem Sprung zeigen.
 * Läuft in der Capture-Phase (siehe `initMotion`): Astros ClientRouter ruft bei
 * jedem Link derselben Seite `preventDefault()` auf und springt per
 * `pushState` + `location.href`, ohne `hashchange` (Review cw-core#331, Befund 1).
 */
function onKlick(e: MouseEvent): void {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = (e.target as Element | null)?.closest?.('a[href*="#"]') as HTMLAnchorElement | null;
  if (!a || a.target === '_blank') return;
  if (a.origin !== location.origin || a.pathname !== location.pathname) return;
  zielZeigen(hashZiel(a.hash));
}

/** Hash von außen geändert (Verlauf, Adresszeile): zeigen und neu ausrichten. */
function onHash(): void {
  const ziel = hashZiel();
  if (zielZeigen(ziel)) ziel?.scrollIntoView();
}

/**
 * Zählt eine Zahl hoch, sobald sie in den Viewport kommt.
 * Konfiguration kommt vollständig aus den `data-*`-Attributen am Element.
 */
function initCountUps(): void {
  document
    .querySelectorAll<HTMLElement>(`[data-motion-countup]:not([${READY}])`)
    .forEach((el) => {
      const numEl = el.querySelector<HTMLElement>('[data-motion-countup-num]');
      if (!numEl) return;
      el.setAttribute(READY, '');

      const value = parseFloat(el.dataset.value || '0');
      const from = parseFloat(el.dataset.from || '0');
      const duration = parseFloat(el.dataset.duration || '1.5') * 1000;
      const decimals = parseInt(el.dataset.decimals || '0', 10);
      const separator = el.dataset.separator || '.';

      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const format = (n: number) => {
        const fixed = n.toFixed(decimals);
        if (decimals > 0) {
          const [i, d] = fixed.split('.');
          return `${i!.replace(/\B(?=(\d{3})+(?!\d))/g, separator)},${d}`;
        }
        return fixed.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
      };

      /* Der Browser hält requestAnimationFrame an, sobald der Tab in den
         Hintergrund geht. Ohne Sicherung bleibt der Zähler dann auf einem
         Zwischenwert stehen und behauptet eine Zahl, die nie gemessen wurde
         (im Browser belegt: „91" statt „95", blitzsicht StatsBar 06.08.2026).
         Deshalb: beim Verstecken sofort auf den Endwert. */
      const settle = () => {
        numEl.textContent = format(value);
      };
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) settle();
      });

      const play = () => {
        if (reduced || document.hidden || !('requestAnimationFrame' in window)) {
          settle();
          return;
        }
        const start = performance.now();
        const ease = (t: number) => 1 - Math.pow(1 - t, 3); // easeOutCubic
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / duration);
          if (t >= 1 || document.hidden) {
            settle();
            return;
          }
          numEl.textContent = format(from + (value - from) * ease(t));
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      };

      if (!('IntersectionObserver' in window)) return play();
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              play();
              io.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.4 },
      );
      io.observe(el);
    });
}

/**
 * Verschiebt den Inhalt langsamer als den Scroll.
 * `prefers-reduced-motion` schaltet den Effekt ganz ab (tokens-base.css setzt
 * zusätzlich `transform: none !important`).
 */
function initParallax(): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  document
    .querySelectorAll<HTMLElement>(`[data-motion-parallax]:not([${READY}])`)
    .forEach((el) => {
      const target =
        el.querySelector<HTMLElement>('img, picture > img') ||
        (el.firstElementChild as HTMLElement | null);
      if (!target) return;
      el.setAttribute(READY, '');

      const speed = parseFloat(el.dataset.motionParallax || '0.3');
      let ticking = false;
      const update = () => {
        const rect = el.getBoundingClientRect();
        const vh = window.innerHeight || document.documentElement.clientHeight;
        // 0 when element is below viewport, 1 when it has fully scrolled past top.
        const progress = 1 - (rect.top + rect.height) / (vh + rect.height);
        const clamped = Math.max(0, Math.min(1, progress));
        const offset = (clamped - 0.5) * rect.height * speed;
        target.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0)`;
        ticking = false;
      };
      const onScroll = () => {
        if (!ticking) {
          requestAnimationFrame(update);
          ticking = true;
        }
      };
      update();
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll);
    });
}

/** Ein Durchlauf über alles, was gerade im Dokument steht. */
function run(): void {
  observeReveals();
  initCountUps();
  initParallax();
}

let wired = false;

/**
 * Setzt den Motion-Layer auf. Mehrfach aufrufbar — jede Komponente ruft es,
 * ausgeliefert wird das Modul trotzdem einmal pro Seite.
 */
export function initMotion(): void {
  if (wired) {
    run();
    return;
  }
  wired = true;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
  // Nach einem View-Transition-Wechsel steht neues Markup im Dokument.
  document.addEventListener('astro:after-swap', nachWechsel);
  document.addEventListener('astro:page-load', run);
  // Capture: vor dem Klick-Handler von Astros ClientRouter, siehe `onKlick`.
  document.addEventListener('click', onKlick, true);
  window.addEventListener('hashchange', onHash);
  // Seitenhöhe oder Bildschirmhöhe ändern sich nach dem Start: siehe `wartendeNachpruefen`.
  // Der ResizeObserver am Wurzelelement fängt nachladende Bilder und Schriften, `resize`
  // die Bildschirmhöhe allein (Adressleiste), die das Wurzelelement nicht ändert.
  window.addEventListener('resize', nachpruefenPlanen);
  window.addEventListener('load', nachpruefenPlanen);
  // `body` dazu, weil manche Resets `html { height: 100% }` setzen; dann wächst nur `body`.
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(nachpruefenPlanen);
    ro.observe(document.documentElement);
    if (document.body) ro.observe(document.body);
  }
}
