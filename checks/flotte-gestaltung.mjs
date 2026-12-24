// @ts-check
/**
 * Flottenscan Gestaltung: Wie viele Bauarten von Karte, Titel, Knopf und Abschnitt zeigt jede Live-Seite, und woher
 * kommen sie? Vor einem Release und nach jeder Welle laufen lassen, damit „einheitlicher“ eine Zahl ist.
 *
 * Misst mit derselben Logik wie der Wächter (gestaltung-regeln.mjs), 1280 px. Herkunft je Element nach seinen Klassen:
 * cw-core (Klasse steht in einem <style> von cw-core), tailwind (drei oder mehr Hilfsklassen), sonst eigen. Das ist eine
 * Zuordnung über Namen, keine Messung.
 * Kontrolle am Anfang jedes Laufs: Die kaputte Seite muss melden, die heile schweigen, sonst Abbruch.
 * Seiten ohne canonical/og:url auf den Host der Site (Checkpoint, SSO) zählen als „nicht geprüft“.
 *
 *   node flotte-gestaltung.mjs --registry [--max-seiten 6] [--nur slug,slug] --out <ordner>
 *   node flotte-gestaltung.mjs --url https://vorschau.example [--host ziel.example] [--max-seiten 200] --out <ordner>
 *
 * Die Ausgabe nennt Kunden. Sie gehört nicht in dieses öffentliche Repo.
 */
import { chromium } from '@playwright/test';
import { readFileSync, readdirSync, writeFileSync, mkdirSync, realpathSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { registrySites, seiten, istEchteSeite } from './flotte-textbreite.mjs';
import { bereiteVor } from './layout-befunde.mjs';
import { gestaltungsRegeln, befundZeilen, SOLL_TOKENS, HEIL, KAPUTT } from './gestaltung-regeln.mjs';

const TAILWIND = /^(?:[a-z-]+:)*-?(?:[mp][trblxy]?|w|h|gap|text|font|bg|border|rounded|shadow|flex|grid|items|justify|leading|tracking|space|max|min|block|inline|hidden|relative|absolute|transition|overflow|col|row|z|size|inset)(?:-|$)/;

/** Klassennamen aus den <style>-Blöcken von cw-core. */
function kernKlassen() {
  const wurzel = join(import.meta.dirname, '..', 'src');
  const namen = new Set();
  for (const n of readdirSync(wurzel, { recursive: true, encoding: 'utf8' })) {
    if (!/\.(astro|css)$/.test(n)) continue;
    const t = readFileSync(join(wurzel, n), 'utf8');
    const css = n.endsWith('.css') ? t : [...t.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
    for (const m of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/\.(-?[a-zA-Z_][\w-]*)/g)) if (!TAILWIND.test(m[1])) namen.add(m[1]);
  }
  return namen;
}

/**
 * Statistik und Fehlermeldung, nach dem Host. Nie die Seite selbst und nie nach dem Pfad: `/leistungen/google-ads` ist eine Kundenseite.
 * @param {string} url @param {string} typ resourceType
 */
export function istMessung(url, typ) {
  if (typ === 'document') return false;
  const { hostname, pathname } = new URL(url);
  return /plausible|google|sentry/.test(hostname) || pathname === '/api/event';
}

/** @param {string[]} klassen @param {Set<string>} kern */
export function herkunft(klassen, kern) {
  if (klassen.some((k) => kern.has(k))) return 'cw-core';
  return klassen.filter((k) => TAILWIND.test(k)).length >= 3 ? 'tailwind' : 'eigen';
}

/** Startseite plus gleichmäßig verteilte Seiten. @param {string[]} pfade @param {number} max */
export function stichprobe(pfade, max) {
  if (pfade.length <= max) return pfade;
  const rest = pfade.filter((p) => p !== '/');
  return ['/', ...Array.from({ length: max - 1 }, (_, i) => rest[Math.floor((i * rest.length) / (max - 1))])];
}

/** @param {any[]} liste @param {(x: any) => string} f @returns {Record<string, number>} */
const zaehle = (liste, f) => liste.reduce((m, x) => ({ ...m, [f(x)]: (m[f(x)] || 0) + 1 }), {});

async function main() {
  const { values: a } = parseArgs({ options: {
    registry: { type: 'boolean' }, url: { type: 'string' }, host: { type: 'string' }, nur: { type: 'string' },
    'max-seiten': { type: 'string', default: '6' }, out: { type: 'string', default: 'flotte-gestaltung' },
  } });
  if (!a.registry && !a.url) throw new Error('--registry oder --url angeben');
  const max = Number(a['max-seiten']);
  const browser = await chromium.launch();
  const kontext = async () => {
    const c = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', locale: 'de-DE' });
    // Bilder und Messung bleiben draußen: Gemessen werden Maße aus dem CSS, und kein Besuch soll in einer Statistik landen.
    await c.route('**/*', (r) => (['image', 'media'].includes(r.request().resourceType()) || istMessung(r.request().url(), r.request().resourceType()) ? r.abort() : r.continue()));
    return c;
  };

  const probe = await (await kontext()).newPage();
  const messe = async (/** @type {import('@playwright/test').Page} */ p) => { await bereiteVor(p); return p.evaluate(gestaltungsRegeln, SOLL_TOKENS); };
  await probe.setContent(HEIL);
  const heil = befundZeilen(await messe(probe));
  await probe.setContent(KAPUTT['karte: Rundung'].html);
  if (heil.length || !(await messe(probe)).befunde.length) throw new Error('Kontrolle fehlgeschlagen, Messung wertlos');

  /** @type {any[]} */
  let sites = a.registry ? registrySites() : [{ slug: new URL(String(a.url)).host, basis: String(a.url).replace(/\/$/, ''), host: a.host || new URL(String(a.url)).host, version: '?' }];
  if (a.nur) sites = sites.filter((s) => String(a.nur).split(',').includes(s.slug));
  const kern = kernKlassen();
  await Promise.all(sites.map(async (s) => {
    const { pfade, gesamt, ohneSitemap } = await seiten(s.basis, Infinity);
    Object.assign(s, { gesamt, ohneSitemap, pfade: stichprobe(pfade, max), seiten: [], nichtGeprueft: [] });
  }));
  const schlange = sites.flatMap((s) => s.pfade.map((/** @type {string} */ p) => [s, p]));
  await Promise.all(Array.from({ length: 4 }, async () => {
    const c = await kontext();
    for (let j = schlange.shift(); j; j = schlange.shift()) {
      const [s, pfad] = j;
      const p = await c.newPage();
      try {
        const antwort = await p.goto(s.basis + pfad, { waitUntil: 'load', timeout: 30000 });
        if (!antwort || antwort.status() >= 400 || !istEchteSeite(await p.content(), s.host)) throw new Error(`keine echte Seite (HTTP ${antwort?.status()})`);
        s.seiten.push({ pfad, ...(await messe(p)) });
      } catch (e) { s.nichtGeprueft.push(`${pfad}: ${String(/** @type {Error} */ (e).message).split('\n')[0].slice(0, 80)}`); }
      await p.close();
    }
  }));
  await browser.close();

  for (const s of sites) {
    const el = s.seiten.flatMap((/** @type {any} */ x) => x.elemente);
    s.summe = Object.fromEntries(['karten', 'kartentitel', 'knoepfe', 'abschnitte'].map((art) => {
      const von = el.filter((/** @type {any} */ x) => x.art === art);
      return [art, { anzahl: von.length, bauarten: zaehle(von, (x) => x.sig), herkunft: zaehle(von, (x) => herkunft(x.klassen, kern)) }];
    }));
    const z = Object.entries(s.summe).map(([art, x]) => `${art} ${x.anzahl}/${Object.keys(x.bauarten).length}`).join(' · ');
    console.log(`${s.slug.slice(0, 40).padEnd(26)} v${s.version} ${s.seiten.length}/${s.gesamt} Seiten · ${z} · Karten aus ${JSON.stringify(s.summe.karten.herkunft)}` +
      `${s.nichtGeprueft.length ? ` · nicht geprüft ${s.nichtGeprueft.length}` : ''}${s.ohneSitemap ? ' · OHNE SITEMAP, nur Startseite' : ''}${s.seiten.length ? '' : ' · NICHT GEPRÜFT'}`);
    for (const x of s.seiten) delete x.elemente;
  }
  mkdirSync(resolve(String(a.out)), { recursive: true });
  writeFileSync(join(resolve(String(a.out)), 'roh.json'), JSON.stringify(sites, null, 1));
  console.log('Lesart: Anzahl/Bauarten');
}

if (process.argv[1] && realpathSync(new URL(import.meta.url)) === realpathSync(process.argv[1])) await main();
