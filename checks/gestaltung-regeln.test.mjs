// @ts-check
/**
 * Tests zu gestaltung-regeln.mjs und breadcrumb-regeln.mjs: Jede Regel meldet ihren Fehler, keine Ausnahme meldet etwas.
 *   pnpm --dir checks test:gestaltung-logik
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { bereiteVor } from './layout-befunde.mjs';
import { gestaltungsRegeln, befundZeilen, hoverBefunde, SOLL_TOKENS, HEIL, KAPUTT, OHNE_TOKEN, HOVER } from './gestaltung-regeln.mjs';
import { breadcrumbLesen, breadcrumbBefunde, imBuild } from './breadcrumb-regeln.mjs';
import { istMessung } from './flotte-gestaltung.mjs';

/** @type {import('@playwright/test').Browser} */
let browser;
/** @type {import('@playwright/test').Page} */
let page;
before(async () => {
  browser = await chromium.launch();
  page = await browser.newPage({ viewport: { width: 1200, height: 900 }, reducedMotion: 'no-preference' });
});
after(async () => { await browser?.close(); });

/** @param {string} html */
async function messe(html) {
  await page.setContent(html);
  await bereiteVor(page);
  return page.evaluate(gestaltungsRegeln, SOLL_TOKENS);
}

test('heile Seite samt Ausnahmen: kein Befund, aber alles gezählt', async () => {
  const b = await messe(HEIL);
  assert.deepEqual(befundZeilen(b), []);
  assert.equal(b.massstab, 'token');
  for (const [art, n] of Object.entries(b.gezaehlt)) assert.ok(n > 0, `${art}: nichts gemessen`);
});

for (const [fall, { typ, html }] of Object.entries(KAPUTT)) {
  test(`meldet ${fall}`, async () => {
    const typen = (await messe(html)).befunde.map((b) => b.typ);
    assert.ok(typen.includes(/** @type {any} */ (typ)), `gemeldet: ${typen}`);
    // Nur der eingebaute Fehler: Beim überschriebenen Token weichen die Karten zu Recht mit ab.
    if (typ !== 'token') assert.deepEqual([...new Set(typen)], [typ]);
  });
}

test('ohne Tokens: ungeprüft benannt, Ausreißer trotzdem gemeldet', async () => {
  const b = await messe(OHNE_TOKEN);
  assert.equal(b.massstab, 'einheitlich');
  assert.deepEqual(b.ungeprueft, SOLL_TOKENS.map((t) => t.name));
  assert.deepEqual(b.befunde.map((x) => x.typ), ['karte']);
});

test('ohne Tokens: Abschnitte ohne Abstand sind kein Maßstab', async () => {
  const s = (/** @type {string} */ p) => `<section style="padding:${p}"><p>Text</p></section>`;
  const b = await messe(`<main>${s('0')}${s('0')}${s('0')}${s('64px 0')}${s('64px 0')}${s('80px 0')}</main>`);
  assert.deepEqual(b.befunde.map((x) => [x.ist, x.soll]), [['80/80px', '64/64px (häufigste der Seite)']]);
});

test('leerer Grund ist keine Ausnahme', async () => {
  const b = await messe(HEIL.replace('data-gestaltung="paket"', 'data-gestaltung=""'));
  assert.deepEqual(b.befunde.map((x) => x.typ), ['karte']);
});

for (const [fall, { soll, html, nichtsGeprueft }] of Object.entries(HOVER)) {
  test(`Überfahren: ${fall}`, async () => {
    await page.setContent(html);
    await bereiteVor(page);
    const { geprueft, zeilen } = await hoverBefunde(page);
    if (soll) assert.match(zeilen.join('\n'), new RegExp(soll));
    else assert.deepEqual(zeilen, []);
    assert.equal(geprueft > 0, !nichtsGeprueft);
  });
}

test('mit reduzierter Bewegung ist die Neigung unsichtbar (Grund für no-preference in der Spec)', async () => {
  const p = await browser.newPage({ viewport: { width: 1200, height: 900 }, reducedMotion: 'reduce' });
  await p.setContent(HOVER['Link-Karte neigt sich, nur ohne reduzierte Bewegung'].html);
  await bereiteVor(p);
  assert.deepEqual((await hoverBefunde(p)).zeilen, []);
  await p.close();
});

/** @param {string} pfad @param {string} html @param {string[]} [vorhanden] */
async function brotkrumen(pfad, html, vorhanden = ['/ablauf']) {
  await page.setContent(html);
  return breadcrumbBefunde(pfad, await page.evaluate(breadcrumbLesen), async (h) => vorhanden.includes(h));
}
const nav = (/** @type {string} */ mitte, attr = '') =>
  `<nav aria-label="Breadcrumb" ${attr}><ol><li><a href="/">Startseite</a></li>${mitte}<li><span aria-current="page">Muster</span></li></ol></nav>`;

test('Breadcrumb: richtig eingeordnet schweigt', async () => {
  assert.deepEqual(await brotkrumen('/muster', nav('<li><a href="/ablauf">Ablauf</a></li>', 'data-seitenpfad')), []);
  assert.deepEqual(await brotkrumen('/kontakt', nav('', 'data-seitenpfad data-eigenstaendig="hauptseite"')), []);
  assert.deepEqual(await brotkrumen('/kontakt', nav('')), [], 'ohne Seitenbaum prüft die Flachheits-Regel nicht');
  assert.deepEqual(await brotkrumen('/kontakt', ''), []);
  assert.deepEqual(await brotkrumen('/danke/kontakt', '<meta name="robots" content="noindex">'), []);
});
test('Breadcrumb: vier Fehler werden gemeldet', async () => {
  assert.match((await brotkrumen('/blog/a', '')).join(), /^ohne-breadcrumb/);
  assert.match((await brotkrumen('/s/a', nav('<li><a href="/#studios">Studios</a></li>'))).join(), /^eltern-nur-anker/);
  assert.match((await brotkrumen('/s/a', nav('<li><a href="/weg">Weg</a></li>'))).join(), /^eltern-fehlt/);
  assert.match((await brotkrumen('/muster', nav('', 'data-seitenpfad'))).join(), /^unbegruendet-flach/);
});

test('Breadcrumb: Ziel wird im Build gesucht, nie auf der Live-Seite', () => {
  const hier = 'http://localhost:4173/leistungen/stick';
  const ziel = (/** @type {string} */ href, canonical = 'https://www.example.com/leistungen/stick') => imBuild(href, hier, canonical);
  assert.equal(ziel('/leistungen'), 'http://localhost:4173/leistungen');
  assert.equal(ziel('../ablauf'), 'http://localhost:4173/ablauf');
  assert.equal(ziel('https://example.com/leistungen?x=1'), 'http://localhost:4173/leistungen?x=1');
  assert.equal(ziel('https://fremd.example/leistungen'), null);
  assert.equal(ziel('https://example.com/leistungen', ''), null);
  assert.equal(ziel('mailto:a@example.com'), null);
  assert.equal(ziel('http://['), null);
});
test('Flottenscan: Statistik bleibt draußen, Kundenseiten nicht', () => {
  assert.equal(istMessung('https://kunde.example/leistungen/google-ads', 'document'), false);
  assert.equal(istMessung('https://kunde.example/_astro/google-ads.css', 'stylesheet'), false);
  assert.equal(istMessung('https://plausible.io/js/script.js', 'script'), true);
  assert.equal(istMessung('https://www.googletagmanager.com/gtm.js', 'script'), true);
  assert.equal(istMessung('https://kunde.example/api/event', 'fetch'), true);
});
