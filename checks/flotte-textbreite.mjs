// @ts-check
/**
 * Flottenscan Textbreite: Was ändert v0.201.0 (Containerbreite) auf jeder Live-Seite, bevor ein Kunde aktualisiert?
 *
 * ANLASS (Operator 10.12.2026, Option 2): Die feste Lesebreite der cw-core-Bausteine fällt für alle Kundenseiten,
 * jede ändert sich beim nächsten Update und braucht einen Augenschein. Die Kunden stehen auf v0.142 bis v0.199;
 * ein Build mit v0.201 brächte alles dazwischen mit. Deshalb: live messen, die Änderung als CSS einspielen
 * (EINSPIELEN), noch einmal messen. Dass das Einspielen dasselbe ergibt wie der echte Build, belegt der Abgleich an
 * examples/ (/textbreite/, Stand v0.200.0 + Einspielen gegen v0.201.0): docs/containerbreite.md. Für Selektoren, die
 * es in alten Versionen anders gab, ist das Ergebnis eine Näherung; die Spalte „Rest“ zeigt, was übrig bleibt.
 *
 * Je Seite, 1440 px, reducedMotion reduce, nach bereiteVor (wie layout-regeln.spec.ts):
 *   1. textbreite-Befunde vorher (Regel aus layout-regeln.mjs, Stand dieses Branches)
 *   2. EINSPIELEN anwenden, Befunde nachher, Zeichen je Zeile an den eingespielten Stellen
 *   3. mit --fotos: je Site und Selektor das erste Vorkommen vorher/nachher, dazu ein Kontaktbogen je Site
 * Positivkontrolle je Seite (wie scripts/kennzeichnung-live.mjs): canonical oder og:url nennt den Host der Site.
 * Eine Checkpoint- oder SSO-Seite sähe sonst perfekt aus. Ohne sie: Seite „nicht geprüft“, nie grün.
 *
 *   node flotte-textbreite.mjs --registry [--max-seiten 60] [--parallel 4] --out <ordner> [--fotos]
 *   node flotte-textbreite.mjs --url http://127.0.0.1:4330 --host localhost:4322 --route /textbreite/ --out <ordner>
 *   (--ohne-einspielen misst nur vorher; --einspielen-immer auch bei --url)
 */
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync, mkdirSync, existsSync, realpathSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { layoutRegeln } from './layout-regeln.mjs';
import { bereiteVor } from './layout-befunde.mjs';

/**
 * Die Änderung von v0.201.0 als einspielbares CSS. `!important`, weil Astros gekapselte Regeln (0,2,0) sonst
 * gewinnen (customer-siluri brauchte dafür `main … [class]`). Quelle: git diff 54a7566c..v0.201.0 in src/components.
 * @type {Array<{ selektor: string, regel: string, baustein: string }>}
 */
export const EINSPIELEN = [
  { baustein: 'AEOSection', selektor: '.aeo-container', regel: 'max-width: var(--container-max, 72rem)' },
  { baustein: 'AddOnsSection', selektor: '.addons-section .section-subheading', regel: 'max-width: none' },
  { baustein: 'BewerbungsForm', selektor: '.bewerbung-section .email-fallback', regel: 'max-width: none' },
  { baustein: 'CTABlock', selektor: '.cta-inner', regel: 'max-width: none' },
  { baustein: 'CTAHeroBlock', selektor: '.cta-hero-content, .cta-hero-sub', regel: 'max-width: none' },
  { baustein: 'EmpfehlungSection', selektor: '.empfehlung-intro, .empfehlung-praemie-box, .empfehlung-schritte', regel: 'max-width: none' },
  { baustein: 'EmpfehlungSection', selektor: '.empfehlung-share', regel: 'max-width: 40rem; margin-left: 0; margin-right: 0' },
  { baustein: 'FAQ', selektor: '.faq-list', regel: 'max-width: none' },
  { baustein: 'FAQHonest', selektor: '.fh-subheading', regel: 'max-width: none' },
  { baustein: 'GoogleBewertungen', selektor: '.gb-hinweis', regel: 'max-width: none' },
  { baustein: 'Hero (Titel)', selektor: '.hero-content .hero-title, .hero-video h1, .karriere-hero h1', regel: 'max-width: none' },
  { baustein: 'Hero (Text)', selektor: '.hero-sub, .hero--backdrop .hero-content', regel: 'max-width: none' },
  { baustein: 'InformationspflichtBlock', selektor: '.informationspflicht-block', regel: 'max-width: none; margin-inline: 0; padding-inline: 0' },
  { baustein: 'KundenfeedbackSection', selektor: '.feedback-header, .feedback-note', regel: 'max-width: none' },
  { baustein: 'LinkGrid', selektor: '.link-grid-intro', regel: 'max-width: none' },
  { baustein: 'PageHero', selektor: '.page-hero p', regel: 'max-width: none' },
  { baustein: 'PainPoints', selektor: '.painpoints__subline, .painpoints__proof, .painpoints__lede', regel: 'max-width: none' },
  { baustein: 'PainPoints', selektor: '.painpoints__container', regel: 'max-width: calc(var(--container-max, 72rem) - 3rem)' },
  { baustein: 'PriceList', selektor: '.pl-note, .pl-foot', regel: 'max-width: none' },
  { baustein: 'PriceTransparency', selektor: '.pt-intro', regel: 'max-width: none' },
  { baustein: 'ProcessSteps', selektor: '.weg-text p', regel: 'max-width: none' },
  { baustein: 'ReferenzenGrid', selektor: '.referenzen-disclaimer p', regel: 'max-width: none' },
  { baustein: 'RiskReversal', selektor: '.riskrev__container', regel: 'max-width: var(--container-max, 72rem)' },
  { baustein: 'RiskReversal', selektor: '.riskrev__footnote', regel: 'max-width: none' },
  { baustein: 'StellenListe', selektor: '.stellen-list, .initiativ-box', regel: 'max-width: none' },
  { baustein: 'TeamGrid', selektor: '.team-grid-intro', regel: 'max-width: none' },
  { baustein: 'TechExcellence', selektor: '.tech-intro, .tech-footer', regel: 'max-width: none' },
  { baustein: 'Testimonials', selektor: '.pruefhinweis', regel: 'max-width: none' },
  { baustein: 'USPSection', selektor: '.usp-header .usp-sub', regel: 'max-width: none' },
];

/**
 * Die bewusst schmalen Stellen, die v0.201.0 mit `data-zeilenlaenge` markiert (scripts/textbreite-bausteine.mjs,
 * Klasse marker). Ohne sie wiche die Simulation vom echten Build ab: Gegenprobe an examples/ am 10.12.2026 ergab
 * zwei Reste (RiskReversal-Einzelkarte, MapEmbed-Hinweis), der Build 0.
 * @type {Array<{ selektor: string, grund: string }>}
 */
export const MARKER = [
  { selektor: '.bewerbung-section .form-wrap', grund: 'formular' },
  { selektor: 'section.vb', grund: 'formular' },
  { selektor: '.empfehlung-share', grund: 'formular' },
  { selektor: 'section.kl', grund: 'werkzeug' },
  { selektor: '.danke-content', grund: 'einzelkarte' },
  { selektor: '.riskrev__grid[data-count="1"]', grund: 'einzelkarte' },
  { selektor: '.pakete-grid', grund: 'karten' },
  { selektor: '.map-privacy', grund: 'kartenhinweis' },
];

/** Läuft im Browser: setzt die Marker aus MARKER. @param {Array<{ selektor: string, grund: string }>} liste */
function markerSetzen(liste) {
  for (const { selektor, grund } of liste) for (const el of document.querySelectorAll(selektor)) el.setAttribute('data-zeilenlaenge', grund);
}

export const EINSPIEL_CSS = EINSPIELEN.map((e) =>
  `${e.selektor.split(',').map((s) => `main ${s.trim()}`).join(', ')} { ${e.regel.split(';').map((r) => `${r.trim()} !important`).join('; ')}; }`,
).join('\n');

/**
 * Läuft im Browser: je EINSPIELEN-Eintrag die sichtbaren Vorkommen in <main> und die längste volle Zeile in Zeichen.
 * Je Textblock (das Element selbst und seine p, li, dd, h1–h4, blockquote): Inhaltsbreite geteilt durch die mittlere
 * Zeichenbreite seiner Schrift (Canvas measureText über den eigenen Text), höchstens die Textlänge.
 * Bis 10.12.2026 stand hier ein Mittel über die Zeilen des ganzen Elements: Das unterschätzte Blöcke mit Überschrift
 * und Knöpfen (CTA-Band „37“) und ergab für ein Element 348 Zeichen in einer Zeile, bei 1104 px unmöglich.
 * @param {Array<{ selektor: string, baustein: string }>} liste
 */
function stellenMessen(liste) {
  const main = document.querySelector('main') || document.body;
  const ctx = document.createElement('canvas').getContext('2d');
  /** @param {Element} el */
  const zeile = (el) => {
    const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (text.length < 20 || !ctx) return 0;
    const cs = getComputedStyle(el);
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const jeZeichen = ctx.measureText(text).width / text.length;
    const breite = el.getBoundingClientRect().width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    return jeZeichen > 0 ? Math.min(text.length, Math.floor(breite / jeZeichen)) : 0;
  };
  return liste.map(({ selektor, baustein }) => {
    const els = [...main.querySelectorAll(selektor)].filter((e) => e.getBoundingClientRect().width > 0);
    let maxZeichen = 0;
    let beispiel = '';
    for (const el of els) {
      for (const t of [el, ...el.querySelectorAll('p, li, dd, h1, h2, h3, h4, blockquote')]) {
        if (t.querySelector('p, li, dd, h1, h2, h3, h4, blockquote')) continue; // nur Blätter, kein Container mit Mischschrift
        const z = zeile(t);
        if (z > maxZeichen) { maxZeichen = z; beispiel = (t.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 50); }
      }
    }
    return { selektor, baustein, anzahl: els.length, maxZeichen, beispiel };
  });
}

/** @param {string} html @param {string} host */
export function istEchteSeite(html, host) {
  const re = new RegExp(`(rel="canonical"[^>]*|og:url"[^>]*content=")[^"]*${host.replace(/\./g, '\\.')}`, 'i');
  return re.test(html);
}

/** @param {string[]} argv */
function args(argv) {
  /** @type {Record<string, string | boolean | string[]>} */
  const a = { url: [] };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i].replace(/^--/, '');
    const v = argv[i + 1];
    if (k === 'url') { /** @type {string[]} */ (a.url).push(v); i++; }
    else if (['host', 'route', 'out', 'max-seiten', 'parallel', 'breite', 'nur'].includes(k)) { a[k] = v; i++; }
    else a[k] = true;
  }
  return a;
}

/** Sites aus der Registry (live), Version aus package.json auf origin. */
export function registrySites() {
  const pfad = process.env.CW_REGISTRY || resolve(import.meta.dirname, '..', '..', 'customer-websites', 'customer-registry.json');
  const alt = '/Volumes/SiluriWork/NAS-Spiegel/MEDIEN/CODE/CLAUDE/customer-websites/customer-registry.json';
  const kunden = JSON.parse(readFileSync(existsSync(pfad) ? pfad : alt, 'utf8')).customers;
  return kunden
    .filter((/** @type {any} */ k) => k.lifecycle === 'live' && k.production_url)
    .map((/** @type {any} */ k) => {
      let version = '?';
      const repo = k.repo_path;
      if (repo && existsSync(repo)) {
        try {
          execFileSync('git', ['-C', repo, 'fetch', '-q', 'origin'], { stdio: 'ignore', timeout: 60000 });
          const kopf = execFileSync('git', ['-C', repo, 'symbolic-ref', '--short', 'refs/remotes/origin/HEAD'], { encoding: 'utf8' }).trim();
          const pkg = execFileSync('git', ['-C', repo, 'show', `${kopf}:package.json`], { encoding: 'utf8' });
          version = (/cw-core\/v([0-9.]+)/.exec(pkg) || [])[1] || '?';
        } catch { /* Version bleibt ? */ }
      }
      return { slug: k.slug, basis: k.production_url.replace(/\/$/, ''), host: new URL(k.production_url).host, version };
    });
}

/** @param {string} basis @param {number} max */
export async function seiten(basis, max) {
  const hole = async (/** @type {string} */ u) => {
    try { const r = await fetch(u, { signal: AbortSignal.timeout(25000) }); return r.ok ? await r.text() : ''; } catch { return ''; }
  };
  let xml = await hole(`${basis}/sitemap-0.xml`);
  if (!xml) {
    const index = await hole(`${basis}/sitemap-index.xml`);
    const erste = (/<loc>([^<]+)<\/loc>/.exec(index) || [])[1];
    if (erste) xml = await hole(erste);
  }
  const pfade = [...new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1].trim()).pathname))];
  // Ohne Sitemap (gowohnen.com, 10.12.2026: alle drei Pfade 404) wenigstens die Startseite; die Zeile trägt das
  // als `ohneSitemap`. Bis dahin stand dort still „0/0 Seiten, nicht geprüft 0“ — ein Lauf, der nie lief.
  if (pfade.length === 0) return { pfade: ['/'], gesamt: 0, ohneSitemap: true };
  return { pfade: pfade.slice(0, max), gesamt: pfade.length, ohneSitemap: false };
}

/**
 * @param {import('@playwright/test').Browser} browser
 * @param {{ slug: string, basis: string, host: string, version: string, routen?: string[] }} site
 * @param {{ max: number, breite: number, einspielen: boolean, fotos: string | null }} opt
 */
async function scanSite(browser, site, opt) {
  const { pfade, gesamt, ohneSitemap } = site.routen ? { pfade: site.routen, gesamt: site.routen.length, ohneSitemap: false } : await seiten(site.basis, opt.max);
  const ctx = await browser.newContext({ viewport: { width: opt.breite, height: 900 }, reducedMotion: 'reduce', locale: 'de-DE' });
  const erg = { ...site, ohneSitemap, seitenGesamt: gesamt, seitenGemessen: 0, nichtGeprueft: /** @type {string[]} */ ([]), seiten: /** @type {any[]} */ ([]), fotos: /** @type {any[]} */ ([]) };
  const fotografiert = new Set();
  for (const pfad of pfade) {
    const page = await ctx.newPage();
    try {
      const antwort = await page.goto(site.basis + pfad, { waitUntil: 'load', timeout: 45000 });
      const html = await page.content();
      if (!antwort || antwort.status() >= 400 || !istEchteSeite(html, site.host)) { erg.nichtGeprueft.push(pfad); continue; }
      await page.evaluate(() => document.fonts.ready);
      await bereiteVor(page);
      const vorher = (await page.evaluate(layoutRegeln)).textbreite;
      const stellenVorher = await page.evaluate(stellenMessen, EINSPIELEN.map(({ selektor, baustein }) => ({ selektor, baustein })));
      /** @type {any} */
      const zeile = { pfad, vorher, nachher: null, stellen: stellenVorher.filter((s) => s.anzahl > 0) };
      // Fotos: je Selektor das erste Vorkommen der Site, Ausschnitt = umgebender Abschnitt.
      /** @type {Array<{ idx: number, baustein: string, selektor: string }>} */
      const neu = [];
      if (opt.fotos && opt.einspielen) {
        for (const s of zeile.stellen) {
          if (fotografiert.has(s.selektor)) continue;
          const idx = erg.fotos.length + neu.length;
          // Liegt die Stelle im selben Abschnitt wie eine schon markierte (Hero-Titel und -Text, PainPoints-Text und
          // -Container), teilt sie deren Foto. Bis 10.12.2026 überschrieb die zweite Markierung die erste, und die erste
          // Bogenzeile blieb ohne Bild.
          const ziel = await page.evaluate(([sel, i]) => {
            const el = [...(document.querySelector('main') || document.body).querySelectorAll(String(sel))].find((e) => e.getBoundingClientRect().width > 0);
            if (!el) return null;
            const abschnitt = el.closest('section') || el.parentElement || el;
            const schon = abschnitt.getAttribute('data-flotte-foto');
            if (schon !== null) return Number(schon);
            abschnitt.setAttribute('data-flotte-foto', String(i));
            el.setAttribute('data-flotte-ziel', String(i));
            return Number(i);
          }, [s.selektor, idx]);
          if (ziel === null) continue;
          fotografiert.add(s.selektor);
          const geteilt = neu.find((f) => f.idx === ziel);
          if (geteilt) { geteilt.baustein += ` + ${s.baustein}`; geteilt.selektor += `, ${s.selektor}`; }
          else neu.push({ idx, baustein: s.baustein, selektor: s.selektor });
        }
        for (const f of neu) await foto(page, f.idx, join(opt.fotos, `${site.slug}__${f.idx}-vorher.png`));
      }
      if (opt.einspielen) {
        await page.addStyleTag({ content: EINSPIEL_CSS });
        await page.evaluate(markerSetzen, MARKER);
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
        zeile.nachher = (await page.evaluate(layoutRegeln)).textbreite;
        zeile.stellen = (await page.evaluate(stellenMessen, EINSPIELEN.map(({ selektor, baustein }) => ({ selektor, baustein })))).filter((s) => s.anzahl > 0);
        for (const f of neu) {
          await foto(page, f.idx, join(/** @type {string} */ (opt.fotos), `${site.slug}__${f.idx}-nachher.png`));
          erg.fotos.push({ ...f, pfad });
        }
      }
      erg.seiten.push(zeile);
      erg.seitenGemessen++;
    } catch (e) {
      erg.nichtGeprueft.push(`${pfad} (${String(/** @type {Error} */ (e).message).split('\n')[0].slice(0, 80)})`);
    } finally {
      await page.close();
    }
  }
  await ctx.close();
  return erg;
}

/** @param {import('@playwright/test').Page} page @param {number} idx @param {string} datei */
async function foto(page, idx, datei) {
  const box = await page.evaluate((i) => {
    const el = document.querySelector(`[data-flotte-foto="${i}"]`);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    // Hohe Abschnitte (Rechtsseite: Datenschutz und Pflichtinformationen in einer <section>): ab dem geänderten Element,
    // sonst zeigt das Foto nur den Anfang, und die Änderung liegt darunter (Augenschein 10.12.2026).
    const ziel = document.querySelector(`[data-flotte-ziel="${i}"]`)?.getBoundingClientRect();
    const oben = ziel && ziel.top - r.top > 560 ? ziel.top - 120 : r.top;
    return { x: 0, y: Math.max(0, oben + window.scrollY), width: document.documentElement.clientWidth, height: Math.min(Math.max(r.bottom - oben, 40), 700) };
  }, idx);
  if (box) await page.screenshot({ path: datei, clip: box, fullPage: true });
}

/** Zusammenfassung je Site. @param {any} s */
export function zusammenfassung(s) {
  const vorher = s.seiten.reduce((n, z) => n + z.vorher.length, 0);
  const nachher = s.seiten.reduce((n, z) => n + (z.nachher ? z.nachher.length : 0), 0);
  /** @type {Map<string, number>} */
  const rest = new Map();
  for (const z of s.seiten) for (const b of z.nachher || []) rest.set(b.element, (rest.get(b.element) || 0) + 1);
  const restTop = [...rest.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([e, n]) => `${e} ×${n}`).join(', ');
  /** @type {Map<string, { baustein: string, seiten: number, maxZeichen: number, beispiel: string }>} */
  const stellen = new Map();
  for (const z of s.seiten) for (const st of z.stellen) {
    const alt = stellen.get(st.selektor) || { baustein: st.baustein, seiten: 0, maxZeichen: 0, beispiel: '' };
    alt.seiten++;
    if (st.maxZeichen > alt.maxZeichen) { alt.maxZeichen = st.maxZeichen; alt.beispiel = st.beispiel; }
    stellen.set(st.selektor, alt);
  }
  const maxZeichen = Math.max(0, ...[...stellen.values()].map((x) => x.maxZeichen));
  return { vorher, nachher, ausCwCore: vorher - nachher, restTop, stellen: Object.fromEntries(stellen), maxZeichen };
}

/** @param {any} s @param {string} ordner */
function bogen(s, ordner) {
  const zeilen = s.fotos.map((/** @type {any} */ f) => `<tr><td><b>${f.baustein}</b><br><code>${f.selektor}</code><br>${f.pfad}</td>` +
    `<td><img src="${s.slug}__${f.idx}-vorher.png"></td><td><img src="${s.slug}__${f.idx}-nachher.png"></td></tr>`).join('\n');
  const html = `<!doctype html><meta charset="utf-8"><title>${s.slug}</title><style>body{font:13px system-ui;margin:12px}
    td{vertical-align:top;padding:6px;border-bottom:1px solid #ccc}td:first-child{width:180px}img{width:640px;border:1px solid #999}
    th{text-align:left}</style><h2>${s.slug} · cw-core v${s.version} · vorher | nachher (v0.201.0 eingespielt)</h2>
    <table><tr><th>Stelle</th><th>vorher</th><th>nachher</th></tr>${zeilen}</table>`;
  const datei = join(ordner, `bogen-${s.slug}.html`);
  writeFileSync(datei, html);
  return datei;
}

async function main() {
  const a = args(process.argv.slice(2));
  const out = resolve(String(a.out || 'flotte-textbreite'));
  mkdirSync(out, { recursive: true });
  const fotos = a.fotos ? out : null;
  const einspielen = !a['ohne-einspielen'];
  const max = Number(a['max-seiten'] || 60);
  const breite = Number(a.breite || 1440);
  const parallel = Math.min(4, Number(a.parallel || 4));
  /** @type {Array<{ slug: string, basis: string, host: string, version: string, routen?: string[] }>} */
  let sites;
  if (a.registry) {
    sites = registrySites();
    if (a.nur) sites = sites.filter((s) => String(a.nur).split(',').includes(s.slug));
  } else {
    sites = /** @type {string[]} */ (a.url).map((u) => ({
      slug: new URL(u).host.replace(/[:.]/g, '-'), basis: u.replace(/\/$/, ''), host: String(a.host || new URL(u).host), version: '?',
      routen: a.route ? [String(a.route)] : undefined,
    }));
  }
  const browser = await chromium.launch();
  /** @type {any[]} */
  const ergebnis = [];
  const schlange = [...sites];
  await Promise.all(Array.from({ length: parallel }, async () => {
    for (let s = schlange.shift(); s; s = schlange.shift()) {
      const e = await scanSite(browser, s, { max, breite, einspielen, fotos });
      ergebnis.push(e);
      const z = zusammenfassung(e);
      const hinweis = e.ohneSitemap ? ' · OHNE SITEMAP, nur Startseite' : '';
      const warn = e.seitenGemessen === 0 ? ' · NICHT GEPRÜFT' : '';
      console.log(`${e.slug.padEnd(26)} v${e.version.padEnd(8)} ${String(e.seitenGemessen).padStart(3)}/${e.seitenGesamt} Seiten · vorher ${z.vorher} · nachher ${z.nachher} · nicht geprüft ${e.nichtGeprueft.length}${hinweis}${warn}`);
    }
  }));
  await browser.close();
  ergebnis.sort((x, y) => x.slug.localeCompare(y.slug));
  writeFileSync(join(out, 'roh.json'), JSON.stringify(ergebnis, null, 1));
  if (fotos) {
    const b2 = await chromium.launch();
    const p = await b2.newPage({ viewport: { width: 1540, height: 900 } });
    for (const s of ergebnis) {
      if (!s.fotos.length) continue;
      const datei = bogen(s, out);
      await p.goto(pathToFileURL(datei).href);
      await p.screenshot({ path: join(out, `bogen-${s.slug}.png`), fullPage: true });
    }
    await b2.close();
  }
  console.log(`roh: ${join(out, 'roh.json')}`);
}

// realpath auf beiden Seiten (scripts/lib/direkt-aufruf.mjs): sonst läuft main() über einen Symlink still nie.
if (process.argv[1] && realpathSync(new URL(import.meta.url)) === realpathSync(process.argv[1])) await main();
