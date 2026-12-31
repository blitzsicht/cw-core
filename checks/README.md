# checks/ — die Flotten-Guards

Sechs Prüfungen, die in **jedem** Customer-Repo gegen den frisch gebauten Build laufen:

| Spec | Prüft | Bricht ab bei |
|---|---|---|
| `mobile-audit.spec.ts` | horizontaler Überstand, Bilder breiter als der Viewport, Touch-Ziele | Überstand, zu breite Bilder |
| `layout-audit.spec.ts` | weiße Ränder: Vollbreiten-Element endet einseitig vor dem Rand, Karte mit ungefärbtem Rest (390/768/1440 px) | jedem Befund |
| `a11y-audit.spec.ts` | axe-core, WCAG 2.0/2.1/2.2 A + AA | `critical`- und `serious`-Verstößen |
| `layout-regeln.spec.ts` | Gestaltungsregeln: Text schmaler als sein Container, abweichende Abschnitts-H2, nicht gefüllte Kachelreihe, Figur ohne Abstand (390/768/1440 px) | nichts (meldend); mit `.github/layout-regeln-blocking` jedem Befund |
| `gestaltung-regeln.spec.ts` | Karte, Kartentitel, Knopf, Abschnitt gegen die cw-core-Maße, Überfahren mit echter Maus, Breadcrumb (390/768/1440 px) | nichts (meldend); mit `.github/gestaltung-regeln-blocking` jedem Befund |
| `klick-zaehlung.spec.ts` | Zählung: genau ein Seitenaufruf, je Klick auf Telefon, Mail, WhatsApp, PDF und fremde Seiten genau eine Meldung, alle an `/api/event` (390 px) | jedem Befund |

## layout-audit — was man nur sieht

Anlass: customer-haarwerk-neutraubling, 11.09.2026. Zwei weiße Ränder, beide vom Operator per
Screenshot gefunden, keiner von einem Guard. (1) Das Hero-Bild endete rechts vor dem Rand:
`aspect-ratio: 21/9` + `max-height` ohne `width`, am Höhendeckel rechnet der Browser die Breite
zurück, sichtbar ab ~1195 px. (2) Eine Kachel hatte unten einen ungefärbten Streifen: Das Grid
dehnte sie auf die Höhe der Nachbarin, die Farbe saß nur auf dem inneren Textblock. Kein
Überstand, kein zu breites Bild, kein a11y-Verstoß — die bestehenden Checks sahen beides nicht.

Die Messlogik steht in `layout-befunde.mjs`, getrennt von der Spec, damit sie auch ohne den
Test-Runner geprüft werden kann (lokal hängt der Runner unter Node 26, die Library läuft).
Jeder Lauf beginnt mit einer **Positivkontrolle** (`KAPUTT` muss anschlagen, `HEIL` muss
schweigen), in jedem Projekt. Eine Prüfung, die nie rot werden kann, wäre sonst nicht von einer
zu unterscheiden, die funktioniert.

Grenzen, bewusst — beide Regeln melden nur **leere** Flächen:
- Die Lücke zählt nur, wenn in ihr nichts steht (Treffer = Sektion oder Vorfahr). Split-Layouts
  mit Text neben dem Bild fallen nicht darunter.
- Der Kartenrest zählt nur, wenn im ungefärbten Streifen weder Text noch ein Medium steht, und die
  Karte muss zu ≥ 60 % bemalt sein. Nachgeschärft nach der ersten Flotten-Stichprobe
  (11.09.2026, 13 Live-Kunden, 471 Messungen): Ohne die Leer-Bedingung meldete die Regel
  blitzsicht.com/blog (Titel unter dem Bild) und steller-sanierungen.com/kontakt (Überschrift über
  dem Formular) — beide gestaltet, nicht kaputt. Die Gegenprobe gegen den alten Haarwerk-Stand
  blieb danach rot (Hero 245 px, Kachel 105 px).

Alle drei holen ihre Seitenliste aus `sitemap-0.xml` des Builds (`seiten.ts`) — **nicht** aus einer
gepflegten Liste. Der Anlass steht in `seiten.ts`: am 27.08.2026 sah die damals fest verdrahtete
Liste sieben von 49 Seiten, und `/forschung` — das an dem Tag nachweislich mobil brach — war
nicht dabei. Ein Guard, der die Hälfte nicht ansieht, ist kein Nachweis.

## Härtegrad: mobil hart, a11y meldend — mit Schalter

`mobile-audit` blockt immer. Horizontaler Überstand und Bilder breiter als der Viewport sind
sichtbare Defekte auf dem Gerät, mit dem die meisten Besucher kommen.

`a11y-audit` meldet per Default nur. Das ist gemessen, nicht vermutet: am 28.08.2026 wurden
alle 23 Kundenrepos gebaut und geprüft — a11y war in 19 von 22 rot, mit `color-contrast` als
dominierender Ursache (bei digital-direkt 150 von 158 Befunden). Ein Check, der am Rollout-Tag
flächig rot steht, wird weggeklickt; genau so ist der Vorgänger-Guard gestorben.

Drei Repos waren dabei schon vollständig grün (`donau-profi`, `pferdesport-silberhorn`,
`weinkontor-sinzing`). Die Prüfung unterscheidet also — sie ist nicht einfach überall rot.

**Ein Repo, das seinen Rückstand abgearbeitet hat, stellt a11y hart:** Datei
`.github/a11y-blocking` im Kundenrepo anlegen. Der Schalter liegt damit dort, versioniert und
begründbar, statt als Sonderfassung der Vorlage, die der nächste Rollout überschreiben würde.
Löschen macht die Prüfung wieder meldend.

## Warum die Specs hier liegen und nicht in cw-visual-tests

`cw-visual-tests` ist **privat**. Ein Workflow in einem Kundenrepo bräuchte zum Auschecken einen
Deploy-Key als Repo-Secret — bei 23 Repos also 23 Geheimnis-Stellen und 23 Ausfallmöglichkeiten.
Genau so eine fiel vom 03. bis 07.08.2026 still aus (abgelaufenes PAT) und noch einmal ab dem
25.08.2026 (Org-Umzug, Deploy-Key-Autorisierung folgt dem GitHub-Redirect nicht).

`cw-core` ist **public**: `actions/checkout` holt es ohne Schlüssel. Org-Secrets wären die
Alternative gewesen, scheiden aber aus — die Organisation liegt auf dem Free-Plan, und der
kennt keine Org-Secrets für private Repos.

In `cw-visual-tests` bleibt das A/B-Gate (`visual.spec.ts`, `visual-ab.yml`): dieselbe
Kundenseite zweimal bauen, alter Core gegen Kandidat, und diffen. Das braucht Snapshots und
gehört nicht hierher.

## Eigene package.json

Absicht. Die Wurzel von cw-core zieht astro, sharp, satori und exiftool-vendored — das in jedem
CI-Lauf von 23 Repos zu installieren wäre Verschwendung. Hier sind es vier Pakete (Playwright, axe, serve, pngjs).

`checks/` steht **nicht** in den `exports` von `cw-core/package.json`. Kundenrepos installieren
cw-core als `dependency`; deren devDependencies löst pnpm gar nicht erst auf. Der Guard kostet
eine Kunden-Installation also nichts.

## klick-zaehlung — zählt die Seite richtig?

Anlass 30.12.2026 (blitzsicht-ops#1612): Vier von 18 Kundenseiten zählten falsch, und man sah es ihnen nicht an.

| Fehler | Meldung |
|---|---|
| zweiter `plausible.init()` oder fehlendes `plausibleEndpoint` | `Meldungen gehen an … statt an /api/event` |
| eigener Klick-Zähler neben dem aus cw-core | `Telefon: 2 Meldungen je Klick` |
| eigenes Layout ohne Klick-Zähler | `E-Mail: 0 Meldungen je Klick` |
| Zählskript fehlt auf einer Seite | `Das Zählskript startet nicht` |
| Weiterleitung fehlt in `vercel.json` | `vercel.json leitet nicht weiter: …` |
| Handler hält den Klick mit `stopPropagation()` auf | `fremde Seite: 0 Meldungen je Klick` |

Die Prüfung klickt die Links im Build wirklich an und liest mit, was das Zählskript daraus senden würde. **Gesendet wird
nichts.** Das echte Skript liegt in `zaehlskript/` bei (MIT-Lizenz, Änderungen im Dateikopf), weil `/js/script.js` erst auf
Vercel weitergeleitet wird. Welche der zwei Fassungen gilt, sagt das Ziel in `vercel.json`.

**Ausnahmen:** Teilen-Links (`data-referral-share`) werden nicht geklickt. `CTA Click` und `Nav Click` dürfen zusätzlich
kommen. Eigene Namen sind erlaubt, solange der Wortstamm passt („Telefon Klick“), Liste in `ARTEN`. Ein PDF auf fremder
Domain darf auch als ausgehender Link zählen. Eine Website ganz ohne Zählung wird mit einer Warnung übersprungen.

**Klicks absichtlich nicht zählen:** `trackingMode: 'none'` allein bleibt rot, denn so steht auch eine Website, die selbst
zählt (siluri.de), und deren Ausfall soll auffallen. Ist es gewollt, die leere Datei `.github/klicks-ungezaehlt` im
Kundenrepo anlegen. Sie erlaubt 0 Meldungen je Klick, nie zwei, und wirkt nur auf Seiten mit `'none'`.

**Neues Kundenrepo:** Die Vorlage nennt das Zählskript schon, die Weiterleitungen legt erst `onboard-site` an. Solange die
Vorschau-Sperre steht (`X-Robots-Tag: noindex` für alle Seiten), ist das eine Warnung. Ohne Sperre ist es rot.

**Welche Seiten:** alle aus der Sitemap, dazu jede gebaute Seite, die das Zählskript lädt (Dankeseite, Impressum). Seiten
ohne Zählskript außerhalb der Sitemap nennt der Lauf als Hinweis, rot werden sie nicht.

**Skriptfassungen:** Beigelegt sind `pa-….js` und `script.file-downloads.outbound-links.js`. Zeigt die Weiterleitung auf eine
andere, zählt deren Skript selbst anders. Der Lauf meldet dann `NICHT GEPRÜFT` als Warnung, statt mit der falschen zu messen.

**Grenzen:** Höchstens 10 Links je Art und Seite, eine Kappung steht im Bericht. Ob Plausible die Meldung annimmt, ob das
Ziel dort angelegt ist und ob die CSP `/api/event` erlaubt, sieht nur eine Messung an der Live-Seite. Formulare,
Scrolltiefe und Verweildauer prüft sie nicht.

```bash
pnpm test:klicks-logik                         # Messlogik: jeder belegte Fehler wird gemeldet, heile Seiten nicht
DIST_DIR=<kundenrepo>/dist pnpm test:klicks    # gegen einen Build
```

Neue Skriptfassung bei Plausible: Datei von der Live-Seite holen, dieselben Änderungen wie im Dateikopf, Logiktest fahren.

## gestaltung-regeln — sehen die Bausteine überall gleich aus? (meldend)

Anlass 23.12.2026: Kundenseiten wirken uneinheitlich, obwohl sie dieselben Bausteine nutzen. Rund sieben von zehn Karten
kamen aus cw-core, und dort brachte jeder Block eigene Maße mit.

| Befundtyp | Meldet |
|---|---|
| `karte`, `kartentitel`, `knopf`, `abschnitt` | Maß weicht vom Token ab (`--ecke`, `--karte-innen`, `--h3-size`, `--knopf-ecke`, `--abschnitt`) |
| `token` | ein festes Token ist auf der Site überschrieben |
| `hover` | nicht anklickbare Karte reagiert, oder anklickbare bewegt sich bzw. zeigt nicht Rand und Schatten |
| `ohne-breadcrumb`, `eltern-nur-anker`, `eltern-fehlt`, `unbegruendet-flach` | Seite ist im Breadcrumb falsch oder gar nicht eingeordnet |

**Fehlen die Tokens** (cw-core vor 1.0), steht `NICHT GEPRÜFT` in der Meldung, und der Vergleich läuft nur gegen die häufigste
Bauart der Seite. Eine Seite, die überall gleich falsch ist, fällt dann nicht auf. Im Modus hart bricht das den Lauf.

**Ausnahmen:** `data-gestaltung="<grund>"`, `data-hover="<grund>"`, `data-knopf="chip"`. Ein leerer Grund zählt nicht.

**Grenzen:** Karte heißt Kind eines Rasters oder einer Zeile, 150 bis 760 px breit, mit eigener Fläche, Rand oder Schatten.
Eine einzelne Karte außerhalb eines Rasters sieht die Regel nicht. Je Seite werden höchstens 12 Kartenbauarten überfahren.

```bash
pnpm test:gestaltung-logik                            # Messlogik: jeder Fehler wird gemeldet, keine Ausnahme
DIST_DIR=<kundenrepo>/dist pnpm test:gestaltung       # gegen einen Build
node flotte-gestaltung.mjs --registry --out <ordner>  # Bestand aller Live-Seiten; Ausgabe nennt Kunden, nicht hier ablegen
```

In cw-core selbst liest `scripts/gestaltung-bausteine.mjs` (in `pnpm test`) jeden Block. `scripts/gestaltung-bestand.json`
hält die heutigen eigenen Maße fest: Neue sind rot, entfernte werden mit `--senken` nachgezogen. Ziel ist eine leere Liste.

## layout-regeln — Gestaltung, die man nur sieht (meldend)

Anlass 09.12.2026, blitzsicht.com: Der Operator fand per Augenschein auf sechs Seiten dasselbe — Fließtext
unter einer ganzbreiten Überschrift steht nur in halber Breite (`max-width: 60ch`, 620 von 1104 px),
Kennzahlkarten füllen die Zeile nicht (`max-width: 48rem`), ein Diagramm klebt an der Karte darunter, die
H2-Größe driftet von Seite zu Seite. Nichts läuft über, nichts ist kaputt, kein anderer Guard sieht es.

| Befundtyp | Meldet | Typische Ursache |
|---|---|---|
| `text-schmaler-als-container` | Element in `<main>` mit eigener px-`max-width`, das an ihr ansteht und deshalb schmaler ist als sein Elternelement (seit v0.201.0; bis v0.200.0 `lead-halbbreit`: Absatz unter 65 %) | `max-width: 60ch`/`42rem`/`max-w-2xl` an Text, auch zentriert |
| `h2-groesse` | Abschnitts-H2 (ab 28 px), die von der häufigsten H2-Größe der Seite um mehr als 1 px abweicht | eigene `font-size`-Regel statt `var(--h2-size)` |
| `kachelreihe-nicht-gefuellt` | Raster aus 2–6 Kindern, linksbündig, schmaler als 85 % der Elternbreite | `max-width` am Raster |
| `figure-ohne-abstand` | `<figure>` mit weniger als 24 px Abstand zum nächsten Geschwister | `margin: 2rem 0 0` ohne Abstand nach unten |

**Ausnahmen** (je mit einem Testfall, der nicht melden darf). Textbreite: Medien und Formularfelder,
`[data-zeilenlaenge]` am Element oder Vorfahren (bewusst, Grund im Quelltext), Grenzen in
Seitencontainer-Größe (ab 1100 px bzw. ab der breitesten `.container`-Grenze), Reihen-Raster (dafür ist
die Kachelreihe zuständig), Bildblöcke, Elemente ohne Text, eine Grenze aus einem gesetzten Site-Token
(`--text-max`, `--hero-title-max`, `--lead-max`). Zentrierung, Hero und `<article>` sind seit v0.201.0
**keine** Ausnahme mehr (Operator 10.12.2026: Containerbreite). Eine feste `width` statt `max-width`
sieht die Regel nicht. Übrige Typen: Text neben Bild/Siegel/Karte, Hero, Kopf, Fuß, Navigation,
`<article>`, `[data-zeilenlaenge]`, H2 in Karten, `[data-h2-groesse="eigen"]`, Figuren in Flex/Grid (der
Abstand kommt vom `gap`).

**Meldend statt blockierend.** Das sind Heuristiken mit Ausnahmen; flächig rot am Rollout-Tag hat
schon den Vorgänger-a11y-Guard getötet. Befunde stehen als `::warning` im Log und als Annotation am
Test, der Lauf bleibt grün. Ein Repo, dessen Rückstand abgearbeitet ist, stellt hart: Datei
`.github/layout-regeln-blocking` anlegen (der Workflow setzt dann `LAYOUT_REGELN=hart`). Die
**Positivkontrolle** (KAPUTT muss alle vier Typen melden, HEIL samt Ausnahmen nichts) ist immer hart.
Der Guard hängt bewusst NICHT in `layout-audit.spec.ts`: dessen Befunde brechen im Kunden-CI den Lauf,
ein neuer Befundtyp dort hätte beim Pin-Bump die ganze Flotte rot gefärbt.

```bash
cd cw-core/checks && pnpm install
pnpm test:regeln-logik                                   # Abnahme der Messlogik, ≈ 10 s, 60 Tests (Fälle, Kontrolle, Sabotage)
DIST_DIR=<kundenrepo>/dist pnpm test:regeln              # gegen einen Build, meldend
LAYOUT_REGELN=hart DIST_DIR=<kundenrepo>/dist pnpm test:regeln   # hart
```

Die Abnahme (`layout-regeln.test.mjs`) fährt die Messfunktion in echtem Chromium gegen Mini-Seiten:
Positivkontrolle, je Typ 8–15 Fälle (der echte Fund von blitzsicht.com als erster, danach Gegenfälle) und
vier Sabotagen mit disjunkten Fehlermengen (HEIL, je eine Sache kaputt: es schlägt genau ein Typ an).
Gegenprobe am Code selbst am 09.12.2026 (jede Regel einzeln stummgeschaltet, danach zurückgesetzt):
Lead-Schwelle auf 0 → 5 Fehlschläge, Ausnahme „zentriert" → 1, zentrierte Lesespalte → 1, Figur-Schwelle
auf 0 → 4, Nachbarspalten-Ausnahme → 8, H2-Mindestgröße auf 0 → 1, Kachel-Schwelle auf 0 → 4.
Textbreite (v0.201.0, 10.12.2026): jede ihrer Ausnahmen einzeln abgeschaltet, jedes Mal wurde genau ihr
Gegenfall rot (Medien → Knopf mit Text, Marker → 2 Fälle + HEIL, Container-Grenze → 1, Raster → Raster-Fall
+ HEIL, Bildblock, Deko, Site-Token, Anschlag → je 1). Zwei Zweige fielen dabei als tot oder schädlich heraus.

`flotte-textbreite.mjs` misst dieselbe Regel live über alle Sites der Registry und spielt die Änderung
von v0.201.0 als CSS ein (vorher/nachher, Zeichen je Zeile, Kontaktbögen). Abgleich mit dem echten Build an
`examples/textbreite`: docs/containerbreite.md.

Die Heilung liegt im Kundenrepo bzw. im Token `--h2-size`; Text bekommt keine eigene Lesebreite, siehe
`docs/ux-conventions.md` („Eine H2-Größe, Text in Containerbreite").

## screenshot-gescrollt — was ein Screenshot ohne Scrollen nicht zeigt

Anlass 04.11.2026: der Ganzseiten-Screenshot aus dem Gate (`npx playwright screenshot --full-page`)
war auf blitzsicht.com bei 390 px auf 21.985 von 26.892 Pixelzeilen einfarbig, 82 %. Die Seite war
nicht leer: `loading="lazy"`-Bilder bleiben ohne Scrollen ungeladen, `data-motion-reveal`-Blöcke
bleiben bei `opacity: 0`, weil ohne Scrollen kein IntersectionObserver feuert. Chromium rendert für
`fullPage` den Bereich jenseits des Viewports, ohne ihn je zu scrollen. Nach dem Durchscrollen hatte
dieselbe Seite keine einfarbige Strecke über 300 px.

`screenshot-gescrollt.mjs` scrollt erst (600 px je Schritt, scrollHeight je Schritt neu gelesen,
wartet auf angestoßene Bilder), fährt zurück und nimmt dann auf. Dazu zwei Messungen:

- **Leerflächen:** je Pixelzeile die Spanne max − min über R, G, B aller Pixel; ≤ 6 heißt einfarbig;
  zusammenhängende einfarbige Zeilen sind eine Strecke; gezählt werden Strecken ≥ 300 px
  (`--schwelle`). Ein Wert > 0 heißt zuerst „nicht fertig geladen“, nicht „leeres Design“.
- **DOM-Höhe mit und ohne Reduced-Motion**, über `newContext({ reducedMotion })` (nicht über
  `use.reducedMotion` der Test-Config, das kommt nie an: #202). Mehr als 5 % Unterschied ist ein
  Befund; auf blitzsicht.com stapelte die Logoschleife unter Reduce 28 Logos untereinander.

```bash
cd cw-core/checks && pnpm install
node screenshot-gescrollt.mjs --dist <kundenrepo>/dist --seiten /,/leistungen/ --breiten 390,1400 --out /tmp/screens
node screenshot-gescrollt.mjs --url https://blitzsicht.com/ --ohne-scrollen     # Gegenprobe: alter Zustand
pnpm test:screens                                                                # Abnahme an den Fixtures, ≈ 2 min
```

Exit wie im Gate (customer-websites `scripts/cw-site-gate.sh`): 0 kein Befund · 1 Befund (Höhen;
mit `--leer-hart` auch Strecken) · 2 nicht geprüft (Seite nicht ladbar, Abhängigkeit fehlt) ·
64 Aufruffehler. Die letzten beiden stdout-Zeilen (`leerflaechen … summe=N`, `hoehen … befund=ja|nein`)
liest das Gate mit sed/grep; `messung.json` im Ausgabeordner trägt alles für Vorher/Nachher.

Fixtures unter `fixtures/leerflaechen/` (statisch, kein cw-core-Import; CSS und Observer spiegeln
`tokens-base.css` und `motion-runtime.ts`): `lazy-reveal/` meldet ohne Scrollen Strecken und
gescrollt keine, `eager/` nie, `abstand-320/` genau eine (ein legitimer Abstand, dokumentiert kein
Fehler: der Zähler unterscheidet Layout-Luft nicht von Ladefehlern, deshalb bleibt die Gate-Zeile
meldend, bis der Flottenscan die Schwelle liefert), `marquee-reduce/` Exit 1 über die Höhe.
Gemessen 04.11.2026: Chromium headless lädt Lazy-Bilder ≈ 2.200 px unter dem Viewport ohne
Scrollen, ≈ 5.900 px darunter nicht; das Fixture trägt den Nachweis über die Reveal-Blöcke, nicht
über die Lazy-Distanz.

## check-slop — Slop-Detektor mit Regel-ID statt Bauchgefühl

`check-slop.mjs` fährt impeccable `detect` (gepinnt `4.8.0`, zur Laufzeit per `npx -y`, keine
Abhängigkeit im Lockfile, `DO_NOT_TRACK=1`) gegen die gerenderte Seite und übersetzt das
Ergebnis in die Exit-Konvention des Gates. Anlass 04.11.2026 (customer-websites,
`docs/design-skills-2026-11-04/plan.md`, Schritt 3): der Craft-Check stellt zehn Fragen an einen
Menschen; was sich messen lässt, soll ein Werkzeug mit Regel-ID melden. Probe an 16 Live- und
8 Dev-Seiten bei 1280 und 390 px: 3–16 s je Seite, von 30 klassifizierten Befunden nach Allowlist
ein Fehlalarm (ein SVG-Siegeltext als Fließtext gewertet), darunter neue echte Befunde (schwarze
Schrift auf Dunkelgrün im Sticky-Button 2,4:1, 150 Zeichen je Zeile, h1 → h3).

```bash
node check-slop.mjs --dist <kundenrepo>/dist --seiten / --breiten 1280,390 --out /tmp/slop-<slug>
node check-slop.mjs --url https://<domain>/ --ohne-allowlist      # Gegenprobe: nichts unterdrückt
```

Je Seite und Breite läuft `detect --json --no-config --viewport <b>x<h>`. `--no-config` heißt: keine
`.impeccable/`-Konfiguration, keine DESIGN.md, keine Inline-Ignores aus dem Kundenrepo; die
einzige Stelle, an der ein Befund nicht zählt, ist `slop-allowlist.json` hier (Ein-System).
Dort stehen Regeln, die Markenentscheidungen oder cw-core-Systemmuster bestrafen (Stand 04.11.2026:
`kicker-above-heading`, `marquee`, `side-tab`, `ai-color-palette`, `cream-palette`), jede mit
Grund. Jede ID wird gegen den Regelkatalog (`detect --list-rules --quiet`, 62 Regeln) geprüft;
eine unbekannte ID bricht mit Exit 64 ab, damit ein Tippfehler keine Regel still abschaltet.
Advisories (impeccable wertet sie nie) werden gezählt, nicht gewertet.

Exit: 0 gemessen, kein Befund · 1 Befund · 2 nicht geprüft (Seite nicht ladbar, Katalog nicht
lesbar) · 64 Aufruf. impeccable selbst meldet 2 = Befund und 1 = Ziel nicht scanbar, der Wrapper
tauscht das. Die letzte stdout-Zeile (`slop start@1280=N … summe=S regeln=… allowlist=A
advisories=V befund=ja|nein`) liest das Gate; `slop-<slug>-<breite>.json` und `messung.json` im
Ausgabeordner tragen die Rohbefunde mit Selektor und Snippet.

Fixtures unter `fixtures/slop/`: `slop/` (Verlaufstext, Eyebrow-Chip, Lorem ipsum, Glow-Karten,
9-px-Text, Zeilen über 120 Zeichen, pulsierender Punkt) liefert Exit 1, `sauber/` Exit 0,
`skriptfehler/` (ein Syntaxfehler im Seitenskript) Exit 1 mit `script-error`.
`pnpm test:slop` (8 Proben, ≈ 22 s): dazu toter Port → 2, Tippfehler in der Allowlist → 64, und
die Sabotage-Gegenprobe: eine Allowlist mit jeder Regel der Slop-Fixture muss Exit 0 liefern,
und der Lauf ohne Allowlist muss genau um die Allowlist-Treffer höher liegen.

`script-error` wird nie gefiltert, auch nicht mit `--dist`. Gegenbeispiel 04.11.2026: das Gate an
customer-blitzsicht meldete „Unexpected token '<' (/js/script.js:1:1)“, was nach einem Artefakt des
Wegwerf-Servers aussah (der Plausible-Proxy ist ein Vercel-Rewrite). Tatsächlich lag
`dist/client/js/script.js` als Datei im Build und enthielt eine Cloudflare-Access-Anmeldeseite.
Ein 404 unter `serve` erzeugt keinen `script-error` (Chromium führt 404-Antworten nicht aus).
impeccable meldet je Seite nur den ersten Skriptfehler; die Regel steht deshalb in der Behebung vorn.

## badge-diff — Pixelvergleich eines wiederkehrenden Icon-Elements

Vier Werkzeuge, die zusammen eine Frage beantworten: **hat diese Änderung die Badges angefasst?**
Nicht „sieht gut aus", sondern ein Bildvergleich mit `maxDiffPixels: 0` zwischen zwei
Bauzuständen derselben Seite.

| Datei | Was sie tut |
|---|---|
| `badge-diff.config.ts` + `badge-diff/badge.spec.ts` | Der Vergleich. Erst gegen den Baseline-Server aufnehmen (`--update-snapshots`), dann dasselbe gegen den Kandidaten |
| `badge-shots.mjs` | Dieselben Element-Screenshots als PNG-Dateien zum Ansehen (zwei Aufnahmen müssen byteidentisch sein, sonst Wiederholung) |
| `badge-styles.mjs` | Die berechneten SVG-Stile als Text — `strokeWidth`, `fill`, `stroke`, `aria-hidden` |

Herkunft: ops#1051 Befund 7, gebaut am 04.11.2026 im Gate-Worktree `v0.189.0`. Sie lagen dort
unversioniert und waren der einzige Grund, diesen Worktree zu behalten.

```bash
cd cw-core/checks && pnpm install
pnpm exec serve <kundenrepo>/dist/client -l 4399 &          # Baseline-Build
BADGE_SEITEN="/,/branchen/maler/" pnpm exec playwright test --config badge-diff.config.ts --update-snapshots
# … Kandidaten bauen, Server neu starten …
BADGE_SEITEN="/,/branchen/maler/" pnpm exec playwright test --config badge-diff.config.ts

BADGE_SEITEN="/" node badge-shots.mjs  http://127.0.0.1:4399 /tmp/badge-shots
BADGE_SEITEN="/" node badge-styles.mjs http://127.0.0.1:4399
```

Schalter, alle über Umgebungsvariablen: `BADGE_SEITEN` (Routen, Komma), `BADGE_BREITEN`
(Vorgabe `390,1400`), `BADGE_SELEKTOR` (Vorgabe `.step-badge`), `BADGE_PORT`/`BADGE_BASE_URL`,
`BADGE_SNAPSHOT_DIR` (Vorgabe unter `$TMPDIR`, bewusst **nicht** im Repo — die Bilder halten
zwei Bauzustände auseinander und sind danach wertlos).

**`.step-badge` ist heute eine Blitzsicht-Klasse, keine cw-core-Klasse.** Gemessen am
09.11.2026: sie steht in `customer-blitzsicht/src/components/ProcessSteps.astro` und
`src/data/ablauf-icons.ts`, in cw-core an keiner Stelle, und in `digital-direkt`,
`steller-sanierungen`, `hausamlago`, `weinkontor-sinzing` ebenfalls nicht. Die Werkzeuge liegen
trotzdem hier, aus demselben Grund wie `check-slop.mjs` und `screenshot-gescrollt.mjs`: wegen
`checks/node_modules`. Chromium und `@playwright/test` sollen einmal installiert sein, in
derselben Version wie die Flotten-Guards. Für jedes andere Element ist `BADGE_SELEKTOR` der
Schalter — die Vorgabe ist eine Vorgabe, keine Annahme über die Flotte.

Drei Dinge waren an der Vorfassung falsch und sind es in der Abnahme wert, festgehalten zu werden:

- **Die Seitenliste stand im Quelltext** (`['/', '/websites/']`). Im Build von customer-blitzsicht
  vom 09.11.2026 tragen **12 Seiten** ein `.step-badge`, und `/websites/` gibt es gar nicht mehr
  (HTTP 404). Das Werkzeug hätte 1 von 12 Seiten verglichen und wäre auf der zweiten abgebrochen.
  Derselbe Fehler, den `seiten.ts` beschreibt.
- **Vier Badges waren Pflicht** (`if (anzahl !== 4) exit 1`). Jetzt zählt der Lauf, was da ist,
  und bricht nur ab, wenn er auf **keiner** Seite eines gefunden hat.
- **Der Slug ließ Schrägstriche weg** (`replace(/\//g, '')`), `/branchen/maler/` wurde
  `branchenmaler` — zwei Routen konnten denselben Dateinamen erzeugen und sich im Vergleich
  gegenseitig überschreiben. Jetzt `branchen-maler`.

`testIgnore: /badge-diff\//` in `playwright.config.ts` hält den Spec aus den Flotten-Guards
heraus. Ohne die Zeile sammelt `testDir: '.'` ihn rekursiv mit ein — gemessen: 18 Tests in
3 Dateien werden zu 22 in 4, in den Projekten `mobile` UND `tablet`. Jedes Kundenrepo hätte bei
`pnpm test` Badge-Screenshots gegen ein nicht vorhandenes Baseline-Verzeichnis geprüft.

`pnpm test:badges` (10 Proben, ≈ 31 s) fährt alles gegen `fixtures/badge/`: zwei Routen mit je
vier Badges, eine Route ohne. Die Route ohne Badges muss **jedes** der drei Werkzeuge rot machen,
und eine vertauschte Baseline muss den Vergleich rot machen — sonst belegt „grün" nur, dass der
Lauf durchlief. Zwei Sabotagen am Quelltext, gefahren am 09.11.2026, mit disjunkten
Fehlermengen: `testIgnore` entfernt → nur die testIgnore-Probe rot (9/1); den Schluss-Assert
`gesamt > 0` aus dem Spec entfernt → nur die Gegenprobe „NICHTS verglichen" rot (9/1).

## Lokal fahren

```bash
cd <kundenrepo> && pnpm build
cd cw-core/checks && pnpm install
DIST_DIR=<kundenrepo>/dist pnpm test      # dist/client bei Repos mit Vercel-Adapter
```
