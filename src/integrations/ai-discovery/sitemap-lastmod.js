// @ts-check
/**
 * @cw/core/integrations/ai-discovery/sitemap-lastmod
 *
 * Trägt in die gebaute Sitemap je Seite ein `<lastmod>` ein, das stimmt, oder keines.
 *
 * WARUM: Google wertet `<lastmod>` nur, wenn es „consistently and verifiably accurate“ ist
 * (developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap, gelesen am
 * 28.12.2026). Zwei naheliegende Quellen fallen damit aus: Das Build-Datum behauptet bei jedem
 * Deploy, alle Seiten seien neu. Das git-Datum fehlt auf Vercel, weil dort flach geklont wird,
 * und sieht keinen Text, der aus Datendateien kommt.
 *
 * WIE: Eine eingecheckte Datei im Kundenrepo hält je Seitenpfad die Prüfsumme des sichtbaren
 * Textes in `<main>` und ein Datum. Der Build rechnet die Prüfsumme neu:
 *   - gleich → das Datum aus der Datei kommt in die Sitemap, egal wann und wo gebaut wird;
 *   - anders oder kein Eintrag → das Feld fehlt für diese Seite, der Build warnt in einer Zeile.
 * Fortgeschrieben wird die Datei nach einem Build mit
 * `node node_modules/@cw/core/scripts/sitemap-lastmod-fortschreiben.mjs`.
 *
 * Ohne Datei ändert sich nichts. Ein `<lastmod>`, das schon in der Sitemap steht (aus der
 * `serialize`-Funktion des Kunden), bleibt immer stehen.
 *
 * WAS DIE PRÜFSUMME NICHT SIEHT, und warum:
 *   - Skripte, Stile, Kommentare, Attribute. Damit bleiben gehashte Asset-Namen
 *     (`/_astro/hero.Dk3f9.webp`) und eingebettetes JSON ohne Wirkung. Der Preis: Ein
 *     ausgetauschtes Bild oder Linkziel ohne neuen Text ändert das Datum nicht.
 *   - Leerraum, vollständig. Astro komprimiert HTML je nach Version anders, und `<b>Wort</b>,`
 *     gegen `Wort,` ist keine neue Fassung.
 *   - Die Jahreszahl einer Copyright-Zeile. Google nennt genau sie als Beispiel für eine
 *     Änderung, die nicht zählt. Alle anderen Jahreszahlen zählen: „Preise 2027“ ist neuer Inhalt.
 *   - Stellen, an denen cw-core-Bausteine Tagesabhängiges ausgeben (`FLUECHTIGE_KLASSEN`), und
 *     jedes Element mit dem Attribut `data-lastmod-egal`. Ohne diese Ausnahme verlöre die Seite
 *     ihr Datum am nächsten Tag, obwohl niemand etwas geändert hat.
 * Im Zweifel fehlt ein Datum, statt dass ein falsches dasteht.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parse } from 'parse5';

/** Ort der Datei im Kundenrepo, relativ zum Projektordner. */
export const STANDARD_DATEI = 'src/data/sitemap-lastmod.json';

/**
 * Nummer des Rechenwegs. Bei jeder Änderung an `seitentext()` erhöhen, sonst sähe jede Seite
 * nach einem cw-core-Update geändert aus und bekäme beim Fortschreiben ein erfundenes Datum.
 */
export const VERFAHREN = 1;

/**
 * Klassen, unter denen cw-core-Bausteine von sich aus wechselnden Text ausgeben. Der Test
 * `sitemap-lastmod.test.mjs` prüft, dass jede davon noch in der genannten Datei steht.
 */
export const FLUECHTIGE_KLASSEN = Object.freeze({
  // Bewertungszähler samt Stichtag; verschwindet von selbst, wenn die Zahlen zu alt sind.
  'gb-zahlen': 'src/components/blocks/GoogleBewertungen.astro',
  'gb-hinweis': 'src/components/blocks/GoogleBewertungen.astro',
  // „Stand: <heute>“, solange niemand `standDatum` setzt.
  'ip-stand': 'src/components/blocks/InformationspflichtBlock.astro',
  // Das Wort „aktuell“ in den ersten 30 Tagen.
  'updated-tag': 'src/components/blocks/RecentlyUpdated.astro',
});

/** Elemente ohne sichtbaren Text. `noscript` liest der Parser als Rohtext samt Attributen. */
const OHNE_TEXT = new Set(['script', 'style', 'template', 'noscript']);

/** @param {any} knoten @param {string} name */
const attribut = (knoten, name) => knoten.attrs?.find((/** @type {any} */ a) => a.name === name)?.value;

/** @param {any} knoten */
function istFluechtig(knoten) {
  if (attribut(knoten, 'data-lastmod-egal') !== undefined) return true;
  const klassen = attribut(knoten, 'class');
  return klassen !== undefined && klassen.split(/\s+/).some((/** @type {string} */ k) => Object.hasOwn(FLUECHTIGE_KLASSEN, k));
}

/** @param {any} knoten @param {string[]} teile */
function sammleText(knoten, teile) {
  if (knoten.nodeName === '#text') {
    teile.push(knoten.value);
    return;
  }
  if (OHNE_TEXT.has(knoten.nodeName) || istFluechtig(knoten)) return;
  for (const kind of knoten.childNodes ?? []) sammleText(kind, teile);
  teile.push(' ');
}

/** Äußere `<main>`-Elemente. @param {any} knoten @param {any[]} funde */
function sammleMain(knoten, funde) {
  if (knoten.nodeName === 'main') {
    funde.push(knoten);
    return;
  }
  for (const kind of knoten.childNodes ?? []) sammleMain(kind, funde);
}

/**
 * Der Text einer Seite in der Form, über die die Prüfsumme läuft: `<main>`, ohne Leerraum.
 *
 * @param {string} html
 * @returns {string | null} `null`, wenn die Seite kein `<main>` mit Text hat
 */
export function seitentext(html) {
  /** @type {any[]} */
  const mains = [];
  sammleMain(parse(html), mains);
  /** @type {string[]} */
  const teile = [];
  for (const m of mains) sammleText(m, teile);
  const text = teile
    .join('')
    .normalize('NFC')
    // Weiches Trennzeichen und Zeichen ohne Breite: für Lesende unsichtbar.
    .replace(/[\u00AD\u200B-\u200D\u2060\uFEFF]/g, '')
    .replace(/(©|\(c\)|\bcopyright\b)((?:\s|©|\(c\))*)\d{4}(?:\s*[–—-]\s*\d{4})?/gi, '$1$2JAHR')
    .replace(/\s+/g, '');
  return text === '' ? null : text;
}

/**
 * @param {string} html
 * @returns {string | null}
 */
export function pruefsumme(html) {
  const text = seitentext(html);
  return text === null ? null : createHash('sha256').update(text).digest('hex').slice(0, 16);
}

/**
 * Seitenpfad in einer Schreibweise, damit `/kontakt` und `/kontakt/` dieselbe Seite sind.
 *
 * @param {string} adresse Vollständige Adresse aus `<loc>` oder ein Pfad
 * @returns {string} z. B. `/`, `/kontakt/`
 */
export function seitenpfad(adresse) {
  let pfad = new URL(adresse, 'https://x.invalid').pathname;
  try {
    pfad = decodeURI(pfad);
  } catch {
    // Kaputte Prozent-Kodierung: Pfad bleibt, wie er ist.
  }
  pfad = pfad.normalize('NFC');
  return pfad.endsWith('/') ? pfad : `${pfad}/`;
}

/**
 * W3C-Datum mit Uhrzeit und Zeitzone. Google verwirft eine Uhrzeit ohne Zeitzone; ein reines
 * Datum wäre dort erlaubt, hier nicht, damit die Datei nur eine Form kennt.
 *
 * @param {unknown} wert
 * @returns {boolean}
 */
export function istW3cDatum(wert) {
  return typeof wert === 'string'
    && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.test(wert)
    && !Number.isNaN(Date.parse(wert));
}

/** @param {Date} zeit @returns {string} z. B. `2026-12-28T14:03:00+00:00` */
export const alsW3c = (zeit) => zeit.toISOString().replace(/\.\d{3}Z$/, '+00:00');

/**
 * @typedef {{ pruefsumme: string, datum: string | null }} Eintrag
 * @typedef {{ verfahren: number, seiten: Record<string, Eintrag> }} Stand
 */

/**
 * Liest den Inhalt der Datei und wirft mit einer verständlichen Meldung, wenn die Form nicht stimmt.
 *
 * @param {string} text
 * @returns {Stand}
 */
export function leseStand(text) {
  /** @type {any} */
  let roh;
  try {
    roh = JSON.parse(text);
  } catch (e) {
    throw new Error(`kein gültiges JSON (${/** @type {Error} */ (e).message})`);
  }
  if (typeof roh?.verfahren !== 'number' || typeof roh?.seiten !== 'object' || roh.seiten === null || Array.isArray(roh.seiten)) {
    throw new Error('erwartet werden die Felder „verfahren“ (Zahl) und „seiten“ (Objekt)');
  }
  /** @type {Record<string, Eintrag>} */
  const seiten = {};
  for (const [pfad, e] of Object.entries(roh.seiten)) {
    if (typeof (/** @type {any} */ (e)?.pruefsumme) !== 'string') throw new Error(`Eintrag „${pfad}“ hat keine Prüfsumme`);
    const { pruefsumme: summe, datum = null } = /** @type {any} */ (e);
    if (datum !== null && !istW3cDatum(datum)) {
      throw new Error(`Eintrag „${pfad}“: „${datum}“ ist kein Datum mit Uhrzeit und Zeitzone (Beispiel: 2026-12-28T14:03:00+00:00)`);
    }
    seiten[seitenpfad(pfad)] = { pruefsumme: summe, datum };
  }
  return { verfahren: roh.verfahren, seiten };
}

/**
 * Eine Zeile je Seite, nach Pfad sortiert: So zeigt der Diff genau die geänderten Seiten.
 *
 * @param {Record<string, Eintrag>} seiten
 * @returns {string}
 */
export function schreibeStand(seiten) {
  const zeilen = Object.keys(seiten)
    .sort()
    .map((p) => `    ${JSON.stringify(p)}: ${JSON.stringify({ pruefsumme: seiten[p].pruefsumme, datum: seiten[p].datum })}`);
  return [
    '{',
    '  "hinweis": "Erzeugt von @cw/core/scripts/sitemap-lastmod-fortschreiben.mjs. Nach einer Textänderung neu bauen und den Befehl laufen lassen.",',
    `  "verfahren": ${VERFAHREN},`,
    '  "seiten": {',
    zeilen.join(',\n'),
    '  }',
    '}',
    '',
  ].join('\n');
}

/** Alle Sitemaps mit Seiten im dist-Ordner, ohne den Index. @param {string} distDir */
function sitemaps(distDir) {
  return readdirSync(distDir)
    .filter((f) => f.endsWith('.xml'))
    .sort()
    .map((f) => ({ datei: join(distDir, f), xml: readFileSync(join(distDir, f), 'utf-8') }))
    .filter(({ xml }) => /<urlset[\s>]/.test(xml));
}

const URL_BLOCK = /<url>[\s\S]*?<\/url>/g;
/** @param {string} block */
const locVon = (block) => block.match(/<loc>\s*([\s\S]*?)\s*<\/loc>/)?.[1].replaceAll('&amp;', '&') ?? null;

/** Gebaute Datei zu einem Seitenpfad, beide `build.format`-Varianten. @param {string} distDir @param {string} pfad */
function gebauteDatei(distDir, pfad) {
  const ohne = pfad.replace(/^\/|\/$/g, '');
  return [join(distDir, ohne, 'index.html'), ...(ohne ? [join(distDir, `${ohne}.html`)] : [])].find((f) => existsSync(f)) ?? null;
}

/**
 * Prüfsummen aller Seiten, die in der Sitemap stehen.
 *
 * @param {string} distDir
 * @returns {{ sitemaps: number, seiten: Map<string, string>, ohneText: string[] }}
 *   `ohneText`: Seiten ohne gebaute Datei oder ohne `<main>` mit Text
 */
export function messeSeiten(distDir) {
  const seiten = new Map();
  /** @type {string[]} */
  const ohneText = [];
  const karten = sitemaps(distDir);
  for (const { xml } of karten) {
    for (const [block] of xml.matchAll(URL_BLOCK)) {
      const loc = locVon(block);
      if (loc === null) continue;
      const pfad = seitenpfad(loc);
      const datei = gebauteDatei(distDir, pfad);
      const summe = datei === null ? null : pruefsumme(readFileSync(datei, 'utf-8'));
      if (summe === null) ohneText.push(pfad);
      else seiten.set(pfad, summe);
    }
  }
  return { sitemaps: karten.length, seiten, ohneText };
}

/** @param {string[]} pfade */
const beispiele = (pfade) => pfade.slice(0, 3).join(', ') + (pfade.length > 3 ? ` und ${pfade.length - 3} weitere` : '');

/**
 * Der Aufruf aus `astro:build:done`. Schreibt nur Sitemaps, in die wirklich ein Datum kommt.
 *
 * @param {{ distDir: string, projekt?: string, datei?: string, jetzt?: Date }} o
 * @returns {{ gesetzt: number, meldungen: { stufe: 'warn' | 'info', text: string }[] }}
 */
export function sitemapLastmod({ distDir, projekt = process.cwd(), datei, jetzt = new Date() }) {
  /** @type {{ stufe: 'warn' | 'info', text: string }[]} */
  const meldungen = [];
  /** @param {string} text */
  const warn = (text) => meldungen.push({ stufe: 'warn', text: `Sitemap-Datum: ${text}` });

  const karten = sitemaps(distDir);
  const fremde = karten.flatMap(({ xml }) => [...xml.matchAll(URL_BLOCK)].map(([b]) => b.match(/<lastmod>\s*(.*?)\s*<\/lastmod>/)?.[1]));
  const lokal = new Date(jetzt.getTime() - jetzt.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
  const bautage = [jetzt.toISOString().slice(0, 10), lokal];
  if (fremde.length > 1 && fremde.every((w) => w !== undefined && bautage.includes(w.slice(0, 10)))) {
    warn(`Alle ${fremde.length} <lastmod> in der Sitemap sind der heutige Bautag. Google wertet das Feld nur, wenn es `
      + 'nachweislich stimmt. `lastmod` aus `sitemap({ serialize })` in astro.config entfernen und die Daten von cw-core '
      + 'setzen lassen (docs/sitemap-lastmod.md).');
  }

  const pfadZurDatei = resolve(projekt, datei ?? STANDARD_DATEI);
  if (!existsSync(pfadZurDatei)) {
    // Ohne Datei bleibt alles, wie es ist, und still. Nur ein ausdrücklich gesetzter Pfad ins Leere ist ein Fehler.
    if (datei !== undefined) warn(`${datei} fehlt (Option sitemapLastmodDatei). Die Sitemap bleibt ohne Datum.`);
    return { gesetzt: 0, meldungen };
  }

  /** @type {Stand} */
  let stand;
  try {
    stand = leseStand(readFileSync(pfadZurDatei, 'utf-8'));
  } catch (e) {
    warn(`${datei ?? STANDARD_DATEI} ist nicht lesbar: ${/** @type {Error} */ (e).message}. Die Sitemap bleibt ohne Datum.`);
    return { gesetzt: 0, meldungen };
  }
  if (karten.length === 0) {
    warn('keine Sitemap in dist gefunden. `sitemap()` muss in astro.config vor `aiDiscovery()` stehen.');
    return { gesetzt: 0, meldungen };
  }
  const befehl = 'node node_modules/@cw/core/scripts/sitemap-lastmod-fortschreiben.mjs';
  if (stand.verfahren !== VERFAHREN) {
    warn(`Die Datei stammt aus einem anderen Rechenweg (${stand.verfahren} statt ${VERFAHREN}). Einmal \`${befehl} --datum-behalten\` laufen lassen.`);
    return { gesetzt: 0, meldungen };
  }

  const { seiten, ohneText } = messeSeiten(distDir);
  /** @type {string[]} */
  const geaendert = [];
  /** @type {string[]} */
  const neu = [];
  let ohneDatum = 0;
  let gesetzt = 0;
  for (const { datei: ziel, xml } of karten) {
    const fertig = xml.replace(URL_BLOCK, (block) => {
      const loc = locVon(block);
      if (loc === null || /<lastmod>/.test(block)) return block;
      const pfad = seitenpfad(loc);
      const summe = seiten.get(pfad);
      if (summe === undefined) return block;
      const eintrag = Object.hasOwn(stand.seiten, pfad) ? stand.seiten[pfad] : null;
      if (eintrag === null) neu.push(pfad);
      else if (eintrag.pruefsumme !== summe) geaendert.push(pfad);
      else if (eintrag.datum === null) ohneDatum++;
      else {
        gesetzt++;
        return block.replace('</loc>', `</loc><lastmod>${eintrag.datum}</lastmod>`);
      }
      return block;
    });
    if (fertig !== xml) writeFileSync(ziel, fertig, 'utf-8');
  }

  if (geaendert.length + neu.length > 0) {
    const teile = [
      ...(geaendert.length ? [`${geaendert.length} Seite(n) mit geändertem Text (${beispiele(geaendert)})`] : []),
      ...(neu.length ? [`${neu.length} ohne Eintrag (${beispiele(neu)})`] : []),
    ];
    warn(`${teile.join(', ')}: dort fehlt <lastmod>. Nach dem Build \`${befehl}\` laufen lassen und die Datei einchecken.`);
  }
  meldungen.push({
    stufe: 'info',
    text: `Sitemap-Datum: ${gesetzt} von ${fremde.length} Seite(n) mit <lastmod>`
      + `${ohneDatum ? `, ${ohneDatum} ohne bekanntes Datum` : ''}${ohneText.length ? `, ${ohneText.length} ohne <main>` : ''}.`,
  });
  return { gesetzt, meldungen };
}
