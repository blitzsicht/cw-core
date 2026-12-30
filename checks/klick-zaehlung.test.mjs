// @ts-check
/**
 * Tests zu klick-zaehlung.mjs: Jeder der belegten Fehler wird gemeldet, eine heile Seite meldet nichts.
 *   pnpm --dir checks test:klicks-logik
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import {
  bereiteZaehlung, messeZaehlung, befundZeilen, laedtZaehlskript, verdrahtung, HEIL, HEIL_ALT, KAPUTT, KAPPE,
} from './klick-zaehlung.mjs';

/** @type {import('@playwright/test').Browser} */
let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

/** @param {string} html @param {'pa' | 'alt'} [fassung] */
async function messe(html, fassung) {
  const page = await browser.newPage();
  try {
    await bereiteZaehlung(page, { fassung, seiten: { '/probe/': html } });
    return await messeZaehlung(page, 'http://127.0.0.1:9/probe/');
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

test('Zählskript im HTML erkennen', () => {
  assert.ok(laedtZaehlskript('<script async src="/js/script.js"></script>'));
  assert.ok(laedtZaehlskript('<script async src="https://events.example.org/js/pa-Ab_1-x.js"></script>'));
  assert.ok(!laedtZaehlskript('<script src="/js/plausible-init.js"></script><script src="/js/nav.js"></script>'));
});

test('Verdrahtung aus vercel.json', () => {
  const skript = { source: '/js/script.js', destination: 'https://events.example.org/js/pa-x.js' };
  const ereignis = { source: '/api/event', destination: 'https://events.example.org/api/event' };
  assert.deepEqual(verdrahtung({ rewrites: [skript, ereignis] }), { eingerichtet: true, fassung: 'pa', fehlt: [] });
  assert.deepEqual(verdrahtung({ rewrites: { beforeFiles: [skript] }, routes: [{ src: '/api/event', dest: 'x' }] }).fehlt, []);
  assert.deepEqual(verdrahtung({ rewrites: [skript] }).fehlt, ['/api/event']);
  assert.deepEqual(verdrahtung({ rewrites: [ereignis] }).fehlt, ['/js/script.js']);
  assert.equal(verdrahtung({ rewrites: [{ ...skript, destination: 'https://e.org/js/script.outbound-links.file-downloads.js' }] }).fassung, 'alt');
  assert.equal(verdrahtung(null).eingerichtet, false);
});
