// @ts-check
/**
 * Abnahme für kontrast-unentscheidbar.mjs: reine Zähllogik gegen nachgebaute axe-Ergebnisse, ohne Browser.
 * Die Messung am echten axe (::before warnt, echtes Element ist Verstoß) läuft im Playwright-Lauf als
 * Gegenprobe am Ende von a11y-audit.spec.ts.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  unentscheidbareKontraste, grundVon, kurzfassung, selektor, zusammenfassungsZeile, zumErstenMal, IMMER_UNENTSCHEIDBAR,
  GRUND_UNBEKANNT, BEISPIELE_JE_GRUND,
} from './kontrast-unentscheidbar.mjs';

/** Knoten, wie axe ihn in `incomplete` liefert: Grund im ersten `any`-Check. */
const knoten = (grund, ziel = 'p') => ({ target: [ziel], any: [{ id: 'color-contrast', data: { messageKey: grund } }] });

test('zählt je Grund und sortiert absteigend, Gleichstand alphabetisch', () => {
  const ergebnis = {
    incomplete: [{
      id: 'color-contrast',
      nodes: [
        ...Array.from({ length: 10 }, (_, i) => knoten('nonBmp', `.emoji-${i}`)),
        ...Array.from({ length: 4 }, () => knoten('bgGradient')),
        knoten('bgOverlap'), knoten('bgImage'),
      ],
    }],
  };
  const befund = unentscheidbareKontraste(ergebnis);
  assert.equal(befund.anzahl, 16);
  assert.deepEqual(befund.jeGrund.map((e) => [e.grund, e.anzahl]), [['nonBmp', 10], ['bgGradient', 4], ['bgImage', 1], ['bgOverlap', 1]]);
  assert.equal(kurzfassung(befund), '16 (nonBmp 10, bgGradient 4, bgImage 1, bgOverlap 1)');
});

test('andere Regeln in incomplete zählen nicht mit', () => {
  const ergebnis = {
    incomplete: [
      { id: 'aria-valid-attr-value', nodes: [knoten('irgendwas')] },
      { id: 'color-contrast', nodes: [knoten('pseudoContent')] },
      { id: 'color-contrast-enhanced', nodes: [knoten('bgGradient'), knoten('bgGradient')] },
    ],
  };
  assert.equal(kurzfassung(unentscheidbareKontraste(ergebnis)), '1 (pseudoContent 1)');
});

test('leeres oder fehlendes Ergebnis ergibt 0', () => {
  assert.equal(kurzfassung(unentscheidbareKontraste({ incomplete: [] })), '0');
  assert.equal(kurzfassung(unentscheidbareKontraste({})), '0');
  assert.equal(kurzfassung(unentscheidbareKontraste(null)), '0');
  assert.equal(unentscheidbareKontraste({ incomplete: [{ id: 'color-contrast' }] }).anzahl, 0);
});

test('ohne messageKey: unbekannt; späterer Check mit Grund gewinnt', () => {
  assert.equal(grundVon({ any: [] }), GRUND_UNBEKANNT);
  assert.equal(grundVon({}), GRUND_UNBEKANNT);
  assert.equal(grundVon({ any: [{ data: null }, { data: { messageKey: '' } }] }), GRUND_UNBEKANNT);
  assert.equal(grundVon({ any: [{ data: {} }, { data: { messageKey: 'bgImage' } }] }), 'bgImage');
});

test('Beispiele je Grund begrenzt, Shadow-DOM-Ziel lesbar', () => {
  const ergebnis = {
    incomplete: [{
      id: 'color-contrast',
      nodes: [
        { target: [['cw-karte', '.titel']], any: [{ data: { messageKey: 'bgGradient' } }] },
        knoten('bgGradient', 'h1'), knoten('bgGradient', 'h2'), knoten('bgGradient', 'h3'),
      ],
    }],
  };
  const [eintrag] = unentscheidbareKontraste(ergebnis).jeGrund;
  assert.equal(eintrag.anzahl, 4);
  assert.equal(eintrag.beispiele.length, BEISPIELE_JE_GRUND);
  assert.deepEqual(eintrag.beispiele, ['cw-karte >>> .titel', 'h1']);
});

test('Verstöße fließen nicht in die Zählung ein', () => {
  const ergebnis = {
    violations: [{ id: 'color-contrast', nodes: [knoten('fgOnShadowColor'), knoten('fgOnShadowColor')] }],
    incomplete: [],
  };
  assert.equal(unentscheidbareKontraste(ergebnis).anzahl, 0);
});

test('Review #327: Frame-Stufen getrennt, Shadow-DOM im Frame lesbar', () => {
  assert.equal(selektor({ target: ['iframe.karte', 'p'] }), 'iframe.karte → p');
  assert.equal(selektor({ target: ['iframe.buchung', ['cw-widget', '.preis']] }), 'iframe.buchung → cw-widget >>> .preis');
  assert.equal(selektor({ target: ['main p'] }), 'main p');
  assert.equal(selektor({}), '');
});

test('Review #327: Zeile für die Schritt-Zusammenfassung, je Zeile vollständig, Emojis als Zusatz', () => {
  const befund = unentscheidbareKontraste({ incomplete: [{ id: 'color-contrast', nodes: [knoten('nonBmp'), knoten('nonBmp'), knoten('bgGradient')] }] });
  const zeile = zusammenfassungsZeile('mobile', '/leistungen/', befund);
  assert.equal(zeile, '- ⚠️ Kontrast für axe unentscheidbar · mobile · `/leistungen/`: 1 (bgGradient 1) · dazu 2 Emoji (nonBmp)\n');
  assert.equal(zeile.split('\n').length, 2, 'genau ein Zeilenende, damit parallele Worker keine Zeilen zerreißen');
  // Annotation und Log behalten die volle Zahl.
  assert.equal(kurzfassung(befund), '3 (nonBmp 2, bgGradient 1)');
});

test('Review 2 von #327, Befund 4: reine Emoji-Seite ergibt keine Zeile, ohne Emojis kein Zusatz', () => {
  const nurEmoji = unentscheidbareKontraste({ incomplete: [{ id: 'color-contrast', nodes: Array.from({ length: 12 }, () => knoten('nonBmp')) }] });
  assert.equal(nurEmoji.anzahl, 12, 'Vorbedingung: gezählt wird trotzdem');
  assert.equal(zusammenfassungsZeile('tablet', '/', nurEmoji), '');
  const ohneEmoji = unentscheidbareKontraste({ incomplete: [{ id: 'color-contrast', nodes: [knoten('pseudoContent'), knoten('bgOverlap')] }] });
  assert.equal(zusammenfassungsZeile('tablet', '/', ohneEmoji), '- ⚠️ Kontrast für axe unentscheidbar · tablet · `/`: 2 (bgOverlap 1, pseudoContent 1)\n');
  assert.deepEqual([...IMMER_UNENTSCHEIDBAR], ['nonBmp']);
});

test('Review 2 von #327, Befund 1: zumErstenMal ist je Schlüssel genau einmal wahr', () => {
  const ordner = mkdtempSync(join(tmpdir(), 'kontrast-zusammenfassung-'));
  try {
    assert.equal(zumErstenMal(join(ordner, 'neu', 'tief'), 'mobile /galerie/'), true, 'erster Versuch, der ankommt, auch wenn der Ordner fehlt');
    assert.equal(zumErstenMal(join(ordner, 'neu', 'tief'), 'mobile /galerie/'), false, 'Wiederholung: keine zweite Zeile');
    assert.equal(zumErstenMal(join(ordner, 'neu', 'tief'), 'tablet /galerie/'), true, 'anderes Projekt zählt für sich');
    assert.equal(zumErstenMal(join(ordner, 'neu', 'tief'), 'mobile /galerie/2/'), true, 'andere Seite zählt für sich');
  } finally {
    rmSync(ordner, { recursive: true, force: true });
  }
});
