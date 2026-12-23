// @ts-check
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, cpSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { einordnen, funde, pruefe } from './gestaltung-bausteine.mjs';

test('Repo: Bestand stimmt genau (kein neues eigenes Maß, keine veraltete Zahl)', () => {
  const r = pruefe();
  assert.ok(r.geprueft > 50, `nur ${r.geprueft} Dateien gelesen`);
  assert.deepEqual(r.zuViel.map((z) => `${z.schluessel}: ${z.ist} statt ${z.erlaubt}`), []);
  assert.deepEqual(r.zuHoch.map((z) => `${z.schluessel}: ${z.ist} statt ${z.erlaubt} (node scripts/gestaltung-bausteine.mjs --senken)`), []);
});

test('Sabotage: ein neues Maß in einem echten Block wird rot, ein entferntes verlangt das Nachziehen', () => {
  const ordner = mkdtempSync(join(tmpdir(), 'gestaltung-'));
  cpSync('src', join(ordner, 'src'), { recursive: true });
  const datei = join(ordner, 'src/components/blocks/LeistungenSection.astro');
  const alt = readFileSync(datei, 'utf8');
  const bestand = JSON.parse(readFileSync('scripts/gestaltung-bestand.json', 'utf8'));
  assert.equal(pruefe(ordner, bestand).zuViel.length, 0);
  writeFileSync(datei, alt.replace('</style>', '.neu-card { border-radius: 17px; }\n</style>'));
  assert.deepEqual(pruefe(ordner, bestand).zuViel.map((z) => z.schluessel), ['src/components/blocks/LeistungenSection.astro|rundung']);
  writeFileSync(datei, alt.replace(/<style[\s\S]*<\/style>/, ''));
  assert.ok(pruefe(ordner, bestand).zuHoch.length > 0);
});

const D = (/** @type {string} */ selektor, /** @type {string} */ eigenschaft, /** @type {string} */ wert) => einordnen({ selektor, eigenschaft, wert });
test('meldet je Typ', () => {
  assert.equal(D('.x', 'border-radius', '1rem'), 'rundung');
  assert.equal(D('.x', 'border-radius', 'var(--radius-xl, 1rem)'), 'rundung');
  assert.equal(D('.usp-card', 'padding', '2rem'), 'karte');
  assert.equal(D('.raster .usp-card:hover', 'padding-left', '20px'), 'karte');
  assert.equal(D('.paket-cta', 'padding', '0.875rem 1.5rem'), 'knopf');
  assert.equal(D('.vorteil-card h3', 'font-size', '1rem'), 'titel');
  assert.equal(D('.stats-section', 'padding', '4rem 0'), 'abschnitt');
  assert.equal(D('.x', 'padding-block', 'clamp(3rem, 6vw, 5rem)'), 'abschnitt');
  assert.equal(D('.usp-card:hover', 'transform', 'translateY(-2px)'), 'hover');
  assert.equal(D('@media (hover: hover) .usp-card:hover', 'transform', 'scale(1.02)'), 'hover');
});
test('schweigt bei Tokens und Formen', () => {
  for (const [s, e, w] of [
    ['.x', 'border-radius', 'var(--ecke)'], ['.x', 'border-radius', 'var(--knopf-ecke, 0.5rem)'], ['.x', 'border-radius', '50%'],
    ['.x', 'border-radius', '9999px'], ['.x', 'border-radius', '0'], ['.usp-card', 'padding', 'var(--karte-innen, 1.5rem)'],
    ['.x h3', 'font-size', 'var(--h3-size)'], ['.x', 'padding', '1rem 4rem'], ['.x', 'padding-block', 'var(--abschnitt)'],
    ['.x:hover', 'transform', 'none'], ['.x', 'transform', 'translateY(-2px)'],
  ]) assert.equal(D(s, e, w), null, `${s} { ${e}: ${w} }`);
});
test('Kommentare zählen nicht', () => {
  assert.equal(funde('<style>/* .a { border-radius: 1rem; } */ .b { color: red; }</style>', 'x.astro').length, 0);
});
