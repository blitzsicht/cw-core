// @ts-check
/**
 * Logik-Proben für das Änderungsdatum in der Sitemap.
 * Lauf: `node --test src/integrations/ai-discovery/sitemap-lastmod.test.mjs`
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  FLUECHTIGE_KLASSEN, VERFAHREN, istW3cDatum, leseStand, messeSeiten, pruefsumme, schreibeStand, seitenpfad, sitemapLastmod,
} from './sitemap-lastmod.js';

const WURZEL = join(dirname(fileURLToPath(import.meta.url)), '../../..');
/** @type {string[]} */
const ordner = [];
after(() => ordner.forEach((d) => rmSync(d, { recursive: true, force: true })));

const DATUM = '2026-05-04T08:15:00+00:00';
const JETZT = new Date('2026-12-28T10:00:00Z');
/** @param {string} main */
const seite = (main) => `<!DOCTYPE html><html><head><title>T</title></head><body><header>Kopf</header><main>${main}</main><footer>© 2026</footer></body></html>`;
/** @param {string} main */
const summe = (main) => pruefsumme(seite(main));
/** @param {string[]} urls @param {string} [extra] */
const urlset = (urls, extra = '') =>
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${u}</loc>${extra}</url>`).join('')}</urlset>`;

/**
 * Projekt mit dist und optionaler Datei.
 * @param {{ seiten: Record<string, string>, sitemaps: Record<string, string>, stand?: Record<string, any> | string }} o
 *   `seiten`: Dateiname in dist → Inhalt von `<main>`
 */
function projekt({ seiten, sitemaps, stand }) {
  const p = mkdtempSync(join(tmpdir(), 'cw-lastmod-'));
  ordner.push(p);
  for (const [datei, main] of Object.entries(seiten)) {
    mkdirSync(dirname(join(p, 'dist', datei)), { recursive: true });
    writeFileSync(join(p, 'dist', datei), seite(main));
  }
  for (const [name, xml] of Object.entries(sitemaps)) writeFileSync(join(p, 'dist', name), xml);
  if (stand !== undefined) {
    mkdirSync(join(p, 'src/data'), { recursive: true });
    writeFileSync(join(p, 'src/data/sitemap-lastmod.json'), typeof stand === 'string' ? stand : schreibeStand(stand));
  }
  return p;
}
/** @param {string} p @param {Partial<Parameters<typeof sitemapLastmod>[0]>} [mehr] */
const lauf = (p, mehr = {}) => sitemapLastmod({ distDir: join(p, 'dist'), projekt: p, jetzt: JETZT, ...mehr });
/** @param {string} p @param {string} [name] */
const xml = (p, name = 'sitemap-0.xml') => readFileSync(join(p, 'dist', name), 'utf-8');
/** @param {ReturnType<typeof lauf>} r */
const warnungen = (r) => r.meldungen.filter((m) => m.stufe === 'warn').map((m) => m.text);

test('Prüfsumme: Skripte, Stile, Kommentare, Attribute und Leerraum zählen nicht', () => {
  const a = summe('<h1>Titel</h1><p>Ein <b>Satz</b>, noch einer.</p><img src="/_astro/hero.AAAA.webp" alt="x">');
  const b = summe('\n <h1 class="gross">Titel</h1>\n<!-- c --><script>var t=1</script><style>p{}</style><p>Ein <b>Satz</b> , noch\u00a0einer.</p><img src="/_astro/hero.BBBB.webp" alt="y"><noscript><img src="/z.9.png"></noscript>');
  assert.equal(a, b);
  assert.match(String(a), /^[0-9a-f]{16}$/);
});

test('GEGENPROBE: ein anderes Wort ändert die Prüfsumme', () => {
  assert.notEqual(summe('<p>Wir arbeiten in Musterstadt.</p>'), summe('<p>Wir arbeiten in Beispielstadt.</p>'));
});

test('Copyright-Jahr zählt nicht, jede andere Jahreszahl schon', () => {
  assert.equal(summe('<p>Text. © 2026 Firma</p>'), summe('<p>Text. &copy; 2027 Firma</p>'));
  assert.equal(summe('<p>Copyright © 2019–2026 Firma</p>'), summe('<p>Copyright © 2019 – 2027 Firma</p>'));
  assert.notEqual(summe('<p>Preise 2026</p>'), summe('<p>Preise 2027</p>'));
});

test('Tagesabhängige Stellen zählen nicht: bekannte Bausteine und data-lastmod-egal', () => {
  const ohne = summe('<p>Text</p>');
  assert.equal(summe('<p>Text</p><p class="gb-zahlen"><span>4,9 von 5 · 87 Bewertungen</span></p><p class="x gb-hinweis">Hinweis</p>'), ohne);
  assert.equal(summe('<p>Text</p><p class="ip-stand">Stand: 28. Dezember 2026.</p>'), ohne);
  assert.equal(summe('<p>Text</p><div data-lastmod-egal>Heute <b>geöffnet</b></div>'), ohne);
  assert.notEqual(summe('<p>Text</p><p class="gb-zahlenreihe">4,9</p>'), ohne, 'nur ganze Klassennamen');
});

test('FLUECHTIGE_KLASSEN: jede Klasse steht noch in ihrem Baustein', () => {
  for (const [klasse, datei] of Object.entries(FLUECHTIGE_KLASSEN)) {
    assert.match(readFileSync(join(WURZEL, datei), 'utf-8'), new RegExp(`class="${klasse}"`), `${klasse} fehlt in ${datei}`);
  }
});

test('ohne <main> gibt es keine Prüfsumme, mehrere <main> zählen alle', () => {
  assert.equal(pruefsumme('<body><p>Text</p></body>'), null);
  assert.equal(summe(''), null);
  assert.notEqual(pruefsumme('<main>a</main><main>b</main>'), pruefsumme('<main>a</main><main>c</main>'));
});

test('Seitenpfad: mit und ohne Schrägstrich, mit Umlaut', () => {
  assert.equal(seitenpfad('https://t.de/kontakt'), '/kontakt/');
  assert.equal(seitenpfad('/kontakt/'), '/kontakt/');
  assert.equal(seitenpfad('https://t.de'), '/');
  assert.equal(seitenpfad('https://t.de/m%C3%BCnchen/'), '/münchen/');
});

test('Datum: nur mit Uhrzeit und Zeitzone', () => {
  for (const gut of [DATUM, '2026-05-04T08:15Z', '2026-05-04T08:15:00.123+02:00']) assert.ok(istW3cDatum(gut), gut);
  for (const schlecht of ['2026-05-04', '2026-05-04T08:15:00', '2026-13-04T08:15:00Z', '04.05.2026', null]) assert.ok(!istW3cDatum(schlecht), String(schlecht));
});

test('gleicher Text: Datum aus der Datei steht hinter <loc>, unabhängig von der Uhr', () => {
  const bau = () => projekt({
    seiten: { 'index.html': 'Start', 'kontakt/index.html': 'Kontakt' },
    sitemaps: { 'sitemap-0.xml': urlset(['https://t.de/', 'https://t.de/kontakt/'], '<priority>0.5</priority>') },
    stand: { '/': { pruefsumme: String(summe('Start')), datum: DATUM }, '/kontakt/': { pruefsumme: String(summe('Kontakt')), datum: null } },
  });
  const [heute, spaeter] = [bau(), bau()];
  const r = lauf(heute);
  lauf(spaeter, { jetzt: new Date('2031-01-01T00:00:00Z') });
  assert.equal(r.gesetzt, 1);
  assert.deepEqual(warnungen(r), []);
  assert.ok(xml(heute).includes(`<url><loc>https://t.de/</loc><lastmod>${DATUM}</lastmod><priority>0.5</priority></url>`));
  assert.ok(xml(heute).includes('<url><loc>https://t.de/kontakt/</loc><priority>0.5</priority></url>'), 'null heißt: kein Feld');
  assert.equal(xml(heute), xml(spaeter));
});

test('geänderter Text und fehlender Eintrag: Feld fehlt, eine Warnung für alle', () => {
  const p = projekt({
    seiten: { 'index.html': 'Start neu', 'a/index.html': 'A', 'b/index.html': 'B' },
    sitemaps: { 'sitemap-0.xml': urlset(['https://t.de/', 'https://t.de/a/', 'https://t.de/b/']) },
    stand: { '/': { pruefsumme: String(summe('Start')), datum: DATUM }, '/a/': { pruefsumme: String(summe('A')), datum: DATUM } },
  });
  const r = lauf(p);
  assert.equal(r.gesetzt, 1);
  assert.equal((xml(p).match(/<lastmod>/g) ?? []).length, 1);
  assert.equal(warnungen(r).length, 1);
  assert.match(warnungen(r)[0], /1 Seite\(n\) mit geändertem Text \(\/\), 1 ohne Eintrag \(\/b\/\)/);
  assert.match(warnungen(r)[0], /sitemap-lastmod-fortschreiben\.mjs/);
});

test('mehrere sitemap-N.xml, Seiten ohne Schrägstrich, Index bleibt unberührt', () => {
  const index = '<?xml version="1.0"?><sitemapindex><sitemap><loc>https://t.de/sitemap-0.xml</loc></sitemap><sitemap><loc>https://t.de/sitemap-1.xml</loc></sitemap></sitemapindex>';
  const p = projekt({
    seiten: { 'a.html': 'A', 'b.html': 'B' },
    sitemaps: { 'sitemap-index.xml': index, 'sitemap-0.xml': urlset(['https://t.de/a']), 'sitemap-1.xml': urlset(['https://t.de/b']) },
    stand: { '/a/': { pruefsumme: String(summe('A')), datum: DATUM }, '/b': { pruefsumme: String(summe('B')), datum: DATUM } },
  });
  assert.equal(lauf(p).gesetzt, 2);
  assert.match(xml(p, 'sitemap-0.xml'), /<lastmod>/);
  assert.match(xml(p, 'sitemap-1.xml'), /<lastmod>/);
  assert.equal(xml(p, 'sitemap-index.xml'), index);
  assert.equal(messeSeiten(join(p, 'dist')).sitemaps, 2);
});

test('ohne Datei: Sitemap bytegleich und keine Meldung', () => {
  const vorher = urlset(['https://t.de/']);
  const p = projekt({ seiten: { 'index.html': 'Start' }, sitemaps: { 'sitemap-0.xml': vorher } });
  assert.deepEqual(lauf(p), { gesetzt: 0, meldungen: [] });
  assert.equal(xml(p), vorher);
  assert.match(warnungen(lauf(p, { datei: 'src/data/tippfehler.json' }))[0], /tippfehler\.json fehlt/, 'ein ausdrücklicher Pfad ins Leere ist kein stiller Fall');
});

test('vorhandenes <lastmod> bleibt stehen; Bautag auf allen Seiten wird gemeldet, auch ohne Datei', () => {
  const fremd = urlset(['https://t.de/', 'https://t.de/a/'], '<lastmod>2026-12-28</lastmod>');
  const p = projekt({
    seiten: { 'index.html': 'Start', 'a/index.html': 'A' },
    sitemaps: { 'sitemap-0.xml': fremd },
    stand: { '/': { pruefsumme: String(summe('Start')), datum: DATUM }, '/a/': { pruefsumme: String(summe('A')), datum: DATUM } },
  });
  assert.match(warnungen(lauf(p)).join(), /Alle 2 <lastmod> in der Sitemap sind der heutige Bautag/);
  assert.equal(xml(p), fremd);
  const ohneDatei = projekt({ seiten: { 'index.html': 'Start' }, sitemaps: { 'sitemap-0.xml': fremd } });
  assert.match(warnungen(lauf(ohneDatei)).join(), /Bautag/);
  // Gegenprobe: ein abweichendes Datum, und die Angaben sind offenbar gepflegt.
  const gepflegt = projekt({ seiten: { 'index.html': 'Start' }, sitemaps: { 'sitemap-0.xml': fremd.replace('2026-12-28', '2026-11-02') } });
  assert.deepEqual(warnungen(lauf(gepflegt)), []);
});

test('unlesbare Datei: Klartext statt Abbruch, Sitemap bleibt ohne Datum', () => {
  const faelle = {
    'kein gültiges JSON': '{',
    'erwartet werden die Felder': '{"seiten":[]}',
    'kein Datum mit Uhrzeit und Zeitzone': `{"verfahren":${VERFAHREN},"seiten":{"/":{"pruefsumme":"x","datum":"2026-05-04"}}}`,
    'hat keine Prüfsumme': `{"verfahren":${VERFAHREN},"seiten":{"/":{}}}`,
    'anderen Rechenweg': `{"verfahren":${VERFAHREN + 1},"seiten":{}}`,
  };
  for (const [meldung, stand] of Object.entries(faelle)) {
    const p = projekt({ seiten: { 'index.html': 'Start' }, sitemaps: { 'sitemap-0.xml': urlset(['https://t.de/']) }, stand });
    const r = lauf(p);
    assert.equal(warnungen(r).length, 1, meldung);
    assert.ok(warnungen(r)[0].includes(meldung), warnungen(r)[0]);
    assert.doesNotMatch(xml(p), /<lastmod>/);
  }
});

test('Datei da, aber keine Sitemap: Hinweis auf die Reihenfolge der Integrationen', () => {
  const p = projekt({ seiten: { 'index.html': 'Start' }, sitemaps: {}, stand: {} });
  assert.match(warnungen(lauf(p))[0], /`sitemap\(\)` muss in astro\.config vor `aiDiscovery\(\)` stehen/);
});

test('Datei: sortiert, eine Zeile je Seite, liest sich selbst wieder', () => {
  const seiten = { '/b/': { pruefsumme: 'bb', datum: null }, '/': { pruefsumme: 'aa', datum: DATUM } };
  const text = schreibeStand(seiten);
  assert.ok(text.indexOf('"/":') < text.indexOf('"/b/":'));
  assert.deepEqual(leseStand(text), { verfahren: VERFAHREN, seiten });
  assert.deepEqual(leseStand(schreibeStand({})).seiten, {});
});
