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
      // Hüllen ohne eigene Gestalt (li, div) zählen nicht, die Karte steckt darin. TiltCard legt zwei davon herum.
      while (e.matches('li, div') && e.children.length === 1 && !px(cs(e).borderTopWidth) && cs(e).backgroundColor === 'rgba(0, 0, 0, 0)' && cs(e).boxShadow === 'none') e = e.children[0];
      // Aufklappzeilen (details) sind eine Liste, keine Karten.
      if (e.matches('button, input, select, textarea, img, picture, form, fieldset, label, details')) continue;
      const r = e.getBoundingClientRect();
      if (r.width < 150 || r.width > 760 || r.height < 90 || !e.querySelector('h2, h3, h4, strong, p')) continue;
      e.setAttribute('data-karten-kandidat', ''); // für hoverBefunde, damit beide dasselbe für eine Karte halten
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
 * Was sich nicht überfahren lässt (verdeckt, über `hoechstens`), steht als NICHT GEPRÜFT in den Zeilen, nie als grün.
 * @param {number} [hoechstens]
 * @returns {Promise<{ geprueft: number, zeilen: string[] }>}
 */
export async function hoverBefunde(page, hoechstens = 30) {
  await page.evaluate(gestaltungsRegeln, SOLL_TOKENS); // markiert die Kandidaten
  const { kandidaten, darueber } = await page.evaluate((max) => {
    // Hebt die Vorgabe aus bereiteVor auf: `transform: none !important` verdeckte sonst das Anheben eingeblendeter Karten.
    document.documentElement.setAttribute('data-hover-messung', '');
    const gesehen = new Set();
    let i = 0;
    for (const e of document.querySelectorAll('[data-karten-kandidat]')) {
      const s = getComputedStyle(e);
      if (e.closest('[data-hover]:not([data-hover=""])')) continue;
      if (s.borderTopWidth === '0px' && s.boxShadow === 'none' && s.backgroundColor === 'rgba(0, 0, 0, 0)') continue;
      const art = `${e.tagName}.${[...e.classList].filter((c) => !c.startsWith('astro-')).join('.')}|${!!e.querySelector('a')}`;
      if (gesehen.has(art)) continue;
      gesehen.add(art);
      if (i < max) e.setAttribute('data-hover-probe', String(i++));
    }
    return { kandidaten: i, darueber: gesehen.size - i };
  }, hoechstens);

  /** Karte, ihre Hüllen und direkte Kinder: Eine Neigung sitzt oft an der Hülle. @param {number} i */
  const zustand = (i) => page.evaluate((nr) => {
    const e = document.querySelector(`[data-hover-probe="${nr}"]`);
    if (!e) return null;
    const lage = (/** @type {Element} */ x) => { const s = getComputedStyle(x); return [s.transform, s.translate, s.rotate, s.scale].join(' '); };
    const huellen = [];
    for (let h = e.parentElement; h; h = h.children.length === 1 ? h.parentElement : null) huellen.push(h);
    const s = getComputedStyle(e);
    return {
      name: e.tagName.toLowerCase() + [...e.classList].filter((c) => !c.startsWith('astro-')).slice(0, 2).map((c) => `.${c}`).join(''),
      lage: [...huellen, e, ...e.children].map(lage).join('|'),
      rand: s.borderTopColor,
      schatten: s.boxShadow,
      flaeche: s.backgroundColor,
    };
  }, i);

  /** @type {string[]} */
  const zeilen = [];
  /** @type {string[]} */
  const verdeckt = [];
  let geprueft = 0;
  for (let i = 0; i < kandidaten; i++) {
    await page.mouse.move(0, 0);
    const el = page.locator(`[data-hover-probe="${i}"]`);
    await el.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const box = await el.boundingBox();
    // Beim Scrollen blenden Skripte die Karte ein. Das muss vor der ersten Messung fertig sein, sonst sähe es wie Hover aus.
    await page.waitForTimeout(80);
    const vorher = await zustand(i);
    // Linker Rand statt Mitte: Die Mitte liegt oft auf einem Textlink. 12 px liegen innerhalb jeder Rundung. Drei Höhen, weil
    // bei hohen Karten die obere Ecke unter dem klebenden Kopf liegt.
    const punkt = box && await page.evaluate(([links, oben, hoehe, nr]) => {
      const karte = document.querySelector(`[data-hover-probe="${nr}"]`);
      const imBild = (/** @type {number} */ v) => Math.min(Math.max(v, 4), innerHeight - 4);
      for (const y of [oben + 14, oben + hoehe / 2, oben + hoehe - 14].map(imBild)) {
        const treffer = document.elementFromPoint(links + 14, y);
        if (karte && treffer && (karte.contains(treffer) || treffer.contains(karte))) return { x: links + 14, y, klickbar: !!treffer.closest('a[href], button, summary, label, [role="button"]') };
      }
      return null;
    }, [box.x, box.y, box.height, i]);
    if (!punkt || !vorher) { verdeckt.push(vorher?.name ?? `Karte ${i}`); continue; }
    const { klickbar } = punkt;
    await page.mouse.move(punkt.x - 2, punkt.y - 2);
    await page.mouse.move(punkt.x, punkt.y);
    // Skripte (TiltCard) schreiben die Lage erst im nächsten Bild, Übergänge hat bereiteVor auf 0 gesetzt.
    await page.waitForTimeout(80);
    const nachher = await zustand(i);
    if (!nachher) { verdeckt.push(vorher.name); continue; }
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
  await page.evaluate(() => document.documentElement.removeAttribute('data-hover-messung'));
  if (verdeckt.length) zeilen.push(`hover: NICHT GEPRÜFT, verdeckt: ${verdeckt.join(', ')}`);
  if (darueber) zeilen.push(`hover: NICHT GEPRÜFT, ${darueber} Kartenbauarten über der Grenze von ${hoechstens}`);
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
  // TiltCard legt zwei Hüllen um die Karte.
  'karte: in doppelter Hülle': { typ: 'karte', html: seite(TOKENS, GUT.replace(karte('div'), `<div><div>${karte('div', 'style="border-radius:30px"')}</div></div>`)) },
  kartentitel: { typ: 'kartentitel', html: seite(TOKENS, GUT.replace('<h3 >', '<h3 style="font-size:22px">')) },
  'knopf: Innenabstand': { typ: 'knopf', html: seite(TOKENS, GUT.replace('class="knopf"', 'class="knopf" style="padding-inline:28px"')) },
  'knopf: Höhe': { typ: 'knopf', html: seite(TOKENS, GUT.replace('class="knopf"', 'class="knopf" style="min-height:0;padding-block:8px"')) },
  abschnitt: { typ: 'abschnitt', html: seite(TOKENS, GUT.replace('<section>', '<section style="padding-top:70px">')) },
  'token überschrieben': { typ: 'token', html: seite(TOKENS.replace('--karte-innen: 1.5rem', '--karte-innen: 2rem'), GUT) },
};

/** Ohne Tokens: Maßstab ist die häufigste Bauart. Eine Ausreißerkarte muss auffallen, und die Tokens müssen als ungeprüft dastehen. */
export const OHNE_TOKEN = seite('', GUT.replace('class="karte"', 'class="karte" style="border-radius:16px"'));

/** Überfahren: je Fall eine Seite. `soll` = Textstück, das im Befund stehen muss; null = darf nichts melden.
 * @type {Record<string, { soll: string | null, html: string, nichtsGeprueft?: boolean }>} */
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
  'Aufklappzeile und Auswahlkachel sind keine Karten': {
    soll: null,
    html: seite(TOKENS, `${GUT}<div class="raster">${'<details open style="border:1px solid #ccc"><summary style="padding:20px">Frage</summary><p style="min-height:80px">Antwort</p></details>'.repeat(2)}</div>
      <div class="raster">${'<label style="border:1px solid #ccc;min-height:100px"><input type="radio"><strong>Wahl</strong></label>'.repeat(2)}</div>`),
  },
  // bereiteVor hält [data-reveal] sonst mit `transform: none !important` fest.
  'eingeblendete Karte hebt sich': {
    soll: 'nicht anklickbar',
    html: seite(`${TOKENS} .karte[data-reveal]:hover { transform: translateY(-4px); }`, GUT.replaceAll('<div class="karte"', '<div data-reveal class="karte"')),
  },
  // Gestaffeltes Einblenden: Die Verzögerung fiele sonst zwischen die beiden Messungen und sähe wie Anheben aus.
  'verzögert eingeblendete Karte ist kein Anheben': {
    soll: null,
    html: seite(`${TOKENS} .karte[data-reveal] { transform: translateY(20px); transition: transform 0.4s 0.12s; } .karte[data-reveal].da { transform: none; }`,
      `<div style="height:1600px"></div>${GUT.replaceAll('<div class="karte"', '<div data-reveal class="karte"')}`)
      .replace('</body>', `<script>new IntersectionObserver((e) => e.forEach((x) => x.isIntersecting && x.target.classList.add('da'))).observe(document.querySelector('[data-reveal]'));</script></body>`),
  },
  'Karte höher als das Fenster unter klebendem Kopf': {
    soll: 'nicht anklickbar',
    html: seite(`${TOKENS} header { position: sticky; top: 0; height: 90px; background: #fff; z-index: 9; } div.karte { min-height: 2400px; } div.karte:hover { transform: translateY(-4px); }`, `<header></header>${GUT}`),
  },
  'verdeckte Karten sind ungeprüft, nicht grün': {
    soll: 'NICHT GEPRÜFT', nichtsGeprueft: true,
    html: seite(`${TOKENS} .decke { position: fixed; inset: 0; z-index: 9; }`, `${GUT}<div class="decke"></div>`),
  },
  'begründete Ausnahme': { nichtsGeprueft: true, soll: null, html: seite(`${TOKENS} div.karte:hover { transform: translateY(-2px); }`, `<div data-hover="ablauf">${GUT}</div>`) },
};
