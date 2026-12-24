/**
 * Weiches Aufklappen (`src/styles/aufklappen.css`) und der Kategorie-Filter von AddOnsSection.
 *
 * Läuft in Chromium, WebKit UND Firefox: Die Vorgängerregel in FAQHonest (`interpolate-size`) war nur
 * in Chromium weich, auf jedem iPhone sprang die Antwort auf. In Chromium allein fällt das nicht auf.
 *
 * Gemessen wird die Höhe, nicht das Stylesheet, und zwar an drei Haltepunkten: Bei 1000 s Dauer und
 * negativer Verzögerung steht der Übergang nach dem Klick praktisch still, bei 25, 50 oder 75 %.
 * Springt die Antwort, steht dort 100.
 *
 * Nicht je Bild messen: Das hing an der Bildrate des Runners. Frisch gestartet zeichnete WebKit in der
 * CI nur 3 Bilder in 1,5 s, keines davon unterwegs, und der Test war rot (23.12.2026, ops#1493). Mit
 * 700 ms Bremse je Bild ließ sich das in allen drei Browsern nachstellen; die Haltepunkte bleiben gleich.
 * Die echte Dauer prüft ein eigener Test.
 */
import { test, expect, type Page } from '@playwright/test';

const HALTEPUNKTE = [25, 50, 75];

/** Klickt je Haltepunkt einmal und liefert, wie weit der Aufklapper dort offen steht (0 zu, 100 offen). */
async function anteileNachKlick(page: Page, details: string, richtung: 'auf' | 'zu', mitUebergang = true): Promise<number[]> {
  return page.evaluate(async ({ sel, vonOffen, punkte, mit }) => {
    const d = document.querySelector<HTMLDetailsElement>(sel);
    const kopf = d?.querySelector('summary');
    if (!d || !kopf) throw new Error(`Aufklapper nicht gefunden: ${sel}`);
    const stil = document.head.appendChild(document.createElement('style'));
    const jetzt = () => d.getBoundingClientRect().height;
    const ruhend = (offen: boolean) => {
      stil.textContent = 'details::details-content { transition: none !important; }';
      d.open = offen;
      return jetzt();
    };
    const zu = ruhend(false);
    const auf = ruhend(true);
    if (auf < zu + 40) throw new Error(`Keine Höhe zum Messen: zu ${zu}, offen ${auf}`);
    const anteile: number[] = [];
    for (const punkt of punkte) {
      ruhend(vonOffen);
      if (mit) {
        stil.textContent = `:root { --motion-duration-fast: 1000s; --motion-ease-press: linear; }
          details::details-content { transition-delay: -${punkt * 10}s !important; }`;
        jetzt();
      }
      kopf.click();
      // Zwei Bilder: Der erste Aufruf kommt noch vor dem Zeichnen. Ungezeichnet meldet WebKit beim
      // Zuklappen einen Übergang, den es nie zeigt.
      for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame);
      anteile.push(Math.round(((jetzt() - zu) / (auf - zu)) * 100));
    }
    ruhend(false);
    stil.remove();
    return anteile;
  }, { sel: details, vonOffen: richtung === 'zu', punkte: HALTEPUNKTE, mit: mitUebergang });
}

const hoehe = (page: Page, sel: string) => page.locator(sel).evaluate((e) => Math.round(e.getBoundingClientRect().height));

/** Klickt und wartet den echten Übergang (0,25 s) ab, gezählt ab dem ersten Bild danach. */
async function klickUndRuhe(page: Page, details: string): Promise<void> {
  await page.locator(`${details} summary`).evaluate(async (kopf: HTMLElement) => {
    const bild = () => new Promise(requestAnimationFrame);
    kopf.click();
    await bild();
    await bild();
    await new Promise((weiter) => setTimeout(weiter, 400));
    await bild();
    await bild();
  });
}

const AUFKLAPPER = [
  { name: 'FAQ', erste: '#faq-einfach .faq-item:nth-of-type(1)', antwort: '.faq-answer' },
  { name: 'FAQHonest', erste: '#faq-ehrlich .fh-item:nth-of-type(1)', antwort: '.fh-answer' },
];

for (const { name, erste, antwort } of AUFKLAPPER) {
  test(`${name}: Antwort klappt weich auf, ganz auf und wieder ganz zu`, async ({ page, browserName }) => {
    await page.goto('/faq/');
    expect(await anteileNachKlick(page, erste, 'auf'), 'Öffnen springt').toEqual([25, 50, 75]);
    // Safari klappt sofort zu (aufklappen.css). Ohne diese Zeile bliebe der Test grün, wenn es alle tun.
    const [zu, sonst] = browserName === 'webkit'
      ? [[0, 0, 0], 'Schließen: Kann Safari es jetzt weich ([75, 50, 25])? Dann diesen Zweig streichen, dazu den Satz in aufklappen.css und in docs/ui-lexikon.md (accordion)']
      : [[75, 50, 25], 'Schließen springt'];
    expect(await anteileNachKlick(page, erste, 'zu'), sonst as string).toEqual(zu);

    // Mit der echten Dauer: ganz auf, nichts abgeschnitten, kein Rest nach dem Zuklappen.
    const start = await hoehe(page, erste);
    await klickUndRuhe(page, erste);
    const inhalt = await hoehe(page, `${erste} ${antwort}`);
    expect(inhalt).toBeGreaterThan(40);
    expect(Math.abs((await hoehe(page, erste)) - start - inhalt), 'Antwort ist abgeschnitten').toBeLessThanOrEqual(2);
    await klickUndRuhe(page, erste);
    expect(await hoehe(page, erste), 'nach dem Zuklappen bleibt ein Rest stehen').toBe(start);
  });
}

test('Gegenprobe: ohne Übergang meldet dieselbe Messung einen Sprung', async ({ page }) => {
  await page.goto('/faq/');
  for (const { erste } of AUFKLAPPER) {
    expect(await anteileNachKlick(page, erste, 'auf', false)).toEqual([100, 100, 100]);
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
  for (const { erste } of AUFKLAPPER) {
    expect(await anteileNachKlick(page, erste, 'auf')).toEqual([100, 100, 100]);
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

  await klickUndRuhe(page, '#faq-einfach .faq-item:nth-of-type(1)');
  expect(await oben(1), 'offene Antwort schiebt die nächste Frage nach unten').toBeGreaterThan(obenZu + 40);
  await klickUndRuhe(page, '#faq-einfach .faq-item:nth-of-type(2)');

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
  await klickUndRuhe(page, '#faq-einfach .faq-item:nth-of-type(2)');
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
