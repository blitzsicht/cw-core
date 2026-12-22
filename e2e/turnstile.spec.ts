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

test('Klick vor dem Client-Skript: die Anfrage geht genau einmal raus, mit Token', async ({ page }) => {
  await page.route(API, (r) => r.fulfill({ contentType: 'text/javascript', body: ERSATZ(true) }));
  const token = await antworten(page, [200]);
  // Client-Skripte zurückhalten, bis der Besucher schon geklickt hat.
  let freigeben = () => {};
  const frei = new Promise<void>((ja) => { freigeben = ja; });
  await page.route('**/_astro/*.js', async (r) => { await frei; await r.continue(); });
  await page.goto('/kontakt-turnstile/', { waitUntil: 'commit' });
  await ausfuellenUndAbsenden(page);
  await expect(page.locator('.btn-loading')).toBeVisible();
  expect(token).toEqual([]);
  freigeben();
  await expect(page.locator('.form-success')).toBeVisible();
  expect(token).toEqual(['tok-1']);
});

test('Turnstile blockiert: der Server erfährt den Grund', async ({ page }) => {
  await page.route(API, (r) => r.abort());
  let gesendet: Record<string, string> = {};
  await page.route('**/api/contact', async (route) => {
    gesendet = JSON.parse(route.request().postData() ?? '{}');
    await route.fulfill({ status: 400, contentType: 'application/json', body: '{"error":"Der Bot-Schutz konnte nicht laden."}' });
  });
  await page.goto('/kontakt-turnstile/');
  await ausfuellenUndAbsenden(page);
  await expect(page.locator('.form-error')).toContainText('Der Bot-Schutz konnte nicht laden.');
  expect(gesendet.cw_botschutz).toBe('blockiert');
});

test('hängende Verbindung: nach 30 s kommt die Fehlermeldung, die Eingaben bleiben', async ({ page }) => {
  await page.clock.install();
  await page.route(API, (r) => r.fulfill({ contentType: 'text/javascript', body: ERSATZ(true) }));
  await page.route('**/api/contact', () => { /* nie antworten */ });
  await page.goto('/kontakt-turnstile/');
  await ausfuellenUndAbsenden(page);
  await expect(page.locator('.btn-loading')).toBeVisible();
  await page.clock.fastForward(31_000);
  await expect(page.locator('.form-error')).toBeVisible();
  await expect(page.locator('#cf-message')).toHaveValue('E2E-Nachricht Turnstile');
});

test('Früher Klick, aber die Prüfung hält das Absenden auf: der Knopf wird wieder frei', async ({ page }) => {
  await page.route(API, (r) => r.fulfill({ contentType: 'text/javascript', body: ERSATZ(true) }));
  const token = await antworten(page, [200]);
  let freigeben = () => {};
  const frei = new Promise<void>((ja) => { freigeben = ja; });
  await page.route('**/_astro/*.js', async (r) => { await frei; await r.continue(); });
  await page.goto('/kontakt-turnstile/', { waitUntil: 'commit' });
  await ausfuellenUndAbsenden(page);
  await expect(page.locator('.btn-loading')).toBeVisible();
  await page.fill('#cf-email', '');
  freigeben();
  await expect(page.locator('.btn-label')).toBeVisible();
  await expect(page.locator('.btn-loading')).toBeHidden();
  expect(token).toEqual([]);
});

/** Merkt sich die ganzen Anfragen und antwortet der Reihe nach. */
async function mitschreiben(page: Page, status: number[]) {
  const anfragen: Record<string, string>[] = [];
  await page.route('**/api/contact', async (route) => {
    anfragen.push(JSON.parse(route.request().postData() ?? '{}'));
    const s = status[anfragen.length - 1] ?? 200;
    await route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify({ ok: s === 200 }) });
  });
  return anfragen;
}

test('Vorgangskennung: bleibt über Fehlversuche gleich, nach dem Neuladen ist sie neu', async ({ page }) => {
  await page.route(API, (r) => r.fulfill({ contentType: 'text/javascript', body: ERSATZ(true) }));
  const anfragen = await mitschreiben(page, [500, 500, 200, 200]);
  await page.goto('/kontakt-turnstile/');
  await ausfuellenUndAbsenden(page);
  for (const n of [1, 2]) {
    await expect(page.locator('.form-error')).toBeVisible();
    expect(anfragen).toHaveLength(n);
    await page.click('button[type="submit"]');
    await expect.poll(() => anfragen.length).toBe(n + 1);
  }
  await expect(page.locator('.form-success')).toBeVisible();
  await expect(page.locator('.form-success')).toBeFocused();
  await page.reload();
  await ausfuellenUndAbsenden(page);
  await expect(page.locator('.form-success')).toBeVisible();
  const [a, b, c, neu] = anfragen.map((x) => x.cw_vorgang);
  expect(a).toBeTruthy();
  expect([b, c]).toEqual([a, a]);
  expect(neu).toBeTruthy();
  expect(neu).not.toBe(a);
});

test('Client-Skript lädt nie: die Anfrage geht trotzdem raus, nach einem Fehler klappt der nächste Klick', async ({ page }) => {
  await page.clock.install();
  await page.route(API, (r) => r.fulfill({ contentType: 'text/javascript', body: ERSATZ(true) }));
  await page.route('**/_astro/*.js', (r) => r.abort());
  const anfragen = await mitschreiben(page, [500, 200]);
  await page.goto('/kontakt-turnstile/');
  await ausfuellenUndAbsenden(page);
  await expect(page.locator('.btn-loading')).toBeVisible();
  await page.clock.fastForward(10_500);
  await expect(page.locator('.form-error')).toBeVisible();
  await expect(page.locator('#cf-message')).toHaveValue('E2E-Nachricht Turnstile');
  await page.click('button[type="submit"]');
  await page.clock.fastForward(50);
  await expect(page.locator('.form-success')).toBeVisible();
  expect(new URL(page.url()).pathname).toBe('/kontakt-turnstile/');
  expect(anfragen.map((x) => x['cf-turnstile-response'])).toEqual(['tok-1', 'tok-1']);
  expect(anfragen[0].cw_vorgang).toBeTruthy();
  expect(anfragen[1].cw_vorgang).toBe(anfragen[0].cw_vorgang);
});

test('api.js einmal nicht erreichbar: der nächste Versuch lädt es neu und schickt ein Token', async ({ page }) => {
  let funkloch = true;
  await page.route(API, (r) => { return funkloch ? r.abort() : r.fulfill({ contentType: 'text/javascript', body: ERSATZ(true) }); });
  const token = await antworten(page, [400, 200]);
  await page.goto('/kontakt-turnstile/');
  await ausfuellenUndAbsenden(page);
  await expect(page.locator('.form-error')).toBeVisible();
  funkloch = false;
  await page.click('button[type="submit"]');
  await expect(page.locator('.form-success')).toBeVisible({ timeout: 12_000 });
  expect(token).toEqual(['', 'tok-1']);
});

test('zwei Formulare: das sichtbare lädt den Bot-Schutz, auch wenn es nicht das erste ist', async ({ page }) => {
  let abrufe = 0;
  await page.route(API, (r) => { abrufe += 1; return r.fulfill({ contentType: 'text/javascript', body: '' }); });
  await page.route('**/kontakt-turnstile/', async (route) => {
    const r = await route.fetch();
    const fern = '<form style="position:absolute;top:9000px"><div class="cf-turnstile"></div></form>';
    await route.fulfill({ response: r, body: (await r.text()).replace(/<body([^>]*)>/, `<body$1>${fern}`) });
  });
  await page.goto('/kontakt-turnstile/');
  await page.locator('#cf-message').scrollIntoViewIfNeeded();
  await expect.poll(() => abrufe).toBe(1);
});

test('Browser ohne requestSubmit: der frühe Klick geht trotzdem raus', async ({ page }) => {
  await page.addInitScript(() => { delete (HTMLFormElement.prototype as any).requestSubmit; });
  await page.route(API, (r) => r.fulfill({ contentType: 'text/javascript', body: ERSATZ(true) }));
  const token = await antworten(page, [200]);
  let freigeben = () => {};
  const frei = new Promise<void>((ja) => { freigeben = ja; });
  await page.route('**/_astro/*.js', async (r) => { await frei; await r.continue(); });
  await page.goto('/kontakt-turnstile/', { waitUntil: 'commit' });
  await ausfuellenUndAbsenden(page);
  await expect(page.locator('.btn-loading')).toBeVisible();
  freigeben();
  await expect(page.locator('.form-success')).toBeVisible();
  expect(token).toEqual(['tok-1']);
});
