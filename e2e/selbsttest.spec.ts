/**
 * Baustein `Selbsttest` (blitzsicht-ops#1481), Beispielseite `/selbsttest-baustein/` mit ZWEI Tests:
 * `#seitentest` (drei Fragen, Knöpfe auf den Ergebniskarten, Plausible-Ereignisse) und `#blogtest`
 * (zwei Fragen, ohne Überschrift, ohne Knopf, ohne Ereignisse).
 *
 * Geprüft wird, was eine Bewegung oder ein zweiter Test kaputt machen kann: Inhalt ohne
 * JavaScript, Reduced Motion, Tastatur, Fokus, Sprünge im Layout, Wechselwirkung zwischen den
 * Tests und was an Plausible geht. Übernommen aus der Laborseite (cw-core#318): die Tests 1 bis 8.
 *
 * Gegenbeweis:
 *   - Die Plausible-Prüfung zählt die Aufrufe des Stubs und die Länge der Argumentliste. Sie wird
 *     rot bei Props, bei doppeltem `gestartet` und bei Ereignissen des zweiten Tests.
 *   - „Zweiter Test unberührt“ wird rot, wenn beide Tests dieselben Radio-Namen tragen.
 */
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { test, expect, type Page } from '@playwright/test';

const SEITE = '/selbsttest-baustein/';
const T1 = '#seitentest';
const T2 = '#blogtest';

/** Enter auf der ersten Antwort darf nichts abschicken: keine Anfrage, keine neue URL. */
async function enterSchicktNichts(page: Page) {
  const url = page.url();
  const anfragen: string[] = [];
  page.on('request', (r) => anfragen.push(r.url()));
  const antwort = page.locator(`${T1} [data-frage] input`).first();
  await antwort.check();
  await antwort.press('Enter');
  await page.waitForTimeout(500);
  expect(anfragen).toEqual([]);
  expect(page.url()).toBe(url);
}

/** Beantwortet den Test: je Frage die Antwort `index`, danach „Weiter“. */
async function durchklicken(page: Page, test: string, fragen: number, index: number | 'letzte') {
  for (let i = 0; i < fragen; i++) {
    const labels = page.locator(`${test} [data-frage]:visible label`);
    await (index === 'letzte' ? labels.last() : labels.nth(index)).click();
    await page.locator(`${test} [data-weiter]`).click();
  }
}

type Aufruf = { args: unknown[] };
/** Ersetzt `window.plausible` vor dem Laden durch einen Stub, der jeden Aufruf mit allen Argumenten merkt. */
async function plausibleStub(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __aufrufe: { args: unknown[] }[]; plausible: (...a: unknown[]) => void };
    w.__aufrufe = [];
    w.plausible = (...args: unknown[]) => void w.__aufrufe.push({ args });
  });
  return () => page.evaluate(() => (window as unknown as { __aufrufe: Aufruf[] }).__aufrufe);
}

/**
 * Liefert die Beispielseite über einen eigenen Server, der das HTML hinter jedem `</form>` anhält,
 * also vor dem Skript, das den Test verdrahtet. So malt der Browser sicher ein Bild dazwischen;
 * ohne Pause passiert das nur manchmal, und der Sprung beim Laden bleibt unentdeckt (ops#1493).
 */
async function mitAngehaltenemHtml(basis: string, lauf: (url: string) => Promise<void>) {
  let pausen = 0;
  let laeuft = true;
  let fehler: Error | undefined;
  const server = createServer(async (req, res) => {
    try {
      const antwort = await fetch(new URL(req.url ?? '/', basis));
      const typ = antwort.headers.get('content-type') ?? '';
      res.writeHead(antwort.status, { 'content-type': typ });
      if (!typ.includes('text/html')) return void res.end(Buffer.from(await antwort.arrayBuffer()));
      const teile = (await antwort.text()).split('</form>');
      for (const [i, teil] of teile.entries()) {
        res.write(teil + (i < teile.length - 1 ? '</form>' : ''));
        if (i < teile.length - 1) {
          pausen += 1;
          await new Promise((r) => setTimeout(r, 300));
        }
      }
      res.end();
    } catch (e) {
      // Sonst hinge die Anfrage bis zum Zeitlimit, und niemand erführe den Grund.
      if (laeuft) fehler ??= new Error(`Testserver: Nachladen von ${req.url} scheiterte`, { cause: e });
      res.destroy();
    }
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  try {
    await lauf(`http://127.0.0.1:${(server.address() as AddressInfo).port}${SEITE}`);
  } catch (e) {
    throw fehler ?? e; // die Ursache, nicht das „net::ERR_EMPTY_RESPONSE“ danach
  } finally {
    laeuft = false;
    server.closeAllConnections();
    server.close();
  }
  if (fehler) throw fehler;
  expect(pausen, 'zwei Formulare, sonst hat der Server nichts angehalten').toBe(2);
}

test.describe('ohne JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('beide Tests zeigen alle Fragen und den Hinweis statt einer Auswertung', async ({ page }) => {
    await page.goto(SEITE);
    for (const [test, anzahl] of [[T1, 3], [T2, 2]] as const) {
      const fragen = page.locator(`${test} [data-frage]`);
      await expect(fragen).toHaveCount(anzahl);
      for (const f of await fragen.all()) await expect(f).toBeVisible();
      await expect(page.locator(`${test} [data-weiter]`)).toBeHidden();
      await expect(page.locator(`${test} .selbsttest-ohne-js`)).toBeVisible();
      await expect(page.locator(`${test} [data-ergebnis]:visible`)).toHaveCount(0);
    }
  });

  test('Enter auf einer Antwort schickt nichts ab', async ({ page }) => {
    // Ohne `method="dialog"` ginge ein GET mit ?…-frage-0=… raus, die Antworten stünden in der URL.
    await page.goto(SEITE);
    await enterSchicktNichts(page);
  });
});

test.describe('JavaScript an, Skript lief nicht', () => {
  // Blockiertes oder fehlerhaftes Skript, oder ein Browser ohne `@media (scripting)`: Dann darf die
  // Ansicht nicht auf „eine Frage“ schalten, sonst sind die späteren Fragen unerreichbar.
  // Je Formular zwei Skripte: eins am Anfang (`parentElement`) wählt die Ansicht, eins dahinter
  // (`previousElementSibling`) verdrahtet. Fehlt nur das zweite, muss das erste zurücknehmen.
  for (const [fall, kennung, anzahl] of [
    ['beide fehlen', 'currentScript', 4],
    ['nur das Verdrahten fehlt', 'previousElementSibling', 2],
  ] as const) test(`alle Fragen sichtbar, keine toten Knöpfe, nichts wird abgeschickt (${fall})`, async ({ page }) => {
    let entfernt = 0;
    await page.route(`**${SEITE}`, async (route) => {
      const antwort = await route.fetch();
      const html = await antwort.text();
      const ohne = html.replace(/<script>[\s\S]*?<\/script>/g, (skript) => {
        if (!skript.includes('currentScript') || !skript.includes(kennung)) return skript;
        entfernt += 1;
        return '';
      });
      await route.fulfill({ response: antwort, body: ohne });
    });
    await page.goto(SEITE);
    expect(entfernt, 'Selbsttest-Skripte im HTML gefunden und entfernt').toBe(anzahl);

    await expect(page.locator(`${T1} [data-frage]`)).toHaveCount(3);
    for (const f of await page.locator('[data-frage]').all()) await expect(f).toBeVisible();
    await expect(page.locator('[data-weiter]').first()).toBeHidden();
    await expect(page.locator('.selbsttest-ohne-js').first()).toBeVisible();
    await enterSchicktNichts(page);
  });
});

test.describe('Selbsttest', () => {
  // Beide Einstellungen: Eine pauschale `transition-duration` auf `*` gibt unter Reduced Motion jedem
  // Element eine Transition, auch auf `visibility`. Die nächste Frage ist beim focus() dann noch
  // verborgen, und der Fokus fällt auf <body> (gemessen 21.12.2026, 6 von 6 Läufen).
  for (const reducedMotion of ['no-preference', 'reduce'] as const) test(`nur mit der Tastatur bis zum Ergebnis, Fokus geht mit (${reducedMotion})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await page.goto(SEITE);
    await expect(page.locator(`${T1} [data-frage]:visible`)).toHaveCount(1);
    await expect(page.locator(`${T1} .selbsttest-ohne-js`)).toBeHidden();

    // Ohne Antwort geht es nicht weiter, und der Hinweis steht im Status-Bereich.
    await page.locator(`${T1} [data-weiter]`).focus();
    await page.keyboard.press('Enter');
    await expect(page.locator(`${T1} [role=status]`)).toHaveText('Bitte wählen Sie eine Antwort.');

    for (let i = 0; i < 3; i++) {
      await expect(page.locator(`${T1} [data-stand]`)).toHaveText(`Frage ${i + 1} von 3`);
      await expect(page.locator(`${T1} [data-frage]:visible input`).first()).toBeFocused();
      await page.keyboard.press('ArrowDown'); // zweite Antwort, je 1 Punkt
      await page.keyboard.press('Enter');
    }
    const titel = page.locator(`${T1} [data-ergebnis]:visible [data-titel]`);
    await expect(titel).toHaveText('Eine Seite mit eigenen Leistungsseiten'); // 3 Punkte
    await expect(titel).toBeFocused();
    await expect(page.locator(`${T1} [data-ergebnis]:visible`)).toHaveCount(1);
  });

  test('Reduced Motion: Transition nur auf Balken und Knöpfen, nicht auf den Fragen', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(SEITE);
    const dauer = (sel: string) => page.locator(sel).first().evaluate((e) => getComputedStyle(e).transitionDuration);
    // Auf `*` hätten auch Fragen und Ergebniskarten eine Transition (auf `visibility`).
    expect(await dauer(`${T1} [data-frage]`)).toBe('0s');
    expect(await dauer(`${T1} [data-ergebnis]`)).toBe('0s');
    expect(await dauer(`${T1} .selbsttest-antwort`)).toBe('0s');
    // Gegenprobe: dort, wo es eine Bewegung gibt, ist sie gekürzt, nicht entfernt.
    expect(await dauer(`${T1} [data-balken]`)).not.toBe('0s');
  });

  test('blendet erst beim Fragenwechsel ein, nicht beim Laden', async ({ page }) => {
    // Eine Einblendung beim Laden beginnt bei opacity 0 und schiebt den LCP (Lighthouse mobil: +151 ms).
    await page.goto(SEITE);
    const einblendung = () => page.locator(`${T1} [data-frage]:visible`).evaluate((e) => getComputedStyle(e).animationName);
    expect(await einblendung()).toBe('none');
    await page.locator(`${T1} [data-frage]:visible label`).first().click();
    await page.locator(`${T1} [data-weiter]`).click();
    await expect(page.locator(`${T1} [data-stand]`)).toHaveText('Frage 2 von 3');
    expect(await einblendung()).not.toBe('none');
  });

  test('speichert nichts, sendet nichts, nichts springt', async ({ page, context }) => {
    await page.goto(SEITE, { waitUntil: 'networkidle' });
    await page.evaluate(() => {
      const w = window as unknown as { __cls: number };
      w.__cls = 0;
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) w.__cls += (e as unknown as { value: number }).value;
      }).observe({ type: 'layout-shift', buffered: true });
    });
    const anfragen: string[] = [];
    page.on('request', (r) => anfragen.push(r.url()));

    const hoehe = () => page.locator(`${T1} [data-selbsttest]`).evaluate((e) => e.getBoundingClientRect().height);
    const vorher = await hoehe();
    for (let i = 0; i < 3; i++) {
      await page.locator(`${T1} [data-frage]:visible label`).last().click();
      await page.locator(`${T1} [data-weiter]`).click();
      expect(await hoehe(), `Höhe nach Frage ${i + 1}`).toBe(vorher);
    }
    await expect(page.locator(`${T1} [data-ergebnis]:visible [data-titel]`)).toHaveText('Eine Seite mit Funktion');

    expect(anfragen).toEqual([]);
    expect(await context.cookies()).toEqual([]);
    expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
    expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBe(0);
  });

  test('nichts springt beim Laden, auch wenn das HTML vor dem Skript stockt', async ({ page, baseURL }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __cls: number; __bilder: number; __tot: number };
      w.__cls = 0;
      w.__bilder = 0;
      w.__tot = 0;
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) w.__cls += (e as unknown as { value: number }).value;
      }).observe({ type: 'layout-shift', buffered: true });
      // Bilder, in denen ein Formular da ist, sein Skript aber noch nicht lief.
      const bild = () => {
        if (document.querySelector('[data-selbsttest]:not([data-bereit]) .selbsttest-ohne-js')) w.__bilder += 1;
        // Davon die, in denen „Weiter“ schon zu sehen ist, obwohl ein Klick noch nichts tut.
        const weiter = document.querySelector('[data-selbsttest]:not([data-bereit]) [data-weiter]');
        if (weiter?.checkVisibility({ visibilityProperty: true })) w.__tot += 1;
        if (document.readyState !== 'complete') requestAnimationFrame(bild);
      };
      requestAnimationFrame(bild);
    });
    await mitAngehaltenemHtml(baseURL!, async (url) => {
      await page.goto(url, { waitUntil: 'networkidle' });
      const m = await page.evaluate(() => {
        const w = window as unknown as { __cls: number; __bilder: number; __tot: number };
        return { cls: w.__cls, bilder: w.__bilder, tot: w.__tot };
      });
      expect(m.bilder, 'kein Bild vor dem Skript: die Messung hätte nichts sehen können').toBeGreaterThan(2);
      expect(m.cls).toBe(0);
      expect(m.tot, 'Bilder mit sichtbarem, aber wirkungslosem „Weiter“').toBe(0);
      for (const t of [T1, T2]) await expect(page.locator(`${t} [data-weiter]`)).toBeVisible();
    });
  });

  test('zwei Tests auf einer Seite: der zweite bleibt unberührt', async ({ page }) => {
    await page.goto(SEITE);
    // Eigene Radio-Gruppen: sonst löschte die Wahl im einen die im anderen.
    const namen = await page.locator('input[type=radio]').evaluateAll((l) => l.map((e) => (e as HTMLInputElement).name));
    expect(new Set(namen).size).toBe(3 + 2);
    expect(namen.filter((n) => n.startsWith('seitentest-')).length).toBe(9);
    expect(namen.filter((n) => n.startsWith('blogtest-')).length).toBe(4);

    // Test 2 auf Antwort 2 der ersten Frage setzen, dann Test 1 komplett durchspielen.
    await page.locator(`${T2} [data-frage]:visible label`).last().click();
    await durchklicken(page, T1, 3, 'letzte');
    await expect(page.locator(`${T1} [data-ergebnis]:visible`)).toHaveCount(1);

    await expect(page.locator(`${T2} [data-stand]`)).toHaveText('Frage 1 von 2');
    await expect(page.locator(`${T2} [data-ergebnis]:visible`)).toHaveCount(0);
    await expect(page.locator(`${T2} [data-frage]:visible`)).toHaveCount(1);
    await expect(page.locator(`${T2} input:checked`)).toHaveCount(1);
    await expect(page.locator(`${T1} [data-frage] input:checked`)).toHaveCount(3);
    // Der Fokus blieb im ersten Test.
    expect(await page.evaluate(() => document.activeElement?.closest('#blogtest') ?? null)).toBeNull();
    // Der zweite zeigt ohne Überschrift h2-Titel, der erste h3 unter seiner Überschrift.
    await durchklicken(page, T2, 2, 'letzte');
    await expect(page.locator(`${T2} [data-ergebnis]:visible h2`)).toHaveText('Mit Blog planen');
    await expect(page.locator(`${T1} [data-ergebnis]:visible h3`)).toHaveText('Eine Seite mit Funktion');
  });

  test('Ergebnis-Link ist ein normaler Link, fokussierbar, Titel hat weiter den Fokus', async ({ page }) => {
    await page.goto(SEITE);
    const anfragen: string[] = [];
    page.on('request', (r) => anfragen.push(r.url()));
    await durchklicken(page, T1, 3, 'letzte');
    const titel = page.locator(`${T1} [data-ergebnis]:visible [data-titel]`);
    await expect(titel).toBeFocused();
    const link = page.locator(`${T1} [data-ergebnis]:visible a.selbsttest-link`);
    expect(await link.evaluate((e) => e.tagName)).toBe('A');
    await expect(link).toHaveAttribute('href', '/pakete/');
    await expect(link).toHaveText('Pakete ansehen');
    await page.keyboard.press('Tab');
    await expect(link).toBeFocused();
    // Die verborgenen Ergebnisse tragen ihre Links nicht in der Tab-Reihenfolge.
    await expect(page.locator(`${T1} a.selbsttest-link:visible`)).toHaveCount(1);
    expect(anfragen.filter((u) => /pakete|kontakt/.test(u))).toEqual([]);
    // Zweiter Test: Ergebnis ohne Link.
    await durchklicken(page, T2, 2, 'letzte');
    await expect(page.locator(`${T2} a`)).toHaveCount(0);
  });

  test('Plausible: genau einmal gestartet, einmal fertig, nur der Name, nichts vom zweiten Test', async ({ page }) => {
    const aufrufe = await plausibleStub(page);
    await page.goto(SEITE);
    expect(await aufrufe()).toEqual([]);

    // Ohne gültige Antwort kein „gestartet“.
    await page.locator(`${T1} [data-weiter]`).click();
    expect(await aufrufe()).toEqual([]);

    await page.locator(`${T1} [data-frage]:visible label`).first().click();
    await page.locator(`${T1} [data-weiter]`).click();
    expect(await aufrufe()).toEqual([{ args: ['Selbsttest gestartet'] }]);

    // Rest durchspielen. Weitere „Weiter“ lösen kein zweites „gestartet“ aus.
    await durchklicken(page, T1, 2, 'letzte');
    await expect(page.locator(`${T1} [data-stand]`)).toHaveText('Ihr Ergebnis');
    expect(await aufrufe()).toEqual([{ args: ['Selbsttest gestartet'] }, { args: ['Selbsttest fertig'] }]);

    // Neu starten und noch einmal durch: bleibt bei je einem Aufruf je Seitenaufruf.
    await page.locator(`${T1} [data-weiter]`).click();
    await expect(page.locator(`${T1} [data-stand]`)).toHaveText('Frage 1 von 3');
    await durchklicken(page, T1, 3, 'letzte');
    await expect(page.locator(`${T1} [data-stand]`)).toHaveText('Ihr Ergebnis');
    // Der zweite Test hat keine `ereignisse` und meldet nichts, auch nicht beim Ergebnis.
    await durchklicken(page, T2, 2, 'letzte');
    await expect(page.locator(`${T2} [data-stand]`)).toHaveText('Ihr Ergebnis');

    const alle = await aufrufe();
    expect(alle).toHaveLength(2);
    for (const a of alle) expect(a.args, 'kein zweites Argument (props)').toHaveLength(1);
    expect(JSON.stringify(alle)).not.toMatch(/Funktion|Leistungsseiten|Blog|punkte/i);
  });
});
