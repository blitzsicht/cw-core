// @ts-check
// Bindet scripts/textbreite-bausteine.mjs an `pnpm test` (läuft in der CI, lint:css nicht).
// Jede Probe kann rot werden: Die Erkennung wird an eingeschmuggelten Grenzen geprüft, bevor das Repo-Ergebnis
// etwas zählt. Gegenprobe am Stand v0.200.0 (54a7566c, 10.12.2026): 43 feste Grenzen ohne Ausnahme, 9 Marker
// fehlten; nach der Umstellung 0.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pruefe, festeGrenzen, istFesteGrenze, maxWidthDeklarationen, hatMarker, AUSNAHMEN } from './textbreite-bausteine.mjs';

test('Erkennung: feste Längen sind Grenzen, Tokens und relative Werte nicht', () => {
  for (const w of ['42rem', '60ch', '640px', '2.5em', 'min(42rem, 100%)', '42rem !important', 'calc(40rem - 2px)']) assert.ok(istFesteGrenze(w), w);
  for (const w of ['none', '100%', 'var(--text-max, none)', 'var(--container-max, 72rem)', 'var(--lead-max, var(--text-max, none))', 'calc(100% - 2rem)', 'calc(var(--container-max, 72rem) - 3rem)']) {
    assert.ok(!istFesteGrenze(w), w);
  }
});

test('Erkennung: Selektor, @media und Kommentare', () => {
  const d = maxWidthDeklarationen(`
    /* .alt { max-width: 10rem } */
    .a { color: red; max-width: 42rem; }
    @media (max-width: 900px) { .b { max-width: 480px } }
    .c :global(.d) { max-width: var(--text-max, none); }`);
  assert.deepEqual(d, [
    { selektor: '.a', wert: '42rem' },
    { selektor: '@media (max-width: 900px) .b', wert: '480px' },
    { selektor: '.c :global(.d)', wert: 'var(--text-max, none)' },
  ]);
});

test('Gegenprobe: ein eingeschmuggelter Baustein mit max-width 42rem wird gemeldet (style-Block und style-Attribut)', () => {
  const astro = `---\n---\n<section class="neu"><p class="neu-intro" style="max-width: 36rem">x</p></section>\n<style>\n  .neu-intro { max-width: 42rem; margin-inline: auto; }\n</style>\n`;
  const g = festeGrenzen(astro, 'src/components/blocks/Neu.astro');
  assert.deepEqual(g.map((x) => `${x.selektor} ${x.wert}`), ['.neu-intro 42rem', '[style] 36rem']);
});

test('Repo: keine feste Breitengrenze außerhalb der Ausnahmen, jede Ausnahme hat eine Fundstelle und ihren Marker', () => {
  const r = pruefe();
  // Zählwert statt bloßer Fehlerfreiheit: Fände der Gänger nichts, wäre „0 Befunde“ wertlos.
  assert.ok(r.geprueft > 90, `nur ${r.geprueft} Dateien gelesen`);
  assert.equal(r.deklarationen, AUSNAHMEN.length, 'jede gefundene feste Grenze ist genau eine Ausnahme');
  assert.deepEqual(r.befunde.map((b) => `${b.datei} ${b.selektor} ${b.wert}`), [],
    'Feste Lesebreite in einem Baustein. Text im Container läuft über die volle Containerbreite (docs/containerbreite.md):' +
    ' max-width: var(--text-max, none) nutzen oder, wenn bewusst schmal, in AUSNAHMEN mit Grund und data-zeilenlaenge.');
  assert.deepEqual(r.veraltet.map((a) => `${a.datei} ${a.selektor}`), [], 'Ausnahme ohne Fundstelle — Eintrag entfernen');
  assert.deepEqual(r.markerFehlt.map((a) => `${a.datei} ${a.grund}`), [], 'bewusst schmale Stelle ohne data-zeilenlaenge');
});

test('Marker zählt nur im Markup, nicht im Kommentar', () => {
  assert.ok(hatMarker('<div class="a" data-zeilenlaenge="formular">', 'formular'));
  assert.ok(hatMarker("<div data-zeilenlaenge={n === 1 ? 'einzelkarte' : undefined}>", 'einzelkarte'));
  assert.ok(!hatMarker('<div class="a">\n<style>/* bleibt schmal (data-zeilenlaenge="formular") */</style>', 'formular'));
  assert.ok(!hatMarker('<!-- data-zeilenlaenge="formular" --><div class="a">', 'formular'));
  assert.ok(!hatMarker('<div data-zeilenlaenge="karten">', 'formular'));
  assert.ok(!hatMarker("<p>{'formular'}</p>", 'formular'));
});

test('Gegenprobe je Marker-Ausnahme: ohne das Attribut fehlt der Marker', () => {
  const wurzel = join(import.meta.dirname, '..');
  const marker = AUSNAHMEN.filter((a) => a.klasse === 'marker');
  assert.ok(marker.length >= 9, `nur ${marker.length} Marker-Ausnahmen`);
  for (const a of marker) {
    const inhalt = readFileSync(join(wurzel, a.datei), 'utf8');
    assert.ok(hatMarker(inhalt, a.grund), `${a.datei}: Marker fehlt`);
    const ohne = inhalt.replace(/\s*data-zeilenlaenge=(?:"[^"]*"|\{[^}]*\})/g, '');
    assert.ok(!hatMarker(ohne, a.grund), `${a.datei}: Prüfung bleibt ohne Attribut grün`);
  }
});
