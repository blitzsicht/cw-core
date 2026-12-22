/**
 * Laborseiten `scroll-geschichte` und `selbsttest`: Bewegung darf nichts kosten.
 *
 * Geprüft wird, was eine Bewegung kaputt machen kann: Inhalt ohne JavaScript, Reduced Motion,
 * Tastatur, Fokus und Sprünge im Layout. Beim Selbsttest dazu, dass er nichts speichert und
 * nichts sendet.
 *
 * Gegenbeweis:
 *   - Der erste Test verlangt, dass ohne Scrollen etwas verborgen IST. Fehlt `tokens-base.css`
 *     auf der Seite, wird er rot; sonst bestünden alle Reveal-Prüfungen leer.
 *   - Der Rückfall der Linie wird gegen dieselbe Seite mit Zeitleiste geprüft.
 */
import { test, expect, type Page } from '@playwright/test';

const GESCHICHTE = '/scroll-geschichte/';
const SELBSTTEST = '/selbsttest/';

const verborgen = (page: Page) =>
  page.evaluate(
    () =>
      [...document.querySelectorAll('.geschichte-karte')].filter(
        (e) => getComputedStyle(e).opacity !== '1',
      ).length,
  );

/** Höhe der farbigen Linie, 0 bis 1. */
const linie = (page: Page) =>
  page.evaluate(() => {
    const t = getComputedStyle(document.querySelector('.geschichte-linie')!).transform;
    return t === 'none' ? 1 : Number(t.match(/^matrix\((?:[^,]+,){3}\s*([^,]+)/)?.[1]);
  });

const zweiFrames = (page: Page) =>
  page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

/** Enter auf der ersten Antwort darf nichts abschicken: keine Anfrage, keine neue URL. */
async function enterSchicktNichts(page: Page) {
  const url = page.url();
  const anfragen: string[] = [];
  page.on('request', (r) => anfragen.push(r.url()));
  const antwort = page.locator('[data-frage] input').first();
  await antwort.check();
  await antwort.press('Enter');
  await page.waitForTimeout(500);
  expect(anfragen).toEqual([]);
  expect(page.url()).toBe(url);
}

test.describe('Scroll-Geschichte', () => {
  test.use({ viewport: { width: 390, height: 800 } });

  test('verbirgt vor dem Scrollen, zeigt danach alles, Linie läuft von leer nach voll', async ({ page }) => {
    await page.goto(GESCHICHTE);
    // Nur für lokale Läufe in älteren Browsern. In der CI fiele ein Skip über die Testzahl auf.
    test.skip(!(await page.evaluate(() => CSS.supports('animation-timeline: view()'))), 'keine Scroll-Zeitleiste');
    expect(await verborgen(page), 'kein Vorzustand: tokens-base.css fehlt?').toBeGreaterThan(0);
    await zweiFrames(page); // vor dem ersten Frame hat die Zeitleiste noch keinen Wert
    expect(await linie(page)).toBeLessThan(0.5);
    for (const karte of await page.locator('.geschichte-karte').all()) await karte.scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollTo(0, 1e9));
    await zweiFrames(page);
    expect(await linie(page), 'Linie am Seitenende nicht fertig').toBe(1);
    await expect.poll(() => verborgen(page)).toBe(0);
  });

  test('ohne Scroll-Zeitleiste steht die Linie von Anfang an fertig da', async ({ page }) => {
    // Den Zweig entfernen, den ein Browser ohne `animation-timeline` verwirft.
    await page.route(`**${GESCHICHTE}`, async (r) => {
      const antwort = await r.fetch();
      const html = await antwort.text();
      expect(html).toContain('animation-timeline:view(');
      await r.fulfill({
        response: antwort,
        body: html.replace(/@supports \(animation-timeline:\s*view\(\)\)/g, '@supports (gibt-es-nicht: 1)'),
      });
    });
    await page.goto(GESCHICHTE);
    expect(await linie(page)).toBe(1);
  });

  test('Reduced Motion: alles sofort sichtbar, Linie voll', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(GESCHICHTE);
    expect(await verborgen(page)).toBe(0);
    expect(await linie(page)).toBe(1);
  });
});

test.describe('ohne JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('beide Seiten zeigen ihren ganzen Inhalt', async ({ page }) => {
    await page.goto(GESCHICHTE);
    const karten = page.locator('.geschichte-karte');
    await expect(karten).toHaveCount(5);
    for (const k of await karten.all()) await expect(k).toHaveCSS('opacity', '1');

    await page.goto(SELBSTTEST);
    const fragen = page.locator('[data-frage]');
    await expect(fragen).toHaveCount(3);
    for (const f of await fragen.all()) await expect(f).toBeVisible();
    await expect(page.locator('[data-weiter]')).toBeHidden();
    await expect(page.locator('.selbsttest-ohne-js')).toBeVisible();
  });

  test('Selbsttest: Enter auf einer Antwort schickt nichts ab', async ({ page }) => {
    // Ohne `method="dialog"` ginge ein GET mit ?frage-0=… raus, die Antworten stünden in der URL.
    await page.goto(SELBSTTEST);
    await enterSchicktNichts(page);
  });
});

test.describe('Selbsttest, JavaScript an, Skript lief nicht', () => {
  // Blockiertes oder fehlerhaftes Skript, oder ein Browser ohne `@media (scripting)`: Dann darf die
  // Ansicht nicht auf „eine Frage“ schalten, sonst sind Frage 2 und 3 unerreichbar.
  test('alle Fragen sichtbar, keine toten Knöpfe, nichts wird abgeschickt', async ({ page }) => {
    let entfernt = false;
    await page.route('**/selbsttest/', async (route) => {
      const antwort = await route.fetch();
      const html = await antwort.text();
      const ohne = html.replace(/<script>(?:(?!<\/script>)[\s\S])*?currentScript[\s\S]*?<\/script>/, '');
      entfernt = ohne !== html;
      await route.fulfill({ response: antwort, body: ohne });
    });
    await page.goto(SELBSTTEST);
    expect(entfernt, 'Selbsttest-Skript im HTML gefunden und entfernt').toBe(true);

    const fragen = page.locator('[data-frage]');
    await expect(fragen).toHaveCount(3);
    for (const f of await fragen.all()) await expect(f).toBeVisible();
    await expect(page.locator('[data-weiter]')).toBeHidden();
    await expect(page.locator('.selbsttest-ohne-js')).toBeVisible();
    await enterSchicktNichts(page);
  });
});

test.describe('Selbsttest', () => {
  // Beide Einstellungen: Eine pauschale `transition-duration` auf `*` gibt unter Reduced Motion jedem
  // Element eine Transition, auch auf `visibility`. Die nächste Frage ist beim focus() dann noch
  // verborgen, und der Fokus fällt auf <body> (gemessen 21.12.2026, 6 von 6 Läufen).
  for (const reducedMotion of ['no-preference', 'reduce'] as const) test(`nur mit der Tastatur bis zum Ergebnis, Fokus geht mit (${reducedMotion})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await page.goto(SELBSTTEST);
    await expect(page.locator('[data-frage]:visible')).toHaveCount(1);
    await expect(page.locator('.selbsttest-ohne-js')).toBeHidden();

    // Ohne Antwort geht es nicht weiter, und der Hinweis steht im Status-Bereich.
    await page.locator('[data-weiter]').focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('status')).toHaveText('Bitte wählen Sie eine Antwort.');

    for (let i = 0; i < 3; i++) {
      await expect(page.locator('[data-stand]')).toHaveText(`Frage ${i + 1} von 3`);
      await expect(page.locator('[data-frage]:visible input').first()).toBeFocused();
      await page.keyboard.press('ArrowDown'); // zweite Antwort, je 1 Punkt
      await page.keyboard.press('Enter');
    }
    const titel = page.locator('[data-ergebnis]:visible h2');
    await expect(titel).toHaveText('Eine Seite mit eigenen Leistungsseiten'); // 3 Punkte
    await expect(titel).toBeFocused();
    await expect(page.locator('[data-ergebnis]:visible')).toHaveCount(1);
  });

  test('blendet erst beim Fragenwechsel ein, nicht beim Laden', async ({ page }) => {
    // Eine Einblendung beim Laden beginnt bei opacity 0 und schiebt den LCP (Lighthouse mobil: +151 ms).
    await page.goto(SELBSTTEST);
    const einblendung = () => page.locator('[data-frage]:visible').evaluate((e) => getComputedStyle(e).animationName);
    expect(await einblendung()).toBe('none');
    await page.locator('[data-frage]:visible label').first().click();
    await page.locator('[data-weiter]').click();
    await expect(page.locator('[data-stand]')).toHaveText('Frage 2 von 3');
    expect(await einblendung()).not.toBe('none');
  });

  test('speichert nichts, sendet nichts, nichts springt', async ({ page, context }) => {
    await page.goto(SELBSTTEST, { waitUntil: 'networkidle' });
    await page.evaluate(() => {
      const w = window as unknown as { __cls: number };
      w.__cls = 0;
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) w.__cls += (e as unknown as { value: number }).value;
      }).observe({ type: 'layout-shift', buffered: true });
    });
    const anfragen: string[] = [];
    page.on('request', (r) => anfragen.push(r.url()));

    const hoehe = () => page.locator('[data-selbsttest]').evaluate((e) => e.getBoundingClientRect().height);
    const vorher = await hoehe();
    for (let i = 0; i < 3; i++) {
      await page.locator('[data-frage]:visible label').last().click();
      await page.locator('[data-weiter]').click();
      expect(await hoehe(), `Höhe nach Frage ${i + 1}`).toBe(vorher);
    }
    await expect(page.locator('[data-ergebnis]:visible h2')).toHaveText('Eine Seite mit Funktion');

    expect(anfragen).toEqual([]);
    expect(await context.cookies()).toEqual([]);
    expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
    expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBe(0);
  });
});
