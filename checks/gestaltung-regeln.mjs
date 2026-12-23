// @ts-check
/**
 * Gestaltungsregeln, gemessen im gerenderten Browser — die Messlogik zu gestaltung-regeln.spec.ts.
 *
 * ANLASS (Operator 23.12.2026): Kundenseiten sehen trotz cw-core uneinheitlich aus. Gemessen am selben Tag: Rund sieben
 * von zehn Karten der Live-Seiten kommen aus cw-core, und dort bringt jeder Block eigene Maße mit. H2 und Textbreite
 * halten, weil es dafür Token, Regel und Wächter gibt (layout-regeln.mjs). Das hier ist dasselbe für Karte, Kartentitel,
 * Knopf, Abschnittsabstand und Überfahren.
 *
 * ZWEI MASSSTÄBE, und der Bericht sagt immer, welcher galt:
 *   token         Die Seite liefert die Tokens aus SOLL_TOKENS. Verglichen wird gegen deren Wert.
 *   einheitlich   Mindestens ein Token fehlt (cw-core vor 1.0). Verglichen wird gegen die häufigste Bauart der Seite.
 *                 Das ist schwächer: Eine Seite, die überall gleich falsch ist, fällt nicht auf. `ungeprueft` nennt
 *                 deshalb die fehlenden Tokens, und im Modus hart ist das ein Fehler, kein Grün.
 *
 * Befundtypen:
 *   token         Ein festes Token hat nicht den cw-core-Wert (sonst vergliche der Wächter falsch gegen falsch)
 *   karte         Rundung, Rand oder Innenabstand weicht ab
 *   kartentitel   Größe der Überschrift in einer Karte weicht ab
 *   knopf         Rundung, Innenabstand, Schrift oder Höhe weicht ab
 *   abschnitt     Innenabstand oben oder unten ist keine der Stufen (normal, halb, 0)
 *   hover         (hoverBefunde, nur mit Maus) Nicht anklickbare Karte reagiert, anklickbare bewegt sich oder schweigt
 *
 * Ausnahmen: `data-gestaltung="<grund>"` am Element oder Vorfahren, für das Überfahren `data-hover="<grund>"`. Ein leerer
 * Grund zählt nicht.
 *
 * `gestaltungsRegeln` läuft per `page.evaluate` im Browser und darf nichts von außen referenzieren.
 */

/**
 * Tokens, deren Wert das Handwerk festlegt. `fest: false` = Marke, darf jede Site setzen, muss aber vorhanden sein.
 * @type {Array<{ name: string, wert: string, fest: boolean }>}
 */
export const SOLL_TOKENS = [
  { name: '--h3-size', wert: '1.125rem', fest: true },
  { name: '--karte-innen', wert: '1.5rem', fest: true },
  { name: '--abschnitt', wert: 'clamp(3rem, 2.125rem + 3.6vw, 5rem)', fest: true },
  { name: '--kopf-abstand', wert: '2.5rem', fest: true },
  { name: '--ecke', wert: '0.75rem', fest: false },
  { name: '--knopf-ecke', wert: '0.5rem', fest: false },
];

/**
 * @param {typeof SOLL_TOKENS} soll
 * @returns {{
 *   massstab: 'token' | 'einheitlich',
 *   ungeprueft: string[],
 *   gezaehlt: { karten: number, kartentitel: number, knoepfe: number, abschnitte: number },
 *   elemente: Array<{ art: string, sig: string, klassen: string[] }>,
 *   bauarten: { karten: Record<string, number>, kartentitel: Record<string, number>, knoepfe: Record<string, number>, abschnitte: Record<string, number> },
 *   befunde: Array<{ typ: 'token' | 'karte' | 'kartentitel' | 'knopf' | 'abschnitt', element: string, text: string, ist: string, soll: string }>,
 * }}
 */
export function gestaltungsRegeln(soll) {
  const main = document.querySelector('main') || document.body;
  const cs = (/** @type {Element} */ e) => getComputedStyle(e);
  const px = (/** @type {string} */ v) => Math.round(parseFloat(v) * 10) / 10 || 0;
  const sichtbar = (/** @type {Element} */ e) => {
    const r = e.getBoundingClientRect();
    return e.checkVisibility() && r.width > 2 && r.height > 2;
  };
  const name = (/** @type {Element} */ el) => {
    const k = [...el.classList].filter((c) => !c.startsWith('astro-')).slice(0, 2);
    return el.tagName.toLowerCase() + (el.id ? `#${el.id}` : '') + (k.length ? `.${k.join('.')}` : '');
  };
  const text = (/** @type {Element} */ el) => (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40);
  const ausgenommen = (/** @type {Element} */ el) => !!el.closest('[data-gestaltung]:not([data-gestaltung=""])');

  // ── Tokens in px, über ein Probeelement: rem, clamp() und var() löst der Browser auf ──
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;visibility:hidden;height:0;padding:0;border:0';
  main.append(probe);
  const inPx = (/** @type {string} */ ausdruck) => {
    probe.style.width = '';
    probe.style.width = ausdruck;
    return px(cs(probe).width);
  };
  /** @type {Record<string, number>} */
  const t = {};
  /** @type {string[]} */
  const ungeprueft = [];
  /** @type {ReturnType<typeof gestaltungsRegeln>['befunde']} */
  const befunde = [];
  for (const { name: n, wert, fest } of soll) {
    if (!cs(document.documentElement).getPropertyValue(n).trim()) { ungeprueft.push(n); continue; }
    t[n] = inPx(`var(${n})`);
    if (fest && Math.abs(t[n] - inPx(wert)) > 0.6) {
      befunde.push({ typ: 'token', element: ':root', text: n, ist: `${t[n]}px`, soll: `${inPx(wert)}px` });
    }
  }
  probe.remove();
  const mitToken = ungeprueft.length === 0;

  // ── Karten: Kinder eines Rasters oder einer Zeile mit eigener Fläche, eigenem Rand oder Schatten ──
  /** @type {Set<Element>} */
  const karten = new Set();
  for (const g of main.querySelectorAll('*')) {
    if (!/grid|flex/.test(cs(g).display)) continue;
    const kinder = [...g.children].filter(sichtbar);
    if (kinder.length < 2) continue;
    for (let e of kinder) {
      // Eine Hülle ohne eigene Gestalt (li, div) zählt nicht, die Karte steckt darin.
      if (e.matches('li, div') && e.children.length === 1 && !px(cs(e).borderTopWidth) && cs(e).backgroundColor === 'rgba(0, 0, 0, 0)' && cs(e).boxShadow === 'none') e = e.children[0];
      // Aufklappzeilen (details) sind eine Liste, keine Karten.
      if (e.matches('button, input, select, textarea, img, picture, form, fieldset, label, details')) continue;
      const r = e.getBoundingClientRect();
      if (r.width < 150 || r.width > 760 || r.height < 90 || !e.querySelector('h2, h3, h4, strong, p')) continue;
      const s = cs(e);
      const raender = ['Top', 'Right', 'Bottom', 'Left'].filter((x) =>
        px(s.getPropertyValue(`border-${x.toLowerCase()}-width`)) > 0 && s.getPropertyValue(`border-${x.toLowerCase()}-color`) !== 'rgba(0, 0, 0, 0)').length;
      // Hinweiskasten im Fließtext (Strich links, nur rechts gerundet) ist keine Karte: Gezählt wird ab der linken oberen Ecke.
      if (raender >= 3 || s.boxShadow !== 'none' || (s.backgroundColor !== 'rgba(0, 0, 0, 0)' && s.borderTopLeftRadius !== '0px')) karten.add(e);
    }
  }
  /** Bildkarte: das Bild liegt randlos oben, der Innenabstand sitzt am Textteil. @param {Element} e */
  const innenabstand = (e) => {
    const selbst = px(cs(e).paddingLeft);
    if (selbst > 0) return selbst;
    const titel = e.querySelector('h2, h3, h4, strong, p');
    for (let a = titel?.parentElement; a && a !== e; a = a.parentElement) if (px(cs(a).paddingLeft) > 0) return px(cs(a).paddingLeft);
    return 0;
  };

  /** @typedef {{ el: Element, sig: string, falsch: string[] }} Probe */
  /** @type {{ karten: Probe[], kartentitel: Probe[], knoepfe: Probe[], abschnitte: Probe[] }} */
  const proben = { karten: [], kartentitel: [], knoepfe: [], abschnitte: [] };
  const nah = (/** @type {number} */ a, /** @type {number} */ b) => Math.abs(a - b) <= 0.6;

  for (const e of karten) {
    if (ausgenommen(e)) continue;
    const s = cs(e);
    const ecke = px(s.borderTopLeftRadius);
    const rand = px(s.borderTopWidth);
    const innen = innenabstand(e);
    const falsch = [];
    if (mitToken) {
      if (!nah(ecke, t['--ecke'])) falsch.push(`Rundung ${t['--ecke']}px`);
      if (!nah(rand, 1)) falsch.push('Rand 1px');
      if (!nah(innen, t['--karte-innen'])) falsch.push(`innen ${t['--karte-innen']}px`);
    }
    proben.karten.push({ el: e, sig: `Rundung ${ecke}px, Rand ${rand}px, innen ${innen}px`, falsch });
    for (const h of e.querySelectorAll('h2, h3, h4')) {
      if (!sichtbar(h) || ausgenommen(h)) continue;
      const g = px(cs(h).fontSize);
      proben.kartentitel.push({ el: h, sig: `${g}px`, falsch: mitToken && !nah(g, t['--h3-size']) ? [`${t['--h3-size']}px`] : [] });
    }
  }

  // ── Knöpfe: Link oder Button mit eigener Fläche oder rundum Rand, einzeilig, ohne Bild und Überschrift ──
  for (const e of main.querySelectorAll('a, button')) {
    if (!sichtbar(e) || karten.has(e) || ausgenommen(e) || e.closest('[data-knopf="chip"], [role="tablist"], nav, details > summary')) continue;
    const s = cs(e);
    const r = e.getBoundingClientRect();
    if (r.height < 34 || r.height > 90 || r.width > 520 || r.width < 60 || !/flex|block/.test(s.display) || !text(e) || e.querySelector('img, h2, h3, h4, p')) continue;
    const flaeche = s.backgroundColor !== 'rgba(0, 0, 0, 0)' || s.backgroundImage !== 'none';
    if (!flaeche && !(px(s.borderTopWidth) > 0 && px(s.borderLeftWidth) > 0)) continue;
    const ecke = px(s.borderTopLeftRadius);
    const innen = px(s.paddingLeft);
    const schrift = px(s.fontSize);
    const hoehe = Math.round(r.height);
    const falsch = [];
    if (mitToken) {
      if (!nah(ecke, t['--knopf-ecke'])) falsch.push(`Rundung ${t['--knopf-ecke']}px`);
      if (!nah(innen, 24)) falsch.push('innen 24px');
      if (!nah(schrift, 16) || s.fontWeight !== '700') falsch.push('Schrift 16px/700');
      if (hoehe < 48) falsch.push('Höhe ab 48px');
    }
    proben.knoepfe.push({ el: e, sig: `Rundung ${ecke}px, innen ${innen}px, Schrift ${schrift}px/${s.fontWeight}${hoehe < 48 ? `, Höhe ${hoehe}px` : ''}`, falsch });
  }

  // ── Abschnitte: Abstand oben und unten ist eine Stufe der Skala ──
  for (const e of main.querySelectorAll('section')) {
    if (!sichtbar(e) || ausgenommen(e) || e.parentElement?.closest('section') || e.matches('[class*="hero" i]')) continue;
    // Eine gerundete section ist ein Kasten im Abschnitt, kein Abschnitt.
    if (karten.has(e) || ['border-top-left-radius', 'border-bottom-right-radius'].some((x) => px(cs(e).getPropertyValue(x)) > 0)) continue;
    const oben = px(cs(e).paddingTop);
    const unten = px(cs(e).paddingBottom);
    const stufen = mitToken ? [0, t['--abschnitt'] / 2, t['--abschnitt']] : [];
    const passt = (/** @type {number} */ v) => stufen.some((x) => nah(v, x));
    proben.abschnitte.push({ el: e, sig: `${oben}/${unten}px`, falsch: mitToken && !(passt(oben) && passt(unten)) ? [stufen.map((x) => `${px(String(x))}px`).join(' oder ')] : [] });
  }

  /** @type {any} */
  const bauarten = {};
  const typ = /** @type {const} */ ({ karten: 'karte', kartentitel: 'kartentitel', knoepfe: 'knopf', abschnitte: 'abschnitt' });
  for (const art of /** @type {Array<keyof typeof proben>} */ (Object.keys(proben))) {
    /** @type {Record<string, number>} */
    const zaehl = {};
    for (const p of proben[art]) zaehl[p.sig] = (zaehl[p.sig] || 0) + 1;
    bauarten[art] = zaehl;
    // Abschnitte mit 0 oben oder unten teilen sich einen Abstand: weder Abweichung noch Maßstab.
    const geteilt = (/** @type {string} */ sig) => art === 'abschnitte' && sig.split('/').some((v) => parseFloat(v) === 0);
    const haeufigste = Object.entries(zaehl).filter(([sig]) => !geteilt(sig)).sort((a, b) => b[1] - a[1])[0]?.[0];
    for (const p of proben[art]) {
      if (mitToken ? p.falsch.length === 0 : p.sig === haeufigste) continue;
      if (!mitToken && geteilt(p.sig)) continue;
      befunde.push({ typ: typ[art], element: name(p.el), text: text(p.el), ist: p.sig, soll: mitToken ? p.falsch.join(', ') : `${haeufigste} (häufigste der Seite)` });
    }
  }

  return {
    massstab: mitToken ? 'token' : 'einheitlich',
    ungeprueft,
    gezaehlt: { karten: proben.karten.length, kartentitel: proben.kartentitel.length, knoepfe: proben.knoepfe.length, abschnitte: proben.abschnitte.length },
    // Für den Flottenscan: Er ordnet jedes Element über die Klassen seiner Ursache zu (cw-core, Tailwind, eigen).
    elemente: Object.entries(proben).flatMap(([art, liste]) => liste.map((p) => ({ art, sig: p.sig, klassen: [...p.el.classList] }))),
    bauarten,
    befunde,
  };
}

/** Eine Zeile je Bauart statt je Element: 40 gleiche Karten sind ein Fund. @param {ReturnType<typeof gestaltungsRegeln>} b */
export function befundZeilen(b) {
  /** @type {Map<string, { n: number, erstes: (typeof b.befunde)[number] }>} */
  const m = new Map();
  for (const f of b.befunde) {
    const k = `${f.typ}|${f.element}|${f.ist}`;
    const alt = m.get(k);
    if (alt) alt.n++;
    else m.set(k, { n: 1, erstes: f });
  }
  return [...m.values()].map(({ n, erstes: f }) => `${f.typ}: ${f.element} ×${n} ist ${f.ist}, soll ${f.soll} „${f.text}“`);
}

/**
 * Überfahren mit echter Maus. Braucht ein Gerät mit Zeiger und eine Seite, die OHNE `prefers-reduced-motion: reduce`
 * geladen wurde: Neigung und Anheben sind dort abgeschaltet, der Wächter sähe nichts (Review 23.12.2026).
 *
 * Je Bauart (Klasse + anklickbar) eine Karte. Ob sie anklickbar ist, entscheidet der Treffer unter dem Mauszeiger in
 * ihrer Ecke, nicht eine Klasse: So zählt ein über die Karte gespannter Link (`::after`) mit, ein Textlink darin nicht.
 * @param {import('@playwright/test').Page} page
 * @param {number} [hoechstens]
 * @returns {Promise<{ geprueft: number, zeilen: string[] }>}
 */
export async function hoverBefunde(page, hoechstens = 12) {
  const kandidaten = await page.evaluate((max) => {
    const main = document.querySelector('main') || document.body;
    const gesehen = new Set();
    let i = 0;
    for (const g of main.querySelectorAll('*')) {
      if (!/grid|flex/.test(getComputedStyle(g).display) || g.children.length < 2) continue;
      for (let e of g.children) {
        const huelle = e.matches('li, div') && e.children.length === 1 && getComputedStyle(e).borderTopWidth === '0px' && getComputedStyle(e).backgroundColor === 'rgba(0, 0, 0, 0)';
        if (huelle) e = e.children[0];
        const r = e.getBoundingClientRect();
        const s = getComputedStyle(e);
        if (!e.checkVisibility() || r.width < 150 || r.width > 760 || r.height < 90 || !e.querySelector('h2, h3, h4, strong, p')) continue;
        if (e.closest('[data-hover]:not([data-hover=""])')) continue;
        if (s.borderTopWidth === '0px' && s.boxShadow === 'none' && s.backgroundColor === 'rgba(0, 0, 0, 0)') continue;
        const art = `${e.tagName}.${[...e.classList].filter((c) => !c.startsWith('astro-')).join('.')}|${!!e.querySelector('a')}`;
        if (gesehen.has(art) || i >= max) continue;
        gesehen.add(art);
        e.setAttribute('data-hover-probe', String(i++));
      }
    }
    return i;
  }, hoechstens);

  /** Karte, ihre Hülle und direkte Kinder: Eine Neigung sitzt oft an der Hülle. @param {number} i */
  const zustand = (i) => page.evaluate((nr) => {
    const e = document.querySelector(`[data-hover-probe="${nr}"]`);
    if (!e) return null;
    const lage = (/** @type {Element} */ x) => { const s = getComputedStyle(x); return [s.transform, s.translate, s.rotate, s.scale].join(' '); };
    const s = getComputedStyle(e);
    return {
      name: e.tagName.toLowerCase() + [...e.classList].filter((c) => !c.startsWith('astro-')).slice(0, 2).map((c) => `.${c}`).join(''),
      lage: [e, e.parentElement, ...e.children].filter((x) => x instanceof Element).map((x) => lage(/** @type {Element} */ (x))).join('|'),
      rand: s.borderTopColor,
      schatten: s.boxShadow,
      flaeche: s.backgroundColor,
    };
  }, i);

  const zeilen = [];
  let geprueft = 0;
  for (let i = 0; i < kandidaten; i++) {
    await page.mouse.move(0, 0);
    const el = page.locator(`[data-hover-probe="${i}"]`);
    await el.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const box = await el.boundingBox();
    if (!box) continue;
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const vorher = await zustand(i);
    // Ecke statt Mitte: Die Mitte liegt oft auf einem Textlink. 12 px liegen innerhalb jeder Rundung.
    const [x, y] = [box.x + 12, Math.max(box.y + 12, 2)];
    await page.mouse.move(x, y);
    await page.mouse.move(x + 2, y + 2);
    const klickbar = await page.evaluate(([mx, my, nr]) => {
      const karte = document.querySelector(`[data-hover-probe="${nr}"]`);
      const treffer = document.elementFromPoint(mx, my);
      if (!karte || !treffer || !(karte.contains(treffer) || treffer.contains(karte))) return null; // verdeckt (Sticky-Kopf)
      return !!treffer.closest('a[href], button, summary, label, [role="button"]');
    }, [x + 2, y + 2, i]);
    // Skripte (TiltCard) schreiben die Lage erst im nächsten Bild, Übergänge hat bereiteVor auf 0 gesetzt.
    await page.waitForTimeout(80);
    const nachher = await zustand(i);
    if (klickbar === null || !vorher || !nachher) continue;
    geprueft++;
    const bewegt = vorher.lage !== nachher.lage;
    const rand = vorher.rand !== nachher.rand;
    const schatten = vorher.schatten !== nachher.schatten;
    // Ein 1-px-Ring im Schatten (`0 0 0 1px`) ist dieselbe Optik wie ein Rand.
    const ring = schatten && /0px 0px 0px 1px/.test(nachher.schatten);
    const reaktion = [bewegt && 'bewegt sich', rand && 'Rand', schatten && 'Schatten', vorher.flaeche !== nachher.flaeche && 'Fläche'].filter(Boolean).join(' + ') || 'keine Reaktion';
    if (!klickbar && reaktion !== 'keine Reaktion') zeilen.push(`hover: ${nachher.name} ist nicht anklickbar, reagiert aber (${reaktion})`);
    if (klickbar && (bewegt || !(rand || ring) || !schatten)) zeilen.push(`hover: ${nachher.name} ist anklickbar: ${reaktion}, soll Rand + Schatten ohne Bewegung`);
  }
  await page.mouse.move(0, 0);
  return { geprueft, zeilen };
}

// ── Kontrollseiten ────────────────────────────────────────────────────────────

const TOKENS = `:root { ${SOLL_TOKENS.map((t) => `${t.name}: ${t.wert}`).join('; ')}; }`;
/** @param {string} tokens @param {string} inhalt */
const seite = (tokens, inhalt) => `<!doctype html><html><head><meta charset="utf-8"><style>
  ${tokens}
  * { box-sizing: border-box; } body { margin: 0; font: 16px/24px sans-serif; }
  section { padding: 48px 20px; } section { padding-block: var(--abschnitt, 48px); }
  .raster { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .karte { display: block; min-height: 100px; border: 1px solid #ccc; border-radius: 12px; padding: 24px; color: #111; text-decoration: none; }
  .karte h3 { margin: 0; font-size: 18px; } .karte p { margin: 0; }
  a.karte:hover { border-color: #c00; box-shadow: 0 4px 12px rgb(0 0 0 / 15%); }
  .knopf { display: inline-flex; align-items: center; min-height: 48px; padding: 12px 24px; border: 0; border-radius: 8px; font: 700 16px/24px sans-serif; background: #c00; color: #fff; }
</style></head><body><main>${inhalt}</main></body></html>`;
const karte = (/** @type {string} */ tag, /** @type {string} */ zusatz = '', /** @type {string} */ h3 = '') =>
  `<${tag} class="karte" ${tag === 'a' ? 'href="#x"' : ''} ${zusatz}><h3 ${h3}>Titel</h3><p>Text der Karte</p></${tag}>`;

const GUT = `<section><div class="raster">${karte('div')}${karte('div')}${karte('a')}${karte('a')}</div><button class="knopf">Anfragen</button> <a class="knopf" href="#x">Ansehen</a></section>`;

/** Heile Seite samt jeder Ausnahme: hier darf nichts anschlagen. */
export const HEIL = seite(TOKENS, `${GUT}
  <section style="padding-top:0">${karte('div')}</section>
  <section><div class="raster">${karte('div', 'data-gestaltung="paket" style="border-radius:30px"')}${karte('div')}</div>
    <button class="knopf" data-knopf="chip" style="padding:4px 8px">Filter</button></section>
  <section><div class="raster"><aside style="min-height:100px;border-left:4px solid #c00;border-radius:0 8px 8px 0;padding:16px;background:#eee"><p>Kurz gesagt</p></aside><p>Text</p></div></section>
  <article><section style="padding:20px;border-radius:0 8px 8px 0;background:#eee"><p>Kasten als section</p></section></article>
  <div class="raster">${'<details open style="border:1px solid #ccc;border-radius:12px;padding:0 16px"><summary>Frage</summary><p style="min-height:80px">Antwort</p></details>'.repeat(2)}</div>
  <section><div class="raster"><div class="karte" style="padding:0"><div style="height:60px;background:#ddd"></div><div style="padding:24px"><h3>Bildkarte</h3></div></div>${karte('div')}</div></section>`);

/** Je Regel genau ein Fehler auf der sonst heilen Seite. Der Schlüssel ist der Befundtyp, den der Wächter melden MUSS. */
export const KAPUTT = {
  'karte: Rundung': { typ: 'karte', html: seite(TOKENS, GUT.replace('class="karte"', 'class="karte" style="border-radius:16px"')) },
  'karte: Rand': { typ: 'karte', html: seite(TOKENS, GUT.replace('class="karte"', 'class="karte" style="border-width:2px"')) },
  'karte: Innenabstand': { typ: 'karte', html: seite(TOKENS, GUT.replace('class="karte"', 'class="karte" style="padding:20px"')) },
  kartentitel: { typ: 'kartentitel', html: seite(TOKENS, GUT.replace('<h3 >', '<h3 style="font-size:22px">')) },
  'knopf: Innenabstand': { typ: 'knopf', html: seite(TOKENS, GUT.replace('class="knopf"', 'class="knopf" style="padding-inline:28px"')) },
  'knopf: Höhe': { typ: 'knopf', html: seite(TOKENS, GUT.replace('class="knopf"', 'class="knopf" style="min-height:0;padding-block:8px"')) },
  abschnitt: { typ: 'abschnitt', html: seite(TOKENS, GUT.replace('<section>', '<section style="padding-top:70px">')) },
  'token überschrieben': { typ: 'token', html: seite(TOKENS.replace('--karte-innen: 1.5rem', '--karte-innen: 2rem'), GUT) },
};

/** Ohne Tokens: Maßstab ist die häufigste Bauart. Eine Ausreißerkarte muss auffallen, und die Tokens müssen als ungeprüft dastehen. */
export const OHNE_TOKEN = seite('', GUT.replace('class="karte"', 'class="karte" style="border-radius:16px"'));

/** Überfahren: je Fall eine Seite. `soll` = Textstück, das im Befund stehen muss; null = darf nichts melden. */
export const HOVER = {
  heil: { soll: null, html: HEIL },
  'Info-Karte hebt sich': { soll: 'nicht anklickbar', html: seite(`${TOKENS} div.karte:hover { transform: translateY(-2px); }`, GUT) },
  'Link-Karte neigt sich, nur ohne reduzierte Bewegung': {
    soll: 'bewegt sich',
    html: seite(`${TOKENS} @media (hover: hover) and (prefers-reduced-motion: no-preference) { a.karte:hover { transform: rotate(-1.2deg); } }`, GUT),
  },
  'Link-Karte ohne Reaktion': { soll: 'keine Reaktion', html: seite(`${TOKENS} main a.karte:hover { border-color: #ccc; box-shadow: none; }`, GUT) },
  'gespannter Link reagiert mit Ring': {
    soll: null,
    html: seite(`${TOKENS} .ganz { position: relative; } .ganz a::after { content: ''; position: absolute; inset: 0; } .ganz:hover { box-shadow: 0 0 0 1px #c00, 0 4px 12px rgb(0 0 0 / 15%); }`,
      `<section><div class="raster">${'<div class="karte ganz"><h3><a href="#x">Titel</a></h3><p>Text</p></div>'.repeat(2)}</div></section>`),
  },
  'begründete Ausnahme': { soll: null, html: seite(`${TOKENS} div.karte:hover { transform: translateY(-2px); }`, `<div data-hover="ablauf">${GUT}</div>`) },
};
