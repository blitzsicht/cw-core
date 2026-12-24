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
  assert.deepEqual(r.zuViel, []);
  assert.deepEqual(r.zuHoch, [], 'node scripts/gestaltung-bausteine.mjs --senken');
  assert.deepEqual(r.ohneGrund, []);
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
  // Tausch: ein bekanntes Maß weg, ein neues dazu. Die Zahl bleibt gleich, gemeldet wird trotzdem beides.
  const usp = join(ordner, 'src/components/blocks/CTAHeroBlock.astro');
  const uspAlt = readFileSync(usp, 'utf8');
  const bekannt = pruefe(ordner, bestand).je['src/components/blocks/CTAHeroBlock.astro|kopf'][0];
  const zeile = `${bekannt.eigenschaft}: ${bekannt.wert};`;
  assert.ok(uspAlt.includes(zeile));
  writeFileSync(usp, uspAlt.replace(zeile, 'margin-bottom: 9rem;'));
  const tausch = pruefe(ordner, bestand);
  assert.ok(tausch.zuViel.some((z) => z.schluessel.endsWith('CTAHeroBlock.astro|kopf')));
  assert.ok(tausch.zuHoch.some((z) => z.schluessel.endsWith('CTAHeroBlock.astro|kopf')));
  writeFileSync(usp, uspAlt);
  const hero = join(ordner, 'src/components/blocks/HeroVideo.astro');
  writeFileSync(hero, readFileSync(hero, 'utf8').replace(/<style[\s\S]*<\/style>/, ''));
  assert.ok(pruefe(ordner, bestand).zuHoch.length > 0);
  const [erster] = Object.keys(bestand);
  assert.deepEqual(pruefe(ordner, { ...bestand, [erster]: { ...bestand[erster], grund: ' ' } }).ohneGrund, [erster]);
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
    ['.cta-outline', 'padding-block', 'calc(var(--knopf-hoch) - 2px)'], ['.x:hover', 'transform', 'none'], ['.x', 'transform', 'translateY(-2px)'],
  ]) assert.equal(D(s, e, w), null, `${s} { ${e}: ${w} }`);
});
test('Titelgröße über die Klasse, die im Markup auf der H3 steht', () => {
  const block = (/** @type {string} */ tag, /** @type {string} */ kopf = '') => funde(`---\n${kopf}\n---\n<${tag} class="paket-name">x</${tag}><style>.paket-name { font-size: 1.75rem; }</style>`, 'x.astro').map((f) => f.typ);
  assert.deepEqual(block('h3'), ['titel']);
  assert.deepEqual(block('TitleTag', "const TitleTag = heading ? 'h3' : 'p';"), ['titel']);
  assert.deepEqual(block('p'), []);
  assert.deepEqual(block('h2'), ['h2']);
});
test('H2-Größe und Abstand unter dem Abschnittskopf', () => {
  assert.equal(D('.usp-header h2', 'font-size', '1.75rem'), 'h2');
  assert.equal(D('.usp-header h2', 'font-size', 'var(--h2-size)'), null);
  assert.equal(D('.section-header', 'margin-bottom', '3rem'), 'kopf');
  assert.equal(D('.link-grid-intro', 'margin', '0 auto 2.5rem'), 'kopf');
  assert.equal(D('.section-header', 'margin-bottom', 'var(--kopf-abstand)'), null);
  assert.equal(D('.usp-header h2', 'margin', '0 0 0.75rem'), null);
});
test('verschachtelte @-Regeln und & verdecken den Baustein nicht', () => {
  const typen = (/** @type {string} */ css) => funde(css, 'x.css').map((f) => f.typ);
  assert.deepEqual(typen('.usp-card { @media (min-width: 640px) { padding: 2rem; } }'), ['karte']);
  assert.deepEqual(typen('.paket-cta { @media (min-width: 40.5rem) and (hover: hover) { font-size: 1.2rem; } }'), ['knopf']);
  assert.deepEqual(typen('.x { @container karte (min-width: 20rem) { h3 { font-size: 2rem; } } }'), ['titel']);
  assert.deepEqual(typen('.usp-card { &:hover { padding: 2rem; } }'), ['karte']);
  assert.deepEqual(typen('@media (hover:hover) { .x { transform: scale(1.1); } }'), []);
});
test('Kommentare zählen nicht', () => {
  assert.equal(funde('<style>/* .a { border-radius: 1rem; } */ .b { color: red; }</style>', 'x.astro').length, 0);
});
