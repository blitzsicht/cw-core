import { test, expect } from '@playwright/test';

import { seitenAusBuild } from './seiten';
import { bereiteVor } from './layout-befunde.mjs';
import { gestaltungsRegeln, befundZeilen, hoverBefunde, SOLL_TOKENS, HEIL, KAPUTT, HOVER } from './gestaltung-regeln.mjs';
import { breadcrumbLesen, breadcrumbBefunde, imBuild } from './breadcrumb-regeln.mjs';

/**
 * Karte, Kartentitel, Knopf, Abschnitt, Überfahren und Breadcrumb (Anlass und Maßstab: gestaltung-regeln.mjs).
 *
 * HÄRTEGRAD — meldend, mit eigenem Schalter `.github/gestaltung-regeln-blocking` (GESTALTUNG_REGELN=hart). Nicht der
 * Schalter der Layout-Regeln: Kunden, die dort schon blockieren, würden sonst am Einführungstag rot.
 * Fehlen Tokens, steht „NICHT GEPRÜFT“ in der Meldung; im Modus hart bricht das den Lauf.
 *
 * Die Positivkontrolle ist IMMER hart.
 */
const HART = process.env.GESTALTUNG_REGELN === 'hart';
const PAGES = seitenAusBuild();

// Die Config stellt alle Guards auf `reduce`. Neigung und Anheben sind dort abgeschaltet, die Hover-Regel sähe nichts.
test.use({ reducedMotion: 'no-preference' });

test('gestaltung-regeln Positivkontrolle', async ({ page }, info) => {
  await page.setContent(HEIL);
  await bereiteVor(page);
  expect(befundZeilen(await page.evaluate(gestaltungsRegeln, SOLL_TOKENS)), 'Gegenprobe: heile Seite meldet etwas').toEqual([]);
  for (const [fall, { typ, html }] of Object.entries(KAPUTT)) {
    await page.setContent(html);
    await bereiteVor(page);
    const typen = (await page.evaluate(gestaltungsRegeln, SOLL_TOKENS)).befunde.map((b) => b.typ);
    expect(typen, `Kontrolle „${fall}“ nicht erkannt`).toContain(typ);
  }
  if (info.project.name !== 'desktop') return;
  expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: no-preference) and (hover: hover)').matches), 'Hover-Messung braucht Maus und Bewegung').toBe(true);
  for (const [fall, { soll, html, nichtsGeprueft }] of Object.entries(HOVER)) {
    await page.setContent(html);
    await bereiteVor(page);
    const { geprueft, zeilen } = await hoverBefunde(page);
    if (soll) expect(zeilen.join('\n'), `Hover-Kontrolle „${fall}“ nicht erkannt`).toContain(soll);
    else expect(zeilen, `Hover-Gegenprobe „${fall}“ meldet etwas`).toEqual([]);
    if (!nichtsGeprueft) expect(geprueft, `Hover-Kontrolle „${fall}“ hat nichts geprüft`).toBeGreaterThan(0);
  }
});

for (const route of PAGES) {
  test(`gestaltung-regeln ${route}`, async ({ page }, info) => {
    await page.goto(route, { waitUntil: 'domcontentloaded' });
    await bereiteVor(page);
    const b = await page.evaluate(gestaltungsRegeln, SOLL_TOKENS);
    const zeilen = befundZeilen(b);
    // Meldend genügt das einmal je Lauf, an der ersten Seite; hart bricht es jede.
    if (b.ungeprueft.length && (HART || route === PAGES[0])) zeilen.unshift(`NICHT GEPRÜFT gegen cw-core-Maße, Token fehlt: ${b.ungeprueft.join(', ')}. Verglichen nur mit der häufigsten Bauart der Seite.`);
    // Breadcrumb und Überfahren hängen nicht von der Breite ab: einmal, am Desktop.
    if (info.project.name === 'desktop') {
      zeilen.push(...(await hoverBefunde(page)).zeilen);
      const pfad = await page.evaluate(breadcrumbLesen);
      zeilen.push(...(await breadcrumbBefunde(route, pfad, async (href) => {
        const ziel = imBuild(href, page.url(), pfad.canonical);
        return !!ziel && (await page.request.get(ziel)).ok();
      })));
    }

    const breite = page.viewportSize()?.width;
    if (zeilen.length) {
      info.annotations.push({ type: 'gestaltung-regeln', description: `${route} @ ${breite}px:\n  ${zeilen.join('\n  ')}` });
      console.log(`::warning title=gestaltung-regeln ${route} @ ${breite}px::${zeilen.join(' | ')}`);
    }
    if (HART) {
      expect(
        zeilen,
        `${route} @ ${breite}px: Gestaltungsregeln verletzt (Modus hart):\n  ${zeilen.join('\n  ')}` +
          '\n  Bausteine Karte, Knopf und KartenRaster aus cw-core nutzen, oder bewusst data-gestaltung="<grund>" / data-hover="<grund>".',
      ).toEqual([]);
    }
  });
}
