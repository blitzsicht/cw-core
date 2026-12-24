// @ts-check
/**
 * Kommen Gestaltungstokens und Rollenfarben beim Kunden an? Geprüft mit einem echten Tailwind-Build, in beiden
 * Schreibweisen. Zwei bekannte Fallen: Tailwind wirft @theme-Werte weg, die nur Astro-<style> liest (cw-core#83), und ein
 * Standard ohne Schicht schlüge den Wert des Kunden.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { compile } from 'tailwindcss';
import { SOLL_TOKENS } from '../../checks/gestaltung-regeln.mjs';

const tailwind = createRequire(import.meta.url).resolve('tailwindcss/index.css');
const BASIS = resolve('src/styles/tokens-base.css');

/** @param {string} kunde */
async function bauen(kunde) {
  const { build } = await compile(`@import "tailwindcss";\n@import "${BASIS}";\n${kunde}`, {
    base: process.cwd(),
    loadStylesheet: async (id, base) => {
      const path = id === 'tailwindcss' ? tailwind : resolve(base, id);
      return { path, base: dirname(path), content: readFileSync(path, 'utf8') };
    },
  });
  return build([]);
}

/**
 * Wert, der an :root gewinnt: ungeschichtet vor Schicht, dann höhere Spezifität, dann später.
 * @param {string} css @param {string} token
 */
function gewinner(css, token) {
  const ohne = css.replace(/\/\*[\s\S]*?\*\//g, '');
  /** @type {string[]} */
  const stapel = [];
  /** @type {Array<{ wert: string, rang: number[] }>} */
  const treffer = [];
  let puffer = '';
  let nr = 0;
  const lesen = () => {
    const m = puffer.trim().match(/^(--[\w-]+)\s*:\s*([\s\S]+)$/);
    const sel = stapel.at(-1) ?? '';
    if (m?.[1] === token && /:root/.test(sel)) treffer.push({ wert: m[2].trim(), rang: [stapel.some((s) => s.startsWith('@layer')) ? 0 : 1, sel.includes(':where') ? 0 : 1, nr++] });
    puffer = '';
  };
  for (const z of ohne) {
    if (z === '{') { stapel.push(puffer.trim()); puffer = ''; }
    else if (z === '}') { lesen(); stapel.pop(); }
    else if (z === ';') lesen();
    else puffer += z;
  }
  return treffer.sort((a, b) => b.rang[0] - a.rang[0] || b.rang[1] - a.rang[1] || b.rang[2] - a.rang[2])[0]?.wert;
}

const MARKE = ['--h2-size', '--ecke', '--knopf-ecke', '--linie', '--hover-schatten'];
// Färben ganze Flächen und werden bewusst nicht verankert, siehe tokens-base.css. Umstellen ist eine eigene Entscheidung.
// Die Schriftfarben von Kopf- und Fußzeile gehören dazu: Käme nur die Schrift an und die Fläche nicht, stünde Dunkel auf Dunkel.
const FLAECHEN = ['footer-bg', 'footer-text-bottom', 'footer-text-muted', 'header-bg', 'header-bg-mobile', 'header-link', 'header-text', 'hero-gradient-end', 'primary-dark', 'primary-light'].map((f) => `--color-${f}`);
// Aus den Bausteinen gelesen statt aufgezählt: Eine neue Farbe ohne Eintrag in gestaltung.css wird rot.
const FARBEN = [...new Set(['src/components', 'src/layouts'].flatMap((o) =>
  readdirSync(o, { recursive: true, encoding: 'utf8' }).filter((n) => n.endsWith('.astro')).flatMap((n) =>
    [...readFileSync(`${o}/${n}`, 'utf8').matchAll(/var\((--(?:color|font)-[a-z0-9-]+)/g)].map((m) => m[1]))))].filter((f) => !FLAECHEN.includes(f));

test('Standardwerte kommen an und sind die, gegen die der Wächter misst', async () => {
  const css = await bauen('');
  for (const { name, wert } of SOLL_TOKENS) assert.equal(gewinner(css, name), wert, name);
});

for (const [art, huelle] of /** @type {const} */ ([['@theme', '@theme'], [':root', ':root']])) {
  test(`Wert des Kunden in ${art} gewinnt und bleibt im CSS`, async () => {
    assert.ok(FARBEN.length > 20, `nur ${FARBEN.length} Farben gefunden`);
    const alle = [...new Set([...MARKE, ...SOLL_TOKENS.map((t) => t.name), ...FARBEN])];
    const css = await bauen(`${huelle} { ${alle.map((t) => `${t}: 7px;`).join(' ')} }`);
    assert.deepEqual(alle.filter((t) => gewinner(css, t) !== '7px'), [], `aus ${art} kommt nicht an`);
  });
}

test('Gegenprobe: Tailwind wirft einen unbenutzten @theme-Wert wirklich weg', async () => {
  assert.equal(gewinner(await bauen('@theme { --niemand-liest-mich: 7px; }'), '--niemand-liest-mich'), undefined);
});

test('Gegenprobe: ein Standard ohne Schicht schlüge den Kunden', async () => {
  assert.equal(gewinner(await bauen('@theme { --ecke: 7px; } :where(:root) { --ecke: 1px; }'), '--ecke'), '1px');
});

test('Flächenfarben bleiben unverankert: 1.0 färbt keine Fußzeile und keine Kopfzeile um', async () => {
  const css = await bauen(`@theme { ${FLAECHEN.map((f) => `${f}: 7px;`).join(' ')} }`);
  assert.deepEqual(FLAECHEN.filter((f) => css.includes(`${f}: 7px`)), []);
});
