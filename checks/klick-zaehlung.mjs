// @ts-check
/**
 * Zählt die Website richtig? Messlogik zu klick-zaehlung.spec.ts, getrennt, damit sie ohne Test-Runner prüfbar ist.
 *
 * ANLASS (30.12.2026, blitzsicht-ops#1612): Vier von 18 Seiten zählten falsch, alle sahen gesund aus.
 *   - zweiter plausible.init() ohne Ziel, die CSP sperrte die Meldungen
 *   - plausibleEndpoint fehlte, gleiche Folge
 *   - eigener Klick-Zähler neben dem aus cw-core, jeder Klick kam zweimal an
 *   - eigenes Layout ohne Klick-Baustein, kein Klick kam an
 * Im HTML sieht man das kaum. Deshalb klickt die Prüfung und zählt, was das echte Zählskript daraus sendet.
 *
 * Das Skript liegt in zaehlskript/ bei, weil /js/script.js erst auf Vercel weitergeleitet wird. Nichts verlässt den Rechner:
 * Meldungen fängt die Seite selbst ab, alles außer GET bricht `bereiteZaehlung` ab.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const skript = (/** @type {string} */ datei) => readFileSync(new URL(`./zaehlskript/${datei}`, import.meta.url), 'utf8');
export const SKRIPTE = { pa: skript('pa-v33.js'), alt: skript('alt-v33.js') };

/** Pfad des Zählskripts, z. B. /js/script.js oder /js/pa-….js. Eigene Dateien wie /js/plausible-init.js passen nicht. */
const SKRIPT_PFAD = /\/js\/(pa-[\w-]+|script[\w.-]*)\.js$/;
export const EREIGNIS_PFAD = '/api/event';
/** Je Linkart und Seite. Darüber wird gekappt, und die Kappung steht im Befundtext. */
export const KAPPE = 10;

/**
 * Ein Link zählt zur ersten passenden Art. `name` erkennt die Meldung am Wortstamm statt am genauen Namen: customer-siluri
 * nennt sie absichtlich „Telefon Klick“ und „E-Mail Klick“. `CTA Click` und `Nav Click` zählen nicht mit, die dürfen
 * zusätzlich kommen.
 */
export const ARTEN = [
  { art: 'Telefon', links: 'a[href^="tel:"]', name: 'phone|telefon|anruf' },
  { art: 'E-Mail', links: 'a[href^="mailto:"]', name: 'mail' },
  { art: 'WhatsApp', links: 'a[href*="//wa.me/"], a[href*="//api.whatsapp.com/"]', name: 'whatsapp' },
  // Auf fremder Domain meldet die alte Skriptfassung den Klick als ausgehenden Link. Gezählt ist er damit, und nur einmal.
  { art: 'PDF', links: 'a[href$=".pdf"], a[href*=".pdf?"]', name: 'download|pdf', fremd: 'download|pdf|outbound|extern' },
  { art: 'fremde Seite', links: 'a[href^="http"]', name: 'outbound|extern' },
];

/**
 * @typedef {{ name: string, ziel: string }} Meldung
 * @typedef {{ art: string, href: string, treffer: string[], sonst: string[] }} Klick
 * @typedef {{ gestartet: boolean, modus: string, meldungen: Meldung[], klicks: Klick[], gekappt: string[] }} Messung
 */

/** Seiten, auf denen gerade geklickt wird: Dort führt keine Navigation mehr weg. */
const KLICKPHASE = new WeakSet();

/** Läuft vor jedem Skript der Seite: merkt sich Meldungen an den Zähler, statt sie zu senden. */
function abfangen() {
  const w = /** @type {any} */ (window);
  w.__zaehlung = [];
  const echt = window.fetch;
  window.fetch = function (/** @type {any} */ ziel, /** @type {any} */ opt) {
    try {
      const m = JSON.parse(opt?.body);
      if (typeof m?.n === 'string') {
        const u = new URL(typeof ziel === 'string' ? ziel : (ziel.url ?? ziel.href), location.href);
        w.__zaehlung.push({ name: m.n, ziel: u.origin === location.origin ? u.pathname : u.href });
        return Promise.resolve(new Response('ok', { status: 202 }));
      }
    } catch { /* keine Zählmeldung */ }
    return echt.call(window, ziel, opt);
  };
  // Nach allen Handlern der Seite: Der Klick soll zählen, aber nirgends hinführen.
  window.addEventListener('click', (e) => {
    if (/** @type {Element} */ (e.target).closest?.('a')) e.preventDefault();
  });
  // Hält ein Handler den Klick auf, kommt er oben nie an. Dann hier abbrechen, sonst verlässt die Seite sich selbst.
  for (const name of /** @type {const} */ (['stopPropagation', 'stopImmediatePropagation'])) {
    const stopp = Event.prototype[name];
    Event.prototype[name] = function () {
      if (this.type === 'click') this.preventDefault();
      return stopp.call(this);
    };
  }
  window.open = () => null;
}

/**
 * @param {import('@playwright/test').Page} page
 * @param {{ fassung?: keyof typeof SKRIPTE, seiten?: Record<string, string> }} [opt] `seiten`: Pfad → HTML für Kontrollseiten
 */
export async function bereiteZaehlung(page, { fassung = 'pa', seiten = {} } = {}) {
  await page.addInitScript(abfangen);
  await page.route('**/*', (route) => {
    const anfrage = route.request();
    if (!['GET', 'HEAD'].includes(anfrage.method())) return route.abort();
    // 204 lässt die geladene Seite stehen. Trifft Handler, die selbst weiterleiten (location.href = …).
    if (KLICKPHASE.has(page) && anfrage.isNavigationRequest()) return route.fulfill({ status: 204 });
    const { pathname } = new URL(anfrage.url());
    if (SKRIPT_PFAD.test(pathname)) return route.fulfill({ contentType: 'text/javascript', body: SKRIPTE[fassung] });
    if (seiten[pathname]) return route.fulfill({ contentType: 'text/html; charset=utf-8', body: seiten[pathname] });
    return route.fallback();
  });
}

/** Läuft in der Seite. @param {{ arten: typeof ARTEN, kappe: number }} opt */
async function klicke({ arten, kappe }) {
  const z = /** @type {Meldung[]} */ (/** @type {any} */ (window).__zaehlung);
  const kanon = document.querySelector('link[rel="canonical"]')?.getAttribute('href');
  const eigene = [location.host, kanon ? new URL(kanon, location.href).host : ''].map((h) => h.replace(/^www\./, ''));
  const istFremd = (/** @type {HTMLAnchorElement} */ a) => !eigene.includes(a.host.replace(/^www\./, ''));
  const vergeben = new Set();
  /** @type {Klick[]} */
  const klicks = [];
  const gekappt = [];
  for (const { art, links, name, fremd } of arten) {
    const alle = [...document.querySelectorAll(links)].filter((el) => {
      const a = /** @type {HTMLAnchorElement} */ (el);
      // Teilen-Knöpfe sind keine Kontaktaufnahme, cw-core zählt sie als „Referral Share“.
      if (vergeben.has(a) || a.closest('[data-referral-share]')) return false;
      vergeben.add(a);
      return art !== 'fremde Seite' || istFremd(a);
    });
    if (alle.length > kappe) gekappt.push(`${art}: ${kappe} von ${alle.length} Links geklickt`);
    for (const el of alle.slice(0, kappe)) {
      const a = /** @type {HTMLAnchorElement} */ (el);
      const vorher = z.length;
      a.click();
      // Die Meldung entsteht im Klick selbst, die Pause fängt nur Handler mit setTimeout(0).
      await new Promise((fertig) => { setTimeout(fertig, 5); });
      const namen = z.slice(vorher).map((m) => m.name);
      const passt = new RegExp(fremd && istFremd(a) ? fremd : name, 'i');
      klicks.push({
        art, href: a.getAttribute('href') ?? '', treffer: namen.filter((n) => passt.test(n)), sonst: namen.filter((n) => !passt.test(n)),
      });
    }
  }
  return { klicks, gekappt };
}

/**
 * Lädt die Seite, klickt je Linkart bis zu KAPPE Links und sammelt alle Meldungen. Vorher `bereiteZaehlung` aufrufen.
 * @param {import('@playwright/test').Page} page
 * @param {string} route
 * @returns {Promise<Messung>}
 */
export async function messeZaehlung(page, route) {
  KLICKPHASE.delete(page);
  await page.goto(route, { waitUntil: 'load' });
  // Die alte Fassung setzt kein `l`, dort genügt der erste Seitenaufruf.
  const gestartet = await page
    .waitForFunction(() => /** @type {any} */ (window).plausible?.l || /** @type {any} */ (window).__zaehlung.length > 0, null, { timeout: 3000 })
    .then(() => true, () => false);
  await page.waitForTimeout(100);
  const modus = await page.evaluate(() => document.documentElement.dataset.cwTracking ?? '');
  KLICKPHASE.add(page);
  const { klicks, gekappt } = await page.evaluate(klicke, { arten: ARTEN, kappe: KAPPE });
  const meldungen = await page.evaluate(() => /** @type {any} */ (window).__zaehlung);
  return { gestartet, modus, meldungen, klicks, gekappt };
}

/**
 * `abgewaehlt` (siehe klicksAbgewaehlt) erlaubt 0 Meldungen je Klick, aber nur auf Seiten mit trackingMode 'none'. Der Modus
 * allein genügt nicht: siluri.de steht auf 'none', weil es selbst zählt. Fiele der eigene Zähler aus, bliebe es sonst unbemerkt.
 * @param {Messung} m @param {{ abgewaehlt?: boolean }} [opt] @returns {string[]} je Fehler eine Zeile, leer heißt: zählt richtig
 */
export function befundZeilen(m, { abgewaehlt = false } = {}) {
  if (!m.gestartet) return ['Das Zählskript startet nicht (kein Skript auf der Seite oder kein plausible.init()).'];
  const zeilen = [];
  const aufrufe = m.meldungen.filter((x) => x.name === 'pageview').length;
  if (aufrufe !== 1) zeilen.push(`Seitenaufruf ${aufrufe}-mal gemeldet, erwartet 1.`);
  const fremd = [...new Set(m.meldungen.map((x) => x.ziel).filter((z) => z !== EREIGNIS_PFAD))];
  if (fremd.length > 0) {
    zeilen.push(`Meldungen gehen an ${fremd.join(', ')} statt an ${EREIGNIS_PFAD}, die CSP sperrt sie. ` +
      'Meist fehlt plausibleEndpoint, oder ein zweiter plausible.init() überschreibt das Ziel.');
  }
  /** @type {Map<string, { n: number, href: string }>} */
  const gruppen = new Map();
  for (const k of m.klicks) {
    if (k.treffer.length === 1 || (k.treffer.length === 0 && abgewaehlt && m.modus === 'none')) continue;
    const was = `${k.art}: ${k.treffer.length} Meldungen je Klick${k.treffer.length ? ` (${k.treffer.join(' + ')})` : ''}, erwartet 1` +
      `${k.treffer.length === 0 && k.sonst.length ? `, stattdessen kam ${k.sonst.join(' + ')}` : ''}`;
    const g = gruppen.get(was) ?? { n: 0, href: k.href };
    g.n += 1;
    gruppen.set(was, g);
  }
  for (const [was, { n, href }] of gruppen) zeilen.push(`${was}. ${n} ${n === 1 ? 'Link' : 'Links'}, z. B. ${href}`);
  if (!abgewaehlt && m.modus === 'none' && m.klicks.some((k) => k.treffer.length === 0)) {
    zeilen.push(`trackingMode 'none': cw-core zählt hier keine Klicks. Ist das gewollt, die Datei ${ABWAHL} im Kundenrepo anlegen.`);
  }
  return zeilen;
}

/** Lädt dieses HTML das Zählskript? @param {string} html */
export function laedtZaehlskript(html) {
  return [...html.matchAll(/<script\b[^>]*\ssrc=["']?([^"'\s>]+)/gi)].some((m) => SKRIPT_PFAD.test(m[1]));
}

/** Datei im Kundenrepo, von dist/ oder dist/client/ aus gesucht. @param {string} distDir @param {string} datei */
const imRepo = (distDir, datei) => ['..', '../..'].map((p) => join(distDir, p, datei)).find((p) => existsSync(p));

/** @param {string} distDir @returns {any} null, wenn keine vercel.json da ist */
export function ladeVercelJson(distDir) {
  const datei = imRepo(distDir, 'vercel.json');
  return datei ? JSON.parse(readFileSync(datei, 'utf8')) : null;
}

/** Schalter im Kundenrepo wie .github/a11y-blocking: Diese Website zählt Klicks absichtlich nicht. */
export const ABWAHL = '.github/klicks-ungezaehlt';
export const klicksAbgewaehlt = (/** @type {string} */ distDir) => Boolean(imRepo(distDir, ABWAHL));

/** Pfad → Ziel aller Weiterleitungen, aus `rewrites` (Liste oder Objekt) und `routes`. @param {any} cfg */
function weiterleitungen(cfg) {
  const rewrites = Array.isArray(cfg?.rewrites) ? cfg.rewrites : Object.values(cfg?.rewrites ?? {}).flat();
  const paare = [
    ...(cfg?.routes ?? []).map((/** @type {any} */ r) => [r.src, r.dest]),
    ...rewrites.map((/** @type {any} */ r) => [r.source, r.destination]),
  ];
  return new Map(/** @type {[string, string][]} */ (paare.filter(([von, nach]) => von && nach)));
}

/**
 * Welche beiliegende Skriptfassung zum Ziel der Weiterleitung gehört. Die Bauart entscheidet, was das Skript selbst zählt: Mit
 * der falschen meldet der Guard doppelte Klicks, die es live nicht gibt. null heißt: liegt nicht bei, Klicks nicht prüfbar.
 * @param {string} ziel @returns {keyof typeof SKRIPTE | null}
 */
function fassungAus(ziel) {
  if (!ziel || /\/pa-[\w-]+\.js$/.test(ziel)) return 'pa';
  const zusatz = /\/script\.([\w.-]+)\.js$/.exec(ziel)?.[1].split('.').sort().join(' ');
  return zusatz === 'file-downloads outbound-links' ? 'alt' : null;
}

/** Vorschau-Sperre: X-Robots-Tag noindex für alle Seiten, nicht nur für einzelne Dateien. @param {any} cfg */
const istGesperrt = (cfg) => (cfg?.headers ?? []).some((/** @type {any} */ h) => ['/(.*)', '/:path*'].includes(h.source) &&
  (h.headers ?? []).some((/** @type {any} */ k) => /^x-robots-tag$/i.test(k.key) && /noindex/i.test(k.value)));

/**
 * Was die vercel.json über die Zählung sagt. Der Guard bringt sein eigenes Zählskript mit, eine fehlende Weiterleitung sähe er
 * beim Klicken also nicht. Deshalb wird sie hier geprüft.
 * @param {any} cfg
 * @returns {{ eingerichtet: boolean, gesperrt: boolean, fassung: keyof typeof SKRIPTE | null, fehlt: string[] }}
 */
export function verdrahtung(cfg) {
  const w = weiterleitungen(cfg);
  const skriptPfad = [...w.keys()].find((p) => SKRIPT_PFAD.test(p));
  const ziel = skriptPfad ? /** @type {string} */ (w.get(skriptPfad)) : '';
  return {
    eingerichtet: Boolean(skriptPfad) || w.has(EREIGNIS_PFAD),
    gesperrt: istGesperrt(cfg),
    fassung: fassungAus(ziel),
    fehlt: [skriptPfad ? '' : '/js/script.js', w.has(EREIGNIS_PFAD) ? '' : EREIGNIS_PFAD].filter(Boolean),
  };
}

// ── Kontrollseiten: Jeder Lauf muss an KAPUTT anschlagen und zu HEIL schweigen ──────────────────────────────────────────
const LINKS = `<a href="tel:+49941000">Anrufen</a> <a href="mailto:a@example.org"><b>Mail</b></a> <a href="https://wa.me/49941000">WA</a>
  <a href="/flyer.pdf">Flyer</a> <a href="https://example.org/">Partner</a> <a href="/kontakt/">Kontakt</a>
  <a data-referral-share="mail" href="mailto:?subject=Tipp">Teilen</a>`;
const LADEN = `<script>window.plausible=window.plausible||function(){(window.plausible.q=window.plausible.q||[]).push(arguments)};
  window.plausible.init=window.plausible.init||function(i){window.plausible.o=i||{}};</script><script async src="/js/script.js"></script>`;
const start = (/** @type {string} */ opt) => `<script>window.plausible.init({outboundLinks:false,fileDownloads:false,formSubmissions:false${opt}});</script>`;
const ZIEL = ",endpoint:'/api/event'";
/** Ein Klick-Zähler wie in auto-events.ts, mit austauschbaren Namen. @param {string[]} n Telefon, Mail, WhatsApp, PDF, fremde Seite */
const zaehler = (n) => `<script>document.addEventListener('click',(e)=>{const h=e.target.closest('a:not([data-referral-share])')?.getAttribute('href')??'';
  const n=h.startsWith('tel:')?'${n[0]}':h.startsWith('mailto:')?'${n[1]}':h.includes('wa.me')?'${n[2]}':h.endsWith('.pdf')?'${n[3]}':h.startsWith('http')?'${n[4]}':'';
  if(n)window.plausible(n)});</script>`;
const CWCORE = zaehler(['Phone Click', 'Email Click', 'WhatsApp Click', 'File Download', 'Outbound Click']);
const seite = (/** @type {string} */ kopf, /** @type {string} */ ende) => `<!doctype html><html lang="de"><head><title>Kontrolle</title>${kopf}</head><body>${LINKS}${ende}</body></html>`;

export const HEIL = seite(LADEN + start(ZIEL), CWCORE);
/** Eigene Ereignisnamen und die alte Skriptfassung, die Downloads und fremde Links selbst zählt (customer-siluri). */
export const HEIL_ALT = seite(LADEN + start(ZIEL), zaehler(['Telefon Klick', 'E-Mail Klick', 'WhatsApp Klick', '', '']));
/** Die vier Fälle vom 30.12.2026, ein doppelter Seitenaufruf und das fehlende Skript, je mit dem Text, der gemeldet werden muss. */
export const KAPUTT = {
  'zweiter plausible.init() ohne Ziel': { html: seite(LADEN + start(ZIEL) + start(''), CWCORE), meldet: /^Meldungen gehen an https:\/\/zaehlserver\.invalid/ },
  'kein Ziel gesetzt': { html: seite(LADEN + start(''), CWCORE), meldet: /^Meldungen gehen an https:\/\/zaehlserver\.invalid/ },
  'zweiter Klick-Zähler': { html: seite(LADEN + start(ZIEL), CWCORE + CWCORE), meldet: /^Telefon: 2 Meldungen je Klick \(Phone Click \+ Phone Click\)/ },
  'kein Klick-Zähler': { html: seite(LADEN + start(ZIEL), ''), meldet: /^Telefon: 0 Meldungen je Klick/ },
  'Seitenaufruf doppelt': { html: seite(LADEN + start(ZIEL) + "<script>window.plausible('pageview')</script>", CWCORE), meldet: /^Seitenaufruf 2-mal gemeldet/ },
  'kein Zählskript': { html: seite('', CWCORE), meldet: /^Das Zählskript startet nicht/ },
};
