import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect } from '@playwright/test';

import { seitenAusBuild } from './seiten';
import { seitenAusDist } from './seiten-dist.mjs';
import {
  bereiteZaehlung, messeZaehlung, befundZeilen, laedtZaehlskript, ladeVercelJson, verdrahtung,
  klicksAbgewaehlt, HEIL, KAPUTT,
} from './klick-zaehlung.mjs';

/**
 * Ein Klick ist eine Meldung, ein Aufruf ist ein Aufruf. Anlass, Regeln und Grenzen: klick-zaehlung.mjs und README.
 * Blockiert: Eine stille Zählung sieht man der Seite nicht an, und verlorene Zahlen lassen sich nicht nachholen.
 */
const DIST = process.env.DIST_DIR || 'dist';
const VERCEL = ladeVercelJson(DIST);
const { eingerichtet, gesperrt, fassung, fehlt } = verdrahtung(VERCEL);
const abgewaehlt = klicksAbgewaehlt(DIST);

const html = (route: string) =>
  [join(DIST, route, 'index.html'), join(DIST, `${route.replace(/\/$/, '')}.html`)].filter((p) => existsSync(p)).map((p) => readFileSync(p, 'utf8'))[0] ?? '';
const ohneStrich = (route: string) => route.replace(/\/$/, '');

// Dankeseite, Impressum und Datenschutz fehlen oft in der Sitemap, zählen müssen sie trotzdem. Was dort fehlt und auch kein
// Zählskript lädt (interne Seiten), wird nur genannt.
const SITEMAP = seitenAusBuild(DIST);
const bekannt = new Set(SITEMAP.map(ohneStrich));
const weitere = seitenAusDist(DIST).filter((r) => !bekannt.has(ohneStrich(r)));
const STUMM = weitere.filter((r) => !laedtZaehlskript(html(r)));
const PAGES = [...SITEMAP, ...weitere.filter((r) => !STUMM.includes(r))];
/** Eine Website ohne jede Zählung ist erlaubt, eine eingerichtete, die eine Seite nicht lädt, nicht. */
const ZAEHLT = eingerichtet || PAGES.some((r) => laedtZaehlskript(html(r)));

test('klick-zaehlung Positivkontrolle', async ({ page }) => {
  const kaputt = KAPUTT['zweiter Klick-Zähler'];
  await bereiteZaehlung(page, { seiten: { '/__kontrolle-heil/': HEIL, '/__kontrolle-kaputt/': kaputt.html } });
  const heil = await messeZaehlung(page, '/__kontrolle-heil/');
  expect(heil.klicks.map((k) => k.art), 'Kontrolle: nicht jede Linkart geklickt').toEqual(['Telefon', 'E-Mail', 'WhatsApp', 'PDF', 'fremde Seite']);
  expect(befundZeilen(heil), 'Gegenprobe: heile Seite meldet etwas').toEqual([]);
  expect(befundZeilen(await messeZaehlung(page, '/__kontrolle-kaputt/')).join('\n'), 'Kontrolle: doppelte Zählung nicht erkannt').toMatch(kaputt.meldet);
});

test('klick-zaehlung Weiterleitungen', () => {
  if (!ZAEHLT) console.log('::warning title=klick-zaehlung::Diese Website zählt nichts: kein Zählskript im Build, keine Weiterleitung in vercel.json.');
  if (ZAEHLT && STUMM.length > 0) console.log(`::notice title=klick-zaehlung::Ohne Zählskript und nicht in der Sitemap: ${STUMM.join(', ')}`);
  test.skip(!ZAEHLT, 'Website ohne Zählung');
  test.skip(!VERCEL, 'keine vercel.json neben dem Build gefunden, Weiterleitungen NICHT geprüft');
  if (abgewaehlt) console.log('::notice title=klick-zaehlung::Klicks sind hier absichtlich ungezählt (.github/klicks-ungezaehlt).');
  if (!fassung) console.log('::warning title=klick-zaehlung::Diese Skriptfassung liegt dem Guard nicht bei: Seitenaufrufe und Klicks NICHT GEPRÜFT.');
  // Frisches Kundenrepo: Die Vorlage nennt das Zählskript schon, die Weiterleitungen legt erst onboard-site an. Mit dem Livegang
  // fällt die Sperre, dann ist dieselbe Lücke rot.
  const vorOnboarding = !eingerichtet && gesperrt;
  if (vorOnboarding) console.log('::warning title=klick-zaehlung::Gesperrte Vorschau ohne Weiterleitungen. Vor dem Livegang onboard-site fahren, sonst wird dieser Check rot.');
  test.skip(vorOnboarding, 'gesperrte Vorschau, Weiterleitungen folgen mit onboard-site');
  expect(fehlt, `vercel.json leitet nicht weiter: ${fehlt.join(', ')}. Ohne diese Einträge kommt live keine Meldung an.`).toEqual([]);
});

for (const route of PAGES) {
  test(`klick-zaehlung ${route}`, async ({ page }) => {
    test.skip(!ZAEHLT, 'Website ohne Zählung');
    test.skip(!fassung, 'Skriptfassung liegt nicht bei, NICHT GEPRÜFT');
    await bereiteZaehlung(page, { fassung: fassung ?? 'pa' });
    const m = await messeZaehlung(page, route);
    for (const g of m.gekappt) test.info().annotations.push({ type: 'klick-zaehlung', description: g });
    const zeilen = befundZeilen(m, { abgewaehlt });
    expect(zeilen, `${route}: Die Zählung stimmt nicht:\n  ${zeilen.join('\n  ')}`).toEqual([]);
  });
}
