// @ts-check
/**
 * Tests zu klick-zaehlung.mjs: Jeder der belegten Fehler wird gemeldet, eine heile Seite meldet nichts.
 *   pnpm --dir checks test:klicks-logik
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import {
  bereiteZaehlung, messeZaehlung, befundZeilen, laedtZaehlskript, verdrahtung, klicksAbgewaehlt, HEIL, HEIL_ALT, KAPUTT, KAPPE,
} from './klick-zaehlung.mjs';

/** @type {import('@playwright/test').Browser} */
let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

/** @param {string} html @param {'pa' | 'alt'} [fassung] @param {number} [nachlauf] ms bis zur Zählung neuer Fenster */
async function messe(html, fassung, nachlauf = 0) {
  const page = await browser.newPage();
  /** @type {string[]} neue Fenster und Anfragen an fremde Adressen. Fenster öffnen erst nach dem Klick, daher der Nachlauf. */
  const draussen = [];
  page.on('popup', () => { draussen.push('Fenster'); });
  page.context().on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1:9/')) draussen.push(r.url()); });
  try {
    await bereiteZaehlung(page, { fassung, seiten: { '/probe/': html } });
    const m = await messeZaehlung(page, 'http://127.0.0.1:9/probe/');
    if (nachlauf) await page.waitForTimeout(nachlauf);
    return { ...m, draussen };
  } finally {
    await page.close();
  }
}

test('heile Seite: jede Linkart geklickt, kein Befund, Teilen-Link nicht geklickt', async () => {
  const m = await messe(HEIL);
  assert.deepEqual(befundZeilen(m), []);
  assert.deepEqual(m.klicks.map((k) => k.art), ['Telefon', 'E-Mail', 'WhatsApp', 'PDF', 'fremde Seite']);
  assert.deepEqual(m.meldungen.map((x) => x.ziel), Array(6).fill('/api/event'));
});

test('alte Skriptfassung mit eigenen Ereignisnamen (customer-siluri): kein Befund', async () => {
  const m = await messe(HEIL_ALT, 'alt');
  assert.deepEqual(befundZeilen(m), []);
  assert.deepEqual(m.klicks.flatMap((k) => k.treffer), ['Telefon Klick', 'E-Mail Klick', 'WhatsApp Klick', 'File Download', 'Outbound Link: Click']);
});

for (const [fall, { html, meldet }] of Object.entries(KAPUTT)) {
  test(`meldet: ${fall}`, async () => {
    const zeilen = befundZeilen(await messe(html));
    assert.ok(zeilen.some((z) => meldet.test(z)), `gemeldet: ${zeilen.join(' | ') || 'nichts'}`);
  });
}

test('CTA Click neben Phone Click ist keine Doppelzählung, ein zweiter Name für den Anruf schon', async () => {
  const zusatz = (/** @type {string} */ name) => HEIL.replace('</body>', `<script>document.querySelector('a[href^="tel:"]').addEventListener('click',()=>window.plausible('${name}'))</script></body>`);
  assert.deepEqual(befundZeilen(await messe(zusatz('CTA Click'))), []);
  assert.match(befundZeilen(await messe(zusatz('Anruf'))).join('\n'), /^Telefon: 2 Meldungen je Klick \(Anruf \+ Phone Click\)/);
});

test('Links auf die eigene Domain sind keine fremden Seiten', async () => {
  const m = await messe(HEIL.replace('</head>', '<link rel="canonical" href="https://www.example.org/probe/"></head>'));
  assert.ok(!m.klicks.some((k) => k.art === 'fremde Seite'));
});

test('Kappung wird genannt', async () => {
  const m = await messe(HEIL.replace('<body>', `<body>${'<a href="tel:1">x</a>'.repeat(KAPPE)}`));
  assert.deepEqual(m.gekappt, [`Telefon: ${KAPPE} von ${KAPPE + 1} Links geklickt`]);
});

for (const [name, ziel] of [['stopPropagation', ''], ['stopImmediatePropagation', ' target="_blank"']]) test(`Handler mit ${name}${ziel}: kein Absturz, nichts geht nach außen, der Link wird als ungezählt genannt`, async () => {
  const m = await messe(HEIL.replace('href="https://example.org/"', `href="https://example.org/"${ziel}`)
    .replace('</body>', `<script>document.querySelector('a[href="https://example.org/"]').addEventListener('click',(e)=>e.${name}())</script></body>`), 'pa', 800);
  assert.deepEqual(m.draussen, []);
  assert.deepEqual(befundZeilen(m), ['fremde Seite: 0 Meldungen je Klick, erwartet 1. 1 Link, z. B. https://example.org/']);
});

test('Handler, der selbst weiterleitet: kein Absturz, alle Linkarten geklickt', async () => {
  const m = await messe(HEIL.replace('</body>', `<script>document.querySelector('a[href^="tel:"]')
    .addEventListener('click',()=>{location.href='/woanders/'})</script></body>`));
  assert.deepEqual(befundZeilen(m), []);
  assert.equal(m.klicks.length, 5);
});

test('PDF auf fremder Domain: genau eine Meldung genügt, zwei bleiben ein Befund', async () => {
  const fremd = (/** @type {string} */ html) => html.replace('/flyer.pdf', 'https://example.org/flyer.pdf');
  const alt = await messe(fremd(HEIL_ALT), 'alt');
  assert.deepEqual(befundZeilen(alt), []);
  assert.deepEqual(alt.klicks.find((k) => k.art === 'PDF')?.treffer, ['Outbound Link: Click']);
  assert.deepEqual(befundZeilen(await messe(fremd(HEIL))), []);
  const doppelt = fremd(HEIL).replace('</body>', `<script>document.querySelector('a[href$=".pdf"]')
    .addEventListener('click',()=>window.plausible('Outbound Click'))</script></body>`);
  assert.match(befundZeilen(await messe(doppelt)).join('\n'), /^PDF: 2 Meldungen je Klick/);
});

test("trackingMode 'none': ohne Klick-Zähler rot, erst die Abwahl im Repo macht daraus Absicht", async () => {
  const none = (/** @type {string} */ html) => html.replace('<html lang="de">', '<html lang="de" data-cw-tracking="none">');
  const stumm = await messe(none(KAPUTT['kein Klick-Zähler'].html));
  assert.match(befundZeilen(stumm).join('\n'), /^Telefon: 0 Meldungen je Klick[^]*trackingMode 'none'/);
  assert.deepEqual(befundZeilen(stumm, { abgewaehlt: true }), []);
  // Die Abwahl gilt nur für 'none' und nie für doppelte Zählung.
  assert.match(befundZeilen(await messe(KAPUTT['kein Klick-Zähler'].html), { abgewaehlt: true }).join('\n'), /^Telefon: 0 Meldungen/);
  assert.match(befundZeilen(await messe(none(KAPUTT['zweiter Klick-Zähler'].html)), { abgewaehlt: true }).join('\n'), /^Telefon: 2 Meldungen/);
});

test('Zählskript im HTML erkennen', () => {
  assert.ok(laedtZaehlskript('<script async src="/js/script.js"></script>'));
  assert.ok(laedtZaehlskript('<script async src="https://events.example.org/js/pa-Ab_1-x.js"></script>'));
  assert.ok(!laedtZaehlskript('<script src="/js/plausible-init.js"></script><script src="/js/nav.js"></script>'));
});

test('Verdrahtung aus vercel.json', () => {
  const skript = { source: '/js/script.js', destination: 'https://events.example.org/js/pa-x.js' };
  const ereignis = { source: '/api/event', destination: 'https://events.example.org/api/event' };
  assert.deepEqual(verdrahtung({ rewrites: [skript, ereignis] }), { eingerichtet: true, gesperrt: false, fassung: 'pa', fehlt: [] });
  assert.deepEqual(verdrahtung({ rewrites: { beforeFiles: [skript] }, routes: [{ src: '/api/event', dest: 'x' }] }).fehlt, []);
  assert.deepEqual(verdrahtung({ rewrites: [skript] }).fehlt, ['/api/event']);
  assert.deepEqual(verdrahtung({ rewrites: [ereignis] }).fehlt, ['/js/script.js']);
  assert.equal(verdrahtung({ rewrites: [{ ...skript, destination: 'https://e.org/js/script.outbound-links.file-downloads.js' }] }).fassung, 'alt');
  assert.equal(verdrahtung(null).eingerichtet, false);
});

test('Skriptfassung: nur beigelegte Fassungen werden gefahren, andere sind „nicht geprüft“', () => {
  const fassung = (/** @type {string} */ datei) => verdrahtung({ rewrites: [{ source: '/js/script.js', destination: `https://e.org/js/${datei}` }] }).fassung;
  assert.equal(fassung('pa-Ab_1-x.js'), 'pa');
  assert.equal(fassung('script.outbound-links.file-downloads.js'), 'alt');
  assert.equal(fassung('script.file-downloads.outbound-links.js'), 'alt');
  for (const datei of ['script.js', 'script.outbound-links.js', 'script.hash.outbound-links.file-downloads.js', 'plausible.js']) assert.equal(fassung(datei), null, datei);
  assert.equal(verdrahtung({}).fassung, 'pa');
});

test('Vorschau-Sperre: nur noindex für alle Seiten zählt', () => {
  const sperre = (/** @type {string} */ source, value = 'noindex, nofollow') => verdrahtung({ headers: [{ source, headers: [{ key: 'X-Robots-Tag', value }] }] }).gesperrt;
  assert.equal(sperre('/(.*)'), true);
  assert.equal(sperre('/(.*).pdf'), false);
  assert.equal(sperre('/(.*)', 'index'), false);
  // Frisches Kundenrepo: Vorlage ohne Weiterleitungen, die Sperre setzt cw-site-scaffold in den Block für alle Seiten.
  const vorlage = JSON.parse(readFileSync(new URL('../src/templates/vercel.template.json', import.meta.url), 'utf8'));
  assert.deepEqual([verdrahtung(vorlage).eingerichtet, verdrahtung(vorlage).gesperrt], [false, false]);
  vorlage.headers.find((/** @type {any} */ h) => h.source === '/(.*)').headers.push({ key: 'X-Robots-Tag', value: 'noindex, nofollow' });
  assert.deepEqual([verdrahtung(vorlage).eingerichtet, verdrahtung(vorlage).gesperrt], [false, true]);
});

test('Abwahl der Klicks: Datei im Kundenrepo, neben dist/ und dist/client/', () => {
  const repo = mkdtempSync(join(tmpdir(), 'klick-'));
  const dist = join(repo, 'dist', 'client');
  mkdirSync(dist, { recursive: true });
  assert.equal(klicksAbgewaehlt(dist), false);
  mkdirSync(join(repo, '.github'));
  writeFileSync(join(repo, '.github', 'klicks-ungezaehlt'), '');
  assert.equal(klicksAbgewaehlt(dist), true);
  assert.equal(klicksAbgewaehlt(join(repo, 'dist')), true);
});
