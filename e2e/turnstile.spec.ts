/**
 * ContactForm mit Turnstile im Browser (cw-core#324). api.js ist ersetzt: Es geht nichts an
 * Cloudflare, und der Test bestimmt, wann ein Token kommt. Das Inline-Ladeskript und das
 * Client-Skript in ContactForm.astro laufen unverändert.
 */
import { test, expect, type Page } from '@playwright/test';

const API = 'https://challenges.cloudflare.com/turnstile/v0/api.js*';

/** Ersatz für api.js: ein Token-Feld je Widget, `reset()` leert es und liefert den nächsten. */
const ERSATZ = (sofort: boolean) => `
  (() => {
    let n = 0;
    window.__resets = 0;
    const el = document.querySelector('form .cf-turnstile');
    const feld = Object.assign(document.createElement('input'), { type: 'hidden', name: 'cf-turnstile-response' });
    el.append(feld);
    window.__loesen = () => { feld.value = 'tok-' + (++n); };
    window.turnstile = { reset: () => { window.__resets += 1; feld.value = ''; if (${sofort}) window.__loesen(); } };
    if (${sofort}) window.__loesen();
  })();`;

async function ausfuellenUndAbsenden(page: Page) {
  await page.fill('#cf-name', 'Tina Token');
  await page.fill('#cf-email', 'tina@example.org');
  await page.fill('#cf-message', 'E2E-Nachricht Turnstile');
  await page.click('button[type="submit"]');
}

/** Antwortet mit den Status der Reihe nach und merkt sich die mitgeschickten Token. */
async function antworten(page: Page, status: number[], vorAntwort?: () => Promise<void>) {
  const token: string[] = [];
  await page.route('**/api/contact', async (route) => {
    token.push(JSON.parse(route.request().postData() ?? '{}')['cf-turnstile-response'] ?? '');
    const s = status[token.length - 1];
    if (s !== 200) await vorAntwort?.();
    await route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(s === 200 ? { ok: true } : { error: 'Bot-Schutz-Prüfung fehlt.' }) });
  });
  return token;
}

test('Turnstile: der zweite Versuch nach einem Fehler schickt einen neuen Token', async ({ page }) => {
  await page.route(API, (r) => r.fulfill({ contentType: 'text/javascript', body: ERSATZ(true) }));
  const token = await antworten(page, [400, 200]);
  await page.goto('/kontakt-turnstile/');
  await ausfuellenUndAbsenden(page);
  await expect(page.locator('.form-error')).toBeVisible();
  await page.click('button[type="submit"]');
  await expect(page.locator('.form-success')).toBeVisible();
  expect(token).toEqual(['tok-1', 'tok-2']);
});

test('Turnstile: erst während der Anfrage angehakt, die Prüfung bleibt erhalten', async ({ page }) => {
  await page.route(API, (r) => r.fulfill({ contentType: 'text/javascript', body: ERSATZ(false) }));
  const token = await antworten(page, [400, 200], () => page.evaluate(() => (window as any).__loesen()));
  await page.goto('/kontakt-turnstile/');
  await ausfuellenUndAbsenden(page);
  await expect(page.locator('.form-error')).toBeVisible({ timeout: 12_000 });
  expect(await page.evaluate(() => (window as any).__resets)).toBe(0);
  await page.click('button[type="submit"]');
  await expect(page.locator('.form-success')).toBeVisible({ timeout: 12_000 });
  expect(token).toEqual(['', 'tok-1']);
});

test('Turnstile: api.js blockiert (Werbeblocker), die Anfrage geht ohne Wartezeit raus', async ({ page }) => {
  await page.route(API, (r) => r.abort('blockedbyclient'));
  const token = await antworten(page, [200]);
  await page.goto('/kontakt-turnstile/');
  await ausfuellenUndAbsenden(page);
  // Ohne den Fix wartet das Formular volle 8 s.
  await expect(page.locator('.form-success')).toBeVisible({ timeout: 3_000 });
  expect(token).toEqual(['']);
});
