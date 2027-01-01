// @ts-check
/**
 * Der Footer nennt das laufende Jahr, und kein Schnappschuss hängt am Jahr.
 *
 * Lauf: `node --test tests/blocks/footer-jahr.test.js`
 *
 * ANLASS: Am 01.01.2027 wurde die CI jedes PRs rot. Die Schnappschüsse in whatsapp-links.test.js stammen aus 2026, der
 * Footer schrieb schon 2027. `normalize()` setzt seitdem einen Platzhalter ein, deshalb prüft diese Datei das Jahr selbst.
 */
import { test, after, mock } from 'node:test';
import assert from 'node:assert/strict';
import { renderer, schliessen, normalize } from './_render-astro.js';

after(schliessen);

const FOOTER = 'src/components/layout/Footer.astro';

for (const jahr of [2026, 2027, 2031]) {
  test(`Footer nennt ${jahr}, der Schnappschuss nicht`, async () => {
    const r = await renderer();
    mock.timers.enable({ apis: ['Date'], now: new Date(`${jahr}-06-15T12:00:00Z`) });
    try {
      const html = await r.render(FOOTER, { siteName: 'Testkunde' });
      assert.ok(html.includes(`© ${jahr} Testkunde`), html.match(/©[^<]*/)?.[0]);
      assert.ok(normalize(html).includes('© <JAHR> Testkunde'));
    } finally {
      mock.timers.reset();
    }
  });
}
