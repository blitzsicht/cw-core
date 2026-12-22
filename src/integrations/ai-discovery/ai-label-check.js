// @ts-check
/**
 * @cw/core/integrations/ai-discovery/ai-label-check
 *
 * Trägt jede ausgelieferte Seite die Kennzeichnung für die kennzeichnungspflichtigen
 * Bilder, die auf ihr stehen? Art. 50 Abs. 4 UAbs. 1 AI Act verlangt die Offenlegung
 * dort, wo der Betrachter das Bild sieht — nicht im Repo und nicht in der Deklaration.
 *
 * ANLASS (03.09.2026). `customer-donau-profi` lieferte sechs Städtebilder aus, die als
 * `deepfake: 'ja'` deklariert waren, ohne jedes Label im DOM. Aufgefallen ist es durch
 * eine Handmessung, neun Tage nachdem eine andere Sitzung die Reparatur bereits
 * geschrieben — und nie gepusht — hatte. Kein Build hat in diesen neun Tagen etwas
 * gemeldet, weil es nichts gab, was hätte melden können.
 *
 * Dieselbe Handmessung ging zweimal daneben, und beide Fehler stehen hier als Test:
 *
 *   1. `grep -c 'ai-label'` zählte den **CSS-Block** mit, den Astro auf jede Seite
 *      bündelt. Die Startseite meldete einen Treffer, obwohl dort kein Label steht.
 *      Deshalb ist das Merkmal hier das Markup (`class="ai-label…"`), nie der
 *      Selektor.
 *   2. Ein zeilenweiser Regex auf `bild-herkunft.ts` fand bei siluri.de null Regeln —
 *      die Datei schreibt ihre Objekte mehrzeilig. Nicht geparst sah aus wie keine
 *      Pflicht. Deshalb meldet `leseHerkunftRegeln` einen Parserfehler, statt eine
 *      leere Liste zurückzugeben.
 *
 * Rechtstext: cw-recht → texte/eu/ai-act/ai-act.md, Abschnitt "## Artikel 50".
 * Bewertung:  cw-legal → 04-betroffenheit/D1-art50-ki-kennzeichnung.md.
 * Keine amtliche Fassung, keine Rechtsberatung.
 *
 * @typedef {{ herkunft: string, deepfake?: string|null, begruendung?: string, pathPrefix?: string, stem?: string }} Regel
 * @typedef {{ seite: string, bild: string }} Fundstelle
 * @typedef {{ seite: string, bild: string, stem: string, quelle: string|null }} Ueberstimmt
 * @typedef {{ pflichtig: string[], ungeklaert: string[], labels: number, fehlend: number }} SeitenBefund
 */

import { elementeAusHtml, extractCssUrls } from './html-resources.js';
import { resolveBildHerkunft, istKennzeichnungspflichtig, ueberstimmteKennzeichnung, pflichtStemRegel } from '../../utils/bildherkunft.js';

/**
 * Bilder, die auf der Seite tatsächlich gerendert werden.
 *
 * Bewusst **nicht** `extractResources()`: das ist für die CSP gebaut und muss deshalb
 * auch `<style>`-Blöcke, `<link rel=icon>` und Preloads erfassen. Für diese Frage wäre
 * das falsch — Astro bündelt das CSS **jeder importierten** Komponente in die Seite,
 * auch wenn sie dort nie rendert. Ein `background-image` aus einem solchen Block wäre
 * eine Fundstelle ohne Betrachter, und die Pflicht knüpft am Betrachter an.
 *
 * Erfasst wird darum nur, was am Element hängt: `src`/`srcset` von `<img>` und
 * `<source>`, das `data-src` einer `<source>` in `<video>`/`<audio>` (HeroVideo setzt die
 * Quelle erst per Skript, blitzsicht-ops#1476), das `poster` eines `<video>`, und `url()`
 * aus einem `style`-Attribut.
 * `<meta property="og:image">` bleibt außen vor — das generierte Vorschaubild trägt
 * sein Badge in den Pixeln (`src/og/ai-label.mjs`), ein DOM-Label gibt es dort nicht.
 *
 * @param {string} html
 * @returns {string[]} URLs in Reihenfolge des Vorkommens, Duplikate entfernt
 */
export function bilderAusHtml(html) {
  /** @type {string[]} */
  const out = [];
  const nimm = (/** @type {string|undefined} */ u) => {
    if (!u) return;
    const t = u.trim();
    if (!t || /^(#|data:|mailto:|tel:|javascript:|about:)/i.test(t)) return;
    if (!out.includes(t)) out.push(t);
  };

  // Gelesen wird der Baum wie in der CSP-Prüfung (`elementeAusHtml`), nicht per Regex: ein `>`
  // im Attributwert schnitt das Tag ab, und das KI-Bild fiel samt Pflicht heraus (Review von
  // #292, Befund 1). Bilder in `<noscript>` und `<template>` zählen, in Kommentaren und
  // Script-Strings nicht — die zeigen niemandem etwas.
  for (const { tag, attrs, inMedia } of elementeAusHtml(html)) {

    if (tag === 'img' || tag === 'source') {
      nimm(attrs.src);
      for (const u of (attrs.srcset || '').split(',')) nimm(u.trim().split(/\s+/)[0]);
      // Erst das Skript macht daraus `src`: ohne diese Zeile fiele das Video still heraus.
      if (tag === 'source' && inMedia) nimm(attrs['data-src']);
    } else if (tag === 'video') {
      nimm(attrs.poster);
    }

    // Inline-Style hängt am Element und wird deshalb wirklich gezeigt — anders als ein
    // gebündelter <style>-Block.
    if (attrs.style) for (const r of extractCssUrls(attrs.style, '')) nimm(r.url);
  }
  return out;
}

/**
 * Wie viele Kennzeichnungen stehen im **Markup** dieser Seite?
 *
 * Gemessen wird am `class`-Attribut — das gibt es nur im Markup. Der Selektor
 * `.ai-label` im gebündelten CSS trifft damit nicht, und genau daran ist die erste
 * Handmessung vom 03.09.2026 gescheitert (die Startseite meldete ein Label, wo keines
 * steht).
 *
 * ## Die Zähleinheiten — erhoben, nicht abgeleitet
 *
 * Das Merkmal ging zweimal daneben, beide Male, weil es aus einem Beispiel abgeleitet
 * war statt aus einer Erhebung: erst traf es zu viel (den CSS-Block), dann zu wenig
 * (`ai-label-md` fiel durch, siluri.de meldete 7 Lücken, die es nicht gab). Deshalb hier
 * die vollständige Liste, erhoben über sieben Live-Seiten und beide Repos:
 *
 * | Klasse | Rolle | zählt |
 * |---|---|---|
 * | `ai-label` | Komponente `AiLabel.astro` | **ja** |
 * | `ai-label-md` | Markdown-Plugin (`rehype-ki-kennzeichnung`, heute nur siluri.de) | **ja** |
 * | `ai-label-am-bild` | Positionierungshülle, umschließt `ai-label` | nein |
 * | `ai-label__icon`, `ai-label--hell/dunkel/deckend` | BEM-Kinder und Modifier | nein |
 *
 * Die Markdown-Form setzt nur Text, kein EU-Symbol — das ist kein Kompromiss an der
 * Norm: die EU-SVG enthält null `<text>`-Elemente und ist deshalb `aria-hidden`, der
 * Text trägt die Aussage. Abs. 5 ist damit erfüllt (siehe Kopf von `AiLabel.astro`).
 *
 * **Wer eine dritte Form baut, trägt sie hier ein.** Bis dahin meldet
 * `unbekannteLabelFormen()` sie, statt sie stillschweigend zu übergehen — ein neues
 * Format soll auffallen und nicht als Falschbefund erscheinen.
 *
 * @param {string} html
 * @returns {number}
 */
export function zaehleLabels(html) {
  return (html.match(/class="(?:[^"]*\s)?ai-label(?:-md)?(?:\s[^"]*)?"/g) || []).length;
}

/**
 * `ai-label-*`-Klassen im HTML, die weder Zähleinheit noch bekannte Hülle oder
 * BEM-Kind sind.
 *
 * Das ist der Schutz gegen den nächsten Fall der Sorte, die diese Datei zweimal
 * getroffen hat: eine neue Kennzeichnungsform, die niemand hier einträgt, würde
 * andernfalls als fehlende Kennzeichnung gemeldet — und der Guard bräche einen Build ab,
 * auf dessen Seiten die Kennzeichnung sehr wohl steht.
 *
 * @param {string} html
 * @returns {string[]} Klassennamen, alphabetisch, ohne Dubletten
 */
export function unbekannteLabelFormen(html) {
  const bekannt = /^ai-label(?:-md|-am-bild|__[a-z-]+|--[a-z-]+)?$/;
  const gefunden = new Set();
  for (const m of html.matchAll(/class="([^"]*\bai-label[^"]*)"/g)) {
    for (const klasse of m[1].split(/\s+/)) {
      if (klasse.startsWith('ai-label') && !bekannt.test(klasse)) gefunden.add(klasse);
    }
  }
  return [...gefunden].sort();
}

/**
 * Eine Seite gegen die Deklaration halten.
 *
 * **Bekannte Grenze:** verglichen werden Zählwerte je Seite, nicht Label ↔ Bild. Drei
 * pflichtige Bilder und drei Labels gelten als erfüllt, auch wenn theoretisch das
 * falsche beschriftet wäre. Das findet jede heutige Lücke; die Zuordnung wäre eine
 * DOM-Analyse und ist bewusst nicht Teil dieser Fassung. Es steht hier, damit es
 * niemand für mehr hält, als es ist.
 *
 * @param {string} html
 * @param {Regel[]} regeln aus `leseHerkunftRegeln`
 * @param {{ eigenerHost?: string }} [opt] `eigenerHost` trennt eigene absolute URLs von
 *   fremden. Ohne die Angabe gilt jede absolute URL als eigene und wird geprüft — das
 *   ist die konservative Richtung: lieber eine Zeile zu viel als eine Pflicht übersehen.
 * @returns {SeitenBefund}
 */
export function pruefeSeiteAufKennzeichnung(html, regeln, opt = {}) {
  const data = { bildHerkunft: regeln };
  /** @type {string[]} */
  const pflichtig = [];
  /** @type {string[]} */
  const ungeklaert = [];

  // Ein `srcset` liefert dasselbe Motiv in mehreren Breiten und Formaten
  // (`/_astro/hero.CC6UVEsO_1ICG0w.avif`, `…_ZXkuIg.webp`, …). Das ist EINE Bildfläche
  // und braucht EIN Label — ungezählt gemeldet ergäbe ein Hero mit sechs Varianten
  // sechs „fehlende" Kennzeichnungen. Beim ersten Flottenlauf am 03.09.2026 kam so
  // für steller und mika je 6 statt 1 heraus.
  //
  // Gezählt wird deshalb je Motiv-Schlüssel, aufgelöst aber jeder Pfad: Astro legt alle
  // Assets flach nach `_astro/`, und ohne erkennbaren Quellhash (`motivSchluessel`) teilen
  // sich zwei verschiedene Quellbilder mit gleichem Stem dort den Schlüssel. Wurde vor der Auflösung dedupliziert, entschied das zuerst
  // gesehene für beide — ein per Datei-Regel ausgenommenes Motiv vorn nahm dem pflichtigen
  // dahinter still das Label (Review von #290, Befund 1). Je Schlüssel gilt das schärfste
  // Ergebnis: pflichtig vor ungeklärt vor nichts.
  /** @type {Map<string, { pflichtig: string|null, ungeklaert: string|null }>} */
  const motive = new Map();
  /** @type {Set<string>} */
  const aufgeloest = new Set();

  for (const u of bilderAusHtml(html)) {
    if (istWerkzeugbild(u, opt.eigenerHost)) continue;
    const pfad = pfadOhneHost(u);
    if (aufgeloest.has(pfad)) continue;
    aufgeloest.add(pfad);
    const schluessel = motivSchluessel(pfad);
    const m = motive.get(schluessel) ?? { pflichtig: null, ungeklaert: null };
    motive.set(schluessel, m);

    const e = resolveBildHerkunft(data, pfad);
    if (istKennzeichnungspflichtig(e)) m.pflichtig ??= u;
    // `problem === null` heisst laut bildherkunft.js: es ist nichts zu tun. Alles
    // andere ist ein eigener Befund und darf nicht als „nicht pflichtig" durchgehen.
    // Eine Regel mit `deepfake: 'ja'` OHNE Begründung faellt hier herein — sie ist
    // ungueltig und damit unsichtbar fuer die Pflichtpruefung. Wer das nicht meldet,
    // baut einen Waechter, der bei kaputter Deklaration schweigt.
    else if (e.problem) m.ungeklaert ??= u;
  }
  for (const m of motive.values()) {
    if (m.pflichtig) pflichtig.push(m.pflichtig);
    else if (m.ungeklaert) ungeklaert.push(m.ungeklaert);
  }

  const labels = zaehleLabels(html);
  return { pflichtig, ungeklaert, labels, fehlend: Math.max(0, pflichtig.length - labels) };
}

/**
 * Astro-Assetname `<stem>.<hash8>[_<variante>].<ext>`: Der 8-stellige Hash steht für die
 * Quelldatei, die Variante (`_1ICG0w`) für Breite und Format. Der Hash darf `_` und `-`
 * enthalten (`schritt-montage.B_JdoIya.webp` ist eine Quelle ohne Variante), deshalb wird
 * nicht am letzten `_` geschnitten — das ergab in der Flotte 14 Scheinpaare in 7 Repos.
 * Gemessen an 1149 `_astro`-Bildern aus 17 dist-Ordnern: alle passen (985 mit, 164 ohne
 * Variante).
 */
const ASTRO_ASSET_RE = /^(.+)\.([A-Za-z0-9_-]{8})(?:_[A-Za-z0-9]+)?\.[a-z0-9]+$/;

/**
 * Schlüssel, unter dem zwei URLs dasselbe Motiv meinen: Verzeichnis plus Stem plus
 * Quellhash. Damit fallen die Varianten einer Quelle zusammen (srcset: eine Bildfläche, ein
 * Label), zwei Quellen mit gleichem Stem aber nicht — Astro legt alle Assets flach nach
 * `_astro/`, und `hero.CC6UVEsO…` und `hero.Dq3xK9Lm…` sind zwei Motive mit zwei Labels.
 * Bis zum Review von #291 schnitt der Schlüssel am ersten Punkt und warf den Hash weg.
 *
 * Ohne Astro-Muster (`public/`-Bilder) gilt die alte Regel: Dateiname bis zum ersten Punkt.
 * Das Muster gilt nur unter `_astro/`: `public/hero.original.webp` hat ein Segment mit 8 Zeichen,
 * aber keinen Quellhash, und `hero.mobile.webp` daneben fiele auf die alte Regel (Review r35).
 * Ein umkonfiguriertes `build.assets` fällt damit auf die alte Regel zurück (Stand vor #295).
 *
 * Verzeichnis bewusst mit drin: `resolveBildHerkunft` löst über den blossen Stem auf,
 * was für die Zuordnung einer Regel richtig ist — zum Zählen wäre es zu grob, weil
 * `/a/hero.webp` und `/b/hero.webp` zwei Motive sind.
 *
 * @param {string} pfad
 * @returns {string}
 */
function motivSchluessel(pfad) {
  const teile = pfad.split('/');
  const name = teile.pop() ?? '';
  const astro = teile.includes('_astro') ? ASTRO_ASSET_RE.exec(name) : null;
  const motiv = astro ? `${astro[1]}.${astro[2]}` : name.split('.')[0];
  return `${teile.join('/')}/${motiv}`;
}

/**
 * Bilder, die nicht Gegenstand der Deklaration sein können.
 *
 * Zwei Sorten, beide beim ersten Sweep als „ungeklärt" aufgeschlagen und beide
 * Rauschen: das EU-Badge selbst (es IST die Kennzeichnung, kein Motiv) und Bilder
 * fremder Hosts. Letztere kann eine pfadbasierte Deklaration gar nicht erfassen — bei
 * donau-profi sind es die Status-Badges von `status.blitzsicht.com`.
 *
 * **Das ist keine Aussage darüber, dass Fremdbilder unbedenklich wären.** Ein von
 * anderswo eingebundenes KI-Bild löst dieselbe Pflicht aus; es ist nur mit diesem
 * Werkzeug nicht entscheidbar, und eine Zeile, die bei jedem Lauf erscheint, ohne je
 * eine Handlung auszulösen, macht die echten Fälle unsichtbar.
 *
 * @param {string} u
 * @param {string} [eigenerHost]
 * @returns {boolean}
 */
function istWerkzeugbild(u, eigenerHost) {
  if (/\/ai-(generated|modified)-(black|white)/.test(u)) return true;
  // SVG: Logos, Icons, Diagramme. Art. 3 Nr. 60 verlangt, dass der Inhalt wirklichen
  // Personen oder Orten ÄHNELT und als echt erschiene — eine Vektorgrafik tut das nicht.
  // `heroFoto()` in og-pages.js zieht dieselbe Grenze. Ohne sie besteht der
  // ungeklaert-Wert fast nur aus Logos: bei blitzsicht 83 Zeilen, davon 82 Vektorlogos.
  if (/\.svg(\?|#|$)/i.test(u)) return true;
  const m = /^[a-z][a-z0-9+.-]*:\/\/([^/]+)/i.exec(u);
  if (!m) return false;
  // Ohne bekannte eigene Domain nicht raten: die absolute URL wird geprüft.
  if (!eigenerHost) return false;
  return m[1].toLowerCase().replace(/^www\./, '') !== eigenerHost.toLowerCase().replace(/^www\./, '');
}

/**
 * Host und Query von einer URL abziehen — `resolveBildHerkunft` erwartet einen
 * dist-relativen Pfad. Absolute Fremd-URLs (anderer Host) sind keine eigenen Bilder und
 * fallen über die fehlende Deklaration ohnehin heraus.
 * @param {string} u
 * @returns {string}
 */
function pfadOhneHost(u) {
  return u.replace(/^[a-z][a-z0-9+.-]*:\/\/[^/]+/i, '').split(/[?#]/)[0];
}

/**
 * Regeln aus dem Quelltext einer `bild-herkunft.ts` lesen.
 *
 * Zwei Schreibweisen sind in der Flotte im Umlauf: einzeilige Objekte (erzeugt von
 * `scripts/bildherkunft-uebernehmen.mjs`) und mehrzeilige (siluri.de, von Hand
 * gepflegt). Ein zeilenweiser Regex sieht nur die erste Sorte — deshalb wird hier über
 * Klammerbalance zerlegt.
 *
 * @param {string} quelltext
 * @returns {{ regeln: Regel[], problem: string|null }}
 */
export function leseHerkunftRegeln(quelltext) {
  // Gesucht ist die DEKLARATION, nicht jede Erwähnung des Namens: `customer-preshot`
  // nennt `bildHerkunft` in einem Kopfkommentar und definiert den Regeltyp lokal in
  // derselben Datei. Ein Suchbegriff ohne `const` traf den Kommentar, lief von dort auf
  // das nächste `=` im Interface und zerlegte anschließend eine Typdefinition — Ergebnis:
  // null Regeln bei einer Datei mit vier deklarierten Bildern.
  //
  // Und das `[` NACH dem Gleichheitszeichen: wer beim Bezeichner zu suchen anfängt,
  // greift die Klammer im Typ (`BildHerkunftRegel[]`) und zerlegt ins Leere.
  const gleich = quelltext.search(/\b(?:const|let|var)\s+bildHerkunft\b[^=]*=/);
  const start = gleich === -1 ? -1 : quelltext.indexOf('[', quelltext.indexOf('=', gleich));
  /** @type {Regel[]} */
  const regeln = [];

  if (start > 0) {
    let tiefe = 0;
    let von = -1;
    for (let i = start; i < quelltext.length; i++) {
      const c = quelltext[i];
      if (c === '{') {
        if (tiefe === 0) von = i;
        tiefe++;
      } else if (c === '}') {
        tiefe--;
        if (tiefe === 0 && von > -1) {
          const regel = leseObjekt(quelltext.slice(von, i + 1));
          if (regel) regeln.push(regel);
          von = -1;
        }
      } else if (c === ']' && tiefe === 0) {
        break;
      }
    }
  }

  // Eine Datei, die `deepfake` schreibt, aber aus der nichts fällt, ist ein
  // Parserfehler — kein leeres Ergebnis. Ohne diese Zeile hätte die Messung vom
  // 03.09.2026 für siluri.de weiterhin „0 pflichtige Bilder" gemeldet statt 66.
  const problem =
    regeln.length === 0 && /\bdeepfake\s*:/.test(quelltext)
      ? 'Quelltext enthält deepfake-Angaben, aber es konnte keine Regel gelesen werden — Format geändert?'
      : null;

  return { regeln, problem };
}

/**
 * Felder eines einzelnen Regel-Objekts.
 *
 * **`begruendung` gehört dazu, auch wenn sie wie Beiwerk aussieht.** Eine Regel mit
 * `deepfake: 'ja'` ohne Begründung erklärt `resolveBildHerkunft` für ungültig — das Bild
 * fiele dann auf `ungeklaert` und begründete keine Pflicht mehr. Ein Parser, der sie
 * wegwirft, macht also aus jeder pflichtigen Fundstelle eine ungeklärte. Genau das ist
 * beim ersten Sweep am 03.09.2026 passiert: donau-profi meldete „0 pflichtige Bilder"
 * auf Seiten, die sechs davon tragen.
 *
 * @param {string} text
 * @returns {Regel|null}
 */
function leseObjekt(text) {
  const feld = (/** @type {string} */ name) => {
    const m = new RegExp(`\\b${name}\\s*:\\s*'((?:[^'\\\\]|\\\\.)*)'`).exec(text);
    return m ? m[1].replace(/\\'/g, "'").replace(/\\\\/g, '\\') : undefined;
  };
  const herkunft = feld('herkunft');
  if (!herkunft) return null;
  const pathPrefix = feld('pathPrefix');
  const stem = feld('stem');
  if (!pathPrefix && !stem) return null;
  const begruendung = feld('begruendung');
  return {
    herkunft,
    deepfake: feld('deepfake') ?? null,
    ...(begruendung ? { begruendung } : {}),
    ...(pathPrefix ? { pathPrefix } : {}),
    ...(stem ? { stem } : {}),
  };
}

/**
 * Alle Seiten eines Builds prüfen.
 * @param {{ seite: string, html: string }[]} seiten
 * @param {Regel[]} regeln
 * @param {{ eigenerHost?: string }} [opt]
 * @returns {Fundstelle[]} je fehlender Kennzeichnung ein Eintrag
 */
export function checkAiLabels(seiten, regeln, opt = {}) {
  /** @type {Fundstelle[]} */
  const out = [];
  for (const { seite, html } of seiten) {
    const b = pruefeSeiteAufKennzeichnung(html, regeln, opt);
    // Welche Bilder fehlen, ist bei einem Zählvergleich nicht entscheidbar — gemeldet
    // werden deshalb die letzten n der pflichtigen, damit die Meldung Namen trägt
    // statt nur eine Zahl.
    for (const bild of b.pflichtig.slice(b.pflichtig.length - b.fehlend)) out.push({ seite, bild });
  }
  return out;
}

/**
 * Ausgelieferte Bilder, deren Kennzeichnungspflicht eine andere Regel still überstimmt
 * (`ueberstimmteKennzeichnung`): eine Stem-Regel erklärt das Motiv als KI-Deepfake, ein
 * Verzeichnis-Präfix nimmt sie ihm. Je Motiv eine Zeile, an der ersten Seite, die es zeigt.
 *
 * Anlass (cw-core#280 Punkt 1, Review von #288): Der Export-Lauf prüfte das nur an den
 * Dateien, die beim Lauf auf der Platte lagen. Ein später eingebautes Bild unter einem
 * überstimmenden Präfix bekam kein Label, und `checkAiLabels` sah keine Pflicht.
 *
 * @param {{ seite: string, html: string }[]} seiten
 * @param {Regel[]} regeln
 * @param {{ eigenerHost?: string }} [opt]
 * @returns {{ befunde: Ueberstimmt[], geprueft: number }} `geprueft` = Motiv-Schlüssel mit
 *   gültiger pflichtiger Stem-Regel (`pflichtStemRegel`), damit „keiner überstimmt“ bei null
 *   geprüften Motiven nicht als Ergebnis gilt. Zwei Quellbilder mit gleichem Stem in
 *   `_astro/` zählen seit dem Review von #291 getrennt (Quellhash im Schlüssel); ohne
 *   Astro-Hash (kurze oder fehlende Hashes) bleibt die Zahl eine Untergrenze.
 */
export function checkUeberstimmt(seiten, regeln, opt = {}) {
  const data = { bildHerkunft: regeln };
  /** @type {Ueberstimmt[]} */
  const befunde = [];
  // Geprüft wird jeder Pfad, gemeldet und gezählt je Motiv-Schlüssel. Vorher wurde vor der
  // Prüfung je Schlüssel dedupliziert; in `_astro/` teilen sich zwei Quellbilder mit gleichem
  // Stem den Schlüssel, und ein ausgenommenes erstes ließ das überstimmte zweite ungeprüft
  // (Review von #290, Befund 1).
  /** @type {Set<string>} */
  const geprueftePfade = new Set();
  /** @type {Set<string>} */
  const pflichtMotive = new Set();
  /** @type {Set<string>} */
  const gemeldeteMotive = new Set();
  for (const { seite, html } of seiten) {
    for (const u of bilderAusHtml(html)) {
      if (istWerkzeugbild(u, opt.eigenerHost)) continue;
      const pfad = pfadOhneHost(u);
      if (geprueftePfade.has(pfad)) continue;
      geprueftePfade.add(pfad);
      const schluessel = motivSchluessel(pfad);
      const stem = (pfad.split('/').pop() ?? '').split('.')[0];
      if (pflichtStemRegel(regeln, stem)) pflichtMotive.add(schluessel);
      if (gemeldeteMotive.has(schluessel)) continue;
      const ue = ueberstimmteKennzeichnung(data, pfad);
      if (!ue) continue;
      gemeldeteMotive.add(schluessel);
      befunde.push({ seite, bild: u, ...ue });
    }
  }
  return { befunde, geprueft: pflichtMotive.size };
}
