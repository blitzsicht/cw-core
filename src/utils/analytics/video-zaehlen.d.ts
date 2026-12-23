/**
 * Typen zu `video-zaehlen.js` (Zähllogik für `<VideoClip zaehlen>`, blitzsicht-ops#1490).
 *
 * Die Implementierung bleibt reines `.js`, damit `node --test` sie ohne Transpilieren prüft;
 * ohne diese Datei bekäme der `<script>` in `VideoClip.astro` bei `astro check` ts7016.
 * Dasselbe Muster wie `cta-kind.js`/`cta-kind.d.ts`.
 */

/** Meldefunktion, z. B. `trackPlausible`. Prop `video` ist der Titel des Videos, nichts Personenbezogenes. */
export type VideoTrack = (event: string, props: { video: string }) => void;

/** Ereignisnamen in Plausible, je Art. Gleich zu `PlausibleEvents.VideoPlay` / `VideoHalbzeit` / `VideoEnde`. */
export declare const VIDEO_EREIGNISSE: Readonly<{
  play: 'Video Play';
  halbzeit: 'Video Halbzeit';
  ende: 'Video Ende';
}>;

/** Media-Events, auf die der Handler hört. Sie blubbern nicht: Bindung nur in der Capture-Phase. */
export declare const MEDIEN_EREIGNISSE: readonly ['playing', 'timeupdate', 'ended'];

/** Ab diesem gespielten Anteil zählt die Halbzeit. */
export declare const ANTEIL_HALBZEIT: number;
/** Ab diesem gespielten Anteil zählt `ended` als gesehen. */
export declare const ANTEIL_ENDE: number;

/** Wirklich gespielter Anteil der Laufzeit (0 bis 1) aus `video.played`; Springen zählt nicht. */
export declare function gespielterAnteil(el: Pick<HTMLMediaElement, 'duration' | 'played'>): number;

/**
 * Handler für `playing`, `timeupdate` und `ended`. Zählt nur Elemente mit `data-video-zaehlen`,
 * jede Art höchstens einmal je Element (Zustand in einer `WeakMap`).
 */
export declare function erstelleVideoZaehler(track: VideoTrack): (e: Event) => void;

/**
 * Bindet den Handler einmal am Ziel (`document`) in der Capture-Phase für die drei
 * Media-Events. `false`, wenn am Ziel schon gebunden war.
 */
export declare function registriereVideoZaehler(ziel: EventTarget, track: VideoTrack): boolean;
