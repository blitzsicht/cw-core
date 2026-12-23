// @ts-check
/**
 * Tests für `src/utils/analytics/video-zaehlen.js`, die Zähllogik hinter `<VideoClip zaehlen>`.
 *
 * Lauf: `node --test tests/utils/video-zaehlen.test.js`
 *
 * Anlass: blitzsicht-ops#1490 („Produkt Video-Clip aus Inhalten“), Akzeptanzkriterium 4:
 * „Video Play“ und der Anteil bis 50 % und bis zum Ende. Vorher meldete VideoClip nichts.
 *
 * Die Ereignisse sind Attrappen mit `type` und `target`, die Videos einfache Objekte mit
 * `hasAttribute`/`getAttribute`, `duration` und `played` (gespielte Abschnitte). Ob die Registrierung in der
 * Capture-Phase im echten Browser greift, prüft das hier nicht (Media-Events blubbern nicht);
 * dafür gibt es die lokale Browserprobe aus dem PR.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  erstelleVideoZaehler,
  registriereVideoZaehler,
  gespielterAnteil,
  VIDEO_EREIGNISSE,
  MEDIEN_EREIGNISSE,
} from '../../src/utils/analytics/video-zaehlen.js';

/**
 * Ein Video-Element als Attrappe.
 * @param {{ name?: string, zaehlen?: boolean, duration?: number }} [opt]
 */
function video({ name = 'Probe', zaehlen = true, duration = 4 } = {}) {
  /** @type {Record<string, string>} */
  const attr = zaehlen ? { 'data-video-zaehlen': '', 'data-video-name': name } : {};
  /** @type {Array<[number, number]>} */
  const abschnitte = [];
  return {
    duration,
    /** Gespielte Abschnitte, Form wie `TimeRanges`. */
    played: {
      get length() { return abschnitte.length; },
      /** @param {number} i */
      start: (i) => abschnitte[i][0],
      /** @param {number} i */
      end: (i) => abschnitte[i][1],
    },
    /** @param {number} von @param {number} bis */
    spiele: (von, bis) => { abschnitte.push([von, bis]); },
    /** @param {string} n */
    hasAttribute: (n) => Object.hasOwn(attr, n),
    /** @param {string} n */
    getAttribute: (n) => (Object.hasOwn(attr, n) ? attr[n] : null),
  };
}

/** Zähler mit Mitschrift aller `track`-Aufrufe. */
function aufbau() {
  /** @type {Array<[string, { video: string }]>} */
  const aufrufe = [];
  const handler = erstelleVideoZaehler((name, props) => aufrufe.push([name, props]));
  /** @param {string} type @param {unknown} target */
  const feuer = (type, target) => handler(/** @type {any} */ ({ type, target }));
  return { aufrufe, feuer };
}

/** @param {Array<[string, unknown]>} aufrufe @param {string} name */
const anzahl = (aufrufe, name) => aufrufe.filter(([n]) => n === name).length;

test('1. Namen: Video Play, Video Halbzeit, Video Ende; Media-Events playing, timeupdate, ended', () => {
  assert.deepEqual({ ...VIDEO_EREIGNISSE }, { play: 'Video Play', halbzeit: 'Video Halbzeit', ende: 'Video Ende' });
  assert.deepEqual([...MEDIEN_EREIGNISSE], ['playing', 'timeupdate', 'ended']);
});

test('2. playing zweimal → genau ein „Video Play“, Prop `video` trägt den Titel', () => {
  const { aufrufe, feuer } = aufbau();
  const v = video({ name: 'Reel: So prüfen wir' });
  feuer('playing', v);
  feuer('playing', v);
  assert.deepEqual(aufrufe, [['Video Play', { video: 'Reel: So prüfen wir' }]]);
});

test('3. 49 % gespielt → nichts; 50 % → einmal Halbzeit; danach 90 % → weiter einmal', () => {
  const { aufrufe, feuer } = aufbau();
  const v = video({ duration: 100 });
  v.spiele(0, 49);
  feuer('timeupdate', v);
  assert.equal(anzahl(aufrufe, 'Video Halbzeit'), 0, 'bei 49 % schon gemeldet');
  v.spiele(49, 50);
  feuer('timeupdate', v);
  assert.equal(anzahl(aufrufe, 'Video Halbzeit'), 1, 'bei genau 50 % nicht gemeldet');
  v.spiele(50, 90);
  feuer('timeupdate', v);
  feuer('timeupdate', v);
  assert.deepEqual(aufrufe, [['Video Halbzeit', { video: 'Probe' }]]);
});

test('4. ended zweimal → genau ein „Video Ende“', () => {
  const { aufrufe, feuer } = aufbau();
  const v = video({ duration: 4 });
  v.spiele(0, 4);
  feuer('ended', v);
  feuer('ended', v);
  assert.deepEqual(aufrufe, [['Video Ende', { video: 'Probe' }]]);
});

test('5. Element ohne `data-video-zaehlen` → kein einziger Aufruf', () => {
  const { aufrufe, feuer } = aufbau();
  const v = video({ zaehlen: false });
  v.spiele(0, 4);
  for (const t of ['playing', 'timeupdate', 'ended']) feuer(t, v);
  assert.deepEqual(aufrufe, []);
});

test('6. zwei Videos zählen getrennt', () => {
  const { aufrufe, feuer } = aufbau();
  const a = video({ name: 'A' });
  const b = video({ name: 'B' });
  feuer('playing', a);
  feuer('playing', b);
  feuer('playing', a);
  a.spiele(0, 2);
  feuer('timeupdate', a);
  b.spiele(0, 4);
  feuer('ended', b);
  assert.deepEqual(aufrufe, [
    ['Video Play', { video: 'A' }],
    ['Video Play', { video: 'B' }],
    ['Video Halbzeit', { video: 'A' }],
    ['Video Ende', { video: 'B' }],
  ]);
});

test('7. duration NaN, 0, Infinity (und fehlend) → weder Halbzeit noch Ende', () => {
  for (const duration of [NaN, 0, Infinity, -1, undefined]) {
    const { aufrufe, feuer } = aufbau();
    const v = video();
    // @ts-expect-error — `undefined` simuliert ein Element ohne Metadaten
    v.duration = duration;
    v.spiele(0, 1000);
    feuer('timeupdate', v);
    feuer('ended', v);
    assert.deepEqual(aufrufe, [], `duration=${duration} meldete etwas`);
  }
});

test('8. fremde Ereignisse und Ziele ohne Attribut-API werden ignoriert', () => {
  const { aufrufe, feuer } = aufbau();
  feuer('pause', video());
  feuer('play', video()); // `play` heißt nur „angefordert“, das Bild läuft noch nicht
  feuer('playing', null);
  feuer('playing', {});
  feuer('playing', /** @type {any} */ (globalThis));
  assert.deepEqual(aufrufe, []);
});

test('9. die drei Meldungen sind voneinander unabhängig: Halbzeit und Ende auch ohne vorheriges playing', () => {
  const { aufrufe, feuer } = aufbau();
  const v = video();
  v.spiele(0, 4);
  feuer('timeupdate', v);
  feuer('ended', v);
  feuer('playing', v);
  assert.deepEqual(aufrufe.map(([n]) => n), ['Video Halbzeit', 'Video Ende', 'Video Play']);
});

test('10. registriereVideoZaehler: drei Listener in der Capture-Phase, ein zweiter Aufruf bindet nichts', () => {
  /** @type {Array<[string, Function, unknown]>} */
  const gebunden = [];
  const ziel = { addEventListener: (/** @type {string} */ t, /** @type {Function} */ h, /** @type {unknown} */ o) => gebunden.push([t, h, o]) };
  /** @type {string[]} */
  const aufrufe = [];
  const track = (/** @type {string} */ n) => aufrufe.push(n);

  assert.equal(registriereVideoZaehler(/** @type {any} */ (ziel), track), true);
  assert.equal(registriereVideoZaehler(/** @type {any} */ (ziel), track), false, 'zweiter Aufruf hat erneut gebunden');
  assert.deepEqual(gebunden.map(([t]) => t), ['playing', 'timeupdate', 'ended']);
  for (const [t, , o] of gebunden) {
    const capture = o === true || (typeof o === 'object' && o !== null && /** @type {any} */ (o).capture === true);
    assert.ok(capture, `${t} nicht in der Capture-Phase gebunden (Media-Events blubbern nicht)`);
  }
  // Ein Handler für alle drei: eine WeakMap, ein Zustand je Element.
  assert.equal(new Set(gebunden.map(([, h]) => h)).size, 1);
  const v = video();
  gebunden[0][1]({ type: 'playing', target: v });
  gebunden[0][1]({ type: 'playing', target: v });
  assert.deepEqual(aufrufe, ['Video Play']);
});

test('11. Gegenprobe: ein anderes Ziel bekommt eigene Listener', () => {
  let n = 0;
  const neu = () => ({ addEventListener: () => { n += 1; } });
  registriereVideoZaehler(/** @type {any} */ (neu()), () => {});
  registriereVideoZaehler(/** @type {any} */ (neu()), () => {});
  assert.equal(n, 6);
});

test('12. Vorspulen: abspielen, ans Ende ziehen, auslaufen lassen → nur „Video Play“', () => {
  const { aufrufe, feuer } = aufbau();
  const v = video({ duration: 60 });
  feuer('playing', v);
  v.spiele(0, 1);
  feuer('timeupdate', v); // Regler auf 0:58 gezogen: der Browser meldet die neue Position
  v.spiele(58, 60);
  feuer('timeupdate', v);
  feuer('ended', v);
  assert.deepEqual(aufrufe.map(([n]) => n), ['Video Play']);
});

test('13. Fehlendes später nachgesehen: Ende zählt beim nächsten `ended`, sobald 90 % gespielt sind', () => {
  const { aufrufe, feuer } = aufbau();
  const v = video({ duration: 60 });
  v.spiele(30, 60);
  feuer('ended', v);
  assert.equal(anzahl(aufrufe, 'Video Ende'), 0, 'bei 50 % gespielt schon als Ende gezählt');
  v.spiele(0, 24);
  feuer('ended', v);
  assert.equal(anzahl(aufrufe, 'Video Ende'), 1, 'bei genau 90 % gespielt nicht gezählt');
});

test('14. gespielterAnteil: Summe der Abschnitte, nie über 1, ohne `played` 0', () => {
  const v = video({ duration: 10 });
  assert.equal(gespielterAnteil(/** @type {any} */ (v)), 0);
  v.spiele(0, 2);
  v.spiele(5, 8);
  assert.equal(gespielterAnteil(/** @type {any} */ (v)), 0.5);
  v.spiele(8, 30);
  assert.equal(gespielterAnteil(/** @type {any} */ (v)), 1);
  assert.equal(gespielterAnteil(/** @type {any} */ ({ duration: 10 })), 0);
});
