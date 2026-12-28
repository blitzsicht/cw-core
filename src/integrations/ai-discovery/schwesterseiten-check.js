// @ts-check
/**
 * @cw/core/integrations/ai-discovery/schwesterseiten-check
 *
 * Ortsseiten-Schutz: meldet Serien fast gleicher Seiten, etwa dieselbe Leistung für zehn Orte,
 * bei der nur der Ortsname wechselt. Reine Logik über den gebauten Seiten, der Aufruf liegt in
 * index.ts.
 *
 * ANLASS (Dezember 2026): Googles Spam-Richtlinien nennen unter „Doorway abuse“ Seiten für
 * einzelne Orte, die alle auf eine Seite führen, und Seiten, die einander wesentlich gleichen
 * (developers.google.com/search/docs/essentials/spam-policies, gelesen am 28.12.2026). Eine
 * Kundenseite mit 50 Ortsseiten und eine mit 36 waren so gebaut, und kein Guard sah es.
 *
 * MASS: Anteil gemeinsamer Fünf-Wort-Folgen am sichtbaren Text in `<main>`, gemeinsame geteilt
 * durch alle Folgen beider Seiten. Kopf und Fuß sind auf jeder Seite gleich und zählen nicht mit.
 *
 * VERGLICHEN werden nur Schwestern: Seiten im selben Ordner (`/leistungen/dach/<ort>/`, auch
 * direkt unter `/`) und gleich benannte Seiten in Nachbarordnern (`/leistungen/<x>/barbing/`).
 *
 * GEEICHT AM 28.12.2026 an gebauten Seiten, Werte in Prozent (Mittel je Serie, in Klammern die
 * ähnlichste Paarung):
 *   zu melden, Pilot A: fünf Serien mit je 10 Orten     42,7 (53,5) bis 57,6 (66,3)
 *   in Ordnung, Pilot A: 10 Ortsseiten mit eigenem Text 26,0 (38,3)
 *   in Ordnung, Pilot B: alle Seiten                    höchste Paarung 9,6
 * Die Schwelle 35 liegt in der Lücke zwischen 26,0 und 42,7. Bei 32 kämen drei der eigenen Texte
 * von Pilot A dazu, von 35 bis 42 bleiben die Gruppen dieselben. Danach geprüft, ohne sie zu ändern:
 *   zu melden, Pilot C: drei Serien mit je 12 Orten     43,1 (49,0) bis 44,9 (51,3)
 *   gemeldet, Pilot C: 12 Ortsseiten direkt unter `/`   40,1 (47,0), gelesen: Vorlage mit Ortsnamen
 *   zu melden, Pilot D: eine Serie mit 6 Orten          56,3 (60,6)
 *   in Ordnung, Pilot D: 8 Leistungsseiten              5,7 (6,7)
 * Vier Websites sind eine kleine Grundlage. Der Guard warnt deshalb nur.
 *
 * LAUFZEIT: 70 echte Seiten 50 ms, 300 erfundene Seiten mit je 800 Wörtern 170 ms.
 *
 * NICHT geprüft: Ortsseiten in verschiedenen Ebenen (`/dach-barbing/` gegen
 * `/leistungen/dach/barbing/`), Bilder und die Frage, ob ein eigener Text auch stimmt.
 */
import { istZuPruefen, sichtbarerText } from './platzhaltertext-check.js';

/** Ab diesem Anteil gelten zwei Schwesterseiten als fast gleich. Eichung siehe oben. */
export const SCHWELLE = 0.35;

/** Zwei ähnliche Seiten kommen vor (Privat/Gewerbe). Eine Serie beginnt bei drei. */
export const MIN_SEITEN = 3;

/** Kürzere Seiten bestehen fast nur aus gemeinsamen Bausteinen (Kontakt, Knöpfe). */
export const MIN_WOERTER = 150;

const FOLGE = 5;
const NOINDEX = /<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/i;

/**
 * @typedef {{ pfad: string, folgen: Set<string> }} Seite
 * @typedef {{ a: string, b: string, anteil: number }} Paar
 * @typedef {{ ort: string, seiten: string[], serien: number, mittel: number, von: number, bis: number, spitze: Paar }} Fund
 */

/**
 * Fünf-Wort-Folgen des Textes in `<main>`.
 *
 * @param {string} html
 * @returns {Set<string> | null} `null` ohne `<main>` oder mit zu wenig Text
 */
export function wortfolgen(html) {
  const main = html.match(/<main\b[^>]*>([\s\S]*)<\/main>/i);
  if (!main) return null;
  const woerter = sichtbarerText(main[1]).toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  if (woerter.length < MIN_WOERTER) return null;
  /** @type {Set<string>} */
  const folgen = new Set();
  for (let i = 0; i + FOLGE <= woerter.length; i++) folgen.add(woerter.slice(i, i + FOLGE).join(' '));
  return folgen;
}

/**
 * @template T
 * @param {Map<string, T[]>} karte
 * @param {string} schluessel
 * @param {T} wert
 */
function einsortieren(karte, schluessel, wert) {
  const liste = karte.get(schluessel);
  if (liste) liste.push(wert);
  else karte.set(schluessel, [wert]);
}

/**
 * Anteil gemeinsamer Wortfolgen für jedes Paar einer Gruppe. Gezählt wird über die Folgen statt
 * über die Paare: 300 verschiedene Seiten in einem Ordner kosten so kaum mehr als 30.
 *
 * @param {Seite[]} gruppe
 * @returns {Paar[]}
 */
function paare(gruppe) {
  /** @type {Map<string, number[]>} */
  const wo = new Map();
  gruppe.forEach((s, i) => {
    for (const f of s.folgen) einsortieren(wo, f, i);
  });
  const n = gruppe.length;
  const gemeinsam = new Uint32Array(n * n);
  for (const liste of wo.values()) {
    for (let x = 0; x < liste.length; x++) {
      for (let y = x + 1; y < liste.length; y++) gemeinsam[liste[x] * n + liste[y]]++;
    }
  }
  /** @type {Paar[]} */
  const alle = [];
  for (let i = 0; i < n; i++) {
    for (let k = i + 1; k < n; k++) {
      const g = gemeinsam[i * n + k];
      alle.push({ a: gruppe[i].pfad, b: gruppe[k].pfad, anteil: g / (gruppe[i].folgen.size + gruppe[k].folgen.size - g) });
    }
  }
  return alle;
}

/** @param {string} pfad `/a/b/c/` → `['a','b','c']` */
const teile = (pfad) => pfad.split('/').filter(Boolean);

/** @param {number[]} werte */
const mittelwert = (werte) => werte.reduce((x, y) => x + y, 0) / werte.length;

/**
 * Zusammenhängende Seiten: Wer mit wem über `kanten` verbunden ist.
 * @param {{ a: string, b: string }[]} kanten
 * @returns {string[][]}
 */
function haufen(kanten) {
  /** @type {Map<string, string[]>} */
  const nachbarn = new Map();
  for (const { a, b } of kanten) {
    einsortieren(nachbarn, a, b);
    einsortieren(nachbarn, b, a);
  }
  const gesehen = new Set();
  /** @type {string[][]} */
  const ergebnis = [];
  for (const start of nachbarn.keys()) {
    if (gesehen.has(start)) continue;
    gesehen.add(start);
    const h = [start];
    for (const p of h) {
      for (const q of nachbarn.get(p) ?? []) {
        if (!gesehen.has(q)) {
          gesehen.add(q);
          h.push(q);
        }
      }
    }
    ergebnis.push(h);
  }
  return ergebnis;
}

/**
 * Nimmt die unähnlichste Seite heraus, bis der Rest im Mittel über der Schwelle liegt. So zieht
 * ein einzelnes ähnliches Paar keine Reihe eigenständiger Seiten mit hinein.
 *
 * @param {string[]} seiten
 * @param {Paar[]} alle
 */
function kern(seiten, alle) {
  const rest = new Set(seiten);
  while (rest.size >= MIN_SEITEN) {
    const innen = alle.filter((p) => rest.has(p.a) && rest.has(p.b));
    if (mittelwert(innen.map((p) => p.anteil)) >= SCHWELLE) return { seiten: [...rest], paare: innen };
    /** @type {Map<string, number[]>} */
    const jeSeite = new Map();
    for (const p of innen) {
      einsortieren(jeSeite, p.a, p.anteil);
      einsortieren(jeSeite, p.b, p.anteil);
    }
    const [raus] = [...jeSeite].map(([s, w]) => /** @type {const} */ ([s, mittelwert(w)])).reduce((x, y) => (y[1] < x[1] ? y : x));
    rest.delete(raus);
  }
  return null;
}

/** Ordner einer Serie: `/leistungen/dach/`, bei mehreren `/leistungen/…/`. @param {string[]} seiten */
function ordner(seiten) {
  const eltern = seiten.map((s) => teile(s).slice(0, -1));
  if (new Set(eltern.map((e) => e.join('/'))).size === 1) return eltern[0].length ? `/${eltern[0].join('/')}/` : '/';
  return `/${[...eltern[0].slice(0, -1), '…'].join('/')}/`;
}

/**
 * @param {{ pfad: string, html: string }[]} eingabe Seiten mit Pfad ab Wurzel (`/a/b/` oder `/a/b/index.html`)
 * @param {{ ausnahmen?: string[] }} [optionen] Pfad-Anfänge ohne führenden Schrägstrich, z. B. `['produkte/']`
 * @returns {{ geprueft: number, funde: Fund[] }}
 */
export function pruefeSchwesterseiten(eingabe, { ausnahmen = [] } = {}) {
  // Eine Vorschau ist als Ganzes auf noindex gestellt und soll trotzdem geprüft werden. Einzelne
  // noindex-Seiten einer offenen Website stehen dagegen nicht in der Suche.
  const vorschau = eingabe.every((s) => NOINDEX.test(s.html));
  /** @type {Seite[]} */
  const seiten = [];
  for (const { pfad, html } of eingabe) {
    const p = `/${pfad.replace(/^\//, '').replace(/index\.html$/, '')}`;
    if (!istZuPruefen(p.slice(1), ausnahmen) || (!vorschau && NOINDEX.test(html))) continue;
    const folgen = wortfolgen(html);
    if (folgen) seiten.push({ pfad: p, folgen });
  }

  /** @type {Map<string, Seite[]>} */
  const gruppen = new Map();
  for (const s of seiten) {
    const t = teile(s.pfad);
    if (t.length === 0) continue;
    einsortieren(gruppen, `ordner ${t.slice(0, -1).join('/')}`, s);
    if (t.length >= 2) einsortieren(gruppen, `name ${t.slice(0, -2).join('/')} ${t.at(-1)}`, s);
  }
  const verwandt = [...gruppen.values()].filter((g) => g.length >= 2).flatMap(paare);

  const serien = haufen(verwandt.filter((p) => p.anteil >= SCHWELLE)).flatMap((h) => kern(h, verwandt) ?? []);

  // Dieselben Orte unter mehreren Leistungen sind EIN Muster und bekommen eine Meldung.
  const namen = (/** @type {{ seiten: string[] }} */ s) => new Set(s.seiten.map((p) => teile(p).at(-1)));
  /** @type {{ a: string, b: string }[]} */
  const zusammen = serien.map((s) => ({ a: s.seiten[0], b: s.seiten[0] }));
  serien.forEach((s, i) => {
    for (const t of serien.slice(i + 1)) {
      const [x, y] = [namen(s), namen(t)];
      const gleich = [...x].filter((n) => y.has(n)).length;
      if (gleich * 2 >= Math.min(x.size, y.size)) zusammen.push({ a: s.seiten[0], b: t.seiten[0] });
    }
  });

  const funde = haufen(zusammen).map((h) => {
    const dabei = serien.filter((s) => h.includes(s.seiten[0]));
    const alle = dabei.flatMap((s) => s.paare).sort((x, y) => y.anteil - x.anteil);
    const pfade = dabei.flatMap((s) => s.seiten).sort();
    return {
      ort: ordner(pfade),
      seiten: pfade,
      serien: new Set(pfade.map((p) => teile(p).slice(0, -1).join('/'))).size,
      mittel: mittelwert(alle.map((p) => p.anteil)),
      von: alle[alle.length - 1].anteil,
      bis: alle[0].anteil,
      spitze: alle[0],
    };
  });
  return { geprueft: seiten.length, funde: funde.sort((x, y) => y.seiten.length - x.seiten.length) };
}

/** @param {number} anteil */
const prozent = (anteil) => Math.round(anteil * 100);

/**
 * Die Meldung zu einer Gruppe: Was ist los, woran sieht man es, was ist zu tun.
 * @param {Fund} f
 * @returns {string[]}
 */
export function meldung(f) {
  const serien = f.serien > 1 ? ` in ${f.serien} Ordnern` : '';
  return [
    `Ortsseiten-Schutz: ${f.seiten.length} fast gleiche Seiten unter ${f.ort}${serien}, im Mittel ${prozent(f.mittel)} % gemeinsame Wortfolgen (${prozent(f.von)} bis ${prozent(f.bis)} %, gemeldet ab ${prozent(SCHWELLE)} %).`,
    `  Ähnlichstes Paar: ${f.spitze.a} und ${f.spitze.b} (${prozent(f.spitze.anteil)} %).`,
    '  Solche Serien zählt Google zu den Türseiten (Spam-Richtlinien, „Doorway abuse“). Den Ortsnamen zu tauschen reicht nicht.',
    '  Was tun: je Leistung EINE gute Seite, die übrigen per 301 dorthin. Behalten nur, was Eigenes zum Ort sagt: Arbeiten dort, Ansprechpartner, Bilder, Besonderheiten.',
  ];
}
