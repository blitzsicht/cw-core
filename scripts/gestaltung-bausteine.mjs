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
 * BESTAND: gestaltung-bestand.json nennt je Datei und Typ die erlaubte Zahl und den Grund. Mehr ist rot, weniger auch: Dann
 * ist die Zahl nachzuziehen, sonst könnte dieselbe Datei wieder zunehmen. Ein Eintrag ohne Grund ist rot.
 *
 *   node scripts/gestaltung-bausteine.mjs             Abweichungen vom Bestand; Exit 1, wenn es welche gibt
 *   node scripts/gestaltung-bausteine.mjs --alle      jeden Fund mit Selektor und Wert
 *   node scripts/gestaltung-bausteine.mjs --senken    Bestand auf den kleineren Stand nachziehen (erhöht nie)
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { istDirektAufruf } from './lib/direkt-aufruf.mjs';
import { deklarationen, ohneVar } from './lib/css-deklarationen.mjs';

const WURZEL = join(dirname(fileURLToPath(import.meta.url)), '..');
const BESTAND = join(WURZEL, 'scripts', 'gestaltung-bestand.json');

/** @typedef {'rundung' | 'karte' | 'knopf' | 'titel' | 'h2' | 'kopf' | 'abschnitt' | 'hover'} Typ */
/** @typedef {Record<string, { anzahl: number, grund: string }>} Bestand */
/** @typedef {{ typ: Typ, selektor: string, eigenschaft: string, wert: string }} Fund */

const LAENGE = /\d(?:rem|em|px|vw|vh|ch)\b/;
const KARTE = /[.-](?:[\w-]*(?:card|karte|kachel|tile|box|item))$/i;
const KNOPF = /(?:\bbutton|\.[\w-]*(?:btn|button|knopf|cta)(?:-(?:primary|secondary|outline|accent))?)$/i;
const KOPF = /\.[\w-]*(?:header|head|kopf|intro|sub|subheading)$/i;
const TITEL = /(?:\bh3|\.[\w-]*(?:card|karte|tile|item)[\w-]*(?:title|titel))$/i;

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
  const enden = selektor.replace(/@[^.#a-z]*\([^)]*\)/g, '').split(',').map((s) => s.trim().replace(/::?[\w-]+(?:\([^)]*\))?/g, '').split(/[\s>+~]+/).pop() || '');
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
    const typ = einordnen(d, h3Klassen, h2Klassen);
    return typ ? [{ typ, ...d }] : [];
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
  const zuViel = Object.entries(je).filter(([k, v]) => v.length > (bestand[k]?.anzahl ?? 0)).map(([k, v]) => ({ schluessel: k, ist: v.length, erlaubt: bestand[k]?.anzahl ?? 0, funde: v }));
  const zuHoch = Object.entries(bestand).filter(([k, b]) => (je[k]?.length ?? 0) < b.anzahl).map(([k, { anzahl: n }]) => ({ schluessel: k, ist: je[k]?.length ?? 0, erlaubt: n }));
  const ohneGrund = Object.entries(bestand).filter(([, b]) => !b.grund?.trim()).map(([k]) => k);
  return { geprueft: dateien.length, gesamt: Object.values(je).reduce((n, v) => n + v.length, 0), je, zuViel, zuHoch, ohneGrund };
}

if (istDirektAufruf(import.meta.url)) {
  const bestand = /** @type {Bestand} */ (JSON.parse(readFileSync(BESTAND, 'utf8')));
  const r = pruefe(WURZEL, bestand);
  if (process.argv.includes('--alle')) for (const [k, v] of Object.entries(r.je)) for (const f of v) console.log(`${k}  ${f.selektor} { ${f.eigenschaft}: ${f.wert} }`);
  for (const z of r.zuViel) {
    console.log(`eigenes Maß: ${z.schluessel} ${z.ist} Funde, erlaubt ${z.erlaubt}`);
    for (const f of z.funde) console.log(`    ${f.selektor} { ${f.eigenschaft}: ${f.wert} }`);
  }
  if (process.argv.includes('--senken')) {
    for (const z of r.zuHoch) { if (z.ist) bestand[z.schluessel].anzahl = z.ist; else delete bestand[z.schluessel]; }
    writeFileSync(BESTAND, `${JSON.stringify(bestand, null, 2)}\n`);
    r.zuHoch.length = 0;
  }
  for (const z of r.zuHoch) console.log(`Bestand zu hoch: ${z.schluessel} ${z.ist} Funde, Liste sagt ${z.erlaubt} (mit --senken nachziehen)`);
  for (const k of r.ohneGrund) console.log(`Ausnahme ohne Grund: ${k}`);
  console.log(`${r.geprueft} Dateien, ${r.gesamt} begründete Ausnahmen, ${r.zuViel.length} Stellen darüber`);
  process.exit(r.zuViel.length + r.zuHoch.length + r.ohneGrund.length ? 1 : 0);
}
