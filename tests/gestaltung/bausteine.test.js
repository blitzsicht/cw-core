// @ts-check
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { renderer, schliessen } from '../blocks/_render-astro.js';
import { ueberschrift } from '../../src/utils/ueberschrift.js';
import { rasterSpalten } from '../../src/utils/raster-spalten.js';
import { pfadFuer } from '../../src/utils/seitenpfad.js';

after(schliessen);
/** @param {string} datei @param {Record<string, unknown>} [props] */
const render = async (datei, props) => (await renderer()).render(datei, props);
const P = 'src/components/primitives/';
const B = 'src/components/blocks/';

test('ueberschrift: nur geschlossene <b> und <strong>, alles andere bleibt Text (#178)', () => {
  assert.equal(ueberschrift('Der Weg <b>zu uns</b>'), 'Der Weg <b>zu uns</b>');
  assert.equal(ueberschrift('<strong>A</strong> & „B“'), '<strong>A</strong> &amp; „B“');
  assert.equal(ueberschrift('<script>x</script>'), '&lt;script&gt;x&lt;/script&gt;');
  assert.equal(ueberschrift('<b onclick="x">A</b>'), '&lt;b onclick=&quot;x&quot;&gt;A&lt;/b&gt;');
  assert.equal(ueberschrift('offen <b>A'), 'offen &lt;b&gt;A');
  assert.equal(ueberschrift(undefined), '');
});

test('Block: betontes Wort im Markup, Skript nicht', async () => {
  const html = await render(`${B}FAQ.astro`, { heading: 'Gut <b>zu wissen</b><script>x</script>', items: [{ q: 'A?', a: 'B' }] });
  assert.match(html, /Gut <b>zu wissen<\/b>&lt;script&gt;/);
});

test('rasterSpalten: nie eine einzelne Karte in der letzten Reihe', () => {
  assert.equal(rasterSpalten(4), 2);
  assert.equal(rasterSpalten(5), 3);
  assert.equal(rasterSpalten(7), 4);
  for (let n = 2; n <= 40; n++) for (const w of /** @type {const} */ ([2, 3, 4])) {
    const s = rasterSpalten(n, w);
    // 13, 25, 37: durch 2, 3 und 4 bleibt immer genau eine übrig, da hilft nur die Mitte.
    if (n % 12 !== 1) assert.ok(n <= s || n % s !== 1, `${n} Karten, Wunsch ${w} → ${s}`);
  }
});

test('Karte: mit href ein Link, ohne href keine Link-Klasse', async () => {
  const link = await render(`${P}Karte.astro`, { href: '/a', variante: 'bild' });
  assert.match(link, /<a[^>]*href="\/a"[^>]*class="[^"]*cw-karte--bild cw-karte--link/);
  const ruhig = await render(`${P}Karte.astro`, { betont: true });
  assert.match(ruhig, /<div[^>]*class="cw-karte cw-karte--betont/);
  assert.doesNotMatch(ruhig, /cw-karte--link|href/);
});

test('Knopf: Link oder Button, Chip ist gekennzeichnet', async () => {
  assert.match(await render(`${P}Knopf.astro`, { href: '/a' }), /<a[^>]*btn-accent/);
  assert.match(await render(`${P}Knopf.astro`, { variante: 'sekundaer' }), /<button[^>]*type="button"[^>]*cw-knopf-sekundaer/);
  assert.match(await render(`${P}Knopf.astro`, { variante: 'sekundaer', aufDunkel: true }), /btn-outline/);
  assert.match(await render(`${P}Knopf.astro`, { variante: 'chip' }), /data-knopf="chip"/);
});

const BAUM = {
  '/ablauf': { titel: 'Ablauf', eigenstaendig: 'Hauptseite' },
  '/muster/': { titel: 'Muster', eltern: '/ablauf' },
};
test('pfadFuer: Stufen aus dem Baum, letzte ohne Link', () => {
  assert.deepEqual(pfadFuer('/muster', BAUM), {
    items: [{ label: 'Startseite', href: '/' }, { label: 'Ablauf', href: '/ablauf' }, { label: 'Muster' }],
    ausSeitenbaum: true, eigenstaendig: undefined,
  });
  assert.equal(pfadFuer('/ablauf/', BAUM).eigenstaendig, 'Hauptseite');
});
test('pfadFuer: Fehler brechen ab', () => {
  assert.throws(() => pfadFuer('/fehlt', BAUM), /fehlt im Seitenbaum/);
  assert.throws(() => pfadFuer('/a', { '/a': { titel: 'A', eltern: '/b' } }), /Elternseite von \/a/);
  assert.throws(() => pfadFuer('/a', { '/a': { titel: 'A' } }), /braucht/);
  assert.throws(() => pfadFuer('/a', { '/a': { titel: 'A', eltern: '/b' }, '/b': { titel: 'B', eltern: '/a' } }), /Kreis/);
});

test('Breadcrumbs: Merkmale für den Wächter nur aus dem Baum, sichtbarer Pfad gleich Schema', async () => {
  const html = await render(`${B}Breadcrumbs.astro`, { ...pfadFuer('/ablauf', BAUM), siteUrl: 'https://example.com' });
  assert.match(html, /<nav[^>]*data-seitenpfad[^>]*data-eigenstaendig="Hauptseite"/);
  const schema = JSON.parse(html.match(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/)?.[1] ?? '{}');
  assert.deepEqual(schema.itemListElement, [
    { '@type': 'ListItem', position: 1, name: 'Startseite', item: 'https://example.com/' },
    { '@type': 'ListItem', position: 2, name: 'Ablauf' },
  ]);
  const vonHand = await render(`${B}Breadcrumbs.astro`, { items: [{ label: 'Start', href: '/' }, { label: 'X' }], siteUrl: 'https://example.com' });
  assert.doesNotMatch(vonHand, /data-seitenpfad|data-eigenstaendig/);
});

test('BentoGrid: Bild ohne Alternativtext bricht ab (#89)', async () => {
  const image = { src: '/x.jpg', width: 800, height: 500, format: 'jpg' };
  await assert.rejects(render(`${B}BentoGrid.astro`, { items: [{ title: 'A', image }] }), /ohne imageAlt/);
  assert.match(await render(`${B}BentoGrid.astro`, { items: [{ title: 'A', image, imageAlt: 'Motiv', icon: 'x' }] }), /alt="Motiv"/);
});
