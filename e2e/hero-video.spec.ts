/**
 * HeroVideo im Browser: kein Download unter Reduced Motion, Pause-Knopf, Wechsel zur Laufzeit.
 *
 * Anlass (blitzsicht-ops#1476, cw-core#254): `autoplay loop` ohne Pause (WCAG 2.2.2), und unter
 * Reduced Motion forderte der Browser die Videodatei trotz `display:none` an.
 *
 * Seite: /hero-video/ aus examples (Probevideo 2 s, WebM vor MP4). Gezählt werden Anfragen mit
 * `resourceType() === 'media'`. Ob das Video läuft, zeigt der Bildzähler
 * (`getVideoPlaybackQuality().totalVideoFrames`), nicht `currentTime`: Das springt in der
 * Schleife zurück.
 *
 * Gegenbeweis (gemessen 22.12.2026, je Sabotage neu gebaut):
 *   - Fall 3 MUSS Medienanfragen zählen (> 0), sonst wären die Nullen in Fall 1 und 2 blind.
 *   - HeroVideo aus v0.202.0 macht alle vier Fälle rot.
 *   - Ohne `change`-Listener wird nur Fall 4 rot.
 *   - Überschreibt `display` am Knopf das `[hidden]`, werden Fall 1, 2 und 4 rot („Knopf unsichtbar“).
 *   - `tabindex="-1"` am Knopf macht nur Fall 3 rot (Tab-Probe).
 */
import { test, expect, type Page } from '@playwright/test';

const SEITE = '/hero-video/';
const KNOPF = '[data-hero-video-pause]';

test.use({ viewport: { width: 1280, height: 800 } });

/** Zählt Medienanfragen ab jetzt. */
function medienZaehler(page: Page) {
  const urls: string[] = [];
  page.on('request', (r) => {
    if (r.resourceType() === 'media') urls.push(r.url());
  });
  return urls;
}

/** Wartet, bis das Netz ruhig ist, und gibt dem Skript danach noch Zeit für ein spätes `load()`. */
async function oeffnenUndWarten(page: Page) {
  await page.goto(SEITE, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
}

/** Poster-`<img>` ist geladen und hat echte Pixel. */
async function posterGeladen(page: Page) {
  const poster = page.locator('.hero-video-poster');
  await expect(poster).toBeVisible();
  const ok = await poster.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0);
  expect(ok, 'Poster nicht geladen').toBe(true);
}

const bilder = (page: Page) =>
  page.locator('.hero-video-bg').evaluate((v: HTMLVideoElement) => v.getVideoPlaybackQuality().totalVideoFrames);
const pausiert = (page: Page) => page.locator('.hero-video-bg').evaluate((v: HTMLVideoElement) => v.paused);

test('1. Reduced Motion: keine Medienanfrage, Poster sichtbar, kein Knopf', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const medien = medienZaehler(page);
  await oeffnenUndWarten(page);
  expect(medien, `Medienanfragen unter Reduced Motion: ${medien.join(', ')}`).toEqual([]);
  await posterGeladen(page);
  await expect(page.locator(KNOPF)).toBeHidden();
});

test.describe('ohne JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('2. Ohne JavaScript: keine Medienanfrage, Poster sichtbar, kein Knopf', async ({ page }) => {
    const medien = medienZaehler(page);
    await oeffnenUndWarten(page);
    expect(medien, `Medienanfragen ohne JavaScript: ${medien.join(', ')}`).toEqual([]);
    await posterGeladen(page);
    await expect(page.locator(KNOPF)).toBeHidden();
  });
});

test('3. Ohne Reduced Motion: Video läuft, Knopf per Tab erreichbar, Leertaste hält an, Enter spielt', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const medien = medienZaehler(page);
  await page.goto(SEITE);

  const knopf = page.locator(KNOPF);
  await expect(knopf, 'Knopf erscheint erst, wenn das Video läuft').toBeVisible({ timeout: 10_000 });
  expect(medien.length, 'Zählprobe: ohne Reduced Motion muss das Video angefordert werden').toBeGreaterThan(0);
  expect(medien[0], 'WebM steht vor MP4').toMatch(/\.webm$/);

  const start = await bilder(page);
  await expect.poll(() => bilder(page), { message: 'Bildzähler wächst nicht' }).toBeGreaterThan(start);

  // Tab vom Seitenanfang aus, höchstens 10 Schritte: `focus()` fände auch einen Knopf außerhalb der Tab-Folge.
  await page.locator('body').focus();
  let erreicht = false;
  for (let i = 0; i < 10 && !erreicht; i++) {
    await page.keyboard.press('Tab');
    erreicht = await knopf.evaluate((k) => k === document.activeElement);
  }
  expect(erreicht, 'Pause-Knopf nicht in 10 Tab-Schritten erreichbar').toBe(true);
  await expect(knopf).toHaveAccessibleName('Hintergrundvideo anhalten');

  await page.keyboard.press('Space');
  await expect.poll(() => pausiert(page)).toBe(true);
  await expect(knopf).toHaveAttribute('aria-pressed', 'true');

  await page.keyboard.press('Enter');
  await expect.poll(() => pausiert(page)).toBe(false);
  await expect(knopf).toHaveAttribute('aria-pressed', 'false');
});

test('4. Wechsel zu Reduced Motion während das Video läuft: hält an, Knopf verschwindet', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(SEITE);
  const knopf = page.locator(KNOPF);
  await expect(knopf).toBeVisible({ timeout: 10_000 });
  expect(await pausiert(page)).toBe(false);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => pausiert(page), { message: 'Video läuft nach dem Wechsel weiter' }).toBe(true);
  await expect(knopf).toBeHidden();
  await expect(page.locator('.hero-video-bg')).not.toHaveClass(/is-playing/);
});
