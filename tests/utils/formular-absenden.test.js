// @ts-check
/**
 * Bot-Token abwarten und erneuern, Meldung ins Bild holen (`src/utils/forms/absenden.js`).
 * Lauf: `node --test tests/utils/formular-absenden.test.js`
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { aufTokenWarten, insBildHolen, tokenErneuern, sendenMitFrist } from '../../src/utils/forms/absenden.js';

/** Formular-Attrappe: nur die zwei Selektoren, die das Modul abfragt. */
const formular = (/** @type {{ widget?: object | null, feld?: { value: string } | null }} */ { widget = {}, feld = null }) =>
  /** @type {any} */ ({ querySelector: (/** @type {string} */ s) => (s === '.cf-turnstile' ? widget : feld) });

test('ohne Widget wird nicht gewartet', async () => {
  assert.equal(await aufTokenWarten(formular({ widget: null }), { maxMs: 0 }), true);
});

test('wartet, bis der Token da ist', async () => {
  const feld = { value: '' };
  setTimeout(() => { feld.value = 'tok'; }, 30);
  assert.equal(await aufTokenWarten(formular({ feld }), { maxMs: 2000, schrittMs: 5 }), true);
  assert.equal(feld.value, 'tok');
});

test('gibt nach maxMs auf, statt den Besucher hängen zu lassen', async () => {
  assert.equal(await aufTokenWarten(formular({}), { maxMs: 20, schrittMs: 5 }), false);
});

test('wartet nicht, wenn Turnstile nicht laden konnte (Werbeblocker, CSP)', async () => {
  const start = Date.now();
  assert.equal(await aufTokenWarten(formular({}), { maxMs: 5000, schrittMs: 5, gescheitert: () => true }), false);
  assert.ok(Date.now() - start < 1000);
});

test('hört auf zu warten, sobald das Laden scheitert', async () => {
  let kaputt = false;
  setTimeout(() => { kaputt = true; }, 30);
  const start = Date.now();
  assert.equal(await aufTokenWarten(formular({}), { maxMs: 5000, schrittMs: 5, gescheitert: () => kaputt }), false);
  assert.ok(Date.now() - start < 1000);
});

test('behält eine Prüfung, die nicht mitgeschickt wurde', () => {
  let resets = 0;
  const turnstile = { reset: () => { resets += 1; } };
  // Ohne Token gesendet, der Besucher hakt erst während der Anfrage an.
  assert.equal(tokenErneuern(formular({ feld: { value: 'neu' } }), turnstile, ''), false);
  // Turnstile hat während der Anfrage von selbst erneuert.
  assert.equal(tokenErneuern(formular({ feld: { value: 'neu' } }), turnstile, 'alt'), false);
  assert.equal(resets, 0);
});

test('erneuert genau das Widget dieses Formulars', () => {
  const widget = {};
  const feld = { value: 'tok' };
  /** @type {unknown[]} */ const gerufen = [];
  assert.equal(tokenErneuern(formular({ widget, feld }), { reset: (w) => { gerufen.push(w); } }, 'tok'), true);
  assert.deepEqual(gerufen, [widget]);
  assert.equal(tokenErneuern(formular({ widget, feld }), undefined, 'tok'), false);
  assert.equal(tokenErneuern(formular({ widget, feld }), { reset() { throw new Error('nicht gerendert'); } }, 'tok'), false);
});

test('scrollt nur, wenn die Meldung nicht ganz im Bild ist', () => {
  let gescrollt = 0;
  const el = (/** @type {number} */ top, /** @type {number} */ bottom) =>
    /** @type {any} */ ({ getBoundingClientRect: () => ({ top, bottom }), scrollIntoView: () => { gescrollt += 1; } });
  assert.equal(insBildHolen(el(100, 300), 844), false);
  assert.equal(insBildHolen(el(-153, 86), 844), true);
  assert.equal(insBildHolen(el(700, 900), 844), true);
  assert.equal(gescrollt, 2);
});

test('ContactForm verdrahtet: warten vor dem Lesen der Felder, erneuern im Fehlerzweig', () => {
  const src = readFileSync(resolve(import.meta.dirname, '../../src/components/forms/ContactForm.astro'), 'utf-8');
  const absenden = src.slice(src.indexOf("form.addEventListener('submit'"));
  const warten = absenden.indexOf('await aufTokenWarten(form,');
  assert.ok(warten > -1 && warten < absenden.indexOf('const data = new FormData(form)'));
  assert.ok(absenden.indexOf('tokenErneuern(form') > absenden.indexOf('} catch (err)'));
  assert.match(absenden, /insBildHolen\(success/);
  assert.match(absenden, /gesendeterToken = String\(data\.get\('cf-turnstile-response'\)/);
});

test('beide Lader merken sich am gemeinsamen __cwTsLoad, dass api.js nicht kam', () => {
  for (const datei of ['ContactForm', 'TurnstilePreClearance']) {
    const src = readFileSync(resolve(import.meta.dirname, `../../src/components/forms/${datei}.astro`), 'utf-8');
    const inline = /<script is:inline>([\s\S]*?)<\/script>/.exec(src)?.[1] ?? '';
    /** @type {any} */ let skript;
    /** @type {any} */ const w = { addEventListener() {}, IntersectionObserver: class { observe() {} } };
    const document = {
      readyState: 'loading',
      createElement: () => (skript = {}),
      head: { appendChild() {} },
      querySelector: () => ({ closest: () => null }),
      querySelectorAll: () => [],
    };
    new Function('window', 'document', 'IntersectionObserver', inline)(w, document, w.IntersectionObserver);
    w.__cwTsLoad();
    assert.ok(!w.__cwTsLoad.gescheitert, datei);
    skript.onerror();
    assert.equal(w.__cwTsLoad.gescheitert, true, datei);
  }
});

test('Verbindung stockt mitten in der Antwort: die Frist greift trotzdem', async () => {
  const server = createServer((_req, res) => { res.writeHead(200, { 'content-type': 'application/json' }); res.write('{"ok":'); });
  await new Promise((ja) => { server.listen(0, '127.0.0.1', () => ja(undefined)); });
  const { port } = /** @type {import('node:net').AddressInfo} */ (server.address());
  try {
    await assert.rejects(sendenMitFrist(`http://127.0.0.1:${port}/`, { method: 'POST' }, 200));
  } finally { server.closeAllConnections(); server.close(); }
});
