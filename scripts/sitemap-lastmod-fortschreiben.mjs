#!/usr/bin/env node
// @ts-check
/**
 * sitemap-lastmod-fortschreiben.mjs — hält die Datei mit den Änderungsdaten der Seiten aktuell.
 *
 * Nach einem Build im Kundenrepo aufrufen und das Ergebnis einchecken:
 *
 *   pnpm build
 *   node node_modules/@cw/core/scripts/sitemap-lastmod-fortschreiben.mjs [optionen]
 *
 *   --datum-behalten   neue Prüfsummen, alte Daten: für Tippfehler und für cw-core-Updates, die
 *                      nur Wortlaut in Bausteinen ändern. Google zählt nur wesentliche Änderungen.
 *   --trockenlauf      zeigt, was sich ändern würde, und schreibt nichts
 *   --dist <ordner>    Default: dist
 *   --datei <pfad>     Default: src/data/sitemap-lastmod.json (Option sitemapLastmodDatei)
 *
 * Gibt es die Datei schon: Seiten mit anderem Text und neue Seiten bekommen das Datum von jetzt,
 * entfernte Seiten fallen heraus, alle anderen bleiben, wie sie sind.
 *
 * Gibt es sie noch nicht (Erstbefüllung): Das Datum kommt aus der git-Historie, aber nur, wenn die
 * Historie vollständig ist und genau eine Datei unter src/pages/ die Seite erzeugt. Automatische
 * Commits (chore, ci, build, style, test, refactor) zählen nicht. Alles andere bekommt eine
 * Prüfsumme und `null` als Datum und bleibt bis zur nächsten Textänderung ohne <lastmod>.
 * Grenze: Das Datum gilt für die Seitendatei. Text, den sie aus Datendateien holt, sieht git dort nicht,
 * und ein Commit, der nur Links oder Attribute anfasst, zählt mit. Deshalb steht hinter jedem Datum der
 * Betreff des Commits: Zeilen, die keine Textänderung waren, vor dem Einchecken auf `null` setzen.
 *
 * Exit-Codes: 0 fertig · 1 nichts geschrieben (kein Build, Datei unlesbar) · 2 Aufruffehler
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { istDirektAufruf } from './lib/direkt-aufruf.mjs';
import { pickDistRoot } from './lib/dist-pfad.mjs';
import {
  STANDARD_DATEI, VERFAHREN, alsW3c, leseStand, messeSeiten, schreibeStand,
} from '../src/integrations/ai-discovery/sitemap-lastmod.js';

/** @typedef {import('../src/integrations/ai-discovery/sitemap-lastmod.js').Eintrag} Eintrag */

const AUTOMATISCH = /^(chore|ci|build|style|test|refactor)(\([^)]*\))?!?:/i;

/**
 * Neuer Stand aus altem Stand und gemessenen Prüfsummen.
 *
 * @param {{
 *   alt: Record<string, Eintrag> | null,
 *   seiten: Map<string, string>,
 *   jetzt: string,
 *   datumBehalten?: boolean,
 *   erstdatum?: (pfad: string) => string | null,
 * }} o `alt: null` heißt Erstbefüllung, dann gilt `erstdatum`
 */
export function schreibeFort({ alt, seiten, jetzt, datumBehalten = false, erstdatum = () => null }) {
  /** @type {Record<string, Eintrag>} */
  const neuerStand = {};
  /** @type {string[]} */
  const geaendert = [];
  /** @type {string[]} */
  const neu = [];
  for (const [pfad, pruefsumme] of seiten) {
    const vorher = alt && Object.hasOwn(alt, pfad) ? alt[pfad] : null;
    if (vorher?.pruefsumme === pruefsumme) {
      neuerStand[pfad] = vorher;
      continue;
    }
    (vorher ? geaendert : neu).push(pfad);
    const datum = alt === null ? erstdatum(pfad) : vorher && datumBehalten ? vorher.datum : jetzt;
    neuerStand[pfad] = { pruefsumme, datum };
  }
  const entfernt = Object.keys(alt ?? {}).filter((p) => !seiten.has(p));
  return { seiten: neuerStand, geaendert, neu, entfernt };
}

/**
 * Die eine Datei unter src/pages/, die einen Pfad statisch erzeugt, sonst `null`.
 * Dynamische Routen (`[slug].astro`) und doppelte Kandidaten sind nicht eindeutig.
 *
 * @param {string} projekt
 * @param {string} pfad z. B. `/kontakt/`
 */
export function seitenquelle(projekt, pfad) {
  const ohne = pfad.replace(/^\/|\/$/g, '');
  const staemme = ohne ? [ohne, `${ohne}/index`] : ['index'];
  const funde = staemme
    .flatMap((s) => ['.astro', '.md', '.mdx', '.html'].map((endung) => join('src/pages', s + endung)))
    .filter((f) => existsSync(join(projekt, f)));
  return funde.length === 1 ? funde[0] : null;
}

/**
 * Liest das Datum der letzten von Hand gemachten Änderung an einer Seitendatei.
 *
 * @param {string} projekt
 * @returns {{ grund: string | null, commit: (pfad: string) => { datum: string, betreff: string } | null }}
 *   `grund`: warum die Historie nicht taugt, dann liefert `commit` immer `null`
 */
export function gitDaten(projekt) {
  /** @param {string[]} args */
  const git = (...args) => execFileSync('git', args, { cwd: projekt, encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  let grund = null;
  try {
    if (git('rev-parse', '--is-shallow-repository') !== 'false') grund = 'der Klon ist flach, die Historie fehlt';
  } catch {
    grund = 'der Ordner liegt in keinem git-Repo';
  }
  return {
    grund,
    commit: (pfad) => {
      const quelle = grund === null ? seitenquelle(projekt, pfad) : null;
      if (quelle === null) return null;
      // Nicht eingecheckte Änderung: Der gebaute Text ist neuer als jeder Commit.
      if (git('status', '--porcelain', '--', quelle) !== '') return null;
      const zeile = git('log', '--format=%cI%x09%s', '--', quelle)
        .split('\n')
        .find((z) => z !== '' && !AUTOMATISCH.test(z.slice(z.indexOf('\t') + 1)));
      if (!zeile) return null;
      const trenner = zeile.indexOf('\t');
      return { datum: alsW3c(new Date(zeile.slice(0, trenner))), betreff: zeile.slice(trenner + 1) };
    },
  };
}

/** @param {string} meldung @param {number} code @returns {never} */
function ende(meldung, code) {
  console.error(`✗ ${meldung}`);
  process.exit(code);
}

function main() {
  const args = process.argv.slice(2);
  const o = { dist: 'dist', datei: STANDARD_DATEI, datumBehalten: false, trockenlauf: false };
  while (args.length > 0) {
    const a = args.shift();
    if (a === '--datum-behalten') o.datumBehalten = true;
    else if (a === '--trockenlauf') o.trockenlauf = true;
    else if ((a === '--dist' || a === '--datei') && args[0] && !args[0].startsWith('--')) o[a === '--dist' ? 'dist' : 'datei'] = String(args.shift());
    else ende(`unbekannte oder unvollständige Angabe: ${a}. Erlaubt: --datum-behalten, --trockenlauf, --dist <ordner>, --datei <pfad>`, 2);
  }

  const projekt = process.cwd();
  const dist = resolve(projekt, o.dist);
  if (!existsSync(dist)) ende(`${o.dist} fehlt. Erst bauen (pnpm build), dann diesen Befehl.`, 1);
  const gemessen = messeSeiten(pickDistRoot(dist, readdirSync(dist)));
  if (gemessen.sitemaps === 0) ende(`keine Sitemap in ${o.dist}. Ist \`@astrojs/sitemap\` in astro.config eingebunden?`, 1);
  if (gemessen.seiten.size === 0) ende(`keine Seite aus der Sitemap in ${o.dist} hat ein <main> mit Text.`, 1);

  const ziel = resolve(projekt, o.datei);
  /** @type {Record<string, Eintrag> | null} */
  let alt = null;
  if (existsSync(ziel)) {
    try {
      const stand = leseStand(readFileSync(ziel, 'utf-8'));
      if (stand.verfahren !== VERFAHREN && !o.datumBehalten) {
        ende(`${o.datei} stammt aus einem anderen Rechenweg (${stand.verfahren} statt ${VERFAHREN}), jede Seite sähe geändert aus. Mit --datum-behalten aufrufen.`, 1);
      }
      alt = stand.seiten;
    } catch (e) {
      ende(`${o.datei}: ${/** @type {Error} */ (e).message}`, 1);
    }
  }

  const historie = alt === null ? gitDaten(projekt) : null;
  /** @type {string[]} */
  const herkunft = [];
  const e = schreibeFort({
    alt,
    seiten: gemessen.seiten,
    jetzt: alsW3c(new Date()),
    datumBehalten: o.datumBehalten,
    erstdatum: (pfad) => {
      const c = historie?.commit(pfad) ?? null;
      if (c) herkunft.push(`  ${pfad}  ${c.datum.slice(0, 10)}  ${c.betreff}`);
      return c?.datum ?? null;
    },
  });

  if (alt === null) {
    console.log(`Erstbefüllung: ${gemessen.seiten.size} Seite(n), davon ${herkunft.length} mit Datum aus der git-Historie, ${gemessen.seiten.size - herkunft.length} ohne Datum.`);
    for (const zeile of herkunft) console.log(zeile);
    if (herkunft.length > 0) console.log('War ein Commit keine Textänderung, das Datum dieser Seite vor dem Einchecken auf null setzen.');
    if (historie?.grund) console.log(`Kein Datum aus git: ${historie.grund}. Für Daten die Datei in einem vollen Klon anlegen.`);
  } else {
    console.log(`${gemessen.seiten.size} Seite(n): ${e.geaendert.length} geändert, ${e.neu.length} neu, ${e.entfernt.length} entfernt.`);
  }
  for (const [wort, liste] of /** @type {[string, string[]][]} */ ([
    [o.datumBehalten ? 'geändert, Datum behalten' : 'geändert, neues Datum', e.geaendert], ['neu', alt === null ? [] : e.neu], ['entfernt', e.entfernt],
  ])) for (const p of liste) console.log(`  ${wort}: ${p}`);
  if (gemessen.ohneText.length > 0) console.log(`Ohne <main> mit Text, deshalb ohne Eintrag: ${gemessen.ohneText.join(', ')}`);

  const inhalt = schreibeStand(e.seiten);
  if (existsSync(ziel) && readFileSync(ziel, 'utf-8') === inhalt) {
    console.log(`${relative(projekt, ziel)} ist aktuell.`);
  } else if (o.trockenlauf) {
    console.log(`Trockenlauf: ${relative(projekt, ziel)} nicht geschrieben.`);
  } else {
    mkdirSync(dirname(ziel), { recursive: true });
    writeFileSync(ziel, inhalt, 'utf-8');
    console.log(`${relative(projekt, ziel)} geschrieben. Bitte einchecken.`);
  }
}

if (istDirektAufruf(import.meta.url)) main();
