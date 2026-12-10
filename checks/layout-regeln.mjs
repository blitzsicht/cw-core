// @ts-check
/**
 * Layout-Regeln, gemessen im gerenderten Browser — die Messlogik zu layout-regeln.spec.ts.
 *
 * ANLASS (09.12.2026, blitzsicht.com). Der Operator fand per Augenschein auf sechs Seiten
 * dasselbe: Fließtext unter einer ganzbreiten Überschrift steht nur in halber Breite
 * (`max-width: 60ch`, 620 von 1104 px), Kennzahlkarten füllen die Zeile nicht, Diagramme kleben
 * an der Karte darunter, H2-Größen driften von Seite zu Seite. Kein bestehender Guard sieht das:
 * nichts läuft über, nichts ist kaputt, es sieht nur halbfertig aus. Der Guard selbst fand
 * dieselben Muster auf 28 von 55 Seiten (blitzsicht.com live, 1440 px, 09.12.2026).
 *
 * Abgrenzung zu layout-befunde.mjs: Das sind WEISSE RÄNDER, also kaputt, und blockieren. Das hier
 * sind Gestaltungsregeln mit Ausnahmen (Text neben Bild, Reihen-Raster, bewusst markierte Zeilenlänge).
 * Eine Heuristik mit Ausnahmen gehört nicht in einen Gate, der am Rollout-Tag die Flotte rot
 * färbt; deshalb meldet die Spec per Default nur (Schalter `.github/layout-regeln-blocking`).
 *
 * Vier Befundtypen:
 *   textbreite     Element mit eigener px-`max-width`, das deshalb schmaler ist als sein Elternelement
 *                  (Maßstab Containerbreite, Operator 10.12.2026; bis v0.200.0: Absatz unter 65 %)
 *   h2             Abschnitts-H2 (ab 28 px), dessen Größe von der häufigsten der Seite abweicht
 *   kachelreihen   Raster aus 2–6 Kindern, linksbündig und schmaler als 85 % der Elternbreite
 *   figuren        <figure> mit weniger als 24 px Abstand zum nächsten Geschwister
 *
 * Ausnahmen (jede hat in layout-regeln.test.mjs einen Fall, der NICHT melden darf):
 *   textbreite     Medien und Formularfelder, `[data-zeilenlaenge]` am Element oder Vorfahren (bewusst, im
 *                  Quelltext begründet), Grenzen in Seitencontainer-Größe (ab 1100 px oder ab der
 *                  breitesten max-width eines .container), Reihen-Raster, Bildblöcke, Elemente ohne Text, Grenzen aus einem
 *                  gesetzten Site-Token (`--text-max`, `--hero-title-max`, `--lead-max`). Zentrierung, Hero und
 *                  <article> sind seit 10.12.2026 KEINE Ausnahme mehr.
 *                  Lücke: Gemessen wird die Ursache `max-width`. Eine feste `width` sieht die Regel nicht.
 *   übrige Typen   Text neben einer Spalte (Bild, Siegel, Karte), Hero/Kopf/Fuß/Navigation, <article>,
 *                  `[data-zeilenlaenge]`, Überschriften in Karten und mit `[data-h2-groesse="eigen"]`.
 *
 * Die Funktion `layoutRegeln` läuft per `page.evaluate` im Browser und darf nichts von außen
 * referenzieren.
 */

/**
 * @returns {{
 *   textbreite: Array<{ element: string, text: string, breite: number, container: number, anteil: number }>,
 *   h2: Array<{ element: string, text: string, px: number, soll: number, verteilung: string }>,
 *   kachelreihen: Array<{ element: string, breite: number, eltern: number, anteil: number }>,
 *   figuren: Array<{ element: string, folgt: string, luecke: number }>,
 * }}
 */
export function layoutRegeln() {
  const main = document.querySelector('main') || document.body;
  const rect = (/** @type {Element} */ e) => e.getBoundingClientRect();

  /** @param {Element} el */
  const name = (el) => {
    const klassen = [...el.classList].filter((c) => !c.startsWith('astro-')).slice(0, 2);
    return el.tagName.toLowerCase() + (el.id ? `#${el.id}` : '') + (klassen.length ? `.${klassen.join('.')}` : '');
  };
  /** Breite des Inhaltsbereichs (ohne Innenabstand). @param {Element} el */
  const inhaltsbreite = (el) => {
    const cs = getComputedStyle(el);
    return rect(el).width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  };
  /** Steht ein Vorfahr (oder das Element) in einer bewussten Ausnahme? */
  const BEWUSST = 'header, footer, nav, details, blockquote, figcaption, li, table, article, [class*="hero" i], [data-zeilenlaenge]';
  /** @param {Element} el */
  const ausgenommen = (el) => !!el.closest(BEWUSST);
  /** Steht neben dem Element eine zweite Spalte (Grid/Flex-Zeile mit mehr als einem Kind)? @param {Element} el @param {number} breite */
  const hatNachbarspalte = (el, breite) => {
    for (let a = el.parentElement; a && a !== main; a = a.parentElement) {
      const d = getComputedStyle(a);
      const mehrSpaltig =
        (d.display.includes('grid') && d.gridTemplateColumns.split(' ').length > 1) ||
        (d.display.includes('flex') && d.flexDirection.startsWith('row') && a.children.length > 1);
      if (mehrSpaltig && rect(a).width > breite * 1.2) return true;
    }
    return false;
  };

  // 1) Textbreite: Inhalt, den eine eigene `max-width` schmaler hält als sein Elternelement.
  // Maßstab ist die Containerbreite (Operator 10.12.2026, Option 2). Gemessen wird die Ursache, nicht ein Anteil:
  // berechnete `max-width` in px, das Element steht an ihr an, und das Elternelement hätte mehr Inhaltsbreite.
  // Messlogik aus customer-siluri `e2e/textbreite-ganze-seite.spec.ts` (#26), dort 419 Befunde auf 95 Seiten.
  /** Medien und Formularfelder behalten ihre Größe; `[data-zeilenlaenge]` ist eine bewusste, begründete Ausnahme. */
  const EIGENE_GROESSE = 'img, svg, picture, video, iframe, canvas, input, select, textarea, button, [data-zeilenlaenge]';
  /** Inhaltsbreite ohne Innenabstand und Rahmen. @param {Element} el */
  const innenbreite = (el) => {
    const cs = getComputedStyle(el);
    return rect(el).width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) -
      (parseFloat(cs.borderLeftWidth) || 0) - (parseFloat(cs.borderRightWidth) || 0);
  };
  // Ab dieser Grenze ist das Element selbst ein Seitencontainer, keine Textgrenze: 1100 px oder die breiteste
  // max-width eines .container der Seite, wenn die kleiner ist (Kunde mit --container-max: 64rem, Block mit
  // var(--container-max)). Die BREITESTE, nicht die erste: Ein verengter `.container.aeo-container` (48rem) ist
  // selbst ein Befund und darf den Maßstab nicht senken. Eine eigene Ausnahme für die Klasse .container gibt es
  // deshalb nicht (bis 10.12.2026 im Entwurf, verdeckte genau diesen Fall).
  const containerMax = Math.max(
    ...[...document.querySelectorAll('.container')].map((c) => parseFloat(getComputedStyle(c).maxWidth)).filter(Number.isFinite),
    -Infinity,
  );
  const CONTAINER_AB = Math.min(1100, containerMax > 0 ? containerMax : Infinity);
  /** Reihen-Raster (Kacheln, Logos, Karten): dafür ist `kachelreihen` zuständig. @param {CSSStyleDeclaration} d @param {Element} el */
  const reihenRaster = (d, el) =>
    (d.display.includes('grid') && d.gridTemplateColumns.split(' ').length > 1) ||
    (d.display.includes('flex') && d.flexDirection.startsWith('row') && [...el.children].filter((k) => rect(k).width > 0).length > 1);
  /** Bildblock: Bild und kaum eigener Text (Bildunterschrift zählt nicht). @param {Element} el */
  const bildblock = (el) => {
    if (!el.querySelector('img, picture, svg, video, iframe')) return false;
    const kopie = /** @type {Element} */ (el.cloneNode(true));
    kopie.querySelectorAll('figcaption').forEach((f) => f.remove());
    return (kopie.textContent || '').trim().length < 60;
  };
  // Ein gesetztes Site-Token ist eine Entscheidung des Kunden, kein Versehen. Probe am Element selbst, weil `ch`
  // von dessen Schrift abhängt: Ergibt `var(--text-max)` dort dieselbe Grenze, stammt sie aus dem Token.
  const TOKENS = ['--text-max', '--hero-title-max', '--lead-max'];
  /** @param {HTMLElement} el @param {number} grenze */
  const ausSiteToken = (el, grenze) => {
    const alt = el.style.getPropertyValue('max-width');
    const prio = el.style.getPropertyPriority('max-width');
    let treffer = false;
    for (const t of TOKENS) {
      el.style.setProperty('max-width', `var(${t})`, 'important');
      const v = getComputedStyle(el).maxWidth;
      if (v.endsWith('px') && Math.abs(parseFloat(v) - grenze) < 1) { treffer = true; break; }
    }
    if (alt) el.style.setProperty('max-width', alt, prio);
    else el.style.removeProperty('max-width');
    return treffer;
  };

  /** @type {ReturnType<typeof layoutRegeln>['textbreite']} */
  const textbreite = [];
  for (const el of main.querySelectorAll('*')) {
    if (el.closest(EIGENE_GROESSE)) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.display === 'contents' || cs.position === 'absolute' || cs.position === 'fixed') continue;
    if (!cs.maxWidth.endsWith('px')) continue;
    const r = rect(el);
    if (!r.width) continue;
    const grenze = parseFloat(cs.maxWidth);
    if (grenze >= CONTAINER_AB - 1) continue;
    const eltern = el.parentElement;
    if (!eltern) continue;
    const verfuegbar = innenbreite(eltern);
    if (r.width >= verfuegbar - 1) continue; // füllt das Elternelement (auch: Grenze breiter als das Elternelement)
    // Nur wenn die Grenze greift: Ein Abzeichen, das von sich aus schmal ist, hält keine max-width klein.
    const rand = cs.boxSizing === 'content-box'
      ? parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + (parseFloat(cs.borderLeftWidth) || 0) + (parseFloat(cs.borderRightWidth) || 0)
      : 0;
    if (r.width < grenze + rand - 1) continue;
    const text = (el.textContent || '').trim().replace(/\s+/g, ' ');
    if (!text) continue; // Deko (Linie, Fläche)
    if (reihenRaster(cs, el) || bildblock(el)) continue;
    if (el instanceof HTMLElement && ausSiteToken(el, grenze)) continue;
    textbreite.push({
      element: name(el),
      text: text.slice(0, 40),
      breite: Math.round(r.width),
      container: Math.round(verfuegbar),
      anteil: Math.round((r.width / verfuegbar) * 100),
    });
  }

  // 2) H2-Größen: Abweichung von der häufigsten Größe der Seite.
  // Abschnittstitel = H2 ab 28 px. Darunter stehen FAQ-Fragen (20 px), Kartentitel (20–24 px) und
  // Rechtstexte (18–22 px); deren Stufung ist gewollt und gehört nicht zur Frage „eine H2-Größe".
  const h2s = [...main.querySelectorAll('h2')].filter(
    (h) =>
      !h.closest('details, footer, aside, dialog, [role="dialog"], [class*="card" i], [class*="kachel" i], [data-h2-groesse="eigen"]') &&
      parseFloat(getComputedStyle(h).fontSize) >= 28,
  );
  /** @type {ReturnType<typeof layoutRegeln>['h2']} */
  const h2 = [];
  if (h2s.length > 1) {
    const zaehl = new Map();
    const groessen = h2s.map((h) => Math.round(parseFloat(getComputedStyle(h).fontSize) * 2) / 2);
    for (const g of groessen) zaehl.set(g, (zaehl.get(g) || 0) + 1);
    // häufigste Größe; bei Gleichstand die größere (Überschriften sind eher zu klein als zu groß)
    const soll = [...zaehl.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0];
    const verteilung = [...zaehl.entries()].sort((a, b) => a[0] - b[0]).map(([px, n]) => `${px}px×${n}`).join(' ');
    h2s.forEach((h, i) => {
      if (Math.abs(groessen[i] - soll) > 1) {
        h2.push({ element: name(h), text: (h.textContent || '').trim().slice(0, 40), px: groessen[i], soll, verteilung });
      }
    });
  }

  // 3) Kachelreihe: Raster füllt die Zeile nicht und steht links.
  /** @type {ReturnType<typeof layoutRegeln>['kachelreihen']} */
  const kachelreihen = [];
  for (const g of main.querySelectorAll('div, section, ul, ol')) {
    const d = getComputedStyle(g);
    if (!d.display.includes('grid') || ausgenommen(g)) continue;
    const kinder = [...g.children].filter((k) => rect(k).width > 0);
    if (kinder.length < 2 || kinder.length > 6) continue;
    const p = g.parentElement;
    if (!p) continue;
    const gb = rect(g).width;
    const pb = inhaltsbreite(p);
    if (pb < 600 || gb < 200 || gb >= pb * 0.85) continue;
    if (rect(g).left - rect(p).left > parseFloat(getComputedStyle(p).paddingLeft) + 8) continue; // zentriert/versetzt
    if (hatNachbarspalte(g, gb)) continue;
    kachelreihen.push({ element: name(g), breite: Math.round(gb), eltern: Math.round(pb), anteil: Math.round((gb / pb) * 100) });
  }

  // 4) Diagramm/Figur ohne Luft nach unten.
  /** @type {ReturnType<typeof layoutRegeln>['figuren']} */
  const figuren = [];
  for (const f of main.querySelectorAll('figure')) {
    if (ausgenommen(f)) continue;
    const n = f.nextElementSibling;
    if (!n || n.tagName === 'FIGCAPTION') continue;
    const eltern = f.parentElement ? getComputedStyle(f.parentElement) : null;
    if (eltern && (eltern.display.includes('grid') || eltern.display.includes('flex'))) continue; // Abstand kommt vom gap
    const ns = getComputedStyle(n);
    if (ns.position === 'absolute' || ns.position === 'fixed' || ns.display === 'none') continue;
    const luecke = rect(n).top - rect(f).bottom;
    if (luecke >= 0 && luecke < 24) figuren.push({ element: name(f), folgt: name(n), luecke: Math.round(luecke) });
  }

  return { textbreite, h2, kachelreihen, figuren };
}

/** Anzahl aller Befunde. @param {ReturnType<typeof layoutRegeln>} b */
export function anzahlBefunde(b) {
  return b.textbreite.length + b.h2.length + b.kachelreihen.length + b.figuren.length;
}

/** Eine Zeile je Befund, für Annotation und Log. @param {ReturnType<typeof layoutRegeln>} b */
export function befundZeilen(b) {
  return [
    ...b.textbreite.map((l) => `text-schmaler-als-container: ${l.element} ${l.breite}/${l.container} px (${l.anteil} %) „${l.text}…“`),
    ...b.h2.map((h) => `h2-groesse: ${h.element} ${h.px} px statt ${h.soll} px (Seite: ${h.verteilung}) „${h.text}“`),
    ...b.kachelreihen.map((k) => `kachelreihe-nicht-gefuellt: ${k.element} ${k.breite}/${k.eltern} px (${k.anteil} %)`),
    ...b.figuren.map((f) => `figure-ohne-abstand: ${f.element} → ${f.folgt} nur ${f.luecke} px`),
  ];
}

/** Gemeinsames Gerüst der Fixtures: 1100 px breiter Container, feste Maße, keine Schrift-Abhängigkeit. */
const KOPF = `<!doctype html><html><head><meta charset="utf-8"><style>
  body { margin: 0; font: 16px/24px sans-serif; }
  main { display: block; }
  .container { width: 1100px; margin: 0 auto; }
  h2 { font-size: 36px; margin: 0 0 16px; }
  p { margin: 0 0 16px; }
  .lead { max-width: 60ch; }
  .raster { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 24px; }
  .kachel { background: #eee; padding: 16px; }
  .abstand { margin-bottom: 48px; }
</style></head><body><main><div class="container">`;
const FUSS = `</div></main></body></html>`;
const LANG = 'Dieser Absatz ist absichtlich länger als hundertzehn Zeichen, damit die Regel ihn überhaupt anfasst und die Breite zählt, nicht die Länge.';

/** Seite mit allen vier Fehlerformen — Positivkontrolle: die Regeln MÜSSEN hier anschlagen. */
export const KAPUTT = `${KOPF}
  <h2>Abschnitt eins</h2><p class="lead">${LANG}</p>
  <h2>Abschnitt zwei</h2>
  <h2 style="font-size:28px">Abschnitt drei</h2>
  <div class="raster" style="max-width: 700px"><div class="kachel">14</div><div class="kachel">7</div><div class="kachel">0</div></div>
  <figure style="margin:0"><div style="height:80px;background:#ccc"></div><figcaption>Diagramm</figcaption></figure>
  <div class="kachel">Folgt direkt auf die Figur</div>
${FUSS}`;

/**
 * Dieselbe Seite repariert, PLUS jede Ausnahme einmal — Gegenprobe: hier darf nichts anschlagen.
 * Eine Prüfung, die nur auf der sauberen Seite schweigt, hat nicht gezeigt, dass sie die
 * Ausnahmen kennt.
 */
export const HEIL = `${KOPF}
  <h2>Abschnitt eins</h2><p>${LANG}</p>
  <h2>Abschnitt zwei</h2>
  <h2 style="font-size:28px" data-h2-groesse="eigen">Abschnitt drei, bewusst kleiner</h2>
  <div class="raster"><div class="kachel">14</div><div class="kachel">7</div><div class="kachel">0</div></div>
  <figure class="abstand" style="margin:0 0 48px"><div style="height:80px;background:#ccc"></div><figcaption>Diagramm</figcaption></figure>
  <div class="kachel">Folgt mit 48 px Luft</div>

  <div style="--text-max:48rem"><p style="max-width:var(--text-max, none)">${LANG}</p></div>
  <div style="display:flex;gap:24px"><div style="width:300px;height:120px;background:#ccc"></div><p>${LANG}</p></div>
  <div style="max-width:240px"><img alt="" style="display:block;width:100%;height:40px;background:#ccc"><span>Partner</span></div>
  <p class="lead" data-zeilenlaenge="artikel">${LANG}</p>
  <div data-zeilenlaenge="bewusst"><p class="lead">${LANG}</p></div>
  <div class="raster" style="max-width:700px;margin-inline:auto"><div class="kachel">a</div><div class="kachel">b</div></div>
  <div style="display:flex;gap:24px"><div class="raster" style="width:600px"><div class="kachel">a</div><div class="kachel">b</div></div><div style="width:300px;height:80px;background:#ccc"></div></div>
  <div class="raster"><div class="kachel"><h2 style="font-size:20px">Titel in der Karte</h2></div></div>
  <div style="display:flex;flex-direction:column;gap:8px"><figure style="margin:0"><div style="height:40px;background:#ccc"></div></figure><div class="kachel">Abstand vom gap</div></div>
${FUSS}`;
