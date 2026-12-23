// @ts-check
/**
 * Eigene Gestaltungsmaße in cw-core-Bausteinen finden — der statische Wächter zu checks/gestaltung-regeln.mjs.
 *
 * ANLASS (Operator 23.12.2026): Jeder Block bringt eigene Rundungen, Innenabstände und Reaktionen beim Überfahren mit.
 * Zwei Blöcke auf einer Seite sehen deshalb verschieden aus, ohne dass der Kunde etwas dafür getan hat.
 * Warum statisch: Die Browserregel sieht nur Blöcke, die auf einer gebauten Seite stehen. Hier wird jede Datei gelesen.
 *
 * Gemeldet wird je Baustein:
 *   rundung    border-radius, der nicht aus --ecke oder --knopf-ecke kommt (0, 50 % und Pillen sind Formen, keine Ecken)
 *   karte      fester Innenabstand an einer Karte
 *   knopf      fester Innenabstand oder feste Schrift an einem Knopf
 *   titel      feste Schriftgröße an einer H3 oder einem Kartentitel
 *   h2         feste Schriftgröße an einer H2
 *   kopf       fester Abstand ab 1,25rem unter einer H2 oder ihrem Kopf
 *   abschnitt  fester senkrechter Innenabstand ab 3rem
 *   hover      Bewegung beim Überfahren (transform, translate, scale, rotate)
 * Karte, Knopf und Titel erkennt der Wächter am Klassennamen. Ein Block mit ungewöhnlichen Namen rutscht durch; dafür
 * gibt es die Browserregel.
 *
 * BESTAND: gestaltung-bestand.json nennt je Datei und Typ jede erlaubte Stelle mit Wert und den Grund. Eine Stelle, die dort
 * nicht steht, ist rot, auch wenn eine andere dafür wegfiel. Eine Stelle, die es nicht mehr gibt, auch: Dann ist der Bestand
 * nachzuziehen. Ein Eintrag ohne Grund ist rot.
 *
 *   node scripts/gestaltung-bausteine.mjs             Abweichungen vom Bestand; Exit 1, wenn es welche gibt
 *   node scripts/gestaltung-bausteine.mjs --alle      jeden Fund mit Selektor und Wert
 *   node scripts/gestaltung-bausteine.mjs --senken    verschwundene Stellen aus dem Bestand streichen (nimmt nie neue auf)
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { istDirektAufruf } from './lib/direkt-aufruf.mjs';
import { deklarationen, ohneVar } from './lib/css-deklarationen.mjs';

const WURZEL = join(dirname(fileURLToPath(import.meta.url)), '..');
const BESTAND = join(WURZEL, 'scripts', 'gestaltung-bestand.json');

/** @typedef {'rundung' | 'karte' | 'knopf' | 'titel' | 'h2' | 'kopf' | 'abschnitt' | 'hover'} Typ */
/** @typedef {Record<string, { stellen: string[], grund: string }>} Bestand */
/** @typedef {{ typ: Typ, selektor: string, eigenschaft: string, wert: string }} Fund */

const LAENGE = /\d(?:rem|em|px|vw|vh|ch)\b/;
const KARTE = /[.-](?:[\w-]*(?:card|karte|kachel|tile|box|item))$/i;
const KNOPF = /(?:\bbutton|\.[\w-]*(?:btn|button|knopf|cta)(?:-(?:primary|secondary|outline|accent))?)$/i;
const KOPF = /\.[\w-]*(?:header|head|kopf|intro|sub|subheading)$/i;
const TITEL = /(?:\bh3|\.[\w-]*(?:card|karte|tile|item)[\w-]*(?:title|titel))$/i;

/** So steht ein Fund im Bestand. @param {Fund} f */
const stelle = (f) => `${f.selektor} { ${f.eigenschaft}: ${f.wert} }`;
/** Was in `a` steht und in `b` fehlt; doppelte zählen einzeln. @param {string[]} a @param {string[]} b */
const ohne = (a, b) => { const rest = [...b]; return a.filter((x) => { const i = rest.indexOf(x); if (i >= 0) rest.splice(i, 1); return i < 0; }); };

/** Größte feste Länge eines Werts in rem. @param {string} wert */
const groessteRem = (wert) => Math.max(0, ...[...ohneVar(wert).matchAll(/(\d*\.?\d+)(rem|px)\b/g)].map((m) => (m[2] === 'px' ? Number(m[1]) / 16 : Number(m[1]))));

/** @param {{ selektor: string, eigenschaft: string, wert: string }} d @param {ReadonlySet<string>} [h3Klassen] @param {ReadonlySet<string>} [h2Klassen] @returns {Typ | null} */
export function einordnen({ selektor, eigenschaft, wert }, h3Klassen = new Set(), h2Klassen = new Set()) {
  const w = wert.replace(/!important/, '').trim();
  if (/^border(-[a-z]+)*-radius$/.test(eigenschaft)) {
    if (/^(?:0|0px|50%|100%|inherit|(?:99+|100)(?:px|rem)|100vmax)$/.test(w) || /var\(--(?:knopf-)?ecke\b/.test(w)) return null;
    return 'rundung';
  }
  if (/:hover/.test(selektor) && /^(?:transform|translate|scale|rotate)$/.test(eigenschaft) && !/^(?:none|0|1)$/.test(w)) return 'hover';
  // Letzter Teil jeder Selektorliste, ohne Zustände: „.a .leistung-card:hover, .b“ → .leistung-card, .b
  const enden = selektor.split(',').map((s) => s.trim().replace(/::?[\w-]+(?:\([^)]*\))?/g, '').split(/[\s>+~]+/).pop() || '');
  const passt = (/** @type {RegExp} */ re) => enden.some((e) => re.test(e));
  const fest = LAENGE.test(ohneVar(w));
  if (!fest) return null;
  const traegt = (/** @type {ReadonlySet<string>} */ klassen) => enden.some((e) => (e.match(/[\w-]+/g) ?? []).some((k) => klassen.has(k)));
  if (eigenschaft === 'font-size' && (passt(TITEL) || traegt(h3Klassen))) return 'titel';
  const h2 = passt(/(?:^|[^\w-])h2$/) || traegt(h2Klassen);
  if (eigenschaft === 'font-size' && h2) return 'h2';
  if (/^margin(?:-bottom|-block-end)?$/.test(eigenschaft) && (h2 || passt(KOPF))) {
    const teile = w.split(/\s+(?![^(]*\))/);
    if (groessteRem(teile[2] ?? teile[0]) >= 1.25) return 'kopf';
  }
  // Knopf mit Rand: Der Rand geht vom Innenabstand ab, damit er so hoch ist wie der gefüllte.
  if (/^calc\(var\(--knopf-hoch\) - [12]px\)$/.test(w)) return null;
  if (passt(KNOPF) && (/^padding/.test(eigenschaft) || eigenschaft === 'font-size')) return 'knopf';
  if (/^padding/.test(eigenschaft)) {
    if (passt(KARTE)) return 'karte';
    const senkrecht = /^padding(?:-block(?:-start|-end)?|-top|-bottom)?$/.test(eigenschaft);
    const teil = eigenschaft === 'padding' ? w.split(/\s+(?![^(]*\))/).filter((_, i) => i % 2 === 0).join(' ') : w;
    if (senkrecht && groessteRem(teil) >= 3) return 'abschnitt';
  }
  return null;
}

/** @param {string} inhalt @param {string} datei @returns {Fund[]} */
export function funde(inhalt, datei) {
  const css = datei.endsWith('.css') ? [inhalt] : [...inhalt.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]);
  // Eine H3 heißt im Block oft .usp-title oder .paket-name. Maßgeblich ist, was im Markup auf ihr steht, auch bei wechselndem Tag.
  const tags = new Set(['h3', ...[...inhalt.matchAll(/const (\w+) = [^;\n]*['"]h3['"]/g)].map((m) => m[1])]);
  const klassenAuf = (/** @type {Set<string>} */ namen) => new Set([...inhalt.matchAll(/<(\w+)\b[^>]*?\sclass="([^"]+)"/g)].filter((m) => namen.has(m[1])).flatMap((m) => m[2].split(/\s+/)));
  const h3Klassen = klassenAuf(tags);
  const h2Klassen = klassenAuf(new Set(['h2']));
  return css.flatMap(deklarationen).flatMap((d) => {
    const typ = einordnen({ ...d, selektor: d.regel }, h3Klassen, h2Klassen);
    return typ ? [{ typ, selektor: d.selektor, eigenschaft: d.eigenschaft, wert: d.wert }] : [];
  });
}

/**
 * @param {string} [wurzel] @param {Bestand} [bestand]
 */
export function pruefe(wurzel = WURZEL, bestand = JSON.parse(readFileSync(BESTAND, 'utf8'))) {
  const dateien = ['src/components', 'src/layouts', 'src/styles'].flatMap((o) =>
    readdirSync(join(wurzel, o), { recursive: true, encoding: 'utf8' }).filter((n) => /\.(astro|css)$/.test(n)).map((n) => `${o}/${n}`)).sort();
  /** @type {Record<string, Fund[]>} */
  const je = {};
  for (const d of dateien) for (const f of funde(readFileSync(join(wurzel, d), 'utf8'), d)) (je[`${d}|${f.typ}`] ??= []).push(f);
  const zuViel = Object.entries(je).map(([k, v]) => ({ schluessel: k, stellen: ohne(v.map(stelle), bestand[k]?.stellen ?? []) })).filter((z) => z.stellen.length);
  const zuHoch = Object.entries(bestand).map(([k, b]) => ({ schluessel: k, stellen: ohne(b.stellen, (je[k] ?? []).map(stelle)) })).filter((z) => z.stellen.length);
  const ohneGrund = Object.entries(bestand).filter(([, b]) => !b.grund?.trim()).map(([k]) => k);
  return { geprueft: dateien.length, gesamt: Object.values(je).reduce((n, v) => n + v.length, 0), je, zuViel, zuHoch, ohneGrund };
}

if (istDirektAufruf(import.meta.url)) {
  const bestand = /** @type {Bestand} */ (JSON.parse(readFileSync(BESTAND, 'utf8')));
  const r = pruefe(WURZEL, bestand);
  if (process.argv.includes('--alle')) for (const [k, v] of Object.entries(r.je)) for (const f of v) console.log(`${k}  ${stelle(f)}`);
  for (const z of r.zuViel) console.log([`eigenes Maß, nicht im Bestand: ${z.schluessel}`, ...z.stellen].join('\n    '));
  if (process.argv.includes('--senken')) {
    for (const z of r.zuHoch) {
      const b = bestand[z.schluessel];
      b.stellen = ohne(b.stellen, z.stellen);
      if (!b.stellen.length) delete bestand[z.schluessel];
    }
    writeFileSync(BESTAND, `${JSON.stringify(bestand, null, 2)}\n`);
    r.zuHoch.length = 0;
  }
  for (const z of r.zuHoch) console.log([`Bestand veraltet: ${z.schluessel} (mit --senken nachziehen)`, ...z.stellen].join('\n    '));
  for (const k of r.ohneGrund) console.log(`Ausnahme ohne Grund: ${k}`);
  console.log(`${r.geprueft} Dateien, ${r.gesamt} Funde, ${r.zuViel.reduce((n, z) => n + z.stellen.length, 0)} nicht im Bestand`);
  process.exit(r.zuViel.length + r.zuHoch.length + r.ohneGrund.length ? 1 : 0);
}
