/**
 * Weiches Aufklappen (`src/styles/aufklappen.css`) und der Kategorie-Filter von AddOnsSection.
 *
 * Läuft in Chromium UND WebKit: Die Vorgängerregel in FAQHonest (`interpolate-size`) war nur in
 * Chromium weich, auf jedem iPhone sprang die Antwort auf. In Chromium allein fällt das nicht auf.
 *
 * Gemessen wird die Höhe je Bild, nicht das Stylesheet: Eine Zwischenstufe ist eine Höhe, die weder
 * Anfang noch Ende ist. Springt die Antwort, gibt es keine.
 */
import { test, expect, type Page } from '@playwright/test';

/** Klickt und zeichnet 700 ms lang je Bild die Höhe des Aufklappers auf. */
async function hoehenNachKlick(page: Page, details: string): Promise<{ stufen: number; ende: number; start: number }> {
  return page.evaluate(async (sel) => {
    const d = document.querySelector<HTMLDetailsElement>(sel);
    const kopf = d?.querySelector('summary');
    if (!d || !kopf) throw new Error(`Aufklapper nicht gefunden: ${sel}`);
    const hoehe = () => Math.round(d.getBoundingClientRect().height);
    const start = hoehe();
    const werte: number[] = [];
    kopf.click();
    const bis = performance.now() + 700;
    while (performance.now() < bis) {
      await new Promise(requestAnimationFrame);
      werte.push(hoehe());
    }
    const ende = werte[werte.length - 1];
    const zwischen = new Set(werte.filter((h) => h > Math.min(start, ende) + 1 && h < Math.max(start, ende) - 1));
    return { stufen: zwischen.size, ende, start };
  }, details);
}

const AUFKLAPPER = [
  { name: 'FAQ', erste: '#faq-einfach .faq-item:nth-of-type(1)', antwort: '.faq-answer' },
  { name: 'FAQHonest', erste: '#faq-ehrlich .fh-item:nth-of-type(1)', antwort: '.fh-answer' },
];

for (const { name, erste, antwort } of AUFKLAPPER) {
  test(`${name}: Antwort klappt weich auf, ganz auf und wieder ganz zu`, async ({ page }) => {
    await page.goto('/faq/');
    const auf = await hoehenNachKlick(page, erste);
    expect(auf.stufen, 'Zwischenstufen beim Öffnen').toBeGreaterThanOrEqual(2);
    const inhalt = await page.locator(`${erste} ${antwort}`).evaluate((e) => Math.round(e.getBoundingClientRect().height));
    expect(inhalt).toBeGreaterThan(40);
    expect(Math.abs(auf.ende - auf.start - inhalt), 'Antwort ist abgeschnitten').toBeLessThanOrEqual(2);

    const zu = await hoehenNachKlick(page, erste);
    expect(zu.ende, 'nach dem Zuklappen bleibt ein Rest stehen').toBe(auf.start);
  });
}

test('Gegenprobe: ohne Übergang misst dieselbe Messung 0 Zwischenstufen', async ({ page }) => {
  await page.goto('/faq/');
  await page.addStyleTag({ content: 'details::details-content { transition: none !important; }' });
  for (const { erste } of AUFKLAPPER) {
    const auf = await hoehenNachKlick(page, erste);
    expect(auf.stufen).toBe(0);
    expect(auf.ende).toBeGreaterThan(auf.start + 40);
  }
});

test('Bewegung reduzieren: Antwort ist sofort da, ohne Zwischenstufen', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/faq/');
  for (const { erste } of AUFKLAPPER) {
    const auf = await hoehenNachKlick(page, erste);
    expect(auf.stufen).toBe(0);
    expect(auf.ende).toBeGreaterThan(auf.start + 40);
  }
});

test('Wechsel zur nächsten Frage: die erste schließt, je Öffnen eine Zählung', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { zaehlung: string[]; plausible: (e: string, o?: { props?: { question?: string } }) => void };
    w.zaehlung = [];
    w.plausible = (e, o) => { if (e === 'FAQ Open') w.zaehlung.push(o?.props?.question ?? ''); };
  });
  await page.goto('/faq/');
  const fragen = page.locator('#faq-einfach .faq-item');
  const oben = (i: number) => fragen.nth(i).evaluate((e) => Math.round(e.getBoundingClientRect().top + window.scrollY));
  const obenZu = await oben(1);

  await hoehenNachKlick(page, '#faq-einfach .faq-item:nth-of-type(1)');
  expect(await oben(1), 'offene Antwort schiebt die nächste Frage nach unten').toBeGreaterThan(obenZu + 40);
  await hoehenNachKlick(page, '#faq-einfach .faq-item:nth-of-type(2)');

  await expect(fragen.nth(0)).not.toHaveAttribute('open');
  await expect(fragen.nth(1)).toHaveAttribute('open');
  expect(await oben(1), 'Frage 2 steht nicht mehr an ihrem Platz').toBe(obenZu);
  expect(await page.evaluate(() => (window as unknown as { zaehlung: string[] }).zaehlung)).toEqual([
    'Wie lange dauert die Reparatur?',
    'Wie erreiche ich den Notdienst?',
  ]);
});

test('Link in einer zugeklappten Antwort bekommt keinen Fokus, in der offenen schon', async ({ page }) => {
  await page.goto('/faq/');
  const link = page.locator('#faq-einfach .faq-item:nth-of-type(2) a[href^="tel:"]');
  const fokus = () => link.evaluate((a: HTMLElement) => { a.focus(); return document.activeElement === a; });
  expect(await fokus()).toBe(false);
  await hoehenNachKlick(page, '#faq-einfach .faq-item:nth-of-type(2)');
  expect(await fokus()).toBe(true);
});

const karten = (page: Page, sektion: string) => page.locator(`${sektion} .addon-card:visible`);
const knopf = (page: Page, sektion: string, name: string) =>
  page.locator(sektion).getByRole('group', { name: 'Nach Thema filtern' }).getByRole('button', { name, exact: true });

test('Filter mit der Maus: Thema, zurück über „Alle“ und über den zweiten Klick', async ({ page }) => {
  await page.goto('/addons-filter/');
  await expect(karten(page, '#sektion-1')).toHaveCount(4);
  await expect(knopf(page, '#sektion-1', 'Alle')).toHaveAttribute('aria-pressed', 'true');

  await knopf(page, '#sektion-1', 'Content').click();
  await expect(karten(page, '#sektion-1')).toHaveCount(2);
  await expect(page.locator('#sektion-1 [aria-pressed="true"]')).toHaveText(['Content']);

  await knopf(page, '#sektion-1', 'Alle').click();
  await expect(karten(page, '#sektion-1')).toHaveCount(4);

  await knopf(page, '#sektion-1', 'Content').click();
  await knopf(page, '#sektion-1', 'Content').click();
  await expect(karten(page, '#sektion-1')).toHaveCount(4);
  await expect(page.locator('#sektion-1 [aria-pressed="true"]')).toHaveText(['Alle']);
});

test('Filter mit der Tastatur: Eingabe und Leertaste, der Fokus bleibt am Knopf', async ({ page }) => {
  await page.goto('/addons-filter/');
  const content = knopf(page, '#sektion-1', 'Content');
  await content.focus();
  await page.keyboard.press('Enter');
  await expect(karten(page, '#sektion-1')).toHaveCount(2);
  await expect(content).toBeFocused();
  await page.keyboard.press('Space');
  await expect(karten(page, '#sektion-1')).toHaveCount(4);
  await expect(content).toBeFocused();
});

test('Zwei Sektionen auf einer Seite: der Filter der ersten lässt die zweite in Ruhe', async ({ page }) => {
  await page.goto('/addons-filter/');
  await knopf(page, '#sektion-1', 'Content').click();
  await expect(karten(page, '#sektion-1')).toHaveCount(2);
  await expect(karten(page, '#sektion-2')).toHaveCount(2);
  await expect(page.locator('#sektion-2 [aria-pressed="true"]')).toHaveText(['Alle']);
});
