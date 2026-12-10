// @ts-check
/**
 * Feste Breitengrenzen in cw-core-Bausteinen finden — der statische Wächter zur Containerbreite.
 *
 * ANLASS (Operator 10.12.2026, Option 2): Inhalt im `.container` füllt dessen Inhaltsbreite, auf allen
 * Kundenseiten. Bis v0.200.0 setzten 30 Bausteine eigene Lesebreiten (CTA-Band 42rem, FAQ 48rem, …); auf siluri
 * endete das CTA-Band auf 93 von 95 Seiten bei 672 von 1152 px. v0.201.0 stellt sie auf Tokens mit Standard
 * `none` um. Dieser Wächter verhindert, dass ein neuer Baustein wieder `max-width: 42rem` mitbringt.
 *
 * Warum statisch: Die Layout-Regel `textbreite` (checks/layout-regeln.mjs) misst im Browser, sieht aber nur
 * Bausteine, die auf einer gebauten Seite stehen. Ein neuer Block erscheint dort erst, wenn ihn jemand einbaut.
 * Hier wird jede Datei gelesen. `pnpm lint:css` (stylelint) läuft in der CI nicht, `pnpm test` schon.
 *
 * Gemeldet wird jede `max-width` mit fester Länge (rem, em, ch, px, ex, vw), in `<style>` und in `style="…"`,
 * außer
 *   - der Wert steht in `var(…)` (Token mit Fallback, z. B. var(--text-max, none) oder var(--container-max, 72rem)),
 *   - `calc(100% - …)` oder `calc(var(…) - …)` (relativ zum Elternelement bzw. einem Token),
 *   - die Stelle steht in AUSNAHMEN (Datei + Selektor + Wert, mit Klasse und Grund).
 * Eine Ausnahme der Klasse `marker` verlangt zusätzlich `data-zeilenlaenge="<grund>"` in derselben Datei: Was cw-core
 * bewusst schmal hält, muss auch die Layout-Regel als bewusst erkennen.
 *
 *   node scripts/textbreite-bausteine.mjs        Befunde und veraltete Ausnahmen; Exit 1, wenn es welche gibt
 */

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { istDirektAufruf } from './lib/direkt-aufruf.mjs';

const WURZEL = join(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * Bleibende feste Grenzen. Klassen: container (Seitencontainer-Größe), medien (Bild, Video, Logo),
 * fusszeile (außerhalb von <main>), marker (bewusst schmal, mit data-zeilenlaenge). Inventar: docs/containerbreite.md.
 * @type {Array<{ datei: string, selektor: string, wert: string, klasse: 'container' | 'medien' | 'fusszeile' | 'marker', grund: string }>}
 */
export const AUSNAHMEN = [
  { datei: 'src/components/blocks/AddOnsSection.astro', selektor: '.addons-grid', wert: '72rem', klasse: 'container', grund: 'Raster in Seitencontainer-Breite' },
  { datei: 'src/components/blocks/BentoGrid.astro', selektor: '.bento-grid', wert: '72rem', klasse: 'container', grund: 'Raster in Seitencontainer-Breite' },
  { datei: 'src/components/blocks/PaketeSection.astro', selektor: '.pakete-grid', wert: '72rem', klasse: 'container', grund: 'Raster in Seitencontainer-Breite' },
  { datei: 'src/components/blocks/PriceList.astro', selektor: '.pricelist', wert: '72rem', klasse: 'container', grund: 'eigener Seitencontainer' },
  { datei: 'src/components/forms/BriefingForm.astro', selektor: '.cw-briefing-wrapper', wert: '78rem', klasse: 'container', grund: 'breiter als der Seitencontainer' },
  { datei: 'src/components/layout/DesignPreviewBanner.astro', selektor: '.cw-preview-banner__inner', wert: '72rem', klasse: 'container', grund: 'Leiste in Seitencontainer-Breite' },
  { datei: 'src/components/blocks/CTAHeroBlock.astro', selektor: '.cta-hero-signets img', wert: '320px', klasse: 'medien', grund: 'Signet-Bild' },
  { datei: 'src/components/blocks/CTAHeroBlock.astro', selektor: '.cta-hero-signet-single', wert: '300px', klasse: 'medien', grund: 'Signet-Bild' },
  { datei: 'src/components/blocks/TrustBadges.astro', selektor: '.trust-banner', wert: '48rem', klasse: 'medien', grund: 'Bildbanner' },
  { datei: 'src/components/blocks/TrustBadges.astro', selektor: '.trust-banner img', wert: '48rem', klasse: 'medien', grund: 'Bildbanner' },
  { datei: 'src/components/blocks/VideoEmbed.astro', selektor: '.video-frame', wert: '56rem', klasse: 'medien', grund: 'Video' },
  { datei: 'src/components/blocks/VideoEmbed.astro', selektor: '.video-native-buehne', wert: '56rem', klasse: 'medien', grund: 'Video' },
  { datei: 'src/components/layout/Footer.astro', selektor: '.logo-img img', wert: '200px', klasse: 'medien', grund: 'Logo' },
  { datei: 'src/components/layout/Footer.astro', selektor: '.footer-brand p', wert: '28ch', klasse: 'fusszeile', grund: 'Spalte im Fußzeilen-Raster, außerhalb von <main>' },
  { datei: 'src/components/blocks/BewerbungsForm.astro', selektor: '.form-wrap', wert: '48rem', klasse: 'marker', grund: 'formular' },
  { datei: 'src/components/blocks/Vorbestellung.astro', selektor: '.vb', wert: '48rem', klasse: 'marker', grund: 'formular' },
  { datei: 'src/components/blocks/EmpfehlungSection.astro', selektor: '.empfehlung-share', wert: '40rem', klasse: 'marker', grund: 'formular' },
  { datei: 'src/components/blocks/Kuechenliste.astro', selektor: '.kl', wert: '48rem', klasse: 'marker', grund: 'werkzeug' },
  { datei: 'src/components/blocks/DankePage.astro', selektor: '.danke-content', wert: '28rem', klasse: 'marker', grund: 'einzelkarte' },
  { datei: 'src/components/blocks/RiskReversal.astro', selektor: '.riskrev__grid[data-count="1"]', wert: '34rem', klasse: 'marker', grund: 'einzelkarte' },
  { datei: 'src/components/blocks/PaketeSection.astro', selektor: '.pakete-grid--single', wert: '460px', klasse: 'marker', grund: 'karten' },
  { datei: 'src/components/blocks/PaketeSection.astro', selektor: '@media (max-width: 900px) .pakete-grid', wert: '480px', klasse: 'marker', grund: 'karten' },
  { datei: 'src/components/blocks/MapEmbed.astro', selektor: '.map-privacy', wert: '34ch', klasse: 'marker', grund: 'kartenhinweis' },
];

const FESTE_LAENGE = /\d(?:rem|em|ch|px|ex|vw)\b/;

/** Wert ohne `var(…)` (samt verschachtelter Fallbacks). @param {string} wert */
function ohneVar(wert) {
  let aus = '';
  for (let i = 0; i < wert.length; i++) {
    if (wert.startsWith('var(', i)) {
      let tiefe = 0;
      for (; i < wert.length; i++) {
        if (wert[i] === '(') tiefe++;
        else if (wert[i] === ')' && --tiefe === 0) break;
      }
    } else aus += wert[i];
  }
  return aus;
}

/** Ist das eine feste Breitengrenze? @param {string} wert */
export function istFesteGrenze(wert) {
  const w = wert.replace(/!important/, '').trim();
  // calc() ausgehend vom Elternelement (100%) oder einem Token (var(--container-max) - 3rem): keine feste Grenze.
  if (/^calc\(\s*(100%|var\()/.test(w)) return false;
  return FESTE_LAENGE.test(ohneVar(w));
}

/**
 * Alle `max-width`-Deklarationen eines CSS-Textes mit Selektor (bei @media mit vorangestellter Abfrage).
 * Kein vollständiger Parser: Kommentare raus, Klammern zählen. Reicht für Astro-<style>-Blöcke.
 * @param {string} css
 * @returns {Array<{ selektor: string, wert: string }>}
 */
export function maxWidthDeklarationen(css) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  /** @type {string[]} */
  const stapel = [];
  /** @type {Array<{ selektor: string, wert: string }>} */
  const aus = [];
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '{') {
      stapel.push(text.slice(start, i).trim().replace(/\s+/g, ' '));
      start = i + 1;
    } else if (c === '}') {
      dekl(text.slice(start, i));
      stapel.pop();
      start = i + 1;
    } else if (c === ';') {
      dekl(text.slice(start, i));
      start = i + 1;
    }
  }
  /** @param {string} stueck */
  function dekl(stueck) {
    const m = /^\s*max-width\s*:\s*([\s\S]+?)\s*$/.exec(stueck);
    if (!m || stapel.length === 0) return;
    aus.push({ selektor: stapel.join(' '), wert: m[1].replace(/\s+/g, ' ') });
  }
  return aus;
}

/**
 * Feste Grenzen einer Datei: aus <style>-Blöcken (Astro) bzw. der ganzen Datei (CSS) und aus style="…".
 * @param {string} inhalt @param {string} datei
 */
export function festeGrenzen(inhalt, datei) {
  /** @type {Array<{ datei: string, selektor: string, wert: string }>} */
  const aus = [];
  const css = datei.endsWith('.css')
    ? [inhalt]
    : [...inhalt.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]);
  for (const block of css) {
    for (const d of maxWidthDeklarationen(block)) if (istFesteGrenze(d.wert)) aus.push({ datei, ...d });
  }
  for (const m of inhalt.matchAll(/\bstyle\s*=\s*"([^"]*)"/g)) {
    for (const d of maxWidthDeklarationen(`[style]{${m[1]}}`)) if (istFesteGrenze(d.wert)) aus.push({ datei, ...d });
  }
  return aus;
}

/** @param {string} ordner @returns {string[]} */
function dateien(ordner) {
  /** @type {string[]} */
  const aus = [];
  for (const n of readdirSync(ordner)) {
    const p = join(ordner, n);
    if (statSync(p).isDirectory()) aus.push(...dateien(p));
    else if (/\.(astro|css|template)$/.test(n)) aus.push(p);
  }
  return aus;
}

/**
 * Markup ohne <style>, <script> und Kommentare. Nur dort zählt ein Marker: Bis 10.12.2026 genügte der Text irgendwo in
 * der Datei, und der erklärende CSS-Kommentar „(data-zeilenlaenge="formular")“ hielt die Prüfung grün, auch als das
 * Attribut fehlte (Sabotage an EmpfehlungSection blieb grün).
 * @param {string} inhalt
 */
export function markup(inhalt) {
  return inhalt
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '');
}

/**
 * Trägt das Markup den Marker? `data-zeilenlaenge="<grund>"` oder ein Ausdruck, der den Grund liefert
 * (`data-zeilenlaenge={n === 1 ? 'einzelkarte' : undefined}`).
 * @param {string} inhalt @param {string} grund
 */
export function hatMarker(inhalt, grund) {
  return new RegExp(`data-zeilenlaenge=(?:"${grund}"|\\{[^}]*'${grund}'[^}]*\\})`).test(markup(inhalt));
}

/**
 * Prüft das Repo. Befunde = feste Grenzen ohne Ausnahme; veraltet = Ausnahmen ohne Fundstelle;
 * markerFehlt = marker-Ausnahmen ohne data-zeilenlaenge="<grund>" in der Datei.
 * @param {string} [wurzel]
 */
export function pruefe(wurzel = WURZEL) {
  const alle = ['src/components', 'src/styles', 'src/templates', 'src/layouts']
    .flatMap((o) => dateien(join(wurzel, o)))
    .map((p) => ({ datei: relative(wurzel, p), inhalt: readFileSync(p, 'utf8') }));
  const gefunden = alle.flatMap((d) => festeGrenzen(d.inhalt, d.datei));
  const schluessel = (/** @type {{ datei: string, selektor: string, wert: string }} */ x) => `${x.datei}|${x.selektor}|${x.wert}`;
  const erlaubt = new Set(AUSNAHMEN.map(schluessel));
  const vorhanden = new Set(gefunden.map(schluessel));
  const befunde = gefunden.filter((g) => !erlaubt.has(schluessel(g)));
  const veraltet = AUSNAHMEN.filter((a) => !vorhanden.has(schluessel(a)));
  const markerFehlt = AUSNAHMEN.filter((a) => {
    if (a.klasse !== 'marker') return false;
    const inhalt = alle.find((d) => d.datei === a.datei)?.inhalt ?? '';
    return !hatMarker(inhalt, a.grund);
  });
  return { geprueft: alle.length, deklarationen: gefunden.length, befunde, veraltet, markerFehlt };
}

if (istDirektAufruf(import.meta.url)) {
  const r = pruefe();
  for (const b of r.befunde) console.log(`feste Grenze: ${b.datei}  ${b.selektor} { max-width: ${b.wert} }`);
  for (const a of r.veraltet) console.log(`Ausnahme ohne Fundstelle: ${a.datei}  ${a.selektor} ${a.wert}`);
  for (const a of r.markerFehlt) console.log(`Marker fehlt: ${a.datei}  data-zeilenlaenge="${a.grund}"`);
  console.log(`${r.geprueft} Dateien, ${r.deklarationen} feste Grenzen, ${r.befunde.length} ohne Ausnahme`);
  process.exit(r.befunde.length + r.veraltet.length + r.markerFehlt.length ? 1 : 0);
}
