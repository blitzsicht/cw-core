// @ts-check
/**
 * @cw/core – video-zaehlen.js: Zähllogik für `<VideoClip zaehlen>`.
 *
 * Drei Ereignisse je Video-Element, jedes höchstens einmal pro Seitenaufruf, mit der Prop
 * `{ video: <title> }`:
 *   - „Video Play“ beim ersten `play`,
 *   - „Video Halbzeit“, sobald bei `timeupdate` `currentTime / duration >= 0.5` gilt
 *     (nichts, solange `duration` NaN, 0, negativ oder Infinity ist, etwa vor den Metadaten
 *     oder bei einem Livestream),
 *   - „Video Ende“ bei `ended`.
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
export const MEDIEN_EREIGNISSE = Object.freeze(/** @type {const} */ (['play', 'timeupdate', 'ended']));

/** Marke am Ziel (meist `document`): Symbol aus der globalen Registry, gilt also auch über zwei Kopien des Moduls hinweg. */
const GEBUNDEN = Symbol.for('@cw/core/video-zaehlen');

/**
 * @typedef {(event: string, props: { video: string }) => void} VideoTrack
 * @typedef {{ play: boolean, halbzeit: boolean, ende: boolean }} Stand
 * @typedef {{ hasAttribute(name: string): boolean, getAttribute(name: string): string | null, currentTime?: number, duration?: number }} VideoArtig
 */

/**
 * Welche Meldung gehört zu diesem Ereignis? `null` heißt: keine.
 * @param {string} typ
 * @param {VideoArtig} el
 * @returns {keyof Stand | null}
 */
function art(typ, el) {
  if (typ === 'play') return 'play';
  if (typ === 'ended') return 'ende';
  if (typ !== 'timeupdate') return null;
  const dauer = Number(el.duration);
  const stelle = Number(el.currentTime);
  if (!Number.isFinite(dauer) || dauer <= 0) return null;
  return stelle / dauer >= 0.5 ? 'halbzeit' : null;
}

/**
 * Handler für `play`, `timeupdate` und `ended`. Merkt sich je Element, was schon gemeldet ist.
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
