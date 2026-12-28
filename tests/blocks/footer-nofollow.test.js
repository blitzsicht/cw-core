// @ts-check
/**
 * Footer.astro: Backlink und Status-Links tragen `nofollow` auf Kundenseiten, auf
 * blitzsicht.com selbst nicht. Andere Links des Footers bleiben, wie sie sind.
 *
 * Lauf: `node --test tests/blocks/footer-nofollow.test.js`
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { renderer, schliessen, normalize } from './_render-astro.js';

after(schliessen);

/** `rel` je Link-Ziel. @param {string | undefined} site */
async function relJeZiel(site) {
  const r = await renderer();
  const html = normalize(await r.render('src/components/layout/Footer.astro', {
    siteName: 'Testkunde',
    whatsapp: '+49 151 2345678',
    statusBadge: { slug: 'testkunde' },
    psiBadge: true,
  }, site));
  /** @param {RegExp} ziel */
  const rel = (ziel) => [...html.matchAll(/<a [^>]*>/g)]
    .map(([a]) => a)
    .filter((a) => ziel.test(a))
    .map((a) => a.match(/rel="([^"]*)"/)?.[1]);
  return {
    backlink: rel(/data-brand-backlink/),
    status: rel(/status\.blitzsicht\.com/),
    whatsapp: rel(/wa\.me/),
    quelle: html.match(/utm_source=([^&"]*)/)?.[1],
  };
}

for (const site of ['https://firma.de', 'https://meinblitzsicht.com', 'https://blitzsicht.com.firma.de', undefined]) {
  test(`${site ?? 'ohne site'}: Backlink und beide Status-Links mit nofollow`, async () => {
    const e = await relJeZiel(site);
    assert.deepEqual(e.backlink, ['nofollow noopener']);
    assert.deepEqual(e.status, ['nofollow noopener', 'nofollow noopener']);
    assert.deepEqual(e.whatsapp, ['noopener noreferrer'], 'andere Links bleiben');
    assert.equal(e.quelle, site && new URL(site).hostname, 'die Herkunft bleibt im Link');
  });
}

for (const site of ['https://blitzsicht.com', 'https://www.blitzsicht.com']) {
  test(`${site}: kein nofollow`, async () => {
    const e = await relJeZiel(site);
    assert.deepEqual(e.backlink, ['noopener']);
    assert.deepEqual(e.status, ['noopener', 'noopener']);
  });
}
