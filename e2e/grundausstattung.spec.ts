/**
 * Grundausstattung Bewegung (blitzsicht-ops#1479, cw-core#259): Reveal wartet nur unterhalb
 * des ersten Bildschirms, Sprungmarke und Druck zeigen alles, Laufbänder lassen sich anhalten.
 *
 * Seiten aus examples: /grundausstattung/ (so bekommen es Kunden), /grundausstattung-null/
 * (derselbe Inhalt ohne Bewegung, Messlatte) und /grundausstattung-schwer/ (Hero wartet schon
 * im HTML, also das Verhalten bis v0.204.0).
 *
 * Gegenbeweis:
 *   - Die Gegenprobe-Seite MUSS den Hero zuerst unsichtbar zeigen und einen späteren LCP haben,
 *     sonst misst der Aufbau nichts (eigene Tests unten, nicht nur Sabotage).
 *   - Jeder Test, der „nichts wartet“ prüft, zählt vorher, dass auf derselben Seite ohne den
 *     Schalter (Druck, Reduced Motion) etwas wartet (> 0), statt mit 0 Elementen zu bestehen.
 *   - Sabotage am 22.12.2026, je einzeln gegen diese Datei gelaufen (Ergebnis im PR):
 *     Runtime ohne `el.contains(ziel)`, ohne `zielZeigen` im Klick, ohne Print-Regel, ohne
 *     `!important` an `animation-play-state`, alter Vorzustand am Element statt an
 *     `[data-motion-wartet]`, Runtime ohne Reduced-Motion-Abfrage, Taste unter Reduced Motion
 *     sichtbar. Jeder Fall macht mindestens einen Test rot; „ohne `zielZeigen` im Klick“ erst
 *     seit dem Test „Klick ohne hashchange“ (vorher fing `hashchange` den Fehler auf).
 *   - Nach dem Review (cw-core#331) zusätzlich: Klick-Handler wieder in der Bubble-Phase,
 *     Runtime ohne `revealErreichbar`, Pause-Regel nur in tokens-base statt in der Taste,
 *     Taste ohne die `scripting: none`-Regel (sichtbar ohne JavaScript). Den Safari-Fall (kein
 *     `scripting`, Taste fehlte) kann Chromium nicht nachstellen; er steht nur im Code-Kommentar.
 *   - Nach Runde 2 des Reviews zusätzlich: Runtime ohne `wartendeNachpruefen` an `resize`/
 *     ResizeObserver, Runtime ohne `nachWechsel` an `astro:after-swap` (Ergebnis im PR).
 *   - Weitere Seiten: /grundausstattung-router/ (Astros ClientRouter übernimmt den Klick) und
 *     /grundausstattung-grenzen/ (Reveal zu hoch oder zu tief für den Beobachter, ohne tokens-base).
 *   - `use.reducedMotion` wirkt hier nicht (cw-core#202), deshalb `page.emulateMedia`.
 */
import { test, expect, type Page } from '@playwright/test';

const GRUND = '/grundausstattung/';
const NULL = '/grundausstattung-null/';
const SCHWER = '/grundausstattung-schwer/';
const ROUTER = '/grundausstattung-router/';
const GRENZEN = '/grundausstattung-grenzen/';

/** Alle Elemente, die einen Reveal-Vorzustand tragen können. */
const REVEAL = '[data-motion-reveal], [data-motion-stagger], [data-motion-text-reveal]';

test.use({ viewport: { width: 1280, height: 800 } });

/**
 * Wo das Ziel nach dem Sprung oben stehen muss: scroll-padding-top der Seite plus
 * scroll-margin-top des Ziels (tokens-base setzt 4rem, das Labor 80px, zusammen 144 px).
 * Der Fehler aus cw-core#259 läge 32 px daneben.
 */
const sollOben = (page: Page) =>
  page.evaluate(() => {
    const px = (v: string) => (Number.isFinite(parseFloat(v)) ? parseFloat(v) : 0);
    return (
      px(getComputedStyle(document.documentElement).scrollPaddingTop) +
      px(getComputedStyle(document.getElementById('ziel')!).scrollMarginTop)
    );
  });

const zweiFrames = (page: Page) =>
  page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

/** Wartet, bis die Scrollposition drei Frames lang steht (weiches Scrollen aus tokens-base). */
async function scrollSteht(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((fertig) => {
        let letzte = -1;
        let ruhig = 0;
        const schritt = () => {
          const y = window.scrollY;
          ruhig = y === letzte ? ruhig + 1 : 0;
          letzte = y;
          if (ruhig >= 3) fertig();
          else requestAnimationFrame(schritt);
        };
        requestAnimationFrame(schritt);
      }),
  );
}

/**
 * Merkt sich ab dem ersten Frame die kleinste Deckkraft im Hero, bis `load` plus eine
 * Übergangsdauer vorbei ist. Läuft als Init-Skript, also vor jedem Skript der Seite.
 */
function heroDeckkraftMessen() {
  const w = window as unknown as { __heroMin: number; __heroFrames: number; __heroFertig: boolean };
  w.__heroMin = 1;
  w.__heroFrames = 0;
  w.__heroFertig = false;
  let ende = Infinity;
  addEventListener('load', () => (ende = performance.now() + 900));
  const schritt = () => {
    const hero = document.querySelector('[data-labor="hero"]');
    if (hero) {
      w.__heroFrames++;
      hero.querySelectorAll<HTMLElement>('*').forEach((el) => {
        const o = Number(getComputedStyle(el).opacity);
        if (o < w.__heroMin) w.__heroMin = o;
      });
    }
    if (performance.now() < ende) requestAnimationFrame(schritt);
    else w.__heroFertig = true;
  };
  requestAnimationFrame(schritt);
}

async function heroMinimum(page: Page, url: string) {
  await page.addInitScript(heroDeckkraftMessen);
  await page.goto(url);
  await page.waitForFunction(() => (window as unknown as { __heroFertig: boolean }).__heroFertig);
  return page.evaluate(() => {
    const w = window as unknown as { __heroMin: number; __heroFrames: number };
    return { min: w.__heroMin, frames: w.__heroFrames };
  });
}

test('erster Bildschirm: der Hero ist ab dem ersten Bild sichtbar, obwohl er in einem Reveal steckt', async ({ page }) => {
  const { min, frames } = await heroMinimum(page, GRUND);
  expect(frames, 'Messung lief nie').toBeGreaterThan(3);
  expect(min).toBe(1);
  // Der Hero ist wirklich ein Reveal (sonst bestünde der Test auch ohne Umkehr).
  await expect(page.locator('[data-labor="hero"] [data-motion-reveal]')).toHaveCount(1);
  await expect(page.locator('[data-labor="hero"] [data-motion-text-reveal]')).toHaveCount(1);
  await expect(page.locator('[data-labor="hero"] [data-motion-wartet]')).toHaveCount(0);
  // Und weiter unten wartet etwas, sonst wäre „nichts wartet“ trivial.
  expect(await page.locator('[data-motion-wartet]').count()).toBeGreaterThan(0);
});

test('Gegenprobe: wartet der Hero schon im HTML, ist er zuerst unsichtbar', async ({ page }) => {
  const { min, frames } = await heroMinimum(page, SCHWER);
  expect(frames).toBeGreaterThan(3);
  expect(min).toBeLessThan(0.5);
});

test('unterhalb wartet es und blendet beim Scrollen ein', async ({ page }) => {
  await page.goto(GRUND);
  await zweiFrames(page);
  for (const block of ['unten-1', 'staffel', 'text-unten']) {
    const el = page.locator(`[data-labor="${block}"]`).locator(REVEAL).first();
    expect(await el.getAttribute('data-motion-wartet'), block).toBe('');
  }
  const unten = page.locator('[data-labor="unten-1"] [data-motion-reveal]');
  expect(await unten.evaluate((el) => getComputedStyle(el).opacity)).toBe('0');

  await unten.scrollIntoViewIfNeeded();
  await expect.poll(() => unten.getAttribute('data-motion-wartet')).toBeNull();
  await expect(unten).toHaveClass(/is-visible/);
  await expect.poll(() => unten.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
});

test('Sprungmarke beim Laden: Ziel steht genau unter der Leiste (cw-core#259, Punkt 2)', async ({ page }) => {
  await page.goto(GRUND + '#ziel');
  await page.waitForLoadState('load');
  await scrollSteht(page);
  await page.waitForTimeout(800); // länger als der Übergang: ein später Versatz fiele jetzt auf
  const r = await page.evaluate(() => ({
    oben: document.getElementById('ziel')!.getBoundingClientRect().top,
    wartet: !!document.getElementById('ziel')!.closest('[data-motion-wartet]'),
    y: window.scrollY,
  }));
  expect(r.y, 'Seite ist gar nicht gesprungen').toBeGreaterThan(500);
  expect(r.wartet).toBe(false);
  const soll = await sollOben(page);
  expect(soll, 'Sollposition nicht ermittelt').toBeGreaterThan(64);
  expect(Math.abs(r.oben - soll)).toBeLessThanOrEqual(2);
});

test('Klick auf Sprungmarke: Ziel steht genau unter der Leiste, auch wenn es noch wartete', async ({ page }) => {
  await page.goto(GRUND);
  await zweiFrames(page);
  // Vorbedingung: der Wrapper des Ziels wartet, sonst prüft der Klick nichts.
  expect(await page.evaluate(() => !!document.getElementById('ziel')!.closest('[data-motion-wartet]'))).toBe(true);
  await page.locator('[data-labor="hero"] a[href="#ziel"]').click();
  await scrollSteht(page);
  await page.waitForTimeout(800);
  const oben = await page.evaluate(() => document.getElementById('ziel')!.getBoundingClientRect().top);
  expect(Math.abs(oben - (await sollOben(page)))).toBeLessThanOrEqual(2);
});

test('Klick ohne hashchange (Adresse trägt schon #ziel): der Klick-Handler allein zeigt das Ziel', async ({ page }) => {
  // Beim ersten Klick fängt `hashchange` einen fehlenden Klick-Handler auf (Sabotage 22.12.2026:
  // der Test darüber blieb ohne `zielZeigen` im Klick grün). Steht der Hash schon in der Adresse,
  // feuert kein `hashchange`, und nur der Klick-Handler verhindert die 32 px.
  await page.goto(GRUND);
  await zweiFrames(page);
  await page.evaluate(() => history.replaceState(null, '', '#ziel'));
  expect(await page.evaluate(() => !!document.getElementById('ziel')!.closest('[data-motion-wartet]'))).toBe(true);
  let hashchange = false;
  await page.exposeFunction('__hashchange', () => (hashchange = true));
  await page.evaluate(() => addEventListener('hashchange', () => (window as unknown as { __hashchange: () => void }).__hashchange()));
  await page.locator('[data-labor="hero"] a[href="#ziel"]').click();
  await scrollSteht(page);
  await page.waitForTimeout(800);
  expect(hashchange, 'Vorbedingung: kein hashchange').toBe(false);
  const oben = await page.evaluate(() => document.getElementById('ziel')!.getBoundingClientRect().top);
  expect(Math.abs(oben - (await sollOben(page)))).toBeLessThanOrEqual(2);
});

test('ClientRouter übernimmt den Klick (preventDefault, kein hashchange): das wartende Ziel steht trotzdem richtig', async ({ page }) => {
  await page.goto(ROUTER);
  await zweiFrames(page);
  // Vorbedingungen: Router aktiv, Ziel wartet.
  await expect(page.locator('meta[name="astro-view-transitions-enabled"]')).toHaveCount(1);
  expect(await page.evaluate(() => !!document.getElementById('ziel')!.closest('[data-motion-wartet]'))).toBe(true);
  let hashchange = false;
  await page.exposeFunction('__hashchange', () => (hashchange = true));
  await page.evaluate(() => {
    const w = window as unknown as { __hashchange: () => void; __verhindert: boolean | null };
    w.__verhindert = null;
    addEventListener('hashchange', () => w.__hashchange());
    // Bubble-Phase am window, also nach dem Handler des Routers am document.
    addEventListener('click', (e) => (w.__verhindert = e.defaultPrevented));
  });
  await page.locator('[data-labor="hero"] a[href="#ziel"]').click();
  await scrollSteht(page);
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => (window as unknown as { __verhindert: boolean | null }).__verhindert), 'Vorbedingung: der Router hat den Klick übernommen').toBe(true);
  expect(hashchange, 'Vorbedingung: kein hashchange').toBe(false);
  const oben = await page.evaluate(() => document.getElementById('ziel')!.getBoundingClientRect().top);
  expect(Math.abs(oben - (await sollOben(page)))).toBeLessThanOrEqual(2);
});

/**
 * Zählt, wie viele Elemente ein noch lebender IntersectionObserver festhält, obwohl sie nicht mehr
 * im Dokument stehen. Umhüllt dazu observe/unobserve/disconnect, bevor die Seite lädt.
 */
function beobachterZaehlen() {
  const lebend = new Map<IntersectionObserver, Set<Element>>();
  const p = IntersectionObserver.prototype;
  const { observe, unobserve, disconnect } = p;
  p.observe = function (this: IntersectionObserver, el: Element) {
    if (!lebend.has(this)) lebend.set(this, new Set());
    lebend.get(this)!.add(el);
    return observe.call(this, el);
  };
  p.unobserve = function (this: IntersectionObserver, el: Element) {
    lebend.get(this)?.delete(el);
    return unobserve.call(this, el);
  };
  p.disconnect = function (this: IntersectionObserver) {
    lebend.delete(this);
    return disconnect.call(this);
  };
  const w = window as unknown as { __festgehalten: () => { weg: number; da: number } };
  w.__festgehalten = () => {
    let weg = 0;
    let da = 0;
    lebend.forEach((s) => s.forEach((el) => (el.isConnected ? da++ : weg++)));
    return { weg, da };
  };
}

test('ClientRouter-Wechsel: kein ausgetauschtes Element bleibt beobachtet, das neue Markup wartet und blendet ein', async ({ page }) => {
  await page.addInitScript(beobachterZaehlen);
  await page.goto(ROUTER);
  await zweiFrames(page);
  const festgehalten = () =>
    page.evaluate(() => (window as unknown as { __festgehalten: () => { weg: number; da: number } }).__festgehalten());
  // Vorbedingung: Das Ziel wartet und wird beobachtet (sonst misst der Zähler nichts).
  expect(await page.evaluate(() => !!document.getElementById('ziel')!.closest('[data-motion-wartet]'))).toBe(true);
  expect((await festgehalten()).da, 'Vorbedingung: der Zähler sieht den Beobachter').toBeGreaterThan(0);
  const altesZiel = await page.evaluateHandle(() => document.getElementById('ziel'));

  await page.locator('[data-labor="wechsel"]').click();
  await page.waitForURL(/\?zwei$/);
  await zweiFrames(page);
  // Vorbedingung: Der Router hat das Markup getauscht, die Seite wurde nicht neu geladen.
  expect(await altesZiel.evaluate((el) => (el as Element).isConnected), 'Vorbedingung: altes Markup ist weg').toBe(false);
  expect(await page.evaluate(() => typeof (window as unknown as { __festgehalten?: unknown }).__festgehalten), 'Vorbedingung: kein Neuladen').toBe('function');

  expect((await festgehalten()).weg, 'ausgetauschte Elemente, die noch beobachtet werden').toBe(0);
  // Das neue Markup wartet wieder und blendet beim Scrollen ein.
  const wrapper = page.locator('#ziel').locator('xpath=ancestor::*[@data-motion-reveal][1]');
  await expect(wrapper).toHaveAttribute('data-motion-wartet', '');
  await page.locator('#ziel').scrollIntoViewIfNeeded();
  await expect(wrapper).toHaveClass(/is-visible/);
});

test('Druck: nichts bleibt unsichtbar (cw-core#259, Punkt 1)', async ({ page }) => {
  await page.goto(GRUND);
  await zweiFrames(page);
  const unsichtbar = () =>
    page.evaluate(() =>
      Array.from(
        document.querySelectorAll<HTMLElement>(
          '[data-motion-reveal], [data-motion-stagger] > *, [data-motion-text-unit]',
        ),
      ).filter((el) => getComputedStyle(el).opacity !== '1').length,
    );
  const amBildschirm = await unsichtbar();
  expect(amBildschirm, 'ohne Druck muss unten etwas warten').toBeGreaterThan(0);
  await page.emulateMedia({ media: 'print' });
  expect(await unsichtbar()).toBe(0);
});

/** Laufband-Spur im Labor (Testimonials) und ihre Pause-Taste. */
function laufband(page: Page) {
  const abschnitt = page.locator('[data-labor="laufband"] section');
  return {
    abschnitt,
    taste: abschnitt.locator('button[data-bewegung-pause]'),
    spur: abschnitt.locator('.track'),
  };
}

const spielzustand = (page: Page) =>
  laufband(page).spur.evaluate((el) => getComputedStyle(el).animationPlayState);

test('Pause-Taste per Klick hält das Laufband an und lässt es weiterlaufen', async ({ page }) => {
  await page.goto(GRUND);
  const { abschnitt, taste, spur } = laufband(page);
  await taste.scrollIntoViewIfNeeded();
  await expect(taste).toBeVisible();
  await expect(taste).toHaveAttribute('aria-pressed', 'false');
  await expect(taste).toHaveAccessibleName('Laufband anhalten');
  expect(await spielzustand(page)).toBe('running');

  await taste.click();
  await expect(taste).toHaveAttribute('aria-pressed', 'true');
  await expect(abschnitt).toHaveAttribute('data-bewegung-angehalten', '');
  expect(await spielzustand(page)).toBe('paused');
  // Steht wirklich: zwei Messungen im Abstand von 300 ms sind gleich. Erst nach zwei Frames
  // messen, sonst rückt das Band zwischen Klick und Pause noch einen Takt weiter (1 von 50).
  await zweiFrames(page);
  const a = await spur.evaluate((el) => getComputedStyle(el).transform);
  await page.waitForTimeout(300);
  expect(await spur.evaluate((el) => getComputedStyle(el).transform)).toBe(a);
  // Beschriftung bleibt, der Zustand steht in aria-pressed.
  await expect(taste).toHaveAccessibleName('Laufband anhalten');

  await taste.click();
  await expect(taste).toHaveAttribute('aria-pressed', 'false');
  await expect(abschnitt).not.toHaveAttribute('data-bewegung-angehalten');
  expect(await spielzustand(page)).toBe('running');
});

test('Pause-Taste per Tastatur (Leertaste und Enter)', async ({ page }) => {
  await page.goto(GRUND);
  const { taste } = laufband(page);
  await taste.focus();
  await page.keyboard.press('Space');
  await expect(taste).toHaveAttribute('aria-pressed', 'true');
  expect(await spielzustand(page)).toBe('paused');
  await page.keyboard.press('Enter');
  await expect(taste).toHaveAttribute('aria-pressed', 'false');
  expect(await spielzustand(page)).toBe('running');
});

test('Reduced Motion: nichts wartet, die Taste ist weg', async ({ page }) => {
  // Gegenprobe im selben Test: ohne Reduced Motion wartet unten etwas.
  await page.goto(GRUND);
  await zweiFrames(page);
  expect(await page.locator('[data-motion-wartet]').count()).toBeGreaterThan(0);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(GRUND);
  await zweiFrames(page);
  expect(await page.locator('[data-motion-wartet]').count()).toBe(0);
  await expect(laufband(page).taste).toBeHidden();
});

test('Grenzfälle: Reveal höher als sechs Bildschirme und Reveal am Seitenende warten nicht, ein gewöhnlicher schon', async ({ page }) => {
  await page.goto(GRENZEN);
  await zweiFrames(page);
  const wartet = (name: string) => page.locator(`[data-labor="${name}"] [data-motion-wartet]`).count();
  expect(await wartet('normal'), 'Gegenprobe: der gewöhnliche Reveal wartet').toBe(1);
  expect(await wartet('hoch')).toBe(0);
  expect(await wartet('ende')).toBe(0);
  await expect(page.locator('[data-labor="hoch"] [data-motion-reveal]')).toHaveClass(/is-visible/);
  await expect(page.locator('[data-labor="ende"] [data-motion-reveal]')).toHaveClass(/is-visible/);
  // Ganz unten angekommen: auch der gewöhnliche ist dann eingeblendet, nichts wartet mehr.
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await page.locator('[data-labor="normal"]').scrollIntoViewIfNeeded();
  await expect(page.locator('[data-labor="normal"] [data-motion-wartet]')).toHaveCount(0);
});

test('Bildschirm wird nach dem Start höher: ein wartender Reveal, der dadurch unerreichbar wird, wird gezeigt', async ({ page }) => {
  await page.goto(GRENZEN);
  await zweiFrames(page);
  const spaet = page.locator('[data-labor="spaet"] [data-motion-reveal]');
  await expect(spaet, 'Vorbedingung: bei 800 px Höhe ist er erreichbar und wartet').toHaveAttribute('data-motion-wartet', '');
  // Bei 1600 px liegt er im unteren Rand von 10 %, den der Beobachter nie zählt.
  await page.setViewportSize({ width: 1280, height: 1600 });
  // Ganz nach unten: Ohne Nachprüfung bliebe er auch hier unsichtbar (Gegenprobe per Sabotage).
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(spaet).toHaveClass(/is-visible/);
  await expect(spaet).not.toHaveAttribute('data-motion-wartet', '');
});

test('Pause-Taste wirkt auch ohne tokens-base.css', async ({ page }) => {
  // Vorbedingung: Die Seite lädt tokens-base wirklich nicht (dessen weiches Scrollen fehlt),
  // die Laborseite schon.
  await page.goto(GRUND);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe('smooth');
  await page.goto(GRENZEN);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe('auto');
  const { taste, spur } = laufband(page);
  await taste.scrollIntoViewIfNeeded();
  expect(await spur.evaluate((el) => getComputedStyle(el).animationPlayState)).toBe('running');
  await taste.click();
  await expect(taste).toHaveAttribute('aria-pressed', 'true');
  expect(await spur.evaluate((el) => getComputedStyle(el).animationPlayState)).toBe('paused');
});

test.describe('ohne JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('keine Pause-Taste (sie täte nichts), das Laufband ist trotzdem da', async ({ page }) => {
    await page.goto(GRUND);
    await expect(laufband(page).abschnitt).toHaveCount(1);
    await expect(laufband(page).taste).toHaveCount(1);
    await expect(laufband(page).taste).toBeHidden();
  });
});

/**
 * Merkt sich, ab wann im Hero alles voll sichtbar ist (erster Frame mit Deckkraft 1 überall).
 * Nötig neben dem LCP: Chrome zählt ein Element, das zuerst auf opacity 0 steht, gar nicht als
 * LCP-Kandidaten und nimmt ein anderes (gemessen 22.12.2026: in der Gegenprobe die
 * Seitenüberschrift, LCP sogar früher). LCP allein würde das Warten also verstecken.
 */
function heroSichtbarAbMessen() {
  const w = window as unknown as { __heroAb: number };
  w.__heroAb = -1;
  const schritt = () => {
    const hero = document.querySelector('[data-labor="hero"]');
    const teile = hero ? Array.from(hero.querySelectorAll<HTMLElement>('*')) : [];
    if (teile.length && teile.every((el) => getComputedStyle(el).opacity === '1')) {
      w.__heroAb = performance.now();
      return;
    }
    requestAnimationFrame(schritt);
  };
  requestAnimationFrame(schritt);
}

type Lauf = { lcp: number; lcpImHero: boolean; heroAb: number };

/** Eine Seite unter Drosselung (CPU 4×, 150 ms Latenz), Median aus drei Läufen je Wert. */
async function gedrosselt(page: Page, url: string): Promise<Lauf> {
  await page.addInitScript(heroSichtbarAbMessen);
  const laeufe: Lauf[] = [];
  for (let i = 0; i < 3; i++) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 150,
      downloadThroughput: (1.6 * 1024 * 1024) / 8,
      uploadThroughput: (750 * 1024) / 8,
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForFunction(() => (window as unknown as { __heroAb: number }).__heroAb > 0, null, {
      timeout: 10_000,
    });
    laeufe.push(
      await page.evaluate(
        () =>
          new Promise<Lauf>((fertig) => {
            new PerformanceObserver((liste) => {
              const e = liste.getEntries() as (PerformanceEntry & { element?: Element | null })[];
              const letzter = e[e.length - 1];
              fertig({
                lcp: letzter.startTime,
                lcpImHero: !!letzter.element?.closest('[data-labor="hero"]'),
                heroAb: (window as unknown as { __heroAb: number }).__heroAb,
              });
            }).observe({ type: 'largest-contentful-paint', buffered: true });
          }),
      ),
    );
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await cdp.detach();
  }
  const median = (k: 'lcp' | 'heroAb') => laeufe.map((l) => l[k]).sort((a, b) => a - b)[1];
  return { lcp: median('lcp'), heroAb: median('heroAb'), lcpImHero: laeufe.every((l) => l.lcpImHero) };
}

/**
 * Spielraum gegen die Nullfassung. Gemessen am 22.12.2026 (Mac, 5 Läufe je Median aus 3): LCP +16 bis +28 ms,
 * Hero +9 bis +24 ms; die Gegenprobe (Hero wartet) liegt ~620 ms später. 100 ms ließen auf einem langsameren
 * CI-Runner zu wenig Luft (e2e läuft ohne Retry, Review cw-core#331, Runde 2, Befund 5); 150 ms sind das Fünffache
 * des lokalen Abstands und ein Viertel der Gegenprobe. Ein wartender Hero fällt zusätzlich an `lcpImHero` auf.
 */
const SPIELRAUM_MS = 150;

test('LCP: Grundausstattung höchstens 150 ms über der Nullfassung, Gegenprobe zeigt den Hero spät', async ({ page }) => {
  test.setTimeout(120_000);
  // Die Nullfassung ist wirklich ohne Bewegung.
  await page.goto(NULL);
  expect(await page.locator(REVEAL).count()).toBe(0);
  expect(await page.locator('button[data-bewegung-pause]').count()).toBe(0);

  const nullwert = await gedrosselt(page, NULL);
  const grund = await gedrosselt(page, GRUND);
  const schwer = await gedrosselt(page, SCHWER);
  const r = (l: Lauf) => `LCP ${Math.round(l.lcp)}${l.lcpImHero ? '' : ' (nicht im Hero)'} / Hero ${Math.round(l.heroAb)}`;
  test.info().annotations.push({
    type: 'ms, Median aus 3',
    description: `null ${r(nullwert)} · grund ${r(grund)} · schwer ${r(schwer)}`,
  });
  // Der LCP misst den Hero, nicht ein Ersatzelement.
  expect(nullwert.lcpImHero).toBe(true);
  expect(grund.lcpImHero).toBe(true);
  expect(grund.lcp).toBeLessThanOrEqual(nullwert.lcp + SPIELRAUM_MS);
  expect(grund.heroAb).toBeLessThanOrEqual(nullwert.heroAb + SPIELRAUM_MS);
  // Gegenprobe: wartet der Hero, steht er mindestens eine Übergangsdauer später da.
  expect(schwer.heroAb, 'Gegenprobe misst keinen Unterschied').toBeGreaterThan(grund.heroAb + 300);
});
