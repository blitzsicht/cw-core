// @ts-check
/**
 * Ortsseiten-Schutz: die Logik an erfundenen Seiten. Alle Betriebe und Texte sind ausgedacht,
 * die Orte sind Platznamen aus dem Alphabet.
 *
 * Lauf: `node --test src/integrations/ai-discovery/schwesterseiten-check.test.mjs`
 * Der Aufruf im echten Build-Hook steht in tests/ai-discovery/schwesterseiten-verdrahtung.test.js.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MIN_WOERTER, SCHWELLE, meldung, pruefeSchwesterseiten, wortfolgen } from './schwesterseiten-check.js';

const ORTE = ['adorf', 'bdorf', 'cdorf', 'ddorf', 'edorf', 'fdorf'];

/** Fließtext aus Kunstwörtern: gleicher Name, gleicher Text. @param {string} name @param {number} n */
const text = (name, n) => Array.from({ length: n }, (_, i) => `${name}${i}`).join(' ');

/**
 * Vorlage mit getauschtem Ortsnamen: 20 Sätze zu 15 Wörtern, in jedem dritten steht der Ort.
 * @param {string} leistung @param {string} ort
 */
const vorlage = (leistung, ort) => Array.from({ length: 20 }, (_, i) => text(`${leistung}s${i}w`, 14) + (i % 3 ? ' ende.' : ` ${ort}.`)).join(' ');

/** @param {string} pfad @param {string} inhalt @param {string} [kopf] */
const seite = (pfad, inhalt, kopf = '') => ({
  pfad,
  html: `<html><head>${kopf}</head><body><header>${text('menue', 300)}</header><main><h1>Titel</h1><p>${inhalt}</p></main><footer>${text('fuss', 300)}</footer></body></html>`,
});

test('Vorlage mit getauschtem Ortsnamen: eine Meldung mit allen Seiten', () => {
  const { geprueft, funde } = pruefeSchwesterseiten(ORTE.map((o) => seite(`/dach/${o}/`, vorlage('dach', o))));
  assert.equal(geprueft, 6);
  assert.equal(funde.length, 1);
  assert.equal(funde[0].ort, '/dach/');
  assert.equal(funde[0].seiten.length, 6);
  assert.ok(funde[0].mittel >= SCHWELLE && funde[0].bis >= funde[0].mittel && funde[0].mittel >= funde[0].von);
});

test('NEGATIV: Ortsseiten mit eigenem Text und gemeinsamen Bausteinen bleiben still', () => {
  const eigen = ORTE.map((o) => seite(`/dach/${o}/`, `${text(o, 260)} ${text('kontaktbaustein', 90)}`));
  assert.deepEqual(pruefeSchwesterseiten(eigen), { geprueft: 6, funde: [] });
});

test('NEGATIV: Kopf und Fuß zählen nicht, nur <main>', () => {
  const s = ORTE.map((o) => seite(`/dach/${o}/`, text(o, 200)));
  assert.equal(pruefeSchwesterseiten(s).funde.length, 0);
  // Gegenprobe: derselbe Kopf und Fuß IN <main> macht die Seiten gleich.
  const drin = s.map((x) => ({ ...x, html: x.html.replace(/<\/?main>/g, '').replace('<body>', '<body><main>').replace('</body>', '</main></body>') }));
  assert.equal(pruefeSchwesterseiten(drin).funde.length, 1);
});

test('dieselben Orte unter mehreren Leistungen: EINE Meldung über alle Ordner', () => {
  const s = ['dach', 'wand', 'boden'].flatMap((l) => ORTE.map((o) => seite(`/leistungen/${l}/${o}/`, vorlage(l, o))));
  const { funde } = pruefeSchwesterseiten(s);
  assert.equal(funde.length, 1);
  assert.equal(funde[0].ort, '/leistungen/…/');
  assert.equal(funde[0].serien, 3);
  assert.equal(funde[0].seiten.length, 18);
});

test('zwei Serien ohne gemeinsame Orte bleiben zwei Meldungen, die größere zuerst', () => {
  const s = [
    ...ORTE.slice(0, 3).map((o) => seite(`/dach/${o}/`, vorlage('dach', o))),
    ...['w1', 'w2', 'w3', 'w4'].map((o) => seite(`/wand/${o}/`, vorlage('wand', o))),
  ];
  assert.deepEqual(pruefeSchwesterseiten(s).funde.map((f) => [f.ort, f.seiten.length]), [['/wand/', 4], ['/dach/', 3]]);
});

test('gleicher Ort in mindestens drei Leistungen mit demselben Text wird erkannt, auch ohne Nachbarorte', () => {
  const s = ['dach', 'wand', 'boden'].map((l) => seite(`/leistungen/${l}/adorf/`, vorlage('gleich', l)));
  const { funde } = pruefeSchwesterseiten(s);
  assert.equal(funde.length, 1);
  assert.equal(funde[0].serien, 3);
});

test('direkt unter der Wurzel: nur die Serie, nicht Impressum und Kontakt daneben', () => {
  const s = [
    seite('/', vorlage('start', 'x')),
    seite('/impressum/', text('impressum', 300)),
    seite('/kontakt/', text('kontakt', 300)),
    ...ORTE.map((o) => seite(`/dach-${o}/`, vorlage('dach', o))),
  ];
  const { funde } = pruefeSchwesterseiten(s);
  assert.equal(funde.length, 1);
  assert.equal(funde[0].ort, '/');
  assert.deepEqual(funde[0].seiten, ORTE.map((o) => `/dach-${o}/`));
});

test('zwei gleiche Seiten sind noch keine Serie, drei schon', () => {
  const s = ORTE.map((o) => seite(`/dach/${o}/`, vorlage('dach', o)));
  assert.equal(pruefeSchwesterseiten(s.slice(0, 2)).funde.length, 0);
  assert.equal(pruefeSchwesterseiten(s.slice(0, 3)).funde.length, 1);
});

test('Kette ohne gemeinsamen Kern bleibt still, obwohl jedes Nachbarpaar über der Schwelle liegt', () => {
  // Seite 1 = A, Seite 2 = A+B, Seite 3 = B: Nachbarn 50 %, Seite 1 und 3 nichts, im Mittel 33 %.
  const [a, b] = [text('a', 200), text('b', 200)];
  const kette = [seite('/k/adorf/', a), seite('/k/bdorf/', `${a} ${b}`), seite('/k/cdorf/', b)];
  assert.deepEqual(pruefeSchwesterseiten(kette).funde, []);
  // Gegenprobe: teilen alle drei denselben Teil, ist es eine Serie.
  const serie = [seite('/k/adorf/', a), seite('/k/bdorf/', `${a} ${b}`), seite('/k/cdorf/', a)];
  assert.equal(pruefeSchwesterseiten(serie).funde.length, 1);
});

test('kurze Seiten und Seiten ohne <main> zählen nicht als geprüft', () => {
  assert.equal(wortfolgen(`<main>${text('w', MIN_WOERTER - 1)}</main>`), null);
  assert.equal(wortfolgen(`<main>${text('w', MIN_WOERTER)}</main>`)?.size, MIN_WOERTER - 4);
  assert.equal(wortfolgen(`<body>${text('w', 500)}</body>`), null);
  assert.deepEqual(pruefeSchwesterseiten(ORTE.map((o) => seite(`/dach/${o}/`, 'kurz'))), { geprueft: 0, funde: [] });
});

test('noindex: einzelne Seiten fallen heraus, eine ganz gesperrte Vorschau wird geprüft', () => {
  const zu = '<meta name="robots" content="noindex, nofollow">';
  const serie = ORTE.map((o) => seite(`/dach/${o}/`, vorlage('dach', o), zu));
  assert.equal(pruefeSchwesterseiten([seite('/', text('start', 200)), ...serie]).funde.length, 0);
  assert.equal(pruefeSchwesterseiten([seite('/', text('start', 200), zu), ...serie]).funde.length, 1);
});

test('Ausnahmen nehmen einen Ordner heraus, einen anderen nicht', () => {
  const s = ORTE.map((o) => seite(`/dach/${o}/index.html`, vorlage('dach', o)));
  assert.equal(pruefeSchwesterseiten(s, { ausnahmen: ['dach/'] }).funde.length, 0);
  assert.equal(pruefeSchwesterseiten(s, { ausnahmen: ['da/'] }).funde.length, 1);
});

test('Meldung nennt Ort, Zahl, Spitzenpaar und was zu tun ist', () => {
  const { funde } = pruefeSchwesterseiten(ORTE.map((o) => seite(`/dach/${o}/`, vorlage('dach', o))));
  const zeilen = meldung(funde[0]);
  assert.match(zeilen[0], /^Ortsseiten-Schutz: 6 fast gleiche Seiten unter \/dach\/, im Mittel \d+ % /);
  assert.match(zeilen[1], /\/dach\/[a-f]dorf\/ und \/dach\/[a-f]dorf\/ \(\d+ %\)/);
  assert.match(zeilen.join('\n'), /Was tun: .*301/);
  // Nur die erste Zeile ist eine Kopfzeile, der Rest ist eingerückt.
  assert.ok(zeilen.slice(1).every((z) => z.startsWith('  ')));
});

test('100 Seiten in einem Ordner bleiben unter zwei Sekunden', () => {
  const s = Array.from({ length: 100 }, (_, i) => seite(`/orte/o${i}/`, `${text('gemeinsam', 700)} ${text(`o${i}x`, 100)}`));
  const start = performance.now();
  assert.equal(pruefeSchwesterseiten(s).funde[0].seiten.length, 100);
  assert.ok(performance.now() - start < 2000);
});
