// @ts-check
/**
 * Bot-Token abwarten und erneuern, Meldung ins Bild holen (`src/utils/forms/absenden.js`).
 * Lauf: `node --test tests/utils/formular-absenden.test.js`
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { aufTokenWarten, insBildHolen, tokenErneuern } from '../../src/utils/forms/absenden.js';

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

test('erneuert genau das Widget dieses Formulars', () => {
  const widget = {};
  /** @type {unknown[]} */ const gerufen = [];
  assert.equal(tokenErneuern(formular({ widget }), { reset: (w) => { gerufen.push(w); } }), true);
  assert.deepEqual(gerufen, [widget]);
  assert.equal(tokenErneuern(formular({ widget }), undefined), false);
  assert.equal(tokenErneuern(formular({ widget }), { reset() { throw new Error('nicht gerendert'); } }), false);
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
  const warten = absenden.indexOf('await aufTokenWarten(form)');
  assert.ok(warten > -1 && warten < absenden.indexOf('const data = new FormData(form)'));
  assert.ok(absenden.indexOf('tokenErneuern(form') > absenden.indexOf('} catch (err)'));
  assert.match(absenden, /insBildHolen\(success/);
});
