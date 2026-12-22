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
 *   - Fall 3 MUSS Medienanfragen zählen (> 0), sonst wären die Nullen in Fall 1, 2 und 5 blind.
 *   - Für Fall 1–4, gemessen vor Fall 5–7:
 *     - HeroVideo aus v0.202.0 macht alle vier Fälle rot.
 *     - Ohne `change`-Listener wird nur Fall 4 rot.
 *     - Überschreibt `display` am Knopf das `[hidden]`, werden Fall 1, 2 und 4 rot („Knopf unsichtbar“).
 *     - `tabindex="-1"` am Knopf macht nur Fall 3 rot (Tab-Probe).
 *   - Review #320, alle sieben Fälle:
 *     - Quellen und `load()` vor der `play()`-Frage (Stand c8ac5bca): nur Fall 5 rot, 1 Anfrage an die WebM.
 *     - Knopf vor dem Inhalt, kein Fokuswechsel, Listener ohne `signal`, zusammen: genau Fall 3, 6 und 7 rot,
 *       je mit eigener Meldung.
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
  // Der Knopf sitzt unten rechts, also muss Tab vorher die CTA in der Mitte erreicht haben (WCAG 2.4.3).
  const cta = page.locator('.hero-video .hv-btn--accent');
  await page.locator('body').focus();
  let erreicht = false;
  let ctaVorher = false;
  for (let i = 0; i < 10 && !erreicht; i++) {
    await page.keyboard.press('Tab');
    erreicht = await knopf.evaluate((k) => k === document.activeElement);
    ctaVorher ||= await cta.evaluate((a) => a === document.activeElement);
  }
  expect(erreicht, 'Pause-Knopf nicht in 10 Tab-Schritten erreichbar').toBe(true);
  expect(ctaVorher, 'Tab erreicht den Knopf unten rechts vor der CTA in der Mitte').toBe(true);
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

test('5. play() verweigert (Stromsparmodus, Autoplay-Sperre): keine Medienanfrage, Poster bleibt, kein Knopf', async ({ page }) => {
  // Ein Browser, der nicht abspielen darf, lehnt `play()` ab, bevor er lädt; übrig bleibt nur `load()`
  // mit `preload="none"`. Ob das allein die Datei anfordert, misst dieser Fall (nur Chromium, WebKit ungemessen).
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = function () {
      return Promise.reject(new DOMException('verweigert', 'NotAllowedError'));
    };
  });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const medien = medienZaehler(page);
  await oeffnenUndWarten(page);
  expect(medien, `Medienanfragen trotz verweigertem play(): ${medien.join(', ')}`).toEqual([]);
  await posterGeladen(page);
  await expect(page.locator(KNOPF)).toBeHidden();
});

test('6. Wechsel zu Reduced Motion mit Fokus auf dem Knopf: Fokus bleibt im Hero', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(SEITE);
  const knopf = page.locator(KNOPF);
  await expect(knopf).toBeVisible({ timeout: 10_000 });
  await knopf.focus();

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(knopf).toBeHidden();
  const ziel = await page.evaluate(() => {
    const a = document.activeElement;
    return a === document.body ? 'body' : a?.hasAttribute('data-hero-video') ? 'hero' : a?.tagName ?? 'nichts';
  });
  expect(ziel, 'Fokus fällt mit dem verschwundenen Knopf an den Seitenanfang').toBe('hero');
});

test('7. Seitenwechsel per ClientRouter (astro:before-swap) löst den Reduced-Motion-Listener', async ({ page }) => {
  // Hält der alte Listener noch, hält er beim Wechsel das Video an. Gelöst läuft es weiter: Das ist
  // hier gewollt, weil auf einer echten Seite nach dem Ereignis das Dokument ersetzt wird.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(SEITE);
  await expect(page.locator(KNOPF)).toBeVisible({ timeout: 10_000 });
  await page.evaluate(() => document.dispatchEvent(new Event('astro:before-swap')));

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForTimeout(500);
  expect(await pausiert(page), 'Listener hängt nach astro:before-swap noch am alten Hero').toBe(false);
});
