import { test, expect } from '@playwright/test';

import { seitenAusBuild } from './seiten';
import { bereiteVor } from './layout-befunde.mjs';
import { layoutRegeln, anzahlBefunde, befundZeilen, KAPUTT, HEIL } from './layout-regeln.mjs';

/**
 * Gestaltungsregeln, die man nur sieht (Anlass und Ausnahmen: layout-regeln.mjs).
 *
 * HÄRTEGRAD — meldend, mit Schalter. Anders als layout-audit (weiße Ränder, kaputt, blockiert)
 * sind das Heuristiken mit Ausnahmen. Am Rollout-Tag flächig rot zu sein hat schon einen
 * Vorgänger-Guard getötet (a11y-audit, 28.08.2026: 19 von 22 Repos rot, weggeklickt). Also:
 *
 *   Default                          Befunde stehen als Warnung im Log und als Annotation am Test,
 *                                    der Lauf bleibt grün.
 *   .github/layout-regeln-blocking   im Kundenrepo anlegen → derselbe Befund bricht den Lauf.
 *                                    Der Workflow setzt dann LAYOUT_REGELN=hart.
 *
 * Die Positivkontrolle ist IMMER hart: Meldet die Messung an der kaputten Seite nichts, ist der
 * Guard selbst kaputt, und ein stilles Grün wäre genau der Fehler, den er verhindern soll.
 */
const HART = process.env.LAYOUT_REGELN === 'hart';
const PAGES = seitenAusBuild();

test('layout-regeln Positivkontrolle', async ({ page }) => {
  // Die Textbreiten-Regel braucht einen Container, der breiter ist als die Grenze. Damit die Kontrolle in JEDEM Projekt
  // (390, 768, 1440) etwas beweist, misst sie auf fester Breite statt auf der des Projekts.
  await page.setViewportSize({ width: 1200, height: 900 });

  await page.setContent(KAPUTT);
  await bereiteVor(page);
  const kaputt = await page.evaluate(layoutRegeln);
  expect(kaputt.textbreite.length, 'Kontrolle: Text schmaler als der Container nicht erkannt').toBeGreaterThan(0);
  expect(kaputt.h2.length, 'Kontrolle: abweichende H2-Größe nicht erkannt').toBeGreaterThan(0);
  expect(kaputt.kachelreihen.length, 'Kontrolle: nicht gefüllte Kachelreihe nicht erkannt').toBeGreaterThan(0);
  expect(kaputt.figuren.length, 'Kontrolle: Figur ohne Abstand nicht erkannt').toBeGreaterThan(0);

  await page.setContent(HEIL);
  await bereiteVor(page);
  const heil = await page.evaluate(layoutRegeln);
  expect(befundZeilen(heil), 'Gegenprobe: reparierte Seite samt Ausnahmen meldet etwas').toEqual([]);
});

for (const route of PAGES) {
  test(`layout-regeln ${route}`, async ({ page }) => {
    await page.goto(route, { waitUntil: 'domcontentloaded' });
    await bereiteVor(page);
    const befunde = await page.evaluate(layoutRegeln);
    const zeilen = befundZeilen(befunde);
    const breite = page.viewportSize()?.width;

    if (anzahlBefunde(befunde) > 0) {
      const text = `${route} @ ${breite}px:\n  ${zeilen.join('\n  ')}`;
      test.info().annotations.push({ type: 'layout-regeln', description: text });
      // GitHub-Workflow-Befehl: erscheint als Warnung an der Zusammenfassung des Laufs.
      console.log(`::warning title=layout-regeln ${route} @ ${breite}px::${zeilen.join(' | ')}`);
    }

    if (HART) {
      expect(
        zeilen,
        `${route} @ ${breite}px: Layout-Regeln verletzt (Modus hart):\n  ${zeilen.join('\n  ')}` +
          '\n  Textbreite: max-width entfernen, var(--text-max, none) nutzen oder bewusst data-zeilenlaenge="<grund>";' +
          ' H2: var(--h2-size) nutzen;' +
          ' Kacheln: max-width am Raster entfernen; Figur: margin-bottom setzen.',
      ).toEqual([]);
    }
  });
}
