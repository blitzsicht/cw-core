/**
 * Ein Klick ist eine Meldung, in jedem trackingMode außer `none`.
 *
 * Anlass (30.12.2026, ops#1612): Bei `full` zählte das Layout nicht selbst, sondern verließ sich auf `<PlausibleEvents />` in
 * jeder Seite. Auf Impressum und Datenschutz zweier Kunden fehlte der Baustein, Anrufe von dort fehlten in der Zählung.
 *
 * Der Modus wird im ausgelieferten HTML umgestellt, damit alle Fälle dieselbe Seite prüfen. Gegenbeweis: Startet das Layout
 * nur bei `inline`, wird „full ohne Baustein“ rot.
 */
import { test, expect, type Page } from '@playwright/test';

/** Lädt die Seite im gewünschten Modus, klickt einen Telefon-Link und gibt die gemeldeten Namen zurück. */
async function klickAufTelefon(page: Page, pfad: string, modus: string): Promise<string[]> {
  await page.addInitScript(() => {
    const w = window as unknown as { gemeldet: string[]; plausible: (n: string) => void };
    w.gemeldet = [];
    w.plausible = (n) => { w.gemeldet.push(n); };
  });
  await page.route(`**${pfad}`, async (route) => {
    const antwort = await route.fetch();
    const html = await antwort.text();
    expect(html, 'Seite ohne data-cw-tracking').toMatch(/data-cw-tracking="\w+"/);
    await route.fulfill({
      response: antwort,
      body: html.replace(/data-cw-tracking="\w+"/, `data-cw-tracking="${modus}"`).replace('</body>', '<a id="probe" href="tel:+49941000">Probe</a></body>'),
    });
  });
  await page.goto(pfad, { waitUntil: 'load' });
  return page.evaluate(() => {
    window.addEventListener('click', (e) => e.preventDefault());
    document.getElementById('probe')!.click();
    return (window as unknown as { gemeldet: string[] }).gemeldet.filter((n) => n.endsWith('Click'));
  });
}

const OHNE_BAUSTEIN = '/textbreite/';
const MIT_BAUSTEIN = '/tracking-full-mode/';

for (const [fall, pfad, modus, soll] of [
  ['inline', OHNE_BAUSTEIN, 'inline', ['Phone Click']],
  ['full ohne Baustein', OHNE_BAUSTEIN, 'full', ['Phone Click']],
  ['full mit Baustein', MIT_BAUSTEIN, 'full', ['Phone Click']],
  ['none', OHNE_BAUSTEIN, 'none', []],
] as const) {
  test(`trackingMode ${fall}: Meldungen je Klick ${soll.length}`, async ({ page }) => {
    expect(await klickAufTelefon(page, pfad, modus)).toEqual(soll);
  });
}
