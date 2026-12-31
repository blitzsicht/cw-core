/**
 * Weiches Aufklappen (`src/styles/aufklappen.css`) und der Kategorie-Filter von AddOnsSection.
 *
 * Läuft in Chromium, WebKit UND Firefox: Die Vorgängerregel in FAQHonest (`interpolate-size`) war nur
 * in Chromium weich, auf jedem iPhone sprang die Antwort auf. In Chromium allein fällt das nicht auf.
 *
 * Gemessen wird die Höhe je Bild, nicht das Stylesheet: Eine Zwischenstufe ist eine Höhe, die weder
 * Anfang noch Ende ist. Springt die Antwort, gibt es keine.
 *
 * Dafür läuft der Übergang hier langsam (1 s, gleichmäßig). Mit den echten 0,25 s war der Test in der
 * CI rot, obwohl die Regel stimmte: Frisch gestartet lieferte WebKit die erste neue Höhe nach 126 ms
 * und die nächste nach 345 ms (23.12.2026). Die echte Dauer prüft ein eigener Test.
 *
 * Auch 1 s reichte nicht immer: Am 31.12.2026 kamen beim ersten Test in WebKit in 1,5 s nur 3 Bilder an, das sah aus wie
 * ein Sprung. Gemessen wird deshalb erst, wenn der Browser flüssig Bilder liefert. Der Test stellt den Kaltstart selbst nach.
 */
import { test, expect, type Page } from '@playwright/test';

const LANGSAM = ':root { --motion-duration-fast: 1s; --motion-ease-press: linear; }';

type Messung = { stufen: number; bilder: number; ende: number; start: number };

/** Stellt den Kaltstart nach: Der Browser hängt dreimal, jedes Mal länger als der Übergang dauert. */
async function lassStocken(page: Page): Promise<void> {
  await page.evaluate(() => {
    let rest = 3;
    const haenge = () => {
      const bis = performance.now() + 1100;
      while (performance.now() < bis);
      rest -= 1;
      if (rest > 0) setTimeout(haenge, 20);
    };
    setTimeout(haenge, 0);
  });
}

/** Wartet auf fünf Bilder in Folge mit weniger als 100 ms Abstand. Nach 10 s misst der Test trotzdem und entscheidet selbst. */
async function bisBilderFliessen(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const schluss = performance.now() + 10_000;
    let folge = 0;
    let vorher = performance.now();
    while (folge < 5 && performance.now() < schluss) {
      await new Promise(requestAnimationFrame);
      const jetzt = performance.now();
      folge = jetzt - vorher < 100 ? folge + 1 : 0;
      vorher = jetzt;
    }
  });
}

/** Klickt und zeichnet je Bild die Höhe des Aufklappers auf, bis `ms` vorbei sind. */
async function hoehenNachKlick(page: Page, details: string, ms = 700): Promise<Messung> {
  await bisBilderFliessen(page);
  return page.evaluate(async ({ sel, dauer }) => {
    const d = document.querySelector<HTMLDetailsElement>(sel);
    const kopf = d?.querySelector('summary');
    if (!d || !kopf) throw new Error(`Aufklapper nicht gefunden: ${sel}`);
    const hoehe = () => Math.round(d.getBoundingClientRect().height);
    const start = hoehe();
    const werte: number[] = [];
    kopf.click();
    const bis = performance.now() + dauer;
    while (performance.now() < bis) {
      await new Promise(requestAnimationFrame);
      werte.push(hoehe());
    }
    const ende = werte[werte.length - 1];
    const zwischen = new Set(werte.filter((h) => h > Math.min(start, ende) + 1 && h < Math.max(start, ende) - 1));
    return { stufen: zwischen.size, bilder: werte.length, ende, start };
  }, { sel: details, dauer: ms });
}

const AUFKLAPPER = [
  { name: 'FAQ', erste: '#faq-einfach .faq-item:nth-of-type(1)', antwort: '.faq-answer' },
  { name: 'FAQHonest', erste: '#faq-ehrlich .fh-item:nth-of-type(1)', antwort: '.fh-answer' },
];

for (const { name, erste, antwort } of AUFKLAPPER) {
  test(`${name}: Antwort klappt weich auf, ganz auf und wieder ganz zu`, async ({ page, browserName }) => {
    await page.goto('/faq/');
    await page.addStyleTag({ content: LANGSAM });
    await lassStocken(page);
    const auf = await hoehenNachKlick(page, erste, 1500);
    expect(auf.stufen, `Zwischenstufen beim Öffnen, ${auf.bilder} Bilder aufgezeichnet`).toBeGreaterThanOrEqual(3);
    const inhalt = await page.locator(`${erste} ${antwort}`).evaluate((e) => Math.round(e.getBoundingClientRect().height));
    expect(inhalt).toBeGreaterThan(40);
    expect(Math.abs(auf.ende - auf.start - inhalt), 'Antwort ist abgeschnitten').toBeLessThanOrEqual(2);

    const zu = await hoehenNachKlick(page, erste, 1500);
    expect(zu.ende, 'nach dem Zuklappen bleibt ein Rest stehen').toBe(auf.start);
    // Safari klappt sofort zu (aufklappen.css). Ohne diese Zeile bliebe der Test grün, wenn es alle tun.
    if (browserName !== 'webkit') {
      expect(zu.stufen, `Zwischenstufen beim Schließen, ${zu.bilder} Bilder aufgezeichnet`).toBeGreaterThanOrEqual(3);
    }
  });
}

test('Gegenprobe: ohne Übergang misst dieselbe Messung 0 Zwischenstufen', async ({ page }) => {
  await page.goto('/faq/');
  await page.addStyleTag({ content: `${LANGSAM} details::details-content { transition: none !important; }` });
  for (const { erste } of AUFKLAPPER) {
    const auf = await hoehenNachKlick(page, erste, 1500);
    expect(auf.bilder, 'zu wenige Bilder, die Messung sagt nichts').toBeGreaterThan(5);
    expect(auf.stufen).toBe(0);
    expect(auf.ende).toBeGreaterThan(auf.start + 40);
  }
});

test('Echte Dauer: 0,25 s, auch auf Seiten ohne tokens-base.css', async ({ page }) => {
  await page.goto('/faq/');
  for (const { erste } of AUFKLAPPER) {
    const stil = await page.locator(erste).evaluate((d) => {
      const s = getComputedStyle(d, '::details-content');
      return { token: getComputedStyle(d).getPropertyValue('--motion-duration-fast'), dauer: s.transitionDuration, was: s.transitionProperty };
    });
    expect(stil.token, 'Die Beispielseite lädt den Token, der Rückfallwert bleibt ungeprüft').toBe('');
    expect(stil.was).toContain('grid-template-rows');
    expect(stil.dauer.split(',')[0].trim()).toBe('0.25s');
  }
});

test('Bewegung reduzieren: Antwort ist sofort da, ohne Zwischenstufen', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/faq/');
  await page.addStyleTag({ content: LANGSAM });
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

test.describe('ohne JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('keine toten Filterknöpfe, alle Karten da', async ({ page }) => {
    await page.goto('/addons-filter/');
    await expect(page.locator('.category-tab').first()).toBeAttached();
    await expect(page.locator('.category-tab:visible')).toHaveCount(0);
    await expect(karten(page, '#sektion-1')).toHaveCount(4);
  });
});
