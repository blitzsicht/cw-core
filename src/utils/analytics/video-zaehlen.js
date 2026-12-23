// @ts-check
/**
 * @cw/core – video-zaehlen.js: Zähllogik für `<VideoClip zaehlen>`.
 *
 * Drei Ereignisse je Video-Element, jedes höchstens einmal pro Seitenaufruf, mit der Prop
 * `{ video: <title> }`:
 *   - „Video Play“ beim ersten `playing`, also wenn das Bild wirklich läuft. `play` feuert schon
 *     beim Klick, auch wenn die Datei fehlt oder nicht abspielbar ist (`preload="none"`),
 *   - „Video Halbzeit“, sobald mindestens die Hälfte der Laufzeit gespielt wurde,
 *   - „Video Ende“ bei `ended`, wenn mindestens 90 % der Laufzeit gespielt wurden.
 *
 * Gemessen wird die gespielte Zeit aus `video.played`, nicht die Abspielposition: Wer den Regler
 * ans Ende zieht, löst `timeupdate` und `ended` aus, hat aber nichts gesehen. Der Browser führt in
 * `played` nur Abschnitte, die wirklich liefen, und zählt Wiederholtes nicht doppelt. Solange
 * `duration` NaN, 0, negativ oder Infinity ist (vor den Metadaten, Livestream), zählt nichts davon.
 *
 * Gezählt werden nur Elemente mit `data-video-zaehlen`; den Namen liefert `data-video-name`.
 * Der Zustand je Element liegt in einer `WeakMap`: Ein erneutes Abspielen zählt nicht noch
 * einmal, ein neues Element (andere Seite nach einem View-Transition-Wechsel) ist ein neuer
 * Schlüssel und zählt neu.
 *
 * Anlass: blitzsicht-ops#1490, Akzeptanzkriterium 4 („Video Play“ und Anteil bis 50 % und bis
 * Ende). Reines `.js` mit `.d.ts`, damit `node --test` es ohne Transpilieren prüfen kann
 * (Muster wie `cta-kind.js`). Die Namen müssen zu `PlausibleEvents.VideoPlay` / `VideoHalbzeit`
 * / `VideoEnde` passen; das prüft `tests/blocks/video-clip.test.js`.
 */

/** Ereignisnamen in Plausible, je Art. */
export const VIDEO_EREIGNISSE = Object.freeze({
  play: 'Video Play',
  halbzeit: 'Video Halbzeit',
  ende: 'Video Ende',
});

/** Media-Events, auf die der Handler hört. Sie blubbern nicht: Bindung nur in der Capture-Phase. */
export const MEDIEN_EREIGNISSE = Object.freeze(/** @type {const} */ (['playing', 'timeupdate', 'ended']));

/** Ab diesem gespielten Anteil zählt die Halbzeit. */
export const ANTEIL_HALBZEIT = 0.5;
/** Ab diesem gespielten Anteil zählt `ended` als gesehen. Unter 1, weil Browser am Anfang und Ende Bruchteile auslassen. */
export const ANTEIL_ENDE = 0.9;

/** Marke am Ziel (meist `document`): Symbol aus der globalen Registry, gilt also auch über zwei Kopien des Moduls hinweg. */
const GEBUNDEN = Symbol.for('@cw/core/video-zaehlen');

/**
 * @typedef {(event: string, props: { video: string }) => void} VideoTrack
 * @typedef {{ play: boolean, halbzeit: boolean, ende: boolean }} Stand
 * @typedef {{ hasAttribute(name: string): boolean, getAttribute(name: string): string | null, duration?: number, played?: { length: number, start(i: number): number, end(i: number): number } }} VideoArtig
 */

/**
 * Wirklich gespielter Anteil der Laufzeit, 0 bis 1. 0, solange die Laufzeit nicht feststeht.
 * @param {VideoArtig} el
 * @returns {number}
 */
export function gespielterAnteil(el) {
  const dauer = Number(el.duration);
  const abschnitte = el.played;
  if (!Number.isFinite(dauer) || dauer <= 0 || !abschnitte) return 0;
  let summe = 0;
  for (let i = 0; i < abschnitte.length; i += 1) summe += abschnitte.end(i) - abschnitte.start(i);
  return Math.min(summe / dauer, 1);
}

/**
 * Welche Meldung gehört zu diesem Ereignis? `null` heißt: keine.
 * @param {string} typ
 * @param {VideoArtig} el
 * @returns {keyof Stand | null}
 */
function art(typ, el) {
  if (typ === 'playing') return 'play';
  if (typ === 'ended') return gespielterAnteil(el) >= ANTEIL_ENDE ? 'ende' : null;
  if (typ === 'timeupdate') return gespielterAnteil(el) >= ANTEIL_HALBZEIT ? 'halbzeit' : null;
  return null;
}

/**
 * Handler für `playing`, `timeupdate` und `ended`. Merkt sich je Element, was schon gemeldet ist.
 * @param {VideoTrack} track z. B. `trackPlausible`
 * @returns {(e: Event) => void}
 */
export function erstelleVideoZaehler(track) {
  /** @type {WeakMap<object, Stand>} */
  const gemeldet = new WeakMap();

  return function videoEreignis(e) {
    const el = /** @type {VideoArtig | null} */ (/** @type {unknown} */ (e?.target));
    if (!el || typeof el.hasAttribute !== 'function' || !el.hasAttribute('data-video-zaehlen')) return;

    const was = art(e.type, el);
    if (!was) return;

    let stand = gemeldet.get(el);
    if (!stand) {
      stand = { play: false, halbzeit: false, ende: false };
      gemeldet.set(el, stand);
    }
    // Einmal-Sperre: jede Art höchstens einmal je Element und Seitenaufruf.
    if (stand[was]) return;
    stand[was] = true;

    track(VIDEO_EREIGNISSE[was], { video: el.getAttribute('data-video-name') ?? '' });
  };
}

/**
 * Bindet den Handler einmal am Ziel (`document`) in der Capture-Phase. Ein zweiter Aufruf am
 * selben Ziel bindet nichts und liefert `false`, auch aus einer zweiten Kopie des Moduls.
 * @param {EventTarget} ziel
 * @param {VideoTrack} track
 * @returns {boolean} `true`, wenn jetzt gebunden wurde
 */
export function registriereVideoZaehler(ziel, track) {
  const markiert = /** @type {Record<symbol, boolean>} */ (/** @type {unknown} */ (ziel));
  if (markiert[GEBUNDEN]) return false;
  markiert[GEBUNDEN] = true;
  const handler = erstelleVideoZaehler(track);
  for (const typ of MEDIEN_EREIGNISSE) ziel.addEventListener(typ, handler, true);
  return true;
}
