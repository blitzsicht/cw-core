/**
 * Setzt eine Seite `--color-accent-btn-text`, gilt die Farbe für jeden Hauptknopf auf Akzentfläche.
 *
 * Bis 24.12.2026 ignorierte `PageHero` das Token und nahm `--color-primary(-dark)`: Auf einer Seite mit gesetztem
 * Token stand der Kopfknopf dadurch bei 4,18:1 statt der geforderten 4,5:1, `.btn-accent` daneben war in Ordnung.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const ORDNER = new URL('../src/components/blocks/', import.meta.url);
const ohneKommentare = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');

/** Regeln eines Hauptknopfs mit Akzentfläche, deren Schriftfarbe das Token nicht liest. */
export function ohneToken(quelle) {
  const treffer = [];
  let gesehen = 0;
  for (const block of quelle.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) {
    for (const [, selektor, regel] of ohneKommentare(block[1]).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (!/(?:btn|button|cta)[\w-]*primary/i.test(selektor)) continue;
      if (!/background(?:-color)?:\s*var\(--color-accent\b/.test(regel)) continue;
      const farbe = regel.match(/(?:^|[;\s])color:\s*([^;]+)/)?.[1];
      if (!farbe) continue;
      gesehen += 1;
      if (!farbe.includes('--color-accent-btn-text')) treffer.push(`${selektor.trim()}: ${farbe.trim()}`);
    }
  }
  return { gesehen, treffer };
}

test('jeder Hauptknopf auf Akzentfläche liest --color-accent-btn-text', () => {
  let gesehen = 0;
  const treffer = [];
  for (const datei of readdirSync(ORDNER).filter((d) => d.endsWith('.astro'))) {
    const r = ohneToken(readFileSync(new URL(datei, ORDNER), 'utf8'));
    gesehen += r.gesehen;
    treffer.push(...r.treffer.map((t) => `${datei} ${t}`));
  }
  assert.ok(gesehen >= 2, `nur ${gesehen} Knopfregeln gefunden, der Test misst nichts mehr`);
  assert.deepEqual(treffer, []);
});

test('Gegenprobe: der alte Wert aus PageHero wird gemeldet', () => {
  const alt = '<style>.ph-btn-primary { background: var(--color-accent); color: var(--color-primary-dark, var(--color-primary)); }</style>';
  assert.equal(ohneToken(alt).treffer.length, 1);
});

/** Hintergründe beim Überfahren aus `--color-accent-hover`, die ohne das Token nichts ändern oder ungültig (durchsichtig) sind. */
export function hoverOhneReaktion(css) {
  const werte = [...ohneKommentare(css).matchAll(/:hover[^{}]*\{[^{}]*?background(?:-color)?:\s*(var\(--color-accent-hover[^;}]*)/g)].map((m) => m[1].trim());
  return { gesehen: werte.length, treffer: werte.filter((w) => !/^var\(--color-accent-hover,\s*color-mix\(/.test(w)) };
}

test('Akzentknöpfe reagieren beim Überfahren auch ohne --color-accent-hover', () => {
  const dateien = readdirSync(ORDNER).filter((d) => d.endsWith('.astro')).map((d) => new URL(d, ORDNER));
  dateien.push(new URL('../src/styles/tokens-base.css', import.meta.url), new URL('../src/templates/leistung-page.astro.template', import.meta.url));
  let gesehen = 0;
  const treffer = [];
  for (const datei of dateien) {
    const r = hoverOhneReaktion(readFileSync(datei, 'utf8'));
    gesehen += r.gesehen;
    treffer.push(...r.treffer.map((t) => `${datei.pathname.split('/').pop()}: ${t}`));
  }
  assert.ok(gesehen >= 10, `nur ${gesehen} Regeln gefunden, der Test misst nichts mehr`);
  assert.deepEqual(treffer, []);
});

test('Gegenprobe: Ruhefarbe als Ersatzwert und fehlender Ersatzwert werden gemeldet', () => {
  assert.equal(hoverOhneReaktion('.a:hover { background: var(--color-accent-hover, var(--color-accent)); }').treffer.length, 1);
  assert.equal(hoverOhneReaktion('.a:hover { background: var(--color-accent-hover); }').treffer.length, 1);
});
