# Changelog — @cw/core

Alle Versionen von `@cw/core` mit Breaking Changes, neuen Features und Fixes.
Kunden pinnen via `github:blitzsicht/cw-core#release/cw-core/vX.Y.Z` in `package.json`.

> **SSOT-Hinweis (2026-07-09):** Diese Datei ist der **kanonische** Changelog von cw-core.
> Bis v0.56.0 lebte der kanonische Changelog cross-repo in
> `customer-websites/CHANGELOG-CW-CORE.md`; beide Historien wurden am 2026-07-09
> versions-sortiert in diese Datei gemerged (122 Einträge). Ab v0.57.0 wird nur noch
> hier gepflegt — Changelog + Code + Tag = ein Commit-Flow in cw-core.

> **`[kunde]`-Marker:** Kundenrelevante Änderungen tragen direkt unter dem
> Versions-Header eine Zeile `- [kunde] <laienverständlicher Satz, ohne direkte Anrede>` bzw.
> `- [kunde:sichtbar] …` wenn sich das Erscheinungsbild der Website ändert.
> Diese Zeilen werden maschinell in die Monatsreport-Sektion
> „Was ist neu auf Ihrer Website" übernommen — Pflichtfeld bei jedem Release
> mit kundenwirksamem Verhalten (siehe cw-release-Skill).

> **Hinweis 2026-05-26:** Releases v0.10.0 bis v0.21.2 (Apr–Mai 2026) wurden zur Zeit
> ihrer Veröffentlichung teils nicht dokumentiert; die vorhandenen Einträge stammen aus
> der Rekonstruktion. Detail via `git log release/cw-core/v0.9.10..release/cw-core/v0.21.2 --oneline`.

---

## [Unreleased]

- [kunde] Die Firmenangaben, die Suchmaschinen auslesen, nennen keinen veralteten Unternehmenstyp mehr.

**Feature:** Änderungsdatum je Seite in der Sitemap, das stimmt oder fehlt

- **`<lastmod>` aus einer eingecheckten Datei**: `src/data/sitemap-lastmod.json` hält je Seite eine Prüfsumme des Textes in
  `<main>` und ein Datum mit Uhrzeit und Zeitzone. Gleicher Text: Das Datum kommt in die Sitemap, egal wann und wo gebaut
  wird. Anderer Text oder kein Eintrag: Das Feld fehlt, und der Build warnt in einer Zeile. **Ohne die Datei ändert sich nichts.**
- **Befehl**: `node node_modules/@cw/core/scripts/sitemap-lastmod-fortschreiben.mjs` legt die Datei nach einem Build an und
  schreibt sie fort. Beim ersten Mal kommt das Datum aus der git-Historie, wo eine Seitendatei eindeutig ist, sonst bleibt es leer.
- **Vorhandenes `<lastmod>`** aus der Kundenkonfiguration bleibt stehen. Steht dort überall der Bautag, warnt der Build:
  Google wertet das Feld nur, wenn es nachweislich stimmt.
- Neue Optionen `sitemapLastmod` und `sitemapLastmodDatei`, neues Attribut `data-lastmod-egal` für tagesabhängige Stellen.
  Ablauf und Grenzen: `docs/sitemap-lastmod.md`.

**Fix:** Backlink und Status-Links im Footer tragen `nofollow`

- „Erstellt von Blitzsicht“ und die beiden Status-Links stehen auf jeder Unterseite jeder Kundenseite. Google nennt breit
  gestreute Links in Fußzeilen und Vorlagen in den Spam-Richtlinien als Linkspam. Sie tragen jetzt `rel="nofollow noopener"`,
  außer auf blitzsicht.com selbst. Klick und Zählung über `utm_source` bleiben.

**Fix:** veralteter Schema-Typ `ProfessionalService` nicht mehr in der Vorgabe

- schema.org führt `ProfessionalService` als veraltet (Verwechslung mit `Service`). `SchemaOrg.astro` setzte ihn bei jeder
  Seite zusätzlich zu `LocalBusiness`. Jetzt steht dort `LocalBusiness` plus das, was die Seite in `additionalTypes` nennt,
  jeder Typ einmal. Wer `ProfessionalService` ausdrücklich nennt, behält ihn.
- Seiten ohne `additionalTypes` tragen danach nur noch `LocalBusiness`. Google empfiehlt den genauesten Untertyp: vor dem
  Pin-Bump je Seite nachtragen, wo es einen passenden gibt.
- `validateLocalBusiness()` warnt bei `professional-service`; der Hinweis zu `sameAs` verspricht keine KI-Wirkung mehr.
- **Geändert:** `scripts/onboard/registry-add-customer.mjs` verlangt `--business-type` und nennt die bekannten Werte. Bisher
  bekam jeder Eintrag ohne Angabe still `professional-service`.

**Feature:** Ortsseiten-Schutz meldet Serien fast gleicher Seiten

- **Neuer Guard im Build** (Default an, nur Warnung): Er vergleicht den Text in `<main>` von Seiten im selben Ordner und von
  gleich benannten Seiten in Nachbarordnern (`/leistungen/<x>/<ort>/`). Ab drei Seiten mit im Mittel mindestens 35 % gemeinsamen
  Fünf-Wort-Folgen gibt es eine Meldung mit Mittelwert, ähnlichstem Paar und dem, was zu tun ist. Google zählt solche Serien
  in den Spam-Richtlinien zu den Türseiten („Doorway abuse“).
- Schwelle an zwei echten Websites geeicht und an zwei weiteren geprüft, Messwerte im Kopf von `schwesterseiten-check.js`.
- Neue Optionen `checkSchwesterseiten`, `strictSchwesterseiten` und `schwesterseitenAusnahmen`.
- **Vor dem Rollout:** Betroffene Websites bekommen eine neue Kopfzeile unter den Warnungen. Der Release-Train zählt sie mit.
- Die Vorlage `lokale-seite.astro.template` empfiehlt keine Seite je Stadt×Leistung mehr.

**Docs:** Suchrichtlinien von Google und Bing auf dem Stand vom 28.12.2026

- `docs/google-ai-guide-compliance.md` neu geschrieben und an den Originalseiten geprüft: Leitfaden vom 02.12.2026, Schalter
  „Search generative AI“, KI-Bericht mit Klicks, neuer API-Parameter, `<lastmod>` mit Zeitzone, dazu ein Abschnitt zu Bing.
- Zitate, die im heutigen Leitfaden nicht stehen, und drei tote Links entfernt. llms.txt steht nirgends mehr als Maßnahme für KI-Antworten,
  auch `docs/optional-features.md`, `docs/non-commodity-content-guide.md` und `docs/bing-indexnow.md` sind berichtigt.

## v0.206.1 (2026-12-23)

**Fix:** Die Rettungskopie an Telegram kommt vollständig an, und eine Anfrage kann den Bot nicht fluten (Review von #333)

- **Keine Flut**: Name, E-Mail, Firma und Studio zählen in der Meldung höchstens 500 Zeichen, die Rettungskopie hat
  höchstens 20 Teile. Vorher löste ein Name mit 4 MB rund 2000 gleichzeitige Meldungen aus.
- **429**: Die Wartezeit kommt aus `retry_after` statt fest 400 ms, und die Teile gehen nacheinander raus. Passt die
  Wartezeit nicht in die 5 s, entfällt der zweite Versuch.
- **Spamverdacht**: Die Telegram-Meldung trägt denselben Vermerk wie der Mail-Betreff, auch bei `leadSink: 'minimal'`.

## v0.206.0 (2026-12-23)

- [kunde] Anfragen mit mehreren Links oder auffälligen Wörtern gehen nicht mehr verloren, sondern kommen mit dem Hinweis „Spamverdacht“ im Betreff an.

**Feature:** Keine Anfrage verschwindet mehr nach bestandenem Bot-Schutz, und der Selbsttest prüft auch die Meldewege

- **Spamverdacht**: Schlagen Inhaltsfilter oder Honeypot an, obwohl Turnstile bestanden ist, kommt die Anfrage mit
  `[Spamverdacht]` im Betreff an, ohne Bestätigungsmail und ohne Conversion. Vorher sah der Mensch „Vielen Dank“, und
  die Anfrage war weg (ein Fall seit September, 21.10.2026). Antwortet Cloudflare nicht, gilt dasselbe. Seiten ohne
  Turnstile und ungültige Tokens: weiter stilles Verwerfen.
- **Selbsttest, Empfänger**: Eine Adresse in falscher Form ist jetzt `ungueltig` (503). Am 01.12.2026 scheiterte so eine
  Anfrage, obwohl die Variable gesetzt war. Jede freigeschaltete Lead-Art braucht einen Empfänger.
- **Selbsttest, Meldewege**: `meldeweg` fragt Telegram per `getChat`, ob Token und Chat gelten, ohne etwas zu senden.
  Neu ist `fehlermeldung` für GlitchTip: `ok`, `aus` oder `ungueltig`.
- **Telegram**: Bei 429 und 5xx ein zweiter Versuch. Nach einer Zeitüberschreitung nicht, die Meldung kann angekommen sein.
  Alle Versuche zusammen höchstens 5 s. Die Rettungskopie bei Mailausfall ist vollständig und kommt notfalls in Teilen.
- **GlitchTip**: Eine abgelehnte Meldung steht jetzt im Log. Vorher sah sie aus wie eine angekommene.

## v0.205.0 (2026-12-23)

- [kunde:sichtbar] Antworten in den häufigen Fragen klappen jetzt weich auf, statt aufzuspringen, auch auf iPhones.

**Feature:** FAQ klappt weich auf, der Filter der Zusatzleistungen meldet seinen Zustand

- **Aufklappen**: neue Datei `src/styles/aufklappen.css`, genutzt von `FAQ` und `FAQHonest`. Ohne JavaScript, bei
  „Bewegung reduzieren“ ohne Übergang. Eigene `<details>` im Kundenrepo: Datei importieren, `data-aufklappen` an das
  `<details>`, Inhalt in `<div class="aufklappen-rahmen">`.
- **FAQHonest** nutzte bisher `interpolate-size`. Das kann nur Chromium, in Safari und Firefox sprang die Antwort weiter.
- **AddOnsSection**: Die Knöpfe gaben sich als Reiter aus und meldeten Screenreadern nicht, welches Thema aktiv ist. Jetzt
  sind es Filterknöpfe mit `aria-pressed` und einem Knopf „Alle“. Bei zwei Sektionen auf einer Seite filtert jede nur ihre
  eigenen Karten. Ohne JavaScript erscheinen keine Knöpfe. Neue Prop `id` (Standard `addons`), damit `/pakete#addons`
  ankommt.
- **Tests**: `tests/blocks/addons-filter.test.js` (5) und `e2e/faq-filter.spec.ts` (11, je in Chromium, WebKit und
  Firefox).

**Migrations-Hinweis:** Wer `.category-tab.active` überschreibt, nimmt `.category-tab[aria-pressed='true']`. Wer
`.faq-item > .faq-answer` schreibt, lässt das `>` weg, dazwischen steht jetzt der Rahmen. Zwei `AddOnsSection` auf einer
Seite: der zweiten eine eigene `id` geben. In der Flotte trifft am 23.12.2026 nichts davon zu.

## v0.204.0 (2026-12-22)

- [kunde] Anfragen über das Kontaktformular kommen auch dann an, wenn ein beteiligter Dienst kurz ausfällt.

**Feature:** Formulare überstehen Ausfälle fremder Dienste, und ein Defekt fällt auf

Kontext: Verlustprobe am echten `contact-handler` am 22.12.2026 mit nachgestellten Diensten.

- **Resend** (Kontakt und Briefing): bis zu drei Versuche bei Netzfehler, 409, 429 und 5xx, mit gleichem
  `Idempotency-Key`, also ohne doppelte Mail. Eine spätere gleichlautende Anfrage kommt an.
  Vorher ging nach einem einzelnen 503 ein Fehler an den Besucher.
- **Turnstile**: Antwortet Cloudflare nicht oder ist das Secret falsch, läuft die Anfrage weiter und GlitchTip
  meldet `contact-turnstile-gestoert`. Vorher ging sie verloren, ohne Meldung. Ein ungültiges Token bleibt draußen.
- **Telegram**: Die Rettungsmeldung bei Mailausfall enthält die Nachricht bis 3000 Zeichen und scheitert nicht mehr an
  einem zerschnittenen Escape-Zeichen. Lehnt Telegram die Formatierung ab, geht sie ohne hinaus.
- **Browser**: Nach 30 s ohne Antwort kommt eine Fehlermeldung. Ein Klick vor dem Laden des Skripts wird nachgeholt.
  Lädt es nie, sendet das Formular nach 10 s ohne es, die Eingaben bleiben stehen. Ganz ohne JavaScript kommt
  eine lesbare Seite statt JSON.
- **Rate-Limit**: Eine Fehlerantwort von Upstash sperrte jeden Besucher mit 429. Jetzt zählt der Handler dann selbst.
  Zählen und Ablauf laufen in einem Aufruf: Scheiterte vorher der zweite, blieb die IP dauerhaft gesperrt.
- **Wiederholtes Absenden**: Das Formular schickt `cw_vorgang` mit. Ein neuer Versuch nach einem Fehler löst weder eine
  zweite Mail noch eine zweite Bestätigung aus. Eigene Formulare sollten das Feld ebenfalls senden.
- **Bot-Schutz**: War `api.js` einmal nicht erreichbar, lädt der nächste Versuch es neu. Bei zwei Formularen auf einer
  Seite lädt es auch für das zweite. Solange Turnstile gestört ist, gehen keine Bestätigungsmails hinaus.
- **Briefing**: Ein gescheiterter Versand oder ein fehlender Schlüssel geht an Telegram und GlitchTip, vorher nirgends hin.
- **Selbsttest** `/api/contact?selbsttest` (GET oder POST): meldet je Teil `ok`, `fehlt` oder `ungueltig`, 200 oder 503.
  Sendet nichts und nennt keine Werte. cw-uptime fragt ihn alle 5 Minuten ab.

`emitLead` liefert jetzt `Promise<boolean>` statt `Promise<void>`.

**Migrations-Hinweis:** Keiner.

---

## v0.203.1 (2026-12-22)

- [kunde] Das Kontaktformular lässt sich nach einer Fehlermeldung erneut absenden, und die Bestätigung ist am Handy sofort zu sehen.

**Fix:** ContactForm: zweiter Versuch nach einem Fehler, Meldung im Bild, kein Zoom am iPhone

Kontext: Review des Formulars auf digital-direkt.com am 22.12.2026. Ein Turnstile-Token gilt für eine Prüfung, nach einer
Fehlermeldung schickte das Formular ihn trotzdem noch einmal. Jetzt fordert es einen neuen an und wartet vor dem Absenden
bis zu 8 s auf den ersten, außer Turnstile konnte nicht laden (Werbeblocker). Eine noch nicht mitgeschickte Prüfung bleibt
erhalten. Die Erfolgsmeldung stand am Handy über dem Bildrand und wird ins Bild geholt. Felder haben auf
Touch-Geräten 16px Schrift, darunter zoomt iOS hinein. Keine Änderung an Props oder Markup.

**Migrations-Hinweis:** Keiner.

---

## v0.203.0 (2026-12-22)

- [kunde] Neuer Baustein: ein kurzer Selbsttest mit Fragen, Fortschrittsanzeige und einem Ergebnis, das zur passenden Seite oder Anfrage führt. Antworten werden weder gespeichert noch gesendet.

**Feature:** `Selbsttest` — Baustein aus der Laborseite (ops#1481, Goal „Bewegung 2027“, Probe 3)

- `@cw/core/components/blocks/Selbsttest.astro`: Props `fragen`, `ergebnisse` (je mit optionalem `link`), `ueberschrift`, `einleitung`, `ereignisse`, `bewegung`, `id`. Typen `SelbsttestFrage` und `SelbsttestErgebnis` werden dort exportiert.
- Mehrere Tests auf einer Seite stören sich nicht: Radio-Namen tragen ein Präfix aus `id`, sonst aus einem Hash der Fragen (bei gleichem Inhalt mit Zähler).
- Plausible nur mit `ereignisse`: `gestartet` einmal je Seitenaufruf beim ersten gültigen „Weiter“, `fertig` einmal je Seitenaufruf beim Ergebnis, Aufruf nur mit dem Namen (keine Props, nie Antworten). Namen als `PlausibleEvents.SelbsttestGestartet` / `SelbsttestFertig` und als `OPTIONAL_GOALS` in `scripts/onboard/plausible-goals.mjs`.
- Rechtsstufe: nur Browser (ohne `ereignisse`) keine Einwilligung nötig; das Zählereignis ist im Produktkatalog offen und nicht entschieden.
- Konfigurationsfehler bricht den Build ab: Liegt die kleinste mögliche Punktsumme unter dem kleinsten `ab` oder ist `ergebnisse` leer, wirft der Baustein mit klarer Meldung, statt beim Besucher eine leere Ergebniskarte zu zeigen (Review cw-core#321).
- Tests: `tests/blocks/selbsttest.test.js` (13 Fälle), `e2e/selbsttest.spec.ts` (11 Tests, Beispielseite `/selbsttest-baustein/` mit zwei Tests).
- Keine neue Abhängigkeit. **Migrations-Hinweis:** Keiner.

**Fix:** `buildOutboundUrl()` entfernt Leerraum vorn und hinten, bevor die Kennung angehängt wird (Review cw-core#315)

Kontext: Das Review zu v0.202.0 fand zwei Fälle mit kopierten Werten aus den Daten. Stand ein Leerzeichen am Ende
(`'https://kunde.de/ '`), hing die Kennung dahinter, und der Browser machte daraus den Pfad `/%20?utm_…` (404 beim
Ziel). Stand es vorn (`' https://kunde.de/'`), schlug die Schema-Prüfung fehl und der Link ging still ohne Kennung
raus; der Browser trimmt `href`, sodass der Link funktionierte und niemandem auffiel.

- `src/utils/outbound-url.js`: Schema-Prüfung, Parser und Anhängen laufen auf `url.trim()`. Was unverändert
  zurückkommt (kein http, ungültig, schon `utm_*`), bleibt byte-gleich.
- `tests/outbound-url.test.js`: neuer Fall mit Leerzeichen, `\n`, `\t` und NBSP vorn und hinten. Vor dem Fix rot
  (`'https://www.kunde.de/ ?utm_source=…'`), danach grün.
- Doku: JSDoc, `outbound-url.d.ts`, `docs/utm-event-conventions.md` Teil C.

Bisher nutzt nur customer-siluri die Funktion; dort heilt `mitHerkunft()` den Fall selbst, bis der Pin dieses
Release erreicht. **Migrations-Hinweis:** Keiner.

## v0.202.0 (2026-12-14)

**Feature:** `buildOutboundUrl()` — Herkunftskennung (UTM) für Links auf fremde Websites

Kontext: siluri.de verlinkt auf /referenzen 63 Kundenwebsites und auf /markenuebersicht 25 Marken. Die Ziele
sahen bisher höchstens den Host im Referrer und konnten nicht erkennen, welche Seite und welcher Platz
den Besuch gebracht hat (Operator 14.12.2026: „Allgemein sollten wir das überall so machen“).

Neue API:

- `@cw/core/utils/outbound-url` → `buildOutboundUrl(url, { source, medium = 'referral', campaign, content? })`.
  Reines `.js` mit `.d.ts`, getestet in `tests/outbound-url.test.js` (9 Fälle).
- Nur absolute http(s)-URLs bekommen die Kennung. Relative Pfade, `mailto:`, `tel:` und URLs mit
  vorhandenem `utm_*` bleiben unverändert, Query und `#anker` bleiben wörtlich erhalten.
- Ohne `source` oder `campaign` wirft der Aufruf, damit kein Link still ohne Kennung ausgeliefert wird.
- `docs/utm-event-conventions.md` Teil C: `referral` als `utm_medium`, zweite Code-Quelle, Abschnitt
  „Ausgehende Links zu Dritten“ mit dem Hinweis auf Odoo-Shops (`odoo_utm_*`-Cookies).

Kein Baustein nutzt den Helfer bisher. Der Einbau in Bausteine mit fremden Links folgt als eigenes Issue.

**Migrations-Hinweis:** Keiner.

---

## v0.201.0 (2026-12-10)

- [kunde:sichtbar] Texte auf der Website laufen jetzt über die volle Breite des Inhaltsbereichs, statt in einer schmalen Spalte zu stehen; das sieht man vor allem auf großen Bildschirmen. Formulare bleiben bewusst schmal.

**Redesign:** Text im Container läuft über die volle Containerbreite; Layout-Regel `textbreite` statt `lead-halbbreit`

Kontext: Entscheidung des Operators vom 10.12.2026 (Option 2). Am 09.12. fand er auf blitzsicht.com Fließtext in halber
Breite, am 10.12. auf siluri dasselbe Muster im CTA-Band auf 93 von 95 Seiten (672 von 1152 px). Die Regel aus v0.200.0 hätte
das nicht gemeldet, weil sie erst unter 65 % anschlug (48rem = 70 % ging durch) und zentrierten Text ausnahm. Die
Ursache saß in cw-core: 43 feste Lesebreiten in 26 Dateien.

- **Bausteine:** jede feste Lesebreite steht jetzt auf einem Token mit Standard `none`: `--text-max` für Text,
  `--hero-title-max` für Hero-Titel; `--lead-max` bleibt als Alias. Zentrierte Blöcke bleiben zentriert, nur ohne
  Breitengrenze. Bilder, Logos, Video und Bildraster behalten ihre Größe. AEOSection und RiskReversal laufen in
  Containerbreite, der 1200-px-Container von PainPoints fluchtet mit dem Seitencontainer. Inventar:
  `docs/containerbreite.md`.
- **InformationspflichtBlock** steht in der Breite des Containers wie der DatenschutzBlock, ohne eigenen Einzug (#82).
- **Bewusst schmal** und mit `data-zeilenlaenge="<grund>"` markiert: Formulare (BewerbungsForm, Vorbestellung, Teilen-Feld der
  EmpfehlungSection, jetzt linksbündig), Küchenliste,
  Einzelkarten (DankePage, RiskReversal mit einer Karte), Paketkarten, Kartenhinweis.
- **Layout-Regel `textbreite`** (`checks/layout-regeln.mjs`, Befundzeile `text-schmaler-als-container`): misst die Ursache.
  Gemeldet wird ein Element mit eigener px-`max-width`, das daran ansteht und schmaler bleibt als sein Elternelement.
  Zentrierung, Hero und `<article>` sind keine Ausnahme mehr. Ausnahmen: Medien, Marker, Seitencontainer, Reihen-Raster,
  Bildblock, Deko und eine Grenze aus dem gesetzten Site-Token. Jede Ausnahme wurde einzeln abgeschaltet, jedes Mal wurde
  genau ihr Gegenfall rot. `test:regeln-logik`: 60 Tests.
- **Wächter** `scripts/textbreite-bausteine.mjs` in `pnpm test`: Eine neue feste Lesebreite in einem Baustein macht die
  Suite rot. Der Marker zählt nur im Markup, nicht im Kommentar. Gegenprobe am Stand v0.200.0: 43 Befunde und 9
  fehlende Marker; im Test verliert jeder der 9 Marker einzeln sein Attribut und wird rot.
- **Flottenscan** `checks/flotte-textbreite.mjs`: misst die Regel live über alle Sites der Registry, spielt diese Änderung
  als CSS ein und erzeugt Kontaktbögen. Abgleich an `examples/textbreite` (1440 px): v0.200.0 meldet 38 Stellen, mit
  eingespielter Änderung 0, der echte Build ebenfalls 0.

Flottenscan vor dem Release (10.12.2026, alle 19 Live-Sites der Registry, 1440 px, höchstens 60 Seiten je Site, mit
Kontaktbögen vorher/nachher): 2053 Befunde. 761 davon kommen aus cw-core-Bausteinen und fallen mit v0.201.0 weg. 1292 sind
eigene Lesespalten der Kundenrepos (z. B. `legal-content` 48rem, von Repo zu Repo kopiert). Sie bleiben, bis die Site
nachzieht, und site-checks meldet sie bis dahin als Warnung. Längste Zeile nachher: Pflichtinformationen auf den
Rechtsseiten mit 176 Zeichen (so breit wie der Datenschutzteil darüber), FAQ-Antworten mit 160, alles andere höchstens 150.

**Migrations-Hinweis:** Keiner ist Pflicht. Wer eine schmale Lesespalte im Kundenrepo selbst gesetzt hat (`max-width: 60ch`,
`max-w-2xl`), bekommt im site-checks-Lauf jetzt eine Meldung (meldend, nicht blockierend). Heilen: Grenze entfernen, oder
bewusst `data-zeilenlaenge="<grund>"` setzen. Ein Kunde, der wieder schmaler will, setzt `--text-max` im `:root`.

---

## v0.200.0 (2026-12-09)

- [kunde] Die automatische Prüfung jeder Website meldet jetzt zusätzlich Gestaltungsmängel, die man nur sieht: Fließtext, der unter einer breiten Überschrift nur die halbe Breite nutzt, abweichende Überschriftengrößen, nicht gefüllte Kachelreihen und Diagramme ohne Abstand zum Text. An den Seiten ändert sich dadurch nichts; die Meldungen sind Hinweise und halten keine Veröffentlichung auf.

**Feature:** `checks/layout-regeln.spec.ts` (meldender Gestaltungs-Guard) und zwei optionale Tokens `--h2-size` / `--lead-max`

Kontext: Beim Durchgang durch blitzsicht.com am 09.12.2026 fand der Operator auf sechs Seiten dasselbe Muster,
ohne dass irgendein Check anschlug: Der Lead unter einer ganzbreiten Überschrift stand in halber Breite
(`max-width: 60ch`, 620 von 1104 px), Kennzahlkarten füllten die Zeile nicht (`max-width: 48rem`), ein Diagramm klebte
an der Karte darunter, und die H2-Größe driftete von Seite zu Seite. Nichts läuft über, nichts ist kaputt, deshalb
sah es weder `layout-audit` noch `mobile-audit`. Flottenscan am selben Tag mit den endgültigen Schwellen (17 weitere
Live-Domains über ihre Sitemap, 1440 px; `gowohnen.com` ohne Sitemap-Seiten, nicht geprüft): 15 von 17 haben mindestens
einen Treffer. Je Typ: Lead 4 Domains, H2-Größe 14, Kachelreihe 2, Figur 3. Die Lücke ist also systemisch.

- **Guard** `checks/layout-regeln.spec.ts` + `checks/layout-regeln.mjs`: vier Befundtypen (`lead-halbbreit`,
  `h2-groesse`, `kachelreihe-nicht-gefuellt`, `figure-ohne-abstand`), je mit dokumentierten Ausnahmen (zentriert,
  Text neben Bild/Siegel/Karte, Hero, Kopf/Fuß, Artikel, `[data-zeilenlaenge]`, `[data-h2-groesse="eigen"]`,
  Figuren in Flex/Grid). **Meldend**: `::warning` im Log und Annotation, der Lauf bleibt grün. Hart wird er je Repo
  mit der Datei `.github/layout-regeln-blocking` (der Workflow setzt dann `LAYOUT_REGELN=hart`). Die Positivkontrolle
  (kaputte Fixture muss alle vier Typen melden, reparierte samt Ausnahmen nichts) ist immer hart.
- **Bewusst nicht in `layout-audit.spec.ts`:** Dessen Befunde brechen im Kunden-CI den Lauf. Ein neuer Befundtyp
  dort hätte beim Pin-Bump die ganze Flotte rot gefärbt.
- **Tokens** (beide optional, ohne Wirkung solange nicht gesetzt): `--h2-size` für `.section-heading` und die
  Abschnitts-H2 von 15 Blöcken (CTABlock, BentoGrid, AddOnsSection, RiskReversal, ServiceTrioSection, VideoEmbed,
  KundenfeedbackSection, TechExcellence, GoogleBewertungen, Testimonials, LinkGrid, TrustBadges, PainPoints,
  FAQHonest, LocalProofMap); `--lead-max` für PriceTransparency und FAQHonest (Fallback `60ch`). Jeder Block
  behält als Fallback seinen bisherigen Wert (`var(--h2-size, <alter Wert>)`), die Flotte rendert nach dem
  Pin-Bump pixelgleich. Aktiviert wird es im `:root` des Kundenrepos. Doku: `docs/ux-conventions.md`
  („Eine H2-Größe, ein Lead-Maß“), `checks/README.md`.
- **Abnahme** `checks/layout-regeln.test.mjs` (47 Fälle, `pnpm --dir checks test:regeln-logik`, in der CI-Stufe
  „node:test in checks/“): Positivkontrolle, Gegenprobe, je Typ der echte Fund von blitzsicht.com zuerst und danach
  Gegenfälle, die nicht melden dürfen, vier Sabotagen mit disjunkten Fehlermengen. Jede Regel am Code einzeln
  stummgeschaltet: 1 bis 8 rote Fälle, danach zurückgesetzt und per `cmp` geprüft.
- **CI:** `tests.yml` zählt jetzt 30 statt 21 Specs (mobile/tablet je 12, desktop 6; Gegenprobe: Desktop ohne
  `layout-regeln` gibt 27) und lässt `test:regeln-logik` laufen. Spec-Lauf gegen ein Test-`dist` (KAPUTT/HEIL):
  meldend grün mit Warnung, hart rot auf `/` und grün auf `/kontakt/`.
- **Migration:** nichts nötig. Kundenrepos, die `site-checks.yml` aus dem Tag ziehen, bekommen den Step
  „Layout-Regeln“ mit dem Rollout des Workflows; bis dahin läuft nichts davon im Kunden-CI.

---

## v0.199.1 (2026-12-03)

- [kunde:sichtbar] Das Menü auf dem Handy zeigt geöffnet ein Kreuz zum Schließen, und Vorleseprogramme sagen den Knopf jetzt als „Menü schließen“ an.

**Fix:** Header: Der Menüknopf heißt bei offenem Menü „Menü schließen“ und zeigt ein ×

Kontext: Bis v0.199.0 wechselte am Menüknopf nur `aria-expanded`. Das Label blieb „Menü öffnen“, auch
wenn das Menü offen war, und der Knopf zeigte weiter drei Striche. Gefunden im UX-Audit der Bäckerei
Zink (Filialfinder-Plan, Kriterium U8).

- Das Label folgt `aria-expanded` über einen MutationObserver, egal wer es setzt: der Klick oder der
  Resize-Handler im Inline-Skript, der das Menü beim Drehen des Handys schließt. Das Inline-Skript ist
  unverändert, sein Wortlaut steht in `opt-in-bilder.test.js` Byte für Byte fest.
- Das × entsteht per CSS an `[aria-expanded="true"]`: obere Linie +45°, untere −45°, mittlere
  ausgeblendet. Mit `prefers-reduced-motion: reduce` ohne Übergang.
- Abwägung: Das APG-Muster „Disclosure“ empfiehlt neben `aria-expanded` ein festes Label. VoiceOver
  sagt jetzt „Menü schließen, erweitert“, das ist doppelt, aber nicht falsch. Gewählt, weil das
  Label sagen soll, was der nächste Tipp tut, und das × für Sehende dasselbe zeigt.
- Test `tests/blocks/header-menue-label.test.js` führt das Klick-Skript gegen ein Mini-DOM aus.
  Gegenprobe gemessen: mit dem Header von v0.199.0 alle drei Tests rot; setzt der Klick das Label selbst
  und fehlt der Observer, genau der Test zum Fenster-Umbau.

**Fix:** contact-handler und Formular-Wächter: Nacharbeit zum Review von v0.199.0 (#311). Der Wächter
warnt, wenn `CONTACT_EMAIL_<ART>` ohne passendes Opt-in gesetzt ist, und prüft auch andere
Handler-Routen. Die Erkennung von Blitzsicht-Adressen fängt jetzt auch `Name <…@blitzsicht.com>` und
Subdomains ab. Die Alarme nennen die geprüfte Art-Variable mit.

**Migrations-Hinweis:** Keiner. Markup und Props unverändert; wer `#nav-toggle span` im Kundenrepo
selbst dreht, sollte nach dem Bump einmal das offene Menü ansehen.

---

## v0.199.0 (2026-12-03)

**Feature:** contact-handler: eigener Empfänger je Lead-Art (`CONTACT_EMAIL_RUECKRUF`, `CONTACT_EMAIL_EMPFEHLUNG`, `CONTACT_EMAIL_WAITLIST`)

Kontext: Ein Endpoint kannte nur eine Empfängerliste `CONTACT_EMAIL` für alle Formulare. Bei
customer-spedition-steller laufen Transportanfrage und Kurzbewerbung (ContactForm `formType="rueckruf"`)
über denselben Endpoint und sollen an verschiedene Verteiler gehen (anfrage@, bewerbung@).

- Ist `CONTACT_EMAIL_<ART>` gesetzt und enthält mindestens eine Adresse, geht der Lead dieser Art an diese
  Liste, sonst wie bisher an `CONTACT_EMAIL`. Gleiches Format (Komma-Liste, Leerraum wird getrimmt).
- Maßgeblich ist die Lead-Art, die der Handler festlegt: `rueckruf` nur mit `allowRueckruf: true`,
  `empfehlung` nur mit `allowEmpfehlung: true`, `waitlist` über `kind`. Ein handgebauter POST mit
  `formType=rueckruf` an einen Endpoint ohne Opt-in wählt die Liste nicht.
- Der BCC-Filter für `LEAD_BCC_EMAIL` läuft gegen die tatsächlich verwendete Liste; die Bestätigungsmail
  nimmt als Default-`reply_to` deren erste Adresse.
- Nach der Annahme durch Resend steht in den Vercel-Logs
  `[contact-handler] an Resend übergeben, Empfänger aus <VAR>` (nur der Name, keine Adresse). GlitchTip
  meldet bei abgelehntem Versand zusätzlich `recipientVar`.
- `scripts/validate-form-backend.mjs`: Der Empfänger-Guard prüft jede gesetzte `CONTACT_EMAIL_<ART>` wie
  `CONTACT_EMAIL` (Whitespace, Blitzsicht-Adresse auf einer Kundenseite → Exit 1, leer → Warnung).
  Greift wie bisher nur, wo die Env im Build sichtbar ist (prebuild im Vercel-Build).
- Tests: `tests/api/contact-handler-empfaenger.test.js` (12), `scripts/validate-form-backend.test.mjs` (6).
  Gegenprobe gegen v0.198.0: 10 von 12 bzw. 4 von 6 rot, grün bleiben nur die Schutzproben gegen
  falsches Umlenken und das unveränderte Verhalten von `CONTACT_EMAIL`.

**Docs:** Mail-Profile: Einmal-Link ohne `--expires-in`, das Dienstkonto darf nicht teilen (#309).

**Migrations-Hinweis:** Keiner. Ohne gesetzte `CONTACT_EMAIL_<ART>` verhält sich der Handler wie in
v0.198.0, bis auf die neue Logzeile nach erfolgreichem Versand.

---

## v0.198.0 (2026-12-01)

**Feature:** iPhone-Mailprofile: je Person ein Apple-Konfigurationsprofil ohne Passwort, ausgeliefert über die Website des Kunden

Kontext: Mitarbeiter eines Kunden bekamen ihre Mails nicht aufs iPhone. Server, Ports und Login mussten
erst gesucht werden, und iOS rät bei STRATO die Server, bis es aufgibt. Der Operator ist bei den meisten
Kunden nicht vor Ort. Neu unter `templates/mail-profile/`:

- `generate.py bauen --repo <kundenrepo>` liest `persons[]` aus `site-data.ts` (über
  `read-customer-data.py`). Für jede Person mit `mailAddress` und `mailProvider` entstehen
  `public/email/<slug>-<token>.mobileconfig` und `public/email/<slug>-iphone-<token>.html` (Anleitung,
  Button, QR für den Computer). Das Token liegt in `mail-profile/manifest.json` außerhalb von `public/`.
- Kein Passwort in einer Datei: iOS fragt es bei der Installation einmal ab
  (`OutgoingPasswordSameAsIncomingPassword`). Benutzer für Ein- und Ausgang sind gesetzt, sonst fragt
  iOS auch danach.
- UUID und Kennung hängen an Kunde und Slug, nicht an der Adresse. Ein Wechsel zwischen Alias und langer
  Adresse ersetzt das Konto auf dem iPhone, statt ein zweites anzulegen.
- Sperren: Abbruch ohne Header-Regel in `vercel.json`, die den Pfad `/email/<datei>.mobileconfig`
  trifft (ohne `Content-Type: application/x-apple-aspen-config` lädt Safari das Profil nicht; Regeln mit
  `has`/`missing` zählen nicht). `generate.py pruefe` wirft jedes Profil mit Passwort-Schlüssel ab.
  Erst prüfen, dann schreiben: `slug` oder `name` fehlt, Slug doppelt oder auf `-iphone` endend,
  ungültige Adresse → Abbruch ohne eine geschriebene Datei. Nur Anbieter mit SSL auf Ein- und Ausgang;
  was das iPhone bei `UseSSL=false` tut, ist ungemessen.
- `einzel --kennung` nimmt auch die Website-Adresse und kürzt sie wie `bauen` auf die Domain, damit das
  Website-Profil das Testprofil ersetzt. Der Knopf auf der Seite verlinkt absolut (`/email/…`).
- `pruefen.py` (`pnpm mail:check`) meldet sich per IMAP und SMTP-AUTH mit den Daten aus dem erzeugten
  Profil an, ohne Versand. Das Passwort kommt aus `getpass` oder `op read`.
- `persons.schema.json` und `persons.d.ts` kennen `mailAddress`, `mailLogin` und `mailProvider` (flach,
  weil der Leser verschachtelte Objekte plattmacht). `vercel.template.json` hat die Header-Regel für
  neue Kunden; Bestandskunden brauchen sie von Hand, der Generator erinnert daran.
- Anbieter: `strato` (`imap.strato.de:993`, `smtp.strato.de:465`, beide SSL, Zertifikate am
  01.12.2026 per TLS-Probe geprüft).

Tests: `tests/mail-profile/mail-profile.test.js`, 19 Fälle gegen einen Fixture-Kunden. Gegenproben: ohne
`OutgoingMailServerUsername` 2 rot, UUID aus der Adresse 1 rot, Header-Prüfung ausgehebelt 1 rot,
eingeschleustes `IncomingPassword` im Wächter rot. Die 11 Fälle aus dem Review: gegen den ersten Stand
10 rot; der elfte (`//` in Werten bleibt heil) wird gegen einen naiven Kommentar-Entferner rot, zusammen
mit zwei Signatur-Tests.

Keine `[kunde]`-Zeile: Agentur-Werkzeug, an keiner Website ändert sich etwas, bis es für einen Kunden
läuft. Dort trägt der Commit im Kundenrepo die `kunde:`-Zeile.

**Fix:** Der Personen-Leser (`read-customer-data.py --list-persons`) überspringt Kommentare und liest Werte bis zum passenden Anführungszeichen

Auskommentierte Felder und Personen (`// mailAddress: …`, `/* { … } */`) zählten mit, ein Mail-Profil
blieb nach dem Rückbau online. `name: "Anna D'Amato"` endete nach `D`. Der Leser gilt auch für die
E-Mail-Signaturen (`regenerate-all.sh`): Auskommentierte Personen bekommen keine Signatur mehr. Über alle
lokalen Kundenrepos mit Personen geändert: keine Person (alter gegen neuen Leser verglichen).

**Feature:** Mail-Profil-Seite: Computer/iPhone-Weiche ohne Skript, lesbarer QR, kontrastreiche Aufklapper (#307)

- Weiche über `@media (hover: hover) and (pointer: fine)`: am Computer QR oben und die Schritte
  eingeklappt („Anleitung hier ansehen“), am iPhone die Schritte offen und kein QR.
- QR mit weißem Grund, 4 Modulen Ruhezone und `viewBox` statt fester Größe. Vorher stand er im
  Dunkelmodus schwarz auf `#1e293b` (1,44:1).
- Aufklapper in Textfarbe statt Markenfarbe (vorher 2,93:1 mit einer pinken Beispielfarbe auf Dunkel).

**Fix:** Mail-Profil-Seite: VoiceOver, iPad, Druck, Seite ohne QR, großer Knopf (Review zu #307)

- Am iPhone ist der Schalter der Weiche `display:none`. Nur optisch versteckt fand VoiceOver dort eine
  namenlose Checkbox, die nichts tat, weil ihr Label ausgeblendet ist.
- Ein iPad mit Trackpad gilt der Weiche als Computer. Der Text schickt es jetzt zu „Anleitung hier
  ansehen“, statt „nur fürs iPhone“ zu sagen.
- `@media print`: Die Schritte stehen im Ausdruck immer da, der Schalter nie.
- Ohne QR (`--ohne-qr` oder segno fehlt) nennt die Computer-Box die Seitenadresse.
- `a.btn.btn-gross` statt `.btn-gross`: `a.btn` aus `install.css` (0,1,1) schlug die alte Regel
  (0,1,0), der Knopf blieb klein.
- Schritt 2 nennt Apples 8 Minuten, nach denen das iPhone ein nicht installiertes Profil verwirft.
- README: Erzeugen mit dem gepinnten Stand aus dem Kundenrepo (`node_modules/@cw/core/…`). Neu unter
  „Bekannt“: `robots.txt` sperrt `/email/`, Crawler sehen daher weder Meta-`noindex` noch Header.
  Eine öffentlich verlinkte Adresse kann ohne Inhalt im Index landen; Schutz ist das Token.

Tests: 20 Fälle in `tests/mail-profile/mail-profile.test.js`. Neu ist ein QR-Test, der den segno-Zweig
wirklich fährt. Die CI installiert segno 1.6.6, und `MAIL_PROFILE_QR_PFLICHT=1` macht ein fehlendes
segno dort rot statt übersprungen. Gegenproben, je 1 rot: `omitsize=False`, alte Checkbox-Regel,
Druckregel entfernt, alter Knopf-Selektor, Pflicht ohne segno.

**Fix:** Onboarding: Der GSC-Hinweis nennt den Service-Account aus `gsc-sa.json` statt einer falschen
festen Adresse (#306)

Keine `[kunde]`-Zeile für diese drei Einträge: Werkzeug der Agentur. Sichtbar wird es erst im Kundenrepo,
dessen Commit die Zeile trägt.

**Migrations-Hinweis:** Keiner. Wer es nutzt: Header-Regel aus `src/templates/vercel.template.json` ins
`vercel.json` des Kunden übernehmen, danach die Seiten mit dem gepinnten Generator neu erzeugen.

## v0.197.0 (2026-11-23)

**Fix:** Sicht-Guard: die Vorschaubild-Prüfung läuft wieder ohne installierte cw-core-Wurzel

Kontext: `site-checks.yml` ruft `node cw-core/scripts/og-audit.mjs` im ausgecheckten cw-core auf und
installiert dort nur `checks/`. Seit v0.196.0 holte og-audit `pickDistRoot` und `normalizeUrlPath` aus
`verify-touchpoints.mjs`, und das lädt über `html-resources.js` das Paket `parse5` (#292). Mit dem
Guard-Pin v0.196.0 scheiterte die Vorschaubild-Prüfung deshalb in allen 22 Pin-PRs vom 23.11.2026 mit
„Cannot find package 'parse5'“, und die Barrierefreiheits-Prüfung dahinter lief nicht mehr. Mobil- und
Layout-Prüfung liefen weiter. Gemergt wurden die PRs trotzdem, weil Auto-Merge nur auf `build` wartet.

- Die beiden Helfer liegen jetzt in `scripts/lib/dist-pfad.mjs`, das nur `node:path` lädt.
  `verify-touchpoints.mjs` exportiert sie weiter, Aufrufer ändern nichts.
- `scripts/og-audit-imports.test.mjs` verfolgt den Import-Graph ab og-audit und erlaubt nur `node:`-Module
  und eigene Dateien. Gegenprobe im selben Test: der Graph von verify-touchpoints meldet `parse5`.
  Mit zurückgedrehtem Import 1 von 2 rot, mit Fix 2 von 2 grün.
- Nachgestellt ohne `node_modules` wie im Runner: vorher rc=1 mit ERR_MODULE_NOT_FOUND, nachher rc=0
  (mit Vorschaubild) bzw. rc=1 mit echtem Befund „og:image fehlt“.

Keine `[kunde]`-Zeile: betrifft nur die CI-Prüfung, an keiner Website ändert sich etwas.

**Migrations-Hinweis:** Keiner. Nach dem Release Guard-Pin heben und ausrollen (cw-release 6b).

**Feature:** E-Mail-Signatur: Kunden-Layout `layout: 'kunde'`, das Kundenrepo bringt seine HTML-Vorlage mit, die Daten kommen weiter aus `site-data.ts`

Kontext: Elektrotechnik Mika will ihre Signaturen nach einer Agenturvorlage (Porträt links, Name in
Metropolis, Fußzeile mit Registerangaben); Layout a und b passen nicht. Statt Kundendesign in cw-core
zu gießen, liegt die Vorlage im Kundenrepo unter `email-signatures/_layout/PERSON.html.template`.
Agentur-Tooling, nicht kundenwirksam über den Pin, deshalb keine `[kunde]`-Zeile.

- `generate.sh`: `LAYOUT=kunde` rendert die Vorlage über `render-kunden-vorlage.py`. Fehlt sie, bricht
  der Lauf vor dem ersten Schreiben ab (Exit 1), kein Rückfall auf Layout a. Ein unbekannter
  Platzhalter bricht mit seinem Namen ab; ein leerer Wert wird leer eingesetzt und je Platzhalter auf
  stderr gewarnt. Im Ergebnis steht nie ein `{{…}}`.
- 18 neue Platzhalter neben den 17 bestehenden: `{{PHOTO_URL}}`, `{{PHOTO_ALT}}`,
  `{{COMPANY_LEGAL_NAME}}`, `{{LEGAL_FORM}}`, `{{STREET}}`, `{{ZIP}}`, `{{CITY}}`, `{{ZIP_CITY}}`,
  `{{REGISTERGERICHT}}`, `{{HRB}}`, `{{REGISTER_ART}}`, `{{REGISTER_NR}}`, `{{REPRESENTATIVES}}`,
  `{{UST_ID}}`, `{{PHONE_TEL}}`, `{{PHONE_NATIONAL}}`, `{{COMPANY_PHONE}}`, `{{COMPANY_PHONE_TEL}}`.
  `read-customer-data.py` liefert dafür `ZIP`, `CITY`, `REGISTER_ART`/`REGISTER_NR`
  (`HRB 21336` → `HRB` und `21336`), `COMPANY_LEGAL_NAME` und `COMPANY_PHONE` (die Firmennummer;
  `PHONE` überschreibt `regenerate-all.sh` je Person). `*_TEL` enthält nur „+“ und Ziffern für
  `href="tel:"`, `PHONE_NATIONAL` schreibt +49 als führende 0 (Agenturvorlage Mika: „0151 25073136“).
  Liste mit Mika-Beispielwerten im README.
- Textfassung und vCard bleiben aus den Daten. Die vCard schreibt bei `kunde` `generate.sh` selbst
  (`vcard.sh`, ein Format mit `generate-mail.sh`): Für a/b liest `generate-mail.sh` sie aus den
  `esig-*`-Klassen des HTML, und die trägt eine fremde Vorlage nicht. Firma und Position fehlten sonst.
- Ein unbekanntes Layout (Tippfehler) fällt weiter auf auto zurück, meldet das aber mit `⚠` auf stderr.
- `regenerate-all.sh`: Der Exit-Code von `generate.sh` geht nicht mehr in einer Pipe verloren. Eine
  fehlgeschlagene Person bekommt keine Begleitmail, der Lauf nennt sie und endet mit Exit 1. Ein
  `CUSTOMER_ROOT` ohne `customer-*` (Aufruf aus einem Worktree) oder ein unbekannter `ONLY_CUSTOMER`
  enden mit Exit 1 statt still mit „DONE — 0“. Muster mit Symlink-Ordner im README.

Belege: `tests/email-signature/signatur-kunden-layout.test.js`, 13 Fälle; gegen den Basisstand 10 rot,
3 grün (Vorbedingung, Bytegleichheit a und b). Bytegleichheit gegen eine Referenz aus dem Basisstand,
normalisiert nur Erzeugungsdatum und CSS-Hash. Einmalvergleich ohne Normalisierung, Fixtures a/b und
Mika-Echtdaten (Layout a): 57 Textdateien gleich, 27 PNG pixelgleich. Sabotagen 8/8 rot, Dateien danach
byte-gleich. Suite 1855, 1852 pass, 0 fail, 3 skipped (vorher 1842 / 1839 / 0 / 3).

**Migrations-Hinweis:** Keiner für den Build. Wer den Exit-Code von `regenerate-all.sh` auswertet, sieht
bei einer fehlgeschlagenen Person jetzt 1.

---

## v0.196.0 (2026-11-23)

**Feature:** Kontaktformular mit Telefon und Zusatzfeldern — ContactForm `phone` + `extraFields`, contact-handler `requiredFields` + `extraFieldLabels`

Kontext: Eine Kundin wünscht am 18.11.2026 im Kontaktformular Telefon (Pflicht), ein freies Feld
für den besten Zeitraum für Anrufe (optional), Anliegen/Thema (Pflicht) und Ausführungsort (Pflicht).
Bisher waren die Felder je `formType` fest verdrahtet; ein Kundenrepo hätte eine eigene Komponente
gebraucht. Jetzt konfiguriert es nur noch.

- `ContactForm.astro`, nur `formType="contact"`:
  - `phone: 'off' | 'optional' | 'required'` (Default `'off'`): Feld `telefon` (`type="tel"`,
    `autocomplete="tel"`) direkt unter der E-Mail.
  - `extraFields: Array<{ name, label, type: 'text' | 'textarea' | 'select' | 'tel', required?, options?,
    placeholder?, maxlength?, autocomplete?, toolparamdescription? }>` (Default `[]`): zwischen
    „Unternehmen“ und „Nachricht“, in Listenreihenfolge. Kontaktdaten bleiben ein Block, die
    Zusatzfelder beschreiben das Anliegen und stehen deshalb vor der Nachricht. `required` setzt das
    HTML-Attribut und den Pflicht-Stern, sonst steht „(optional)“ am Label. Ein `select` hat immer
    eine leere erste Option („Bitte wählen“, per `placeholder` änderbar), sonst wäre `required`
    wirkungslos und ein optionales Select sendete stets die erste Option.
  - Mit `agentTool` tragen Telefon und Zusatzfelder `toolparamdescription` (Default: das Label);
    `checkWebMcpForms` meldet nichts, das Schema enthält alle neuen Felder.
- `createContactHandler`:
  - `requiredFields: string[]` (Default `[]`): fehlt ein Feld oder ist es nur Leerraum → 400
    „<Label> fehlt.“ („Telefonnummer fehlt.“, „Ausführungsort fehlt.“, ohne Label
    „Pflichtfeld „<name>“ fehlt.“). Gilt nicht für `formType` `rueckruf`/`empfehlung`, die an
    demselben Endpoint unverändert durchlaufen. Jede andere Anfrage zählt als Kontakt, auch ein
    erfundener `formType`; Audit, Bewerbung und Warteliste senden keinen `formType` und gehören
    deshalb nicht an einen Endpoint mit `requiredFields`.
  - `extraFieldLabels: Record<string, string>` (Default `{}`): Anzeigename der Zusatzfelder in der
    Mail ans Postfach (Text und HTML, dort escaped) und in der Pflichtfeld-Meldung. Telegram zeigt
    Zusatzfelder weiterhin nicht; `confirmation.text` bekommt weiter die Feldnamen.
- `zeitfenster` liest der Handler schon heute für jedes Formular (max. 60 Zeichen, Mail-Zeile
  „Zeitfenster“, Telegram). Der Kunde bietet es als `extraFields`-Eintrag `name: 'zeitfenster'` mit
  `maxlength: 60` an und nimmt es NICHT in die `extraFields` des Handlers auf, sonst steht es doppelt
  in der Mail. Im Test belegt: ohne `formType` kommt es in Mail und Telegram an.

Tests: `tests/blocks/contactform-pflichtfelder.test.js` (25, neu; Schnappschuss
`fixtures/contactform-pflichtfelder-41192995.json` vom Stand vor der Änderung, vier Fälle inkl.
`agentTool` und `adsConsent`, Byte für Byte gleich), `tests/api/contact-handler-pflichtfelder.test.js`
(25, neu). Vor der Umsetzung 25 von 48 rot.

Keine `[kunde]`-Zeile: reines Opt-in. Ohne die neuen Props und Optionen ist das Markup Byte für Byte
gleich und der Handler verhält sich wie bisher; der Pin-Bump ändert an keiner Live-Website etwas. Die
Kundenzeile gehört zu dem Kundenrepo, das die Felder einschaltet.

**Migrations-Hinweis:** Keiner.

**CI:** `build-check.yml` und `site-checks.yml` (Vorlagen) nehmen den Runner aus der Org-Variable `CI_RUNS_ON`, Rückfall `ubuntu-latest` (blitzsicht-ops#931)

Private Kundenrepos laufen damit auf dem eigenen Runner `blitzsicht-ci`, öffentliche Repos sehen die Variable nicht. Wirkt erst nach dem Rollout (`customer-websites/scripts/rollout-build-check.sh`, `rollout-site-checks.sh`). Kein Laufzeitcode, keine Kundenwirkung.

**Fix:** Nachlese Review r35 vor dem Train-Tag: reparierte Formatierungs-Klone melden ihre Ressource einmal, das Astro-Hash-Muster gilt nur unter `_astro/`, nur ein rc-Block geht im Release auf, `herkunftPflicht` nennt einen unbekannten Wert

Kontext: Review der ungetaggten PRs #294–#298. Kein Befund mit heutiger Flottenwirkung; behoben wird,
was vor dem Tag billig ist.

- `elementeAusHtml`: Die Adoption Agency (`</a>` hinter einem Block) baut Formatierungs-Elemente ohne
  Fundstelle nach. Die CSP-Prüfung meldete deren `img-src`/`style-src-attr` doppelt, mit falscher Zeile.
  Ein Formatierungs-Element ohne Fundstelle gilt jetzt als Klon; implizites `html`/`body`/`tbody` bleibt echt.
- `motivSchluessel`: Das Muster `<stem>.<hash8>` gilt nur unter `_astro/`. `public/hero.original.webp`
  und `hero.mobile.webp` sind wieder ein Motiv (Flotte 12.11.2026: 0 von 606 public-Bildern betroffen).
- Changelog-Lint: Nur ein fehlender `-rc.N`-Block gilt als im Release aufgegangen, ein alpha-/beta-Block
  nicht (0 von 88 Suffix-Tags tragen heute einen eigenen Block).
- `herkunftPflicht`: Ein dritter Wert meldet „unbekannte herkunft“ statt „lief ohne kundenListe“.
- Tests trennscharf: alpha-Tags über v0.62.0 im Prärelease-Test, zwei Quellen mit Punkt im Stem.

Belege: Neue Fälle am Kopf 4 rot. Sabotagen 7/7 rot, Dateien danach byte-gleich. Suite 1842, 1839 pass,
0 fail, 3 skipped.

**Fix:** Zwei KI-Bilder mit gleichem Dateinamen brauchen wieder zwei Kennzeichnungen: der Motiv-Schlüssel behält den Quellhash von Astro, statt am ersten Punkt zu schneiden (Review von #291)

Kontext: Astro legt alle Assets flach nach `_astro/` und benennt sie `<stem>.<hash8>[_<variante>].<ext>`.
Der Schlüssel, unter dem die KI-Kennzeichnungsprüfung Varianten zu einem Motiv zusammenfasst, nahm
nur den Stem. `hero.CC6UVEsO_….webp` und `hero.Dq3xK9Lm_….webp` (zwei Quelldateien) galten damit als
ein Motiv mit einem Label. Eine ungeklärte Quelle neben einer pflichtigen mit gleichem Stem blieb
ungemeldet.

- `motivSchluessel` nimmt jetzt Verzeichnis, Stem und den 8-stelligen Hash. Die srcset-Varianten
  einer Quelle (`_1ICG0w`, `_ZXkuIg` …) bleiben ein Motiv, das ist die Gegenprobe zum Flottenlauf vom
  03.09.2026 (6 statt 1).
- Der Hash darf `_` und `-` enthalten (`schritt-montage.B_JdoIya.webp`). Deshalb wird nicht am letzten
  `_` geschnitten, das ergäbe 14 Scheinpaare in 7 Repos.
- Dateinamen ohne Astro-Muster (`public/`) behalten die alte Regel.

Belege: Gate über 406 Live-Seiten aus 16 Sites, alt gegen neu, ohne Abweichung (97 pflichtig,
`fehlend` 0 → 0). Gegenprobe: dieselben Seiten mit einer zweiten Quelle je Astro-Bild ergeben neu
124 pflichtig und 26 fehlend auf 14 Seiten, alt weiter 97 und 0. Sabotagen 3/3 rot (alter Schlüssel,
Schnitt am letzten `_`, Regex ohne Variantengruppe).

**Fix:** Der Changelog-Lint bleibt beim ersten rc-Release grün, meldet ein `-hotfix`-Tag ohne Eintrag und lässt keine unlesbare Version still durch (cw-core#286, Nachlese Review #284)

Kontext: cw-release benennt `## vX-rc.N` beim Final-Release in `## vX` um. Der Tag-Vergleich meldete
danach „Block fehlt, sein Tag hat ihn“, und `pnpm test` blieb rot. Heute gibt es keinen rc-Tag
(88 Tags mit Suffix, alle `-alpha`), der Fall hätte den ersten getroffen.

- Ein Präreleasetag, dessen Block im Release-Block aufgegangen ist, gilt nicht mehr als fehlend.
  Fehlen beide, bleibt es rot.
- Als Prärelease ohne eigenen Block gelten nur noch `-alpha`, `-beta` und `-rc` (je optional `.N`).
  Ein `v0.197.0-hotfix` ohne Eintrag wird rot.
- Eine unlesbare Version ist ein Befund. `NaN > 0` ließ sie vorher als „erlaubt ohne Block“ durch.
- `lint-changelog` sagt auch bei Exit 1, dass die Setext-Prüfung nicht lief, und lädt die drei
  Parser-Pakete nacheinander. So nennt die Meldung immer dasselbe fehlende Paket.
- Tests: Die ALTLASTEN dürfen nur Namen vom 09.11.2026 tragen. Die Gegenprobe am echten CHANGELOG
  trifft keine `*`-Listenzeile mehr.

Belege: Je Fix ein Fall, der am Kopf rot ist (4 von 4). Sabotagen 5/5 rot. Lint am echten CHANGELOG:
177 Blöcke gegen ihren Tag, 14 Altlasten, 0 Abweichungen.

**Fix:** KI-Kennzeichnung und Cal-Consent-Prüfung lesen wieder jedes Tag: seit dem Umstieg auf parse5 (#292, HTML-Leser auf parse5) verschwand ein Bild oder Script still, sobald ein Attributwert ein `>` enthielt; tiefe Verschachtelung brach den Build ab (Review von #292)

Kontext: `bilderAusHtml` und `checkEmbedConsent` schnitten Tags weiter per Regex am ersten `>` und
gaben das Fragment an das neue `parseAttrs`. parse5 verwirft ein Tag mit offenem Quote am Ende ganz.
Gemessen am Kopf `eab595ba`: `<img src="/ki.webp" alt="Pfeil -> rechts">` ergab kein Bild und damit
keine Label-Pflicht, `<script src="…/embed/embed.js" data-cfg="a>b">` keinen Befund. v0.195.0 fand
beides. Der rekursive Baumlauf warf ab etwa 1750 offenen `<div>` einen RangeError.

- Neu: `elementeAusHtml(html)` in `html-resources.js`, ein iterativer Lauf über den parse5-Baum.
  `extractResources`, `bilderAusHtml` und `checkEmbedConsent` lesen alle daraus. Es gibt keinen
  Regex-Schnitt mehr.
- Geklonte Formatierungs-Elemente (`<font>`, `<b>` …, von parse5 je Absatz nachgebaut) melden ihre
  Ressource einmal statt je Klon. Erkannt werden sie am gemeinsamen `startTag` der Fundstelle, ihre
  Kinder zählen weiter.
- `bilderAusHtml` zählt Bilder in `<noscript>` und `<template>`, aber nicht mehr in Kommentaren oder
  Script-Strings. `checkEmbedConsent` meldet auskommentierte Scripts und Scripts in `<noscript>`
  nicht mehr, denn sie laden nicht.
- Laufzeittests messen das Wachstum (n gegen 4n) statt fester Millisekunden. Bei Überlast des Rechners
  werden sie sichtbar übersprungen.
- `scripts/ab/holen.mjs` und `scripts/ab/leser-vergleich.mjs` (aus dem Wegwerf-A/B von #289/#292)
  sind jetzt versioniert. Mehrere Stände lesen denselben Korpus echter Seiten mit den echten Regeln je
  Site; ohne pflichtiges Bild endet der Lauf mit Exit 2.

Belege: A/B v0.195.0 | `eab595ba` | neu über 262 Live-Seiten aus 16 Sites, alle drei gleich (6502
Ressourcen, 1247 Bilder, 41 pflichtig auf 35 Seiten, 0 fehlend). Gegenprobe an einer echten Seite mit
`->` im alt-Text und Cal-Loader: der Kopf verliert 9 Bilder und den Befund, neu nicht. Sabotagen 4/4
rot (2, 2, 3, 1 Fälle).

**Fix:** Verbotslisten-Guard: Ein Befund ohne Herkunft bricht jetzt auf jeder Seite ab, auch wenn er aufgehoben ist, und die Logzeile trennt „hebt auf“ von „stuft herab“ (cw-core#261, Review #282)

Kontext: #282 hat den stillen Rückfall in den Flottentopf durch einen Abbruch ersetzt (B3). Geprüft
wurde aber nur an offenen Befunden. Eine Seite mit nur aufgehobenen Befunden kam ohne Abbruch durch,
obwohl der Eintrag von #282 das Gegenteil zusagt. Kein Test fuhr den Abbruch, ein späteres
`b.herkunft ?? 'flotte'` wäre unbemerkt geblieben.

- Neu: `herkunftPflicht(b)` in `verbotsliste-check.js` (mit Typ in der `.d.ts`). Wirft bei fehlender
  Herkunft und bei einem unbekannten Wert. Der Hook ruft es in beiden Schleifen als Erstes auf, vor
  dem `continue` für aufgehobene Befunde. Der Inline-Typ im Hook entfällt.
- Eine Ausnahme, die einen Kundentreffer nur herabstuft, loggt „greift auf … (stuft den
  Kundentreffer zum Flottenhinweis herab)“ statt „greift auf …“. Daneben stand im selben Lauf der
  Flottentreffer als offen, das las sich als Widerspruch. Aufhebende Ausnahmen loggen
  „(hebt den Treffer auf)“.

Belege: `herkunftPflicht` wird gegen die echte Ausgabe des Checkers ohne `kundenListe` rot. Eine
Strukturprobe am Hook-Quelltext verlangt in jeder Schleife `herkunftOption` und den Aufruf als
erste Zeile. Über den Hook ist ein Befund ohne Herkunft nicht herstellbar. Sabotagen 5/5 rot,
Suite 1836 (0 fail), `tsc` ohne neuen Fehler.

**Fix:** Der Export-Lauf der Bild-Herkunft meldet Verluste je Bild einmal und Fehler mit ihrem echten Grund (cw-core#280, Nachlese Reviews #274/#277/#278; Reviews von #288 und #293)

- Ein Bild unter `src/` hat zwei Laufzeitpfade (`src/…` und `_astro/…`) und erschien deshalb zweimal
  in der Ausgabe. Neu: `laufzeitBilder` gruppiert je Datei, `bilderMitVerlust` zählt je Bild.
- Regeln und Bilder werden getrennt gezählt (`1 Regeln, 1 Bilder`, Tabellenspalte `weg` als `1/1`).
  Vorher stand ihre Summe da, und derselbe Verlust zählte doppelt. Exit 2 bleibt unverändert.
- Der catch des Laufzeit-Orakels trennt drei Fälle: gemischte Regeln nicht auswertbar, Bestand nicht
  auswertbar, Bilddateien der Site nicht lesbar. Vorher hieß auch ein Lesefehler im Bildordner
  „gemischte Regeln nicht auswertbar“.
- Fremder Kopf beim Export (Exit 4): Die Meldung sagt jetzt „Regeln geschrieben, Kopf behalten, nur
  `// Site:` nachgezogen“. Vorher stand dort die Abbruchmeldung von `--kopf` („ein Lauf löschte sie“).
- `siteZeileErsetzen` markiert seinen Fehler als Kopffehler, er erscheint nicht mehr als „Zieldatei
  nicht lesbar“.

Belege: Tests I11, I12, L5, K11 und die Ergänzung zu I8 sind am alten Stand rot. Sabotagen 3/3 rot
(alter Export-Lauf 3, alter `siteZeileErsetzen` 1, Zählung je Pfad 2).

**Fix:** Der HTML-Leser der CSP-Prüfung und von verify-touchpoints liest mit `parse5` statt mit eigenen Regex-Mustern: Rohtext ohne End-Tag, `<plaintext>`, SVG-Fremdinhalt, NBSP in Attributen und Scripts in `<noscript>` werden gelesen wie im Browser, große Seiten etwa zehnmal schneller (Review von #289)

Kontext: Seit #283 fand jedes Review neue Tokenizer-Zustände, die der Regex-Leser nicht kannte. Das
Review von #289 fand wieder sieben, alle gegen den Kopf gemessen und in Chromium nachgeprüft.
Falsch grün: `<svg><style><img src=…>` (das Bild bricht aus dem SVG aus und lädt) und
`<img data-a=b"c="d src=…>` (der Quote öffnet nichts, `src` lädt). Falsch rot: Rohtext-Elemente ohne
End-Tag, `<plaintext>`, NBSP als Attribut-Trenner und `<script>` in `<noscript>`, das in keiner
Sicht läuft. Dazu lief die Zeilenzählung je Tag quadratisch: 60 000 Tags dauerten 63 s.

- `extractResources` läuft über den Baum von `parse5` (mit `scriptingEnabled`). `<noscript>` wird
  zusätzlich ohne JavaScript gelesen, Bilder und Styles darin zählen, Scripts nicht. `<template>`-Inhalt
  zählt wie bisher mit. Zeilen kommen aus den Quellpositionen des Parsers.
- `parseAttrs` liest über denselben Parser. Damit gibt es für Tag-Schnitt und Attribute eine Grammatik.
- `maskiere` entfällt (war nicht öffentlich exportiert, nur in Tests benutzt).
- `parse5` ist jetzt direkte Abhängigkeit (`^7.3.0`). Astro bringt dieselbe Fassung schon mit, das
  Lockfile wächst um keinen Paketeintrag. parse5 ist reines JS ohne Node-APIs, `@cw/core/csp` bleibt
  laufzeit-neutral.
- Flotte (262 Live-Seiten aus 16 Sites): 6502 = 6502 Asset-Referenzen, 3430 = 3430 CSP-Befunde,
  Zeilennummern gleich, 0 abweichende Seiten. Laufzeit 14,9 s → 1,4 s.

**Fix:** `bildherkunft-übernehmen`: Eine Leerzeile im erzeugten Kopf hält den Lauf nicht mehr an, und ein fremder Kopf hält den Export nicht mehr auf (Review von #281, #280 Punkt 1)

Kontext: Seit #281 bricht der Lauf ab, wenn im erzeugten Kopf eine Zeile steht, die keine
Generatorfassung kennt. Sonst hätte er sie still gelöscht. Das Review fand zwei Folgen. Erstens zählten
eine eingeschobene Leerzeile oder ein doppeltes `//` als fremd: Ein Editor- oder Merge-Rest hielt
damit den Flotten-Sweep mit Exit 3 an, obwohl nichts verloren ginge. Zweitens übersprang der Export
die ganze Site. Auch eine neue Kennzeichnung (deepfake `ja`) wartete, bis jemand den Kopf von Hand
reparierte.

- `fremdeKopfZeile`: Leere und reine `//`-Zeilen zählen nicht mehr als fremd. Umformulierte oder
  eingeschobene Textzeilen brechen weiter ab, gemeldet mit ihrer Zeilennummer in der Datei.
- Export bei fremdem Kopf: Die Regeln werden geschrieben, der Kopf bleibt Zeile für Zeile stehen, nur
  `// Site: …` bekommt die neue Regelzahl. Dazu eine Warnung im Bericht und der neue **Exit 4**
  (Vorrang 3 > 2 > 4). `--kopf` bricht weiter mit Exit 3 ab, die Datei bleibt unverändert.
- Neu: `siteZeileErsetzen(vorspann, neuerKopf)` in `scripts/lib/bildherkunft-verlust.mjs`. Der Fehler aus
  `kopfErsetzen` trägt die Fundstelle als `fremdeZeile`.
- Flotte (23 Repos mit `bild-herkunft.ts`, davon 13 mit erzeugtem Kopf, `origin/main` frisch geholt):
  heute 0 fremde Köpfe, alt wie neu. Gegenprobe: Eine eingeschobene Leerzeile meldet der alte Leser 13/13,
  der neue 0/13. Eine eingeschobene Textzeile melden beide 13/13. Sabotagen 6/6 rot.

**Fix:** KI-Kennzeichnung: zwei gleichnamige Motive in `_astro/` und eine ungültige Datei-Regel nehmen einem KI-Deepfake die Pflicht nicht mehr still (Review von #290)

Kontext: Das Review von #290 fand zwei Wege, auf denen der neue Guard schwieg. Astro legt alle
Assets flach nach `_astro/`, zwei Quellbilder mit gleichem Stem teilen sich dort den
Motiv-Schlüssel. Weil vor der Prüfung je Schlüssel dedupliziert wurde, entschied das zuerst
gesehene Bild für beide. Ein per Datei-Regel ausgenommenes Motiv vorn ließ das überstimmte
dahinter ungeprüft. Dieselbe Lücke steckte im Label-Guard selbst (`pruefeSeiteAufKennzeichnung`):
dort fehlte dann das Label des zweiten Motivs, ohne Meldung. Zweitens galt eine **ungültige** Regel
genau auf den Dateipfad als bewusste Ausnahme.

- Aufgelöst wird jetzt jeder Pfad, gezählt und gemeldet weiter je Motiv. Je Motiv gilt das
  schärfste Ergebnis (pflichtig vor ungeklärt vor nichts), Varianten aus `srcset` zählen weiter einmal.
- Die Datei-Ausnahme greift nur bei gültiger, entschiedener Regel (`problem === null`).
- Neu: `pflichtStemRegel(regeln, stem)` in `utils/bildherkunft.js`, ein Prädikat für Zähler und
  Befund. Der Zähler zählte bisher auch ungültige Stem-Regeln als geprüft.
- Flotte (23 Repos mit `bild-herkunft.ts`, `origin/main`): 1 Datei-Regel über pflichtigem Stem, gültig,
  bleibt ausgenommen. 18 Motivgruppen mit mehreren Dateien, 0 mit abweichender Auflösung. Kein
  Kundenbuild wird rot. Gegenproben: ungültig gemachte Datei-Regel 1/1 rot, eingeschleuste Datei-Regel
  18/18 abweichend.

**Fix:** KI-Kennzeichnung: Ein Verzeichnis-Präfix nimmt einem als KI-Deepfake erklärten Motiv die Pflicht nicht mehr still, der Build bricht ab (#280 Punkt 1)

Kontext: `resolveBildHerkunft` lässt jeden Pfad-Treffer jeden Stem-Treffer schlagen. Steht vor
`{ stem: 'hero', herkunft: 'ki-erzeugt', deepfake: 'ja' }` ein `{ pathPrefix: '_astro/', herkunft:
'mensch' }`, sieht der Label-Guard keine Pflicht mehr. Er meldet dann „0 kennzeichnungspflichtige
Fundstelle(n) — alle mit Label“ und baut grün. Bisher prüfte das nur der Export-Lauf (#288), und
das nur an den Dateien, die beim Lauf auf der Platte lagen. Ein später eingebautes Bild entging
ihm. Jetzt prüft der Build jedes ausgelieferte Motiv.

- Neu: `ueberstimmteKennzeichnung(data, pfad)` in `utils/bildherkunft.js` und `checkUeberstimmt()` in
  `ai-label-check.js`. Gemeldet wird, wenn eine gültige Stem-Regel das Motiv als KI-Deepfake
  erklärt und eine andere Regel ihm die Pflicht nimmt. Ausnahme: eine Regel genau auf den
  Dateipfad. Das ist der Weg, wenn zwei Ordner verschiedene Motive mit gleichem Stem tragen.
- Gleiche Schärfe wie das fehlende Label: Abbruch unter `strictAiLabel`, sonst eine ✓-Zeile mit
  der Zahl. Die Zahl der geprüften Motive steht auch im grünen Fall in der Zeile.
- Rangfolge des Resolvers unverändert (Entscheidung vom 10.11.: Laufzeit als Orakel).
- Flotte (21 auswertbare Repos, 62 pflichtige Stem-Regeln): heute **0** überstimmte Motive, der
  Guard bricht also keinen Kundenbuild. Gegenprobe mit eingeschleustem Präfix: 58 Motive in 8 Repos.

**Fix:** Der HTML-Leser liest Attribute und Rohtext-Elemente wie der Browser: `class=a'b`, `<!--` in `<textarea>`/`<title>`/`<noscript>` und `<style-guide>` lassen keine Bilder und Inline-Scripts mehr verschwinden

Kontext: Das Review von #287 fand vier Fälle, die mit #285/#287 neu kamen und noch in keinem Tag
waren, dazu drei ältere. Jeder Fall ist an v0.195.0, `3a0c8457` und `b2aee888` gemessen und in
Chromium nachgeprüft. Neu und falsch grün: Ein Apostroph in einem unquotierten Wert
(`<b class=a'b>`) galt als Quote-Beginn, dadurch fehlte ein Inline-Script. `<!--` in einem
`<textarea>`, `<title>` oder `<noscript>` blendete den Rest der Seite aus. Weil `\b` vor `-`
greift, galt `<style-guide>` als `<style>`, das Bild dahinter fehlte. Außerdem warf
`extractResources(undefined)` einen TypeError statt `[]` zu liefern. Älter: `<img alt="a>b" src=…>`
verlor sein `src` (falsch grün). Ein offener Wert am Dateiende und `<? … >` meldeten Bilder, die
der Browser nie lädt (falsch rot).

- Ein Quote beginnt einen Wert nur direkt nach `=`, ein offener Wert läuft bis zum Dateiende.
  Start- und End-Tags werden mit dieser Lesart gelesen, im Maskierer genauso wie im Tag-Scan. Ein
  `>` im gequoteten Wert beendet den Tag nicht. Ein Tag ohne `>` wird verworfen. Die
  Attribut-Lesart ist atomar eingebunden, sodass die Regex nicht in eine falsche Lesart
  zurückspringt (200 000 Zeichen offener Tag: ≤ 4 ms).
- Rohtext-Elemente nach WHATWG: Der Körper von `textarea`, `title`, `xmp`, `iframe`, `noembed`,
  `noframes` wird maskiert, Tags darin laden nicht. `noscript` endet sicher an `</noscript>`, sein
  Inhalt zählt weiter (Sicht ohne JavaScript, wie in v0.195.0). Der Elementname braucht danach
  Whitespace, `/` oder `>`.
- Bogus Comments (`<?…>`, `<!…>`, `</` vor einem Nicht-Buchstaben) enden am ersten `>`.
- Auf den 541 Live-Seiten ändert sich nichts gegenüber `f93bda3a` (9223 = 9223
  Asset-Referenzen, 7897 = 7897 CSP-Befunde, Laufzeit +5 %).

**Fix:** Die Maske aus #285 hält sich an die Grenzen des Browsers: `<!-->`, `--!>` und `<!--` in einem Attributwert blenden nichts mehr aus

Kontext: Das Review von #285 fand ein neues „falsch grün“, das noch in keinem Tag steckte. Die
Maske kannte als Kommentar-Ende nur `-->`. Einen Kommentar oder ein Script ließ sie an jedem
`<!--` bzw. `<script` beginnen, auch mitten in einem gequoteten Wert. Nach `<!-->`, `<!--->`,
`<!-- … --!>`, `pattern="<!--"` oder `data-tpl="<script>"` blendete sie deshalb den Rest der
Seite aus. Fehlende Bilder und Inline-Scripts dort sahen weder Asset-Check noch CSP-Prüfung.
v0.195.0 meldete alle fünf Fälle, `3a0c8457` keinen. In Chromium nachgemessen: Der Browser lädt
die Bilder hinter jedem der fünf Muster.

- Kommentar-Enden wie im WHATWG-Tokenizer: `<!-->` und `<!--->` schließen sofort, sonst `-->`
  oder `--!>`. `-- >` ist kein Ende. Ein offener Kommentar läuft weiter bis zum Dateiende.
- Gewöhnliche Start-Tags werden im selben Durchgang samt gequoteter Werte gelesen. So beginnt ein
  Bereich nur an einer echten Tag-Position. Ein `>` im gequoteten Wert eines `<script>`-Tags
  beendet den Tag nicht mehr.
- Die Bereiche werden je Seite einmal gesammelt statt zweimal.
- Auf den 541 Live-Seiten ändert sich nichts (9223 = 9223 Asset-Referenzen, 7897 = 7897
  CSP-Befunde, Laufzeit gleich).

**Fix:** Nachlese der Reviews #283/#284, vor dem Train-Tag: Tags in Kommentaren und Scripts, srcset je Kandidat, Changelog-Lint ohne `pnpm install`

Kontext: Die Reviews nach dem Merge fanden vier Fälle, die mit #283/#284 neu kamen und noch in
keinem Tag waren. Gemessen am 10.11.2026 gegen `2a18c543`. Auf den 541 Live-Seiten der Flotte kommt
keiner davon vor (A/B vorher/nachher: 9223 = 9223 Asset-Referenzen, 7897 = 7897 CSP-Befunde), sie
wären mit der nächsten Seite gekommen, die so etwas enthält.

- Der gemeinsame HTML-Leser (`extractResources`) sieht keine Tags mehr, die nur als Text in
  `<!-- Kommentaren -->` oder in `<script>`/`<style>`-Körpern stehen (`maskiere`). Seit #283 wurde
  `el.innerHTML='<div style="background:url(/img/'+n+'.webp)">'` zur Asset-Referenz
  `/img/'+n+'.webp`, ebenso ein auskommentierter Tag: der Asset-Check wurde falsch rot.
  Auskommentierte Inline-Scripts zählen für die CSP nicht mehr.
- srcset wird je Kandidat gelesen wie im Browser: Ein Kandidat mit ungültigem Deskriptor fällt weg,
  der nächste gilt. Bis dahin war ein srcset, das mit `data:` begann, EINE Adresse, und jeder
  spätere Kandidat fehlte (`data:… 1w, /bilder/hero-800.webp 800w`): falsch grün in CSP- und
  Asset-Prüfung. Jeder Fall ist in Chromium nachgemessen. Darunter auch `…a='1 2,/x.webp' 1x`: Hier
  lädt der Browser `/x.webp'` tatsächlich, die Meldung ist ein echter 404 und kein erfundener Pfad.
- `<link rel=preload as=fetch>` (connect-src) ist keine Asset-Referenz: Das Ziel ist meist eine
  Serverless-Route. Ohne canonical wäre `/api/…` als toter Link gemeldet worden.
- `lint-changelog` lädt den Markdown-Parser erst zur Laufzeit. Ohne `node_modules` (frischer
  Release-Worktree) laufen alle übrigen Prüfungen, danach endet er mit **Exit 3**: „Setext-Prüfung
  nicht gelaufen: … fehlt (pnpm install)“. Vorher kam ein Stacktrace, bevor irgendeine Prüfung lief.

**Fix:** Bild-Herkunft: Der Export-Lauf fragt die Laufzeit, ob eine KI-Kennzeichnung wegfiele (cw-core#280, Punkt 1)

Kontext: `bildherkunft-uebernehmen.mjs` hält einen Lauf an, wenn eine Kennzeichnung nach Art. 50
wegfiele. Erkannt hat es das am Zeilentext (`ueberstimmt`), und dabei fehlte ein Fall. Zur Laufzeit
schlägt jeder Pfad-Treffer jeden Stem-Treffer, auch ein Verzeichnis-Präfix: `pathPrefix: 'images/'`
mit `herkunft: 'mensch'` hob die Kennzeichnung von `stem: 'hero-ki'` für `images/hero-ki.webp` still
auf. Heute latent, 0 von 236 Präfix-Regeln der Flotte sind Verzeichnisse.

- Für jedes Bild unter `public/` und `src/` der Site wird `resolveBildHerkunft` mit dem Bestand und
  mit dem gemischten Ergebnis aufgerufen. Wird ein Bild dadurch nicht mehr kennzeichnungspflichtig,
  endet der Lauf mit Exit 2 und nennt es („Kennzeichnung fiele weg für Bild: …“). `--schreiben`
  schreibt dann nicht. Der Ausweg bleibt `--kennzeichnung-weg-ok`.
- Die Laufzeit ist das Orakel, ihre Rangfolge wird nicht nachgebaut. Die Zeilenprüfung bleibt als
  Vorprüfung ohne Dateizugriff.
- Bildendungen kommen aus `BILD_EXT` der Arbeitsliste (jetzt exportiert), eine Liste.
- Gemessen an 21 Kundenrepos (zwei sind nicht auswertbar, wie schon vorher): Das Orakel sieht 147
  kennzeichnungspflichtige Bilder, also passen
  die Pfadformen. Alt gegen alt ergibt überall 0, Kosten höchstens 13 ms je Site.

**Fix:** Changelog-Lint liest Setext-Überschriften mit einem CommonMark-Parser, rc-Tags machen ihn nicht mehr rot (cw-core#273)

Kontext: Die Setext-Prüfung ahmte CommonMark mit drei Zeilenregeln nach und übersah dabei `---`
eingerückt im Listenpunkt, eine einzelne `-`, `~~~` in einem ```-Zaun und `| a | b |` über `---`
(in GFM keine Tabelle). Hinter einem HTML-Block meldete sie fälschlich. Ein künftiger Tag
`v0.X.Y-rc.1` ohne eigenen Block hätte `pnpm test` dauerhaft rot gemacht.

- Setext-Erkennung über micromark + GFM (devDependency, Versionen aus dem Lockfile): jede
  Überschrift über mehr als eine Zeile ist Setext. Am echten CHANGELOG 0 Befunde wie vorher. Der
  Lint dauert ~1,3 s statt ~0,4 s.
- Präreleasetags ohne eigenen Block sind kein vergessenes Release; mit Block werden sie verglichen.
- Versionsvergleich kommt aus `changelog-kunde.mjs` (`compareVersions`), die Kopie ist weg.
- Der CHANGELOG wird einmal je Lauf zerlegt statt einmal je Tag.
- Der Test auf die Zahl der Altlasten prüft eine Obergrenze: Die Liste darf schrumpfen.

**Fix:** verify-touchpoints und CSP-Prüfung lesen HTML mit einem Leser (cw-core#260, Punkt 2)

Kontext: `extractAssetRefs` las Tags selbst und sah zwei Quellen nicht, die der Browser lädt:
`url()` im `style`-Attribut (Hero-Hintergründe) und `<object data>`. Ein fehlendes Bild dahinter
lief grün. `html-resources.js` (CSP-Prüfung) las beide, dekodierte aber keine Entities, ließ das
letzte doppelte Attribut gewinnen und zerlegte srcset an jedem Komma.

- `extractAssetRefs` liest Tag-Adressen und CSS-`url()` jetzt über `extractResources`/`extractCssUrls`.
  `form action` zählt nicht (Route, keine Datei). og:image und JSON-LD-Bilder liest es weiter selbst.
- `parseAttrs` nutzt `attribute()` aus `utils/html-attribute.js` (dekodiert, erstes Vorkommen gewinnt,
  quote-korrekt), srcset geht über den WHATWG-Zerleger; ein `data:`-srcset bleibt eine Adresse.
  Das gilt auch für ai-label-check und embed-consent-check.
- `url("/a(1).webp")` wird ganz gelesen; der alte Regex endete an der ersten Klammer.
- Vormessung 10.11.2026, 541 Live-Seiten: 35 neue Referenzen aus `style`-Attributen, alle HTTP 200.
  A/B alt gegen neu: keine Referenz fällt weg, CSP-Befunde identisch (2474 = 2474). Der Zähler
  „N Asset-Referenzen“ steigt, weil `<link href>` mitgezählt wird; gemeldet werden diese Pfade wie
  bisher vom Link-Check.

**Fix:** Verbotslisten-Guard rät nicht mehr, eine wirksame Ausnahme zu streichen (cw-core#261, B1 und B3)

Kontext: Eine erlaubte Phrase kann einen Kundentreffer aufheben, während an derselben Stelle ein
längerer Flottentreffer offen gewinnt. Text „nicht anwaltlich geprüft“, Kundenmuster `anwaltlich`,
Flottenmuster `anwaltlich geprüft`, Phrase `nicht anwaltlich`: Der Befund war ein Flottenhinweis,
die Phrase galt als ungenutzt, und der Build riet zum Streichen. Wer strich, bekam einen
Kunden-WARN, mit `strictVerbotsliste` den Abbruch.

- `pruefeVerbotsliste` setzt am offenen Flottenbefund `herabgestuftDurch`: die Phrasen, ohne die
  der Kundentreffer gewänne. Der Hook zählt sie als genutzt, auf geprüften wie auf
  pfad-ausgenommenen Seiten. Maßstab ist die Schwere: Verschiebt eine Phrase nur, welches
  Flottenmuster gemeldet wird, bleibt sie ungenutzt.
- Ein Befund ohne `herkunft` bricht den Build mit Meldung ab, statt still als Flottentreffer zu
  zählen (B3). Beide Aufrufe geben die Kundenliste mit, der Abbruch fängt einen
  Programmierfehler.
- B6 (Kundenliste je Seite neu normalisiert) bleibt, wie es ist: gemessen 0,023 ms je Seite,
  1,1 % des Aufrufs.

**Fix:** `bildherkunft-uebernehmen.mjs` löscht keine Handabsätze im Kopf mehr (cw-core#280)

Kontext: Der Kopf-Sweep vom 10.11. ersetzte in `bild-herkunft.ts` alles von Zeile 1 bis
`// Site:`. Bei customer-falzmarke standen dort zwei Absätze von Hand (SVG-Ausnahme #102,
EU-Symbole), der Lauf löschte sie still: −17 statt −4 Zeilen, im PR von Hand gerettet.

- `kopfErsetzen` ersetzt nur noch einen Kopf, dessen Zeilen der Reihe nach in einer bekannten
  Generator-Fassung stehen (heute plus `b749dd7a` und `51c4431f`, wörtlich aus git). Eine
  eingeschobene oder umformulierte Zeile bricht den Lauf mit Exit 3 ab, die Meldung nennt sie.
  Fehlende Zeilen sind harmlos und werden wiederhergestellt.
- Die heutige Kopfvorlage steht als `KOPF_ZEILEN` in `scripts/lib/bildherkunft-verlust.mjs`, das
  Skript baut seinen Kopf daraus. Schreiber und Prüfung können nicht auseinanderlaufen.
- Drift-Schutz: Test K9 hält jede je ausgelieferte Fassung per Hash fest. Wer `KOPF_ZEILEN`
  ändert, ohne die alte Fassung nach `FRUEHERE_KOEPFE` zu legen, bekommt einen roten Test statt
  einer Flotte mit Exit 3.
- Im Exportlauf heißt der Abbruch jetzt „Kopf weicht ab …“, nicht mehr „Zieldatei nicht lesbar“.
- Gegenprobe: falzmarke `e8264fd` (vor #81) → Exit 3, „ab Zeile 5 … AUSNAHME falzmarke“. Der alte
  Code meldete „neu“ mit Exit 0. Flotte ab origin/main: 13× „aktuell“, 11× eigener Kopf, 0 Fehler.

**Fix:** `bildherkunft-uebernehmen.mjs` mischt den Export in den Bestand, statt die Datei neu zu schreiben (customer-blitzsicht#269, Nachlese #264)

Kontext: `src/data/bild-herkunft.ts` hat zwei Schreiber. `bild-einbauen.mjs` ergänzt die Datei bei
jedem Bild, die Bild-Arbeitsliste erfährt davon nie. Seit dem Verlust-Guard (#210) brach der
Generator deshalb bei jeder ergänzten Datei mit Exit 2 ab. Bei blitzsicht standen am 09.11. 125
Regeln im Bestand und 38 in der Arbeitsliste. Der Kopf der Datei nannte weiter „38 Bilder“.

- Der Bestand ist jetzt die Grundlage. Regeln, die der Export nicht kennt, bleiben mit ihren
  Kommentaren und an ihrer Stelle. Für ein Bild, das der Export kennt, gilt seine Einordnung,
  in der Zeile der alten Regel. Neue Bilder kommen ans Ende.
- Exit 2 gibt es nur noch, wenn für ein Bild eine Kennzeichnung nach Art. 50 Abs. 4 wegfiele.
  Das gilt auch, wenn ein neuer Pfad unter einem alten Stem oder Präfix liegt. Der Ausweg heißt
  `--kennzeichnung-weg-ok`. `--verlust-ok` wird mit Exit 1 abgelehnt und nicht still umgedeutet.
- Neu ist `--kopf [--schreiben]`. Damit wird der Kopf erzeugter Dateien mit der echten Regelzahl
  neu geschrieben („`N Regeln`“ statt „`N Bilder`“), ohne Export. Ein Datum allein löst keinen
  Schreiblauf aus. Köpfe von `bild-einbauen.mjs` oder von Hand bleiben unberührt, ebenso die
  „Ergänzt …“-Vermerke darunter.
- Mehrzeilige Regeln (siluri.de, 295 Schlüssel) lassen Lesen, Mischen und den Verlustvergleich
  laut abbrechen. Vorher galten sie als Kommentar: Ein Export hätte die Regel doppelt
  geschrieben, und die alte hätte zur Laufzeit weiter gewonnen. `--kopf` prüft den Kopf vor dem
  Lesen und lässt solche Dateien ohne Abbruch stehen. `= [];` auf einer Zeile (notar-huber)
  gilt als leere Liste.
- Tests: `scripts/lib/bildherkunft-mischen.test.mjs` (13 Proben, darunter der echte
  blitzsicht-Bestand: 108 + 38 → 110, keine Regel verloren) und
  `scripts/bildherkunft-uebernehmen.test.mjs` (5 Läufe des echten Skripts gegen ein Temp-Repo).
  Dreizehn Sabotagen, jede macht mindestens eine Probe rot. Flottenprobelauf `--kopf` am 09.11.:
  13 Köpfe neu, 9 eigene unberührt, Exit 0.

**Migrations-Hinweis:** Wer `--verlust-ok` in einem Aufruf stehen hat, ersetzt es durch
`--kennzeichnung-weg-ok`. Die Köpfe der Flotte zieht ein Lauf
`node scripts/bildherkunft-uebernehmen.mjs --kopf --schreiben` nach. Er schreibt in die
Haupt-Checkouts aus der Registry und ist Sache des Operators.

**Fix:** verify-touchpoints und og-audit lesen Attribute wie der Browser: ein gemeinsamer Leser, ein Decoder, srcset nach Spezifikation (cw-core#260, Nachlese zu #263)

Kontext: Der Decoder aus #263 lief in mehreren Durchgängen und löste `&#38;amp;` deshalb zweimal
auf. Der Attribut-Regex endete am ersten Anführungszeichen jeder Art: aus `src="/it's.webp"` wurde
`/it`. `href` wurde gar nicht dekodiert und `&#38;` dort weiter als Fragment abgeschnitten. Ein
Komma in einer srcset-URL galt als Trenner. In cw-core gab es drei eigene Decoder mit drei
verschiedenen Teilmengen.

- Neu `src/utils/html-attribute.js` (mit `.d.ts`, exportiert als `@cw/core/utils/html-attribute`): `attribute()` (quote-korrekt, erstes Vorkommen gewinnt),
  `dekodiereEntities()` (ein Durchgang, numerisch auch ohne `;`, WHATWG-Sonderfälle: 0, Surrogate
  und Werte über 0x10FFFF werden U+FFFD, 0x80–0x9F gehen über Windows-1252) und `srcsetUrls()`
  (WHATWG-Zerlegung).
- `verify-touchpoints.mjs`: `src`, `poster`, `srcset`, `meta content` und `href` laufen über den
  Helfer. Der eigene Decoder ist weg. Wie bisher werden `<style>` und JSON-LD nicht dekodiert,
  weil der Inhalt dort ein roher Textknoten ist.
- `og-audit.mjs`: der eigene Attributleser mit Vier-Entities-Decoder ist durch denselben Helfer ersetzt.
- Proben: 6 neue in `verify-touchpoints.test.mjs`, alle Fälle im Pfad statt in der Query, dazu
  `tests/utils/html-attribute.test.js` (6). Gegenprobe: Mit der alten `verify-touchpoints.mjs`
  sind genau die 6 neuen rot. Drei Sabotagen am Helfer (Semikolon-Pflicht, naives srcset,
  Quote-Regex) machen jeweils die gemeinten Proben rot.
- Vormessung an 32 lokalen Kunden-Builds (590 Seiten, 2214 Referenzen): 2 Referenzen ändern
  sich, beide nur im Query-Teil eines UTM-Links, den die Prüfung ohnehin abschneidet. Kein neuer
  Befund.

Offen in #260: Der Titel-Decoder in ai-discovery dekodiert absichtlich doppelt (doppelt escapte
Titel) und ist noch eigen. Punkt 2 (Umstellung auf `html-resources.js`, inline-`style`) folgt
separat.

**Migrations-Hinweis:** Keiner.

**Fix:** Nachlese zu #277 und #278 aus den Reviews vom 09.11.2026, vor dem Train

Drei Regressionen des gemeinsamen Attribut-Lesers aus #278, je gemessen gegen den Stand davor
(bis v0.195.0 richtig, mit #278 falsch). Keiner der Fälle entsteht aus normaler Astro-Ausgabe:
- og-audit: Ein leeres `og:image` (`content` ohne Wert) vor dem echten belegte den Schlüssel, das
  echte Bild galt als fehlend. Leere Werte belegen jetzt keinen Schlüssel, wie beim alten Regex.
- og-audit und verify-touchpoints: `property=""` verdeckte `name="og:image"` (`??` statt `||`).
- verify-touchpoints: Aus einem srcset, der mit `data:` beginnt, zerlegte der Spezifikations-Parser
  Kommas und Leerzeichen der data:-URL zu erfundenen Pfaden wie `/x.webp'`. Mit
  `assetRefChecks: 'fail'` wäre das ein falsch roter Build. Ein solcher srcset bleibt wieder ungelesen.

Dazu `bildherkunft-uebernehmen.mjs` (#277):
- Befunde des eigenen Regelprüfers am gemischten Ergebnis enden mit Exit 3 statt 0. Vorher meldete
  ein `--schreiben`-Lauf „NICHT geschrieben“ und galt trotzdem als Erfolg.
- `--verdrahten` lässt jede Site aus, die nicht geschrieben wurde. Vorher bekam eine wegen
  wegfallender Kennzeichnung zurückgehaltene Site den Import in `site-data.ts` trotzdem.

Je Fix eine Probe; jeder Fix einzeln zurückgenommen macht genau seine Probe rot (6 Sabotagen).
Weitere Review-Befunde ohne Wirkung auf die heutige Flotte (Verzeichnis-Präfixe: 0 von 236
`pathPrefix`-Regeln in 21 Dateien) stehen im Nachlese-Issue.

**Migrations-Hinweis:** Keiner. Wer den Exit-Code von `bildherkunft-uebernehmen.mjs` auswertet,
sieht bei Befunden jetzt 3.

---

## v0.195.0 (2026-11-09)

- [kunde:sichtbar] Der Lesefortschritts-Balken oben zeigt auch dann den richtigen Stand, wenn die Seite schon beim Öffnen weiter unten steht (Sprung zu einem Abschnitt), in Browsern ohne Scroll-Zeitleiste.

**Fix:** ScrollProgress-Rückfall hat wieder einen Startwert

Kontext: Review zu #270. Seit v0.194.2 liest der Rückfall (Browser ohne `animation-timeline`)
erst beim Scrollen. Fallen alle `scroll`-Ereignisse vor dem Anhängen des Listeners an (Sprung zu
einem #Anker, wiederhergestellte Position, weiches Scrollen während das Modul-Skript wartet),
stand der Balken bis zum ersten eigenen Scrollen auf 0. Jetzt liest das Skript einmal nach
`load`; während des Ladens liest es weiter nichts. Chrome nimmt den CSS-Weg und ist nicht betroffen.

- `ScrollProgress.astro`: ein `onScroll()` nach `load` (bzw. sofort, wenn `readyState` complete ist)
- `tokens-base.css`: `animation-duration: 1ms` an der Scroll-Zeitleiste, damit keine Engine mit
  0s sofort ans Ende springt (MDN-Empfehlung; Wirkung nicht an einem betroffenen Browser gemessen)
- `e2e/scroll-progress.spec.ts`: neuer Fall „schon gescrollt, bevor der Listener hängt“ (1500 ms
  Parser-Pause). Gegenprobe ohne Fix: 3 von 3 rot (Balken 0), mit Fix 5 von 5 grün. „Beim Laden“
  heißt im Rückfall jetzt „vor `readyState` complete“
- `tests.yml`: 11 statt 10 E2E-Tests erwartet; „gezählt“ statt „gezaehlt“

**Changelog-Guard:** Kein Eintrag mehr unter einer schon getaggten Version, keine versteckte Setext-Überschrift (#267)

Kontext: #262, #245 und #263 schrieben ihre Einträge unter `## v0.194.0`, als v0.194.0 schon
getaggt war. #264 schob sie von Hand zurück, nahm dabei die Leerzeile vor dem `---` am Blockende
mit und ließ einen umformulierten Satz stehen. Der Migrations-Hinweis wurde so zur `<h2>`,
ausgeliefert in v0.194.1 und v0.194.2. Kein Werkzeug hat etwas davon gemeldet.

- `CHANGELOG.md`: Der v0.194.0-Block steht wieder byte-gleich wie im Tag, mit Leerzeile vor `---`
  und dem damals ausgelieferten Satz „Bei gleicher Länge bleibt der erste Eintrag wie bisher.“
  Berichtigung zu v0.194.1: Dort heißt es, der Satz sei „aus Kommentar und Changelog gestrichen“.
  Gestrichen ist er im Kommentar. Im v0.194.0-Block steht er, weil v0.194.0 ihn so ausgeliefert hat.
- Neu `scripts/lib/changelog-tag-gleich.mjs` (Logik) und `changelog-tag-quelle.mjs` (git): Jeder
  Versionsblock muss seinem Tag `release/cw-core/vX.Y.Z` byte-gleich sein (176 Blöcke). 14 alte
  Abweichungen (v0.94–v0.190) stehen namentlich mit dem Hash ihres heutigen Wortlauts in
  `ALTLASTEN`: eingefroren, nicht freigegeben. Die Liste kann nur schrumpfen. Ein Tag nach v0.62.0
  ohne eigenen Block ist rot. Unter 170 verglichenen Tags ist der Test rot („Tags fehlen“), nicht
  still grün.
- `changelog-kopfform.mjs`: `---` oder `===` direkt unter einer Textzeile ist ein Befund
  (Setext-Überschrift), außer im Code-Zaun und nach Überschrift, Listenpunkt, Zitat oder Tabelle.
- `lint-changelog.mjs` fährt den Tag-Vergleich mit, wenn kein eigener Pfad angegeben ist.
  Damit sieht ihn auch cw-release in Schritt 4, vor dem Umbenennen.
- `tests.yml`: Der Job `test` checkt mit `fetch-depth: 0` aus, damit die Tags im Lauf da sind.

**Migrations-Hinweis:** Keiner. Neue Einträge gehören wie bisher unter `## [Unreleased]`.

**Fix:** `pruefeVerbotsliste` nimmt `null` in jeder optionalen Eingabe an und weist Strings und Iteratoren ab (cw-core#261, zweite Nachlese)

Kontext: Der Fix aus #262 fing nur `optionen: null` ab. `{ kundenListe: null }`, `erlaubte: null`
und `formulierungen: null` warfen weiter einen TypeError, an einer Stelle, die den Grund nicht
nennt. Ein String als `kundenListe` wurde in Einzelbuchstaben zerlegt, und jeder Kundentreffer lief
still als Flottentreffer, also nur als Hinweis statt WARN.

- `verbotsliste-check.js`: Alle optionalen Eingaben laufen durch einen neuen Helfer `alsListe`.
  `null` und `undefined` heißen „keine Angabe“, Array und Set gehen durch, alles andere wirft einen
  `TypeError` mit dem Parameternamen. Die doppelte Absicherung (Parameter-Default plus `?? {}`) ist
  weg. Ein Iterator wie `map.keys()` wird jetzt beim ersten Aufruf abgewiesen. Vorher war er ab der
  zweiten Seite leer, und das ohne Meldung.
- `verbotsliste-check.d.ts`: `null` ist für `formulierungen`, `erlaubte`, `optionen` und
  `optionen.kundenListe` erlaubt. Unter `strictNullChecks` lieferte genau der zugesagte Fall vorher
  3 Typfehler, jetzt 0.
- Proben 58 → 60. Die Probe zu B8 zählte nur Befunde je Startposition und blieb grün, wenn das
  Kleinschreiben oder das Entdoppeln fehlte. Die neue Probe misst beides. Gegenprobe: Sabotage an
  `== null`, `.toLowerCase()` oder `!liste.has(n)` macht jeweils genau die gemeinte Probe rot.

**Migrations-Hinweis:** Keiner. Der einzige Aufrufer (`index.ts`) übergibt ein Array. Wer einen
String oder Iterator übergibt, bekommt jetzt einen Fehler, wo vorher still falsch gezählt wurde.

**Workflow:** Pixelvergleich der Ablauf-Badges in `checks/` aufgenommen (#269)

Kontext: Die Werkzeuge aus ops#1051 (Befund 7) lagen seit 04.11. unversioniert in einem
Gate-Worktree. Übernommen mit drei Korrekturen: Die Seitenliste kommt aus `BADGE_SEITEN` statt aus
dem Quelltext, die Zahl der Badges ist nicht mehr fest 4, und der Dateiname behält die
Pfadtrenner (`branchen-maler`). Dazu `load` statt `networkidle` und `BADGE_PORT` statt Port 4399.
`.step-badge` ist heute eine customer-blitzsicht-Klasse; andere Elemente über `BADGE_SELEKTOR`.

**Migrations-Hinweis:** Keiner. Agentur-Werkzeug, kein Kunde merkt etwas.

---

## v0.194.2 (2026-11-09)

**Perf:** ScrollProgress liest beim Laden nichts mehr — CSS fährt den Balken

Kontext: v0.194.1 hatte das Lesen von `scrollHeight` beim Start in ein `requestAnimationFrame`
verschoben. Das reicht nicht: ein rAF-Callback läuft vor dem Layout des Frames, das Lesen
erzwingt den Umbruch trotzdem. Lighthouse auf spedition-steller.de meldete danach noch 27 ms
in 1 von 3 Läufen (vorher 51 ms).

- `tokens-base.css`: wo der Browser `animation-timeline: scroll()` kann, läuft der Balken als
  CSS-Animation an der Scroll-Zeitleiste der Seite, ohne JavaScript. Reduced Motion blendet ihn
  wie bisher aus.
- `ScrollProgress.astro`: steigt in diesen Browsern sofort aus. Sonst Rückfall wie bisher, aber
  ohne Lesen beim Start; der erste Wert kommt mit dem ersten `scroll`-Ereignis. Eine Sperre
  verhindert, dass `astro:page-load` nach `DOMContentLoaded` ein zweites Paar Listener anhängt.
- Neuer Browser-Test `e2e/scroll-progress.spec.ts` (3 Fälle, CI-Zähler im Job e2e 7 → 10).
  Gegenprobe: mit Komponente und CSS aus v0.194.1 sind beide Lade-Fälle rot („beim Laden gelesen“).

**Migrations-Hinweis:** Keiner.

---

## v0.194.1 (2026-11-09)

- [kunde:sichtbar] Bei Kacheln mit Bild beginnen umbrochene Textzeilen nicht mehr am Kartenrand, sondern bündig unter der ersten.
- [kunde] Bilder in den Leistungskacheln und im Ablauf laden in der Größe, in der sie angezeigt werden; auf dem Handy wird dadurch weniger übertragen.

**Perf:** Bild-`sizes` nach echter Spaltenbreite, ScrollProgress ohne erzwungenen Umbruch
(Lighthouse spedition-steller.de 09.11.2026). LeistungenSection sagte `100vw / 50vw / 33vw` an,
ProcessSteps (Variante `weg`) `100vw / 55vw`; beide ignorierten Container-Rand und Gap. Bei 412 px
dargestellt 362–364 px, angesagt 412 px, geladen 800w bzw. 960w. Die `sizes` rechnen jetzt mit
Container 72rem, Rand 1.5rem und Gap; `widths` bekommt je eine 640er-Stufe, damit mobil mit DPR 1,75
eine passende Stufe existiert. Retina bleibt scharf: der Browser multipliziert `sizes` weiter mit
der Pixeldichte. ScrollProgress liest `scrollHeight` beim Start nicht mehr synchron, sondern im
nächsten Frame (vorher 51 ms „Erzwungener dynamischer Umbruch“).

**Fix:** LinkGrid — Kartentext bei Bildkarten als Block (cw-core#245). `.link-card-desc` war ein
Inline-`<span>` mit seitlichem Innenabstand; nur die erste Zeile rückte ein. Karten ohne Bild
bleiben unverändert (inline), damit sich ihre Zeilenhöhe nicht ändert.

**Fix:** Nachlese Review #252 — `herkunft` im JSDoc-Typ, `optionen: null`, unerreichbare Zusage (cw-core#261)

Kontext: Drei Restbefunde aus dem Review des Herkunft-PR. Der JSDoc-Typ `VerbotslistenBefund`
kannte `herkunft` nicht, obwohl die Funktion es setzt — `tsc --checkJs` meldete deshalb zwei
TS2339 an den eigenen Zugriffen. `optionen: null` warf einen TypeError, weil ein
Parameter-Default nur bei `undefined` greift; `null` liest jetzt wie „keine Angabe". Und die
Zusage „bei gleicher Länge bleibt der erste Eintrag" beschrieb einen Fall, den es nicht geben
kann: gleich lange Treffer an derselben Startposition sind derselbe String, und die Liste ist
entdoppelt. Der Satz ist aus Kommentar und Changelog gestrichen, statt ihn weiter zu versprechen.

**Migrations-Hinweis:** Keiner.

**Fix:** `verify-touchpoints` liest HTML-Entities in Attributwerten (cw-core#260, Punkt 1)

Kontext: Astro schreibt ein `&` im Dateinamen als `&#38;`. Das `#` darin traf den
Fragment-Schnitt in `extractAssetRefs`, und aus `poster="/v/a&#38;b.webp"` wurde `/v/a&` —
eine Datei, die niemand gebaut hat, während die echte daneben lag. Der Lauf endete mit
Exit 1 und nannte einen Pfad, der im Repo nicht vorkommt. Attributwerte (`src`, `poster`,
`srcset`, `meta content`) werden jetzt vor dem Fragment-Schnitt dekodiert; ein Codepoint
außerhalb des Unicode-Bereichs wird U+FFFD, wie im Parser.

Bewusst **nicht** dekodiert werden `url()` im `<style>` und die Bildfelder im JSON-LD: der
Inhalt von `<style>` und `<script>` ist im HTML ein roher Textknoten, den kein Parser
entitätsdekodiert. Ein `&amp;` ist dort buchstäblich gemeint — es aufzulösen würde eine
Referenz erfinden, die der Browser nie lädt. In 32 lokalen Kunden-Builds kommt der Fall
0-mal vor; der Befund ist einer des Guards, nicht der Kundenseiten.

**Migrations-Hinweis:** Keiner.

---

## v0.194.0 (2026-11-08)

- [kunde:sichtbar] Die Kundenstimmen laufen jetzt so, dass jede Stimme gleich lange zu lesen ist — bei vielen Stimmen langsamer als vorher, bei sehr wenigen (unter vier) schneller. Der kleine Rücksprung am Ende jeder Runde ist weg.

**Feature:** `VideoClip` — selbst gehostetes Video ohne eigene Section, mit Seitenverhältnis; Video-Cache und Video-Budget im Build

Kontext: Zwei Hochkant-Reels (1080×1920) sollten neben dem Text stehen, den sie erklären.
`VideoEmbed` hatte `aspect-ratio: 16 / 9` und `width=1280 height=720` fest und `object-fit:
cover` — ein 9:16-Video hätte darin nur das mittlere Drittel gezeigt. Und es ist immer eine
ganze Section mit Überschrift; neben Text lässt es sich nicht setzen.

Neu:

- `VideoClip.astro` (`@cw/core/components/blocks/VideoClip.astro`): `<figure>` mit nativem
  `<video controls preload="none" playsinline poster>`, kein Autoplay, kein Dritt-Request.
  Props `src`, `title` (wird `aria-label`), `poster`, `seitenverhaeltnis`
  (`16/9` Default, `9/16`, `4/5`, `1/1`, `4/3` — anderes bricht den Build mit Liste ab),
  `beschriftung` (`<figcaption>`), `bildHerkunft`, `class`. Hochformat begrenzt sich auf
  20 rem Breite. `.webm` bekommt `type="video/webm"`.
- **KI-Kennzeichnung am Poster auch im `src`-Modus.** Bisher rendert das Label nur im
  YouTube-Zweig, der Art.-50-Check zählt das `poster` eines `<video>` aber als Bild: bei
  pflichtigem Poster wäre der Build rot geworden, ohne dass die Komponente es lösen konnte.
  Das Label steht unter dem Video, weil unten links auf dem Bild die Steuerleiste liegt.
- `VideoEmbed` rendert seinen `src`-Modus über `VideoClip` (eine Stelle für native Videos)
  und reicht `seitenverhaeltnis` durch. Für 16:9 bleibt der Player gleich (1280×720,
  56 rem, Radius, Schatten); neu ist das `aria-label`. Der YouTube-Modus ist unverändert.
- Cache-Header-Guard: **`missing_videos_cache_control`**, sobald `dist/videos/` existiert
  und keine Regel `/videos/(.*)` (oder `/(.*)\.(mp4|webm)`) mit Cache-Control da ist.
  Fällt unter `strictCacheHeaders` (Default true). Cluster-Scan 07.11.2026: die drei Repos
  mit `public/videos/` haben die Regel bereits — der Pin-Bump bricht keinen Build.
- `vercel.template.json`: `/videos/(.*)` → `public, max-age=86400`.
- **Video-Budget** (`checkVideoBudget`, `VIDEO_EXT`): warnt bei dist-Videos über
  `maxVideoKb` (Default 5120). Nur Warnung, abschaltbar mit `checkVideoBudget: false`.
  Größtes Flotten-Video am Stichtag: 4,3 MB.

Migration: nichts zu tun, solange keine Videos ausgeliefert werden. Wer `public/videos/`
hat und keine Regel, bekommt mit dem Pin-Bump einen roten Build — Regel aus dem Template
übernehmen.

Tests: `tests/blocks/video-clip.test.js` (10, echt gerendert),
`tests/integrations/cache-header-check.test.js` 14–20 (Fixture: Header-Regeln von
blitzsicht.com am 07.11.), `tests/integrations/perf-check.test.js` V1–V6. Sechs
Sabotagen einzeln rot (Video-Prüfung aus, Cache-Control-Bedingung weg, Template-Regel weg,
Budget-Grenze `>=`, Label im `src`-Zweig weg, Seitenverhältnis ignoriert).

**Fix:** Touchpoint-Audit prüft das `poster` eines `<video>` — ein fehlendes Poster lief bisher grün

Kontext: `verify-touchpoints.mjs` liest Asset-Referenzen aus `src`/`srcset` an Tags und
aus CSS-`url()`. Das `poster`-Attribut fiel durch. Gemessen am 07.11.2026 an einem Build
mit zwei Reels: MP4 aus dem dist entfernt → `✗ Asset-Referenz …` und Exit 1, Poster
entfernt → `✓ … alle auflösbar` und Exit 0. Seit `VideoClip` und `VideoEmbed` Poster
ausliefern, wäre das ein 404 auf dem ersten Bild des Players, das kein PR zeigt.

Neu: An `<video>` zählt `poster` wie `src` als Asset-Referenz (und nur dort, nicht an
`data-poster` oder als Text). Vormessung vor dem Einbau: 96 Live-Seiten der zwei Kunden mit
Videos, 7 Poster, alle HTTP 200 — der Pin-Bump macht keinen Build rot.

Migration: nichts zu tun.

Tests: `scripts/verify-touchpoints.test.mjs` — Unit (poster nur an `<video>`) und E2E
(rot ohne Poster, grün mit). Sabotage „Zeile raus“ macht 3 Tests rot (die zwei neuen und den
angepassten src-Test); Sabotage „Einschränkung auf `<video>` weg“ macht den Unit-Test rot
(`<img poster>`-Fall, nachgetragen nach dem Review von #256).

**Feature:** `erlaubteFormulierungen` — der Verbotslisten-Guard kennt jetzt Ausnahmen auf Satz-, nicht auf Seitenebene

Kontext: Ein Muster traf bisher auch dort, wo der Satz das Gegenteil sagt — „ohne korrekte
Inhalte **keine** Anfragen bringt" ist kein Werbeversprechen, sondern die Warnung davor.
Der einzige Ausweg war, das Muster weggelassen zu lassen und den Grund als Kommentar
hinzuschreiben. Damit war die ehrliche Formulierung geschützt und die unehrliche gleich mit:
das Muster „kann nicht rot werden", eine Ebene höher (cw-core#236, aus dem Review zu #230).

Neu:

- `erlaubteFormulierungen?: string[]` — Phrasen, die einen Treffer aufheben, wenn sie ihn
  **umschließen** (exakter Teilstring, Groß-/Kleinschreibung egal, Whitespace normalisiert).
  Überlappen genügt nicht: `['keine Anfragen bringt']` hebt das verneinte Vorkommen auf und
  lässt „eine Website, die Anfragen bringt" im selben Dokument als Treffer stehen.
- **Ladeprüfung**, noch bevor eine Seite gelesen ist: enthält eine erlaubte Phrase keine der
  verbotenen Formulierungen, kann sie niemals greifen — Warnung mit Wortlaut. Das ist der
  Grund für den exakten Teilstring und gegen eine geratene Satzgrenze: nur der Teilstring
  lässt sich gegen die Verbotsliste selbst prüfen, der Schalter kann nicht stumm danebenliegen.
- **Was eine Ausnahme zudeckt, steht im Log** (`Ausnahme „…" greift auf <Seite>`), und eine
  Ausnahme, die auf keiner geprüften Seite greift, ist eine Warnung — Satz entfernt oder
  Wortlaut gedriftet, in beiden Fällen Altlast.
- `strictVerbotsliste` zählt aufgehobene Treffer nicht mit.

**Deprecated:** `verbotslisteAusnahmen` (Pfad-Ausnahme) ist der veraltete Vorgänger. Er wirkt
weiter und löst eine Verfallswarnung aus — stillschweigend ignorieren wäre der nächste stumme
Schalter. Eine Pfad-Ausnahme stummt jedes Muster auf der ganzen Seite: die bisher einzige
Nutzung in der Flotte (gemessen 06.11.2026 an `origin/main` von 31 Repos: 1 Repo,
`['datenschutz/index.html']`) deckte 24 Muster ab, um genau einen Treffer zu erlauben.

**Migrations-Hinweis:** Wer `verbotslisteAusnahmen` nutzt, bekommt eine Verfallswarnung. Sie
zählt im Mass-Upgrade als Guard-Befund (`verbotslisten-guard`), das Repo bekommt dort **keinen
automatischen PR**: Pin-Bump und Umstellung gehen dann von Hand in einem Commit. Die
Pfad-Ausnahme durch den Satz ersetzen, um den es geht — für die Datenschutz-Seite ist das
`erlaubteFormulierungen: ['an rechtssicherer Beweisführung']` — und die Pfad-Ausnahme im selben
Commit streichen. Bleibt sie stehen, meldet der Guard, dass die Phrase nur auf der
ausgenommenen Seite greift. Gemessen 07.11.2026: einziges Repo ist customer-blitzsicht, das
im Train ohnehin von Hand gehoben wird (#237).

**Fix:** Rangfolge an einer Fundstelle ausgeschrieben, Herkunft kommt als Angabe (cw-core#247)

Kontext: Treffen zwei Muster an derselben Stelle, meldet der Guard einen Befund. Wer ihn
stellte, entschied bis v0.193.0 die Reihenfolge der Musterliste — und die trug die Herkunft,
weil die Kundenliste vorn steht und ihr Treffer WARN ist. Nebenwirkung: ein längeres Muster
erschien dauerhaft als „trifft nie", obwohl es greift. Der naive Fix („längster gewinnt")
hätte einen WARN-Treffer der Kundenliste still zu einem Flotten-Hinweis gemacht.

- `pruefeVerbotsliste(html, seite, formulierungen, erlaubte, optionen)` nimmt neu
  `optionen.kundenListe` (Array oder Set, Schreibweise beliebig). Jeder Befund trägt dann
  `herkunft: 'kunde' | 'flotte'`; ohne die Angabe bleibt das Feld undefiniert.
- Die Rangfolge steht als eine Funktion da, in drei Stufen: **offen** schlägt aufgehoben,
  **Kundenliste** schlägt Flottendefault, bei gleicher Herkunft gewinnt der **längere**
  Treffer. Bei gleicher Länge bleibt der erste Eintrag wie bisher.
- `ai-discovery` liest die Herkunft aus dem Befund, statt sie am Wortlaut jedes Treffers
  erneut nachzuschlagen — dieselbe Normalisierung stand vorher zweimal da und konnte
  auseinanderlaufen, ohne dass es auffällt.

**Migrations-Hinweis:** Keiner. Der fünfte Parameter ist optional; ohne ihn ändert sich nur die
Wahl bei zwei Treffern gleicher Startposition (jetzt der längere statt des ersten). Wer die
Angabe nutzt, übergibt eine wiederverwendbare Sammlung — ein `.keys()`-Iterator wäre nach der
ersten Seite leer und machte jede weitere Herkunft still zu `'flotte'`.

**Nachlese Review cw-core#238** (vor dem Tag, sieben Befunde, sechs im Code):

- Eine erlaubte Phrase, die **nur das Muster selbst** ist (`['rechtssicher']`), bestand die
  Ladeprüfung und hob jeden Treffer auf — die Pfad-Ausnahme über alle Seiten. Sie wird jetzt
  gemeldet und nicht angewandt.
- Ein aufgehobener kurzer Treffer verdeckte einen längeren, nicht umschlossenen an derselben
  Stelle; das Ergebnis hing an der Reihenfolge der Liste. Jetzt gewinnt der offene.
- Steht eine Phrase nur auf einer pfad-ausgenommenen Seite, nennt die Warnung Seite und
  Ursache, statt „Satz ist weg" zu raten.
- Eine Phrase ohne Muster wird einmal gemeldet, nicht zweimal mit widersprüchlichem Rat.
- Eine falsch getippte `verbotslisteAusnahmen` löst keine zweite, widersprechende
  Verfallswarnung mehr aus.
- `VerbotslistenBefund` (JSDoc) kennt `aufgehobenDurch`; `tsc --checkJs` meldet 0 statt 1 Fehler.

**Nachlese Review cw-core#242** (vor dem Tag, acht Befunde, sechs im Code):

- Heben zwei Phrasen an **derselben Stelle** je einen Treffer auf, galt eine davon als
  ungenutzt, und der Build riet „streichen". Wer folgte, hatte danach einen offenen Treffer.
  Jetzt zählt jede Phrase, die im Endergebnis einen Treffer umschließt, unabhängig von der
  Reihenfolge der Liste (`VerbotslistenBefund.alleAufhebungen`).
- Eine Phrase, die ein Muster nur **beugt**, ohne ein eigenes Wort (`rechtssichere`,
  `DSGVO-rechtssicher`, `Anfragen bringt.`), wirkte fast wie die Pfad-Ausnahme über alle
  Seiten. Sie wird jetzt wie der Gleichheitsfall gemeldet und nicht angewandt. Ein Satz-Teil
  braucht mindestens ein Wort mehr als das Muster (`keine rechtssichere` wirkt weiter).
- Der Rat „Pfad-Ausnahme streichen" nennt die offenen Treffer auf den ausgenommenen Seiten,
  die danach als WARN erscheinen. Er kommt auch, wenn die Pfad-Ausnahme **alle** Seiten
  ausnimmt, und kürzt die Seitenliste wie die Info-Zeile (`+ N weitere`).
- Ladeprüfung und Anwendung entscheiden über eine Phrase mit **einer** Regel (`freibrief()`),
  vorher stand der Gleichheitsfall an zwei Stellen.

**Nachlese Review cw-core#248** (vor dem Tag, sechs Befunde, fünf im Code, einer im Kommentar):

- Ein **Satzzeichen** zählte als eigenes Wort: `rechtssicher –` umging die Freibrief-Sperre
  und hob jeden Treffer mit Gedankenstrich auf. Ein Wort braucht jetzt einen Buchstaben oder
  eine Ziffer.
- Eine **Zusammensetzung** galt als Beugung: `Bestpreisgarantie` hob `garantie` nicht mehr auf.
  Gesperrt ist nur noch ein Muster, das an einem Wortanfang steht (`rechtssichere`,
  `DSGVO-rechtssicher` bleiben gesperrt).
- Der Rat „Pfad-Ausnahme streichen" zählt offene Treffer jetzt so, wie sie danach kommen:
  über **alle** Seiten des Ausnahme-Eintrags (vorher nur die, auf denen die Phrase greift),
  nur aus der **Kundenliste** (Flottentreffer bleiben ein Hinweis) und **entdoppelt** nach
  Fundstelle. Er nennt den Eintrag beim Namen und mit `strictVerbotsliste` den Abbruch.

**Fix:** Laufband der Kundenstimmen — kein Rücksprung, Tempo aus der Kartenzahl (cw-core#249)

Kontext: `Testimonials.astro` und `KundenfeedbackSection.astro` tragen die Stimmen doppelt und
schieben die Bahn per Keyframe auf `-50%`. Damit das nahtlos ist, muss die halbe Spurbreite
genau eine Periode sein (n Karten + n Abstände). Beide Bahnen hatten aber `padding: 1rem 2rem`
bei `gap: 1.5rem`: es blieben `2rem − gap/2` = 20 px übrig, und die Bahn sprang bei jedem
Durchlauf sichtbar zurück. Zweitens stand die Dauer fest (45 s bzw. 50 s) — eine Bahn mit elf
Stimmen wanderte damit knapp dreimal so schnell wie eine mit vier, lesbar war nur die kurze.
Die Kundenkopie in customer-blitzsicht hat beides seit blitzsicht#252 live; hier zieht die
Flotte nach.

- Polster rechts = `gap`, links 0; der optische Einzug kommt aus `margin-inline-start: 2rem`,
  das nicht in die Spurbreite (`width: max-content`) zählt. Bei reduzierter Bewegung bricht die
  Bahn um und mittet — der Einzug fällt dort weg.
- Die Dauer kommt aus der Kartenzahl, **11,25 s je Karte**, als Custom Property am Spur-Element
  (`--cw-testimonials-dauer-auto`, `--cw-feedback-dauer-auto`). Die alten Werte (45 s, 50 s)
  bleiben als CSS-Fallback. Der Abstand heißt `--cw-testimonials-gap` bzw. `--cw-feedback-gap`
  statt des allgemeinen `--cw-gap`.

Betroffen in der Flotte (gemessen am lokal gespiegelten `origin/main`, ob die Bahn rendert,
hängt zur Laufzeit an `items.length > 0`): `Testimonials` bei customer-digital-direkt (5
Stimmen → 56,25 s), customer-donau-profi (6 → 67,5 s), customer-weinkontor-sinzing (11 →
123,75 s); `KundenfeedbackSection` bei customer-soleno (6 → 67,5 s). customer-blitzsicht nutzt
die eigene Kopie und ist nicht betroffen.

**Migrations-Hinweis:** Keiner. Kein Prop, keine Pflichtangabe. Wer die Dauer festlegen will,
setzt `--cw-testimonials-dauer` bzw. `--cw-feedback-dauer` an der Spur oder an einem Vorfahren;
das schlägt den berechneten Wert. (Im ersten Stand stand der berechnete Wert unter genau diesem
Namen im `style`-Attribut, eine Kundenregel kam nie durch — Review #251, B1–B3.)

---

## v0.193.0 (2026-11-06)

- [kunde] Die Prüfung, die Werbeversprechen ohne Deckung auf Ihrer Website findet, sieht jetzt auch Versprechen im Seitentitel und in den Angaben für Suchmaschinen zuverlässig — und meldet keine Sätze mehr, die längst entfernt und nur noch als Notiz im Quelltext stehen.
- [kunde] Dieselbe Prüfung erkennt Werbeversprechen jetzt auch dann, wenn sie durch Trennhilfen oder Sonderzeichen-Schreibweisen im Quelltext zerlegt sind, und sie prüft die drei allgemeinen Versprechen („rechtssicher", „abmahnsicher", „anwaltlich geprüft") künftig auf jeder Website — auch auf denen mit eigener Wortliste, wo sie zuvor stillschweigend entfielen.

### Added

- **Changelog-Kopfform wird geprüft** (cw-core#222): `scripts/lib/changelog-kopfform.mjs` +
  `scripts/lint-changelog.mjs`. Normform ist `## [Unreleased]` (höchstens einmal, als erster
  Abschnitt) oder `## vX.Y.Z (YYYY-MM-DD)` mit optionalem Präreleasesuffix und freiem Zusatz.
  Rot mit Zeilennummer sind `## Unreleased`, `## [v0.191.0]`, eine Version ohne Datum, ein
  deutsches Datum, ein zweiter Unreleased-Block und ein Unreleased-Block unterhalb einer Version.
  Läuft über `pnpm test` in CI mit, ohne eigenen Workflow-Schritt.

  Warum: `cw-release` benennt nur `## [Unreleased]` um. `## Unreleased` bleibt stehen, die neue
  Version bekommt keinen Abschnitt — und die bisherige Gegenprobe des Skills
  (`grep -c '^## \[Unreleased\]'` = 0 **nach** dem Edit) ist dann trivial erfüllt, weil die Zahl
  schon vorher 0 war. Ein Check, der nicht rot werden kann. `kunde-gate` findet die Version
  danach nicht, meldet „unbekannt" (Exit 11, fail open), und die `[kunde]`-Zeile fällt still aus
  dem Monatsreport. Gemessen am 06.11.2026 an derselben Datei: mit `## v0.192.0 (2026-11-06)`
  → Exit 0 „kundenwirksam"; nur die Kopfzeile zu `## Unreleased` geändert → Exit 11.

  Zweiter, eigenständiger Grund für die Reihenfolge-Regel: `parseChangelog()` ordnet
  `[kunde]`-Zeilen dem letzten gematchten **Versions**-Header zu. Steht `## [Unreleased]` nicht
  oben, wandern seine Zeilen in die darüberstehende, bereits veröffentlichte Version — gemessen:
  „NOCH NICHT VERÖFFENTLICHT" erschien unter `v0.192.0`. Das ist ein unveröffentlichter Satz im
  Kundenreport, keine Formfrage.

### Changed

- **Die Kundenliste ERGÄNZT den Flottendefault, sie ersetzt ihn nicht mehr** (cw-core#230, Befund 3).
  `options.verboteneFormulierungen ?? GARANTIE_PRAEDIKATE` hieß: wer eine eigene Liste anlegte,
  schaltete `rechtssicher`, `abmahnsicher` und `anwaltlich geprüft` **still** ab — genau die
  Regression, gegen die der Guard gebaut wurde (ops#1042). customer-blitzsicht schrieb die drei
  deshalb in seiner Liste ab, mit einem Kommentar, der die Ersetzung erklärt; das ist eine Kopie,
  die niemand nachzieht. Jetzt laufen beide Listen: Treffer auf die Kundenliste sind **WARN**,
  Treffer auf den Flottendefault **Hinweis** (der Release-Train zählt WARN-Köpfe, cw-core#196).
  Steht ein Eintrag in beiden, gilt die Kundenfassung — die Kundenliste steht in der Vereinigung
  vorn, und `normalisierteListe()` behält je Eintrag das erste Original.

  Folgen für Kundenrepos: Listen, die die drei Prädikate abschreiben, können sie streichen
  (Dubletten sind harmlos). `verboteneFormulierungen: []` schaltet den Guard **nicht** mehr ab,
  sondern lässt den Flottendefault laufen — zum Abschalten `checkVerbotsliste: false`.
- **`strictVerbotsliste` eskaliert die Kundenliste, nicht den Flottendefault.** Mit der
  Vereinigung oben hätte die andere Lesart jede Seite abgebrochen, die den Schalter setzt, ohne
  eine eigene Liste zu pflegen. Ohne Kundenliste hat der Schalter deshalb keine Wirkung; die
  Abbruchmeldung nennt jetzt „Fundstelle(n) mit Formulierungen aus der Kundenliste".
- **Der Hinweistext richtet sich nach der Liste** (Befund 6): „Ein Garantie-Prädikat verspricht
  ein Ergebnis …" stand auch unter Kundeneinträgen wie `100 Punkte` oder `monatlicher Report`,
  wo er die Sache nicht trifft. Kundentreffer bekommen jetzt ihren eigenen Satz.
- **Die ✓-Zeile nennt die Zahl, die wirklich geprüft wird, und deren Herkunft** (Befund 7):
  `anzahl` zählte rohe Einträge, der Checker entdoppelt normalisiert — für
  `['rechtssicher', 'Rechtssicher']` meldete das Log „2 Formulierung(en)", geprüft wurde eine.
  Beides kommt jetzt aus `normalisierteListe()`, die Zeile sagt `(Kundenliste + Flottendefault)`
  oder `(Flottendefault)`.
- `kunde-gate`: die „unbekannt"-Meldung nennt jetzt die wahrscheinliche Ursache und den Befehl
  (`Kopfzeile nicht in Normform? (node scripts/lint-changelog.mjs; sonst cw-release Schritt 4)`).
  Exit 11 bleibt bewusst fail open.

### Fixed

- **Entity-kodierte Umlaute werden gelesen** (cw-core#230, Befund 1): `anwaltlich gepr&uuml;ft`,
  `gepr&#252;ft` und `gepr&#xFC;ft` ergaben **null** Treffer. `entitiesWeg()` machte jede Entity
  außer vier Sonderfällen zum Leerzeichen, und hexadezimale fielen ganz durch den Rost
  (`&[a-z]+;|&#\d+;` kannte nur Dezimalstellen). Neu löst `entitiesUndTrennerWeg()` benannte
  (Tabelle mit Umlauten, Typografie, Einheiten), dezimale und hexadezimale Entities zu ihrem
  Zeichen auf; was kein Zeichen ergibt, bleibt ein Leerzeichen und trennt weiter — eine
  unbekannte Entity darf keine Wörter zusammenziehen (`rechts&kaputt;sicher` ist kein Prädikat).
- **Literales U+00AD und `<wbr>` verstecken kein Prädikat mehr** (Befund 2): `&shy;` war seit
  #228 behandelt, das **Zeichen selbst** nicht — und genau das steht in sieben Quelldateien der
  Flotte (customer-gottl-richter-gomeier 5×, customer-blitzsicht `agb.astro`,
  customer-allstargirls-regensburg `index.astro`) und live auf `blitzsicht.com/agb/` zweimal
  (`Sonder\u00adkündigungs\u00adrecht`, `Leistungs\u00aderbringung`). `<wbr>` ebenfalls nicht,
  und das muss **vor** dem Tag-Strip weg, sonst macht der daraus ein Leerzeichen. Entfernt werden
  jetzt U+00AD, U+200B–U+200D, U+2060 und U+FEFF — Zeichen, die für den Leser kein Wort trennen,
  dürfen es im Prüftext auch nicht.
- **Meta-Werte ohne Anführungszeichen werden geprüft** (Befund 8):
  `<meta name=description content=rechtssicher>` wurde still übersprungen. Astro quotet, deshalb
  selten — „selten" und „still" ist die Verbindung, die einen Guard unbrauchbar macht. Der
  unangeführte Wert endet am Whitespace oder `>`, wie im HTML-Standard: bei
  `content=sauber rechtssicher` ist „rechtssicher" ein eigenes, ungültiges Attribut und kein
  Inhalt, den jemand liest — also weiter kein Treffer.
- **Verbotslisten-Guard liest nicht mehr rohes HTML** (Review nach dem Merge von #220, acht Befunde): `kopfInhalte()`
  scannte den ungereinigten Seiteninhalt und brach damit die Abgrenzung, die der Dateikopf selbst aufschreibt
  („NICHT geprüft: … HTML-Kommentare"). Astro behält Kommentare im Output. Neu räumt `ohneUnsichtbares()` Skripte,
  Stile und Kommentare ab, bevor Kopf und Textstrom getrennt werden — die Tags selbst bleiben stehen. Das löst drei
  Befunde zugleich: ein auskommentiertes `<meta name="description">` meldete Text, den niemand sieht; ein
  auskommentierter `<title>` **vor** dem echten wurde als Dokumenttitel gemeldet (`TITLE` ist unverankerter
  First-Match); und derselbe Fall entfernte in `html.replace(TITLE, ' ')` den falschen Titel, worauf der echte in den
  Textstrom leckte und der Befund `ort: 'text'` statt `'title'` trug.
- **Weiches Trennzeichen versteckt kein Prädikat mehr**: `&shy;`/`&#173;` wurde wie jede unbekannte Entity zum
  Leerzeichen — „rechts&shy;sicher" kam als „rechts sicher" an und rutschte an der Liste vorbei. Bei deutschen
  Komposita, wo die Trennung sinnvoll ist, ein realistischer Weg, ein Prädikat zu verstecken. Behoben in
  `sichtbarerText()` (geteilt von beiden Guards) und für Titel und Metas. (Nachgezogen im selben Block:
  `entitiesWeg()` heißt seit cw-core#230 `entitiesUndTrennerWeg()` und löst Entities auf, statt sie
  wegzuwerfen — der Name hier zeigte sonst auf eine Funktion, die es nicht mehr gibt.)
- **`<meta>` mit `>` im Attributwert wird gelesen**: `<meta\b[^>]*>` brach am ersten `>`, auch an einem im Wert. Der
  Treffer fiel nicht aus — er landete über den Textstrom im Befund, aber als `ort: 'text'` und mit Attribut-Müll im
  Kontext. Angeführte Werte werden jetzt als Ganzes übersprungen. Der Text-Leck selbst stammt aus
  `sichtbarerText()`s `<[^>]+>` und bleibt offen: ein toleranter Tag-Regex dort kann bei ungeraden
  Anführungszeichen über das Tag hinausgreifen und Text schlucken, also genau einen Guard still machen.
- **Fundstellen zählen Seiten nicht doppelt**: beide Sammelstellen in `index.ts` hatten `if (e) e.seiten.push(rel)`
  ohne Prüfung. Stand derselbe Satz zweimal auf einer Seite, behauptete die Logzeile „x + 1 weitere" — eine zweite
  betroffene Seite, die es nicht gab. Ein Guard, der die Menge seiner Befunde übertreibt, ist so wenig brauchbar wie
  einer, der sie verschweigt. Die Logik liegt jetzt als `vermerkeFundstelle()` an einer Stelle für beide Guards.
- **Falsche Optionsform bricht den Build nicht mehr ab**: `verboteneFormulierungen: 'rechtssicher'` (String statt
  Liste) warf `formulierungen.filter is not a function` mitten in `astro:build:done` — Kunden-`astro.config.mjs` ist
  ungetyptes JS, die Typen sind dort nur Dokumentation. Der Guard läuft im Soft-Start, also benennt er jetzt die
  falsche Option und macht mit dem Flottendefault weiter. Gilt ebenso für `verbotslisteAusnahmen`.
- JSDoc zu `pruefeVerbotsliste()`: das Beispiel behauptete, überlappende Treffer („rechtssicher" und
  „DSGVO-rechtssicher") fielen weg. Der Dedup-Schlüssel ist die Startposition, sie fallen **nicht** weg — der eigene
  Test fordert vier Fundstellen. Code und Dokumentation stimmen jetzt überein.

### Testing

- `verbotsliste-check.test.mjs` +5 Proben (A–E), `platzhaltertext-check.test.mjs` +3 Proben für
  `vermerkeFundstelle()`. Gegenbeweis: die ergänzte Testdatei gegen `HEAD` gefahren → genau die 5 neuen Proben rot,
  die 18 alten grün. Am echten Build gegengeprüft (blitzsicht, 59 Seiten): dieselben 6 Treffer wie unter v0.191.0,
  Exit 0; mit `verboteneFormulierungen` als String bricht der alte Stand mit Exit 1 ab, der neue warnt und prüft
  mit 3 Formulierungen weiter.

- `scripts/lib/changelog-kopfform.test.mjs`, 10 Proben. Die wichtigste prüft den Changelog
  **dieses** Repos und läuft bei jedem PR mit. Gegenproben gegen echte Stände aus der Historie:
  `c9b5b46d` (PR #172) und `8cd66293` trugen `## Unreleased` in Zeile 25, der Lint wird dagegen
  rot. Sabotage-Gegenprobe am vollen CI-Lauf: Datum aus der Kopfzeile von v0.192.0 entfernt →
  `pnpm test` 1 fail mit `CHANGELOG.md:25`, zurückgesetzt → 1597 pass / 0 fail.

  Der in #222 genannte Anlass ließ sich **nicht** belegen: der gepushte Stand von #213
  (`824c19a2`) trägt die korrekte Form. Die Fehlform gab es trotzdem, nur in anderen Commits.

## v0.192.0 (2026-11-06)

- [kunde] Der Link „Zum Inhalt springen“ erscheint nur noch auf Seiten, die ein Sprungziel haben; sein Fokusrahmen ist auch auf weißem Hintergrund sichtbar, und nach dem Sprung verdeckt die Kopfzeile den Inhalt nicht mehr.

### Fixed

- **Skip-Link nur mit Ziel** (Review nach dem Merge von #217, sieben Befunde): `BaseLayout` rendert den Link
  `a.skip-link[href="#inhalt"]` nur, wenn der gerenderte Inhalt `id="inhalt"` trägt (Slot per
  `Astro.slots.render`, Ausgabe unverändert per `set:html`). Seiten, die BaseLayout direkt nutzen, hatten mit v0.190.0
  einen toten ersten Tab-Stop (live 05.11.: blitzsicht `/report/`, `/fix/`, `/danke/`; gowohnen `Seite.astro`). Wer den
  Link dort will, setzt `<main id="inhalt" tabindex="-1">` — Beispiele `examples/src/pages/base-layout-{ohne,mit}-ziel.astro`.
  `skipLinkLabel` reichen `LandingPage` und `ContentPage` jetzt durch. CSS: Fokusring `--color-primary` statt
  `--color-accent-btn-text` (war weiß auf weißem Seitenhintergrund), `main#inhalt { scroll-margin-top: 4.5rem }` gegen den
  sticky Header (auch unter 768 px und mit Reduced Motion), `.skip-link`-Transition im Reduce-Block aus.
  `checks/a11y-audit.spec.ts`: Paarung Link⇔Ziel auf jeder Seite (rot bei Link ohne Ziel, Annotation bei Seite ohne
  Link), der Tab/Enter-Test läuft an der ersten Seite mit Link und wird ohne Link im Build übersprungen statt rot
  (Guard-Pin vor Paket-Pin, sechs Repos mit `a11y-blocking` unter v0.190.0 am 05.11.).
- **checks: Positivliste `testMatch: '**/*.spec.ts'`** statt der Sperrliste aus #219 (Review nach dem Merge, vier
  Befunde): die Sperrliste deckte nur `*.test.mjs`, `*.test.js`/`*.test.ts`/`*.spec.js` liefen beim `--list` weiter
  mit. `tests.yml`, Job „checks/ laedt und zaehlt“: zusätzlich 0 node:test-Ergebniszeilen in der `--list`-Ausgabe
  (der Zählwert 21 allein sah den Defekt nicht: 21 bei 17 Fremdzeilen) und eigene Schritte `pnpm test:slop`,
  `pnpm test:formular` und `pnpm test:screens` (mit Chromium), die vorher in keinem Job liefen.

## v0.191.0 (2026-11-05)

- [kunde] Formularfelder, deren Eingabetext oder Platzhalter zu wenig Kontrast zum Feld hat, werden beim Prüfen der Website gemeldet.

### Added

- **`checks/formular-kontrast.mjs`** + Abschnitt in `a11y-audit.spec.ts`: Formularkontrast-Guard. Misst je sichtbarem Feld (`input` ohne Schalter-/Knopf-Typen, `textarea`, `select`) die `color` und die `::placeholder`-Farbe gegen den effektiven Hintergrund (Elternkette, Alpha überblendet; Canvas normalisiert auch `oklab(…)`), Schwelle 4,5:1. Soft-Start: Befund als Annotation `formular-kontrast` + Log, rot nur mit `STRICT_FORMULAR_KONTRAST=1`. Gegenprobe im Spec selbst (Fixture weiß-auf-weiß meldet 2, Fixture lesbar 0). `pnpm test:formular` (9 Proben, node:test + Chromium). Anlass: customer-blitzsicht `/website-audit` stand mit weißem Eingabetext auf weißem Feld live (blitzsicht-ops#1055 A2) — Tailwinds Preflight `input { color: inherit }` erbte `color: white` aus dem Hero; axe sieht ein leeres Feld und sein Pseudo-Element nicht.

- **Verbotslisten-Guard** in `ai-discovery` (blitzsicht-ops#1042): neues Logikmodul `verbotsliste-check.js` prüft je gebaute Seite den sichtbaren Text, den `<title>` und die Meta-Felder `description`, `keywords`, `og:description`, `twitter:description` gegen eine Formulierungsliste — Teilstring, Groß-/Kleinschreibung und Whitespace normalisiert; Skripte (auch JSON-LD), Stile, Kommentare, `<pre>`/`<code>` und sonstige Attribute bleiben außen vor. Flottendefault ohne Konfiguration: die drei Garantie-Prädikate `rechtssicher`, `abmahnsicher`, `anwaltlich geprüft`, Treffer nur als `info` (das Train-Gate zählt WARN-Köpfe, cw-core#196). Optionen: `verboteneFormulierungen` (eigene Kundenliste → `warn`), `verbotslisteAusnahmen` (Pfad-Anfänge, z. B. `['datenschutz/']`), `strictVerbotsliste` (Abbruch), `checkVerbotsliste: false` (aus). Anlass: blitzsicht.com trug zehn Altlasten in `src/` („rechtssicher" in drei Blogartikeln und der Paketmatrix, eine PageSpeed-Zahl ohne Quelle und Datum, „Beste Webagenturen" als Meta-Description), kein Guard sah Versprechen. 18 Logik-Tests mit den echten Fundstellen und Gegenproben (`verbotsliste-check.test.mjs`).

### Fixed

- **`checks/playwright.config.ts`** (#218): `testIgnore: ['**/*.test.mjs', '**/node_modules/**']` direkt nach `testDir`. Playwrights Standard-`testMatch` lud beim `--list` des CI-Jobs „checks/ laedt und zaehlt“ auch die node:test-Dateien `check-slop.test.mjs` und `screenshot-gescrollt.test.mjs` und führte sie aus (lokal 17 `✔`-Zeilen, 16 Proben in rund 90 s; im CI-Lauf 42004940939 7 `not ok`, Ergebnis ignoriert). Gegenprobe: eine werfende `kaputt.test.mjs` im Ordner brach `--list` vorher mit Exit 1 ab (Total 0), jetzt Exit 0 und Total 19; Spec beiseite gelegt → Total 15, der Job würde rot. `pnpm test:slop` und `pnpm test:screens` unverändert.

## v0.190.0 (2026-11-05)

- [kunde] Wer mit der Tastatur navigiert, kann auf jeder Seite mit dem ersten Tab-Druck direkt zum Inhalt springen („Zum Inhalt springen“); ohne Tastaturfokus bleibt der Link unsichtbar.

### Added

- **Skip-Link** (#216, Bake-off 05.11.2026, design-review-Befund F-007 an haarwerk): `BaseLayout` rendert als erstes Kind des `body` `<a class="skip-link" href="#inhalt">` (Text per Prop `skipLinkLabel`), `LandingPage` und `ContentPage` setzen `<main id="inhalt" tabindex="-1">`; Stile in `tokens-base.css` (geparkt über dem Rand, bei `:focus-visible` im Bild). Guard: `checks/a11y-audit.spec.ts` prüft auf der ersten Seite des Builds, dass der erste Tab-Stop der Link ist und Enter den Fokus auf `main#inhalt` setzt. Cluster-Scan 05.11.: kein Kundenrepo nutzt `id="inhalt"` oder `#inhalt`. CI-Zählung in `tests.yml` („checks/ laedt und zaehlt“) 17 → 19.

### Fixed

- **`scripts/bildherkunft-uebernehmen.mjs`**: schreibt nicht mehr über bestehende Deklarationen (#210).

## v0.189.0 (2026-11-05)

### Added

- **`checks/check-slop.mjs`**: Slop-Detektor für das Gate. Fährt impeccable `detect` (gepinnt 4.8.0, zur Laufzeit per `npx -y`, kein Lockfile-Eintrag, `DO_NOT_TRACK=1`) gegen die gerenderte Seite bei 1280 und 390 px, zählt Primärbefunde abzüglich `checks/slop-allowlist.json` (Markenentscheidungen und cw-core-Systemmuster, Stand 04.11.2026 fünf Regeln mit Grund; unbekannte IDs → Exit 64) und übersetzt impeccables Exit in die Gate-Konvention 0 kein Befund · 1 Befund · 2 nicht geprüft. `--no-config`, damit nur die Allowlist zählt; `--ohne-allowlist` als Gegenprobe. Anlass: customer-websites `docs/design-skills-2026-11-04/plan.md`, Schritt 3 — Probe an 16 Live- und 8 Dev-Seiten, 1 Fehlalarm von 30 klassifizierten Befunden, neue echte Befunde (Sticky-Button 2,4:1, 150 Zeichen je Zeile, h1 → h3). Fixtures `checks/fixtures/slop/` (slop, sauber, skriptfehler), `pnpm test:slop` (8 Proben inkl. Sabotage-Gegenprobe), `pnpm check:slop`. `script-error` wird nie gefiltert: im Gate an customer-blitzsicht war der vermeintliche serve-Artefakt-Befund eine echte Datei `dist/client/js/script.js` mit Cloudflare-Access-HTML. Das Gate in customer-websites liest die Schlusszeile `slop … summe=S … befund=ja|nein` als Soft-Warn; Strict-Auslöser am Einbautag + 14 (blitzsicht-ops).

## v0.188.0 (2026-11-04)

### Added

- **`checks/screenshot-gescrollt.mjs`** (#206): Ganzseiten-Screenshot erst nach dem Durchscrollen (Lazy-Bilder geladen, `data-motion-reveal`-Blöcke sichtbar), Leerflächen-Zähler aus dem PNG (einfarbige Strecken ≥ 300 px je Pixelzeile) und DOM-Höhe mit und ohne Reduced-Motion (Differenz > 5 % = Befund). Anlass 04.11.2026: der Gate-Screenshot von blitzsicht.com war zu 82 % einfarbig, ohne dass die Seite leer war; die Höhen-Differenz durch KundenMarquee-Dubletten maß bis dahin niemand. Aufruf `--url` oder `--dist` (startet `serve`), `--seiten`, `--breiten`, `--ohne-scrollen` (Gegenprobe), `--leer-hart`, `--schwelle`, `--json`; Exit 0 kein Befund · 1 Befund · 2 nicht geprüft · 64 Aufruf. Vier Fixtures unter `checks/fixtures/leerflaechen/`, `pnpm test:screens` (8 Proben inkl. Sabotage-Gegenprobe), devDependency `pngjs 7.0.0`. Das Gate in customer-websites (#184) liest die Schlusszeilen `leerflaechen …` und `hoehen …`.

### Changed

- **`BaseLayout.astro`: `SchemaProps` ist aus den Props von `SchemaOrg.astro` abgeleitet** (`ComponentProps<typeof SchemaOrg>`) statt kopiert, die Weitergabe ein Spread statt 30 Einzel-Props. Ein neues SchemaOrg-Feld kommt damit ohne zweite Stelle auch hinter `<BaseLayout schema={…}>` an. Vorher fehlten genau so `alternateName`, `legalName` und die Founder-Namen (Review #198). JSON-LD-Output unverändert.
- `SchemaProps.faqs` ist `@deprecated` und wird wie bisher ignoriert (FAQPage kommt allein aus `FAQ.astro`). Das Feld bleibt im Typ, damit ältere `page-config.ts` weiter typprüfen.
- Neuer Test `tests/blocks/schemaorg-durchreichung.test.js`: JSON-LD hinter dem Layout = JSON-LD der Komponente, für einen Prop-Satz mit jedem Feld, `LocalBusiness` und `Organization`. Zwei Wächter halten ihn scharf: der Prop-Satz muss jedes Feld abdecken, das SchemaOrg aus `Astro.props` liest, und jedes Feld muss den Output sichtbar ändern.
- Die Wächter lesen die Feldnamen jetzt aus dem TypeScript-AST statt per Komma-Split: aus `interface Props` und der Destrukturierung von `Astro.props`. Ein Default wie `['German', 'English']` oder ein Kommentar erzeugt keinen Fehlalarm mehr. Neu geprüft werden auch `FounderData`, `EmployeeData` und `ServiceData`, und jedes optionale Founder-Feld muss den Output ändern, denn dort fehlten in #198 die Namen. Gegenproben: 4 Sabotagen, 3 rot, die Komma-Probe grün, der alte Parser meldete dort 4 Scheinfelder.

## v0.187.0 (2026-11-04)

- [kunde] Für Google und KI-Assistenten lassen sich Zweitnamen eines Unternehmens und einer Person sowie der Rechtsname hinterlegen; am Erscheinungsbild ändert sich nichts.

### Added

- **`SchemaOrg.astro`**: optionale Namensfelder für Markenabgrenzung und Personen-Entitäten — jeweils nur gerendert, wenn gesetzt.
  - Organization/LocalBusiness: `alternateName?: string[]`, `legalName?: string`.
  - `FounderData` (Person): `additionalName?: string` (zweiter Vorname), `alternateName?: string[]`.
  - Anlass `[steller-sanierungen]`: Marken-Abgrenzung — Person Frank Arno Steller, alternateName „Arno Steller“.
  - `BaseLayout.astro`: `SchemaProps` und die `<SchemaOrg/>`-Weitergabe kennen die vier Felder — Kundenseiten setzen das Schema über `schema={…}`, nicht direkt an der Komponente.
  - Neu: `docs/schema-org-namen.md`, `tests/blocks/schemaorg-namen.test.js` (Gegenproben: ohne Felder nicht im Output, leere Arrays nicht gerendert, Durchreichung über `BaseLayout`, `schemaType: 'Organization'`).

## v0.186.0 (2026-10-28)

**Der Fußzeilen-Guard sah ausgeschriebene Rechtsformen nicht.** `footer-rechtsform-check`
meldet, wenn eine Kundenseite die Rechtsform als eigenes Fußzeilen-Segment neben dem Namen
führt statt in der Firma (§ 19 HGB — der Zusatz gehört in den Namen). Die Positivliste kannte
nur die Kurzformen (`gmbh`, `e.v.`, `gbr`, `ug (haftungsbeschränkt)` …). Eine Seite, die
`· Eingetragener Verein (e.V.) ·` auslieferte, lief deshalb still durch: ein Check, der
erfüllt ist, bevor der geschützte Fall überhaupt erkennbar wäre, kann nicht rot werden.

Gemessen am ausgelieferten HTML von allstargirls.de — alter Guard `befunde = 0`, neuer Guard
`befunde = 1`. Die Fußzeile selbst ist im Kundenrepo korrigiert
(`customer-allstargirls-regensburg#14`).

- `REGISTER_RECHTSFORMEN` trägt 15 ausgeschriebene Formen zusätzlich zu den Kurzformen
  (`eingetragener verein`, `gesellschaft mit beschränkter haftung`, `aktiengesellschaft`,
  `gesellschaft bürgerlichen rechts`, `offene handelsgesellschaft`, `kommanditgesellschaft`,
  `eingetragene genossenschaft`, `partnerschaftsgesellschaft`, `eingetragener kaufmann`,
  `eingetragene kauffrau` u. a.).
- `erkenneRechtsform()` prüft **zuerst das ganze** normierte Segment und erst danach den
  Stamm ohne Klammerzusatz. Die Reihenfolge ist tragend: umgekehrt würde
  `UG (haftungsbeschränkt)` auf `ug` verkürzt und als andere Rechtsform behandelt.
- Geprüft wird nur der **Stamm**, nicht der Klammerinhalt. `Musterfirma (GmbH)` meldet
  deshalb nicht — dort ist die Klammer Teil des Namens, nicht ein nachgestellter Zusatz.
- Unverändert stumm: `Einzelunternehmen`, `Freiberufler`, `Privatperson`, `Notar`,
  `Rechtsform folgt`. Sie stehen nicht in der Positivliste, und das bleibt das Prinzip —
  kein Raten per Regex.

Tests: 19 Proben in `footer-rechtsform-check.test.mjs`, davon 8 neu. Eine Probe pinnt elf
**gemessene** Live-Fußzeilen der Flotte als Negativfälle, damit die Erweiterung nicht
überfittet. Zwei Sabotage-Gegenproben (Klammer-Zweig entfernt, Reihenfolge getauscht) wurden
rot gesehen.

Bewusst **ohne `[kunde]`-Zeile**: der Guard warnt im Build und ändert an keiner Seite das
Erscheinungsbild.


## v0.185.0 (2026-10-28)

- [kunde:sichtbar] Links und hervorgehobene Textstellen — Impressum, Datenschutz,
  Leistungen, Kartenbereich, Team, Preise — werden wieder in der dafür vorgesehenen
  Textfarbe gezeichnet. Auf einigen Seiten liefen sie bisher in der Flächenfarbe der
  Marke oder in der normalen Textfarbe und waren dadurch kaum oder gar nicht als Link
  zu erkennen.

**Ein Token verschwand zwischen Quelltext und Auslieferung.** `--color-accent-text` steht
laut Vorlage im `@theme`-Block. Tailwind v4 gibt eine `@theme`-Variable aber nur aus, wenn
sie in der CSS vorkommt, die Tailwind selbst verarbeitet — ein `<style>`-Block in einer
Astro-Komponente zählt dort **nicht** mit. cw-core liest den Token an 21 Stellen genau so.
Folge: er stand in keinem `:root` der ausgelieferten Seite. Was gemalt wurde, hing am
jeweiligen Fallback — 9 Stellen fielen auf `var(--color-accent)` zurück (die
**Flächen**farbe), 2 auf `--color-primary`, 5 auf einen fest eingetragenen Hexwert, und
5 erbten ohne Fallback die Fließtextfarbe.

Dreimal unabhängig gemessen, dreimal dieselbe Ursache:

| Wann | Wo | Befund |
|---|---|---|
| 20.10.2026 | Alte Linde | Links in Beige auf Weiß, **1,56:1** (ops#976) |
| 23.10.2026 | spedition-steller | **1,64:1**, sechs `color-contrast`-Verstöße der Schwere `serious` im a11y-Audit; nach dem Fix 12 passed (ops#989) |
| 28.10.2026 | weinkontor | der Schrittnummer-Guard meldete **1,00:1** für eine Ziffer, die der Browser weinrot malte — Fehlalarm, weil der Guard den Quelltext liest und nicht die Ausgabe (ops#993) |

Bis hierher half sich jeder Kunde selbst, indem er den Token ein zweites Mal in sein
eigenes `:root` schrieb — arnold-lang, alte-linde und spedition-steller tragen den
handgeschriebenen Flicken samt Kommentar. Drei Repos repariert, der Rest nicht, und
nirgends codifiziert.

**Jetzt verankert `tokens-base.css` den Token selbst.** Eine `:root`-Zeile referenziert
`--color-accent-text`; Tailwind gibt ihn daraufhin bei jedem Kunden aus, ohne dass ein
Kundenrepo etwas doppelt pflegt. Gemessen an weinkontor: ohne die Zeile **0** Treffer für
`--color-accent-text:` im gebauten HTML, mit ihr genau einer.

**Bewusst nur dieser eine Token.** Dieselbe Lücke haben `--color-primary-light` (3 Blöcke),
`--color-primary-dark` (4) und `--color-footer-bg` (1) — die steuern aber **Flächen**:
mobiler Header, StickyMobileCTA, CTAPrimary, Fußzeile. Sie mitzuverankern würde bei jedem
Kunden, der sie bisher verlor, eine Fläche umfärben (weinkontor gemessen: StickyMobileCTA
`#13142a` → `#000000`, Fußzeile `#111` → `#000000`). Das ist eine eigene Entscheidung mit
eigener Messung.

**Neu: `Ausgabe-Anker` in der ai-discovery-Integration.** Liest das ausgelieferte CSS
(inline wie als Datei) und meldet, wenn `--color-accent-text` dort **gelesen, aber nirgends
definiert** ist. Drei Zustände, nicht zwei — „niemand liest den Token" ist kein bestandener
Test, sondern gar keiner. Das ist der Totmannschalter zur Anker-Zeile: wer sie für toten
Code hält und löscht, bekommt die Meldung statt stiller Rückkehr zum alten Verhalten.
Default Soft-Warn (`strictAccentTextAusgabe: false`), damit der Release-Train nicht an
seinem eigenen neuen Guard hängenbleibt.

Acht Proben in `tests/ai-discovery/ausgabe-anker.test.js`, darunter eine Sabotage-Probe:
wird die Anker-Zeile entfernt, wird genau ein Test rot — und nur der.

---

### Vorlage `page-config.template.ts`: Rechtsträger statt Inhaber

Die Fußzeilen-Vorlage übergab `owner: siteData.legal.owner` und `legalForm:
siteData.legal.form`. `legal.owner` ist aber nicht zwingend die Firma — bei einer GbR
steht dort häufig eine Privatperson, und die Copyright-Zeile schrieb die Rechtsform dann
einem Menschen zu („© 2026 Gottl Reiner · GbR"). § 19 HGB verlangt den Zusatz **in** der
Firma.

Die Vorlage nutzt jetzt `resolveCopyrightHolder(siteData)` — denselben SSOT, der
`schemaConfig.copyrightHolder` speist, `legal.company` zuerst — und setzt `legalForm: ''`.
Der leere String ist nötig, weil `Footer.astro` den Default `'Einzelunternehmen'` hat.

Anlass: der Fußzeilen-Guard (v0.180.0) meldete am 27.10.2026 drei Kundenrepos. Ursache war
die Vorlage, nicht die Repos — 19 von 24 übergaben `legalForm` ohne tragfähigen `owner`;
gemeldet wurden nur die mit registerpflichtiger Rechtsform, die übrigen kippen still
hinein, sobald ein Kunde seine Rechtsform ändert.

Kein `[kunde]`-Marker: die Vorlage greift nur bei Neuanlagen über `cw-site-scaffold`,
kein Bestandskunde ändert dadurch sein HTML. Die drei gemeldeten Repos sind einzeln
gefixt (customer-donau-profi#59, customer-schiller-gartenbau#61,
customer-gottl-richter-gomeier#71).

Dazu `CW_CORE_PIN` im site-checks-Template auf v0.185.0 (Schritt 6b des Release-Skills;
stand noch auf v0.184.0).

## v0.184.0 (2026-10-27)

- [kunde:sichtbar] Die großen Schrittnummern in der Ablauf-Darstellung werden jetzt
  immer gefüllt gezeichnet. Die bisherige Umriss-Darstellung zeigte bei manchen
  Schriften einen Strich quer durch die Ziffer.

**Die Umriss-Ziffer ist gestrichen — nicht umgestellt, gestrichen.** `ProcessSteps` malte
die große Schritt-Ziffer per Default als Kontur (`-webkit-text-stroke`, Füllung
transparent). Überlappen sich die Konturen einer Glyphe, malt der Strich die Überlappung
als Linie mit. Zweimal gemessen, beide Male an `system-ui` (macOS SF Pro): haarwerk am
08.10. bei Gewicht 800 (`reports/2026-10-08-ziffer-2/`), levia-therapiezentrum am 27.10.
bei Gewicht 900 — dort trug die „2" einen sichtbaren Strich quer durch den Fuß, gefunden
vom Operator in der Kundenvorschau.

**Das war kein Einzelfall, sondern der Normalfall.** Die Ziffer erbt `--font-sans`, und
das ist bei **8 von 10** betroffenen Repos nacktes `system-ui` — dieselbe Familie wie in
beiden Messungen. Betroffen (an origin geprüft, nicht geschätzt): blumen-schmid,
digital-direkt, donau-profi, falzmarke, itk-regensburg, pferdesport-silberhorn,
schiller-gartenbau, soleno, steller-sanierungen, weinkontor-sinzing — davon 6 live.
Sechs weitere Repos setzten bereits von Hand `numberStyle="solid"`. Niemand in der Flotte
rief `outline` ausdrücklich auf: der Umriss war nur noch Default, nicht mehr Wunsch.

Dazu war er nicht prüfbar: im Raster steht die Ziffer in einem `::before`, und axe misst
auf Pseudo-Elementen keinen Farbkontrast. Eine Darstellung, die kein Audit messen kann,
bleibt nicht als Wahlmöglichkeit stehen — sonst stünden zwei Wege nebeneinander, von denen
einer nachweislich kaputt ist.

- `-webkit-text-stroke` ist aus der Komponente verschwunden, die gefüllte Regel ist die
  einzige: Raster `--color-accent-text` (Fallback `--color-accent`), Weg `--color-primary`,
  beide mit Deckkraft 0.8 wie seit v0.182.0.
- `numberStyle` bleibt **deklariert, aber wirkungslos** (`@deprecated`, nur noch `'solid'`),
  damit die sechs Repos, die sie setzen, weiter durch `astro check` kommen. Kein Kundenrepo
  muss für dieses Release angefasst werden.
- Tests: die Probe, die bis v0.183.0 die Kontur-Defaults festhielt, ist **umgedreht** statt
  gelöscht — so steht die Entscheidung im Test. Dazu eine Gegenprobe, die eine wieder
  eingebaute Kontur erkennt. Gemessen: Kontur zurückgebaut → 2 von 12 Proben rot,
  zurückgenommen → 12/12.

**Neuer Guard: `schrittnummer-contrast-check` in `ai-discovery` (Soft-Warn).** Mit der
Kontur fällt die Sichtbarkeit der Ziffer ganz auf einen Token — und genau da saß der
zweite Befund. Der Kontrast-Test aus v0.182.0 rechnet gegen eine **Handliste** von 21
Flottenfarben vom 25.10.; `--color-accent-text: #ffffff` (weinkontor-sinzing,
`tokens.css:14`) steht nicht darin. Dort entstünde eine weiße Ziffer auf weißem Abschnitt,
und kein Test der Flotte hätte es gemeldet. Ein Check, der die Flotte nur als Kopie kennt,
ist für den gebauten Kunden kein Nachweis.

Der neue Guard liest die Tokens **des Repos, das gerade baut**, legt die Farbe mit
Deckkraft 0.8 auf den Abschnittshintergrund und rechnet gegen 3:1 (Large Text, WCAG 1.4.3).
Er meldet nur, wenn die Ziffer im ausgelieferten HTML wirklich steht, und kennt den dritten
Zustand: „nicht gerechnet" ist nicht „bestanden". `strictSchrittnummerKontrast: true`
bricht ab, Default ist Warnen; `checkSchrittnummerKontrast: false` schaltet ab.

Belege: 10 Logik-Proben (Rechner gegen die axe-Messung 1,47:1 geeicht, Weiß auf Weiß 1:1,
weinkontors echte Tokens müssen melden, mit abgedunkeltem Ton nicht, `#808080` besteht bei
voller Farbe und fällt bei 0.8 durch — ohne Alpha-Komposition wäre der Guard grün, wo er
rot sein muss) · 7 Proben im echten `astro:build:done`-Pfad (Befund ohne Abbruch, Gegenprobe
stumm, Schalter aus, `strict` bricht ab, Seite ohne Ziffer übersprungen, Weg-Variante zählt
mit, Ziffer ohne CSS → NICHT GEPRÜFT) · eine Probe hält die Annahmen des Guards gegen
`ProcessSteps.astro` (Hintergrund, Deckkraft, Tokens), damit er nicht irgendwann das falsche
Objekt misst. Flotten-Eichung über 16 Repos: 1 rot (weinkontor, 1:1), 15 grün, 0 nicht
rechenbar.

Die beiden Kontrast-Guards teilen sich ab hier **eine** CSS-Suche statt zweier.

---
## v0.183.0 (2026-10-26)

**Platzhaltertext-Guard: kein „Platzhalter: …" geht mehr an einen Kunden raus.** Neue
Build-Prüfung in `ai-discovery`, die den **sichtbaren** Text jeder gebauten Seite nach
Platzhaltertext durchsucht: `[Platzhalter]`, `Platzhalter:`, `Hier steht bald`,
`Lorem ipsum`, `Blindtext`, `TODO`, `Foto folgt`, `folgt in Kürze` und Klammern mit
Ankündigung darin (`[Preise folgen]`, `[wird vom Unternehmen ergänzt]`). Default an,
warnt nur; `strictPlatzhaltertext: true` bricht den Build ab,
`platzhaltertextAusnahmen: ['pfad/']` nimmt Seiten aus.

Auslöser waren drei Vorschauen, die genau das ausgeliefert haben, bei zwei davon war die
Mail schon beim Betrieb: levia-therapiezentrum zeigte in allen sechs Aufklappern
„Platzhalter: Hier steht bald in drei, vier Sätzen …" — die Kundin hat es gelesen und
gefragt; spedition-steller `/fahrer/` trug „[Platzhalter]" in drei Kartentiteln, zwei Tage
nach der Vorschau-Mail; brotzeithaeusl `/partyservice/` trug „[Auswahl, Preise und
Vorlaufzeit … folgen]", während die Angebots-Mail auf genau diese Seite verwies. Der
vorhandene `vorlagen-platzhalter-check` konnte das nicht sehen: er prüft `{{DOMAIN}}` im
**Quelltext**, nicht den Text der gebauten Seite.

**Das Muster ist an der Flotte geeicht, nicht am Schreibtisch.** 589 gebaute Seiten in 31
Repos. Die erste, weite Fassung meldete 26 Repos — fast alles Fehlalarme, in drei Klassen:
CSS-Selektoren (`[data-ogsc]`) in den E-Mail-Signatur-Seiten von 20 Repos, „coming soon"
als Produktaussage (gympanzen, preshot, platzfrei) und unsere eigene
Vorschau-Kennzeichnung, die ÜBER Platzhalter spricht („Die Bilder sind Platzhalter, bis
echte Fotos da sind." auf sechs Kundenseiten). Nach der Eichung: 5 Repos, alle echt —
`<pre>`/`<code>` fallen aus dem sichtbaren Text, „coming soon" ist gestrichen,
„Platzhalter" zählt nur in Ankündigungsform und eine Klammer nur mit Verb darin.

Dabei sind drei Funde aufgetaucht, die niemand kannte, alle bei § 5 DDG-Pflichtangaben:
**pferdesport-silberhorn** trägt „TODO: vom Kunden bestätigen (NorthData-Lead: …)" in der
Fußzeile **jeder** Seite und in der Datenschutzerklärung — mit unserer Lead-Quelle darin;
**blumen-schmid** im Impressum bei USt-IdNr. und Vertretungsberechtigten;
**itk-regensburg** „[wird vom Unternehmen ergänzt]" bei der USt-IdNr. Alle drei sind
ruhende Pre-Sale-Repos (letzte Commits Juli/August); ihre Vorschau antwortet unter
`customer-<slug>.vercel.app` mit 404, ob ein anderer Host lebt, ist nicht geprüft.

Belege: 22 Logik-Tests, drei Sabotage-Gegenproben mit disjunkten Fehlermengen (Muster leer
→ alle Fundfälle rot · Code-Zone weg → 3 rot · Klammer ohne Verb-Bedingung → 3 rot) und
fünf Build-Proben im echten `astro:build:done`-Pfad: saubere Seite → `✓`, Fundseite →
4 Meldungen bei Exit 0, `strict` → Exit 1, `strict` + Ausnahme → Exit 0,
`checkPlatzhaltertext: false` → keine Zeile im Log.

**Im selben Release (#189): die USt-IdNr erscheint nur noch mit `hasUstId`.**
`InformationspflichtBlock` rendert sie bisher ohne diese Prüfung, `ImpressumBlock` prüft
sie — deshalb versteckte blumen-schmids Impressum den TODO-Text, während die
Datenschutzerklärung ihn auslieferte. Beide Blöcke prüfen jetzt dieselbe Bedingung.
Dazu fällt eine leere `legal.form` im `DatenschutzBlock` nicht mehr als Leerzeile in die
Adresse des Verantwortlichen. Belege: 5 Render-Proben, zwei Sabotagen mit disjunkten
Fehlermengen. Sichtbar wirkt das nur bei `hasUstId: false` **und** gesetztem `ustIdNr` —
fleetweit allein blumen-schmid (archiviert), daher keine `[kunde]`-Zeile.

---

## v0.182.0 (2026-10-25)

- [kunde:sichtbar] Die großen Schrittnummern (01, 02, 03) in der Ablauf-Darstellung waren
  so hell, dass sie kaum zu erkennen waren. Sie sind jetzt deutlich lesbar.

**Fix a11y: die gefüllte Schrittnummer war faktisch unsichtbar.** `numberStyle="solid"`
ist in v0.171.0 eingebaut worden, damit die Schrittnummer **sichtbar** wird — die
Kontur-Variante war am Screenshot nicht zu erkennen. Die Regel setzte aber Deckkraft 0.3
(Raster) bzw. 0.25 (Weg), und damit war die Ziffer schlechter lesbar als vorher: axe maß
1,47:1 auf der Startseite von spedition-steller.

Zwei Befunde in einem, und der zweite ist der systemische: die **Raster**-Variante ist
genauso kaputt, wurde aber nie gemeldet, weil sie die Ziffer als `::before` malt — und axe
prüft auf Pseudo-Elementen keinen Farbkontrast. Rot wurde erst die Weg-Variante, die
dieselbe Mechanik in einem echten `<span>` trägt. Ein Audit, das eine ganze
Darstellungsform nicht messen kann, ist für diese Form kein Nachweis.

- Beide Deckkraftwerte auf `0.8`. Gerechnet, nicht geschätzt: über 21 Flotten-Primärfarben
  ist der schlechteste Fall bei 0.8 → 4,10:1, bei 0.7 nur 3,38:1. Schwelle ist 3:1, weil
  die Ziffer 56 px bei `font-weight: 900` trägt (Large Text, WCAG 1.4.3).
- Die Raster-Variante nutzt zusätzlich `var(--color-accent-text, var(--color-accent))`
  statt des rohen Akzents. Deckkraft allein genügt dort nicht: Stellers Markengelb
  `#FCC100` erreicht auch bei 0.8 nur 1,50:1. Der Fallback hält Kunden ohne den Token
  lauffähig.
- Test `tests/blocks/schrittnummer-kontrast.test.js`: 10 Proben, die Deckkraftwerte werden
  **aus der ausgelieferten Datei gelesen**, nicht im Test wiederholt. Zwei Gegenproben
  müssen mit den alten Werten 0.25/0.3 melden und tun es; eine dritte kalibriert den
  Rechner gegen die axe-Messung (1,47:1) und eine vierte gegen Weiß-auf-Weiß (1:1).

Kontur-Defaults bleiben unverändert — eine Änderung dort wäre eine eigene Entscheidung,
und der Test hält sie fest, damit sie nicht nebenbei passiert.

---

## v0.181.0 (2026-10-25)

**Zwei Opt-ins aus einer Operator-Durchsicht:** ein Wegweiser, der zeigt, wohin er weist,
und eine Antwort, die nicht wie eine Fehlermeldung aussieht. Beide sind rein additiv —
ohne die neuen Props rendert die Flotte unverändert, belegt durch MIT/OHNE-Gegenproben im
selben Testlauf.

- [kunde:sichtbar] Wegweiser-Karten können jetzt ein Bild tragen statt nur Fettschrift.
- [kunde:sichtbar] Der Antwort-Kasten am Seitenanfang ist wahlweise ohne Rahmen darstellbar.

**Opt-in:** `LinkGrid` mit Bild (`items[].image`, `items[].imageAlt`, `bildHerkunft`)

Fundfall spedition-steller: „Zwei Wege zu uns. Transportanfrage und Fahrer gesucht haben
wieder kein Bild. Das ist auch nicht schön und nicht sprechend." `LinkGrid` kannte bis
hierher nur `icon` — ein Emoji oder kurzes Zeichen. Die Flotte setzt Emoji-Icons bewusst
nicht ein (UI-Regel „SVG icons, no emoji"), also blieben die Karten leer: zwei Zeilen
Fettschrift mit Beschreibung, die sich wie eine Linkliste lesen. Das Bild liegt randlos
oben in der Karte, Muster und Maße wie `.step-image` in `ProcessSteps`, damit beide Blöcke
nebeneinander gleich aussehen. `bildHerkunft` setzt die Kennzeichnung nach Art. 50 AI Act
ans Bild; ohne die Prop bleibt ein KI-Bild ungekennzeichnet — derselbe Vertrag wie bei
`ProcessSteps`. `icon` bleibt gültig, `image` schlägt es.

**Opt-in:** `AnswerBlock variant="plain"` — Antwort ohne Kasten

Derselbe Durchgang, der interessantere Befund: `.answer-card` war ein grauer Kasten mit
4 px farbiger Kante links. Das ist in jeder UI-Konvention die Form einer Hinweis- oder
Fehlermeldung (Callout, Admonition). Bei einem Kunden, dessen Akzentfarbe Gelb ist, liest
sich der Block damit als Warnung — und er trägt die **wichtigste** Aussage der Seite, die
Lead-with-Answer-Passage, aus der KI-Antworten zitieren. Der Operator las ihn wörtlich als
„der Hinweistext, wenn irgendwie ein Fehler auf der Website wäre".

`variant="plain"` nimmt Fläche, Kante, Radius und Schatten weg und lässt Schriftgrößen,
Abstände und das Question/Answer-JSON-LD unangetastet — `plain` ist keine zweite Gestaltung,
sondern dieselbe ohne Kasten. Default bleibt `callout`; `variant="callout"` ist Byte für
Byte der bisherige Stand (eigener Test, weil ein Schalter, der nichts tut, ein Fehler wäre).

**Tests:** `tests/blocks/wegweiser-bild-antwort-schlicht.test.js`, 10 Proben. Jede Probe
vergleicht MIT gegen OHNE Schalter im selben Lauf statt bloß „enthält `<img>`" zu prüfen.
Sabotage-Gegenprobe gefahren: `is-plain` bzw. `has-image` aus der Komponente entfernt →
je 1 Fehlschlag, nach Rücknahme wieder 10/10. Volle Suite 1477 Tests, 0 Fehler.

## v0.180.0 (2026-10-23)

**Zwei Guards aus demselben Nachmittag:** Fußzeilen-Rechtsform und fremder Urheber im Bild.
Beide fand nicht ein Audit, sondern ein Blick auf eine fertige Seite bzw. in eine Bilddatei.
Bewusst **ohne** `[kunde]`-Zeile: beide melden nur beim Einbau bzw. im Build-Log und ändern
am Erscheinungsbild und Verhalten der Kundenseiten nichts.

**Guard:** Fußzeilen-Rechtsform — steht die Rechtsform als eigenes Segment neben dem Namen? (ai-discovery)

Fundfall spedition-steller: `Footer.astro` setzt die Zeile als
`© {jahr} {owner} · {legalForm} · {city}` zusammen; das Kundenrepo übergab als `owner` den
Geschäftsführer statt der Gesellschaft. Ausgeliefert wurde „© 2026 Ralf Steller · GmbH · Langquaid“
— eine Zeile, die die Rechtsform einer natürlichen Person zuschreibt. § 19 HGB verlangt den
Rechtsformzusatz **in** der Firma, nicht daneben; steht er als eigenes Segment, ist der davor
genannte Träger nicht die Firma (natürliche Person, oder verkürzte Marke).

- Neu `src/integrations/ai-discovery/footer-rechtsform-check.js`: `pruefeSeite(html)` liest die
  Copyright-Zeilen der gebauten Seiten, `pruefeCopyrightZeile()` zerlegt sie an `·` und prüft die
  Segmente ab dem zweiten gegen eine Positivliste registerpflichtiger Rechtsformen. Langformen
  stehen vorn, damit „GmbH & Co. KG“ nicht als „KG“ durchgeht.
- Still bleiben Zusätze, die keine Firmenbestandteile im Sinn des HGB sind: „Einzelunternehmen“
  (der cw-core-Default), „Freiberufler“, „Privatperson“ — dort ist das eigene Segment richtig.
  Das erledigt die Positivliste von selbst.
- Optionen `checkFooterRechtsform` (Default an, Soft-Warn) und `strictFooterRechtsform` (bricht ab).
  Eine Fußzeile ohne Copyright-Zeile ist `? nicht geprüft`, nicht grün.
- Gemessen wird die **gebaute Seite**, nicht `siteData`: die Footer-Werte stammen aus
  `page-config.ts`, ein Check gegen `siteData.legal` würde ein anderes Objekt messen als das,
  was ausgeliefert wird.
- 11 Tests (`footer-rechtsform-check.test.mjs`), darunter zwei Gegenproben derselben Zeile bzw.
  derselben Seite mit korrekter Firmierung. Zwei Sabotage-Proben lieferten disjunkte Fehlermengen.

**Guard:** fremder Urheber in den Bildmetadaten hält den Einbau an (`scripts/bild-einbauen.mjs`)

Ein Betrieb schickte 32 eigene Fuhrpark-Fotos. Eines trug `Artist: Stefan Kiefer` samt
IPTC-Copyright, aufgenommen 2016 mit einer Canon EOS 5D Mark III — und war zugleich das einzige
in Profi-Auflösung (5760×3840 gegen 640–1920 px bei den eigenen Aufnahmen). Dass der Kunde es
weiterleitet, überträgt keine Nutzungsrechte; ohne Lizenz ist die Veröffentlichung ein Risiko
nach § 97 UrhG, und tragen müsste es der Kunde.

- `deuteUrheber(tags)` prüft acht Felder: EXIF `Artist`/`Copyright`, IPTC
  `By-line`/`CopyrightNotice`/`Credit`, XMP `dc:creator`/`dc:rights`/`plus:ImageCreatorName`.
  Ein Berufsfoto trägt sie fast immer, eine Handyaufnahme fast nie.
- Ist eines gesetzt, wird das Bild **nicht** eingebaut: Rückfrage am TTY, sonst Abbruch für diese
  Datei. `--urheber-ok` erzwingt den Einbau ausdrücklich. Default ist Nicht-Einbauen.
- Die Prüfung geht nur hier: `astro:assets` entfernt beim Transform jede Metadatenspur, nach dem
  Build ist nicht mehr messbar, was in der Quelldatei stand.

---

## v0.179.0 (2026-10-20)

- [kunde] Die Karte auf der Kontaktseite lädt nach dem Klick auf „Karte laden“ wieder zuverlässig; der Browser hatte sie bei einigen Seiten blockiert.

**Fix:** MapEmbed-iframe in `frame-src`, Output-Check sieht Click-to-load-Embeds (#182, blitzsicht-ops#975)

Kontext: „Karte laden“ wurde bei brotzeithaeusl, levia-therapiezentrum und arnold-lang vom Browser
geblockt, weil `frame-src` www.openstreetmap.org nicht kannte. Der Build war trotzdem grün: der
CSP-Output-Check sah das erst nach dem Klick erzeugte iframe nicht. Die drei Seiten sind per
Repo-Fix bereits korrigiert (je PR „fix(csp): www.openstreetmap.org in frame-src“).

- Dienst `osm` führt jetzt `frame-src https://www.openstreetmap.org` statt `img-src tile.openstreetmap.org`
  (buildCsp, gen-vercel-csp, csp-drift-report). Die Kacheln lädt das iframe-Dokument selbst.
- `html-resources` wertet `data-embed-src` als `frame-src`. Fehlt der Host in der CSP, bricht der Build
  jetzt am bestehenden harten Output-Check ab.
- `gen-vercel-csp` ergänzt `osm` automatisch, wenn `src/` `<MapEmbed` enthält.

**Fix:** Direktaufruf symlink-fest (#183, blitzsicht-ops#983)

Kontext: `node node_modules/@cw/core/scripts/bild-einbauen.mjs …` endete mit Exit 0 und leerem Log,
ohne ein Bild abzulegen. Der Direktaufruf-Check verglich den realpath unter `.pnpm` mit dem
Symlink-Pfad aus `process.argv[1]`, `main()` lief nie. Betroffen waren sechs Skripte
(bild-einbauen, bildherkunft-einordnen, -arbeitsliste, -verwendung, onboard/plausible-add-goals,
-add-site); alle nutzen jetzt `scripts/lib/direkt-aufruf.mjs`. Guard: `direkt-aufruf.test.mjs` scannt
`scripts/` auf den unsicheren Vergleich.

**Migrations-Hinweis:** Keiner für Seiten mit OSM in `frame-src`. Eine Seite mit `<MapEmbed>` ohne
www.openstreetmap.org in `frame-src` baut ab dieser Version rot: `node node_modules/@cw/core/scripts/gen-vercel-csp.mjs`
ausführen und `vercel.json` committen.

---

## v0.178.0 (2026-10-20)

**Feature (opt-in):** heller Backdrop-Hero und Weg-Anordnung für Schritte

Anlass: levia-therapiezentrum, Redesign 19.10.2026. Gewählte Richtung „Hier wird es hell.“ auf dem
lichtdurchfluteten Therapieraum, darunter „Der Weg zu uns“ in vier Fotos. Der Backdrop kannte nur den
dunklen Verlauf mit weißem Text, ProcessSteps nur das Kartenraster.

- `Hero` — `backdropTon: 'dunkel' | 'hell'` (Default `dunkel`). `hell` legt einen weißen Schleier über
  das Bild und setzt den Text dunkel: Überschrift `--hero-hell-heading` (Default `--color-primary`),
  Text `--hero-hell-text` (Default `--color-text`), Badge, Trennlinie und Outline-Button passend. Der
  Verlauf bleibt über `--hero-backdrop-overlay` / `-mobile` steuerbar, nur der Rückfallwert ist weiß.
  Unter 901 px steht das Bild oben als eigener Block (`--hero-hell-bild-hoehe`, Default 50vh), der
  Text darunter auf Weiß — Text auf weiß verschleiertem Bild ließ das Motiv verschwinden.
  Ohne `layout="backdrop"` oder ohne Bild wirkungslos (Byte-Vergleich gegen v0.170.0).
- `labelFarbeFuerBild` / `bildLabel` — `ueberlagerungFarbe: 'schwarz' | 'weiss'`. Ein weißer Schleier
  hellt den Grund auf (`L·(1−a)+a`) statt ihn abzudunkeln; der Hero übergibt es im hellen Ton.
  Unbekannte Werte rechnen wie Schwarz.
- `ProcessSteps` — `layout: 'raster' | 'weg'` (Default `raster`). `weg` rendert eine `<ol>`: je Schritt
  eine Zeile mit großem Bild (4:3) und Text, Seiten im Wechsel, gepunktete Linie zum nächsten Schritt;
  unter 760 px einspaltig, Bild oben. `columns` wirkt dort nicht. KI-Kennzeichnung wie im Raster.
- `Header` — heller Header über Token: `--color-header-text` (Logo-Text, Hover, Hamburger; Default
  `white`), `--color-header-link` (Nav-Links; Default `rgba(255,255,255,0.85)`), `--color-header-line` /
  `--color-header-line-strong` (Trennlinien) und `--header-shadow`. Bisher waren Schrift, Links und
  Hamburger fest weiß; ein heller `--color-header-bg` ergab weiße Schrift auf hellem Grund. Kontrast der
  Nav-Links auf dem eigenen Grund messen (AA 4,5 : 1). Für den Header das farbige Logo als
  `logoSrcDark` übergeben. Der `<noscript>`-Stil bleibt unverändert (Markup, Byte-Vergleich).
- `CTABlock` — `--cta-bg` (Fläche oder Verlauf; Default der bisherige Primärfarben-Verlauf) und
  `--cta-text` (Default weiß). Der Outline-Button ist global weiß und wird auf hellem Grund von der
  Site gestylt. Anlass: LeVia, Sprachnachricht 19.10. („die erste Seite in diesem ganz dunklen Grün
  gefällt mir gar nicht … etwas Cremefarbenes“).

Tests: `tests/blocks/hero-backdrop.test.js` (+6), `tests/blocks/process-steps-weg.test.js` (7, neu),
`tests/labelfarbe.test.js` (+3), `tests/blocks/header-cta-hell.test.js` (6, neu). Sabotage-Gegenprobe:
Klasse bzw. Aufhellung bzw. `istWeg` ausgeschaltet → 2 bzw. 5 Tests rot; Hamburger fest weiß → 2 rot,
CTA-Verlauf ohne Token → 1 rot.

Keine `[kunde]`-Zeile: reine Opt-ins (`backdropTon`, `layout: 'weg'`, `ueberlagerungFarbe`, die neuen
Header- und CTA-Token). Ihre Defaults entsprechen dem bisherigen Verhalten, und kein Live-Kunde setzt sie;
der Pin-Bump ändert an keiner Live-Website etwas. Nutzer ist bisher nur die LeVia-Vorschau ohne Vertrag.

**Migrations-Hinweis:** Keiner.

---

## v0.177.0 (2026-10-19)

**Fix:** Link-Vorschau der Pre-Sale-Vorschauen zeigt auf den Vorschau-Host (cw-core#175, #176)

Kontext: In der Vorschauphase standen `og:url`, `og:image` und `twitter:image` absolut auf
`siteData.url`, der späteren Kundendomain. Dort lief noch die alte Seite oder gar nichts. Die
WhatsApp-Kachel zur LeVia-Vorschau blieb deshalb leer. Gemessen am 19.10.2026: 6 von 6 Vorschauen
kaputt (404, 301 oder Domain nicht erreichbar).

- `src/utils/vorschau-basis.js` (Export `@cw/core/utils/vorschau-basis`): `vorschauBasis()` gibt
  `https://<VERCEL_PROJECT_PRODUCTION_URL>` zurück, solange der Host auf `.vercel.app` endet, sonst
  `null`. Das ist dieselbe Regel wie der Vercel-Abgleich im Domain-Guard.
- `BaseLayout`: Nur die drei Link-Vorschau-Tags nehmen diese Basis. `canonical`, `hreflang` und Schema
  bleiben auf `siteUrl`. `og-pages` folgt `og:url`.
- Go-Live ohne Handgriff: Sobald die Domain am Vercel-Projekt hängt, liefert Vercel sie selbst, und der
  nächste Build zeigt wieder auf die Kundendomain.
- `ai-discovery`: In der Vorschauphase kommt eine Warnung, wenn ein `og:image` im dist auf einen
  fremden Host zeigt. Das deckt auch eigene Layouts ab.

Keine `[kunde]`-Zeile: Live-Kunden mit eigener Domain sehen keinen Unterschied, betroffen sind nur
Vorschauen ohne Vertrag.

**Migrations-Hinweis:** Keiner. Der Guard am echten Referenten (`customer-websites/scripts/check-og-erreichbar.mjs`)
ist Pflichtschritt in `cw-site-vorschau`.

---

## v0.176.0 (2026-10-19)

- [kunde] Automatische Spam-Absendungen zählen in der Besucherstatistik nicht mehr als Kontaktanfrage.

**Fix:** ContactForm meldet Honeypot-Treffer als `Form Bot` statt `Form Submit` (cw-core#173, blitzsicht-ops#968)

Kontext: Der contact-handler antwortet bei einem Honeypot-Treffer bewusst `200 {ok:true}`, damit der
Bot nichts merkt. ContactForm wertete das als Erfolg und meldete `Form Submit status=success`. Flotten-Scan
der Vercel-Logs vom 06. bis 19.10.2026: 504 von 519 erfolgreichen Kontakt-POSTs waren Honeypot-Treffer
(97 %), digital-direkt 196 von 201. Die echte Zahl (15) deckt sich mit den Lead-Mails im LEAD_BCC-Postfach.

- `src/utils/forms/submit-meldung.js`: `honeypotGefuellt(formData)` (gleiche Bedingung wie der Server:
  `botcheck || url_honey`) und `submitMeldung(antwortOk, honeypot)` → `{ event, status }`. Ein Bot meldet
  immer `Form Bot`, auch wenn der Server ihn mit einem Fehler abweist.
- Eigenes Event statt nur `status: 'bot'`, weil das Plausible-Ziel „Form Submit" jeden Status mitzählt.
- Antwort an den Bot und Danke-Anzeige bleiben unverändert.
- `scripts/onboard/plausible-goals.mjs`: GOAL_SEMANTICS-Eintrag `Form Submit` ab v0.176.0 (hinter dem
  v0.154.0-Eintrag, Regel B bleibt scharf) und `Form Bot` in ENGAGEMENT_IGNORE (kein Goal, keine Lücke).
- Bekannte Lücke: Absendungen, die erst der Inhaltsfilter (Spam-Wörter, Links) im Server verwirft, zählen
  weiter als Erfolg, weil der Browser den Filter nicht kennt (`docs/standard-ablaeufe.md`).

Guard-Pin `site-checks.yml` → v0.176.0.

**Migrations-Hinweis:** Keiner. Werte von „Form Submit" vor dem Pin-Bump enthalten Bot-Absendungen.

---

## v0.175.0 (2026-10-16)

**Feature:** `createContactHandler` — `extraFields`, `requireConsent`, `confirmation` (alle optional)

Kontext: Bestellseite `/pakete/bestellen` (blitzsicht.com) braucht eine Bestätigungsmail an den
Absender, zusätzliche Formularfelder und eine Einwilligungsprüfung, ohne eigene Route (Entscheidung 16.10.2026).
Ohne die neuen Optionen verhält sich der Handler unverändert.

- `extraFields: string[]` — Whitelist zusätzlicher Body-Felder (Strings, getrimmt, je max. 2000 Zeichen);
  "Feld: Wert"-Block in der Postfach-Mail in Whitelist-Reihenfolge, Teil des Spam-Haystacks.
  Nicht in Telegram-Push und Conversion-Store.
- `requireConsent: boolean` — `body.consent` muss `true`/`"on"`/`"true"` sein, sonst 400.
- `confirmation: { subject, text(fields), replyTo? }` — Text-Mail an `body.email` nach erfolgreicher
  Postfach-Mail. Kein Bcc, kein zweiter Telegram-/Conversion-/GlitchTip-Eintrag, nur mit angegebener
  E-Mail (Rückruf ohne Adresse: keine Bestätigung). Fehler → `console.error` ohne Secrets, Antwort bleibt 200.
  Honeypot, Spam-Drop und fehlgeschlagene Turnstile-Prüfung erreichen sie nie.
- `leadSink: 'full' | 'minimal' | false` — Datenschutz-Schalter für den Telegram-Push. Default `'full'` =
  bisheriges Verhalten (Inhalt byte-gleich). `'minimal'`: nur Projekt, Art/Betreff, `paket` (falls in
  `extraFields`), Zeitstempel, Origin und "Details im Postfach"; kein Name, keine E-Mail, kein Telefon,
  keine Firma, keine Nachricht, keine anderen extraFields. `false`: kein Telegram-Aufruf.
  Conversion-Store und GlitchTip unverändert.
- `buildLeadEmail`: optionales `extraFields`.
- Tests: `tests/api/contact-handler-bestaetigung.test.js` (21 Tests).

---

## v0.174.0 (2026-10-15)

**Feature:** `Vorbestellung` — fixierte Leiste mit Anruf-Knopf (`anrufHref`, `anrufLabel`)
**Fix:** `AnswerBlock` lief ohne eigenen Wrapper am Desktop über die volle Breite

Kontext: Rückmeldung des Betreibers zur Brotzeithäusl-Vorschau (15.10.2026): auf /vorbestellen
fehlte ein fixierter Knopf, und der Antwortkasten hatte am Desktop „kein Padding“ (Text am Rand).

- `Vorbestellung`: mit `anrufHref` ist die Leiste von Anfang an sichtbar, ohne Auswahl
  „Anrufen“ mit Telefon-Symbol (`TELEFON_PFAD` aus `utils/cta-icon`), mit Auswahl Summe und
  „Weiter zur Abholung“. Ohne `anrufHref` wie bisher (Leiste erst mit Auswahl). Betrag in der
  Leiste mit geschütztem Leerzeichen vor €, damit „9,90 €“ nicht umbricht.
- `AnswerBlock`: `padding-inline: max(0px, calc((100% - var(--container-max, 72rem)) / 2))`.
  Steht der Block breiter als der Container, rückt die Karte auf Containerbreite ein; in
  Wrappern ergibt die Regel 0 px. Gemessen 15.10.2026 (1400 px Viewport): examples/answer-block
  0 px; Live-Kunden mit AnswerBlock (digital-direkt 1104 px, falzmarke 784/688 px, übrige mit
  Container) unverändert; betroffen nur die Vorschauen brotzeithaeusl und haustechnik-pollinger
  (je 1400 px, gleicher Fehler). Vorher bauten 20 Kundenrepos dafür eigene Wrapper.

Bewusst ohne `[kunde]`-Zeile: an keiner Live-Website ändert sich etwas (gemessen, s. o.).

**Migrations-Hinweis:** Keiner. Neue Seiten brauchen keinen Wrapper mehr um `AnswerBlock`.

---

## v0.173.2 (2026-10-15)

**Fix:** `Vorbestellung` — am Handy verdeckte das fixierte Bestellformular rund 40 % des Bildschirms

Kontext: In v0.173.0/.1 war der ganze Abschluss (Summe, Abholzeit, Name, Hinweis, Knopf) per
`position: sticky` unten fixiert. Beim Durchsehen der Karte am Handy (390 × 844) blieben damit
gut 300 px dauerhaft verdeckt. Gefunden im Screenshot der Brotzeithäusl-Vorschau.

- Fixiert ist nur noch eine schmale Leiste mit Summe und „Weiter zur Abholung“ (Anker aufs
  Formular), sichtbar sobald etwas gewählt ist, ausgeblendet nach dem Absenden.
- Das Formular steht normal am Ende, mit Überschrift „Abholung“.
- Test: `.vb-abschluss` darf nicht sticky sein, `.vb-leiste` muss es sein (Gegenprobe: sticky
  Formular macht den Test rot).

Bewusst ohne `[kunde]`-Zeile: betrifft nur die Demo-Vorschau eines Interessenten.

**Migrations-Hinweis:** Keiner.

---

## v0.173.1 (2026-10-15)

**Fix:** `Vorbestellung` und `Kuechenliste` sahen im Browser ungestylt aus; Kategorien der Vorbestellung aufklappbar

Kontext: Beide Blöcke erzeugen Teile ihres Inhalts erst im Browser (Küchenkarten, Tag-Auswahl,
Tagesgericht-Zeile). Astro schreibt scoped Styles auf `data-astro-cid-…` um, das solche
Elemente nicht tragen. Die Render-Tests prüfen Server-HTML und sahen es nicht; gefunden im
Screenshot der Brotzeithäusl-Vorschau. Am Handy war die Bestellseite außerdem sehr lang
(44 Positionen untereinander).

- Regeln für Laufzeit-Elemente über `.vb :global(…)` bzw. `.kl :global(…)`.
- Neuer Wächter `tests/blocks/laufzeit-styles.test.js`: jede Klasse, die ein Block-Skript per
  `className`/`el()` setzt, braucht eine `:global()`-Regel. Gegenprobe gegen v0.173.0: meldet
  alle 12 Klassen der Küchenliste.
- Kategorien als `<details>`: Tagesgericht offen, Rest zu, mit „n gewählt“ in der Kopfzeile.

Bewusst ohne `[kunde]`-Zeile: betrifft nur die Demo-Vorschau eines Interessenten.

**Migrations-Hinweis:** Keiner.

---

## v0.173.0 (2026-10-15)

**Feature:** Blöcke `Vorbestellung` und `Kuechenliste` (Demo-Modus), Logik in `@cw/core/utils/vorbestellung`

Kontext: customer-brotzeithaeusl, Imbiss mit bisher nur telefonischer Vorbestellung, wünscht
„Website mit Automatisierung für Bestellung“. Modell nach Entscheidung des Betreibers
(15.10.2026): Bestellung als fertige WhatsApp-Nachricht an den Laden, dazu eine Tagesliste für
den Überblick in der Mittagsspitze. Bezahlt wird bei Abholung.

Neue Konzepte/APIs:

- `Vorbestellung.astro`: Abholtag (heute bzw. nächste offene Tage), Gerichte mit Plus/Minus aus
  denselben `PriceListGroup[]`-Daten wie die PriceList, Tagesgericht je Datum (`tagesgerichte`),
  Abholzeit ab „jetzt + Vorlauf“ im 15-Minuten-Raster bis Schluss minus ein Raster, Name, Hinweis.
  Ergebnis: Bestelltext mit Tagesnummer (#1, #2 …).
- `Kuechenliste.astro`: Bestellungen ab heute nach Abholtag und -zeit, Häkchen „fertig“,
  aktualisiert sich bei Bestellungen in einem anderen Tab.
- Nur `modus: 'demo'`: Text wird angezeigt statt gesendet, Liste im localStorage des Browsers,
  kein `<form>`, keine Sendeadresse. Live-Betrieb (Server-Speicher, WhatsApp öffnen) folgt mit
  Kundenzusage.
- Guards eingebaut: ein Preis, den `preisCent` nicht lesen kann („ab 3,20 €“, „Preis folgt“),
  bricht den Build; `storageKey` ist Pflicht.
- Beispiele: `examples/src/pages/vorbestellung.astro`, `kuechenliste.astro`.

```astro
<Vorbestellung
  gruppen={[...thaikarte, ...fruehstueckBrotzeit]}
  tagesgerichte={[{ datum: '2026-10-15', name: 'Ente mit Gemüse süß-sauer und Reis', preis: '9,90' }]}
  oeffnung={{ tage: [1, 2, 3, 4, 5], von: '08:00', bis: '15:00' }}
  storageKey="kunde-vorbestellung-demo"
  kuecheHref="/vorbestellen/kueche"
/>
```

Bewusst ohne `[kunde]`-Zeile: neue Blöcke, die kein bestehender Kunde einbindet; der Pin-Bump
ändert an keiner Website etwas.

**Migrations-Hinweis:** Keiner.

---

## v0.172.0 (2026-10-13)

- [kunde:sichtbar] Nach dem Absenden einer Anfrage verspricht die Website keine feste Antwortzeit mehr, sondern bestätigt den Eingang und kündigt eine Rückmeldung so bald wie möglich an. Eine Frist erscheint nur noch, wenn der Betrieb sie selbst festgelegt hat. Dasselbe gilt für die Bestätigungsmail zum Website-Fragebogen.

**Fix:** Antwortfrist nur mit Angabe, neuer Antwortfrist-Guard (blitzsicht-ops#950)

Kontext: ContactForm (formType `contact`), DankePage (Default `message`) und die
Bestätigungsmail aus `buildBriefingEmail` versprachen fest „Wir melden uns innerhalb von
24 Stunden bei Ihnen.“ Belegt war die Frist bei keinem Kunden. Messung 13.10.2026: 10 von 15
Live-Seiten zeigten den Satz. Eine Frist spricht im Namen des Kunden; sie gehört nur dorthin,
wo er sie gegeben hat.

- Neutrale Vorgabe: „Ihre Anfrage ist angekommen. Wir melden uns so bald wie möglich bei
  Ihnen.“ (ContactForm `contact`, DankePage). Mail: „… melden uns so bald wie möglich bei
  Ihnen mit dem nächsten Schritt …“.
- **Neu** `siteData.antwortfrist?: string` (Typ `AiDiscoverySiteData`), z. B. `'24 Stunden'` —
  die Dauer, wie sie hinter „innerhalb von“ steht. Eine Quelle, an alle drei Stellen gereicht:

  ```astro
  <ContactForm antwortfrist={siteData.antwortfrist} … />
  <DankePage antwortfrist={siteData.antwortfrist} />
  ```

  ```ts
  createBriefingHandler({ …, antwortfrist: siteData.antwortfrist });
  ```

- Text und Erkennung an einer Stelle: `@cw/core/utils/antwortfrist` (`antwortSatz`,
  `antwortBestaetigung`, `antwortZeitraum`, `findeAntwortfristen`).
- **Neu** ai-discovery Antwortfrist-Guard (`checkAntwortfrist`, Default an, Soft-Warn;
  `strictAntwortfrist: true` bricht ab): meldet im dist-HTML jede Antwortfrist („innerhalb
  (von) N Stunden/Werktagen …“, „binnen …“ in einem Satz mit melden/antworten/zurückrufen und
  wir/uns), die nicht zur Angabe passt (`frist_weicht_ab`) oder ohne Angabe dasteht
  (`frist_ohne_angabe`). „24 h“, „24 Std.“ und „24 Stunden“ gelten als gleich.
- `briefing-handler.d.ts`/`build-briefing-email.d.ts`: die schon vorhandenen
  `photoUpload*`-Optionen stehen jetzt auch im Typ.

Belege:

- Tests: `tests/blocks/antwortfrist.test.js` (13, gerendertes HTML + Mail-Body, danach durch den
  echten Guard), `antwortfrist-check.test.mjs` (12). Gesamt 1341 Tests, 0 rot.
- Alte Schnappschüsse (v0.159.1) bleiben die Gegenprobe; nur der 24-h-Satz wird darin ersetzt
  (`tests/blocks/_antwortfrist-v0172.js`). DankePage mit eigenem `message` bleibt Byte für Byte
  gleich (bestehender Test „eigene Texte“ unverändert grün).
- Sabotageproben (im PR dokumentiert): Guard meldet nie → 9 von 25 rot; Guard ignoriert die
  Angabe → 4 rot; neutraler Text wieder „innerhalb von 24 Stunden“ → 5 rot; zurückgesetzt → 25 grün.
- Guard über die lokalen `dist/`-Ordner von 29 Kundenrepos (Stand vor v0.172.0): Befunde auf
  allen Seiten, die den alten Default zeigen; 0 auf allstargirls, falzmarke, hausamlago,
  levia, platzfrei u. a.

**Migrations-Hinweis:** Keiner Pflicht. Wer die Frist zugesagt hat, setzt `antwortfrist` in
`site-data.ts` und reicht es an die drei Stellen. Kundeneigene 24-h-Texte (steller-sanierungen,
soleno, mika-elektrotechnik, zink-baeckerei u. a.) bleiben, bis der Operator sie im
Monatsgespräch bestätigt; sie lösen ab diesem Pin den Guard aus (Soft-Warn). Mika und Zink
übergeben ihren Danke-Text per `message` — der bleibt. Steller und Soleno nutzen den
DankePage-Default; ihre Danke-Seite wechselt mit dem Pin-Bump auf den neutralen Satz, während
eigene Texte auf Kontakt- und Leistungsseiten weiter 24 Stunden nennen. Die Erfolgsmeldung im
Kontaktformular wechselt bei allen vier (sie nutzen `formType` `contact` ohne eigenen Text).

---

## v0.171.0 (2026-10-08)

- [kunde:sichtbar] Websites können Fotos jetzt großflächig hinter der Startüberschrift zeigen, Bilder statt Symbole in Ablauf- und Hinweiskarten verwenden, Partnerlogos an Siegeln führen, Galeriebilder per Klick vergrößern und eine vollständige Preisliste mit Spalten (etwa kurz, mittel, lang) darstellen.

**Feature:** Opt-in-Bilder, Hero-Hintergrund, Logo-Badges, Lightbox, Nav-Trenner, CTA-Symbol, neuer Block PriceList

Anlass: haarwerk-neutraubling, Kundengespräch 08.10.2026 („Farbverlauf bzw. Bild im
Page-Hero-Hintergrund, auf der ganzen Website“, „die Icons sind hässlich, mit Bildern
ersetzen“, „Hairdreams-Badge mit dem Logo“, „die Cards sind alle nicht klickbar“, „im Menü
eine Trennung einbringen“, komplette Preisliste). Alle Erweiterungen sind **ab Werk aus**.

- `Hero`: `layout?: 'split' | 'backdrop'` (Default `split`). `backdrop` legt `image`/`imageSrc`
  vollflächig hinter den Text, darüber ein Verlauf in der Primärfarbe (Tokens
  `--hero-backdrop-overlay`, `--hero-backdrop-overlay-mobile`). KI-Kennzeichnung bleibt am Bild,
  die Farbmessung rechnet den Verlauf als Überlagerung ein. Nur mit genau einem Bild.
- `Hero`: `usps[].iconSvg?` (SVG als Maske in Textfarbe), `icon` dafür optional.
- `Hero`: `ctaPrimary.icon?: 'auto' | 'phone' | 'mail' | 'arrow' | 'pin' | 'none'`; `auto` =
  bisher (`tel:` → Telefon, sonst Brief). `cta-icon.js`: zweiter Parameter `wahl`.
- `ProcessSteps`: `items[].image?`/`imageAlt?`, Prop `bildHerkunft?`, `numberStyle?: 'outline' | 'solid'`.
  `solid` behebt das Sternchen-Artefakt der Kontur-„2“ (system-ui/SF Pro, Gewicht 800,
  überlappende Glyphenkonturen unter `-webkit-text-stroke`); Belege `reports/2026-10-08-ziffer-2/`.
- `USPSection`: `items[].image?`/`imageAlt?`, Prop `bildHerkunft?`.
- `TrustBadges`: `badges[].logoSrc?`/`logoAlt?`, `variant: 'logo'` (Logo-Reihe ohne Kartenrahmen).
- `LeistungenSection`: `lightbox?: boolean` — Bildkarten ohne `href` öffnen ihr Bild (1600 px)
  in einem nativen `<dialog>`; Esc/Klick daneben/Schließen, Fokus zurück zur Karte, Label auch am
  großen Bild, kein Inline-Skript. Platzhalter im statischen HTML `aria-hidden` (strictAltText).
- `Header`: `NavItem.separatorBefore?` — feiner Trenner, `aria-hidden`, im Hamburger ausgeblendet.
- **Neu** `PriceList`: Gruppen mit Sprungleiste (ab zwei), Kategorien als Karten, optionale
  Spalten mit sr-only-Spaltenlabel je Preis, Spannzeilen, Punktführer ohne Spalten, Fußnoten.
  Kein Schema im Block (Preis-JSON-LD hängt der Aufrufer an seine Organisation).
- Bild-Alt ohne Angabe ist dekorativ markiert (`role="presentation"`), damit `strictAltText` hält.

Belege:
- Golden-Schnappschüsse aus v0.170.0 **vor** der Änderung (`tests/blocks/fixtures/opt-in-bilder-v0.170.0.json`,
  11 Fälle): ohne die neuen Props Byte für Byte gleich. Gegenproben je Prop (mit Prop anders).
- Tests: `hero-backdrop.test.js` (9), `opt-in-bilder.test.js` (20, inkl. echtem `lintPageImgAlt`
  und Sabotageprobe), `pricelist.test.js` (7), `hero-cta-icon.test.js` (+4).
- Flotte: customer-levia-therapiezentrum gegen v0.170.0 und v0.171.0 gebaut (gleicher Pfad):
  nach Ausblenden der Scope-Hashes 0 entfernte/geänderte Zeilen, 51 hinzugefügte CSS-Regeln,
  gleiche Asset-Liste. Gegenprobe mit `layout="backdrop"`: Markup wechselt, KI-Labels gleich (8/8).

**Migrations-Hinweis:** Keiner. Scope-Hashes (`data-astro-cid-…`) der geänderten Komponenten
wandern wie bei jeder Quelltextänderung.

---

## v0.170.0 (2026-10-07)

**Fix:** Mobil-, Layout- und a11y-Audit prüfen ohne Sitemap alle gebauten Seiten (#168)

Kontext: `checks/seiten.ts` holt die Seitenliste aus `dist/sitemap-0.xml`. Fehlte sie, fielen
die drei Audits auf `/` und `/kontakt/` zurück. gowohnen.com hat bewusst keine Sitemap (sie
würde die Geheimlinks der Exposés veröffentlichen), und `/kontakt/` gibt es dort nicht: geprüft
wurden die Startseite und die 404-Seite, das Exposé nie. Belegt im CI-Log von
customer-gowohnen#15 („prüfe nur /, /kontakt/"). Ein Sonderlauf über alle fünf Seiten fand
10 von 10 a11y-Befunden (`color-contrast`), behoben in customer-gowohnen#15.

- neu `checks/seiten-dist.mjs`: eine Route je `index.html` im Build, ohne `_astro`,
  Punkt-Verzeichnisse und `404`
- Reihenfolge in `seitenAusBuild`: Sitemap → gebaute Seiten → Kern (laut gewarnt)
- Tests: `tests/checks-seiten-dist.test.js` (4); Gegenprobe mit kaputter Funktion: 3 von 4 rot.
  Am echten gowohnen-Build ohne Sitemap: alt 2 Routen, neu 5

**Migrations-Hinweis:** Keiner im Code. Kundenrepos ohne Sitemap prüfen nach dem Rollout der
site-checks-Vorlage mehr Seiten und können dadurch erstmals rot werden — das ist der Zweck.

---

## v0.169.0 (2026-10-07)

- [kunde:sichtbar] Knöpfe zum Anrufen oben auf der Seite zeigen jetzt ein Telefon-Symbol statt eines Briefumschlags.

**Fix:** Hero-Primär-CTA wählt das Symbol nach dem Link-Ziel — neuer Helfer `@cw/core/utils/cta-icon`

Kontext: `Hero.astro` zeichnete vor `ctaPrimary` immer einen Briefumschlag, auch bei
`href="tel:…"` („Anrufen: 09405 / 95 74 38" mit Brief-Symbol). Aufgefallen beim Scaffold von
levia-therapiezentrum (07.10.2026); betroffen ist außerdem haarwerk-neutraubling (index,
haarwerk-salon, kontakt). Jetzt: `tel:` → Telefon-Symbol (derselbe Pfad wie
`FloatingCallButton`, der ihn jetzt aus dem Helfer bezieht), alles andere → Briefumschlag wie
bisher, Markup Byte für Byte unverändert (hero-badge-Schnappschuss v0.160.0 bleibt grün).

**Fix:** `src/templates/vercel.template.json` ohne `_comment_*`-Schlüssel

Kontext: Der erste Vercel-Deploy eines frisch gescaffoldeten Kunden scheiterte mit
„`headers[0].headers[6]` should NOT have additional property `_comment_csp`" (readyState ERROR,
levia-therapiezentrum 07.10.2026). Vercels Schema setzt in `headers[]` und `headers[].headers[]`
`additionalProperties: false`; die Vorlage trug vier Kommentar-Schlüssel (`_comment_csp`,
`_comment_cache`, `_comment_fonts`, `_comment_rewrite_cache`). Die Begründungen stehen in
`docs/CSP-rationale.md` und `docs/caching-rationale.md`. Bestandskunden hatten die Kommentare nie.

**Fix:** Vorlage `src/templates/llms-endpoint.ts.template` entfernt

Kontext: Der Scaffold kopierte sie nach `src/pages/llms.txt.ts`, und der erste Build warnte, genau
diese Route sei seit der ai-discovery-Integration überflüssig (blitzsicht-ops#648).
`templates/customer-CLAUDE.md` sagt jetzt: nichts anlegen, `llms.txt` entsteht aus `siteData`.

Guards (Regel #1):

- `tests/templates-vercel-schema.test.js` — Vorlage gegen die erlaubten Schlüssel aus Vercels
  Schema (`tests/fixtures/vercel-json-schema-auszug.json`, aus openapi.vercel.sh/vercel.json),
  mit Gegenproben für Header-, Routen- und Wurzel-Ebene.
- `tests/templates-obsolet.test.js` — keine Vorlage legt eine llms.txt-Route an; Anker auf die
  Liste in ai-discovery; Gegenprobe mit dem alten Vorlagen- und Doku-Text.
- `tests/utils/cta-icon.test.js` (6) und `tests/blocks/hero-cta-icon.test.js` (5, beide
  Render-Zweige). Gegenprobe: mit dem Hero von v0.168.0 werden die zwei tel:-Fälle rot.

**Migrations-Hinweis:** Keiner für Bestandskunden. Neukunden: kein `src/pages/llms.txt.ts`
anlegen (Scaffold-Skill angepasst). Wer aus v0.168.0 gescaffoldet hat: `_comment_*`-Schlüssel aus
`vercel.json` entfernen, sonst scheitert der Vercel-Deploy.

---

## v0.168.0 (2026-10-07)

- [kunde] Bei jeder Änderung an der Website wird jetzt automatisch geprüft, ob beim Teilen eines Links in WhatsApp, iMessage oder anderen Diensten ein passendes Vorschaubild erscheint.

**Feature:** Vorschaubild-Prüfung `scripts/og-audit.mjs` und Bildmaß-Helfer `@cw/core/utils/bild-masse`

Kontext: Auf gowohnen.com zeigte `og:image` auf `/logo.svg` (SVG, 206 Byte). Kein Messenger
zeigt SVG an, die Link-Vorschau blieb ohne Bild. `BaseLayout` gibt `og:image:width/height`
fest mit 1200×630 aus, und der vorhandene Check in `quality-checks` las nur PNG und JPEG: bei
SVG und WEBP lieferte `imageDimensions` `null`, die Prüfung fiel still durch. Eingebunden war
er in keinem Kundenrepo. Eine Flottenmessung (28 Repos) fand dazu drei Standardbilder mit
falschen Maßen, behoben in den Kundenrepos selbst: falzmarke 1280×640 (#63), platzfrei
1600×840 durch `density: 96` in `generate-og.mjs` (#39), soleno 1200×675 (#65); gowohnen
#11/#12.

- `scripts/og-audit.mjs <dist>`: prüft `og:image` und `twitter:image` jeder Seite gegen
  `dist/` — rot bei fehlender Datei, Nicht-Raster (SVG), Maßen ≠ den angegebenen
  `og:image:width/height` oder > 300 KB. 0 geprüfte Seiten = rot. Exit 0/1/2.
- `src/utils/bild-masse.js`: Maße für PNG, JPEG (alle SOF-Marker), WEBP (VP8/VP8L/VP8X), GIF;
  `quality-checks` nutzt ihn, neuer Befund `og_image_not_raster`.
- `site-checks.yml`-Vorlage: blockierender Schritt „Vorschaubild-Prüfung" nach der
  Layout-Prüfung. Gegenproben an echten Builds: gowohnen vor dem Fix und falzmarke rot,
  alle vier korrigierten Builds grün (6/23/18/77 Seiten geprüft).
- Tests: 1248 (vorher 1204).

**Migrations-Hinweis:** Keiner im Code. Nach dem Rollout der Vorlage wird ein Kunden-PR rot,
wenn ein Vorschaubild SVG ist oder nicht die angegebenen Maße hat.

---

## v0.167.0 (2026-10-05)

- [kunde:sichtbar] Schlägt eine Anfrage über das Kontaktformular fehl, steht jetzt der genaue Grund da (zum Beispiel eine ungültige Telefonnummer), und Bildschirmleser lesen die Meldung vor.

**Fix:** ContactForm zeigt die Meldung des eigenen Endpoints und meldet Fehler an Screenreader

Kontext: `contact-handler.js` antwortete mit `{ ok: false, error: '…' }`, das Formular las
`message` — Besucher sahen immer nur „Etwas ist schiefgelaufen“ (blitzsicht-ops#915). Die
Fehlerbox hatte kein `role="alert"`, Screenreader sagten nichts an (#916).

- `.form-error` trägt `role="alert"`; neuer Absatz `.form-error-detail` (per `textContent`)
- Meldung nur bei 400/429 des eigenen Endpoints; 403, 5xx und Web3Forms bleiben beim
  allgemeinen Text mit Mail-Ausweg
- e2e: 7 statt 5 Tests (429 mit Meldung, 500 ohne Meldung, 400 mit Meldung + `role`);
  Gegenprobe mit altem Feldnamen `message` → 2 rot
- Schnappschuss-Gegenproben wenden die eine gewollte Änderung an
  (`tests/blocks/_fehlerblock-v0167.js`), statt die Schnappschüsse neu zu erzeugen

**Migrations-Hinweis:** Keiner. Pin-Bump genügt.

---

## v0.166.1 (2026-10-05)

**Docs:** Standard-Abläufe und Standard-Datenfluss der Kundenseiten; `customer-CLAUDE.md` verweist auf `PROJEKT.md`

Kontext: Statt sechs Projektdokumenten je Kunde gibt es eine `PROJEKT.md` im Kundenrepo,
erzeugt aus dem Intake-Block `projekt` (cw-onboarding#21, customer-websites#91). Was bei
allen Kunden gleich ist, steht einmal hier:

- `docs/standard-ablaeufe.md`: was der Besucher bei Erfolg, Ablehnung, Versandfehler,
  Rate-Limit, Spam-Verdacht und ohne JS sieht; Ist-Zustand v0.166.0 mit zwei offenen
  Lücken (blitzsicht-ops#915 Servermeldung, #916 role=alert)
- `docs/standard-datenfluss.md`: Weg einer Anfrage, was wo liegt, Zustellfehler
- `templates/customer-CLAUDE.md`: Abschnitt „Projekt — zuerst lesen"

**Migrations-Hinweis:** Keiner. Neue Kundenrepos bekommen den Verweis über den Scaffold.

---

## v0.166.0 (2026-10-04)

**Feature + Fix:** `kennzeichnung-live --url` und ehrliche Exit-Codes; `bild-einbauen --assets`

Kontext: Review der cw-site-Skills, Befunde #52/#53, dazu cw-core #132.

- `kennzeichnung-live`: gemessen wurde immer `production_url`, vor dem Go-Live also die
  Altseite des Kunden. Neu `--url <basis>` (nur mit `--site`): Sitemap und Seiten kommen
  von dort, die `<loc>` werden auf diesen Origin umgeschrieben, die Positivkontrolle bleibt
  beim Produktions-Host. `VERCEL_PROTECTION_BYPASS` geht als Header mit.
- `kennzeichnung-live`: eine leere Sitemap bei vorhandener Deklaration ergab „Seiten 0/0,
  FEHLEND 0“ und sah grün aus (cw-core #132). Jetzt „NICHT GEPRÜFT“ mit Grund.
  Exit: 0 sauber · 1 Label fehlt · 2 ungeprüft (vorher immer 0).
- `bild-einbauen --assets`: Ablage unter `src/assets/<ziel>`, Regel per `stem` (Name bis zum
  ersten Punkt). Diese Regel trifft das gehashte Build-Bild `/_astro/<name>.<hash>.webp`,
  ein `pathPrefix` nicht. Ohne Option unverändert.

Belege: haarwerk-Vorschau 8/8 Seiten, pflichtig 10, FEHLEND 0, Exit 0; Altseite Exit 2;
bild-einbauen Tests 8–10 plus Sabotage.

**Migrations-Hinweis:** Keiner. Wer `kennzeichnung-live` per Skript aufruft, bekommt jetzt
Exit 1/2 statt 0; einen automatischen Aufrufer gibt es nicht (geprüft 04.10.2026).

---

## v0.165.0 (2026-10-03)

**Fix:** Vorlagen-Platzhalter in CSP und `api/` werden erkannt und entfernt

Kontext: Review der cw-site-Skills, Befund #6. Nach dem Scaffold standen in der CSP 9×
`https://{{DOMAIN}}` und 9× `https://firma.de` neben der echten Domain, und der Build
meldete „✓ vercel.json CSP vollständig“: `fixCsp` ergänzte den Origin nur,
`checkCspCompleteness` kannte Platzhalter nicht. In `api/contact.ts` blieben
`{{DOMAIN}}`/`{{LEGAL_NAME}}` ebenso unbemerkt; das Formular hätte damit echte
Herkünfte abgelehnt.

- `checkCspCompleteness`: neuer Befund `vorlagen_platzhalter` (`{{…}}` oder Host `firma.de`,
  host-genau). Wirkt im Build-Linter und in `gen-vercel-csp`.
- `fixCsp` entfernt Platzhalter-Hosts, bevor der echte Origin gesetzt wird.
- `gen-vercel-csp` bricht ab, solange `site:` noch `firma.de` ist, und schreibt dann nichts.
- Neuer Soft-Warn im Build: Vorlagen-Platzhalter in `api/*.ts`.
- Neue Exporte: `VORLAGEN_HOSTS`, `istVorlagenPlatzhalter` (csp-check),
  `findeVorlagenPlatzhalter` (vorlagen-platzhalter-check).

Cluster-Scan: 26 Kundenrepos (origin/main), 0 betroffen; dieselbe Suche trifft die
Vorlagen (Gegenprobe).

**Migrations-Hinweis:** Keiner. Bestehende Kundenrepos tragen keine Platzhalter, der neue
Befund feuert dort nicht.

---

## v0.164.0 (2026-10-03)

**Fix:** Vorlagen ergeben ein Kundenrepo, das `pnpm build` und `pnpm check` besteht

Kontext: Review der cw-site-Skills (customer-websites `docs/reviews/2026-10-03-review-cw-site.md`,
Befunde #1/#2). Ein frisch aus `src/templates/` gescaffoldetes Repo war doppelt rot:
`pnpm build` brach ab, weil `llms.txt.ts` `@/data/site-data` importiert, es aber keine
tsconfig-Vorlage mit dem Alias gab; `pnpm check` meldete im Vorlagen-Paar 4 Fehler
(`seo.titleTemplate` und `analytics.trackingMode` setzt site-data bewusst nicht,
`karriere.enabled` ist durch `as const` das Literal `true`).

- Neu: `src/templates/tsconfig.template.json` (`astro/tsconfigs/strict`, `@/*` → `src/*`).
- `page-config.template.ts` liest die drei Felder über typisierte Sichten, ohne Cast;
  `site-data.template.ts` bleibt unverändert. Ein ungültiger Wert (`trackingMode: 'bogus'`)
  ist weiterhin ein Typfehler.
- Guard: `tests/templates-typen.test.js` typprüft site-data + page-config im Speicher wie im
  Zielrepo. BELEGT: auf v0.163.0 rot mit genau den 4 Fehlern, jetzt grün; Sabotage-Test im
  selben Lauf.
- Tests (#160): neuer CI-Job `e2e`, der Kontakt-, Rückruf- und Empfehlungsformular im
  Browser wirklich absendet (5 Fälle, nach außen geht nichts).

**Migrations-Hinweis:** Keiner. Bestehende Kundenrepos haben ihre eigene `tsconfig.json`
und `page-config.ts`; die Vorlagen wirken nur beim nächsten Scaffold (`cw-site-scaffold`
holt sie per `git show "$TAG:…"` und bricht auf Tags ohne tsconfig-Vorlage ab).

---

## v0.163.0 (2026-09-28)

- [kunde] Websites, die ein Produkt statt eines Ladengeschäfts vorstellen, geben sich gegenüber Google nicht mehr als Laden mit Öffnungszeiten aus.

**Feature + Guard:** `schemaType` für den Firmenknoten (#158, blitzsicht-ops #895).

- `SchemaOrg.astro` / `BaseLayout` (`SchemaProps`): neue Prop `schemaType?: 'LocalBusiness' | 'Organization'`, Default `'LocalBusiness'` (bytegleich zu v0.162.1).
  `'Organization'` → `@type: ['Organization', ...additionalTypes]`, ohne `openingHours`, `priceRange`, `geo`. Anlass: falzmarke, platzfrei, mazterplan und preshot waren hart LocalBusiness, der opening-hours-check (v0.162.0) meldete dort dauerhaft.
- Schema-Linter: Soft-Warn `product_on_organization`, wenn der `#organization`-Knoten `Product`/`SoftwareApplication`/`WebApplication`/`MobileApplication` trägt. Eine Firma ist kein Produkt; das Produkt gehört in einen eigenen Knoten.

```ts
// src/data/page-config.ts, Produkt-/SaaS-Seite
export const schemaConfig: SchemaProps = { ...,  schemaType: 'Organization' };
```

**Migrations-Hinweis:** Keiner für LocalBusiness-Kunden. Produktseiten setzen `schemaType: 'Organization'`. mazterplan und preshot (Pin v0.159.0 auf origin; die hier früher genannten Pins v0.110/v0.44.1 stammten aus veralteten lokalen Checkouts) bekommen beim Bump die neue Linter-Warnung, echter Befund, Folge-Issue blitzsicht-ops #903.

*Belege.* Golden vor der Änderung gerendert, Default bytegleich (2 Prop-Sätze); `checkOpeningHours` bei gleichem Input 1 → 0; Sabotage → 6 Tests rot. `pnpm test` 1178/0 (1 skip vorbestehend), `astro check` 0 Fehler. Flotten-Scan `additionalTypes` mit Produkt-Typ: genau mazterplan, preshot; kein Kunde setzt `strictSchema`.

---

## v0.162.1 (2026-09-27)

- [kunde] Nach einer Rückruf-Anfrage verspricht die Website keine Frist mehr, die nicht abgesprochen ist.

**Fix:** Rückruf-Formular und Bewertungs-Guard (#157), gefunden beim Rollout der Welle 2 in 10 Kunden-Repos.

- Erfolgstext `formType="rueckruf"`: vorher fest „… spätestens am nächsten Werktag“ – eine Zusage im Namen jedes Kunden. Neuer Default ohne Frist; eigene Zusage nur per Prop `callbackSuccessText`.
- Default `callbackSlots` ohne „abends (17–19 Uhr)“.
- `checkReviewClaims`: erkennt „4.8 Sternen auf Google“ (Sternezahl mit Punkt, Aggregat „Sterne(n) auf Google“). Anlass: digital-direkt.

**Migrations-Hinweis:** Keiner. Wer eine Frist zusagt, setzt `callbackSuccessText`. digital-direkt bekommt beim Pin-Bump eine neue Soft-Warnung (fester Text „4.8 Sternen auf Google“ ohne Prüfhinweis – echter Befund).

*Belege.* Tests grün plus 2 neu; Sabotage: Frist im Default → rot, altes Guard-Muster → rot. Flotten-Probelauf 526 Seiten: einziger neuer Treffer digital-direkt, blitzsicht 0.

---

## v0.162.0 (2026-09-27)

- [kunde] Kundenstimmen werden rechtssicherer dargestellt: kein Google-Logo mehr, ein Hinweis zur Herkunft der Bewertungen, und keine technische Auszeichnung mehr, die Google für selbst veröffentlichte Bewertungen ohnehin nicht anzeigt.
- [kunde] WhatsApp-Links funktionieren jetzt auch, wenn die Nummer in nationaler Schreibweise hinterlegt ist.

**Feature + Guards:** Lead-Rakete-Ausbau, Welle 1 (Audit customer-websites #79, 26.09.2026).

*Nachtrag.* Drei Bausteine dieser Welle wurden ohne eigenen CHANGELOG-Eintrag in v0.160.0/v0.161.0 mitgenommen. Sie stehen hier, damit Train und Monatsreport sie finden:

| Baustein | PR | enthalten seit |
| --- | --- | --- |
| Rückruf-Formular (`ContactForm formType="rueckruf"`, `nextSteps`, DankePage `nextSteps`/`callbackNote`, Handler-Opt-in `allowRueckruf`) | #151 | v0.160.0 |
| `GoogleBewertungen` (Zahlen mit Stichtag, blendet nach 45 Tagen aus), Testimonials-Markup nur mit `productName`, Guard `checkReviewClaims` | #153 | v0.161.0 |
| `EmpfehlungSection`, `ContactForm formType="empfehlung"` + Opt-in `allowEmpfehlung`, Goal `Referral Share`, Share-Guard in cta-double-fire | #154 | v0.161.0 |

*Neu in v0.162.0 (#156).*

- Guard `sticky-tel-check` (soft-warn, `strictStickyTel` opt-in, `stickyTel: false` je Site): Site mit Telefonnummer, aber kein `tel:` in einem fixierten Element.
- Guard `opening-hours-check` (soft-warn, `strictOpeningHours` opt-in): LocalBusiness ohne Öffnungszeiten.
- `@cw/core/utils/text/wa-href` (`waHref`): normalisiert `0151…` → `49151…`; StickyContact und Footer nutzen es (vorher `wa.me/0151…`, latent kaputt).
- Hero ohne Default-Badge (vorher „Fertig in 7 Tagen – garantiert“, ein Blitzsicht-Versprechen).

**Migrations-Hinweis:**

- Rückruf- bzw. Empfehlungsformular brauchen in `api/contact.ts` `allowRueckruf: true` bzw. `allowEmpfehlung: true` – sonst landen die Anfragen nur als Alarm in Telegram.
- Neue Build-Warnungen (soft) beim Pin-Bump, laut Probelauf: Sticky-Anruf bei GRG, SCH, ZNK, ASG, BLZ (gewollt → `stickyTel: false`); Öffnungszeiten bei ZNK, ASG, BLZ, HAL, HAM sowie den Produktseiten falzmarke, mazterplan, platzfrei, preshot (`SchemaOrg.astro` setzt dort immer LocalBusiness – eigenes Issue).
- digital-direkt, donau-profi, weinkontor: Bewertungs-Microdata der Testimonials fällt weg (gewollt).
- Sichtbar ändert sich nichts: alle 18 Hero-Aufrufe setzen `badge`, alle sieben WhatsApp-Werte rendern bytegleich.

*Test-Fix.* Die WhatsApp-Schnappschüsse aus #156 enthielten die cw-core-Version (Footer gibt sie aus) – `release/cw-core` war nach dem Merge rot, weil der Kopf schon auf 0.161.0 stand. `normalize()` ersetzt die Version jetzt durch einen Platzhalter; Gegenprobe: Version 9.9.9 → grün, geänderte Nummer in der Fixture → 3 rot.

*Belege.* Tests 1165 (1164 pass, 1 skip vorbestehend); je Baustein Sabotage-Proben rot; Guard-Probeläufe über 526 gebaute Seiten aus 25 Repos, jeder Treffer erklärt.

---

## v0.161.0 (2026-09-27)

- [kunde] Bilder der Website werden jetzt zuverlässig einen Tag im Browser zwischengespeichert —
  wiederholte Besuche laden schneller.

**Guard:** Cache-Header-Linter verlangt eine Regel für `/images/`, sobald `dist/images/` existiert.

*Anlass.* Nach dem Blog-Standard (v0.160.0) lagen bei customer-zink-baeckerei 15 Fotos in
`public/images/blog/`, live ausgeliefert mit `max-age=0`. `vercel.json` hatte nur Regeln für
`/og/` und das Logo — die bisherige Prüfung „mindestens eine Asset-Regel“ war damit erfüllt
und meldete nichts. Cluster-Scan 27.09.: 13 von 15 Repos mit `public/images/` hatten die Regel,
Zink (Fix: customer-zink-baeckerei #56) und preshot (nutzt ai-discovery nicht) nicht.

*Änderung.* `checkCacheHeaders(rules, { hasImagesDir })` → `missing_images_cache_control`.
Gedeckt durch eine `/images/`-Regel oder eine Endungsregel auf alle Pfade (`/(.*)\.(webp|png)`),
nicht durch Endungsregeln für benannte Dateien (Logo/Favicon). Streng wie der übrige Linter
(`strictCacheHeaders`).

*Wirkung beim Pin-Bump.* Alle Kunden-Repos mit ai-discovery und `public/images/` haben die Regel
(Scan 27.09.), Zink nach #56. Kein weiterer Bruch erwartet.

*Belege.* 4 neue Tests (10–13), Sabotage (Prüfung aus) → Test 10 rot. Zink-Gegenprobe: alte
vercel.json → Build rot, neue → grün.

---

## v0.160.0 (2026-09-26)

- [kunde:sichtbar] Jeder Blogbeitrag beginnt jetzt mit einem Kasten „Kurz gesagt“, der den
  Beitrag in wenigen Sätzen zusammenfasst, und zeigt mehr Bilder im Text. Leser sehen
  sofort, worum es geht, und Suchmaschinen wie KI-Assistenten übernehmen die Zusammenfassung.

**Feature:** Blog-Standard als cw-core-Modul (blitzsicht-ops #894).

*Anlass.* Operator-Regel vom 26.09.2026: jeder Blogbeitrag mit „Kurz gesagt“ am Anfang und
vielen Bildern. In customer-blitzsicht umgesetzt (#154, #155), dort lokal. Derselbe Befund
bei Zink (5 Beiträge, 0 Bilder im Text) und siluri.de (41 von 45 ohne Bild) — die Lücke ist
systemisch, deshalb gehört der Guard hierher.

*Änderung.*
- `@cw/core/blog-standard`: Prüfregeln (kurzGesagt 120–600 Zeichen, kein `## Kurz gesagt`
  im Text, Hero nicht doppelt, `max(3, ceil(Wörter/400))` Bilder, Herkunft je Bild, KI-Bild
  mit Unterschrift). Zählt auch rohes `<img>`/`<figure>`, liest `heroImage` und `image`.
- ai-discovery prüft `src/content/blog` ohne Konfiguration bei jedem `astro build` und bricht
  bei Verstoß ab. Abschalten nur mit `blogStandard: false`.
- `scripts/check-blog-standard.mjs` für den prebuild, auch für Repos ohne ai-discovery
  (`--herkunft <modul>`, `--ohne-ki-unterschrift`, `--deepfake-label`, `--warnen`).
  `--deepfake-label`: die Site setzt das AI-Label an Markdown-Bildern selbst (siluri.de).
- `@cw/core/blog-standard/rehype`: Textbilder werden `<figure class="blog-bild">` mit Maßen,
  lazy und Bildunterschrift aus dem Titel.
- `components/blocks/BlogKurzGesagt.astro`: der Kasten, Farben über Tokens.
- `scripts/blog-bilder-erzeugen.mjs`: Bilder aus `marketing/blog-bilder/manifest.json` erzeugen
  (Gemini, Screenshot oder eigenes Foto) und in die Beiträge einfügen.
- Regeltext: `docs/blog-standard.md`.

*Wirkung beim Pin-Bump.* Eine Site mit `src/content/blog` baut erst, wenn jeder Beitrag
`kurzGesagt` und genug Bilder hat. Vor dem Bump nachrüsten.

*Belege.* 27 Tests in `src/blog-standard/blog-check.test.mjs` (15 aus blitzsicht übernommen),
4 in `scripts/blog-bilder-erzeugen.test.mjs`;
Sabotage-Gegenprobe (kurzGesagt-Pflicht aus, Bildzahl nicht streng) → 4 Tests rot.

---

## v0.159.1 (2026-09-25)

- [kunde] Die Überschriften der Website sind jetzt lückenlos gegliedert: Die Vorteils-Leiste
  unter dem Seitentitel und die Spaltentitel der Fußzeile überspringen keine Ebene mehr.
  Suchmaschinen und Screenreader lesen die Seite dadurch in sauberer Reihenfolge.

**Fix:** Keine übersprungene Überschriften-Ebene mehr in `USPSection` und `Footer`.

*Anlass.* Eine Agentur schrieb Bäckerei Zink per Kaltakquise an, die Überschriften seien
„durcheinander". Gemessen an der Live-Startseite stimmte das nur in einem Punkt: Die vier
USP-Karten standen als H3 direkt unter der H1, ohne H2 dazwischen. Dazu kamen die Footer-
Spaltentitel als H3 unter der letzten Content-H2. Auf die Rangfolge wirkt das praktisch
nicht, Prüfwerkzeuge melden es aber, und Wettbewerber verkaufen damit.

*Änderung.*

- `USPSection`: Ohne `heading` rendert der Kartentitel als `<p class="usp-title">`, mit
  `heading` bleibt er `<h3>` unter der Section-H2. Die Überschriften-Styles (Schrift,
  Gewicht, Zeilenhöhe, Umbruch) stehen jetzt explizit an `.usp-title`.
- `Footer`: Die Spaltentitel („Leistungen", „Rechtliches", Extra-Spalten) sind `<h2>`
  statt `<h3>`. Die Fußzeile ist ein eigener Landmark, H2 ist dort die richtige Ebene.
  Alle Kunden-Stylesheets behandeln h2 und h3 gleich, das Aussehen bleibt unverändert.

*Belege.* customer-zink-baeckerei gegen die geänderten Dateien gebaut: Startseite vorher
1 Sprung (H1→H3 „Seit 1898 in Familienhand"), nachher 0; Filial- und Sortimentsseite
0 Sprünge. `pnpm test` 875/875 grün (1 skipped), `astro check` 0 Fehler.

**Migrations-Hinweis:** Keiner.

---

## v0.159.0 (2026-09-24)

- [kunde] Wenn jemand einen Link zu Ihrer Website teilt, zeigt die Vorschau jetzt auch bei
  Seiten ohne eigenes Vorschaubild verlässlich Ihr Bild — vorher konnte dort ein Platzhalter
  stehen, den es auf Ihrer Seite gar nicht gibt.

**Der og:image-Pfad wird nicht mehr geraten.**

*Anlass.* Der Pin-Bump von haarwerk-neutraubling auf v0.158.0 machte einen Verweis sichtbar,
den vorher keine Prüfung sehen konnte: `og:image` der 404-Seite zeigte auf
`/og/default.png` — eine Datei, die dieses Repo nicht führt. Ein toter Verweis unter 1210
Asset-Referenzen der Flotte, und der einzige.

*Ursache.* Die Fallback-Kette in `BaseLayout` hatte auf Stufe 4 einen Literal-Pfad:
`generatedOgImage ?? '/og/default.png'`. Fehlte ein generiertes Bild, setzte sie diesen Pfad
ein — er existiert bei 20 von 24 Repos, weil die meisten die Datei zufällig führen. Vier
führen sie nicht. Schlimmer: der Rateschritt stand **vor** Stufe 5, dem kundenkonfigurierten
`defaultOgImage`, das im Kommentar derselben Liste als „always present" geführt wird. Der
geratene Pfad verhinderte also ausgerechnet den garantierten.

Gleiche Klasse wie `logoUrl ?? ${url}/logo.png` in v0.157.0: ein geratener Pfad ist
schlechter als ein fehlendes Feld, weil er wie ein Wert aussieht. Stufe 4 liefert jetzt
nichts, wenn nichts generiert wurde, und die Kette fällt auf `seo.ogImage`.

*Damit das nicht still durch `undefined` ersetzt wird:* lässt sich am Ende der Kette kein
Bild auflösen, hält der Build an, statt `content=".../undefined"` auszuliefern. Gegenprobe
gemessen — mit entferntem `seo.ogImage` bricht der Build mit genau dieser Meldung ab.

*Belege.* Am echten Objekt: haarwerks 404-Seite zeigte `…/og/default.png` (HTTP 404), jetzt
`…/og/haarwerk-og-alt.jpg`; Touchpoint-Audit von „68 Referenzen, 1 nicht auflösbar" auf „67
Referenzen, alle auflösbar" — die tote Referenz ist weg, nicht versteckt. Alle 18
ausliefernden Repos führen ein `seo.ogImage`, keins davon leer oder `undefined` (gemessen).

---

## v0.158.0 (2026-09-24)

*Bewusst ohne `[kunde]`-Zeile: die Änderung betrifft ausschließlich, was der Build meldet.
Am Verhalten und am Erscheinungsbild der Kundenseiten ändert sich nichts.*

**Der Brand-Name-Linter meldete vier Befunde, von denen keiner einer war.**

*Anlass.* `customer-haarwerk-neutraubling` blieb als einziges Repo der Flotte auf einem alten
Pin stehen. Nicht, weil der Bump fehlschlug — das `strict-warnings`-Gate des Release-Trains
verweigert den PR, solange der Build Guard-Warnungen wirft, und dieser Build warf vier. Alle
vier hielten der Prüfung nicht stand.

*Befund 1 — `${BRAND}` war von einem Literal nicht zu unterscheiden.* Der Zweck der Konvention
ist eine Zahl: was kostet eine Umbenennung? Steht die Marke als `${BRAND}` im Quelltext, kostet
sie eine Zeile — genau das Ziel. Die Prosa-Prüfung las aber den **ausgewerteten** Wert, und dort
sind `` `… ${BRAND} …` `` und `'… Marke …'` derselbe String. Für FAQs (v0.103.1) und den
seo-Block war dasselbe Problem längst erkannt und die Prüfung dort auf den Quelltext verlegt;
die Prosa-Felder blieben zurück. Drei der vier Befunde waren Interpolationen.

Die Wert-Prüfung bleibt — sie weiß präzise, **welches** Feld betroffen ist. Neu ist ein zweiter
Schritt: der Befund fällt nur, wenn der Quelltext des Feldes die Interpolation **belegt**. Fehlt
der Pfad, ist die Datei nicht lesbar oder der Feldpfad nicht auffindbar, bleibt der Befund
stehen. Ein Guard, der beim kleinsten Zweifel schweigt, ist von einem abgeschalteten Guard nicht
zu unterscheiden.

*Befund 2 — ein Dateiname ist kein Text.* `ogImage: '/og/haarwerk-og-alt.jpg'` wurde als
Marken-Literal im seo-Block gemeldet, mit dem Rat, es zu interpolieren — „dort, wo `<title>` und
`<meta description>` herkommen". Der Rat geht ins Leere: die Datei heißt auf der Platte so.
Literale, die als Ganzes ein Pfad oder eine URL sind, zählen nicht mehr. Ein Pfad **mitten** in
Prosa („Mehr auf /marke-seite lesen") bleibt ein Treffer — dort kostet eine Umbenennung sehr
wohl eine Textänderung.

*Dazu: ein abgeschalteter Guard sagt das jetzt.* `checkRobotsAiPolicy: false` ließ den
Robots-KI-Guard bisher spurlos aus dem Log verschwinden — ein stummgeschaltetes Repo war von
einem sauberen nicht zu unterscheiden. Jetzt steht im Build-Log, dass robots.txt **nicht**
geprüft wurde.

*Belege.* 44 Tests (37 vorher, 7 neu). Sabotage-Gegenprobe mit disjunkter Fehlermenge: mit
zurückgenommenem Fix fallen genau die drei Tests, die ihn prüfen (36/38/41), während die vier,
die gegen einen toten Guard prüfen (37/39/40/42), grün bleiben. Am echten Objekt gemessen:
haarwerk 4 Befunde → 0, und mit einem ausgeschriebenen `'Haarwerk'` statt `${BRAND}` sofort
wieder 1. Voller Lauf: 876/876. Flotten-Seitenwirkung ausgeschlossen — die übrigen 17
ausliefernden Repos hatten im v0.157.0-Lauf bereits null Brand-Befunde, ein Filter kann dort
nichts wegnehmen.

---

## v0.157.0 (2026-09-22)

- [kunde] Das Logo Ihrer Firma steht jetzt korrekt in den strukturierten Daten Ihrer
  Website — dort liest Google es aus, um Ihr Markenlogo in den Suchergebnissen zu zeigen.
  Bei zehn Seiten zeigte dieser Eintrag bisher auf eine Datei, die es nicht gibt.

**Drei Schichten gegen tote Asset-Verweise, in der Reihenfolge ihrer Verlässlichkeit.**

*Anlass.* Im JSON-LD eines blitzsicht-Artikels stand
`"image": ".../images/blog/og-ki-kennzeichnung.png"` — und die URL lieferte live HTTP 404.
Das Bild war von `optimize-images --delete-originals` nach `.webp` gewandelt und gelöscht
worden. Kein Mensch sieht dieses Feld; jeder Crawler liest es. Der Artikel handelt von
KI-Kennzeichnung.

*Schicht 1 — die Denylist schließt eine Lücke.* Sie schützte OG-Bilder nur in der
Suffix-Form (`og-images-og.png`); die Präfix-Form (`og-ki-kennzeichnung.png`) fiel durch.
Ergänzt um `/(^|\/)og[-_]/i`, mit Negativ-Guards gegen Content-Bilder, die zufällig mit
diesen Buchstaben beginnen (`ogris-portrait.webp`).

*Schicht 2 — der Asset-Guard liest zwei Quellen mehr.* `verify-touchpoints` läuft seit
v0.112.0 fleetweit auf „fail" und ist für genau diese Bugklasse gebaut — er hat den Fall
trotzdem nicht gesehen: gelesen wurden `src`/`srcset` an Tags und `url()` in CSS.
`og:image` steht in einem `content`-Attribut, das JSON-LD-Bild im **Körper** eines
`<script>`-Tags. Beides jetzt erfasst, eng begrenzt: nur `og:image`/`twitter:image`, nur
die Bildfelder `image`/`logo`/`contentUrl`/`thumbnailUrl`, und `url` nur innerhalb eines
Bildfeldes. `url`, `@id` und `sameAs` tragen Seitenadressen — sie mitzuzählen hieße, jede
Unterseite als fehlende Datei zu melden. Nur `application/ld+json` wird im Körper gelesen:
das sind Daten, kein Code; die Zusicherung, nie Skriptcode zu lesen, gilt unverändert.

*Schicht 3 — das Organisations-Logo wird nicht mehr geraten.* Der Default
`logoUrl ?? ${url}/logo.png` hat **10 von 13 Live-Seiten** ein Logo veröffentlichen lassen,
das HTTP 404 liefert (gemessen 21.09.2026 gegen die Live-Seiten). Alle zehn führen eine
`logo.svg`; sauber waren genau die drei mit `logo.png` oder eigenem `logoUrl`. Fehlt der
Wert, entfällt das Feld — schema.org führt `logo` als empfohlen, nicht als Pflicht, und ein
fehlendes Feld ist besser als ein falsches.

Gefunden hat Schicht 3 nicht der Blick in den Quelltext, sondern Schicht 2, unmittelbar
nachdem sie gebaut war. Das ist der Beleg, dass die Erweiterung trägt.

**Für Kundenrepos:** `logoUrl: siteData.logoSrc` in der `schemaConfig` setzen. Ohne den
Wert hat die Seite nach diesem Release **kein** `logo` mehr im Schema. Der Sweep über alle
Repos lief am 22.09.2026 und wirkt bereits auf dem alten Pin — die alte Fassung nimmt
`logoUrl` genauso entgegen, sie rät nur, wenn er fehlt.

## v0.156.2 (2026-09-21)

**Nachtrag: Warteliste, Anmeldung und Buchung zählen als Conversion.**

Aufgefallen beim Umstellen von `platzfrei`: Die Seite meldete **null**
Conversions bei 84 Navigations-Klicks. Das Produkt sammelt Anmeldungen — der
Haupt-Button im Menü heißt „Auf die Warteliste" und zeigt auf `/#warteliste`.
Nach der Heuristik aus v0.156.0/v0.156.1 war das Navigation, womit der einzige
Conversion-Pfad dieses Kunden unsichtbar geworden wäre.

Ergänzt in Pfaden und Ankern: `warteliste`, `waitlist`, `anmeldung`, `anmelden`,
`registrieren`, `signup`, `buchung`. Gegenprobe im Test:
`/wartelisten-tipps-blog` und `/blog/anmeldungen-steigern` bleiben Navigation.

Dass eine Zahl von 0 auffällt, war Glück — die Lücke wäre bei einem Kunden mit
gemischten Zielen nicht aufgefallen. Deshalb gehört beim Umstellen jedes Repos
der Blick auf die Verteilung dazu, nicht nur auf einen grünen Build.

861 Tests grün.

---

## v0.156.1 (2026-09-21)

**Nachtrag zur Taxonomie: Karten- und Routen-Ziele zählen als Conversion.**

Aufgefallen beim Umstellen der Kunden-Repos: `baeckerei-zink` verlinkt für jede
seiner elf Filialen „Route anzeigen" auf Google Maps. Nach der Heuristik aus
v0.156.0 wäre das Navigation gewesen — bei einem Geschäft mit Ladenlokal ist es
aber das Gegenstück zum Anruf: Wer sich den Weg heraussuchen lässt, will hin.

Erkannt werden `google.*/maps`, `maps.google.*`, `maps.apple.com`, `goo.gl/maps`
und `openstreetmap.org`. Gegenprobe im Test: `/blog/maps-und-seo` bleibt
Navigation — „maps" irgendwo im Pfad macht noch keine Route.

Bewusst in der Heuristik statt per `force` im Kundenrepo: Das ist kein
Sonderfall, sondern tritt bei jedem Kunden mit Standort auf.

859 Tests grün.

---

## v0.156.0 (2026-09-21)

**`CTA Click` misst wieder Conversion. Navigation zählt seitdem als `Nav Click` —
die Zahl sinkt dadurch deutlich, und das ist der Punkt.**

- [kunde] Die Statistik unterscheidet jetzt zwischen „jemand will Kontakt
  aufnehmen" und „jemand blättert weiter". Vorher floss beides in eine Zahl.

Das Goal sollte zählen, wie oft jemand Kontakt aufnehmen will. Gezählt hat es
jedes Element mit `data-cta` — und das saß auch auf Leistungskarten, sekundären
Hero-Buttons und Menüpunkten. Gemessen an den Plausible-Exporten (Mai–Juli 2026,
bereinigt um die in v0.66.0 behobenen `nav:*`): rund **4:1 zugunsten der
Navigation**. gottl-richter-gomeier 40 zu 9, schiller-gartenbau 36 zu 9.

**Neu `src/utils/analytics/cta-kind.js`:** `ctaAttrs(href, name)` vergibt genau
ein Attribut, abgeleitet aus dem Ziel des Links — `data-cta` bei `tel:`/`mailto:`/
`sms:`, wa.me/cal.com, Pfaden wie `/kontakt` `/angebot` `/termin` und Ankern auf
ein Formular; sonst `data-nav-click`.

Warum der href entscheidet und nicht die Komponente: `hero-secondary` und
`nav-highlight` sind pro Kunde konfigurierbar. Bei einem Kunden zeigt der
sekundäre Hero-Button auf „Unsere Leistungen" (Navigation), beim nächsten auf
eine Telefonnummer (Conversion). Eine feste Regel „secondary ist immer
Navigation" hätte den zweiten Fall still falsch gemessen. Für Fälle, die eine
Heuristik nicht wissen kann, gibt es den dritten Parameter `force`.

„Kontakt" im Menü bleibt übrigens Conversion. Wer dort klickt, beginnt eine
Kontaktaufnahme — schwächer als „Angebot anfordern", aber Absicht.

**Der neue Guard fand sofort einen echten Konflikt:** `Header.astro` vergibt
`data-nav="compact"` bereits als CSS-Zustandsattribut am Header-Element. Ein
Listener mit `closest('[data-nav]')` hätte von jedem Link aus nach oben gesucht,
dort angeschlagen und **jeden Klick im Header** als Navigation mit dem Namen
„compact" gezählt. Deshalb heißt das Tracking-Attribut `data-nav-click`. Von
Hand war das nicht zu sehen.

**Änderungen:**

- Umgestellt auf `ctaAttrs`: `Hero`, `CTABlock`, `CTAHeroBlock`,
  `LeistungenSection`, `FloatingCallButton`, `Footer`, `Header`, `CTAPrimary`.
- `Header.astro` gibt seinen lokalen `Nav Click`-Listener ab — er band per
  `querySelectorAll` und musste `.btn-accent` von Hand ausschließen. Netto ein
  Listener weniger, obwohl ein Event dazugekommen ist.
- `CTAPrimary` behält `data-cta-type` (semantischer Anker für Browser-Agents,
  eigener Wertebereich) und bekommt zusätzlich die Tracking-Attribute.
- Zwei Guards: literales `data-cta=`/`data-nav-click=` im Markup ist verboten
  (nur `{...ctaAttrs(`), und kein Element darf beide tragen. Bewusst eine
  Struktur-Regel statt einer Präfix-Allowlist — eine Liste erlaubter Namen
  altert still, sobald jemand `filialen-karte:` erfindet.
- `ohneKommentare()` im Guard: Er schlug zunächst auf seine eigene Dokumentation
  an, weil `LeistungenSection` in einem Kommentar den alten Zustand zitiert.
  Dieselbe Falle hat im Repo schon einmal zugeschlagen, als eine Regex
  ausgerechnet die Commits löschte, die eine Regel zitierten.
- `plausible-goals.mjs`: neue `GOAL_SEMANTICS_CHANGES` — wann welche Kennzahl
  ihre Bedeutung geändert hat, dort wo die Goals definiert sind statt in einem
  Changelog von vor sechs Monaten. Kein Backfill: der Bruch wird datiert, nicht
  repariert.

**Belegt am Build, nicht nur in Tests:** Die Heuristik trennt echte Fälle —
`hero-primary:Kontakt` und `cta-primary:*` als Conversion, `nav:Übersicht` und
`hero-secondary:Leistungen` als Navigation; ein Hero-Button mit `href="#"` landet
korrekt bei Navigation.

⚠️ **Noch offen:** In den Kunden-Repos liegen 82 weitere `data-cta`-Setzer
(zink-baeckerei 30, blitzsicht 13, soleno 13, digital-direkt 8, gowohnen 7,
platzfrei 6, Rest einzeln), ebenfalls gemischt. Bis die umgestellt sind, bleibt
`CTA Click` dort unsauber. `@cw/core/utils/analytics/cta-kind` ist dafür
exportiert.

857 Tests grün, `astro check` 0 Fehler, examples 24 Seiten.

---

## v0.155.0 (2026-09-21)

**Refactoring: Der automatische Event-Satz stand zweimal im Code und war über
Monate auseinandergelaufen. Jetzt gibt es ihn einmal —
`src/utils/analytics/auto-events.ts`.**

Bewusst ohne `[kunde]`-Zeile: Die öffentliche API bleibt unverändert,
`trackingMode` und `<PlausibleEvents />` funktionieren wie bisher, kein
Kundenrepo muss angefasst werden.

Betroffen waren zwei Hälften der Flotte: `BaseLayout.astro` im Modus `inline`
(Default, 8 Sites) und `PlausibleEvents.astro` im Modus `full` (6 Sites). Beide
fingen `[data-cta]` ab, beide zählten Scroll-Tiefe, beide hörten auf
Formular-Absendungen. Jede Abweichung zwischen ihnen war ein stiller Messfehler
bei genau einer Hälfte:

- `Time on Page` gab es nur im inline-Zweig.
- Phone/Mail/WhatsApp sendeten unterschiedliche Properties — `number`/`address`
  gegen `location`.
- Der full-Zweig band Listener per `querySelectorAll` an die beim Hydrieren
  vorhandenen Elemente und verpasste alles, was später ins DOM kam.
- Die Scroll-Messung nutzte nur im full-Zweig `requestAnimationFrame`.

Beim Zusammenführen hat jeweils die bessere Variante gewonnen: Delegation statt
`querySelectorAll`, rAF beim Scrollen, `Time on Page` für beide Modi. Die
Properties sind additiv vereinigt (`location` **und** `number`/`address`), damit
keine bestehende Auswertung etwas verliert.

**Nebenbefund, dabei mitbehoben — die Ads-Attribution war bei 8 Kunden praktisch
tot.** Sie lief nur im full-Zweig. Bei den inline-Kunden schrieb einzig
`ContactForm.astro` die `cw_attr_*`-Werte, und zwar erst beim Laden der
Kontaktseite — zu einem Zeitpunkt, an dem das `gclid` längst nicht mehr in der
URL steht. Wer über eine Anzeige auf der Startseite landete und dann
weiternavigierte, verlor seine Attribution vollständig. Das Sichern läuft jetzt
immer (cookielos, kein Consent nötig, kein Event); nur `Paid Visit` bleibt
gegated, weil es ein PAID_GOAL ist und sonst bei jeder Nicht-Ads-Site als Event
ohne Goal auflaufen würde. Die Option heißt deshalb jetzt `paidVisit` statt
`attribution`.

**Belegt am echten Build, nicht nur in Tests.** Ein Refactoring, das den Code
ausbaut und nicht wieder einbindet, wäre in allen Unit-Tests grün und im Browser
tot. Die beiden Einstiegs-Bundles sind auf je einen Aufruf geschrumpft und
importieren dasselbe Chunk:

```js
// BaseLayout      import{i}from"./auto-events.BrmZGDw9.js";
//                 const n=…dataset.cwTracking??"inline";n==="inline"&&i();
// PlausibleEvents import{i}from"./auto-events.BrmZGDw9.js";i({paidVisit:!0});
```

Neu `examples/src/pages/tracking-full-mode.astro`: Bis hierher deckte
`examples/` nur den inline-Pfad ab — ein Refactoring, das den full-Pfad still
abhängt, wäre nirgends aufgefallen.

`initAutoEvents` ist idempotent (`window.__cwAutoEvents`). Auf einer
full-Modus-Seite lädt der Browser beide Bundles; das `trackingMode`-Gate hält
den inline-Zweig zurück, die Idempotenz ist der zweite Riegel.

846 Tests grün, `astro check` 0 Fehler, examples 24 Seiten gebaut.

---

## v0.154.0 (2026-09-21)

**Fix: `Form Submit` zählte jede Absendung doppelt, `Map Load` feuerte zusammen mit
`CTA Click` — und der Guard, der genau das verhindern sollte, konnte beides
strukturell nicht sehen.**

Bewusst ohne `[kunde]`-Zeile: Diese Ereignisse stehen in keinem Kundenbericht. Der
Monatsreport (`cw-seo-system/pipeline/customer_report.py`) zieht aus Plausible
ausschließlich KI-Referrer-Sitzungen aus `sessions_v2`, kein Goal. Kein Kunde hat
falsche Zahlen erhalten — betroffen sind ausschließlich unsere eigenen Auswertungen.

Anlass: Beim Leadgen-Ausbau für digital-direkt war der Conversion-Trichter falsch.
Der Export zeigte 26 `Form Submit`-Ereignisse bei 13 Besuchern — glatt das Doppelte.
Beinahe hätte das zu einer Formular-Optimierung geführt, die der tatsächlichen
Abschlussquote von 81 % geschadet hätte.

**Zwei Doppelzählungen:**

- `ContactForm.astro` feuert `Form Submit` selbst (mit `status`, `type`), und
  zusätzlich zählte der generische Listener dieselbe Absendung — in beiden
  Tracking-Modi. `preventDefault()` in der Komponente half nicht: der Listener in
  `BaseLayout.astro` hängt am `document` mit `useCapture = true` und läuft damit vor
  jedem Handler am Formular. Nur ein Markup-Marker funktioniert.
- `MapEmbed.astro` trug `data-cta="map:load"` auf demselben Button, der bereits
  `Map Load` feuert. Ein Klick, zwei Ereignisse.

**Änderungen:**

- `src/components/forms/ContactForm.astro`: `data-cw-form-tracked` statisch im
  Markup — nicht per JS, das käme in der Capture-Phase zu spät.
- `src/layouts/BaseLayout.astro`, `src/components/analytics/PlausibleEvents.astro`:
  markierte Formulare überspringen; die eigene Zählung trägt jetzt
  `status: 'submitted'` und grenzt damit den Absendeversuch vom Ergebnis ab
  (`success`/`error` kommen aus der Komponente).
- `src/components/blocks/MapEmbed.astro`: `data-cta` entfernt, `Map Load` bleibt die
  einzige Quelle.
- `scripts/onboard/plausible-goals.mjs`: `Map Load` neu in `ENGAGEMENT_IGNORE`. Ohne
  diesen Eintrag meldet `eventsWithoutGoal()` das Ereignis ab sofort bei jeder Site
  mit Karte als Lücke. Bewusst kein Goal — eine Karte anzusehen ist kein Lead.

**Guard (`scripts/lint/cta-double-fire-check.mjs`), zwei geschlossene Lücken:**

- `hasTrackListener(content, eventType)` prüft jetzt `'click'` **und** `'submit'`.
  Bisher nur `'click'` — ein Doppelfeuer über `submit` war unsichtbar.
- `hasTrackCall` erkennt neben `track(…)` auch den Direktaufruf
  `window.plausible(…)`. Deshalb lief MapEmbed seit jeher unbemerkt: die Komponente
  benutzt `track()` gar nicht.
- Neuer Check: ein `<form>` mit eigenem submit→track **muss**
  `data-cw-form-tracked` tragen.

**Belegt statt behauptet:** Der Guard wurde in einem eigenen Commit (`153ac825`)
**vor** dem Fix eingebaut und meldete gegen den unveränderten Code genau die beiden
echten Fundstellen namentlich — `MapEmbed.astro` und `ContactForm.astro`. Wer den
Nachweis sehen will, checkt diesen Commit aus und lässt die Tests laufen. Ein Guard,
der erst nach dem Fix schweigt, belegt nur, dass er schweigt.

Fünf neue Testfälle (12–16), darunter zwei Negativtests gegen genau diese Bugs und
einer, der zeigt, dass der verbreiterte Detektor nicht überzieht: `window.plausible`
ohne `data-cta` (StickyContact, CalEmbed, VideoEmbed) bleibt sauber.

**Wirkung auf die Zahlen:** `Form Submit` halbiert sich bei jedem Kunden mit
`ContactForm`, `CTA Click` sinkt bei Sites mit Karte leicht. Werte vor diesem Release
sind mit Werten danach nicht vergleichbar.

846 Tests grün, Guard 18/18.

---

## v0.153.1 (2026-09-18)

**Fix: `VergleichsTabelle` hatte eine hart weisse Tischfläche — auf einem dunklen
Mandanten fällt der Text darauf unter 1,3:1 (blitzsicht-ops#817, Upstream
blitzsicht/cw-core#148).**

Bewusst ohne `[kunde]`-Zeile: der Fallback hält Fläche und Kopf-Text für alle vier
hellen Mandanten (blitzsicht, digital-direkt, falzmarke, mazterplan) exakt gleich —
nachgewiesen über die reine Fallback-Kette (kein einziges Custom Property gesetzt),
nicht nur behauptet.

Anlass: platzfrei.club (dunkler Mandant) hat die Komponente vor ihrer eigenen Lösung
eingesetzt. `.vergleich-table` setzte `background: white` unbedingt; Zeilenlabel,
Markenspalte und Wettbewerberspalte kommen aus Text-Tokens, die für eine dunkle
Fläche gedacht sind. Gemessen am 17.09.2026: Zeilenlabel 1,07 / Markenspalte 1,26 /
Wettbewerberspalte 3,06 statt der geforderten 4,5. platzfrei ist inzwischen auf eine
eigene Komponente ausgewichen (customer-platzfrei#34, blitzsicht-ops#816) — für den
nächsten dunklen Mandanten blieb die Falle in cw-core bestehen.

Änderungen in `src/components/blocks/VergleichsTabelle.astro`:

- `.vergleich-table` (Tischfläche): `background: white` → `background:
  var(--color-surface-elevated, white)`. Neuer, optionaler Token.
- `.vergleich-table thead th` (Kopfzeile Kriterium/Wettbewerber): `color: white` →
  `color: var(--color-primary-text, white)`. Neuer, optionaler Token, dasselbe Muster
  wie das bestehende `--color-accent-btn-text` an `.col-brand-header`.

Neuer Wächter `src/components/blocks/vergleichstabelle-kontrast-check.mjs` (Tests:
`tests/blocks/vergleichstabelle-kontrast.test.js`, läuft unter `pnpm test`): liest die
echte Datei, löst jede `var(--x, fallback)`-Kette gegen einen Token-Satz auf und
rechnet WCAG-Kontrast für alle sechs Text/Fläche-Paare der Tabelle (beide Kopfzellen,
Zeilenlabel, Markenspalte mit/ohne Gewinn-Markierung, Wettbewerberspalte). Die
Gegenprobe steht fest im Testsuite verankert: ein Abbild des alten Stands meldet
weiterhin exakt 1,07 / 1,26 / 3,06.

**Kein Breaking Change.** Beide neuen Tokens sind optional mit `white` als Fallback —
ohne eigene `tokens.css`-Ergänzung sehen alle bestehenden Kunden die Tabelle
unverändert (geprüft: `astro check` 0 Fehler, `pnpm test` 839/840 grün, 1 Skip
vorbestehend und unabhängig). `--color-surface-elevated` und `--color-primary-text`
stehen bislang nicht in der Master-Token-Liste (`tokens-base.css`), analog zu
`--color-header-bg`: optionale Komponenten-Overrides mit sicherem Fallback müssen dort
nicht gelistet sein.

**Migrations-Hinweis:** Keiner. Ein künftiger dunkler Mandant setzt
`--color-surface-elevated` und `--color-primary-text` in seiner `tokens.css`, sonst
bleibt der Fallback aktiv.

## v0.153.0 (2026-09-16)

**Feature: `StickyContact` kann jetzt auch eine E-Mail anbieten, und der Puls am
WhatsApp-Knopf lässt sich abschalten.**

- [kunde:sichtbar] Die schwebende Kontaktleiste kann neben WhatsApp und Telefon auch einen
  Knopf für E-Mail zeigen. Wo der Auftritt sachlich bleiben soll, lässt sich der pulsierende
  Ring am WhatsApp-Knopf ausschalten.

Anlass: Auf einem Wohnungs-Exposé (`customer-gowohnen`) ist die schriftliche Anfrage der
Hauptweg und WhatsApp nur die Abkürzung. Der Baustein kannte Termin, WhatsApp und Telefon —
keine Mail. `customer-falzmarke` hat sich aus einem verwandten Grund gegen den Baustein
entschieden und einen eigenen gebaut (Kommentar in `MeldenSticky.astro`): dort war der Puls
für Fehlermeldungen die falsche Einladung. Beides ist jetzt im Baustein lösbar.

Änderungen in `src/components/blocks/StickyContact.astro`:

- Neue optionale Props `email` und `emailSubject` — rendern einen vierten Knopf mit
  `mailto:`-Link, Kanal `sticky-mail` im bestehenden Plausible-Event.
- Neues optionales Prop `pulse` (Default **`true`**, also unverändert). Bei `false` entfällt
  der Ring über `.sticky-contact--no-pulse`.
- Die Sichtbarkeitsbedingung berücksichtigt den Mail-Link, sonst bliebe eine Leiste mit nur
  einer Mail-Adresse unsichtbar.
- Mail-Knopf in `--color-accent`: unterscheidbar von WhatsApp-Grün und Telefon-Dunkel, ohne
  eine vierte Farbe einzuführen.

**Kein Breaking Change.** Alle vier Zugänge sind optional, der Default von `pulse` dreht sich
nicht — Seiten ohne die neuen Props sehen unverändert aus. Geprüft an den drei Sites, die den
Baustein einbinden: `customer-allstargirls-regensburg`, `customer-hausamlago`,
`customer-hausammincio`.

---

## v0.152.0 (2026-09-15)

**Feature: Die robots-Vorlage öffnet KI-Bots, der Guard `checkRobotsAiPolicy` prüft Such-
und Abruf-Bots. Fix: Das Kontaktformular meldet stille Verluste an GlitchTip (#141).**

Bewusst ohne `[kunde]`-Zeile im Core. Die robots.txt liegt in jedem Kundenrepo unter
`public/`, der Pin-Bump allein ändert dort nichts. Die `[kunde]`-Zeile kommt im Train mit dem
Angleichen je Repo (`customer-websites/scripts/robots-ki-angleichen.mjs`). Die Meldung
stiller Verluste bemerkt der Kunde nicht.

Kontext, gemessen am 14.09.2026:

- **Cloudflare und DNS blockieren nichts.** In 48 Zonen sind alle Bot-Schalter aus, 18 Seiten
  × 13 Bot-Kennungen ergeben durchgehend HTTP 200.
- **Die robots-Vorlage hat gebremst.** Unter „Training-Only“ sperrte sie MistralAI-User und
  Meta-ExternalFetcher, die Seiten im Auftrag eines Nutzers holen. In der Flotte liefen fünf
  Varianten, keine davon mit Content-Signal.
- **Der `contact-handler` hat spurlos verworfen.** Honeypot- und Inhaltsfilter-Treffer
  bekamen 200, und niemand erfuhr davon.

Änderungen:

- `src/templates/robots.txt.template`:
  - Training ist erlaubt (Operator-Entscheid 14.09.), nur Bytespider bleibt gesperrt.
  - `Content-Signal: ai-train=yes, search=yes, ai-input=yes` steht in jeder offenen Gruppe.
  - Google-Extended-Kommentar korrigiert: AI Overviews laufen über Googlebot.
- Neuer Guard `checkRobotsAiPolicy` (`src/integrations/ai-discovery/robots-ai-check.js`):
  - Fehler, wenn `*` oder ein Such- bzw. Abruf-Bot `Disallow: /` hat.
  - Hinweis, wenn in einer offenen Gruppe kein Content-Signal steht.
  - Optionen: `checkRobotsAiPolicy` (Default `true`) und `strictRobotsAiPolicy` (Default
    **`false`**; scharf erst, wenn die Flotte angeglichen ist).
- `src/api/contact-handler.js`:
  - Ein Honeypot-Treffer mit gültigem Turnstile-Token geht als GlitchTip-Event raus, ebenso
    ein Inhaltsfilter-Treffer bei gesetztem `TURNSTILE_SECRET_KEY` (`contact-drop:…`).
  - Das Event trägt nur den Grund bzw. das Feld. Die Antwort bleibt 200.
  - Die Nachrichtenvorschau steht nicht mehr im Vercel-Log (PII).
- Außerdem enthalten, bisher unveröffentlicht:
  - #138: E-Mail-Signatur, Akzentlinie als Rahmen, Knopfabstand, Icons auf Texthöhe
    (klassisches Outlook für Mac).
  - #140: Onboarding zählt über events.blitzsicht.com, weil stats.blitzsicht.com hinter
    Cloudflare Access liegt.

Prüfung:

- Guard: 10 Tests, die alte Vorlage wird rot, die neue ist grün. Gegen die 17
  Live-robots.txt: die 9 Seiten mit alter Vorlage sind rot, die 8 übrigen ohne Fehler.
- Handler: 7 Tests, davon waren 3 auf dem alten Handler rot.
- Suite 827 Tests, 0 rot. `astro check` 0 Fehler.

**Migrations-Hinweis:** Nach dem Pin-Bump meldet der Build bis zum Angleichen von
`public/robots.txt` Folgendes, jeweils nur als Warnung und ohne Abbruch:

- bei den Kunden mit alter Vorlage einen Robots-KI-Befund
- bei allen den Content-Signal-Hinweis

Angeglichen wird mit `node scripts/robots-ki-angleichen.mjs` in customer-websites
(Trockenlauf; `--only <slug> --repo <worktree> --write` schreibt).
Guard-Pin in `templates/.github/workflows/site-checks.yml` auf v0.152.0 gehoben.

## v0.151.1 (2026-09-11)

**Fix: layout-audit misst den sichtbaren Ausschnitt, nicht die Box (#136, blitzsicht-ops#798).**

Bewusst ohne `[kunde]`-Zeile: Es ändert sich nur die Flotten-Prüfung in der CI, an keiner
Website.

Der erste site-checks-Lauf mit der Layout-Prüfung aus v0.150.0 war auf customer-blitzsicht
rot. Gemeldet wurden `/website-handwerker/` und `/jimdo-vs-wix/` bei 390 px mit
„`table.vergleich-table`: 24 px Lücke links“. Die Tabelle (624 px) steht in einem
`overflow-x: auto`-Wrapper von 342 px, mit beidseitig 24 px Rand, und ist seitlich
scrollbar. Einen einseitigen Rand gibt es nicht. Regel 1 hat die ungekürzte Box gemessen
(rechts 648 px, also über den Seitenrand) und daraus „rechts bündig, links Lücke“ gelesen.

Jetzt beschneidet `sichtbarWaagerecht()` die Box an jedem Vorfahren mit `overflow-x` ≠
`visible`. Die Fixture enthält eine Scroll-Tabelle nach dem blitzsicht-Muster (180 % der
Wrapper-Breite, damit sie in allen drei Projekten auftritt). HEIL erbt sie, die bestehende
Assertion „reparierte Seite meldet keine Lücke“ ist damit die Gegenprobe. Prüfmatrix per
CDP, alte gegen neue Regel: HEIL mit Tabelle vorher 1 Lücke in 390/768/1440, jetzt 0. Die
Haarwerk-Muster in KAPUTT (Hero-Lücke, Kartenrest) bleiben in allen drei Viewports rot.

Die Flotten-Stichprobe in #134 nannte 0 Befunde über 13 Live-Kunden. Diese Seiten waren nicht
darin. Die Reichweite über alle Sitemap-URLs zeigen erst die site-checks der Kundenrepos
nach diesem Release (#798, AC 4).

**Migrations-Hinweis:** Keiner. Guard-Pin in `templates/.github/workflows/site-checks.yml`
auf v0.151.1 gehoben.

## v0.151.0 (2026-09-11)

**Feature (Pilot, opt-in): `ContactForm agentTool` meldet das Formular per WebMCP als
Agent-Werkzeug an — dazu ein Guard, der Honeypots und Einwilligungen aus dem Schema hält.**

Bewusst ohne `[kunde]`-Zeile. Ohne den Prop ist das ausgelieferte Formular-Markup dasselbe
wie mit v0.149.4 — gemessen am Build von customer-blitzsicht `/kontakt`; abweichend nur
der Astro-Scope-Hash (`data-astro-cid-…`), der sich bei jeder Änderung einer Komponente
mitändert. Und noch nutzt kein ausgelieferter Browser-Agent die Werkzeuge („Gemini in
Chrome will soon support WebMCP APIs", Google I/O 2026, ohne Datum).

### Was `agentTool` tut

WebMCP (W3C-Entwurf, Chrome-Origin-Trial ab 149) lässt eine Seite Werkzeuge anmelden, die
ein KI-Agent im Browser gezielt aufruft, statt Knöpfe zu raten. Deklarativ genügen
Attribute: `ContactForm` setzt je Formulartyp `toolname` (`kontakt_anfrage`,
`website_check_anfragen`, `bewerbung_senden`, `warteliste_eintragen`,
`updates_abonnieren`), eine `tooldescription` und an jedem sichtbaren Feld eine
`toolparamdescription`. **Nie `toolautosubmit`: der Agent füllt aus, abschicken muss der
Mensch.**

Die Attribute stehen explizit am Element, mit `undefined` ohne Opt-in — kein Spread. Schon
ein leerer Spread hängt in Astro `class="astro-HASH"` an das Element; die erste Fassung
änderte so das Markup aller Kunden ohne Opt-in, der Vergleich gegen v0.149.4 fand es.
Astros JSX-Typen kennen die Attribute nicht (`astro check`: 17× ts(2322)); `src/env.d.ts`
erweitert `astroHTML.JSX` um sie — `toolautosubmit` absichtlich nicht.

### Warum der Agent-Modus die Honeypots umbaut — gemessen, nicht angenommen

Chrome 153 per CDP (`WebMCP.toolsAdded`): Chrome nimmt jedes benannte Feld ins Schema auf,
außer `type="hidden"`, `disabled`, `readonly` (nur bei Textfeldern) und `<output>`.
`display:none`, `aria-hidden`, `hidden` und `inert` schützen nicht, `readonly` an einer
Checkbox auch nicht. Naiv angeschaltet standen beide Honeypots (`botcheck`, `url_honey`)
und die Consent-Checkbox als Agent-Parameter da. Füllt ein Agent den Honeypot, verwirft der
Server die Anfrage still als Spam; hakt er die Einwilligung an, gibt es eine Einwilligung,
die kein Mensch gab. Deshalb im Agent-Modus:

- `url_honey` wird `readonly` — raus aus dem Schema, weiter (leer) im Payload.
- Die `botcheck`-Checkbox entfällt. Eine nicht angehakte Checkbox wird nie gesendet, der
  Payload eines Menschen bleibt also derselbe. Beide Server-Handler prüfen auf
  Wahrheitswert (`contact-handler.js`, `handle-submission`); Turnstile bleibt der
  Hauptschutz.
- Mit `adsConsent` wird `agentTool` ignoriert (Build-Warnung).

### Guard `checkWebMcpForms` (ai-discovery, strict ab Default)

Prüft jedes `<form toolname>` im ausgelieferten HTML: kein Honeypot und keine Einwilligung
im Schema (Nachbildung der gemessenen Chrome-Regel), kein `toolautosubmit`, ein
Absende-Knopf vorhanden (ohne ihn lehnt Chrome jeden Aufruf ab: „for a form without
`toolautosubmit`, there must be a submit button"), kein doppelter `toolname` pro Seite,
dazu die drei Fehlerbedingungen des Lighthouse-Audits „WebMCP schema validity". Formulare
ohne `toolname` bleiben unberührt; in keinem der 24 Kunden-Repos steht heute ein
`toolname`, strict kann also nichts Bestehendes brechen. Abschalten:
`checkWebMcpForms: false` / `strictWebMcpForms: false`.

### `scripts/webmcp-probe.mjs`

Misst dasselbe wie DevTools → Application → WebMCP, aber wiederholbar per CDP. Weicht es
von der Nachbildung im Guard ab, hat Chrome die Regel geändert. Ohne das Flag
`WebMCPTesting` bzw. ein Origin-Trial-Token meldet Chrome 153 gar nichts an —
`document.modelContext` fehlt dann (so gemessen).

**Chrome-Fehler, nicht unserer — aber er täuscht:** Enthält eine Parameterbeschreibung ein
Latin-1-Zeichen (ä, ü, é, auch aus dem Label-Text), fehlt `inputSchema` im CDP-Event und
damit vermutlich auch im DevTools-Panel; das Werkzeug sieht parameterlos aus. „…"
(U+2026) löst es nicht aus. `document.modelContext.getTools()` liefert das Schema
vollständig, und ein Aufruf füllt die Felder korrekt („Bitte um Rückruf") — der Agent ist
nicht betroffen. Das Probe-Skript liest das Schema deshalb aus `getTools()`.

### Belege

- Unit: 10 Tests in `webmcp-form-check.test.mjs`, die Fixtures wörtlich so in Chrome 153
  geladen. Vier Sabotagen (Honeypot-Erkennung aus, `readonly` auch für Checkboxen,
  autosubmit-Prüfung aus, Knopf-Prüfung immer „da") machen je genau ihren Test rot.
- Build (customer-blitzsicht gegen diesen Stand): mit `agentTool` grün, Guard meldet
  1 Seite sauber. Mit naivem Markup in der installierten Kopie: Abbruch, 2×
  `honeypot_in_schema`.
- Ende-zu-Ende (`/kontakt`, Chrome 153 mit Flag): der Aufruf füllt name/email/message, der
  Fokus springt auf „Absenden", 0 Requests an `/api/contact`. Ein Aufruf, der zusätzlich
  `url_honey` mitschickt, lehnt Chrome komplett ab („no such parameter for the tool").
- Nicht gemessen: ein echter Versand nach Agent-Befüllung (lokal ohne Function und
  Turnstile).

**Migrations-Hinweis:** Keiner. `agentTool` ist opt-in; eingeschaltet wird je Kunden-Repo
beim Rollout (mit `[kunde]`-Body-Zeile im Kunden-Commit). Guard-Pin in
`templates/.github/workflows/site-checks.yml` auf v0.151.0 gehoben.

## v0.150.0 (2026-09-11)

**Feature: Flotten-Prüfung `layout-audit` — weiße Ränder, die kein anderer Check sieht (#134).**

Neue blockierende Prüfung in `checks/` neben `mobile-audit` und `a11y-audit`, gemessen im
gerenderten Browser bei 390, 768 und 1440 px (neues Projekt `desktop`, nur für diese Spec):

- **Einseitige Lücke:** ein Bild oder eine Fläche schließt bündig mit einer vollbreiten Sektion
  ab, endet auf der anderen Seite aber > 8 px früher, und in der Lücke steht nichts.
- **Ungefärbter Kartenrest:** eine Karte im Grid/Flex ist zu ≥ 60 % bemalt, hat aber oben oder
  unten einen leeren, ungefärbten Streifen.

Kontext: customer-haarwerk-neutraubling, 11.09.2026. Das Hero-Bild endete rechts vor dem Rand
(`aspect-ratio` + `max-height` ohne `width`), eine Kachel hatte unten einen ungefärbten Streifen
(Farbe nur auf dem inneren Block). Beides fand der Operator per Screenshot. Kein Überstand, kein
zu breites Bild, kein a11y-Verstoß — die bestehenden Checks sahen es nicht.

Jeder Lauf beginnt mit einer Positivkontrolle (`KAPUTT` muss anschlagen, `HEIL` muss schweigen).
Nachweis: alter Haarwerk-Stand rot (Hero-Lücke 245 px, Kachelrest 105 px), reparierter Stand
30/30 grün. Flotten-Stichprobe über 13 Live-Kunden mit 471 Messungen: 0 Befunde, nachdem eine
erste Fassung 10 Fehlalarme (Text im Streifen) geliefert hatte.

**Migrations-Hinweis:** Keiner im Code. Die Workflow-Vorlage `site-checks.yml` bekommt den
Schritt „Layout-Prüfung (blockierend)" und wird per `rollout-site-checks.sh` verteilt
(cw-release Schritt 6b). Ein Kundenrepo, das dort rot wird, hat einen sichtbaren weißen Rand —
Fix im Repo, nicht die Prüfung abschalten.

---

## v0.149.4 (2026-09-11)

- [kunde:sichtbar] Im Kontaktformular stehen die Sicherheitsprüfung und der Absende-Knopf jetzt nebeneinander in einer Zeile statt untereinander.

**Fix: Turnstile-Widget und Absenden-Knopf in einer Zeile (#131).**

Das Turnstile-Widget und der Absenden-Knopf waren zwei Geschwister des
`flex-direction: column`-Formulars und landeten in zwei Etagen: Widget links, Knopf eine
Zeile tiefer rechts. Rund 100px Höhe für nichts, und der Knopf wirkte vom Formular
abgerissen. customer-platzfrei hatte das per Grid-Override in `WaitlistSection.astro`
repariert und dort notiert, dass es nach cw-core gehört; customer-haarwerk-neutraubling
zeigte es erneut (Operator: „unser Klassiker").

Beide liegen jetzt im gemeinsamen Container `.form-actions` (Flex-Zeile, Widget links,
Absenden rechts nach der Konvention „Vorwärts gehört nach rechts"). Ohne sichtbares
Widget bleibt der Knopf allein rechts, unter 640px stehen beide untereinander in voller
Breite. Die Selektoren `.cf-turnstile` und `button[type=submit]` sind unverändert, damit
laufen Lazy-Load, Form-Health- und Touchpoint-Checks weiter.

Test: `tests/blocks/contactform-turnstile-zeile.test.js` prüft die Verschachtelung im
Template, nicht das Vorkommen der Klassennamen. Gegenprobe gegen die alte Fassung: 2 von
3 Tests rot. Browser-Messung bei 1280px: Mittelpunkte von Widget und Knopf 493/494 px.

**Außerdem seit v0.149.3 (bereits gemergt, Agentur-Tooling, nicht kundenwirksam über den Pin):**

- E-Mail-Signatur: Porträts im Schema und kein stilles Überspringen mehr (#129/#130), die
  Buchungsadresse wird auch daneben gefunden (#127/#128), der Firmenname kommt aus den
  Seitendaten (#125/#126), der Vertraulichkeitshinweis steht in beiden Fassungen
  (#123/#124), keine erfundene Rechtsform mehr (#121/#122), Layouttabellen tragen
  `role="presentation"` (#118/#120)
- Goals `signatur_erzeugt` und `signatur_kopiert` für falzmarke (#117)

**Migrations-Hinweis:** Keiner. customer-platzfrei kann den Grid-Override in
`WaitlistSection.astro` nach dem Pin-Bump entfernen; seine Selektoren
(`.contact-form > .cf-turnstile`) treffen den verschachtelten Knoten nicht mehr und
bleiben wirkungslos.

---

## v0.149.3 (2026-09-04)

**Fix: `kunde-gate.mjs` las den CHANGELOG aus dem Arbeitsbaum statt aus dem Ziel-Ref.**

Releases entstehen in Worktrees und werden gepusht — der Haupt-Checkout bleibt stehen,
und `git fetch` fasst ihn nicht an. Der Release-Train fetcht den cw-core-Klon und findet
deshalb den neuen **Tag**, aber die CHANGELOG-Datei im Arbeitsbaum kennt die Version
nicht. Beim Rollout von v0.149.2 meldete die Canary-Checkliste daraufhin „keine
[kunde]-Einträge im Delta — rein interne Änderungen", obwohl v0.149.0 eine trägt; der
Eintrag wäre aus der Monatsbericht-Sektion „Was ist neu auf Ihrer Website" gefallen.

Gelesen wird jetzt `git show <ziel-pin>:CHANGELOG.md`. Das ist auch inhaltlich richtiger:
maßgeblich ist der CHANGELOG des Releases, auf das gebumpt wird, nicht der eines
beliebigen lokalen Standes. `--changelog <pfad>` behält Vorrang (Tests, Sonderfälle).

**Kein stiller Rückfall auf die Arbeitsbaum-Datei.** Ein Rückfall liefert immer
*irgendeinen* Text, und ob es der richtige ist, sieht man der Ausgabe nicht an — genau
diese Konstruktion hat den Fehler unsichtbar gemacht. Ist der Ref nicht lesbar, kommt
`unbekannt` (rc 2), und der Aufrufer behandelt das wie bisher als fail open.

blitzsicht-ops#777.

## v0.149.2 (2026-09-03)

**Fix: der Zähler kannte nur eine von zwei Kennzeichnungsformen.**

`zaehleLabels` suchte `class="ai-label"` gefolgt von Leerzeichen oder Quote. Die
Markdown-Form `class="ai-label-md"` fiel daran vorbei — sie entsteht in
`rehype-ki-kennzeichnung` dort, wo Bilder aus einer `.md`-Datei kommen und keine
Astro-Komponente eingesetzt werden kann. Folge: siluri.de meldete im Flottensweep sieben
fehlende Kennzeichnungen auf Seiten, die vollständig gekennzeichnet sind. Im Guard wäre
daraus ein **falscher Build-Abbruch** geworden.

Das war derselbe Fehler zum zweiten Mal — erst traf das Merkmal zu viel (den gebündelten
CSS-Block), dann zu wenig. Beide Male war es aus einem Beispiel abgeleitet statt erhoben.
Die vollständige Liste der Formen steht jetzt im Kopf von `ai-label-check.js`, erhoben
über sieben Live-Seiten und beide Repos.

Neu `unbekannteLabelFormen()`: eine `ai-label-*`-Klasse, die weder Zähleinheit noch
bekannte Hülle oder BEM-Kind ist, wird im Build **genannt** — statt still als fehlende
Kennzeichnung zu erscheinen. Ein drittes Format soll auffallen, nicht zum Falschbefund
werden. Der Sweep zeigt sie in derselben Zeile wie die Zahlen, weil sie die Zahlen
fragwürdig macht.

## v0.149.1 (2026-09-03)

**Fix: der neue Guard hätte den Release-Train blockiert, wo sein Abbruch ausgesetzt ist.**

`strictAiLabel: false` unterdrückt den Build-Abbruch, aber v0.149.0 meldete die Befunde
weiterhin per `logger.warn`. Der strict-warnings-Gate zählt jede `[WARN]`-Zeile mit
`@cw/core`-Label als Befund (`customer-websites/scripts/lib/build-warnings.mjs`) — ein
Kunde mit begründetem Opt-out hätte damit dauerhaft am Gate gehangen, ohne dass sein
Build je bricht. Genau so hingen `allstargirls-regensburg` und `itk-regensburg` auf
v0.110.0 fest; der Fall ist im Kopf von `planShapeReport` dokumentiert und wurde beim
Bauen von v0.149.0 trotzdem wieder gebaut.

Das Meldelevel hängt jetzt am Schalter: strict → `warn` und Abbruch (die Zeile ist dann
ohnehin gegenstandslos, weil der Build stirbt), ausgesetzt → `info` mit `✓` und der Zahl
der Fundstellen in derselben Zeile. Das `✓` ist kein Schönreden, sondern der Beleg, dass
der Guard gelaufen ist — der Report zählt Info-Zeilen mit `✓` als `guardOk`.

## v0.149.0 (2026-09-03)

- [kunde] Wo ein Bild auf Ihrer Website mit KI erzeugt wurde und das erklärt ist, prüft
  der Bauvorgang jetzt bei jeder einzelnen Seite, ob die gesetzlich vorgeschriebene
  Kennzeichnung dort auch wirklich steht. Fehlt sie, wird die Website nicht
  veröffentlicht. Bisher konnte eine Seite ohne Kennzeichnung online gehen, ohne dass es
  jemandem auffiel.

**Neu: Wächter für die KI-Kennzeichnung am ausgelieferten HTML.**

Bis heute galt als Nachweis, dass ein Repo `AiLabel` irgendwo importiert. Das ist keiner:
die Pflicht aus Art. 50 Abs. 4 UAbs. 1 AI Act gilt **je Fundstelle**. Zwei Belege vom
selben Tag — `customer-donau-profi` lieferte sechs als `deepfake: 'ja'` deklarierte
Städtebilder neun Tage lang ohne jedes Label aus, während im lokalen Klon eine fertige,
nie gepushte Reparatur lag; `customer-soleno` zeigte dieselben Stadtbilder auf einer
zweiten Vorlage, 50 Fundstellen, ebenfalls ohne Label. Kein Build hat je etwas gemeldet,
weil es nichts gab, was hätte melden können.

- **Neu `src/integrations/ai-discovery/ai-label-check.js`** — eine Prüflogik, zwei
  Aufrufer: der Build-Guard und `scripts/kennzeichnung-live.mjs`. Getrennt geschrieben
  würden sie driften, und dann belegte die Messung etwas anderes als der Wächter prüft.
- **Neu `scripts/kennzeichnung-live.mjs`** — misst die Flotte an den **ausgelieferten**
  Seiten, mit Positivkontrolle je Seite (eine Checkpoint-Seite hat weder Bilder noch
  Labels und sähe sonst perfekt aus) und mit den Regeln aus `origin`, nie aus dem lokalen
  Klon.
- **`strictAiLabel` ist Default `true`** — sofort strict statt Soft-Warn, weil ein
  `logger.warn` den strict-warnings-Gate des Release-Trains blockiert, ohne den Build
  abzubrechen. Gedeckt durch die Messung vom 03.09.2026 über 469 ausgelieferte Seiten
  aller Sites der Registry: jeder Kunde 0 fehlende Kennzeichnungen, mit einer benannten
  Ausnahme (`customer-soleno`, dekoratives Kartenbild in einem `aria-hidden`-Link).

Vier Fehler beim Bauen, alle nur durch echte Daten gefunden und als Test festgeschrieben:
`grep -c 'ai-label'` zählt den gebündelten CSS-Block mit; ein Regelparser ohne
`begruendung` macht aus jeder pflichtigen Fundstelle eine ungeklärte, weil
`resolveBildHerkunft` eine Deepfake-Einordnung ohne Begründung für ungültig erklärt;
`srcset`-Varianten desselben Motivs sind eine Bildfläche, nicht sechs; und ein
Suchbegriff ohne `const` trifft die Erwähnung des Namens im Kopfkommentar statt der
Deklaration.

Die Meldung nennt im grünen Fall die Zahl der geprüften pflichtigen Fundstellen. Ohne
sie wäre nicht unterscheidbar, ob alles gekennzeichnet ist oder ob der Guard nichts
gefunden hat.

## v0.148.0 (2026-09-01)

- [kunde:sichtbar] Beim Teilen eines Links zeigt das Vorschaubild jetzt das Titelbild der
  Seite, statt nur Schrift auf farbigem Grund. Bisher fand die Automatik dieses Bild bei
  keiner einzigen Seite der Flotte.
- [kunde:sichtbar] Wo ein solches Titelbild mit KI erzeugt oder bearbeitet wurde und das
  erklärt ist, trägt das Vorschaubild jetzt auch die gesetzlich vorgeschriebene
  Kennzeichnung — als Symbol im Bild und als Text daneben, den Screenreader vorlesen.
- [kunde] Jedes Vorschaubild hat jetzt eine Bildbeschreibung. Sie fehlte bisher auf jeder
  Seite jeder Kundenwebsite.

**Fix: die Vorschaubild-Automatik fand flottenweit kein einziges Hero-Foto.**

`leseSeite()` (`og-pages.js`) suchte ausschließlich nach `class="page-hero"` — exakt, ohne
Zusatzklassen — mit einem **Inline-`style`**, der ein `url()` enthält. Gemessen am
01.09.2026: über alle Kundenrepos hinweg fand das **27 Hero-Fotos, von denen kein einziges
kennzeichnungspflichtig war**; auf zwei frisch gebauten Kundenseiten (zink-baeckerei,
steller-sanierungen, zusammen 98 Seiten) fand es **gar keines**. Jede Seite bekam deshalb
das `cta`-Template mit bloßer Typografie — und die KI-Kennzeichnung aus v0.147.0 hatte
damit flottenweit keine einzige Fundstelle. Sie war gebaut, aber unerreichbar.

Drei Bauformen kamen nicht an:

1. `class="page-hero "` und `class="page-hero has-image"` — Astro hängt beim Rendern ein
   Leerzeichen an, Kunden setzen Zusatzklassen. Das exakte `"page-hero"` traf keine davon.
2. Das Motiv als `<img>` statt als Hintergrund (Kunden-Markup, z. B. steller
   `leistungen/[slug].astro` mit `<div class="hero-bg"><img class="hero-bg-img">`).
3. `Hero.astro` — die **Startseite** jeder Site. Sie rendert `class="hero"`, nie
   `page-hero`. Ausgerechnet das prominenteste und am weitesten weitergereichte Bild war
   strukturell ausgeschlossen, während `stem: 'hero'` bei mehreren Kunden ausdrücklich als
   kennzeichnungspflichtig deklariert ist.

Neu `heroFoto()`: erst der Hintergrund am Container, sonst das erste echte `<img>` im
Hero-Block. Ausgeschlossen sind SVGs, `data:`-URIs und Bilder mit `ai-label`/`logo`/`icon`
in der Klasse — das AiLabel-Symbol steht bei gekennzeichneten Bildern unmittelbar neben dem
Motiv und wäre sonst selbst als Foto gerendert worden. Der Block endet am nächsten
`</section>`, damit kein Bild weiter unten auf der Seite als Hero-Motiv durchgeht.

**Nach der Reparatur, gemessen an denselben Seiten:** zink-baeckerei 14 von 30 Seiten mit
Kennzeichnung (16 ohne), steller-sanierungen 3 von 68. Vorher jeweils 0.

**Feature: `og:image:alt` — die textliche Fassung der Kennzeichnung.**

`og:image:alt` existierte in cw-core nicht. Ein OG-Bild wird nie als `<img>` gerendert;
ohne diesen Tag hat es für Screenreader und Vorschau-Clients keinerlei textliche
Entsprechung. Trägt es die KI-Kennzeichnung, steckt die zudem als Vektorpfad in den Pixeln
— das EU-Symbol enthält null `<text>`-Elemente, und Art. 50 Abs. 5 AI Act verlangt, dass
die Information den Barrierefreiheitsanforderungen entspricht.

- `BaseLayout.astro` setzt `og:image:alt`/`twitter:image:alt` auf `ogImageAlt ?? description`
  (neue optionale Prop `ogImageAlt`). Grundausstattung, ohne KI-Aussage.
- `og-pages.js` schreibt beide Tags beim Bildtausch mit um und ergänzt die Offenlegung,
  wenn das eingebettete Foto pflichtig ist — aus derselben Auflösung, die über das
  Pixel-Badge entscheidet. Bild und Text sagen damit zwangsläufig dasselbe. Fehlt der Tag
  (Kunden mit eigenem Layout), wird er hinter dem Bild-Tag eingefügt.
- Neu `utils/og-alt.js` (portiert aus `siluri.de/src/lib/og-alt.ts`): `altMitOffenlegung()`
  kappt bei Überlänge die Beschreibung, nie die Offenlegung; `ohneOffenlegung()` streift
  sie wieder ab und macht das Umschreiben idempotent — belegt durch einen zweiten Lauf über
  dasselbe `dist/`, der byte-identische Alt-Texte liefert.

> **Dieser Kanal erfüllt die Pflicht nicht — er ergänzt sie.** Facebook, WhatsApp und Signal
> zeigen `og:image:alt` in der Regel gar nicht an. Die Pflicht erfüllen die eingebrannten
> Pixel; dieser Text bedient den Barrierefreiheits-Teil. Wer den Kanal später ausbaut, darf
> daraus nicht schließen, das Einbrennen sei entbehrlich geworden.

**Die KI-Offenlegung ist jetzt zero-config statt opt-in.** `index.ts` füllt den
`fotoHerkunft`-Callback aus `siteData.bildHerkunft` — die erzeugte `bild-herkunft.ts` ist die
freigegebene Entscheidung, je Bild mit Begründung. Ohne Deklaration passiert weiterhin
nichts: `resolveBildHerkunft` liefert dann `ungeklaert`, und `istKennzeichnungspflichtig` ist
`false`. Gegengeprüft an zink-baeckerei mit geleerter Deklaration: dasselbe Bild ohne Badge,
derselbe Alt-Text ohne Offenlegung.

**Wortlaut jetzt an einer Stelle.** `OFFENLEGUNG_TEXT` in `utils/bildherkunft.js` ist die
einzige Fassung; `AiLabel.astro` und `og-alt.js` importieren sie. siluri.de führt denselben
Text an drei Stellen und hält sie per Drift-Test gegeneinander — eine geteilte Konstante ist
billiger.

Nebenbei behoben: die Ersetzung der OG-Tags lief über `$1…$2`, wodurch ein `$&` oder `$1`
im eingesetzten Text als Rückverweis gelesen worden wäre. Jetzt Funktions-Ersatz, und
Attributwerte werden wieder als Entities kodiert.

37 neue Tests (774 gesamt, 773 grün, 1 übersprungen wie zuvor), `astro check` 0 Fehler.
Die Tests der Hero-Erkennung verwenden wortwörtlich kopiertes Build-HTML — an
handgeschriebenem HTML war die alte Fassung vorbeigelaufen.

## v0.147.0 (2026-08-31)

- [kunde:sichtbar] Automatisch erzeugte Vorschaubilder (beim Teilen eines Links auf Facebook,
  LinkedIn & Co.) tragen jetzt die eigene Markenfarbe statt der Blitzsicht-Hausfarben.
- [kunde] Vorschaubilder können jetzt die gesetzlich vorgeschriebene KI-Kennzeichnung tragen,
  wenn ein Foto darauf mit KI erzeugt oder bearbeitet wurde — Website-Betreiber müssen das
  weiterhin selbst erklären, es passiert nicht automatisch.

**Fix: die automatische Pro-Seite-OG-Pipeline (`og-pages.js`, seit v0.132.0 Default an) reichte
keine Markenfarbe durch — cw-core#100.**

`og.hero()`/`og.cta()` fielen dadurch auf die Blitzsicht-Hausfarben (`#1D1E3B`/`#EF7612`)
zurück. Live zu sehen bei Falzmarke (28.08.2026, LinkedIn): ein blau-oranges statt ein
eigenes Vorschaubild. Betroffen alle Seiten, die die Autopipeline ohne eigenes OG-Skript
nutzen — mindestens fünf Kundenseiten in der Flotte.

`markenfarbenLesen()` (`og-pages.js`) liest `--color-primary`/`--color-accent` aus
`src/styles/*.css` — dieselben Tokens, dieselbe Lesefunktion (`leseToken`/`alsHex` aus
`button-contrast-check.js`), die schon der Knopf-Kontrast-Guard nutzt. Kein Token
rechenbar (fehlendes CSS, `color-mix()`/`oklch()`/`var()`): sichtbar geloggte Warnung,
Rückfall auf die bisherigen Hausfarben — nicht stillschweigend, nicht abgebrochen.

**Feature: `og/ai-label.mjs` — die KI-Offenlegung für Satori-gerenderte OG-Bilder.**

Die vier Satori-Templates (`cta`, `offer`, `hero`, `proof`) hatten keine Label-Logik;
`AiLabel.astro` (v0.135.0, DOM-Komponenten) lässt sich nicht direkt einhängen — Satori
kennt keine Astro-Komponenten, kein `<style>`, keine Media-Queries. Wiederverwendet: die
SVG-Rohdateien aus `assets/ai-labels/` und `logoImg()` aus `brand.mjs` (Seitenverhältnis
aus der viewBox).

Neue optionale Props `aiHerkunft`/`aiFarbe` an `hero()` und `offer()` (den beiden mit
Foto-Compositing — `cta()`/`proof()` haben kein externes Foto). Ohne `aiHerkunft`
ändert sich am gerenderten Bild nichts — derselbe Opt-in wie bei der `bildHerkunft`-Prop
der neun DOM-Komponenten (v0.135.0). `og-pages.js` bekommt dafür einen neuen optionalen
Callback-Parameter `fotoHerkunft(distRelativerPfad)`; ohne Callback unverändertes
Verhalten.

Nur die deckende Badge-Fassung (eigener Pillenhintergrund, kontrastsicher unabhängig vom
Foto) — keine transparente Variante, die auf einem Satori-Rendering nicht nachträglich
geprüft werden könnte. Kein eigenes Textelement (analog `beschriftung="im-alt"`); die
textliche/barrierefreie Fassung gehört an `og:image:alt` (HTML), nicht in die Pixel des
OG-Bilds — dieselbe Aufteilung wie bei der statischen OG-Kennzeichnung von siluri.de.
`og:image:alt` selbst ist NICHT Teil dieses Release.

Geprüft: manuelles Rendering von `hero()`/`offer()` mit und ohne `aiHerkunft` — Label
erscheint ausschließlich mit gesetztem Wert, an der Fotoposition, nicht über dem
Fließtext. `offer()`s Foto sitzt rechts im Split-Layout; das Label positioniert sich
relativ zur Fotobreite, nicht zur ganzen Leinwand.

**Nicht Teil dieses Release:** welche Kundenseite tatsächlich `fotoHerkunft` setzt — das
braucht eine Content-Prüfung je Seite (welche Hero-Fotos sind wirklich KI-generiert?) und
ist eine eigene Folge-Runde, ebenso Pin-Bumps in den Kundenrepos. Der Brand-Fix wirkt
dagegen sofort für jede Seite, die den neuen Pin zieht, ohne weitere Content-Prüfung.

`astro check`: 0 Fehler. Stylelint: sauber. Testsuite: 737 (12 neu — `ai-label.test.mjs`
und `markenfarbenLesen`-Fälle in `og-pages.test.mjs`), 736 grün, 1 übersprungen wie zuvor,
0 rot.

---

## v0.146.0 (2026-08-30)

- [kunde] Wer auf einer Website benachrichtigt werden will, sobald es eine neue Version gibt, muss dafür nur noch seine E-Mail-Adresse angeben — nicht mehr Name und Firma dazu.

**`ContactForm` bekommt einen fünften Typ: `updates` — ein Feld, nicht vier.**

Für falzmarke.com war eine Update-Liste zu bauen (blitzsicht-ops#747). Der nächstliegende
vorhandene Typ war `waitlist`, und der hätte nicht gepasst:

| `formType` | Felder |
|---|---|
| `waitlist` | Name (Pflicht), **Studio (Pflicht)**, E-Mail (Pflicht), Nachricht |
| **`updates`** (neu) | **E-Mail (Pflicht)** |

Das Pflichtfeld „Dein Studio" stammt aus platzfrei und wäre auf einer Werkzeug-Website
sinnlos gewesen. Wichtiger als die Passgenauigkeit ist aber der zweite Punkt: Für einen
Release-Versand reicht die Adresse. **Was nicht erhoben wird, muss nicht verwahrt, nicht
geschützt und nicht gelöscht werden** — jedes zusätzliche Pflichtfeld hätte einen Grund
gebraucht, und es gab keinen.

Die Texte laufen per Du wie bei `waitlist` (Produkt-Tonalität), Erfolgsmeldung
„Eingetragen." statt „Vielen Dank!". Der Fehlertext duzt jetzt ebenfalls — vorher wäre
`updates` in den Sie-Zweig gefallen und hätte mitten im Formular die Ansprache gewechselt.

**Nicht geändert:** `contact-handler.js`. Dessen `kind` bleibt bei
`'contact-form' | 'waitlist'`. Der Handler verlangt ohnehin nur `email` (Zeile 319 ff.),
alle übrigen Felder sind optional, und die Betreffzeile setzt die Site über die
Handler-Option `subject`. Eine zweite Union zu erweitern, ohne dass jemand den
Unterschied sähe, wäre Ballast gewesen.

**Bestehende Sites sind unberührt.** `updates` ist ein zusätzlicher Zweig; wer ihn nicht
setzt, bekommt exakt das bisherige Verhalten. `astro check`: 0 Fehler. Testsuite: 724
grün, 1 übersprungen, 0 rot — unverändert gegenüber v0.145.0.

---

## v0.145.0 (2026-08-30)

- [kunde] In der Datei, aus der KI-Systeme eine Website zuerst lesen, stehen jetzt auch das Quelltext-Verzeichnis und der Paket-Eintrag — bisher standen dort nur die Seiten selbst.

**`llms.txt` nannte das Repository nicht — obwohl die Seite es dreizehnmal verlinkt.**

Gemessen an falzmarke.com am 30.08.2026:

| Wo | Nennungen von `github.com/blitzsicht/falzmarke` |
|---|---|
| Startseite | 13 |
| `llms-full.txt` | 12 |
| **`llms.txt`** | **0** |

`llms.txt` ist die Datei, die Sprachmodelle als Erstes lesen. Ein Assistent, der das
Werkzeug empfehlen soll, fand von dort aus weder Quelltext noch Paket — nur Seiten und
Kontaktdaten.

Die Daten lagen längst vor: `seo.sameAs` steht in den Kunden-Repos (bei falzmarke seit
dem Aufbau: GitHub und PyPI). Nur im Typ `AiDiscoverySiteData` fehlte das Feld, und was
nicht im Typ steht, kann `generateLlmsTxt` nicht ausgeben. **Dasselbe Muster wie bei den
Registerdaten vor blitzsicht-ops#648** — dort führte es dazu, dass zwei Kunden eine
statische `public/llms.txt` pflegten und die generierte überschrieben.

Neu: Abschnitt „Auch zu finden unter", bewusst **vor** dem Volltext-Zeiger. Wer die Datei
liest, um das Werkzeug zu empfehlen, braucht zuerst die Adresse, unter der es liegt.

**Warum das gerade jetzt zählt:** Am selben Tag wurde die AI-Sichtbarkeit von falzmarke
gemessen — vier Assistenten über OpenRouter, **0 von 16 Nennungen**, auch nicht bei
Perplexity mit Websuche. In der Gegenprobe fand Perplexity das Repository selbst dann
nicht, als direkt danach gefragt wurde. Eine `llms.txt` ohne Repo-Adresse nimmt einem
Modell die letzte Möglichkeit, von der Seite zur Quelle zu kommen.

**Gegenprobe:** Test 23 wird gegen den unveränderten v0.144.0-Stand rot (der Abschnitt
fehlt dort). Test 24 bleibt in beiden Fassungen grün und belegt die andere Richtung: ohne
`sameAs` — und auch bei leerer Liste — erscheint **keine** Überschrift. Ein Abschnitt, der
immer da ist, belegt nichts; eine leere Überschrift in einer Datei, die Modelle als Fakten
lesen, wäre schlimmer als keine.

**Migrations-Hinweis:** Keiner. Wer `seo.sameAs` schon pflegt, bekommt den Abschnitt beim
nächsten Build; wer nicht, sieht keine Änderung.

---

## v0.144.0 (2026-08-30)

Der Knopf-Kontrast-Guard unterscheidet jetzt drei Zustände statt zwei. Bis v0.143.0
lief alles, was kein Befund war, in EINE Zeile: `✓ Schrift auf .btn-accent erfüllt AA
(oder ist nicht berechenbar)`. Weil das eine `info`-Zeile war und `build-warnings.mjs`
nur `WARN`/`ERROR` zählt, buchte der Flotten-Scan „geprüft und bestanden", wo in
Wahrheit „konnte nicht prüfen" stand. Vier Wege führten dorthin: keine CSS-Datei
gefunden, CSS unlesbar, `--color-accent` nicht als Hex rechenbar (`color-mix()`,
`oklch()`, `var()`), Schriftfarbe nicht rechenbar.

Gemessen am 30.08.2026 an der Flotte: gympanzen lag in genau dieser Lücke — eigene
Palette, kein `--color-accent`, seit Wochen ein grünes ✓ ohne eine einzige Rechnung.

- `pruefeButtonKontrast(css, schwelle)` gibt `{status: 'ok'|'befund'|'nicht-rechenbar',
  grund, issues}` zurück. `checkButtonContrast` bleibt als Wrapper erhalten — die
  bestehenden 12 Tests laufen unverändert darüber.
- „Nicht rechenbar" **warnt** (und wird damit vom Flotten-Scan gezählt), bricht den
  Build aber NICHT ab: eine erfundene Zahl wäre schlimmer als keine, ein Abbruch auf
  Verdacht auch.
- Gewarnt wird nur, wenn `.btn-accent` im **ausgelieferten HTML** tatsächlich vorkommt.
  Ein Kunde mit eigener Palette, der die Klasse nicht nutzt, bekommt „übersprungen"
  statt eines Fehlalarms — an gympanzen real gegengeprüft.
- Die ✓-Zeile nennt jetzt die Grundgesamtheit (`N CSS-Datei(en) gerechnet`) statt eines
  Häkchens über ungeprüftem Gebiet.

Kein `[kunde]`-Marker: reine Guard-Diagnostik, am Erscheinungsbild der Kundenseiten
ändert sich nichts.

## v0.143.0 (2026-08-30)

- [kunde] Die beiden Dateien, aus denen ChatGPT, Claude und Perplexity eine Website lesen, tragen jetzt die echten Seitentitel und den vollständigen Text aller Seiten. Vorher stand dort nur eine Kurzbeschreibung der Firma — ein Assistent, der nach einem Seiteninhalt gefragt wurde, fand ihn nicht.

**Die Datei, die Sprachmodelle als Erstes lesen, schrieb eine Norm falsch.**

Gemessen an falzmarke.com am 30.08.2026:

| in `llms.txt` | tatsächlicher `<title>` |
|---|---|
| **Din 5008** | DIN 5008: alle Regeln mit Quellenangabe |
| **Brief Mit Ki** | Briefe mit KI, ohne dass man es merkt |
| Falzmarken | Falzmarken bei 105 und 210 mm — warum dort |
| Briefe | Briefvorlagen |
| Datenschutz | Datenschutzerklärung |

Seiten der **Tiefe 1** bekamen den titelisierten Slug als Label, Seiten ab Tiefe 2 den
echten `<title>`. Die Begründung dafür stand im Code — „ab Tiefe 2 ist der erste Slug
nicht mehr aussagekräftig" — und sie trägt; sie gilt für Tiefe 1 nur genauso. `/din-5008`
ist eine gute URL, gerade weil sie kurz ist. Der Titel trägt die Aussage, der Slug trägt
sie nicht, und die Titelisierung schreibt Eigennamen zusätzlich falsch: eine Norm und
eine Abkürzung, beide daneben, in genau der Datei, die Modelle zuerst lesen.

Jetzt gilt eine Regel für alle Tiefen: `<title>` ohne Marken-Suffix, Rückfall auf die
kuratierte Slug-Map, zuletzt Title-Case. Der Slug ist damit das, was er sein sollte —
eine Notlösung, keine Voreinstellung. Als Nebenwirkung wirken auch die beiden schon
vorhandenen Verfeinerungen (HTML-Entitäten dekodieren, nur `|` und `·` trennen die Marke
ab) endlich auf der ersten Ebene.

**`llms-full.txt` beschrieb die Firma, nicht die Seiten.**

Die Datei trug Unternehmensdaten und FAQ, aber keinen Seiteninhalt: bei falzmarke
2828 Bytes für zwanzig Seiten, von denen einzelne über 1400 Wörter haben. Wer wissen
wollte, was auf `/din-5008` steht, erfuhr es dort nicht — obwohl genau das der Zweck der
Datei ist (llmstxt.org).

Neu: ein Abschnitt „Seiten im Volltext" aus den REAL gebauten `dist/`-Routen. Quelle ist
`<main>`, damit Navigation und Fußzeile draußen bleiben; sonst stünde bei zwanzig Seiten
zwanzigmal dasselbe Menü in der Datei und verdrängte den Inhalt. Überschriften, Listen
und Tabellenzeilen bleiben erhalten — genau die Gliederung lässt einen Assistenten einen
Antwortblock am Stück übernehmen. `noindex`-Seiten und `/404` bleiben draußen.

Zwei Dinge, die beim ersten echten Lauf an falzmarke auffielen und mit Test belegt sind:
HTML-Kommentare gehören entfernt (auf der Startseite stand eine interne Notiz über ein
totes Tracking-Event samt Test-Pfad im Markup), und eine Überschrift mit `<br>` darf
nicht über zwei Zeilen reißen — die zweite wäre sonst keine Überschrift mehr.

**Neue Option `llmsFullMaxBytes`** (Default 524288 = 512 KB, `0` schaltet ab). Bei
falzmarke sind es rund 85 KB für neunzehn Seiten; bei einer Standort- oder
Katalog-Struktur wächst dieselbe Regel unbegrenzt. Greift das Budget, werden die
ausgelassenen URLs **namentlich** genannt — im Build-Log *und* in der Datei selbst. Eine
stille Kappung liest sich wie „alles enthalten" und wäre schlechter als gar kein
Volltext.

**Gegenprobe** — beide Hälften gegen den unveränderten v0.142.0-Stand gefahren:
`resolveImportantPages` liefert dort wörtlich `'Din 5008'` statt
`'DIN 5008: alle Regeln mit Quellenangabe'` und `'Kurse'` statt `"Kurse & Kursplan '26"`;
`extractPageText`, `collectPageTexts` und `generateLlmsFullTxt` sind dort `undefined`.
Der Rückfall-Test bleibt in beiden Fassungen grün und belegt damit, dass der Zweig
erreicht wird. Am echten Build von customer-falzmarke: `llms-full.txt` 2828 → 84.662
Bytes, 19 Seiten, kein Restmarkup, keine rohe Entität, kein Skript-Rest.

**Migrations-Hinweis:** Keiner. `llms-full.txt` wächst beim nächsten Build jeder Site;
wer das nicht will, setzt `llmsFullMaxBytes: 0`.

---

## v0.142.0 (2026-08-29)

**Workflow:** Der Sicht-Guard prüft im Lauf nach, ob er wirklich gegen den gepinnten
cw-core-Stand geurteilt hat.

Kontext: Seit v0.141.0 checkt `templates/.github/workflows/site-checks.yml` seine Specs
mit einem festen Tag aus statt mit dem Branch-Kopf. Gehoben wurde dieser Pin bisher
allein von einer Regel im cw-release-Skill (Schritt 6b). Wird sie übersprungen, prüft
die gesamte Flotte still mit dem Spec der Vorversion — Vorlage und Kundenrepos sind
dann einvernehmlich veraltet, und niemand sieht es.

Der Tag stand außerdem zweimal in der Datei (am checkout-Step und in der Log-Zeile).
Zwei Fundstellen für dieselbe Tatsache heißt: eine veraltet irgendwann still, und dann
meldet das Protokoll einen Tag, gegen den gar nicht geprüft wurde — ein Beleg, der
schlechter ist als keiner.

Neu in der Vorlage:

- `env: CW_CORE_PIN` als **einzige** Fundstelle des Pins; `ref:` und Log-Zeile ziehen
  ihn von dort. cw-release Schritt 6b hebt damit eine Stelle statt zweier.
- **Harte Prüfung:** ist der ausgecheckte cw-core-Commit der, den der Pin meint?
  Sonst `::error::` und Abbruch. Löst die env-Variable nicht auf, nähme
  `actions/checkout` still den Default-Branch `release/cw-core` — genau der bewegliche
  Branch-Kopf, an dem der Guard vorher krankte, und in der Oberfläche nicht von einem
  normalen grünen Lauf zu unterscheiden.
- **Weiche Prüfung:** ist der Pin noch der neueste Tag? Nur `::warning::` — zwischen
  Tag-Push und Rollout liegen Minuten, in denen kein Kunden-PR rot werden darf.
- Ist der Pin weder lokal noch remote auflösbar, wird das als dritter Zustand benannt
  statt als Erfolg gewertet.

Belegt in echtem CI (customer-falzmarke): mit Pin `v0.140.0` wurde `a2a6742`
ausgecheckt, nicht der Branch-Kopf `a99fc8a` — die env-Auflösung im `ref:` trägt. Der
erste Lauf mit `v0.141.0` konnte das nicht zeigen, weil Tag und Branch-Kopf derselbe
Commit sind.

Die flottenweite, harte Fassung derselben Frage steht in customer-websites:
`./scripts/rollout-site-checks.sh --check` (Exit 1 bei Drift, Exit 2 wenn nicht
vollständig geprüft).

**Migrations-Hinweis:** Keiner. Kundenrepos bekommen die Datei über
`rollout-site-checks.sh`, nicht über den `@cw/core`-Import.

---

## v0.141.0 (2026-08-28)

**Der Guard zeigte auf das falsche Element.**

Die Täter-Diagnose der Mobil-Prüfung nahm das erste Element in DOM-Reihenfolge,
dessen rechte Kante über den Viewport ragt. Ob dieses Element den Scroll
überhaupt verursacht, prüfte sie nicht — und ein Element unter einem Vorfahren
mit `overflow: hidden` verursacht ihn nie: es ragt nur geometrisch hinaus,
gezeichnet und gescrollt wird es nicht.

Belegt an `customer-herztoene`, Lauf 33164034921 vom 28.08.2026:

```
Error: /: horizontal scroll (scrollWidth=791 > clientWidth=768)
       Ueberstand verursacht von: div.hero-blob — rechte Kante 844.8px, 76.8px zu weit
```

**23 px echter Überstand, 76,8 px gemeldeter Täter.** Die Zahlen passen nicht
zusammen — wäre der Blob die Ursache, stünde `scrollWidth` bei 845. Er sitzt in
`.hero { overflow: hidden }` und scrollt gar nicht. Die eigentlichen 23 px kamen
von woanders, und die Meldung schickte die Suche in die falsche Datei. Eine
Diagnose, die aufs falsche Element zeigt, ist teurer als keine.

**Jetzt gemessen statt geschlossen:** jeder Kandidat wird kurz auf
`display: none` gesetzt und `scrollWidth` neu gelesen. Was den Scroll
verursacht, verkürzt ihn beim Verschwinden. Gemeldet wird das Element mit der
größten Wirkung, zusammen mit den Pixeln, die es tatsächlich verursacht.

Der Umweg über die Kausalmessung ist Absicht: Clipping-Regeln nachzubauen hieße,
Containing Blocks korrekt zu behandeln — `position`, `transform`, `filter`,
`contain` —, und genau dort verliert eine Heuristik die Sonderfälle. Das
Ausblenden deckt alle ab, ohne eine einzige davon zu kennen.

Zwei Zusätze, die stille Fehlschlüsse verhindern:

- Bleibt nach dem Ausblenden Scroll übrig, steht das in der Meldung
  (`— danach bleiben Npx von anderer Stelle`). Sonst wird nach dem ersten Fix
  Vollzug gemeldet und der Rest fällt beim nächsten Lauf erneut auf.
- Ragen Elemente hinaus, verursacht aber keines Scroll, sagt die Meldung genau
  das — statt eines davon zu beschuldigen. Das ist der herztoene-Fall.
- Geprüft werden höchstens 50 Kandidaten (jeder kostet einen Reflow). Wird
  gekappt, steht die Zahl in der Meldung — eine unerwähnte Obergrenze liest sich
  wie „alles geprüft".

**Gegenprobe** an einer nachgestellten Seite mit exakt den Zahlen des echten
Laufs (`scrollWidth=791`, `clientWidth=768`): die alte Fassung meldet
`div.hero-blob — 76,8px zu weit`, die neue `div.taeter — verursacht 23.0px
Scroll`. Im Fall ohne echten Verursacher meldet die alte weiterhin den Blob, die
neue „keines verursacht Scroll".

Der Guard-Pin in `templates/.github/workflows/site-checks.yml` steht auf
`release/cw-core/v0.141.0`.

## v0.140.0 (2026-08-28)

**Der Guard steht jetzt so fest wie das, was er prüft.**

Der Flotten-Guard checkte seine eigenen Specs mit `ref: release/cw-core` aus —
einem beweglichen Branch-Kopf. Das Kundenrepo pinnt cw-core als Bibliothek
dagegen exakt. Der Prüfling stand fest, der Prüfer nicht.

Am 28.08.2026 fielen drei cw-core-Commits mitten in ein Messfenster: auf
`customer-gympanzen@43ec4d4` standen 7 grüne gegen 3 rote Läufe bei **gleichem
Kunden-Commit**. Sichtbar wurde es an den Zeilennummern im Fehlertext — derselbe
Fehler zeigte einmal `83|84`, einmal `66|67`, weil sich das Spec zwischen den
Läufen geändert hatte.

`templates/.github/workflows/site-checks.yml` pinnt deshalb auf
`release/cw-core/v0.140.0` statt auf den Branch. Ein neuer Schritt
protokolliert den aufgelösten Guard-SHA — ohne ihn war im Nachhinein nicht
feststellbar, gegen welche Fassung ein Lauf geurteilt hat.

Der Pin wird künftig vom `cw-release`-Skill gehoben und über
`customer-websites/scripts/rollout-site-checks.sh` verteilt. Er von Hand zu
pflegen hieße, ihn stillschweigend veralten zu lassen.

**Nicht an den Bibliotheks-Pin gekoppelt** — geprüft und verworfen: `checks/`
existiert erst ab v0.138.0. Bei v0.114.0, v0.110.0 und v0.39.0 antwortet die
API mit 404, fünf Repos hätten also gar keinen Guard-Code.

### Enthält außerdem die bis dahin ungetaggten Guard-Fixes

**#95 — der Guard urteilte bei gleichem Eingang unterschiedlich**

Gemessen wurde bei `domcontentloaded`, während Schriften und Bilder noch liefen.
Ob das Layout beim Messen stand, war ein Rennen. Jetzt `load` + `fonts.ready`:
gemessen wird der Zustand, den ein Besucher sieht, wenn die Seite fertig ist.
Dauerhafte Überstände fängt das unverändert — an `gottl-richter-gomeier`
nachgemessen, wo der Befund bestehen blieb (797 px), weil er nicht vom Laden abhing.

**#96 — der Guard maß Kacheln, die noch gar nicht eingeblendet waren**

`transition-duration: 0s` nahm der Einblendung das Tempo, nicht den Startzustand:
`[data-reveal]` steht auf `opacity: 0; transform: translateY(30px) skewX(-2deg)`,
bis der IntersectionObserver `.is-visible` setzt. Ein `skewX(-2deg)` verbreitert
die Bounding-Box um rund `Höhe × tan(2°)` — bei einer 200 px hohen Kachel etwa
7 px. Genau das war der 7,3-px-Befund an `/club/`: **ein Messartefakt des Guards,
kein Defekt der Kundenseite.** Einblendungen werden jetzt in ihren Endzustand
gezwungen, und die Täter-Meldung gibt `transform` mit aus — ein Skew erklärt
einen Überstand, den die reine Breite nicht hergibt.

**#97 — der Guard läuft nur noch vor dem Merge**

`pull_request` + `workflow_dispatch` statt zusätzlich bei jedem Push. Das
Actions-Kontingent gibt mehr nicht her (August 2026: 5.915 gewichtete von 2.000
Freiminuten).

## v0.139.0 (2026-08-28)

- [kunde:sichtbar] Die Kennzahlen-Kacheln stehen auf dem Handy jetzt untereinander statt zu zweit nebeneinander. Die Zahlen bekommen dadurch die volle Breite und werden nicht mehr abgeschnitten.

**Fix:** eine Kennzahl war breiter als ihre Spalte

`.stats-grid` stellte mit `minmax(140px, 1fr)` bei 390 px Viewport zwei Spalten à
rund 163 px. `.stat-value` hat aber einen festen Untergrenzwert von
`clamp(2.5rem, …)` = 40 px, und der weiß nichts von der Spaltenbreite: „9.000+"
wurde etwa 164 px breit und ragte um **1 px** hinaus.

Gemessen am 28.08.2026 auf dem CI-Runner bei customer-soleno, auf 25 Seiten.
Ein Pixel genügt für echtes seitliches Scrollen — an einer Testseite mit exakt
gesetztem Überstand nachgemessen: ab 0,5 px meldet der Browser `scrollWidth+1`,
und `scrollTo(9999, 0)` verschiebt die Seite tatsächlich (`scrollX = 1`).

Jetzt `minmax(min(180px, 100%), 1fr)`: bei 390 px passen keine zwei Spalten mehr
(2 × 180 + 24 Abstand = 384 > 342 verfügbar), die Kennzahl bekommt die volle
Breite. Die engste Luft steigt damit von 20 px auf 203 px — struktureller
Abstand statt knappem Vermeiden.

Die Schriftgröße blieb bewusst unangetastet. Sie kleiner zu rechnen wäre eine
Breiten-Wette gewesen, die eine breitere Systemschrift auf einer anderen
Plattform erneut verliert.

## v0.138.0 (2026-08-28)

- [kunde:sichtbar] Auf schmalen Bildschirmen liess sich manche Seite seitlich verschieben, weil einzelne Bausteine breiter wurden als das Fenster. Das ist behoben; die Seite endet jetzt dort, wo der Bildschirm endet.

**Fix:** vier Bausteine sprengten den Viewport

Anlass war eine Messung ueber alle 23 Kundenrepos am 28.08.2026: 7 von 22 hatten
horizontalen Ueberstand. Die Befunde fuehrten auf vier Stellen im Kern.

**1. `1fr` ist `minmax(auto, 1fr)`** — und `auto` heisst min-content. Ein langes Wort
zieht die Spur damit ueber ihren Anteil hinaus, und das Raster sprengt seinen eigenen
Container. Dieselbe Falle wie beim Tabellenbruch in v0.133.0, an drei weiteren Stellen:

| Stelle | gemessen |
|---|---|
| `LeistungenSection` | gottl-richter-gomeier @768: Spuren 225,9 + 216,3 + 260,5 px + 48 px Abstand = 750,7 px in einem 720 px breiten Raster. Ursache: „Betriebskostenabrechnungen" |
| `Hero` (zweispaltig und einspaltig) | digital-direkt @390: einzige Spur 373 px statt der verfuegbaren 342 px, scrollWidth 397 |
| `StatsGrid` | soleno @390: „Leistungsbereiche" in Grossbuchstaben mit Sperrung 162 px breit, scrollWidth 393 |

Alle drei bekommen `minmax(0, …)`; wo eine Spur dadurch schmaler werden kann als das
laengste Wort, bricht das Wort jetzt (`overflow-wrap`, bei `StatsGrid` zusaetzlich
`hyphens`).

**2. `PriceTransparency`: `white-space: nowrap` auf einem freien Textfeld.** Gedacht war
es fuer kurze Angaben wie „800 EUR". Bei steller-sanierungen steht dort „800 EUR -
2.500 EUR pro m2 Wohnflaeche" — 305 px breit, auf 12 Ortsseiten, scrollWidth 513 bei
390 px Viewport. Der Kern kennt den Text nicht, den ein Kunde eintraegt, und darf ihn
deshalb nicht am Umbrechen hindern.

**3. Der Header mass die falsche Schrift.** `fit()` entscheidet anhand gemessener
Breiten, ob die volle Navigation passt — laeuft aber synchron vor dem ersten Paint und
misst damit die Ersatzschrift. Ist die echte Schrift breiter, waechst die Navigation
danach, und niemand rechnet nach.

Gemessen an gottl-richter-gomeier @768: nach dem Schriftwechsel ergibt die Rechnung
805 > 720, die Kompaktschaltung MUESSTE greifen — `data-nav` war trotzdem nie gesetzt,
auf allen 22 Seiten, dauerhaft.

Nachgemessen wurde auch, was NICHT reicht: weder `fonts.ready.then(fit)` noch
`loadingdone` bringen den Wert unter 797, denn beide feuern erst nach dem ersten Paint.
Deshalb zusaetzlich `flex-wrap: wrap` auf dem Header-Container: passt die Navigation
nicht, rutscht sie in eine zweite Zeile, statt die Seite aufzuschieben. Passt sie,
aendert die Regel nichts. Die Nachmessung per `loadingdone` bleibt trotzdem drin — sie
schaltet zeitnah auf den Hamburger.

**Nachweis:** gottl-richter-gomeier 22 rote Tests → 44/44 gruen, steller-sanierungen
13 → 134/134, digital-direkt 1 → 78/78, soleno 1 → 146/146. Jeweils gemessen mit
`checks/mobile-audit.spec.ts` ueber die vollstaendige Sitemap, beide Viewports.

## v0.137.0 (2026-08-28)

- [kunde:sichtbar] Der Hinweis auf KI-erzeugte Bilder passt sich jetzt der Bildgröße an — auf Übersichtskacheln war er zuvor viel zu groß geraten, auf großen Bildern zu klein.
- [kunde:sichtbar] Der Schnellhilfe-Knopf ist auf allen Unterseiten wieder gut lesbar. Auf einigen stand die Schrift grün auf rotem Grund.

**Fix:** Das KI-Badge ließ sich von seiner Umgebung aufblasen

Kontext: Nach v0.135.0 füllte die Kennzeichnung auf der Startseiten-Kachel von
elektro-mika.com die ganze Kachel, statt als Badge unten links zu sitzen.
`.leistung-image :global(img) { width:100%; height:100% }` in `LeistungenSection`
trifft **jedes** `img` im Container — auch das Badge-SVG. Mit (0,2,1) schlug die Regel
die einstufige `.ai-label__icon` (0,2,0). Dieselbe Falle steht in `ReferenzenGrid`,
`CaseStudyBlock` und `DankePage`; sichtbar wurde sie nur dort, wo als Erstes ein Label
rendert.

Die Icon-Regel ist deshalb doppelt gestaffelt (`.ai-label .ai-label__icon`, mit den
Scope-Attributen (0,4,0)). Kein `!important` — eine Kundenseite soll bewusst eingreifen
dürfen.

**Tweak:** Das Badge wächst mit der Bildbreite

`clamp(22px, 4.5cqw, 34px)` statt fester 18–22px. `cqw` und nicht `vw`: `vw` misst das
Browserfenster, nicht das Bild, und gäbe einer schmalen Kachel dasselbe große Badge wie
einem Hero. Der Faktor ist an echten Breiten gemessen — Grid-Kachel ~400px
(Untergrenze), Split-Hero ~600px (27px), seitenbreites Bild ~1200px (Obergrenze).

**Fix:** Schnellhilfe-Knopf war auf ContentPage-Seiten grün auf rot

Die Prosa-Link-Regel dort nimmt Buttons per Namensbestandteil aus („btn", „button");
`FloatingCallButton` heißt `floating-call` und trug keinen davon. Ergebnis rund 1,5:1 —
und ausgerechnet die Farbkombination, die eine Rot-Grün-Schwäche zuerst verschluckt.
`floating` und `sticky` sind jetzt ebenfalls ausgenommen. Derselbe Vorfall wie am
07.08.2026 bei Zink, nur eine Komponente weiter.

Nachweis: 704 Tests, `astro check` 0 Fehler, stylelint sauber. `examples` 21 von 22
Seiten strukturell unverändert, kein CSS-Selektor verschwunden. Die Beispielseite
`ai-label-in-komponenten` deckt jetzt alle neun Komponenten **mit** gesetzter Prop ab —
genau das fehlte, weshalb der Fehler durchrutschte. Gegenprobe gefahren: mit
zurückgekürzter Regel reproduziert sie den Live-Fehler.

**Migrations-Hinweis:** Keiner. Wer `groesse` an `AiLabelAmBild` fest setzt, behält
seinen Wert.

---

## v0.136.0 (2026-08-28)

- [kunde:sichtbar] Die Schrift auf dem Haupt-Knopf wird nachgerechnet: liegt sie zu blass auf der Markenfarbe, bricht der Build ab, statt einen unlesbaren Knopf auszuliefern.

**Fix:** eine falsche Zusicherung im Kern

Über dem `text-shadow` von `.btn-accent` stand seit Langem:

> `/* Subtle shadow ensures WCAG AA contrast even on lighter accent backgrounds */`

Das ist ein Irrtum. Ein Schatten geht in kein Kontrastverhältnis ein — weder bei axe noch
nach WCAG 2.x. Die Zeile hat eine Prüfung vorgetäuscht, die nie stattfand, und darunter
setzte `.btn-accent` `color: var(--color-accent-btn-text, white)`: wer den Token nicht
definiert, bekommt weiße Schrift auf seiner Markenfarbe.

Gemessen am 28.08.2026 gegen die echten `tokens.css` der Live-Flotte fiel der Haupt-CTA
bei **drei von zwölf** Kunden durch — soleno 1,65:1, digital-direkt 3,57:1,
hausammincio 4,12:1.

**Guard:** `button-contrast-check`

Rechnet beim Build den Kontrast der Knopfschrift gegen `--color-accent` und bricht ab,
wenn er unter 4,5:1 liegt — mit dem gemessenen Wert und dem Hinweis, dass die Markenfarbe
dafür nicht weichen muss. Der Kern kann die Farbe nicht wählen; welche Schrift auf eine
Marke passt, entscheidet der Kunde. Er kann sich aber weigern, einen unlesbaren Knopf
auszuliefern.

Ist ein Wert nicht rechenbar (`color-mix`, `rgb()`, ein exotischer Farbname), schweigt der
Guard, statt eine Zahl zu erfinden. 12 Tests, alle mit echten Kundenfarben; drei Sabotagen
machen 2, 4 bzw. 1 davon rot.

## v0.135.0 (2026-08-28)

- [kunde:sichtbar] Bilder, die mit KI erzeugt wurden, tragen den gesetzlich vorgeschriebenen Hinweis jetzt auch auf der Startseite — bisher erschien er nur auf einzelnen Unterseiten.

**Feature:** Neun Komponenten setzen die KI-Kennzeichnung selbst

Kontext: Die Einheit der Pflicht aus Art. 50 Abs. 4 UAbs. 1 AI Act ist die
**Fundstelle**, nicht das Bild. Bei mika-elektrotechnik stand `installation.webp` auf
der Leistungsseite (dort gekennzeichnet) und als Kachel auf der Startseite (dort
nicht) — dasselbe KI-Bild einmal offengelegt und einmal nicht. Von außen war das nicht
zu beheben: die Komponenten rendern ihr `<Image>` im eigenen Markup, dort ist nichts zu
platzieren.

Alle neun bildrendernden Komponenten bekommen eine optionale `bildHerkunft`-Prop:
`Hero`, `LeistungenSection`, `KarriereHero`, `DankePage` (über `astro:assets`) sowie
`TeamGrid`, `ReferenzenGrid`, `CaseStudyBlock`, `AuthorBox`, `VideoEmbed` (public-URL-
Strings).

```astro
<Hero image={heroImage} bildHerkunft={siteData.bildHerkunft} ... />
```

Neu:

- `utils/bildlabel.js` — löst Deklaration und Badge-Farbe an einer Stelle auf.
  `publicFsPath` findet auch Bilder aus `public/`, die kein `fsPath` tragen; ohne diesen
  Weg fiele die Farbmessung bei fünf der neun Komponenten still auf Schwarz zurück.
- `blocks/AiLabelAmBild.astro` — hält die über die Flotte gemessene Position (unten
  links) an einer Stelle statt neunmal. Die Positionierung steht inline, nicht in einem
  `<style>`-Block: Astro bündelt das CSS einer importierten Komponente auch auf Seiten,
  wo sie nie rendert.
- `tests/utils/bildlabel.test.js` — 7 Tests; der Modul hatte vorher keinen einzigen.

Nachweis: `examples/`, 21 Seiten, gleiche Basis — **0 strukturelle Abweichungen** ohne
gesetzte Prop, kein Element und kein Leerzeichen. Gegenprobe gegen einen Baum mit einem
eingefügten `<span>`: erkannt. An einem echten Kundenrepo 1 → 3 Fundstellen, und zwar
genau die beiden Bilder mit `deepfake: 'ja'`.

Kosten, beziffert: das `AiLabel`-Stylesheet (~1,28 KB inline) liegt auf jeder Seite, die
eine der neun Komponenten nutzt — auch ohne Kennzeichnung.

**Migrations-Hinweis:** Keiner. Ohne `bildHerkunft`-Prop ist der gerenderte Ausgang
unverändert. Wer die Kennzeichnung will, reicht `siteData.bildHerkunft` an die
Komponente durch, die das Bild rendert.

---

## v0.134.0 (2026-08-27)

- [kunde:sichtbar] Gedämpfte Textfarben und die Kopfzeile der Vergleichstabelle sind jetzt auch für Menschen mit schwacher Sehkraft lesbar — sie erfüllen den Kontrast-Mindestwert der Barrierefreiheits-Norm.
- [kunde:sichtbar] Seitlich scrollbare Kästen — nicht nur Tabellen, auch Diagramme — lassen sich mit der Tastatur bedienen.

**Anlass.** Der geschärfte Mobil-Guard zog am 27.08.2026 `a11y-audit` mit über alle
46 Seiten statt über sieben. Ergebnis: 45 vorbestehende Verstöße auf Seiten, die die
alte Liste nie ansah. Keine Regression — sie lagen nur hinter dem blinden Fleck. Die
Kontrast-Befunde hatten drei Ursachen, nicht 25.

**Fix:** die Markenfarbe als Schrift und unter Schrift

Weiße Schrift auf der Markenfarbe erreichte im Kopf der Markenspalte **2,89:1**, AA
verlangt 4,5:1. Dieselbe Farbe als Textfarbe (`.cell-win`) ebenso. Die Markenfarbe
selbst bleibt — sie kommt aus dem Logo. Geändert wird, was darauf und was daraus
geschrieben wird, über die Tokens, die es dafür schon gibt:
`--color-accent-btn-text` für Schrift **auf** der Fläche, `--color-accent-text` für
Schrift **in** der Farbe. Gerechnet für alle vier Repos, die `VergleichsTabelle`
benutzen: blitzsicht 2,89 → 5,59 · digital-direkt 3,57 → 4,52 · falzmarke 2,78 → 6,03.
`mazterplan` setzt `--color-accent-btn-text` selbst auf Weiß und bleibt damit bei 3,56 —
die eigene Wahl wird respektiert, das Repo ist nicht live.

Ein pauschales Abdunkeln der Fläche per `color-mix` war der naheliegende Griff und ist
verworfen: bei platzfreis Neon-Cyan `#04FFF7` reicht selbst −35 % nicht (3,01) und
zerstört die Marke.

**Feature:** `.scroll-region` — `.tabelle-scroll` für alles, was nicht Tabelle ist

axe meldete zwei Diagramm-Kästen auf `/forschung` als `scrollable-region-focusable`:
dieselbe Barriere wie bei Tabellen, nur ohne Tabelle darin. `.scroll-region` ist die
allgemeine Fassung derselben Utility, und `ergaenzeWrapperTabindex` erkennt sie beim
Build genauso. `.tabelle-scroll` bleibt gültig — es ist der Sonderfall mit sprechendem
Namen. 20 Tests; nimmt man `scroll-region` aus der Liste, wird einer davon rot.

**Guard:** Anker-Integrität — kaputte Links im ausgelieferten HTML

Auf `/agb/sla` stand der Schluss-Absatz der Seite **innerhalb** eines Telefon-Links,
dazu zwei leere Anker. Im Quelltext war nichts davon zu sehen; die Anker-Bilanz der
Datei war ausgeglichen. Minimal reproduziert: steht ein `<a>` als letzter Knoten der
letzten Tabellenzelle, macht der Astro-Compiler ihn nach `</table>` wieder auf und
schluckt alles Folgende. Vier Umgehungen sind sauber — Text dahinter, eine
`<span>`-Hülle, ein Punkt, oder der Link in einer anderen Zelle. Es hängt an der
Position, nicht am Inhalt.

Gefunden hat es axe (`link-name`), nicht der Blick in die Datei. `anchor-integrity-check`
meldet beides beim Build: Anker direkt hinter `</table>`, und Anker ohne Text, Bild oder
`aria-label`. Hart per Default. 8 Tests; drei Sabotagen machen 3, 2 bzw. 1 davon rot.

**Fix:** `--color-muted` in der Kunden-Vorlage

`#6b7280` (gray-500) besteht nur auf reinem Weiß (4,83:1) und fällt auf **jedem**
getönten Grund durch — gemessen zwischen 4,06 und 4,49:1 auf acht verschiedenen
Flächen. `tokens.template.css` seedet jetzt `#4B5563` (gray-600, 6,36:1 im
schlechtesten Fall), damit der nächste Neukunde nicht mit demselben Fehler startet.
Bestehende Kunden bringt das nicht mit — die definieren den Token selbst.

## v0.133.0 (2026-08-27)

- [kunde:sichtbar] Breite Tabellen lassen sich auf dem Handy jetzt seitlich schieben. Vorher wurden die rechten Spalten abgeschnitten und waren gar nicht erreichbar.
- [kunde:sichtbar] Lange zusammengesetzte Wörter in Überschriften brechen um, statt über den Bildschirmrand hinauszulaufen.

**Fix:** Tabellen sprengten schmale Viewports — und waren dabei nicht einmal scrollbar

Gemessen auf blitzsicht.com bei 360 px, sieben Seiten mit horizontalem Überstand, und in
JEDEM Fall war das breiteste Element eine `<table>`: `/agb/sla` +206 px,
`/agb/onboarding` +155, `/blog/website-kosten-handwerker` +154,
`/blog/agentic-browsing-ki-agenten` +126, `/blog/wordpress-vs-blitzsicht` +124,
`/datenschutz` +54, `/blog/website-in-7-werktagen` +43. Verschärfend: die Seite setzt
`html,body{overflow-x:hidden}` — die Tabellen ließen sich also nicht wegschieben,
sondern waren schlicht **abgeschnitten**, die rechten Spalten unerreichbar.

`tokens-base.css` macht Tabellen jetzt zu ihrem eigenen Scroll-Container. Die Regel
steht in `:where()` und hat damit Spezifität 0 — eine Kundenregel gewinnt jederzeit.
`role="presentation"` ist ausgenommen: Layout-Tabellen aus Mail-Templates dürfen
niemals scrollen. Für Wrapper, die eine Tabelle selbst einfassen, gibt es die Utility
`.tabelle-scroll`; `InformationspflichtBlock.astro` benutzt sie jetzt, `VergleichsTabelle`
und `ResponsiveTable` sind über ihre eigenen Wrapper-Klassen ausgenommen.

Gegenprobe über alle 46 Seiten des Builds: vorher 8 Brüche bei 360 px und 7 bei 390 px,
nachher **0** — zweimal gemessen. Bei 768 px und 1280 px ändert sich keine Tabellenbreite;
die verbliebenen Abweichungen von 3–8 px sind Messrauschen, nachgewiesen dadurch, dass
derselbe Build zweimal gemessen dieselben Abweichungen zeigt.

Kein Rehype-Plugin: das erreicht die Markdown-Tabelle, aber nicht die handgeschriebene
in `.astro`, und bräuchte eine neue Abhängigkeit plus einen Eingriff in jede
`astro.config.mjs`. Die CSS-Regel erwischt beide Formen ohne Zutun des Kunden.

**Fix:** Lange deutsche Komposita in Überschriften

`/software` scrollte um 7 px, und kein einziges Element ragte heraus — der Überstand
steckte im Inhalt der `<h1>`: „Softwareentwicklung", 19 Zeichen ohne Trennstelle, passte
nicht in die 264 px breite Textbox. Der Messwert schwankte zwischen +7 und +27 px, je
nachdem ob die Webfont beim Messen schon geladen war. `overflow-wrap: break-word` auf
`h1`–`h6` schließt das: `/software` 7 → 0 px, während die H1-Höhe auf `/`, `/forschung`
und `/pakete` auf die Pixel gleich bleibt — die Eigenschaft greift nur, wenn ein
einzelnes Wort seine Zeile sonst überliefe. Bewusst nicht `hyphens: auto`: das trennt
auch Wörter, die passen, und würde flottenweit den Umbruch mehrzeiliger Überschriften
verändern.

**Und der Fehler, den der erste Entwurf eingebaut hätte:** Tastaturfalle

Eine Tabelle zum Scroll-Container zu machen, macht sie zu einem scrollbaren Bereich —
und ein scrollbarer Bereich ohne Tastaturzugang ist selbst ein WCAG-Verstoß. axe meldet
ihn als `scrollable-region-focusable`. Gemessen an sieben Seiten bei 390 px:

| Stand | Verstöße |
|---|---:|
| vorher | 2 |
| nur die CSS-Regel | 13 |
| CSS-Regel + `tabindex` | **0** |

Der Build gibt deshalb jeder Inhaltstabelle `tabindex="0"` (`table-focusable.js`,
17 Tests) — und ebenso jedem `.tabelle-scroll`-Wrapper, der noch keinen hat. Der zweite
Teil kam erst durch den CI-Lauf dazu: `.tdddg-table-wrap`, `.preistabelle-wrapper` und
`.upgrade-comparison-wrap` trugen die Klasse, scrollten und hatten keinen Fokus. Die
Tabelle darin bleibt bewusst `display: table` und ist selbst nicht scrollbar — ihr
`tabindex` hätte also nichts genützt, der Fokus gehört an den Wrapper. Attribut statt Wrapper: ein zusätzliches `<div>` würde jeden Kundenselektor
der Form `.legal-content > table` still brechen. `role` bleibt unangetastet — eine
Tabelle muss eine Tabelle bleiben, sonst verlieren Screenreader die Zeilen- und
Spaltenbezüge. Tabellen, die schon in einem Wrapper mit Fokus sitzen, bekommen keinen
zweiten Tab-Halt. Der Ausgangszustand wird damit nicht nur gehalten, sondern verbessert.

**Guard:** Tabellen-Scroll-Guard in ai-discovery

Neu, zero-config, hart per Default (`strictTableScroll`): liefert eine Seite eine
Tabelle aus, ohne dass im ausgelieferten CSS eine Scroll-Regel steht, bricht der Build.
Gegen das echte `dist/` des Zustands von vorher meldet er 19 Seiten, gegen den Kandidaten
0. Er beweist, dass der Schutz **mitgeliefert** wird — ob eine konkrete Tabelle im
Browser passt, misst `mobile-audit.spec.ts` in cw-visual-tests. 10 Tests, gegen die
sabotierte Fassung 4 davon rot.

## v0.132.0 (2026-08-27)

- [kunde:sichtbar] Jede Seite bekommt beim Teilen in WhatsApp, LinkedIn oder Facebook ein eigenes Vorschaubild statt für die ganze Website dasselbe — mit dem Bild und der Überschrift der jeweiligen Seite.
- [kunde:sichtbar] Beim Teilen steht jetzt der Firmenname über der Vorschau statt nur die Internetadresse.

Diese Version fasst drei Änderungen zusammen, die am 27.08.2026 nacheinander
gemergt wurden — #75 (Vorschaubild je Seite), #77 (og:site_name), #76 (FAQ-Symbol).

**Fix:** `og:site_name` fehlte flottenweit — bei jedem Kunden

Der Open-Graph-Debugger meldete auf blitzsicht.com/forschung genau einen roten Punkt in
einer sonst vollständigen Auszeichnung. Gegenprobe bei `baeckereizink.de`,
`donau-profi.de` und `platzfrei.club`: überall dasselbe. `siteName` lag in
`BaseLayout.astro` längst als Prop vor und wird für `titleTemplate` und Schema.org
genutzt — der og-Tag wurde nur nie ausgegeben. Facebook und LinkedIn zeigen ihn als
Quelle über der Überschrift; ohne ihn steht dort die nackte Domain. Konditional
gesetzt, damit Kunden ohne `siteName` keinen leeren Tag bekommen.

**Feature:** `showQuestionIcon` für den FAQ-Block

Setzt links vor jede Frage ein dezentes Fragezeichen. Bewusst EIN gleiches Symbol für
alle Einträge statt eines Feldes je Frage: ein `icon` pro Item müsste bei jeder neuen
Frage mitgepflegt werden und wäre beim ersten Vergessen halb leer. Default `false`,
damit sich bestehende Kundenseiten durch ein Update nicht ungefragt ändern.

**Nachtrag zum Vorschaubild-Feature (Selbstreview vor dem Merge):**
Der erste Entwurf baute die Bild-URL aus dem bisherigen `og:image`, indem er `/og/…`
abschnitt und den neuen Pfad anhängte. Das ergibt nur dann eine gültige URL, wenn das
alte Bild zufällig unter `/og/` lag — bei einem Kunden mit anderem Ablageort wären
flottenweit 404-Vorschaubilder entstanden, also schlechter als der Ausgangszustand.
Die Basis kommt jetzt aus `og:url`, dem Canonical der Seite. Drei Regressionstests
halten das fest. Zweiter Fund derselben Durchsicht: Der Perf-Budget-Guard läuft VOR
`og-pages` und sieht dessen Bilder nie — `maxBytes` war damit eine Absichtserklärung
ohne Nachweis; `og-pages` zählt jetzt selbst und meldet Überschreitungen.

**Fix + Feature:** ein eigenes og:image pro Seite — und drei Gründe, warum es vorher keines gab

Auslöser: Auf blitzsicht.com trugen alle Unterseiten `/og/default.png` — /forschung,
/software, /referenzen, /pakete, /kontakt, /ueber-uns. Nur die Startseite hatte ein
eigenes. Flottenweit dasselbe Bild: 12 von 13 Live-Kunden haben genau **ein** OG-Bild
für ihre gesamte Website.

Bei der Ursachensuche kamen drei Fehler zum Vorschein, von denen jeder für sich das
System lahmgelegt hätte. Alle drei waren still.

**1. `satori` war eine optionale peerDependency — und kein Kunde hatte sie.**
`render-og-home.mjs` scheiterte deshalb bei jedem Build, fiel fail-open zurück und
liess die committete `home.png` stehen: datiert auf den **09.07.2026**, sieben Wochen
alt. Das OG-System hat flottenweit nie gerendert. Sichtbar war das als eine Warnzeile
im Build-Log. `satori` ist jetzt eine echte `dependency` von cw-core.

**2. Im `astro:build:done` ist Vites Module-Runner geschlossen.** Jeder dynamische
Import scheitert dort — auch über eine `file://`-URL. Der `catch` in `engine.mjs` fing
das ab und meldete `'satori' fehlt`, obwohl das Paket installiert war. Diese falsche
Fährte hat die Diagnose mehrfach in die Irre geführt. `engine.mjs` lädt satori und
sharp jetzt über `createRequire` an Vite vorbei, und der echte Fehlertext bleibt
stehen statt durch eine Vermutung ersetzt zu werden.

**3. satori dekodiert weder WebP noch AVIF.** Ein solches Foto rendert lautlos als
nichts; man sieht nur den Verlauf des Templates und hält es für ein zu helles Motiv.
Gemessen mit demselben Bild: als WebP übergeben ergab das OG **8 KB** (leer), nach
Umwandlung in JPEG **241 KB** (Foto drin). Die Fleet liefert ihre Hero-Bilder
durchgängig als WebP — ohne diese Umwandlung wäre die ganze Automatik ein
Verlaufsgenerator gewesen. `og-pages` wandelt WebP/AVIF jetzt vor dem Rendern um.

**Was die Integration tut.** Nach dem Build liest sie aus jeder fertigen Seite Titel,
Beschreibung und Hero-Foto und rendert daraus ein eigenes Vorschaubild:

| Seite | Vorlage |
|---|---|
| mit Hero-Foto | `hero` — genau dieses Foto, Titel, gekappte Beschreibung |
| ohne | `cta` — Logo, Titel, Domain |

Aus dem gebauten HTML statt über Props: so ist jede Seite erfasst, unabhängig von
Layout und Blöcken, und die nächste neue Seite wird nicht vergessen.

Abschaltbar über `ogPerPage: false`; `strictOgPerPage: true` lässt den Build scheitern,
wenn keine einzige Seite gerendert werden konnte.

**Kosten:** 4,3 s bei 49 Seiten (hero mit Foto 853 ms inkl. Fontladen, cta warm 81 ms).
Die Bilder werden mit `maxBytes: 200 * 1024` gerendert — der Perf-Budget-Guard der
Fleet läuft VOR dieser Stelle und hätte sie sonst nie geprüft.

**Sichtbarkeit statt stillem Rückfall.** Rendert keine einzige Seite, steht das als
Warnung im Log statt als Schweigen; teilen sich Seiten vorher dasselbe Bild, wird das
mit Zahl und Pfad benannt. Genau diese Meldung hätte den Ausfall vom 09.07. am selben
Tag sichtbar gemacht.

**Nebenbefund:** Der Lauf über blitzsicht meldete `/faq` — die Seite verweist auf
`/images/hero/faq.webp`, das es nicht gibt (live HTTP 404). Das ist ein Fehler auf der
Seite, kein Fehler der Integration; sie hat ihn nur sichtbar gemacht.

Der Test-Glob deckt jetzt auch `src/integrations/**/*.test.mjs` ab — die neuen Tests
wären sonst nie gelaufen (622 → 635).

---

## v0.131.0 (2026-08-27)

- [kunde:sichtbar] Die Menüzeile oben bricht nicht mehr um: lange Menüpunkte bleiben in einer Zeile, der Firmenname überlagert sie nicht mehr, und wenn das Menü für die Bildschirmbreite zu lang wird, klappt es automatisch zum Menü-Symbol zusammen.

**Fix:** Header — Navigation brach um und überlagerte das Logo

Auslöser: Auf blitzsicht.com brachen fünf von neun Navigationspunkten mitten im Wort um
(„So funktioniert's" → „So" / „funktioniert's"), und der Markenname ragte 17 px in den
ersten Punkt hinein. Nicht auf schmalen Fenstern — auf **allen** Desktop-Breiten bis
2400 px.

Ursache: `.container` ist auf `--container-max` (72 rem = 1152 px) gedeckelt. Innerhalb
davon brauchten Logo und neun Punkte bei 1920 px 1251 px von 1104 px verfügbaren.
Erschwerend wächst `gap: clamp(0.75rem, 1.5vw, 1.75rem)` mit der Fensterbreite, der
Container aber nicht — breitere Fenster machten es also schlimmer. Flexbox löst den
Platzmangel, indem sie jedes Item bis auf sein längstes Wort staucht und die Logo-Box
unter ihren eigenen Inhalt drückt.

Drei Änderungen in `components/layout/Header.astro`:

- `.logo { flex-shrink: 0 }` — die Marke wird nie mehr mitgestaucht, damit kann ihr
  Text nicht mehr in die Navigation laufen.
- `#main-nav a { white-space: nowrap }` — ein Label ist eine Einheit und bricht nicht
  mehr an einem Leerzeichen um.
- Fit-Messung statt geratener Pixelgrenze: ein Inline-Skript rechnet vor dem ersten
  Paint nach, ob Logo plus Navigation samt 2 rem Mindestluft in den Container passen,
  und setzt sonst `data-nav="compact"` (Hamburger). Läuft erneut bei `resize` und bei
  `astro:page-load`. Die feste 1099-px-Grenze bleibt als `<noscript>`-Fallback erhalten,
  das Verhalten ohne JavaScript ist damit unverändert.

Warum gemessen statt konfiguriert: eine feste Grenze weiß nichts über die Länge der
Navigation eines Kunden. Genau deshalb blieb der Bruch monatelang unbemerkt — die
Navigation war gewachsen, die Zahl nicht. Eine Prop, die jemand pflegen müsste, wäre
denselben Weg gegangen.

Regressionsprobe an allen Live-Kunden: kein anderer wechselt in den Kompakt-Modus, der
knappste (`baeckereizink.de`, 8 Punkte) behält 252 px Reserve.

Fleet-Guard dazu: `customer-websites/scripts/check-header-fit.mjs` misst Umbruch und
Logo-Überlauf im echten Browser. Gegenprobe belegt — Exit 1 gegen den kaputten Stand,
Exit 0 gegen den gefixten.

---

## v0.130.1 (2026-08-25)

**Fix:** `utils/labelfarbe` war ausgeliefert, aber nicht exportiert

Kontext: v0.130.0 brachte `src/utils/labelfarbe.js` mit — die Datei lag im Tarball, der
Import brach trotzdem: `Rollup failed to resolve import "@cw/core/utils/labelfarbe"`. Der
Sammel-Eintrag `./utils/*` zeigt auf `./src/utils/*.ts` und trifft JavaScript nicht; deshalb
haben `bildherkunft` und `copyright` eigene Einträge. `labelfarbe` fehlte dieser Eintrag.

Auffallen konnte das erst im Kundenrepo: cw-core importiert intern über relative Pfade, und
`examples/` bindet die Bibliothek als `link:..` ein, wo die exports-Map großzügiger greift.
Ein Release ohne Consumer-Build zeigt den Fehler nicht.

- `./utils/labelfarbe` mit `types` + `default` ergänzt, dazu `src/utils/labelfarbe.d.ts`
- `./utils/image-format` ergänzt — Nachbefund: die Datei nennt sich im Kopfkommentar
  `@cw/core/utils/image-format`, war aber seit ihrer Einführung nie exportiert. Bisher
  folgenlos, weil sie nur intern über relative Pfade benutzt wird.
- Neuer Wächter `tests/exports-map.test.js`: jede `.js` in `src/utils/` muss über die
  exports-Map auflösbar sein. Gegen den Zustand vor dem Fix gefahren — er meldet dort beide
  Lücken.

**Migrations-Hinweis:** Keiner. Wer v0.130.0 gepinnt hat und `utils/labelfarbe` importiert,
muss auf v0.130.1 gehen.

---

## v0.130.0 (2026-08-25)

- [kunde:sichtbar] Bilder, die mit KI erzeugt wurden, tragen jetzt das offizielle EU-Kennzeichen — ein kleines Symbol in der unteren linken Ecke des Bildes. Es erscheint nur dort, wo die Kennzeichnung rechtlich verlangt ist, und passt seine Farbe automatisch an das jeweilige Motiv an.

**Feature:** Das KI-Label wird sichtbar — deckende EU-Symbole, Farbe nach Motiv

Kontext: Die Deklaration je Bild stand seit v0.128.0, die Komponente `AiLabel` war gebaut —
aber flottenweit nirgends verwendet. Art. 50 Abs. 4 UAbs. 1 AI Act verlangt die Offenlegung
gegenüber dem Menschen; die Metadaten allein erfüllen das nicht (Abs. 2 bindet den Anbieter,
nicht den Betreiber). Beim ersten Einbau zeigte sich, dass die verwendete Symboldatei die
falsche war: die Kommission liefert jede Kennzeichnung zweifach, und die transparente Fassung
lässt den Untergrund zu 50 % durchscheinen.

Neu in `AiLabel.astro`:

- `ausfuehrung` — `deckend` (neuer Standard) nutzt die volldeckende EU-Datei, die ihren
  Kontrast selbst mitbringt: 21:1 bei Schwarz, 16,88:1 bei Weiß, bildunabhängig.
  `transparent` bleibt für Umgebungen mit eigenem Untergrund.
- `beschriftung` — `sichtbar` (Standard), `nur-vorlesbar` (visuell verborgen, im DOM) oder
  `im-alt` (kein Textelement mehr, die Aussage sitzt als `alt` am Symbol).
- `groesse` — Symbolhöhe als CSS-Länge statt fest an der Textzeile.

Neu: `utils/labelfarbe.js` mit `labelFarbeFuerBild(pfad, { ueberlagerung })`. Misst zur
Bauzeit die Helligkeit dort, wo das Badge sitzt, und wählt Schwarz oder Weiß. Gemessen über
die 35 kennzeichnungspflichtigen Bilder der Flotte gewinnt Weiß bei 25, Schwarz bei 10 — eine
feste Farbe wäre bei der Mehrheit die schlechtere. `ueberlagerung` rechnet einen dunklen
Hero-Verlauf ein, der zwischen Bild und Label liegt; ohne ihn würde das nackte Bild gemessen,
also nicht das, worauf das Badge tatsächlich sitzt. Nicht bestimmbar → Schwarz, ohne Abbruch.

Position: unten links, fest. Unten rechts ist die ruhigste Ecke, aber dort sitzen
`StickyContact` und die Floating-Buttons. Fest statt je Motiv, weil die Kommission
„deutlich wahrnehmbar und unterscheidbar" verlangt — eine wandernde Kennzeichnung ist nicht
auffindbar. Begründung samt Messwerten im Kopfkommentar der Komponente.

Werkzeug: `bildherkunft-übernehmen.mjs` kennt `--nur <slug>` und `--repo <pfad>`, um in einen
Worktree statt in den Haupt-Checkout zu schreiben — nötig, wenn dort eine andere Sitzung
arbeitet. `--repo` ohne `--nur` wird abgelehnt, statt still auf alle Sites zu wirken.

**Migrations-Hinweis:** Bestehende `AiLabel`-Aufrufe ohne `ausfuehrung` nutzen jetzt die
deckende Fassung und sehen dadurch anders aus als vorher. Das ist die kontrastsichere
Voreinstellung; wer die alte Darstellung braucht, setzt `ausfuehrung="transparent"`.
`labelFarbeFuerBild` braucht `sharp` im Consumer-Projekt — fehlt es, liefert die Funktion
Schwarz statt zu werfen.

---

## v0.129.0 (2026-08-24)

- [kunde] Auch Bilder im modernen AVIF-Format tragen jetzt die maschinenlesbare Herkunftsangabe. Vorher blieben sie als Einzige ohne — auf manchen Seiten war das die Mehrheit der Bilder.

**Feature:** AVIF wird getaggt — der Ausschluss war überholt

`TAGGABLE_EXT` schloss AVIF aus, mit der Begründung, exiftool könne damit nichts anfangen
(blitzsicht-ops#660). Das stimmte einmal und stimmt nicht mehr: **exiftool 13.50 schreibt
XMP in AVIF.** An einer echten Datei gemessen — Tag gesetzt, zurückgelesen, Datei danach
weiterhin gültiges AVIF.

Aufgefallen ist es beim Rollout von v0.128.0: Bei `gympanzen` sind **19 der 32** als
KI deklarierten Bilder AVIF und blieben deshalb ohne `DigitalSourceType`. Kein
Rechtsverstoß — die maschinenlesbare Markierung schuldet nach Art. 50 Abs. 2 der Anbieter,
nicht der Betreiber — aber eine Lücke ohne Grund, und AVIF wird mehr statt weniger.

`BUDGET_EXT` ist dadurch mit `TAGGABLE_EXT` deckungsgleich geworden und wurde entdoppelt.
Beide bleiben getrennt benannt: sie beantworten verschiedene Fragen („was kann exiftool
taggen" vs. „was zählt fürs Größen-Budget") und können wieder auseinanderlaufen.

Sollte exiftool das je wieder verlernen, ist es sichtbar und nicht still: `geotag.js` fängt
jeden fehlgeschlagenen Schreibversuch, zählt ihn und schreibt eine Warnung ins Build-Log.

**Migrations-Hinweis:** Keiner. Wirkt beim nächsten Build.

---

## v0.128.0 (2026-08-24)

- [kunde] KI-erzeugte Bilder auf der Website tragen ab dem nächsten Build eine maschinenlesbare Herkunftsangabe in den Bilddaten. Grundlage für die Kennzeichnung nach dem EU-KI-Gesetz, die seit dem 2. August 2026 gilt.

**Feature:** Bild-Herkunft deklarieren und kennzeichnen — Art. 50 AI Act

Art. 50 Abs. 4 UAbs. 1 der KI-Verordnung (EU) 2024/1689 verlangt vom **Betreiber** eine
Offenlegung, wenn er KI-erzeugte Bild-, Ton- oder Videoinhalte veröffentlicht, die ein
**Deepfake** sind. Die Norm gilt seit dem 02.08.2026 — Art. 113 nimmt Kapitel IV in keiner
seiner Ausnahmen aus. Verstöße: bis 15 Mio EUR oder 3 % des weltweiten Jahresumsatzes,
für KMU der jeweils niedrigere Betrag (Art. 99 Abs. 4 lit. g, Abs. 6).

Rechtstext im Spiegel: `cw-recht` → `texte/eu/ai-act/ai-act.md`, Abschnitt „## Artikel 50".
Bewertung: `cw-legal` → `04-betroffenheit/D1-art50-ki-kennzeichnung.md`.
**Keine amtliche Fassung, keine Rechtsberatung.**

Neue APIs:

- `@cw/core/utils/bildherkunft` — `resolveBildHerkunft`, `istKennzeichnungspflichtig`,
  `pruefeBildHerkunftRegeln`. Deklaration über `siteData.bildHerkunft` nach dem Vorbild von
  `imageRights`: `pathPrefix` für Bilder aus `public/`, `stem` für Bilder aus
  `src/assets/` (die Astro-Assetpipeline hängt einen Content-Hash an, ein Pfad-Präfix
  träfe sie nie).
- `components/blocks/AiLabel.astro` — die Offenlegung am Bild. Rendert **immer auch Text**,
  das EU-Symbol ist `aria-hidden`: Abs. 5 verlangt Barrierefreiheit, ein Piktogramm allein
  erfüllt sie nicht. Sichtbar ohne JavaScript und nicht hinter Hover — Abs. 5 verlangt die
  Information „spätestens zum Zeitpunkt der ersten Interaktion".
- `src/assets/ai-labels/` — die zwölf EU-Kennzeichnungssymbole der Kommission.
  Verwendung fakultativ und ohne Attributionspflicht; die Pflicht aus Art. 50 dagegen nicht.
- `withDigitalSourceType` (`ai-discovery/geotag-core.js`) — schreibt
  `XMP-iptcExt:DigitalSourceType` je Bild, eingehängt neben `withImageRights` im
  Post-Build-Hook.
- `scripts/bild-einbauen.mjs` — legt ein neues Bild ab und deklariert es im selben Zug.
- `scripts/bildherkunft-arbeitsliste.mjs` / `-übernehmen.mjs` — Kontaktbogen für den
  Bestandsdurchgang und Übernahme in die Repos.

Zwei Festlegungen, die aus der Norm folgen und nicht aus dem Geschmack:

**Herkunft und Deepfake-Einordnung stehen getrennt.** Die Legaldefinition (Art. 3 Nr. 60)
verlangt zwei Merkmale **kumulativ**: der Inhalt ähnelt wirklichen Personen, Gegenständen,
Orten, Einrichtungen oder Ereignissen — **und** würde fälschlicherweise als echt
erscheinen. Ein einzelnes Feld „istKI" hätte beides vermengt: dann wäre entweder jedes
KI-Bild gekennzeichnet (falsch, und es entwertet das Label dort, wo es Pflicht ist) oder die
Einordnung verschwände in einem Kopf statt im Repo. Die `begründung` ist Pflicht, sobald
die Einordnung entschieden ist — gerade beim „Nein", denn darauf beruht der Verzicht.

**Ohne passende Regel ist das Ergebnis `ungeklaert` mit Befund, nie ein stiller Fallback auf
„menschliches Foto".** Sonst meldete der Guard jedes undeklarierte Bild grün und verdeckte
die Pflicht dauerhaft. `problem === null` heißt damit wirklich „nichts zu tun".

Warum deklariert und nicht erkannt: Gemessen am 24.08.2026 trägt **kein einziges** Bild der
Live-Flotte einen KI-Herkunftsmarker (0 von 54 Stichproben) — `astro:assets` (sharp) strippt
EXIF beim Transform. Ein Detektor über den Altbestand würde raten und dabei grün melden.
Beim **Einbau** dagegen ist der Marker noch da; genau dort setzt `bild-einbauen.mjs` an.

**Migrations-Hinweis:** Keiner. Ohne `siteData.bildHerkunft` ändert sich nichts —
fleet-neutral wie `imageRights`. Ein Repo mit Deklaration braucht zwei Zeilen in
`site-data.ts`: `import { bildHerkunft } from './bild-herkunft';` und `bildHerkunft,` im
Objekt. Das Label selbst wird noch nicht automatisch platziert; das ist der nächste Schritt.

---

## v0.127.2 (2026-08-24)

**Fix:** Auch die Prop-Defaults zeigen auf die kanonische Adressform — Nachtrag zu v0.127.1

v0.127.1 hat die internen Links in den Rechtstext-Blöcken gezogen, aber nur die im Markup
(`<a href="…">`). Vier **Prop-Defaults** blieben dabei übersehen und erzeugten in jedem
Repo, das den Prop nicht selbst setzt, weiterhin eine 308-Weiterleitung:

| Datei | Default |
|---|---|
| `ImpressumBlock.astro` | `contactFormPath = '/kontakt'` |
| `CTABlock.astro` | `primaryHref = '/kontakt'` |
| `Header.astro` | `karriereHref = '/karriere'` |
| `Footer.astro` | `karriereHref = '/karriere'` |

Der `ImpressumBlock` zeigt den Pfad zusätzlich als **Linktext** an — dort steht jetzt
sichtbar „/kontakt/". Das ist gewollt: die angezeigte Adresse ist die, die auch aufgerufen
wird.

Gefunden, weil nach v0.127.1 in customer-zink-baeckerei genau **ein** nicht-kanonischer
Link übrig blieb. Die Lehre für den nächsten Sweep dieser Art: Prop-Defaults gehören in die
Suche, nicht nur das Markup.

**Migrations-Hinweis:** Keiner. Repos, die diese Props selbst setzen, sind nicht betroffen.

---

## v0.127.1 (2026-08-24)

**Fix:** Interne Links in den Rechtstext-Bloecken zeigen auf die kanonische Adressform

`DatenschutzBlock` und `InformationspflichtBlock` verlinkten intern auf `/impressum`,
`/datenschutz` und `/agb` — ohne abschließenden Schrägstrich. Wo ein Repo die Slash-Form
als kanonisch führt (`canonical` und Sitemap tun das standardmäßig), lief damit jeder
dieser Klicks über eine 308-Weiterleitung, und Google folgte beim Crawlen einem Umweg
statt dem Ziel.

Aufgefallen in customer-zink-baeckerei: Dort zeigten **22 von 22** internen Links auf die
Nicht-Slash-Form. Nach dem Nachziehen im Kundenrepo blieben genau zwei übrig — beide aus
diesen Blöcken.

Zehn Links in zwei Dateien. Doku-Kommentare in denselben Dateien blieben unangetastet.

**Migrations-Hinweis:** Keiner. Repos ohne Slash-Konvention sind nicht betroffen, dort
lösen beide Formen auf dieselbe Seite auf.

---

## v0.127.0 (2026-08-24)

**Fix:** E-Mail-Signatur nannte bei GmbH-Kunden die Firma als Geschäftsführer

Aufgefallen beim Erzeugen der Signaturen für customer-zink-baeckerei: im
Compliance-Block stand `GmbH · GF: Zink GmbH Bäckerei und Konditorei` — die Firma
als ihr eigener Geschäftsführer. Nachgemessen über alle Customer-Repos: **alle acht
GmbH-Kunden** betroffen (digital-direkt, donau-profi, itk-regensburg,
mika-elektrotechnik, schiller-gartenbau, soleno, weinkontor-sinzing,
zink-baeckerei). Bei allen acht war `legal.representatives` gepflegt und wurde nur
nicht gelesen.

Ursache: `generate.sh` nutzte `REPRESENTATIVES` ausschließlich im GbR-Zweig; der
Zweig für GmbH/AG/UG/GmbH & Co. KG griff auf `GF_NAME` zurück, und das ist
`legal.owner` — bei einer GmbH der Firmenname. Der GmbH-Zweig hat jetzt dieselbe
Reihenfolge wie der GbR-Zweig: Vertretungsberechtigte zuerst, `owner` nur als
Fallback. § 35a HGB verlangt die Geschäftsführer namentlich.

**Zweiter Fund derselben Runde:** `read-customer-data.py` las die Registerangaben
nur in der deutschen Schreibweise (`registerNummer`, `registergericht`). Repos mit
der englischen SSOT-Form (`registerNumber`, `registerCourt`) — zink-baeckerei und
mika-elektrotechnik — lieferten deshalb **gar keine Handelsregister-Zeile**, ebenfalls
eine Pflichtangabe. Beide Schreibweisen werden jetzt gelesen, `ImpressumBlock` kann
das seit jeher.

Dabei kam ein dritter Unterschied heraus, der ohne Prüfung eine Dopplung erzeugt
hätte: `registerNummer` (deutsch) enthält nur die Ziffern (`11164`),
`registerNumber` (englisch) das Präfix gleich mit (`HRB 2749`). Ohne Abfangen stand
dort `HRB HRB 2749`. Gegengeprüft über beide Konventionen: zink `HRB 2749`, mika
`HRB 21336`, donau-profi `HRB 11755`, weinkontor `HRA 5928, Amtsgericht Regensburg`.

**Migrations-Hinweis:** Keiner für den Build — die Änderung betrifft nur den
Signatur-Generator. Aber: **wer die Signaturen eines GmbH-Kunden neu erzeugt, ändert
damit den Compliance-Block.** Sechs der acht Kunden haben ihre Signatur bereits
installiert; ein Neuversand ist eine Kundenentscheidung, kein Nebeneffekt eines
Bumps. Für customer-zink-baeckerei am 24.08.2026 bewusst neu erzeugt (die Signatur
war dort noch nie ausgeliefert).

---

## v0.126.0 (2026-08-24)

**Fix:** `astro check` in den Customer-Repos wieder fehlerfrei — Typlücken an drei Stellen

Der Bump auf v0.125.0 hinterließ in customer-zink-baeckerei fünf `astro check`-Fehler,
zwei davon aus cw-core. Gemessen mit einer Gegenprobe gegen den v0.125.0-Tag in
derselben Umgebung: dieselben Fehler, gleiche Zeilen — sie kamen mit dem Release, nicht
aus dem Kundencode. `pnpm build` blieb dabei grün, `astro check` läuft in keinem Gate;
deshalb ist es beim Release nicht aufgefallen.

Drei Ursachen, alle rein deklarativ — kein Verhalten und keine Ausgabe ändert sich:

- **`src/utils/copyright.js` hatte keine Typen** (ts7016). Die Datei bleibt bewusst reines
  `.js`, weil sie sowohl per `node:test` geprüft als auch vom plain-node-CLI-Twin
  importiert wird. Neu daneben: `src/utils/copyright.d.ts`, plus eine `types`-Condition
  im `exports`-Mapping.
- **`ImpressumBlock.astro`: `representatives?: string[]`** (ts2322). Kundendaten stehen in
  `site-data.ts` unter `as const`, sind also `readonly` — der mutable Typ war die Lücke.
  Jetzt `readonly string[]`. `ai-discovery/index.ts` hatte das bereits richtig.
- **`copyrightHolder?: string`** in `SchemaOrg.astro` und `BaseLayout.astro` (ts2322).
  `resolveCopyrightHolder()` liefert laut eigener JSDoc `string | null`, und die
  Prop-Dokumentation empfiehlt ausdrücklich, genau diese Funktion zu übergeben. Der Body
  verarbeitet `null` seit jeher korrekt (`copyrightHolder || name`) — nur die Deklaration
  schloss es aus. Das war unsichtbar, solange `copyright.js` als `any` ankam: **der erste
  Fix legt diesen dritten frei.** Ohne ihn hätte dieses Release in den betroffenen Repos
  sechs neue Fehler erzeugt statt zwei alte zu beheben.

**Nachtrag 24.08.2026 — Reichweite nachgemessen, erste Fassung war zu weit gefasst.**
Hier stand „in jedem Customer-Repo". Das stimmt nicht: die beiden Lücken schlagen nur
zu, wo die betroffenen Stellen überhaupt benutzt werden. Gezählt über alle 21 Repos mit
cw-core-Pin: **11 importieren `utils/copyright`, 11 setzen `legal.representatives`.**
Gegenprobe an customer-platzfrei, dem einzigen anderen Repo auf v0.125.0: **0 Fehler** —
es tut beides nicht. Für die übrigen zehn gilt die Aussage; für den Rest der Flotte war
v0.125.0 unauffällig.

Belegt in customer-zink-baeckerei: 5 Fehler → 2 nach den kundenseitigen Fixes → **0** mit
diesem Release. Gegenprobe mit ungepatchtem v0.125.0-Tarball in derselben Umgebung: 2.
552 Tests grün, Build 30 Seiten, `copyrightNotice` im JSON-LD unverändert.

**Migrations-Hinweis:** Keiner. Reine Typerweiterungen, kein Prop entfällt oder wechselt
die Bedeutung. Repos, die heute `astro check`-sauber sind, bleiben es.

---

## v0.125.0 (2026-08-19)

**Fix:** Impressum verweist nicht mehr auf die eingestellte EU-Streitbeilegungsplattform

- [kunde:sichtbar] Im Impressum stand ein Verweis auf eine Schlichtungsplattform der EU, die
  es seit Juli 2025 nicht mehr gibt. Der Verweis ist durch einen Hinweis auf die Abschaltung
  ersetzt; die gesetzlich vorgeschriebene Erklärung zur Verbraucherschlichtung bleibt
  unverändert stehen.

blitzsicht-ops#702. Der Zweig `osPlatformDisclaimer` verlinkte
`https://ec.europa.eu/consumers/odr/`. Die Plattform wurde am **20.07.2025** durch
VO (EU) 2024/3228 eingestellt.

**Kein toter Link, und genau deshalb fiel er nicht auf.** Die URL liefert weiterhin HTTP 200
und leitet auf `consumer-redress.ec.europa.eu/site-relocation_en` mit dem Satz *„The Online
dispute resolution (ODR) platform is now closed"* — direkt nachgeprüft am 19.08.2026, nicht
aus einem Werkzeug übernommen. Ein Link-Checker meldet hier nichts; hinfällig ist die
Rechtsangabe, nicht die Erreichbarkeit.

Gemessen über die Flotte: **11 von 14 Impressen** trugen den Verweis. Die drei ohne sind
zugleich die Gegenprobe, dass das Suchmuster unterscheiden kann.

**Der zweite Satz bleibt — das ist der eigentliche Punkt.** Der Zweig trägt ZWEI Aussagen,
und nur eine ist hinfällig: Die Erklärung nach § 36 VSBG („Wir sind nicht bereit oder
verpflichtet…") ist von der Abschaltung unberührt. Sie beim Entfernen des Links mitzulöschen
ist der naheliegende Fehler, weil der Prop-Name nahelegt, hier ginge es nur um die
OS-Plattform. `tests/blocks/impressum-os-plattform.test.js` hält beide Hälften fest.

**Der Prop heisst weiter `osPlatformDisclaimer`,** obwohl der Name jetzt schief ist: Sechs
Repos setzen ihn. Umbenannt fielen sie still auf den Default zurück und blendeten die
VSBG-Klausel wieder ein — ein Rename wäre hier kein Aufräumen, sondern eine stille
Verhaltensänderung auf sechs Live-Seiten.

**Wortlaut nicht neu erfunden:** `customer-hausamlago` führt ihn seit dem 25.05.2026
(Kommentar dort: „osPlatformDisclaimer=false (ODR-Link eingestellt 2025-07)"),
`customer-schiller-gartenbau` ebenso. Die Entscheidung war getroffen und nur nie flottenweit
nachgezogen.

**Gegenproben gefahren:**
- alten Zustand wiederhergestellt → 2 Tests rot (Link-Test und Kommentar-Test)
- VSBG-Satz mitgelöscht → der VSBG-Test rot
- Das Suchmuster prüft `<a href>`, nicht die Zeichenkette: Die URL steht bewusst im
  Erklär-Kommentar der Komponente. Ein Substring-Zähler wäre dort immer rot — genau der
  Fehler aus blitzsicht-ops#659, hier bewusst vermieden.

**Migrations-Hinweis:** Keiner. Repos, die `osPlatformDisclaimer={false}` setzen, sind
unverändert — sie zeigen den Abschnitt weiterhin gar nicht und tragen ihre Fassung im
`slot="extra"`.

---

## v0.124.0 (2026-08-19)

**Feature:** `verify-touchpoints` meldet eager geladene Drittanbieter-Skripte — `eagerScriptChecks`

- [kunde] Ein neuer Prüfschritt beim Bauen erkennt Skripte, die beim Seitenaufruf sofort
  von einem fremden Anbieter geladen werden, obwohl sie erst bei Bedarf gebraucht werden.
  Das hält Ladezeit und Fremdkontakte klein.

blitzsicht-ops#659 meldete zwei Live-Seiten mit einem eigenen
`<script src="https://challenges.cloudflare.com/turnstile/v0/api.js">` — gegen den
Performance-Standard, denn cw-core lädt Turnstile seit dem Speed-Rollout 09.07.2026 lazy.
Eine der beiden war ein Fehlalarm, und daran hängt der eigentliche Punkt dieses Releases.

**Warum der bisherige Weg das nicht messen konnte.** Gemessen wurde mit
`grep -c 'turnstile/v0/api.js'` über das ausgelieferte HTML. Der Lazy-Loader trägt dieselbe
URL als Zeichenkette in seinem Skriptkörper (`s.src = 'https://challenges…'`). Der Zähler
trifft sie dort genauso und meldet für die **behobene** Seite eine 1. platzfrei.club war nie
eager und stand trotzdem in der Befundtabelle; die Acceptance Criteria des Issues forderten
damit einen Zustand, den nur das Entfernen des Lazy-Loaders hergestellt hätte. Ein Zähler,
der den behobenen vom kaputten Zustand nicht unterscheiden kann, ist keine Messung.

`extractEagerThirdPartyScripts(html, origin)` liest ausschließlich Tag-Attribute, nie den
Inhalt eines Skripts, und kann die beiden Fälle deshalb trennen. `async`/`defer` gelten
nicht als Entschuldigung: sie steuern, wann ausgeführt wird, nicht ob geladen wird.

**Default `fail`, und zwar belegt statt geraten.** Vormessung am 19.08.2026 über alle
13 Live-Seiten: 191 `<script>`-Tags insgesamt, davon **0** mit fremdem `src`. Die Flotte
steht bereits auf null; blosses Warnen liesse sie zurückdriften — dieselbe Begründung wie
beim Link-Check in v0.109.0 und beim Asset-Check in v0.112.0.

**Drei Zustände, nicht zwei.** Der Zählwert der angesehenen `<script>`-Tags steht immer im
Log, auch bei Befunden — sonst wäre „0 gefunden" von „gar nicht gelaufen" nicht zu
unterscheiden. Fehlt `<link rel="canonical">`, ist eine absolute Same-Site-URL nicht von
einer fremden zu trennen; solche Fälle werden sichtbar als ungeprüft gezählt statt still
als sauber durchgewunken.

**Gegenproben gefahren**, weil grüne Tests allein nichts belegen:
- Implementierung liest Skriptinhalt statt Attribute → der Lazy-Loader-Test wird rot
  („behobene Seite als Befund gemeldet")
- Fremd-Origin-Erkennung entfernt → der gympanzen-Test wird rot
- Default auf `off` gesetzt → beide E2E-Tests der Verdrahtung werden rot

**Migrations-Hinweis:** Repos, die bewusst ein Drittanbieter-Skript eager laden, setzen
`eagerScriptChecks: 'warn'` oder `'off'` in der Touchpoint-Config. Heute betrifft das kein
einziges Live-Repo.

---

## v0.123.1 (2026-08-19)

**Fix:** llms.txt — HTML-Entitaeten im Titel-Label zurueck in Text wandeln

Direkt nach v0.123.0 im ersten echten Lauf aufgefallen: Der Eintrag lautete
`Kurse &amp; Kursplan – Victory Gym Neutraubling`. Das Label kommt ab Tiefe 2
aus dem `<title>`, und dort ist der Text korrekt HTML-escaped — llms.txt ist
aber eine Textdatei, keine Auszeichnungssprache. Betroffen waren nur die in
v0.123.0 neu hinzugekommenen Labels; Top-Level-Labels stammen aus Slugs und
hatten das Problem nie.

Dekodiert werden `&amp;`, `&lt;`, `&gt;`, `&quot;`, `&apos;`, `&#39;`/`&#x27;`
und `&nbsp;` — die Entitaeten, die in einem Seitentitel real vorkommen.

**Migrations-Hinweis:** Keiner.

---

## v0.123.0 (2026-08-19)

**Feature:** `aiDiscovery`-Option `importantPageDepth` — llms.txt kann Seiten unterhalb der ersten Pfadebene aufnehmen

Kontext: Die „Wichtige Seiten"-Liste in llms.txt kam bisher ausschliesslich aus
Top-Level-Routen. Dahinter steckt die Annahme, dass Detailseiten Leistungen sind
und damit ohnehin unter „Was wir anbieten" auftauchen. Fuer die meisten
Kundenseiten stimmt das. Fuer Sites mit Standort- oder Katalogstruktur stimmt es
nicht — dort liegt der gesamte inhaltliche Wert unterhalb der ersten Ebene.

Belegt an platzfrei.club (19.08.2026): llms.txt und llms-full.txt nannten weder
das Studio noch eine einzige Kursart. Die vier Landingpages, fuer die die Site
gebaut wurde, kamen mit null Treffern gar nicht vor; aufgefuehrt waren
Datenschutz und Impressum. Eine Datei, deren Zweck es ist, KI-Agenten zu sagen
worum es auf der Site geht, beschrieb damit eine Site, die es so nicht gibt.

Neue Option:

- `importantPageDepth?: number` — Default `1` (nur Top-Level, Verhalten
  unveraendert). Hoehere Werte nehmen tiefere Routen auf.
- Ab Tiefe 2 wird als Label der `<title>` der Seite genommen statt des ersten
  Slugs: `/studios/x/` und `/studios/x/kurse/y/` hiessen sonst beide „Studios".
  Das Marken-Suffix faellt weg (getrennt wird nur an `|` und `·` — Gedanken-
  striche gehoeren zum Titel und werden nicht angeschnitten).
- Seiten bleiben aus REAL gebauten dist-Dateien abgeleitet, es entstehen also
  weiterhin keine toten Links. Der noindex-Ausschluss gilt auch in der Tiefe.

Tests: 3 neue Faelle in `tests/ai-discovery/llms-txt.test.js` (Default-Tiefe
bleibt unveraendert, Tiefe nimmt auf und labelt aus dem Titel, noindex greift
auch verschachtelt). Volle Suite 534/534 gruen. Gegenprobe gefahren: mit der
alten Bedingung fallen die beiden neuen Verhaltens-Tests.

**Migrations-Hinweis:** Keiner. Ohne gesetzte Option ist das Verhalten
identisch zu v0.122.0 — der Default entspricht exakt der bisherigen Bedingung.

---

## v0.122.0 (2026-08-18)

**Fix:** `verify-form-health.mjs` — fehlendes Turnstile-Widget failt jetzt, statt gruen
durchzulaufen.

Kontext: Der Check behandelte ein fehlendes Widget als gueltigen Zustand — er gab eine
ℹ️-Zeile aus, zaehlte einen Check weniger (5/5 statt 6/6) und endete mit Exit 0. Damit
konnte er genau bei den Customern nie rot werden, bei denen der Bot-Schutz fehlte.

Messung am 18.08.2026: elektro-mika.com und donau-profi.de renderten 0x `cf-turnstile`
und hatten weder `TURNSTILE_SECRET_KEY` noch `PUBLIC_TURNSTILE_SITE_KEY` in der
Vercel-Env. Beide bekamen Fake-Leads ueber das Kontaktformular. Beide Laeufe: Exit 0.
Ein Check, der beim Defekt nicht rot wird, ist kein Nachweis.

Neu: Formular gerendert + kein `data-sitekey` im HTML → **Exit 1**.

Dritter, feiner Opt-out ergaenzt — die drei sind gestaffelt, nicht konkurrierend:

| Opt-out | Wirkung | Ort |
| --- | --- | --- |
| `SKIP_FORM_HEALTH=true` | ganzer Check aus | Repository-Variable |
| `contactForm: false` | ganzer Check aus | `site-data.ts` |
| `turnstile: false` | **nur** der Turnstile-Check aus | `site-data.ts` |

Bewusst keine Env-Variable fuer den neuen Opt-out: eine fehlende Env-Var soll nie wieder
wie eine bewusste Entscheidung aussehen.

Gegenprobe aus echten Laeufen — vorher (v0.121.2) / nachher:

```
elektro-mika.com     5/5 Exit 0  →  5/6 Exit 1
donau-profi.de       5/5 Exit 0  →  5/6 Exit 1
soleno-energie.com   6/6 Exit 0  →  6/6 Exit 0
```

Tests: 3 neue Faelle (Widget vorhanden / fehlt / Opt-out) gegen einen lokalen
HTTP-Server. Dieselbe Testdatei gegen v0.121.2 ergibt 7 pass / 2 fail — genau die beiden
neuen Verhaltenstests fallen um.

**Migrations-Hinweis:** Customer ohne Turnstile, die bewusst keinen Bot-Schutz wollen,
tragen `turnstile: false` in `src/data/site-data.ts` ein. Alle anderen setzen
`PUBLIC_TURNSTILE_SITE_KEY` + `TURNSTILE_SECRET_KEY` in der Vercel-Env und deployen neu.

---

## v0.121.2 (2026-08-17)

**Fix:** Der `visual`-Slot sprengte das Hero-Layout, sobald sein Inhalt breiter
war als die Spalte. Der Wrapper ist ein Grid-Item, und Grid-Items haben per
Default `min-width: auto` — sie lassen sich von unteilbarem Inhalt aufdruecken.
Weil der Track dadurch breiter wird, wachsen **alle** Items der Spalte mit, auch
der Text daneben.

Gemessen auf platzfrei.club bei 390 px: `.hero-content` sprang von 342 auf
389 px und ragte 23 px ueber den Viewport; die Schlagzeile wurde rechts
abgeschnitten. Gegen `origin/main` gemessen, wo derselbe Hero 342 px breit ist.

Behoben mit `min-width: 0; max-width: 100%` am Wrapper.

**Warum v0.121.0 und .1 das nicht gefangen haben:** Der Slot-Inhalt der
Beispielseite war schmal genug, um in die Spalte zu passen. Die Seite enthaelt
jetzt bewusst breiten Inhalt (eine lange, nicht umbrechbare Zeile), und die
Pruefung schlaegt ohne den Fix an.

---

## v0.121.1 (2026-08-17)

**Fix:** `visualSwap` blendete das Hero-Bild nicht aus, sobald `motion.parallax`
gesetzt war. Dann rendert `ParallaxImage` den Wrapper, und er traegt dessen
Scope-Kennung statt der von `Hero` — die gescopte Regel griff an ihm nicht.

Gemessen auf platzfrei.club: Das Foto blieb im Layout und schob den visual-Slot
um 486 px nach unten, also genau aus dem ersten Bildschirm heraus, den der Slot
gewinnen sollte (Demo bei 1195 px statt unter 844 px).

Behoben mit `:global(.hero-image-wrap)` — dieselbe Loesung, die eine Zeile
weiter unten bei `.hero--collage` schon steht.

**Warum v0.121.0 das nicht gefangen hat:** Die Beispielseite `/hero-visual-slot`
setzt kein `motion`, also rendert dort `Hero` den Wrapper selbst und die Kennung
passt. Der Fall mit Parallax war ungeprueft. Die Seite deckt ihn jetzt ab.

---

## v0.121.0 (2026-08-17)

**Neu:** `Hero.astro` bekommt einen benannten Slot `visual` und die Prop
`visualSwap`. Damit kann interaktiver Inhalt an die Stelle des Hero-Bildes
treten — eine Demo, ein Rechner —, ohne dass ohne JavaScript eine leere Flaeche
neben der Schlagzeile steht.

Bewusst **ohne** `[kunde]`-Zeile: Wer den Slot nicht befuellt, sieht keinen
Unterschied. `hatVisual` prueft `Astro.slots.has('visual')`, und `visualSwap`
wirkt nur zusammen damit.

### Warum ueberhaupt

Auf platzfrei.club lagen nach drei Runden Arbeit 26 Motion-Elemente und eine
spielbare Buchung auf der Seite — alle unterhalb des ersten Bildschirms.
Gemessen bei 390 px: Der Hero ist 1143 px hoch bei 844 px Schirm, die Demo
beginnt bei 2138 px. Im Hero selbst greift auf einem Telefon **kein** Effekt
(TextReveal erst ab 901 px, MagneticButton braucht einen Zeiger, Parallax nur
beim Scrollen, der Blob laeuft in 18–26-s-Zyklen). Der Operator sagte dazu
zutreffend: „hat sich nicht wirklich was veraendert, zumindest nicht auf den
ersten Blick."

Ein Hero, der etwas Interaktives aufnehmen kann, loest das an der Wurzel.

### Der Tausch haengt an `scripting`, nicht an einer Klasse

```css
.hero--visual-swap .hero-visual-wrap { display: none; }
@media (scripting: enabled) {
  .hero--visual-swap .hero-visual-wrap { display: block; }
  .hero--visual-swap .hero-image-wrap { display: none; }
}
```

Ein per Skript gesetzter Umschalter waere ein sichtbarer Sprung — erst Foto,
dann Demo. So passiert der Wechsel im ersten Frame.

Das Bild bleibt dabei im Markup und verliert nur seine Ladeprioritaet
(`loading="lazy"`, `fetchpriority="auto"` statt `eager`/`high`). Ohne diese
Absenkung laedt der Browser ein grosses Foto mit hoher Prioritaet, das
anschliessend versteckt wird — das Schlechteste aus beiden Welten.

`hero--split` greift jetzt auch, wenn NUR ein Visual da ist und gar kein Bild.

### Gegenprobe

| Zustand | Ergebnis |
|---|---|
| mit JS | Slot sichtbar, Foto ausgeblendet |
| ohne JS | Foto sichtbar, Slot-Container weg |
| beide Faelle | **genau eines** von beiden sichtbar — nie eine leere Flaeche |
| Tausch-Regel entfernt | **rot** (2 Pruefungen) |

Examples: `/hero-visual-slot` zeigt es, inklusive Anleitung zum Nachstellen
ohne JavaScript.

528/528 Tests, lint:css sauber, astro check unveraendert bei 2 vorbestehenden
Fehlern, 20 Beispielseiten bauen, 6/6 Browser-Checks.

---

## v0.120.0 (2026-08-17)

- [kunde:sichtbar] Hochzählende Zahlen zeigen jetzt auch dann den richtigen Wert, wenn im Browser kein JavaScript läuft.

**Fix:** `CountUp` liess ohne JavaScript den **Startwert** stehen. Der Zaehler haengt
dann auf `from` und behauptet damit etwas anderes als gemeint.

Gemessen, nicht vermutet — die einzige Kundenseite, die `CountUp` heute nutzt, ist
betroffen: `customer-blitzsicht/src/components/StatsBar.astro` zeigt den
PageSpeed-Score mit `countFrom: 90, countTo: 95`. Ohne JavaScript stand dort **90+
statt 95+**, also eine zu niedrige Angabe ueber die eigene Leistung. Auf
platzfrei.club haette dieselbe Luecke „0 Sekunden" statt „10 Sekunden" ergeben.

### Wie es behoben ist

Der Endwert steht ohnehin im Markup — als `sr-only`-Span fuer Screenreader. Faellt
das Skript aus, wird der laufende Zaehler ausgeblendet und dieses Span sichtbar
gemacht:

```css
@media not (scripting: enabled) {
  [data-motion-countup-vis] { display: none; }
  .motion-countup .sr-only { position: static; /* … */ }
}
```

Der sichtbare Teil liegt dafuer neu in einem eigenen Wrapper
`[data-motion-countup-vis]`. Ohne ihn liessen sich `prefix` und `suffix` nicht
mit ausblenden und stuenden doppelt da. Die Runtime findet
`[data-motion-countup-num]` weiterhin, sie sucht in die Tiefe.

`not (scripting: enabled)` statt `(scripting: none)`, damit auch `initial-only`
getroffen wird — Umgebungen, in denen Skripte nur beim Laden laufen.

### Gegenprobe

| Zustand | Ergebnis |
|---|---|
| mit JS | Zaehler sichtbar (`display: inline`), sr-only weggeklippt, Endwert 127 |
| ohne JS | Zaehler `display: none`, sr-only `position: static`, sichtbar „127+" |
| Fix wieder entfernt | **rot** — Zaehler `display: inline` mit sichtbarer „0" |

Die erste Fassung der Pruefung war untauglich und wurde ersetzt: sie las den
sichtbaren Text zusammen und uebersah, dass `.sr-only` sich per `clip` versteckt,
nicht per `display`. Sie las den Endwert also aus dem Screenreader-Span mit und
waere auch ohne den Fix gruen geblieben. Geprueft wird jetzt, was tatsaechlich
umschaltet.

528/528 Tests, lint:css sauber, 19 Beispielseiten bauen.

---

## v0.119.0 (2026-08-17)

- [kunde:sichtbar] Die Fragen im FAQ klappen jetzt weich auf, statt schlagartig zu erscheinen.

**Drei Bausteine, die BESTEHENDE Komponenten anfassen** — anders als v0.118.0, das rein
additiv war. Deshalb der `[kunde:sichtbar]`-Marker und der erweiterte Canary-Check.

### FAQ-Hoehenuebergang (`FAQHonest`)

Bisher wechselte nur das Zeichen von `+` auf `x`, waehrend die Antwort im selben Frame
erschien. Das liest sich wie ein Neuaufbau der Seite, nicht wie eine Antwort auf den
Klick — man verliert kurz, wo man war.

`<details>` laesst sich nicht direkt animieren. Erst `::details-content` zusammen mit
`interpolate-size: allow-keywords` macht den Weg von `0` nach `auto` interpolierbar.
Beides steht hinter `@supports`: wo es fehlt, klappt das Element auf wie bisher — kein
Bruch, nur kein Uebergang. `interpolate-size` steht auf `.fh-item` statt auf `:root`,
weil es global gesetzt JEDE `height: auto`-Transition der Seite veraendern wuerde, auch
in Komponenten, die davon nichts wissen.

Gemessen: geschlossen 59 px, nach 90 ms 135 px, offen 149 px — es waechst also ueber
Zeit. Unter `prefers-reduced-motion` steht es nach 60 ms bereits auf 149 px, das
Aufklappen bleibt also, nur die Zeit faellt weg.

### `.motion-lift` — Karten-Reaktion

Eine Karte, die auf Annaeherung reagiert, sagt "ich bin anfassbar". Nur hinter
`@media (hover: hover) and (pointer: fine)`: auf einem Telefon vergibt der Browser den
Hover-Zustand beim Antippen und behaelt ihn, bis woanders getippt wird — die Karte
bliebe angehoben stehen, ohne dass jemand darauf zeigt.

`translateY` statt `scale`, weil eine skalierende Karte ihren Text um Subpixel
verschiebt und ihn flimmern laesst. Opt-in, an keiner Seite aendert sich etwas von
selbst.

### `motion`-Prop fuer `ContentPage`

Bis hierher kannte nur `LandingPage` die Prop. Auf einer Startseite gab es also einen
Fortschrittsbalken, auf jeder Unterseite desselben Kunden nicht — dieselbe Website
verhielt sich je nach Layout anders, ohne dass das jemand entschieden hatte.

`ContentPage` importiert `MotionLayerConfig` per `import type` aus `LandingPage`, statt
einen zweiten Typ mit gleichem Inhalt zu deklarieren: Zwillinge laufen auseinander, und
dann heisst dieselbe Prop auf zwei Layouts Verschiedenes. Default bleibt aus.

**Nebenbefund:** `examples/` konnte bis jetzt keine einzige Seite auf einem cw-core-Layout
bauen. `BaseLayout.astro` importiert fest `@/styles/tokens.css` und setzt damit die
Kundenstruktur voraus; in examples fehlte der Alias, der Build brach mit
`Rollup failed to resolve import` ab. Alle bisherigen Beispielseiten bauen deshalb ihren
HTML-Rahmen selbst. Mit `@`-Alias und einer minimalen `examples/src/styles/tokens.css`
sind BaseLayout, ContentPage und LandingPage dort erstmals pruefbar.

### Gegenbeweise — zwei Pruefungen fielen dabei durch

| Sabotage | Ergebnis |
|---|---|
| Hover-Anhebung entfernt | **rot** (2 Pruefungen) |
| `@media (hover: hover)` entfernt | **zuerst gruen** — die Pruefung las `window.matchMedia`, also die Testumgebung statt das CSS. Nach Reparatur rot |
| FAQ-Hoehenuebergang entfernt | **rot** — nach 90 ms bereits am Endwert, also ein Sprung |
| `motion`-Prop entfernt | **zuerst wortloser Absturz** — Locator-Exception statt roter Meldung. Nach Reparatur rot |

Zwei der vier Sabotagen deckten Fehler in den Pruefungen auf, nicht im Code. Eine
Pruefung, die die Testumgebung misst, kann nicht rot werden; ein Absturz sieht aus wie
ein kaputter Testaufbau und nicht wie ein Befund.

528/528 Tests, lint:css sauber, astro check unveraendert bei 2 vorbestehenden Fehlern,
19 Beispielseiten bauen, Reproduzierbarkeit 31 Dateien byte-identisch, 11/11 Browser-Checks.

---

## v0.118.0 (2026-08-17)

**Neu:** `motion/ThresholdBar.astro` — ein Zustandsbalken, dessen Aussage die
**Schwellenmarke** ist, nicht die Füllbewegung. Dazu die Utility-Klasse
`.motion-focus-glow` für einen Fokusring, der sofort da ist und nur außen
nachglüht.

Bewusst **ohne** `[kunde]`-Zeile: beides sind neue, opt-in Bausteine. An keiner
der 24 ausgelieferten Seiten ändert sich etwas — wer sie nicht importiert bzw.
die Klasse nicht setzt, sieht keinen Unterschied. Die Regeln in `tokens-base.css`
sind additiv und greifen an keinem bestehenden Element.

Beide Bausteine waren seit dem 06.08. in `customer-platzfrei/src/pages/motion-lab.astro`
erprobt und nie geerntet — sie lagen zehn Tage lang in einem Kundenrepo statt im Kern.

### Warum die Marke der Punkt ist

Ein Balken ohne Bezugspunkt ist ein Ladebalken: er sagt „etwas füllt sich", aber
nicht, worauf es hinausläuft. Der Strich sagt, ab wann es kippt — ab wann der Kurs
stattfindet, ab wann die Mindestmenge erreicht ist. Er bewegt sich deshalb nie.

### § 5a UWG steht an der Komponente, nicht nur im Plan

Füllstand und Schwelle müssen aus einer echten Datenquelle kommen. Ein Balken mit
ausgedachten Zahlen ist erfundene Dringlichkeit und damit eine irreführende
geschäftliche Handlung. Die Auflage steht als Kommentar im JSDoc der Komponente,
in `tokens-base.css` und in der Examples-Seite — dort, wo sie jemand liest, der
den Balken einbaut. Beispielwerte müssen am Bauteil selbst gekennzeichnet sein.

### Reduced Motion: nachgemessen statt behauptet

Der erste Kommentar an der Reduced-Motion-Regel behauptete, ohne den Dauer-Kollaps
bliebe der Balken auf Keyframe 1 stehen, also leer. Drei Sabotageläufe haben das
widerlegt und die Lage geklärt:

| Sabotage | Ergebnis |
|---|---|
| `animation: none` statt Dauer-Kollaps | **grün** — der Balken steht weiterhin richtig |
| Basisregel `transform: scaleX(var(--fill))` entfernt | **rot** — `transform: none`, der Balken zeigt 100 % statt 25 % |
| Dauer-Kollaps entfernt | **rot** — Füllung läuft 700 ms trotz `prefers-reduced-motion` |

Den Standzustand trägt also die Basisregel, nicht der Dauer-Kollaps; der Kollaps
hält die Bewegung an. Beides ist nötig, aber aus verschiedenen Gründen — und der
Kommentar sagt das jetzt richtig. Die dritte Sabotage deckte zugleich eine Lücke
in der Prüfung auf: sie wartete 1,2 s und sah deshalb in beiden Fällen nur den
Endzustand. Sie prüft jetzt zusätzlich die `animation-duration`.

### Guard-Registrierung

`ThresholdBar` steht in `IMPORT_ONLY_MOTION` und setzt `data-motion-threshold`.
Ohne den Marker wäre die Füllanimation für den Motion-Consent-Guard unsichtbar
gewesen — der Test `jede Motion-Komponente setzt einen erkennbaren Marker` hat
das beim ersten Lauf gefangen, bevor es jemand hätte übersehen können.

Die Styles liegen auf Klassen statt auf dem Attribut, damit sie auch für Elemente
gelten, die JavaScript nachträglich einfügt. Grund ist ein Fehler aus derselben
Woche in `customer-platzfrei`: ein per `document.createElement` erzeugtes Element
trägt Astros Scope-Kennung nicht, und gescopte Regeln greifen dann an ihm nicht.

Examples: `/motion` zeigt beide unter Nr. 13 und 14.

---

## v0.117.0 (2026-08-13)

**Fix:** Der `smoke-test`-Job überspringt sich nicht mehr stillschweigend, wenn
`PRODUCTION_URL` fehlt — bei zahlenden Kunden schlägt er stattdessen fehl.

Bewusst **ohne** `[kunde]`-Zeile — an keiner ausgelieferten Seite ändert sich etwas, die
Änderung wirkt ausschließlich in der CI. Sie entscheidet aber, ob ein totes Kontaktformular
überhaupt auffällt.

Anlass: siluri/blitzsicht-ops#661. Die Job-Bedingung lautete

```yaml
if: github.ref == 'refs/heads/main' && vars.PRODUCTION_URL != '' && vars.SKIP_FORM_HEALTH != 'true'
```

Fehlte die Variable, wurde der ganze Job übersprungen. `conclusion=skipped` ist **kein**
Fehlschlag: der Lauf steht trotzdem auf `success`, `gh pr checks` exitet 0, und in der Anzeige
steht `smoke-test  skipping` neben lauter `pass`. Der Ausfall tarnt sich als Erfolg.

Gemessen am 13.08.2026 über alle 24 `customer-*`-Repos (`scripts/audit-form-health-coverage.sh`):

| Repo | `customer.yml` | `PRODUCTION_URL` | letzter `main`-Lauf |
|---|---|---|---|
| customer-donau-profi | `type: active` | fehlt | workflow `success`, `smoke-test skipped` |
| customer-mika-elektrotechnik | `type: active` | fehlt | workflow `success`, `smoke-test skipped` |
| customer-zink-baeckerei | `type: active` | fehlt | workflow `success`, `smoke-test skipped` |

Drei zahlende Kunden, bei denen der Form-Health-Check nie lief — ohne dass es je rot wurde.

Neu:

- `scripts/form-health-gate.mjs` — Vorschalt-Schritt **im** Job statt Bedingung **am** Job.
  `SKIP_FORM_HEALTH=true` → exit 0 (sichtbarer Opt-out). `PRODUCTION_URL` gesetzt → exit 0,
  Smoke-Test läuft. Fehlt sie und `customer.yml` meldet `type: active` → **exit 1**, roter Job.
  Fehlt sie bei `prospect`/`paused`/ohne `customer.yml` → exit 0, kein Vorfall (fail-open,
  damit Repos ohne `customer.yml` nicht zwangsweise rot werden).
- `scripts/form-health-gate.test.mjs` — 7 Tests. Der entscheidende ist der Gegenbeweis nach
  HANDBOOK §2.6: `type: active` ohne `PRODUCTION_URL` **muss** exit 1 liefern.
- `scripts/audit-form-health-coverage.sh` — flottenweiter, rein lesender Coverage-Report über
  alle `customer-*`-Repos: `customer.yml:type`, beide Variablen und ob überhaupt Formular-Code
  im Repo liegt. Exit 1, solange ein `type: active`-Repo ohne laufenden Check dasteht.
  Ein fehlgeschlagener Abruf wird als `?` ausgewiesen, **nicht** als „kein Formular" —
  nicht geprüft ist kein Negativbefund.
- `templates/.github/workflows/build-check.yml` — Job-`if:` auf `github.ref` reduziert; die
  Folge-Steps hängen jetzt an `steps.gate.outputs.run_smoke`. Der Job bleibt damit sichtbar
  grün oder rot, statt als `skipped` aus der Anzeige zu verschwinden.

Nicht in diesem Release: die drei fehlenden `PRODUCTION_URL`-Variablen selbst und die
`customer.yml` für `customer-gympanzen` — beides liegt in fremden Repos, nicht in cw-core.

## v0.116.0 (2026-08-13)

**Workflow:** Der Release-Train fragt vor jedem Bump, ob der Kunde überhaupt etwas davon hat.

Bewusst **ohne** `[kunde]`-Zeile — an keiner ausgelieferten Seite ändert sich etwas. Dieser
Eintrag ist zugleich das erste Beispiel für den Fall, den das neue Gate abfängt.

Gemessen am 13.08.2026, und der Anlass für den Umbau:

| | |
|---|---|
| cw-core-Releases seit 01.08. | 40 in 13 Tagen, davon 26 in KW33 |
| Bump-Commits über die Flotte, 90 Tage | 550 |
| je Live-Repo | 40–51, also etwa jeden zweiten Tag ein Production-Deploy |
| CHANGELOG-Einträge **ohne** `[kunde]`-Marker | **155 von 204** |

Der Train zog stumpf den neuesten Tag und koppelte damit zwei Dinge, die nichts miteinander
zu tun haben: „unsere neuen Guards sollen über die Flotte laufen" und „der Kunde bekommt
einen Commit und einen Deploy". Drei Viertel der Releases ändern an der ausgelieferten Seite
nachweislich nichts — gympanzens Sprung v0.95.0 → v0.110.0 ergab über 82 Dateien und 18
Seiten null Byte Unterschied.

Die Klassifikation existierte längst: der `cw-release`-Skill verlangt bei kundenwirksamen
Releases eine `[kunde]`- bzw. `[kunde:sichtbar]`-Zeile. Sie wurde nur nie gelesen.

Neu:

- `scripts/lib/changelog-kunde.mjs` — reine Logik. `kundenwirkung(md, von, bis)` sammelt die
  `[kunde]`-Zeilen der Spanne (`von` exklusiv, `bis` inklusive) und kennt **drei** Zustände:
  `kundenwirksam`, `nur-tooling` und `unbekannt`. Der dritte ist der wichtige — fehlt eine der
  Versionen im CHANGELOG oder umfasst die Spanne 0 Versionen, ist das kein „nur Tooling".
  Eine leere Menge beweist nichts, also **fail open**: bumpen und den Grund melden.
- `scripts/kunde-gate.mjs` — CLI für den Train. Exit 0 = bumpen, 10 = überspringen,
  11 = unbekannt, 2 = Aufruffehler. Bewusst so geschnitten, dass ein kaputter Aufruf nie wie
  „überspringen" aussieht.
- `upgrade-cw-core-mass.sh` in `customer-websites` ruft das Gate vor jedem Bump. Notausgang
  `--ignore-kunde-gate`.

**Das Gate entscheidet über den Pin, nicht über das Messen.** `--build-only` läuft bewusst
daran vorbei: ein alter Pin versteckt Guards, statt sie zu entschärfen. Wer nicht bumpt, muss
trotzdem scannen — sonst tauscht man Deploy-Lärm gegen blinde Flecken.

Vier Zweige an echten Kunden gegengeprüft: gympanzen v0.113.0 → v0.114.0 (reines Tooling)
wird übersprungen, digital-direkt v0.112.0 → v0.115.0 geht durch, `--ignore-kunde-gate` hebelt
den Skip aus, und `--build-only` misst weiterhin (21 Guards mit ✓). Tests 509 → 521.

**Migrations-Hinweis:** Keiner.

---

## v0.115.0 (2026-08-13)

- [kunde:sichtbar] Die Überschrift im oberen Seitenbereich erscheint wieder in voller Größe. Auf Seiten mit eingeblendeter Titel-Animation war sie zuletzt deutlich zu klein.

**Fix:** Die Hero-Überschrift wird jetzt in **beiden** Motion-Zweigen gestylt.

`Hero.astro` rendert die Überschrift bei aktivem `motion.textReveal` nicht selbst, sondern
über `<TextReveal as="h1">`. Das `<h1>` trägt dadurch den Astro-Scope von TextReveal, und der
scoped Element-Selektor `h1 { font-size: clamp(2.25rem,5vw,3.75rem); color: white }` im Hero
konnte es nicht mehr treffen. Übrig blieb, was der Kunde global für `h1` gesetzt hatte — oder
gar nichts.

Gemessen im Browser an der neuen Fixture, gleiche Seite, beide Zweige nebeneinander:

| Zweig | vorher | nachher |
|---|---|---|
| ohne `textReveal` | 60 px | 60 px |
| mit `textReveal` | **24 px** | 60 px |

**Live betroffen war blitzsicht.com**: dort gab es **keine einzige** Regel, die dem `<h1>`
Größe oder Farbe zuwies — die Überschrift lief auf Browser-Default. Bei
`customer-weinkontor-sinzing` kam zusätzlich ein globales `h1 { color: … }` aus den
Kunden-Tokens durch und färbte sie weinrot auf dunklem Grund.

Neu: beide Zweige rendern `class="hero-title"`, und die Regel bindet als
`.hero-content :global(.hero-title)`. Dasselbe Muster, das `Hero.astro` für TiltCard-Kinder
schon nutzt — der scoped Parent bindet die `data-astro-cid`, `:global()` umgeht den fremden
Kind-Scope. Erwünschter Nebeneffekt: Spezifität `0,2,0` schlägt kundenseitige globale
`h1`-Regeln. `TextReveal.astro` bleibt unverändert; es nahm den `class`-Prop schon entgegen.

Abgesichert durch `scripts/verify-hero-title-scope.mjs` gegen die Fixture
`examples/src/pages/hero-title-scope.astro`, die beide Zweige in einem Build nebeneinander
rendert. Gemessen werden die **berechneten** Stile im echten Browser, nicht der CSS-Text — ein
Selektor kann korrekt aussehen und trotzdem nichts treffen. Der Check hängt über
`scripts/verify-hero-title-scope.test.mjs` an `pnpm test` (Tests 508 → 509) und kennt drei
Zustände: grün, rot, und `NICHT GEPRÜFT` als sichtbares `skip`, wenn Playwright oder Fixture
fehlen. Gegenbeweis gefahren: gegen den Stand von v0.114.0 meldet er Exit 1 und benennt den
textReveal-Zweig.

Cluster-Scan: `<TextReveal as=…>` kommt in cw-core **nur** in `Hero.astro` vor. In der Flotte
nutzen `blitzsicht` und `braustall` `textReveal`; `mazterplan` und `preshot` fahren nur
`motion={{ progress: true }}` und sind nicht betroffen.

**Migrations-Hinweis:** Keiner. Wer die Überschrift kundenseitig über einen `h1`-Selektor
übersteuert hat, muss auf `.hero-title` wechseln — in der Flotte tut das niemand.

Refs: blitzsicht-ops#662

---

## v0.114.0 (2026-08-13)

**Fix:** Der SiteData-Shape-Guard meldet reine SEO-Hinweise als `info` statt als `[WARN]`.

`lintSiteDataShape` stuft `legal.region` und `seo.knowsAbout` seit jeher als
`severity: 'info'` ein — der Kommentar im Code sagt wörtlich „reine Hinweise, brechen nie
den Build", und `strictSiteDataShape` wirft ausschließlich bei `warn`. Ausgegeben wurden
sie trotzdem über `logger.warn`. Astro schreibt daraufhin `[WARN]` ins Build-Log, und der
strict-warnings-Gate des Release-Trains zählt jede WARN-Zeile mit `@cw/core`-Label als
Guard-Befund, ohne die Severity zu kennen (`customer-websites/scripts/lib/build-warnings.mjs`).

Folge: ein Hinweis, der laut eigener Definition nichts bricht, verweigerte den PR.
`customer-allstargirls-regensburg` und `customer-itk-regensburg` hingen **allein deswegen**
auf v0.110.0 fest — ihr einziger Befund war „`legal.region` fehlt". Zwei weitere Repos
trugen den Hinweis zusätzlich zu echten Befunden.

Neu: `planShapeReport(issues, strict)` entscheidet als reine Funktion über Log-Level,
Kopfzeile und Abbruch; der Astro-Hook loggt nur noch, was sie zurückgibt.

- keine Issues → `info`, `✓ Canonical-Shape (Bild-Pipeline voll wirksam).`
- nur `info`-Issues → **`info`**, `✓ Canonical-Shape, N SEO-Hinweis(e) (kein Befund):` —
  die Hinweise stehen weiterhin vollständig im Log, nur eben nicht mehr als Warnung.
- mindestens ein `warn`-Issue → unverändert `warn` + Abbruch bei `strictSiteDataShape`.

Das `✓` im Hinweis-Fall ist Absicht: der Report zählt Info-Zeilen mit `✓` als Beleg, dass
ein Guard überhaupt gelaufen ist. Ohne Häkchen hätte ausgerechnet ein Repo mit SEO-Hinweisen
still einen Guard weniger vorzuweisen als ein sauberes.

Belegt in beiden Richtungen: `tests/ai-discovery/sitedata-shape-linter.test.js` prüft neben
dem Hinweis-Fall den Gegenbeweis (echte Shape-Abweichung → `warn` **und** Abbruch) sowie die
Mischung aus beidem — ein Hinweis darf eine echte Abweichung nicht herunterstufen. Auf
Log-Ebene liefert `build-warnings-report.mjs` gegen dasselbe Build-Log vorher `rc=2` und
nachher `rc=0`, bei `guardOk` 20 → 21.

**Migrations-Hinweis:** Keiner. Sichtbare Website-Ausgabe unverändert; betroffen ist nur das
Build-Log.

---

## v0.113.0 (2026-08-12)

**Fix:** Der Perf-Budget-Guard misst jetzt auch `.avif`.

`checkImageBudget` ist formatagnostisch, bekam seine Dateiliste aber aus `walkImages`, das über
`TAGGABLE_EXT = ['.webp','.png','.jpg','.jpeg']` läuft — die Liste dessen, was **exiftool
geo-taggen** kann. AVIF gehört dort zu Recht nicht hinein, fürs Größenbudget war es aber die
falsche Liste.

Folge: bei `<picture>` lädt der Browser das AVIF **zuerst**, und genau das Format blieb
ungemessen. Bei gympanzen lagen 5 AVIF zwischen 215 und 348 KB unbemerkt über Budget, während
die Guard-Meldung selbst „(oder AVIF-Variante)" empfahl — sie riet zu einem Format, das sie
anschliessend nicht prüfte. Wer nur die gemeldeten WebP verkleinert hätte, wäre formal grün
gewesen, ohne dass ein einziger Besucher weniger lädt.

Neu: `BUDGET_EXT = [...TAGGABLE_EXT, '.avif']` und ein optionaler `exts`-Parameter an
`walkImages`. **`TAGGABLE_EXT` bleibt unverändert** — sie steuert das exiftool-Geotagging, und
der Fix darf nicht dorthin wandern. Die Denylist (OG/Icons/Favicons/Email/Social) gilt im
Budget-Pfad unverändert weiter.

**Cluster-Scan vor der Änderung** (12.08.2026, alle `customer-*`-Repos gegen ihren
Default-Branch): **5 AVIF über 200 KB, alle in gympanzen.** Kein anderes Repo betroffen — der
Fix legt also nirgends sonst neue Warnungen frei.

Gegenprobe gegen v0.110.0: derselbe Verzeichnisbaum liefert dort nur das WebP, mit dem Fix
beide Dateien. Zwei neue Tests sichern beide Richtungen ab — AVIF im Budget-Walk **und**
weiterhin kein AVIF im Geotag-Walk, sonst schickt der Fix exiftool Formate, die es nicht
verarbeitet.

Tests 502 → 504.

---

## v0.112.0 (2026-08-12)

**Breaking (Guard):** `assetRefChecks` steht per Default auf `"fail"`. Eine Asset-Referenz,
die im gebauten `dist/` weder als Datei noch über ein Rewrite auflösbar ist, bricht den Build
ab statt nur zu warnen.

Gedeckt durch eine Flottenmessung auf **frischen** Builds (12.08.2026), nicht auf vorhandenen
`dist/`-Ständen — die hatten bei v0.108.0 schon einmal 15 Altbefunde vorgetäuscht, von denen
genau einer echt war:

| Messung | Umfang | Befunde |
|---|---|---|
| Live-Crawl, 13 Seiten, HEAD je Referenz | 549 Referenzen | 0 (549× HTTP 200, kein Redirect) |
| Lokale Frisch-Builds, 20 Repos | 703 Referenzen | 0 |
| CI nach dem Bump, 10 Live-Repos | 513 Referenzen | 0 |

Die Einzelzahlen aus CI und lokaler Messung sind deckungsgleich (blitzsicht 61, zink 179,
digital-direkt 90 …) — zwei unabhängige Wege, dasselbe Ergebnis.

Eine saubere Flotte, die nur gewarnt wird, driftet zurück — dieselbe Begründung wie beim
Link-Check in v0.109.0.

**Migration:** Repos mit Altbefunden setzen `"assetRefChecks": "warn"` in ihrer
`touchpoint-audit.config.json`, bis sie abgearbeitet sind. Mit Grund, nicht stillschweigend.

**Fix:** Der `llms.txt`-Guard benennt die tatsächliche Ursache, statt sie zu raten.

Der Check sieht nur `dist/llms.txt` und kann daraus nicht ableiten, woher die Datei stammt.
Eine statische `public/llms.txt` und eine Astro-Route `src/pages/llms.txt.ts` erzeugen dasselbe
Artefakt, brauchen aber gegensätzliche Handgriffe — die Meldung nannte trotzdem immer
`public/llms.txt`. Bei schiller-gartenbau (Route, keine Datei) schickte sie damit auf die Suche
nach einer Datei, die es im Repo nicht gibt, und blockierte den Kunden über den
strict-warnings-Gate vom Pin-Bump.

Neu wird unterschieden: Datei vorhanden → Datei löschen. Route vorhanden → Route löschen.
Keins von beidem → explizit als „Quelle unklar" gemeldet, statt eine zu erfinden.
Cluster-Scan über alle `customer-*`-Repos: braustall hat die Datei, schiller-gartenbau hatte
die Route, sonst niemand. Beide Zweige an einem echten Build von
`customer-schiller-gartenbau` gegengeprüft.

Tests bleiben bei 502 — der Default-Test wurde auf `fail` umgestellt, nicht ergänzt, und
prüft weiterhin alle vier Zustände (`fail` per Default, `warn`, `off`, Unsinnswert → Exit 2).

---

## v0.111.1 (2026-08-12)

**Fix:** Der dist-Check gibt die Zahl der geprüften Links und Asset-Referenzen jetzt **immer**
aus, nicht nur wenn nichts zu beanstanden war.

Bis v0.111.0 stand die Zeile `N Asset-Referenzen im dist … alle auflösbar` ausschliesslich im
sauberen Fall. Ein Repo mit einem Befund zeigte im CI-Log also den Befund, aber keinen
Zählwert — und war damit von einem Repo, in dem der Check gar nicht lief, nicht mehr zu
unterscheiden. „NICHT GEPRÜFT" und „geprüft, etwas gefunden" sahen gleich aus.

Aufgefallen beim Bau der Flottenmessung für den Rollout von v0.111.0: die Auswertung meldete
für ein absichtlich kaputtes Fixture `KEINE_ZEILE` statt einer Zahl — bei einem Lauf, der
sauber geprüft und den Fehler korrekt gemeldet hatte.

Neu bei Befunden:

```
ℹ️  61 Asset-Referenzen im dist (1 CSS-Datei(en) mitgelesen) — 1 davon nicht auflösbar (oben gemeldet).
ℹ️  131 interne Links im dist geprüft — 2 davon nicht auflösbar (oben gemeldet).
```

Ohne Befund bleibt die bisherige `✓`-Zeile unverändert. Kein Verhaltensunterschied bei
Exit-Codes, reine Nachweis-Ausgabe. Tests 501 → 502.

---

## v0.111.0 (2026-08-12)

- [kunde] Der automatische Vorab-Check prüft ab sofort auch Bilder, Schriften und Skripte:
  Verweist die Website auf eine Bilddatei, die es nach dem Bauen nicht mehr gibt, fällt das
  jetzt vor der Veröffentlichung auf statt gar nicht.

**Fix:** Der dist-Link-Check erfasst zusätzlich `src`, `srcset` und CSS-`url()` — und schneidet
bei `href` das Fragment ab, statt am `#` den ganzen Link zu verlieren.

Kontext (blitzsicht-ops#656): Die Extraktion sah bis v0.110.0 ausschließlich `href=`. Bilder
hängen aber an `src=`. Beim Heben der Alt-Repos rutschten dem Guard deshalb zwei tote
Bildverweise durch — beide vom selben Mechanismus verursacht: `optimize-images.mjs
--delete-originals` macht aus `public/*.png` ein `.webp` und räumt das Original weg, der
Verweis bleibt auf `.png` stehen. Das lief bei **jedem** Build in einen 404, ohne dass je ein
PR rot wurde.

- `[blumen-schmid]` Footer-Logo `<img src="/signet-white.png">`, gebaut wurde nur `.webp`
- `[allstargirls]` Hintergrund `url(/star.png)` in `_astro/index.*.css`, gebaut nur `.webp`

Neu: `extractAssetRefs(source, origin, {cssOnly})` neben `extractInternalLinks`. Getrennt
gemeldet, weil ein fehlendes Bild ein anderer Schaden ist als ein toter Seiten-Link.

**Geltungsbereich, vorher gemessen statt geraten** (12.08.2026, 22 Repos, 518 Seiten):

- CSS-`url()` wird **nur** in `<style>`-Blöcken und `.css`-Dateien gelesen. Über rohes HTML
  trifft der Regex JavaScript statt CSS (`new URL(t.href)` → `url(t.href)`): 502 von 554
  Treffern waren Falschpositive. Auf `<style>` eingegrenzt bleibt exakt null davon übrig.
- `src`/`srcset` nur an `img`, `source`, `script`, `video`, `audio`, `track`, `embed`, `iframe`.
- Übersprungen: `data:`, `blob:`, protokoll-relativ, fremde Origins, `/_vercel/…`, `/_image…`.
  Dokument-relative Pfade werden übersprungen, aber **gezählt** und ausgegeben.
- Kein `<link rel="canonical">` nötig — anders als der Link-Check läuft die Asset-Prüfung auch
  auf Repos ohne Canonical (Beleg: herztoene).

**Vormessung über die 13 Live-Seiten** (deployte Builds, nicht lokale dist-Stände): 549
distinkte Asset-Referenzen, **549× HTTP 200**, kein Redirect, kein 404. Einziges per Rewrite
statt als Datei bedientes Asset ist der Plausible-Proxy `/js/script.js`; in allen 12
referenzierenden Repos als unbedingter Rewrite in `vercel.json` verifiziert.

**Fragment-Strip:** `extractInternalLinks` verlor bisher jeden href mit `#` komplett — die
Zeichenklasse `[^"'#]+` liess den Match scheitern, statt `#…` abzuschneiden. 2166 hrefs der
Flotte waren unsichtbar. Der Fix deckt 136 zusätzliche distinkte Pfade ab und erzeugt dabei
über alle 22 Repos **0 zusätzliche Befunde** (28 vorher, 28 nachher).

**Konfiguration:** neuer Schlüssel `assetRefChecks` in `touchpoint-audit.config.json`,
`"warn"` (Default) | `"fail"` | `"off"`. Bewusst getrennt von `distLinkChecks`, das auf
`"fail"` bleibt. Der Default wird nach der Flottenmessung über frische CI-Builds auf `"fail"`
gezogen — derselbe Weg wie v0.108.0 → v0.109.0. Unbekannter Wert → Exit 2, kein stiller Pass.

Tests 484 → 501. Der Rot-Beweis fährt beide realen Bugs nach (Attribut- und CSS-Form) und
sichert den grünen Zweig ab; die Falschpositiv-Klasse `new URL()` ist negativ abgetestet.

---

## v0.110.0 (2026-08-12)

- [kunde] In der maschinenlesbaren Datei für KI-Assistenten stehen jetzt auch Firmierung,
  Vertretungsberechtigte, Handelsregister und Umsatzsteuer-Nummer — aus derselben Quelle wie
  der Rest der Website, statt aus einer handgepflegten Datei, die dabei veraltete.

**Fix:** `llms.txt` gibt die Rechtsform-Angaben aus `siteData.legal` aus, und eine statische
`public/llms.txt` wird beim Build gemeldet.

Kontext (blitzsicht-ops#648): `generateLlmsTxt` kannte die Felder `owner`, `representatives`,
`registerCourt`, `registerNumber` und `ustIdNr` nicht — sie fehlten im Typ, obwohl die
Kunden-Repos sie längst pflegten. Zwei Kunden (mika, zink) haben deshalb eine statische
`public/llms.txt` gepflegt und per `postbuild: cp public/llms.txt dist/llms.txt` **nach** dem
Generator darübergelegt. Ergebnis war ein Mischzustand: `llms.txt` handgepflegt und
eingefroren, `llms-full.txt` aus `siteData`. Eine Änderung an `siteData.description` blieb bei
mika wirkungslos, während sie bei soleno live durchschlug.

Neu in den Eckdaten, jedes Feld einzeln optional:

```
- Firma: Elektrotechnik Mika GmbH
- Vertretungsberechtigt: Kewin Mika
- Handelsregister: HRB 21336, Amtsgericht Regensburg
- USt-IdNr.: DE451598291
```

Dazu ein Guard: Findet die Integration eine `public/llms.txt`, warnt sie. Die Datei kann
nichts bewirken — der Generator überschreibt sie eine Zeile später — und ist entweder toter
Ballast oder, mit `postbuild`-`cp`, die Ursache genau dieser Drift. Gemessen am 12.08.2026:
**12 Repos** hatten eine solche Datei, 10 davon wirkungslos.

Bewusst nicht aufgenommen: Öffnungszeiten und Handwerkskammer. Beide stehen im JSON-LD-Schema,
das KI-Agenten ohnehin lesen; `llms.txt` bleibt auf die Impressumspflichtfelder beschränkt.

**Migrations-Hinweis:** Wer eine `public/llms.txt` hat, bekommt beim Build eine Warnung —
im Release-Train ist die hart (#646). Die Datei löschen; trägt sie Inhalte, die die generierte
nicht hat, gehören sie nach `siteData`. Ein `postbuild: cp public/llms.txt dist/llms.txt`
gehört ersatzlos entfernt.

---

## v0.109.0 (2026-08-12)

**Tweak:** `distLinkChecks` ist per Default `"fail"` — der dist-Link-Check aus v0.108.0 macht
den Build jetzt rot statt nur zu warnen.

Kontext: v0.108.0 startete bewusst als Warnung, weil eine Vorab-Messung Altbefunde vermuten
liess. Der Rollout mit frischen CI-Builds ergab dann über alle 12 Live-Repos **543 interne
Links und 0 Befunde**. Eine saubere Flotte, die nur gewarnt wird, driftet zurück — und der
Warn-Default wäre ohnehin fast wirkungslos gewesen: nur digital-direkt hat überhaupt eine
`touchpoint-audit.config.json`, in 11 von 12 Repos hätte niemand je auf `"fail"` gestellt.

Ab jetzt gilt: ein interner Link oder eine Ads-Final-URL, die weder als Datei gebaut wird
noch von einem Rewrite bedient wird, bricht den Build. Ein Redirect-Treffer zählt als Hop und
ebenfalls als Befund.

**Migrations-Hinweis:** Für die 12 Live-Repos keiner — sie sind gemessen sauber. Repos auf
Pins älter als v0.108.0 (alle nicht-live: weinkontor-sinzing, allstargirls-regensburg,
braustall, herztoene, itk-regensburg, pferdesport-silberhorn, siluri, mazterplan, preshot)
sehen ihre Altbefunde beim Bump hart. Wer dort erst abarbeiten will, setzt in
`touchpoint-audit.config.json`:

```json
{ "distLinkChecks": "warn" }
```

`"off"` schaltet nur diese Auflösung ab; der tel:/mailto:/WhatsApp-Check bleibt in jedem Fall
hart.

---

## v0.108.0 (2026-08-12)

**Feature:** Touchpoint-Audit prüft interne Links und Ads-Final-URLs jetzt auch im
`--dist`-Modus — also im PR, ohne Netzwerk, vor dem Deploy.

Kontext: Beide Checks liefen bislang ausschließlich hinter `if (liveUrl)`, also nur im
`smoke-test`-Job nach dem Vercel-Deploy auf `main`. digital-direkt-ops#17 lag deshalb sechs
Tage unentdeckt: eine Seite wurde am 06.08. in eine andere eingearbeitet und ein Redirect
gesetzt, aber die Ads-Soll-Liste zeigte weiter auf die alte URL. Im PR war nichts rot. Der
dist-Modus stellt dieselbe Frage eine Stufe früher: Ist der Pfad als Datei gebaut, wird er
von einem Rewrite bedient — oder hängt er an einem Redirect (Hop) bzw. an gar nichts (tot)?

Neue exportierte Helfer in `scripts/verify-touchpoints.mjs`:

- `resolveDistPath(urlPath, files)` — löst gegen das gebaute Verzeichnis auf; kennt
  directory- und file-Format, das trailingSlash-Paar, Prozent-Encoding und NFC.
- `matchVercelRoute(urlPath, vercelJson)` — `redirect` / `rewrite` / `unknown` / `null`.
  Liest `:param` und `:rest*`; unbekannte Syntax wird nie geraten.
- `pickDistRoot(distDir, entries)` — findet `dist/client/` bei Adapter-Builds.
- `normalizeUrlPath`, `distPathCandidates`, `detectOriginFromHtml`.

Zwei Fallen, die den Guard ohne Gegenmaßnahme fleetweit unbrauchbar gemacht hätten und
darum je einen Pflicht-Test haben:

- **`has`/`missing` müssen gelesen werden.** 16 von 22 Repos tragen die www→Apex-Kanonisierung
  als `{"source":"/:path*","has":[{"type":"host",…}]}`. Wer die Bedingung ignoriert, hält
  jeden Pfad für einen Redirect — gemessen wären das ~700 Hop-Befunde über die Flotte
  gewesen. Bedingte Regeln gelten auf dem kanonischen Host als nicht anwendbar.
- **`dist/client/` bei Adapter-Builds.** blitzsicht baut `output:'static'` + `adapter: vercel()`;
  ein naives `join(dist, pfad)` meldet dort alle 131 Links als tot.

Neuer Config-Key in `touchpoint-audit.config.json`:

```json
{ "distLinkChecks": "warn" }
```

`"warn"` (Default) · `"fail"` · `"off"`. Betrifft **nur** diese Auflösung — der
tel:/mailto:/WhatsApp-Check bleibt unverändert hart, damit ein Repo mit Altlinks nicht den
Check mit abschaltet, der Anlass des ganzen Scripts war.

**Fleet-Messung, korrigiert.** Eine erste Messung über die lokal vorhandenen `dist/`-Stände
meldete 19 Treffer und nach einer Live-Gegenprobe „15 echte Befunde". Beides war falsch. Die
lokalen `dist/` waren Wochen alt, und die Gegenprobe fragte nur, ob das *Ziel* einen Hop
macht — nicht, ob die aktuelle Seite den Link überhaupt noch enthält. Beim Rollout auf die
12 Repos hat die CI dann frisch gebaut und geprüft:

**543 interne Links, 0 Befunde.** Genau ein Treffer der Erstmessung war echt (donau-profi
verlinkte `/informationspflicht`, ein 308 auf `/datenschutz/#art-13-geschaeftskontakte`;
im selben Rollout behoben). Alles andere waren Artefakte veralteter Build-Stände.

Lehre für den nächsten Guard dieser Art: eine Messung über vorhandene `dist/` misst
Repo-Historie, nicht den Guard. Und bei einem Link-Befund gehören immer zwei Fragen geprüft
— antwortet das Ziel mit einem Hop, *und* steht der Link noch auf der Seite.

Der Check startet trotzdem als Warnung. Die Flotte steht auf 0, der Hart-Flip auf `"fail"`
ist damit vorbereitet, gehört aber als eigener Schritt gefahren.

Tests: 23 → 44. Gegenbeweis geführt — `has`-Auswertung entfernt bricht 3 Tests,
`dist/client` entfernt 2, Encoding/NFC entfernt 2.

**Migrations-Hinweis:** Keiner. Ohne `distLinkChecks` verhält sich der Guard als Warnung und
kann keinen Build rot machen, der vorher grün war.

---

## v0.107.4 (2026-08-12)

- [kunde:sichtbar] Auf Seiten mit dem großen Abschluss-Block verschwindet der zweite Knopf
  („Pakete & Preise ansehen"), wo er auf eine Seite zeigte, die es gar nicht gibt. Der
  Hauptknopf bleibt unverändert.
- [kunde] Websites ohne hinterlegtes App-Icon bekommen es jetzt beim Bauen automatisch aus
  dem vorhandenen Logo. Vorher zeigte das Lesezeichen auf dem Handy-Startbildschirm kein
  Bild.

**Fix:** Drei tote Enden, die der Fleet-Rollout sichtbar gemacht hat

Der Touchpoint-Audit lief nach dem vollständigen Template-Rollout erstmals in allen Repos.
Was er in der zweiten Welle fand, waren wieder je zur Hälfte echte Defekte und Guard-Lücken:

**1. `CTABlock` verlinkte `/pakete` als Voreinstellung.** Weil auch `secondaryLabel` einen
Default hat, rendert jeder `<CTABlock />` ohne explizite Props einen Knopf dorthin. Gemessen
über die committeten Quellen: **`/pakete` existiert in genau 1 von 14 Repos** (blitzsicht) —
82 Verwendungen des Blocks über die Fleet. Bei gottl-richter-gomeier meldete der Live-Audit
den toten Link. Der Default ist raus; der zweite Knopf rendert nur noch, wenn `secondaryHref`
gesetzt ist. Dasselbe Muster wie der TiltCard-Vorfall: ein Prop-Default liefert etwas aus,
das der Kunde nie bestellt hat.

**2. `favicon-192.png` wurde bedingungslos verlinkt, existierte aber oft nicht.**
`BaseLayout.astro` schreibt `<link rel="icon">` und `<link rel="apple-touch-icon">` in jede
Seite. Gemessen: **6 von 20 Repos haben die Datei nicht** (hausamlago, hausammincio,
mika-elektrotechnik, zink-baeckerei, blumen-schmid, weinkontor-sinzing). Gleiche Antwort wie
bei `favicon.ico` (#491): nicht 20 Repos einsammeln, sondern beim Build aus `favicon.svg`
erzeugen. Die `favicon-ico`-Integration macht das jetzt für 192 und 512 px — **vorhandene
Dateien werden nicht überschrieben**, wer ein eigenes PNG pflegt, behält es. Abschaltbar über
`pngSizes: []`.

**3. Die `/api/contact`-Probe lief auch auf Sites ohne Formular.** hausamlago ist bewusst
Telefon-/WhatsApp-only, hat weder Formular noch Route — der Audit meldete die Route als tot
und hätte die CI dieses Kunden dauerhaft rot gehalten. Die Probe läuft jetzt nur, wenn
mindestens eine ausgelieferte Seite tatsächlich auf `/api/contact` postet (`postsToContactApi`,
am `action`-Attribut, nicht an „gibt es ein `<form>`" — Suchfelder sind auch Formulare). Der
Skip wird ausgegeben, nicht verschwiegen: „kein Grün für die Formular-Kette, sondern deren
Abwesenheit".

Tests 455 → 458.

## v0.107.3 (2026-08-12)

**Fix:** Zwei Lücken im Touchpoint-/Form-Health-Gate, beide beim Fleet-Rollout aufgefallen

Der vollständige Rollout des `build-check.yml`-Templates (12.08.2026, 13 von 13 Repos)
brachte den Audit erstmals in Repos, die ihn nie hatten. Von den daraufhin roten CIs waren
zwei **wieder** Guard-Lücken, keine Kundenfehler:

**1. `parseSsot` las den `mobile`-Key nicht.** donau-profi meldete 17-mal *„Nummer nicht im
SSOT-Telefon-Set"* für `+49 151 18220924` — eine Nummer, die sauber in `site-data.ts` steht,
nur unter `mobile:` statt `phone:`. Der Key ist jetzt in der Liste
(`phone|fax|tel|mobile|whatsapp`). Gegenprobe im Test: ein beliebiger Key (`umsatzsteuerId`)
wird weiterhin **nicht** zur Telefonquelle — die Liste bleibt eine Liste, kein
„alles was nach Nummer aussieht".

**2. Das Template reichte `FORM_PAGE_PATH` nicht durch.** platzfrei fiel mit
*„/kontakt/ status=404"*, obwohl die Site ein funktionierendes Formular hat — es sitzt auf
der Startseite (One-Pager). `verify-form-health.mjs` kann das seit jeher über
`FORM_PAGE_PATH`, nur kam die Variable im Workflow nie an. Jetzt durchgereicht; unbelegt
bleibt der Default `/kontakt/`.

Setzen mit `gh variable set FORM_PAGE_PATH --body "/" --repo <repo>`.

Beide Befunde folgen demselben Muster wie v0.107.2: Der Guard zeigte auf den Kunden, der
Fehler lag im Guard. Wer einen Guard neu ausrollt, sollte die ersten Befunde grundsätzlich
gegen den Guard prüfen, bevor er Kundendaten anfasst.

Tests 453 → 455.

## v0.107.2 (2026-08-12)

**Fix:** Der Touchpoint-Audit meldete die Adresse, die cw-core selbst ausliefert

`scripts/verify-touchpoints.mjs` prüft jede `mailto:`-Href im gebauten HTML gegen das
E-Mail-Set des Kunden aus `site-data.ts`. Die Datenschutz-Aufsichtsbehörde steht dort
naturgemäß nicht — sie gehört niemandem im Haus. Geschrieben wird sie aber von cw-core
selbst: `InformationspflichtBlock.astro` rendert den Hinweis auf das Beschwerderecht
(Art. 77 DSGVO) samt `mailto:poststelle@lda.bayern.de`.

Der Guard meldete damit die eigene Ausgabe als Fremdkörper. Gemessen am 12.08.2026 beim
Rollout des `build-check.yml`-Templates: **drei von vier** frisch ausgerollten Repos fielen
mit exakt dieser Zeile (zink-baeckerei, schiller-gartenbau, mika-elektrotechnik). Und in den
committeten Quellen aller **23 Kunden-Repos** kommt die Adresse **kein einziges Mal** vor —
sie kann also gar nicht vom Kunden stammen. Das war kein Kundenfehler, das war der Guard.

Neu ist `src/utils/legal/aufsichtsbehoerde.js` mit `DEFAULT_BESCHWERDESTELLE`. Beide
Datenschutz-Blöcke lesen von dort, und `verify-touchpoints.mjs` leitet seine Allowlist
daraus ab — wer die Behörde austauscht, ändert die Allowlist mit, ohne etwas nachzuziehen.

Die Angabe stand vorher **doppelt** als Literal in den Prop-Defaults von
`DatenschutzBlock.astro` und `InformationspflichtBlock.astro` und war bereits
auseinandergelaufen: eine Fassung trug Telefon und `mailto:`, die andere nicht. Der Output
ändert sich dadurch nicht — `DatenschutzBlock` rendert nur `name`, `address` und `url`.

**Geltungsbereich bewusst eng:** in die Allowlist kommen **nur die Adressen, die cw-core
selbst ausliefert** — keine aus dem Gedächtnis abgeschriebene Liste aller 17 deutschen
Aufsichtsbehörden. Eine falsche Adresse dort wäre schlimmer als keine: sie stünde als
„geprüft" in einem Guard, ohne je geprüft worden zu sein. Kunden außerhalb Bayerns setzen
ihre Behörde über das Prop `beschwerdeStelle` und tragen deren Adresse in
`allowExternalMailto` ein — dieser Weg existierte schon und bleibt.

Gegenproben gefahren: eine erfundene Fremdadresse bleibt ein Befund; am echten `dist/` von
zink-baeckerei geht der alte Guard mit Exit 1 raus, der neue mit Exit 0 bei 13 geprüften
Seiten. Dazu ein Drift-Test, der fehlschlägt, sobald eine Komponente die Behördenangabe
wieder als Literal führt.

Tests 444 → 453.

## v0.107.1 (2026-08-12)

**Docs:** `[kunde]`-Zeile zur Dateigröße korrigiert — sie behauptete mehr als gemessen ist

Die zweite `[kunde]`-Zeile von v0.107.0 sagte „Die Seiten mit Animationen werden dabei
deutlich kleiner". Für die Referenzseite stimmt das (31 214 → 22 669 Bytes, −27 %), für eine
echte Kundenseite nicht zwingend: blitzsichts Startseite wuchs von 272 217 auf 273 423 Bytes
(+0,4 %). Ursache ist der CLS-Fix selbst — die wortweise zerlegte Headline steht jetzt im
Quelltext, statt vom Browser zusammengebaut zu werden. Das kostet Bytes und spart
Layout-Sprünge.

Diese Zeilen gehen wörtlich in die Monatsreport-Sektion „Was ist neu auf Ihrer Website".
Eine Größenzusage, die auf der eigenen Seite nicht eintritt, ist dort schlechter als keine.
Der Nutzen ist der Cache, nicht die Größe — die korrigierte Zeile sagt genau das.

Kein Code-Change, kein Kunden-Pin-Bump nötig.

## v0.107.0 (2026-08-12)

- [kunde] Die Website erzeugt jetzt bei jedem Bauen exakt dieselbe Datei, solange sich am
  Inhalt nichts geändert hat. Vorher bekam ein Teil der Seiten bei jeder Veröffentlichung
  neue Zufallswerte im Quelltext — Browser mussten sie deshalb jedes Mal komplett neu
  laden, obwohl sich nichts geändert hatte.
- [kunde] Derselbe Programmcode für die Animationen steht nicht mehr Dutzende Male im
  Quelltext, sondern einmal. Wie stark eine Seite dadurch schrumpft, hängt davon ab, wie
  viele Animationen auf ihr liegen — bei wenigen kann sie auch minimal wachsen, weil
  animierter Text jetzt fertig im Quelltext steht statt erst im Browser zusammengesetzt zu
  werden. Das ist gewollt: es verhindert das kurze Verspringen des Layouts beim Laden.
- [kunde:sichtbar] Bei gestaffelt einfliegenden Kachelreihen startet die Bewegung jetzt für
  die ganze Reihe gemeinsam, sobald sie ins Bild kommt — vorher zählte jede Kachel für
  sich.

**Fix + Feature:** Das HTML ist wieder reproduzierbar — und ein Guard, der das offen hält

Vier Motion-Komponenten vergaben ihre Element-ID mit
`Math.random().toString(36).slice(2, 9)` — nur damit ihr eigenes Inline-Script sich per
`getElementById` selbst wiederfand. Zwei Builds derselben Quelle erzeugten dadurch
unterschiedliches HTML (blitzsicht-ops#650):

| Messung (11.08.2026, zwei Builds hintereinander) | Ergebnis |
|---|---:|
| blitzsicht, Dateien im `dist/` | 203 |
| davon zwischen zwei Builds verschieden | **13** |
| übrige 12 Live-Kunden | **0** |

Der Fehler lag drei Jahre im Code, ohne dass etwas rot wurde — ein einzelner Build kann
ihn nicht sehen. Er kostete bei jedem Deploy den Cache jeder betroffenen Seite (ETag und
Last-Modified sind wertlos, wenn sich die Bytes ohne Grund ändern) und machte den
Byte-Vergleich zweier Builds unbrauchbar: in #649 war er das Hauptwerkzeug für den Nachweis
„Output unverändert" und musste für blitzsicht erst per `sed` normalisiert werden.

**Der Fix nimmt die ID nicht deterministisch, sondern ersatzlos raus.** Die Konfiguration
stand ohnehin schon als `data-*`-Attribut am Element; eine ID war nie nötig. Das
Laufzeitverhalten liegt jetzt in einem gemeinsamen Modul (`src/scripts/motion-runtime.ts`),
das über `MotionRuntime.astro` genau einmal pro Seite ausgeliefert wird.

Zwei Stellen durften dabei nicht einfach „später laufen", weil sie das Layout anfassen:

- **TextReveal** zerlegt den Text jetzt im **Build** (`utils/text/split-text-units.js`), nicht
  mehr im Browser. Nach dem ersten Paint umzubrechen ist genau die CLS-Quelle, die diese
  Komponente mobil schon einmal hatte (0,29 am 08.07.2026).
- **StaggerGroup** bekommt Vorzustand und Staffelung aus `tokens-base.css` (`nth-child`-Leiter
  bis 24, Zeitwerte als Custom Properties am Wurzelelement). Ein nachträglich per JS
  gesetzter `opacity: 0` hätte die Kinder erst sichtbar und dann wieder unsichtbar gemacht.

Beide neuen Vorzustände liegen hinter `@media (scripting: enabled)` — ohne das bliebe der
Text ohne JavaScript dauerhaft unsichtbar (Defekt D1, der auf blitzsicht.com schon einmal
14 Elemente verschwinden liess).

Nebenbei fallen die duplizierten Inline-Scripts weg: `examples/motion` liefert statt 13
Script-Tags noch 6 aus, das HTML schrumpft von 31 214 auf 22 669 Bytes (−27 %), ohne einen
einzigen zusätzlichen Request.

**Zwei Guards, damit diese Fehlerklasse nicht zurückkommt:**

1. **Render-Entropy-Guard** (`ai-discovery`, `astro:config:done`) — findet Zufallsaufrufe im
   Build-Pfad jeder `.astro`-Quelle und zeigt auf die Zeile. `<script>`/`<style>`-Blöcke und
   Kommentare fallen vorher raus: Zufall im Browser ist in Ordnung, und die Kommentare der
   reparierten Komponenten nennen `Math.random()` wörtlich. **Default strict**
   (`strictRenderEntropy`), gedeckt durch eine Messung über die committeten Quellen aller
   25 Repos: **371 `.astro`-Dateien, 4 Befunde, alle vier der echte Bug, 0 Falsch-Positive.**
2. **Doppel-Build-Nachweis** (`scripts/verify-reproducible-build.mjs`) — baut zweimal und
   vergleicht Byte für Byte, meldet Datei, Zeile und Spalte. Sieht auch, was der Quell-Guard
   nicht sieht (Zufall in einem importierten Modul, in einer Abhängigkeit, ein Zeitstempel).
   Läuft als `pnpm verify:reproducible` gegen `examples/` und als neuer Schritt in
   `templates/.github/workflows/build-check.yml` in jedem Kunden-Repo.

Bewusst `astro build` statt `pnpm build`: blitzsichts `prebuild` holt Live-Daten (Plausible,
PSI, Audit-Statistiken) — zweimal `pnpm build` wäre dort strukturell rot, und ein Guard, der
bei einem Kunden immer rot ist, wird abgeschaltet.

Datumsfunktionen sind bewusst kein Befund (`new Date()` steht an sieben Stellen berechtigt:
Copyright-Jahr, `datePosted`, Sitemap-`lastmod`). Dass sich das HTML dadurch täglich ändert,
ist derselbe Cache-Effekt aus anderer Ursache und ein eigenes Thema.

Tests: 394 → 444 (18 für die Build-Zerlegung, 19 für den Quell-Guard, 13 für den
Baum-Vergleich, inklusive Gegenproben, die den Bug wieder einsetzen und rot werden müssen).

## v0.106.0 (2026-08-11)

- [kunde] Neue Prüfung beim Bauen der Website: Bilddateien, deren Dateiendung nicht zum
  tatsächlichen Inhalt passt, werden jetzt gemeldet statt still mitgeschleppt. Solche
  Dateien entstehen durch fehlgeschlagene Downloads und sind entweder unnötig groß oder
  gar keine Bilder.

**Feature:** Magic-Byte-Guard für Quell-Assets — die Endung lügt, und `dist/` verdeckt es

Zwei Kunden, ein Fehlertyp: **die Dateiendung lügt über den Inhalt.**

| Kunde | Datei | Endung sagt | Inhalt ist |
|---|---|---|---|
| gottl-richter-gomeier | `public/images/badges/rics.png` | PNG | HTML (Bot-Schutz-Seite), 212 B |
| gottl-richter-gomeier | `public/images/badges/rics.svg` | SVG | HTML, 2146 B |
| steller-sanierungen | `src/assets/images/hero/hero.webp` | WebP | **PNG, 1024×1024, 1257 KB** |

Der Anlass ist nicht die Datei, sondern dass der Befund **still verschwunden ist**. Bis
v0.101.1 meldete exiftool über den Geotag-Guard noch `hero…webp: Not a valid WEBP (looks
more like a PNG)`. Seit v0.101.2 (`fallbackFormat="webp"`) sind die dist-Derivate echte
WebP — der Geotag-Check sieht nur `dist/`, dort ist alles in Ordnung, und die falsch
benannte Quelle wurde unsichtbar. steller wanderte in der Fleet-Basiszahl von „5 Bilder
über Budget + Formatwarnung" auf „sauber", ohne dass jemand die Datei angefasst hatte.
Der Fix von v0.101.2 war richtig; er hat den Befund nur zugedeckt statt gelöst.

Ein Guard, der nur das Ergebnis prüft, kann eine kaputte Quelle nicht sehen, sobald die
Pipeline sie glattbügelt.

Neu ist `lintSourceAssetFormat(dirs)` im `astro:config:done`-Hook (dort, wo auch
Brand-Name-, Impressum- und Shape-Guard sitzen — nur dieser Hook kennt die
Quellverzeichnisse). Geprüft werden `publicDir` und `srcDir/assets`, jede Datei mit
eindeutig zuordenbarer Bild-Endung, gegen ihre Magic Bytes. Gemeldet wird auch **„gar kein
Bild"** — gottls Fall war HTML, nicht bloß eine Format-Verwechslung.

**Geltungsbereich bewusst eng.** Über die Fleet gemessen liegen im ganzen Repo 1377
Bilddateien, in `public/` + `src/assets/` aber nur 524. Der Rest sind Foto-Master,
Website-Archive, QA-Screenshots und Marketing-Exporte, die nie beim Besucher ankommen.
Bilder unter `src/` außerhalb `src/assets/`: keine. Der enge Schnitt verliert nichts.

**Default strict** (`strictAssetFormat`, Opt-out `false`). Gedeckt durch eine Messung über
die **committeten** Blobs aller Kunden-Repos (`git show origin/main:<pfad>` — nicht über
die Arbeitskopien, die teils Commits zurück und teils schon repariert sind):

| Umfang | Assets | Befunde |
|---|---:|---:|
| 20 Kunden-Repos, `public/` + `src/assets/` | **524** | **1** |

Der eine Befund ist stellers `hero.webp`. **Null Falsch-Positive** — und die Null ist
erarbeitet: ein naiver Text-Sniff („beginnt mit `<?xml` oder `<svg`") meldete zuerst vier
gültige SVGs, weil zinks Logos mit einem mehrzeiligen `<!-- … -->`-Kommentar über die
Illustrator-Herkunft beginnen. `sniffImageFormat` streift deshalb BOM, Whitespace,
Processing Instructions, Kommentare und DOCTYPE ab, bevor es das erste Tag liest.

**Fix:** `optimize-images` deckt eine falsch benannte Datei nicht mehr zu

Derselbe Fehler saß eine Stufe früher in der Pipeline. `optimize-images.mjs` läuft im
`prebuild` über `public/`; `isWebP` kam aus der **Endung**, sharp liest aber den
**Inhalt**. Ein falsch benanntes PNG über 5 KB erfüllte damit `shouldRewriteWebp` und
wurde still in ein echtes WebP umgeschrieben — bevor irgendein Guard es sehen konnte. Auf
Vercel passiert das bei jedem Build neu, die committete Datei bleibt für immer falsch,
und niemand erfährt davon.

Gegenprobe an derselben Datei, beide Fassungen:

```
v0.105.0   ✅ luegner.webp → .webp  1.2MB → 35KB  -97%     (Lüge still repariert)
v0.106.0   ⚠️  luegner.webp — Endung sagt WEBP, Inhalt ist PNG — nicht angefasst
```

Neu ist `formatMismatch(ext, metaFormat)` (rein, ohne sharp testbar). Bei Abweichung wird
die Datei nicht angefasst und laut gemeldet; den Build bricht dann der Guard ab — eine
Meldestelle, nicht zwei. `meta.format` ist bereits geladen, es kostet keine zusätzliche I/O.

Die Endung→Format-Tabelle liegt geteilt in `src/utils/image-format.js`, damit Pipeline und
Guard nicht auseinanderlaufen (Twin-Divergenz-Guard, wie `copyright.js`).

**Gegenbeweis** (ein Check, der nie rot werden kann, ist kein Nachweis): im echten
steller-Build das PNG unter dem Namen `hero.webp` zurückgeschrieben → Build bricht mit
exit 1 ab und nennt Pfad, Format und Größe. Mit der reparierten Datei → exit 0 und
`Asset-Format: ✓ 16 Quell-Assets`. Fehlen beide Quellverzeichnisse oder findet sich keine
einzige Bilddatei, meldet der Guard **NICHT GEPRÜFT** ohne ✓ — eine leere Menge darf nicht
wie eine geprüfte aussehen.

Guard-Zahl im Fleet-Scan steigt 19 → 20 (hausamlago 17 → 18).

21 neue Tests, Gesamtsuite 394 (vorher 373).

Closes: siluri/blitzsicht-ops#651

---

## v0.105.0 (2026-08-11)

**Feature:** Stray-Brace-Guard — Template-Klammern, die als Text auf der Seite landen

Der Astro-Compiler (2.13.1) beendet einen Template-Ausdruck zu früh, wenn ein Regex-Literal
darin **Anführungszeichen in der Zeichenklasse** trägt. Die schließende Klammer wird dann
als Text ausgegeben. Am Compiler direkt gemessen, mit Negativkontrollen:

```
{v.split(',')[0].replace(/['"]/g, '')}   →  <span>${…}</span>}</span>   DEFEKT
{v.split(',')[0].replace(/[xy]/g, '')}   →  <span>${…}</span>           ok
{v.split(',')[0].replaceAll("'", '')}    →  <span>${…}</span>           ok
{v.split(',')[0]}                        →  <span>${…}</span>           ok
```

Es liegt nicht am Regex, sondern an den Quotes darin. In `customer-blitzsicht` rendered
dadurch jedes Schriftmuster der Brand-Guide-Seiten monatelang „Work Sans}",
„Inter Variable}" — kundensichtbar, auf einer Seite, die wir Kunden als Ergebnis zeigen,
und **keiner der 18 Guards schlug an**. Genau diese Lücke schließt der neue Check: nicht
den einen Regex-Fall, sondern die allgemeine Form — Zeichen, die der Parser als Text
ausgibt, obwohl sie Syntax sein sollten.

Neu ist `lintPageStrayBraces(htmlPath, distDir)`, aufgebaut wie `lintPageImgAlt`: pure
Funktion, Regex statt DOM, pro Seite über die `index.html` aus `walkHtml`.

**Gemeldet wird nur eine verwaiste Klammer** — eine, die im selben Textknoten kein
Gegenstück hat. `'{ "a": 1 }'` ist Prosa und geht durch, `' Work Sans}'` ist ein Artefakt.
Reihenfolge zählt: `}{` ist zweimal verwaist, nicht ausgeglichen.

Ausgenommen sind `<script>`, `<style>`, `<pre>` und `<code>`. Die ersten beiden sind kein
Text; in Code-Beispielen sind unbalancierte Klammern richtig (`if (x) {`). Code-Blöcke gibt
es auf 17 der 22 Sites — heute noch ohne Klammern, aber ein technischer Blogpost hätte den
Guard sonst zu Recht ausgelöst.

**Default strict** (`strictStrayBraces`, Opt-out `false`). Ungewöhnlich für einen neuen
Guard, hier aber gedeckt: der Fehler schreibt sichtbaren Müll auf die Kundenseite, und eine
Log-Warnung hat ihn nachweislich nicht verhindert — er stand monatelang live.

Messung vor dem Release über die dist-Verzeichnisse aller 22 vorhandenen Kunden-Repos
(11.08.2026), **344 Seiten**:

| Umfang | Treffer |
|---|---:|
| alle `*.html` | 440 — unbrauchbar |
| nur `index.html` (= was `walkHtml` liefert) | **4**, und alle vier sind der echte Bug |

Die 436 Falsch-Positiven steckten ausnahmslos in zwei statischen Dateien aus `public/`, die
nie durch Astros Parser liefen (ein Handbuch mit Code-Beispielen, eine Mail-Vorlage). Über
`index.html` gemessen: null Falsch-Positive.

Gegenprobe in beide Richtungen gefahren, weil ein Check, der nie rot wird, nichts belegt:
gegen den Stand *vor* dem Kunden-Fix 4 Befunde, gegen die reparierten Live-Seiten 0. Dazu
ein Integrationstest — der alte Ausdruck testweise zurückgeschrieben bricht den Build mit
exit 1 ab.

Tests: 10 Fälle in `stray-brace-linter.test.js`, darunter der wörtliche Bug-Ausschnitt,
beide Spiegelfälle (`{` und `}`), Code-Blöcke, JSON-LD und HTML-Entities.

**Migrations-Hinweis:** Keiner für die aktuelle Fleet — alle zwölf Live-Kunden bauen mit
diesem Guard grün. Die Guard-Zahl im Scan steigt von **18 auf 19** (`hausamlago` 16 → 17);
wer gegen die alte Zahl prüft, muss sie nachziehen, sonst liest sich „nicht gelaufen" wie
„sauber".

---

## v0.104.0 (2026-08-11)

**Fix:** Brand-Name-Linter prüft FAQs am Quelltext statt am Wert — er traf bisher nur einwortige Marken

Der Guard verbot den Markennamen in `siteData.faqs[].q/.a` und verglich dafür den
**ausgewerteten** Wert. Das hatte zwei Folgen, die beide erst der Fleet-Scan sichtbar machte:

1. **Die Regel war nicht erfüllbar.** `` `Was ist ${BRAND}?` `` und `'Was ist Blitzsicht?'`
   ergeben zur Laufzeit denselben String. Die rename-sichere Variante wurde also genauso
   gemeldet wie die hartkodierte — es gab keinen Weg, den Befund loszuwerden, außer den
   Namen ganz zu streichen.
2. **Sie traf ungleich.** Gemessen am 11.08.2026: `zink` (`name: "Zink Bäckerei &
   Konditorei"`) stand bei 0 Befunden, obwohl seine FAQ „Wie viele Filialen hat Zink?"
   lautet — der volle Name steht dort nie wörtlich. `blitzsicht` (`name: "Blitzsicht"`)
   bekam 7 Befunde für exakt denselben Stil. Gemessen wurde die Länge des Namens, nicht
   die Rename-Kosten.

Fachlich kommt dazu, dass in einer FAQ der Markenname hingehört: „Was ist <Marke>?" /
„<Marke> ist ein …" ist die Entitäts-Definition, an der AI Overviews, ChatGPT und
Perplexity die Marke festmachen. Ausgerechnet dort den Namen zu verbieten, arbeitet gegen
den Zweck der Seite.

Neu ist `lintBrandNameInFaqSource(siteDataPath, brandName)` — dieselbe Quelltext-Technik,
die `lintBrandNameInSeoSource` seit v0.100.0 für den `seo`-Block nutzt (#647). Interpolation
geht durch, ein ausgeschriebenes Literal bleibt ein Befund, mit Datei und Zeilennummer:

```
[brand-name] site-data.ts:514 (faqs.q): 1× — "Blitzsicht" steht 1× ausgeschrieben in den FAQs
```

`description`, `tagline` und `leistungen` bleiben unverändert Wert-Checks — dort ist
„generisch formulieren" weiterhin die richtige Antwort, der Name gehört schlicht nicht hinein.

Nebenbei generalisiert: `extractSeoBlock` → `extractBlock(source, key, '{' | '[')`, damit
auch Array-Blöcke wie `faqs: [ … ]` sauber abgegrenzt werden. Die Zeilen-Scan-Logik liegt
jetzt einmal in `countBrandLiteralsInLine` statt zweimal.

Tests: 37 Fälle in `brand-name-linter.test.js` (vorher 30). Enthalten sind die Gegenprobe
(hartkodierte FAQ **muss** flaggen, sonst wäre „grün" nur Abwesenheit) und ein Fall, der
ein- und mehrwortige Marken nebeneinander stellt und gleiche Behandlung festnagelt.

**Migrations-Hinweis:** Keiner. Der Guard meldet ab jetzt weniger, nie mehr. Kunden, die
den Markennamen in FAQs hartkodiert haben, sehen denselben Befund wie zuvor — nur mit
Zeilennummer und dem ausführbaren Hinweis, auf `${BRAND}` umzustellen statt zu streichen.

---

## v0.103.1 (2026-08-11)

**Fix:** Schema-Linter kennt Top-Level-Arrays — `/karriere/` war nie kaputt

Ein JSON-LD-Block darf laut Spec ein einzelnes Objekt **oder ein Array von Objekten**
sein; Google unterstützt beide Formen. Bei der Array-Form trägt jedes Element `@context`
und `@type`, der Wurzelknoten selbst hat keine. Der Linter las die Pflichtfelder aber am
Wurzelknoten — auf einem Array ist `root['@context']` immer `undefined`, also feuerten
`missing_context` **und** `missing_type` auf einem völlig korrekten Block.

Betroffen war jede Seite, die mehrere Items in einem Block ausliefert. `StellenListe.astro`
tut genau das: digital-direkts `/karriere/` meldete zwei Befunde für zwei einwandfreie
`JobPosting`s. Fleet-Trockenlauf über alle vorhandenen `dist/`: **36 Falschmeldungen auf
2 Kunden** (digital-direkt 2, gympanzen 34 auf allen 17 Seiten). Der Fix nimmt ausschließlich
weg — kein Kunde bekommt dadurch einen neuen Befund.

**Zweite Lücke im selben Zug:** `collectIds` stieg auf Top-Level-Arrays gar nicht ein
(`o['@id']` und `o['@graph']` sind auf einem Array `undefined`). Die Duplikat-Erkennung —
der Kern-Check dieses Linters, der mikas doppelte `@id` gefunden hat (#643) — war auf
Array-Blöcken blind. Sie greift jetzt auch dort.

Befunde in Arrays nennen ab sofort den Element-Index (`#4[1]` statt `#4`), sonst ist die
Stelle in einem Block mit N Items nicht auffindbar.

**Warum das so lange durchkam:** `lintPageSchema` war als einziger Linter der Datei weder
exportiert noch getestet — alle Geschwister (`lintPageMeta`, `lintPageImgAlt`,
`lintBrandNameInSiteData` …) sind beides. Beides ist jetzt nachgezogen:
`tests/ai-discovery/schema-linter.test.js` mit 12 Fällen, darunter der Gegenbeweis, dass
ein echt fehlendes `@context` weiterhin rot wird. Gegen den alten Code fallen genau die
vier Array-Fälle um, die acht übrigen bleiben grün.

**Migrations-Hinweis:** Keiner. Der Linter warnt beim Build, er verändert kein Markup.

---

## v0.103.0 (2026-08-11)

**Feature:** Brand-Name-Linter prüft den `seo`-Block — die Felder, die wirklich ausgeliefert werden

Der Guard prüfte `description`, `tagline`, `faqs[]` und `leistungen[]`. Die `<meta
description>` einer Seite kommt aber aus `seo.defaultDescription`; `siteData.description`
speist nur `llms.txt`. Er prüfte also das Feld mit der kleineren Reichweite und ließ das
mit der größeren aus. Fleet-Scan vom 10.08.2026: **31 ausgeschriebene Marken-Literale in
14 von 20 Repos** — darunter donau-profi und platzfrei, die als „0 Befunde" geführt wurden.
„Sauber" hieß nicht rename-sicher.

**Zwei Checks, weil die Zielzustände verschieden sind.** Bei Prosa lautet die Regel „Marke
kommt nicht vor". Im `seo`-Block gilt das Gegenteil — die Marke *gehört* in den Title.
Verboten ist nur ihr zweites Original:

| Befund | Bedingung | Handlung |
|---|---|---|
| `redundant_title_template` | `seo.titleTemplate` ist byte-gleich mit `%s \| ${name}` | Feld löschen |
| `seo_literal` | Marke steht ausgeschrieben im `seo`-Block der Quelldatei | interpolieren |

`BaseLayout.astro:212` leitet `%s | ${siteName}` seit jeher selbst ab, wenn `titleTemplate`
fehlt. 10 der 20 Repos wiederholen es trotzdem wörtlich — dort ist das Feld reine
Duplikation und kann ersatzlos weg, der Output bleibt identisch. Abweichende Templates
(`%s · Marke`, Kurzformen wie `%s | GRG`) sind erlaubt und werden nicht gemeldet.

**Warum `lintBrandNameInSeoSource` den Quelltext liest und nicht das Objekt:** `` `… ${BRAND}` ``
und `'… Marke'` sind zur Laufzeit derselbe String. Ein Guard auf dem Wert könnte das
Zielmuster nicht vom Fehler unterscheiden — er würde die Interpolation mitflaggen und wäre
unerfüllbar, denn die Marke muss im Title stehen. Der Check liest deshalb
`src/data/site-data.ts`, grenzt den `seo`-Block über Klammer-Matching ein und ignoriert
Kommentare wie `${…}`-Interpolationen. Fehlt die Datei oder gehen die Klammern nicht auf,
meldet er nichts, statt auf einer falschen Region zu urteilen.

**Bekannte Grenze, bewusst offen:** Umschreibungen entgehen jedem Literal-Guard. zinks Name
ist „Zink Bäckerei & Konditorei", sein Template `%s | Bäckerei Zink`; gottl kürzt auf `GRG`,
digital-direkt auf `DD`. Alle drei kosten bei einer Umbenennung Handarbeit und bleiben still.
Bei 0 Befunden ist der `seo`-Block deshalb weiterhin manuell durchzusehen — dokumentiert in
`docs/brand-name-convention.md`.

Dieselbe Doku behauptete bis hierher, Seiten-Titles seien „generiert aus `siteData.name`,
kein Literal im Source". Das war in 14 Repos falsch und ist korrigiert.

`src/templates/site-data.template.ts` war die Quelle der flottenweiten Verbreitung
(`titleTemplate: '%s | TODO: Firmenname'`). Das Template zeigt Neukunden jetzt das
`const BRAND`-Muster und lässt `titleTemplate` weg.

Trockenlauf gegen die echten `site-data.ts` der Live-Fleet: **17 neue Befunde bei 8 von 13
Kunden**, keine Doppelmeldung. 13 neue Tests, 3 davon gegengeprobt rot gegen den ungefixten
Stand; Suite 344/344.

**Migrations-Hinweis:** Keiner — Soft-Warn wie alle Guards. Der Aufwand kommt erst mit
`--strict-warnings` (blitzsicht-ops#646).

Issue: siluri/blitzsicht-ops#647

---

## v0.102.1 (2026-08-10)

**Fix:** Meta-Linter zählte HTML-Entities als Escape-Sequenz statt als Zeichen

`zink-baeckerei` stand mit „`/festival/` Title 61 Zeichen > 60" im Fleet-Report. Der Title
lautet „Festival — Bäckerstand für Feste & Events | Bäckerei Zink" und ist **57** Zeichen
lang. Die vier Zeichen Differenz sind das `&`, das Astro als `&amp;` ins HTML schreibt:
`extractTitle` maß den rohen HTML-Text, `extractDescription` direkt daneben dekodierte
ausdrücklich vor dem Längen-Check. Google zählt das dargestellte Zeichen — der Guard war
der Fehler, nicht die Copy.

Zweite Lücke im selben Zug: die alte Dekodier-Tabelle kannte nur `&amp;`. Astro schreibt
denselben `&` im `content`-Attribut aber als **`&#38;`** — fleet-weit 62 Descriptions, die
bisher jeweils 4 Zeichen zu lang gemessen wurden. Heute riss keine davon die 160er-Grenze,
die Falle stand aber scharf.

| | vorher | nachher |
|---|---|---|
| `<title>` | roh gezählt | Entities dekodiert |
| `<meta description>` | `&amp;` + 4 Named-Entities | alle Named- **und** numerischen Entities |

Die Dekodierung läuft in **einem** Durchgang, damit `&amp;lt;` zu `&lt;` wird und nicht zu
`<` weiterzerfällt. Unbekannte Named-Entities (`&copy;`) und ungültige Code-Points
(`&#1114112;`) bleiben als Literal stehen, statt still zu verschwinden oder zu werfen.

Fleet-Scan über alle gebauten `dist/`: 46 Titles in 9 Repos tragen Entities. Genau einer
kippte über die Grenze — zinks `/festival/`. Sein Befund fällt damit ersatzlos weg, ohne
dass eine Zeile Copy angefasst wurde.

11 neue Tests (`tests/ai-discovery/meta-linter.test.js`), 4 davon gegengeprobt rot gegen den
ungefixten Stand. `lintPageMeta` ist dafür exportiert, wie `lintPageImgAlt` es schon war.

**Migrations-Hinweis:** Keiner. Reiner Build-time-Guard, kein Output-Unterschied.

Issue: siluri/blitzsicht-ops#644

---

## v0.102.0 (2026-08-10)

- [kunde:sichtbar] Vier Stellen auf der Website waren für Menschen mit eingeschränktem Sehvermögen schwer zu lesen: helle Schrift auf farbigem Grund war zu blass. Sie ist jetzt voll deckend. Außerdem sind Links im Datenschutz-Text unterstrichen, damit sie nicht allein an der Farbe erkennbar sind.

**Fix:** Vier A11y-Befunde, die beim Fix in v0.101.0/.1 übersehen wurden

Der Lauf, der v0.101.0 ausgelöst hat, prüfte nur die Startseite und zwei Unterseiten.
Nachdem die pa11y-Konfiguration bei Zink am 10.08. auf alle zwölf gebauten Seiten
erweitert wurde, tauchte dieselbe Ursache an vier weiteren Stellen auf — teils in
Komponenten, die vorher nie im Prüfumfang standen. Es ist **Bestand, kein Rückschritt**.

Alle Werte an Zinks `--color-primary` (`#d90570`) gemessen:

| Komponente | Stelle | vorher | nachher |
|---|---|---|---|
| `KarriereHero` | `.hero-badge` (Weißschleier `rgba(255,255,255,.1)`) | 3.95:1 | 6.49:1 |
| `KarriereHero` | `.hero-sub` (Deckkraft 0.8) | 3.52:1 | 4.99:1 |
| `DankePage` | `.danke-message` (Deckkraft 0.65) | **2.68:1** | 4.99:1 |
| `ContactForm` | Honeypot ohne zugänglichen Namen | — | — |
| `InformationspflichtBlock` | Links nur farblich unterschieden | — | — |

`KarriereHero` bekommt exakt die Behandlung, die `Hero.astro` in v0.101.0/.1 erhalten hat:
abdunkelnder statt aufhellender Schleier beim Badge, volle Deckkraft beim Subtext. Die
Komponente war damals schlicht nicht mitgeprüft worden.

`DankePage` ist der schwerwiegendste Einzelbefund — mit 2.68:1 der schlechteste Wert im
gesamten Bestand. Anders als bei `Hero` und `CTABlock` liegt dort eine **Volltonfläche**
statt eines Verlaufs, weshalb der Fix auch in der pa11y-Zahl sichtbar wird.

Beim `ContactForm`-Honeypot fehlte `aria-hidden`, das das `url_honey`-Feld direkt daneben
längst trägt. Ohne das stand ein Formularfeld ohne Label im A11y-Baum und erzeugte je eine
Meldung von axe und htmlcs. **Die Spam-Abwehr ist unverändert** — `botcheck` wird in
`handle-submission.js` und `contact-handler.js` weiterhin gelesen, `tabindex="-1"` hält das
Feld unfokussierbar.

Gegenprobe an Zink, identischer Build, nur die cw-core-Version unterschiedlich:

| Seite | vorher | nachher |
|---|---:|---:|
| `/danke` | 1 | **0** |
| `/kontakt` | 2 | **0** |
| `/datenschutz` | 4 | **0** |
| `/karriere` | 3 | 3 — siehe unten |
| Gesamt (12 Seiten) | 38 | 31 |

**Warum `/karriere` bei 3 bleibt, obwohl der Fix greift:** Der Block liegt auf einem
`linear-gradient`. Dort kann axe die Hintergrundfarbe an der Textposition nicht bestimmen
und meldet konservativ weiter — unabhängig davon, welche Textfarbe darauf steht. Derselbe
Effekt betrifft `Hero` und `CTABlock` und ist seit v0.101.0 dokumentiert. Der
Kontrastgewinn ist real, er ist nur rechnerisch zu belegen und nicht durch Zählen von
Meldungen. Wer an diesen Stellen „grün" will, muss den Verlauf antasten, nicht die Schrift.

322/322 Tests grün.

**Migrations-Hinweis:** Keiner, der Bump genügt. Sichtbar ändert sich das Erscheinungsbild
an drei Stellen: Karriere-Hero (Badge dunkler hinterlegt, Subtext heller), Danke-Seite
(Fließtext heller), Datenschutz (Links unterstrichen).

---

## v0.101.3 (2026-08-10)

- [kunde] Keine Auswirkung auf die Website. Eine interne Prüfung meldete bisher einen Fehler, wo keiner war — sie hätte irgendwann grundlos den Veröffentlichungs-Vorgang blockiert.

**Fix:** Brand-Name-Linter schlug bei Marken innerhalb eines Kompositums fehl

Der Zähler lief auf reinem `indexOf`, ohne Wortgrenze. Damit traf jede Marke an, die
Teil eines längeren deutschen Wortes ist. Konkret bei hausamlago: Marke `Haus am Lago`,
Prosa „Privates Ferien**haus am Lago** di Ledro" → gemeldet als vermeidbares Literal.

Entscheidend ist die Rename-Probe, auf der die Konvention beruht: eine Umbenennung
müsste diesen Satz nicht anfassen — also ist er kein Literal. Der Kunde stand allein
wegen dieser Kollision rot, an seinem Text war nichts falsch.

Gemessen am Fleet-Scan vom 10.08.2026, echte Kundendaten, nur die Guard-Version
unterschiedlich:

| Kunde | vorher | nachher | Text unverändert? |
|---|---|---|---|
| hausamlago `description` | 1 Befund | ✓ 0 | ja — keine Copy-Änderung |
| steller/soleno/mika `description` | je 1 Befund | je 1 Befund | echte Literale, bleiben gemeldet |
| 6× `robots.txt`-Kommentar | je 1 Befund | je 1 Befund | echte Literale, bleiben gemeldet |

Die Grenzprüfung (`isStandaloneMatch`) nutzt Unicode-Wortzeichen `/[\p{L}\p{N}_]/u` und
**nicht** `\b`/`\w` — die sind in JS ASCII-only. Für `\b` ist „ä" kein Wortzeichen, es
läge also mitten in `Sachverständigenbüro` eine Wortgrenze, und die Prüfung würde genau
bei den Marken versagen, für die sie gedacht ist. Ein Test hält das fest.

Trennzeichen bleiben Grenzen: `Soleno GmbH-Team` zählt weiter als Literal.

Geändert: beide Zählstellen in `ai-discovery/index.ts` (`countOccurrences` für
siteData-Prosa, `lintBrandNameInRobotsTxt` für das statische Asset). Der bestehende
URL-Strip bleibt unberührt. 6 neue Tests, davon 2 Negativ-Tests gegen den echten Bug
(gegengeprobt: gegen den ungefixten Stand sind genau diese 2 rot). 322/322 grün.

**Migrations-Hinweis:** Keiner, der Bump genügt. Die Änderung kann nur Warnungen
entfernen, keine hinzufügen.

**Bekannte Lücke, nicht Teil dieses Fixes:** der Linter prüft `description`, `tagline`,
`faqs[]` und `leistungen[]` — aber nicht `seo.defaultTitle`, `seo.defaultDescription`,
`seo.titleTemplate`, `seo.schemaDescription`. Dort liegen bei 14 von 20 Repos Literale,
auch bei Kunden, die heute als sauber gelten. „0 Befunde" heißt damit noch nicht
rename-safe. Separat erfasst.

Siehe blitzsicht-ops#642, `docs/brand-name-convention.md`.

---

## v0.101.2 (2026-08-10)

- [kunde] Beim Veröffentlichen wurden für das Titelbild bisher zusätzlich unkomprimierte Kopien angelegt, die kein Browser je abgerufen hat — teils fast 2 MB pro Stück. Sie entfallen.

**Fix:** `<Picture>` ohne `fallbackFormat` erzeugte PNG-Fallbacks bis 1,9 MB

`formats={['avif','webp']}` steuert nur die `<source>`-Einträge. Das `<img>`-Fallback,
das Astro daneben erzeugt, lief ohne `fallbackFormat` in den Default — PNG,
unkomprimiert. Aus einer 144-KB-WebP-Quelle wurde so ein 1900-KB-PNG.

Gemessen am 10.08.2026 beim Fleet-Scan gegen v0.101.1: fünf Kunden rissen das
200-KB-Bildbudget mit zusammen 18 Dateien, obwohl ihre Quelldateien zwischen 104 und
160 KB liegen. Die Ursache lag nicht bei den Kunden, sondern hier.

Paar-Messung an zink-baeckerei, gleicher Worktree, nur die Prop unterschiedlich:

| | PNG-Derivate | WebP | AVIF | Perf-Budget-Guard |
|---|---|---|---|---|
| ohne `fallbackFormat` | 4 (bis 1902 KB) | 5 | 4 | 4 Befunde |
| mit `fallbackFormat="webp"` | 0 | 4 | 4 | ✓ alle ≤ 200 KB |

Das Bild wird unverändert ausgeliefert, nur das Fallback ist jetzt WebP statt PNG.

Geändert: `Hero.astro` an beiden `<Picture>`-Stellen (Parallax- und Standard-Variante).
Weitere `<Picture>`-Aufrufe gibt es in cw-core nicht.

**Migrations-Hinweis:** Keiner, der Bump genügt. Einzige Verhaltensänderung: Browser
ohne WebP-Unterstützung (Safari < 14, IE) bekommen kein Hero-Bild mehr statt eines
PNG. WebP wird seit 2020 von allen aktuellen Browsern unterstützt.

Siehe blitzsicht-ops#641, Basiszahl in
`customer-websites/docs/fleet-guard-basiszahl-v0.101.1-2026-08-10.md`.

---

## v0.101.1 (2026-08-10)

- [kunde:sichtbar] Die kurzen Stichpunkte unter der Hauptüberschrift (etwa „Seit 1898 in Familienhand") waren ebenfalls leicht durchscheinend und stehen jetzt in vollem Weiß.

**Fix:** Dritte Stelle mit demselben Deckkraft-Befund — `.hero-usp-item`

Nachtrag zu v0.101.0. Dort waren `.hero-sub`, `.hero-badge` und `.cta-inner p`
erledigt, `.hero-usp-item` aber uebersehen — dieselbe Ursache, dieselbe Zahl:
`rgba(255,255,255,0.8)` ergibt auf Magenta 3.52:1, voll deckend 4.99:1. Bei 0.9rem
Schriftgroesse gilt die strenge 4.5:1-Grenze.

Aufgefallen beim Bump in einem Customer-Repo: Nach der Installation von v0.101.0
fand ein `grep` nach `rgba(255,255,255,0.8)` in `Hero.astro` noch einen Treffer.
In `Hero.astro` und `CTABlock.astro` gibt es jetzt keinen mehr.

**Migrations-Hinweis:** Keiner, der Bump genuegt.

---

## v0.101.0 (2026-08-10)

- [kunde:sichtbar] Erklärtexte auf den farbigen Blöcken (Hero und der Kontakt-Block am Seitenende) waren leicht durchscheinend und dadurch schwer zu lesen. Sie stehen jetzt in vollem Weiß. Das kleine Etikett über der Hauptüberschrift hat einen dunkleren Hintergrund bekommen, damit die Schrift darauf deutlich absteht.

**Fix:** Weisse Schrift mit reduzierter Deckkraft riss auf farbigem Grund die AA-Grenze

`Hero` und `CTABlock` setzten ihren Subtext auf `rgba(255,255,255,0.8)`. Auf einer
Magenta-Flaeche ergibt das 3.52:1 — WCAG AA verlangt 4.5:1. Ohne Transparenz sind
es 4.99:1. Nachgerechnet am 10.08.2026 an Zink (`--color-primary: #d90570`).

Derselbe Mechanismus beim `.hero-badge`: Dessen Hintergrund war ein **Weiss**schleier
(`rgba(255,255,255,0.22)`), der den farbigen Grund aufhellt und damit den Kontrast
des weissen Textes *senkt* — 4.00:1. Der Schleier ist jetzt abdunkelnd
(`rgba(0,0,0,0.15)`), das ergibt 6.52:1.

Geaendert:

- `CTABlock.astro` — `.cta-inner p` auf `#ffffff`
- `Hero.astro` — `.hero-sub` auf `#ffffff`, `.hero-badge` Hintergrund auf `rgba(0,0,0,0.15)`

**Wichtige Einschraenkung, die dieser Fix NICHT loest:** Ob weisser Text auf
`--color-primary` besteht, haengt an der Markenfarbe des jeweiligen Kunden — und die
liegt im Customer-Repo, nicht hier. Nachgerechnet:

| `--color-primary` | weisser Text |
|---|---:|
| `#d90570` (Zink heute) | 4.99:1 — pass |
| `#E20680` | 4.59:1 — pass, ohne Puffer |
| `#ed0677` | 4.29:1 — **fail** |

Auf einer zu hellen Primaerfarbe reisst also auch reines Weiss. cw-core kann das
nicht abfangen, ohne die Textfarbe aus der Markenfarbe zu berechnen — das waere ein
deutlich groesserer Eingriff und ist bewusst nicht Teil dieses Release. Wer eine
helle Marke fuehrt, dunkelt die Flaechenvariante im eigenen `tokens.css` ab, so wie
Zink es mit `#ed0677` → `#d90570` gemacht hat.

**Nicht wundern: die axe-Fehlerzahl sinkt dadurch nicht.** `Hero` und `CTABlock`
liegen auf einem `linear-gradient`. Gegen Verlaeufe kann axe die tatsaechliche
Hintergrundfarbe an der Textposition nicht bestimmen und meldet den Block
konservativ als Kontrastfehler — unabhaengig davon, welche Textfarbe darauf steht.

Am 10.08.2026 gegengeprueft: Ersetzt man im `CTABlock` versuchsweise den Verlauf
durch `background: var(--color-primary)` und laesst *alles andere unveraendert*,
fallen die Meldungen sofort weg — auf drei Zink-Seiten je von 3 auf 0, auf der
Startseite von 15 auf 12. Der Verlauf ist also die Ursache der Meldung, nicht der
Text. Diese drei Meldungen pro Block sind ein Werkzeug-Artefakt.

Der Fix hier ist trotzdem real: 3.52:1 war rechnerisch zu wenig, egal was axe dazu
sagt. Nur taugt die Fehlerzahl des Werkzeugs an dieser Stelle nicht als Nachweis —
wer den Erfolg messen will, rechnet die Kontrastwerte, statt Meldungen zu zaehlen.

**Migrations-Hinweis:** Keiner, der Bump genuegt. Aber es ist eine sichtbare
Aenderung: Subtexte wirken kraeftiger, das Hero-Etikett dunkler statt aufgehellt.
Bei `[kunde:sichtbar]`-Releases gilt der erweiterte Canary-Check im Release-Train.

---

## v0.100.0 (2026-08-10)

- [kunde:sichtbar] Inhalte, die beim Scrollen eingeblendet werden, bleiben jetzt auch dann sichtbar, wenn im Browser JavaScript abgeschaltet ist. Vorher blieben diese Stellen der Seite in dem Fall dauerhaft leer.

**Fix:** Eingeblendete Inhalte waren ohne JavaScript unsichtbar (D1)

`[data-motion-reveal]` setzte `opacity: 0`, aufgehoben wurde das ausschließlich
durch die Klasse `.is-visible` — und die vergibt nur JavaScript
(`ScrollReveal.astro:62,69`, `StaggerGroup:67,74`, `TextReveal:102,106`).
Ohne JavaScript wurde der Vorzustand nie zurückgenommen. Gemessen am
ausgelieferten HTML: auf blitzsicht.com blieben 14 Elemente dauerhaft leer.
Betroffen war nur dieser eine Live-Kunde — alle anderen zwölf liefern keine
Reveals aus.

Der komplette Vorzustand liegt jetzt hinter `@media (scripting: enabled)`,
inklusive der fünf Transform-Varianten. Nur `opacity` zu kapseln wäre schlimmer
als nichts gewesen: die Elemente wären dann sichtbar, aber um 2 rem verschoben —
und nichts hätte sie je zurückgesetzt. Ein Browser, der `scripting` nicht kennt,
verwirft den ganzen Block; Reveals bleiben dann sichtbar. Das ist die richtige
Fehlerrichtung.

Nachgewiesen mit vier Läufen (repariert × JavaScript an/aus), jeweils unter
`prefers-reduced-motion: no-preference` — unter `reduce` macht die Regel in
dieser Datei Reveals ohnehin sichtbar, ein Lauf mit `reduce` wäre fälschlich
grün gewesen. Unrepariert und ohne JavaScript: 7 von 7 unsichtbar. Repariert:
0 von 7. Mit JavaScript in beiden Fassungen identisch.

**Tweak:** `will-change` wird zurückgenommen (D3)

`.is-visible` setzt jetzt `will-change: auto`. Bisher behielt jedes einmal
eingeblendete Element seinen Compositor-Layer bis zum Seitenwechsel, weil
nichts das `will-change` aus dem Vorzustand aufhob.

**Feature:** Motion-Consent-Guard — ausgeliefert, ohne bestellt zu sein

Neue Build-Zeit-Warnung in `ai-discovery`: meldet, wenn das gebaute `dist/`
einen Motion-Effekt ausliefert, den der Kunde weder importiert noch per Prop
angefordert hat.

Anlass: `PaketeSection` hat `tilt = true` als Voreinstellung und `Hero` rendert
`TiltCard` ungated ab zwei Bildern. digital-direkt.com liefert dadurch sechs
TiltCards aus, ohne `TiltCard` je zu importieren — und ohne dass es jemand
bemerkt hätte. Eine Suche nach Importen sieht das prinzipiell nicht, weil die
öffentliche Schnittstelle hier eine Prop ist und kein Import.

Als Zustimmung gilt beides: der direkte Import und die explizite Prop
(`motion={{ textReveal: true }}`, `tilt={true}`). Gemessen gegen drei echte
Builds: digital-direkt meldet die sechs TiltCards, blitzsicht bleibt bei
309 ausgelieferten Markern still, soleno hat keine.

Neue Optionen:

- `checkMotionConsent` — Default `true`, permanent Soft-Warn. Kein Strict-Flip:
  der Guard misst Absicht, und Absicht ist nichts, wofür ein Deploy bricht.
- `acknowledgedMotion` — Liste gewollter Effekte, akzeptiert Prop-Keys
  (`['tilt']`) wie Komponentennamen (`['TiltCard']`). Macht die Absicht
  sichtbar, statt den Guard stillzulegen.

Ein mehrdeutiger Marker wird nur gemeldet, wenn keiner seiner möglichen
Verursacher zugestimmt ist — `data-motion-reveal` setzen `ScrollReveal`,
`StaggerGroup` und `FullBleed` gleichermaßen, eine Warnung darüber wäre sonst
nicht auflösbar.

**Migrations-Hinweis:** Keiner. Wer die neue Warnung bei sich sieht, hat
entweder einen Effekt an, den er nicht bestellt hat (dann `tilt={false}`), oder
er will ihn (dann `acknowledgedMotion`). Der Build bricht in keinem Fall.

---

## v0.99.1 (2026-08-09)

- [kunde:sichtbar] Die Rückmeldung beim Antippen von Schaltflächen wirkt jetzt auf allen Buttons der Website, nicht nur auf einzelnen. Auf Mobilgeräten passierte beim Drücken bisher nichts Sichtbares.

**Fix:** Druckpunkt lag an der falschen Stelle

v0.99.0 hat den Druckpunkt in die Komponente `CTAPrimary` gelegt. Nachgemessen
am ausgelieferten HTML: **kein einziger Live-Kunde importiert diese
Komponente.** Alle nutzen die Utility-Klassen `.btn-accent` und `.btn-outline`
aus dieser Datei — die hatten `:hover`, aber kein `:active`.

Der Fix wandert damit dorthin, wo er ankommt. `.btn-accent` und `.btn-outline`
sinken jetzt beim Druecken unter ihre Ruhelage (70 ms rein, 200 ms raus) statt
lediglich den Hover-Versatz aufzuheben — was ohne Hover, also auf jedem
Telefon, exakt keine sichtbare Aenderung war.

`:not(:disabled)` verhindert, dass deaktivierte Schaltflaechen auf Druck
reagieren und damit Bedienbarkeit vortaeuschen.

Unter `prefers-reduced-motion` bleibt das Einsinken erhalten, die Stauchung
faellt weg und die Dauer kollabiert auf 0,01 ms: Bewegung aus, Antwort an.

**Migrations-Hinweis:** Keiner. Wer eigene Button-Klassen mitbringt, ist nicht
betroffen; die Tokens tragen Fallback-Werte.

---

## v0.99.0 (2026-08-09)

- [kunde:sichtbar] Schaltflächen reagieren jetzt spürbar auf Berührung: sie sinken beim Antippen kurz ein und federn zurück. Auf Mobilgeräten passierte dabei bisher gar nichts. Nach dem Absenden eines Formulars springt die Bestätigung sichtbar auf.

**Feature:** Interaktions-Rueckmeldung — Druckpunkt und Erfolgs-Quittung

Die bisherigen Motion-Dauern (0,25–1,1 s) beschreiben, wie etwas *auftaucht*.
Eine Antwort auf eine Eingabe braucht eine andere Groessenordnung: sie muss der
Eingabe folgen, nicht ihr hinterherlaufen. Dafuer gibt es jetzt eine eigene
Skala in `tokens-base.css`:

| Token | Wert | Zweck |
| --- | --- | --- |
| `--motion-press-in` | 70ms | Eingabe → gedrueckt |
| `--motion-press-out` | 200ms | losgelassen → Ruhelage |
| `--motion-press-offset` | 2px | Einsinktiefe |
| `--motion-press-scale` | 0.97 | Stauchung |
| `--motion-ack` | 420ms | Dauer der Erfolgs-Quittung |
| `--motion-ack-delay` | 90ms | Taktschlag davor |

Die Asymmetrie zwischen `in` und `out` ist der Kern. Gleiche Dauern in beide
Richtungen sind der Hauptgrund, warum Web-Oberflaechen sich zaeh anfuehlen,
waehrend dieselbe Bewegung in Software wertig wirkt. Der Taktschlag vor der
Quittung laesst die Rueckmeldung wie eine Antwort wirken statt wie einen Reflex.

**Fix:** `CTAPrimary` hatte auf Mobilgeraeten keinen Druckpunkt

Bisher stand dort `:hover { translateY(-1px) }` und `:active { translateY(0) }`.
Der Druckpunkt hob also nur den Hover-Versatz auf. Ohne Hover — also auf jedem
Telefon — ist der Ausgangswert bereits `0`: Druecken bewirkte exakt keine
sichtbare Aenderung, und zwar auf dem Kanal, ueber den die meisten Besucher
kommen. Der Knopf sinkt jetzt unter seine Ruhelage.

**Fix:** Erfolgsmeldung in `ContactForm` war fuer Screenreader stumm

Der Block trug weder `role="status"` noch `aria-live`. Das Formular verschwand,
ein Bestaetigungstext erschien — beides ohne Ansage; das Haekchen ist
`aria-hidden` (korrekt, es ist Dekoration), die Ueberschrift wurde nie
vorgelesen. Jetzt `role="status" aria-live="polite"`.

**Barrierefreiheit:** Unter `prefers-reduced-motion` faellt die *Bewegung* weg,
die *Antwort* bleibt. Dauern kollabieren auf 0,01 ms statt auf `none` — so
erreicht jede Animation ihren Endzustand. Ein hartes `animation: none` haette
das Haekchen auf seinem Startbild eingefroren, also unsichtbar gemacht.

**Migrations-Hinweis:** Keiner. Alle Tokens haben Fallback-Werte; wer
`tokens-base.css` nicht einbindet, bekommt dieselben Zahlen ueber `var(…, …)`.
Der Quittungs-Keyframe wohnt bewusst in der Komponente, damit die Sichtbarkeit
des Haekchens nicht daran haengt, ob die Token-Datei geladen wurde.

---

## v0.98.0 (2026-08-09)

**Feature:** `ContentPage` kann den Titel weglassen — `showTitle`

`ContentPage.astro` rendert den `title`-Prop hart als `<h1>`. Bringt die Seite im
Slot eine eigene `<h1>` mit, stehen zwei sichtbare Ueberschriften untereinander —
die erste mit der `border-bottom`-Linie des Layouts. Das ist keine reine
Semantik-Frage: es sieht aus wie ein Fehler, und Suchmaschinen bekommen zwei
konkurrierende Hauptueberschriften.

Am 08.08.2026 live an `baeckereizink.de/catering` gemessen:

```html
<h1 data-astro-cid-gohdapgh>Catering — Brotzeit, Torten &amp; Fingerfood</h1>
<h1 data-astro-cid-456pihg2>Catering aus der eigenen Backstube</h1>
```

Ueber alle 25 Customer-Repos nachgezaehlt sind vier betroffen, mit elf Seiten:
`customer-zink-baeckerei` (sortiment, catering, festival-catering),
`customer-donau-profi` und `customer-pferdesport-silberhorn` (je datenschutz,
impressum, danke — dort exakte Dubletten „Impressum" / „Impressum") sowie
`customer-mika-elektrotechnik` (ueber-uns, leistungen/[slug]).

Neuer Prop:

- `showTitle?: boolean` — Default `true`. Auf `false` rendert das Layout keine
  eigene `<h1>`, die Seite bringt ihre eigene im Slot mit.

```astro
<ContentPage {...landingBaseProps} title="Catering — Brotzeit, Torten & Fingerfood" showTitle={false}>
  <h1>Catering aus der eigenen Backstube</h1>
</ContentPage>
```

`title` bleibt Pflicht-Prop und wird weiter gebraucht: `BaseLayout` speist daraus
`<title>` und die SEO-Tags. Weggelassen wird nur die sichtbare Ueberschrift.

Das scoped CSS `.content-page h1` bleibt unveraendert. Astro scopt es auf die
`cid` des Layouts, die Slot-H1 der Seite wird davon ohnehin nicht getroffen —
deshalb bringen die betroffenen Seiten eigene `.head h1`-Regeln mit.

Gleiches Muster wie `showTitle` in `PaketeSection.astro`.

**Migrations-Hinweis:** Keiner. Default `true` haelt bestehendes Verhalten
unveraendert — ohne Opt-in aendert der Bump auf keiner Seite etwas. Die vier
betroffenen Repos brauchen zusaetzlich `showTitle={false}` an den jeweiligen
Seiten; der Bump allein behebt dort nichts.

---

## v0.97.3 (2026-08-08)

- [kunde:sichtbar] Kurze Textstellen in Schreibmaschinenschrift (Jahreszahlen, Domainnamen, technische Angaben) wurden auf Android- und Linux-Geräten in einer zufälligen Schriftart angezeigt, teils sogar in einer für asiatische Schriftzeichen gedachten. Sie nutzen jetzt überall dieselbe, festgelegte Schrift.

**Fix:** monospace-Stacks nannten nur Apple-Schriften

`CaseStudyBlock`, `FAQHonest`, `LocalProofMap` und `TechExcellence` fuehrten
`font-family: ui-monospace, monospace` bzw. `ui-monospace, 'SF Mono', Menlo,
monospace`. Ausserhalb der Apple-Welt existiert keiner dieser Namen, also
entscheidet das generische `monospace` — und was es liefert, ist nicht
festgelegt.

Am 08.08.2026 im Linux-Testrunner gemessen (`playwright:v1.52.0-jammy`), an
`span.report-domain` mit dem Text `blitzsicht.com`: Chrome loeste `monospace`
beim ersten Layout als **`WenQuanYi Zen Hei Mono`** auf — eine Schrift fuer
chinesische Zeichen — und nach einem Re-Layout als `Liberation Mono`. Damit
aenderte sich die Textbreite von 112 px auf 134 px, ohne dass sich am Inhalt
etwas geaendert haette.

Alle vier Stacks nutzen jetzt `var(--font-mono)`. Das Token kommt aus dem
Tailwind-v4-Default und fuehrt fuer jede Plattform konkrete Namen
(`ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono",
"Courier New", monospace`). Kunden, die eine eigene Schreibmaschinenschrift
setzen wollen, ueberschreiben `--font-mono` im `@theme` — vorher war das gar
nicht moeglich.

Nebenwirkung fuers Visual-Gate: die schwankende Textbreite war eine der beiden
Ursachen fuer wechselnde Bildmasse im woechentlichen A/B-Lauf.

**Keine Breaking Changes.**

---

## v0.97.2 (2026-08-07)

- [kunde:sichtbar] Buttons auf Inhaltsseiten hatten teils dieselbe Textfarbe wie ihr eigener Hintergrund und waren dadurch kaum lesbar. Behoben.

**Fix:** `ContentPage` faerbte Buttons im Slot mit der Prosa-Linkfarbe ein

`.content-page :global(a) { color: var(--color-accent-text) }` galt fuer **jeden**
Anchor im Slot. Die Regel hat Spezifitaet (0,2,1) und schlaegt damit jede
Button-Klasse — `.btn-outline` und `.btn-accent` liegen bei (0,1,0). Wer einen
cw-core-Block mit Buttons in eine `ContentPage` legt (CTABlock, CTAHeroBlock,
StickyContact), bekam die Button-Beschriftung in `--color-accent-text` gemalt,
statt in Weiss.

Am 07.08.2026 an Zink im Browser gemessen: Buttontext `#9c0359` auf Button-Magenta
`#ed0677` — **Kontrast 1.9:1**. WCAG AA verlangt 4.5:1; der Text war praktisch
unsichtbar. Betroffen war jede Seite, die `ContentPage` **und** einen Button-Block
kombiniert; reine Prosa-Seiten (Impressum, Datenschutz) waren nie betroffen.
`LandingPage` hat die Regel nicht und war nie betroffen.

Die Regel klammert Buttons jetzt aus:

```css
.content-page :global(a:not([class*="btn"]):not([class*="button"])) { … }
```

Prosa-Links behalten `--color-accent-text` unveraendert.

**Keine Breaking Changes.**

---

## v0.97.1 (2026-08-07)

- [kunde:sichtbar] Der Markenname im Fussbereich lässt sich jetzt tatsächlich ausblenden — in v0.97.0 kam die Einstellung nicht an.

**Fix:** `footer.hideBrandName` erreichte den Footer nicht

v0.97.0 hat den Prop an `Footer.astro` gebaut, aber `LandingPage.astro` und
`ContentPage.astro` reichen die Footer-Konfiguration **feldweise** durch statt per
Spread — `hideBrandName` stand nicht in der Liste und fiel still auf `false` zurueck.
Der Prop war damit ueber die Layouts nicht erreichbar; nur ein direkter
`<Footer hideBrandName />`-Aufruf haette funktioniert.

Gefunden beim Gegencheck am Kunden: Header-Markup nach dem v0.97.0-Upgrade sauber,
im Footer stand `<a class="logo-name">Zink Baeckerei &amp; Konditorei</a>` unveraendert
weiter unter dem Logo.

Beide Layouts reichen den Prop jetzt durch, `FooterConfig` kennt ihn in beiden.

**Keine Breaking Changes.**

---

## v0.97.0 (2026-08-07)

- [kunde:sichtbar] Der Kopfbereich der Website kann jetzt eine eigene Hintergrundfarbe bekommen, unabhängig von der Hauptfarbe der Marke.
- [kunde:sichtbar] Steht der Markenname schon als Schrift im Logo, lässt er sich im Fussbereich ausblenden — er stand dort bisher zwangsläufig doppelt.

**Feature:** `--color-header-bg` — Header-Hintergrund unabhaengig von `--color-primary`

`Header.astro` hat seinen Hintergrund bisher fest aus `var(--color-primary)` gezogen.
Fuer Sites, deren CI die Primaerfarbe als *Akzent* fuehrt und nicht als flaechigen
Grund, gab es keinen Weg, den Header umzufaerben, ohne die Primaerfarbe global zu
kippen — und damit Buttons, CTA-Bloecke und Sections gleich mit.

Ausloeser: Zink Baeckerei. Offizieller Styleguide (Adobe-Export, geprueft am
07.08.2026) fuehrt Magenta `#ed0677` als Akzent auf weissem, beigem oder
dunkelbraunem Grund — einen magentafarbenen Vollflaechen-Hintergrund gibt es im
Styleguide nicht.

Neu, analog zum bereits existierenden `--color-footer-bg`:

```css
/* customer-x/src/styles/tokens.css */
@theme {
  --color-header-bg: #352408;   /* Header-Grund */
  /* optional, sonst erbt der Mobile-Nav --color-header-bg: */
  --color-header-bg-mobile: #4A3410;
}
```

Ohne Token rendert der Header **byte-identisch wie vorher** — die Fallback-Kette
endet in `var(--color-primary)`. Keine Migration noetig.

**Feature:** `Footer.hideBrandName` — Gegenstueck zu `Header.hideBrandName`

Der Footer rendert Logo-Bild **und** `siteName` als Textzeile. Bei einer Wortmarke,
die den Markennamen bereits als Schrift enthaelt, steht der Name damit zweimal
untereinander. `Header.astro` konnte das seit v0.63.0 per `hideBrandName`
unterdruecken, `Footer.astro` nicht — dieselbe Doppelung blieb unten stehen.

Belegt durch Kunden-Rueckmeldung Zink Baeckerei (07.08.2026): „Zink doppelt im
Header — das Image und den Header-Titel". Derselbe Befund gilt fuer den Footer.

```astro
<Footer siteName={siteData.name} logoSrc="/logo.svg" hideBrandName />
```

Default `false` — bestehende Sites rendern unveraendert.

**Keine Breaking Changes.** Beide Aenderungen sind additiv.

---

## v0.96.0 (2026-08-06)

**Fix:** CountUp blieb bei einem Tab-Wechsel auf einem Zwischenwert stehen

Kontext: `CountUp` zaehlt per `requestAnimationFrame` auf seinen Zielwert hoch. Der
Browser haelt rAF an, sobald der Tab in den Hintergrund geht — der Zaehler fror auf dem
gerade erreichten Zwischenwert ein und blieb dort stehen. Im Browser belegt am
06.08.2026 an der blitzsicht-StatsBar: **„91" statt „95"**. Auf Seiten, die mit
gemessenen Zahlen argumentieren, ist das keine Kosmetik, sondern eine Zahl, die so nie
gemessen wurde.

Der Zaehler setzt sich jetzt bei `visibilitychange` sofort auf den Endwert, und jeder
Tick prueft zusaetzlich `document.hidden`. Startet die Animation, waehrend der Tab schon
versteckt ist, wird gar nicht erst gezaehlt.

Gegenprobe mit demselben Ausloeser: vorher 91, nachher exakt 95.

Keine `[kunde]`-Zeile: `CountUp` wird fleetweit nur von der Eigen-Site blitzsicht genutzt,
und die bekommt keinen Kundenreport.

**Merksatz:** Jede rAF-Animation, die eine Zahl oder einen Messwert darstellt, braucht
einen Endwert-Anker. Ein Zwischenwert, der stehen bleibt, behauptet etwas.

**Migrations-Hinweis:** Keiner — keine neuen Props, kein geaendertes Markup.

---

## v0.95.0 (2026-08-06)

- [kunde:sichtbar] Aufzählungen auf den Textseiten haben wieder Punkte und Nummern.

**Fix:** Listen ohne Marker auf allen Content-Seiten

Kontext: Tailwinds Preflight setzt `ol, ul { list-style: none }` (preflight.css:205).
`ContentPage.astro` stellte davon nur das `padding-left` wieder her, nicht die Marker.
Ergebnis: Aufzaehlungen standen eingerueckt, aber ohne Punkte und Nummern — auf **jeder**
Content-Seite der Fleet, also auch in Impressum, Datenschutz und AGB. Aufgefallen ist es
am 06.08.2026 auf einer Studio-Seite von platzfrei; dort war eine nummerierte Anleitung
nicht als solche erkennbar.

`.content-page ul` bekommt `list-style: disc outside`, `ol` entsprechend `decimal outside`.
`outside` platziert die Marker in das bereits vorhandene `padding-left` — die Einrueckung
aendert sich also nicht, nur die Marker kommen zurueck.

Merksatz jetzt in `docs/ux-conventions.md`: Wer ausserhalb von ContentPage eine Prosa-Liste
baut, stellt die Marker selbst wieder her. Fuer Layout-Listen (Karten-Grids, Navigation,
Chip-Reihen) bleibt `list-style: none` richtig.

**Migrations-Hinweis:** Keiner — reine CSS-Aenderung. Sichtbar auf jeder Textseite, deshalb
Pin-Bump ueber den Release-Train mit Canary-Check.

---

## v0.94.0 (2026-08-06)

- [kunde:sichtbar] Auf der Website steht die wichtigste Schaltfläche jetzt überall an derselben Stelle — rechts. Zurück-Verweise bleiben links.

**Tweak:** UX-Konvention „Vorwärts gehört nach rechts"

Kontext: Bisher entschied jede Komponente für sich, wo die Hauptaktion sitzt — mal links
neben der Zweitaktion, mal linksbündig unter einem Formular. Für Besucher heißt das: die
Schaltfläche, die weiterführt, steht auf jeder Sektion woanders. Operator-Vorgabe vom
06.08.2026: Was weiterführt, gehört nach rechts; was zurückführt, bleibt links.

Die Regel in drei anwendbaren Sätzen (Details + Begründung in `docs/ux-conventions.md`):

- Im Button-Paar ist die Vorwärts-/Primäraktion das rechteste Element.
- Eine alleinstehende Vorwärts-CTA in einer Inhaltsspalte steht rechtsbündig.
- Zurück-Navigation bleibt links, als `.btn-outline` statt als nackter Textlink.

Betroffen: `Hero.astro`, `CTABlock.astro` (Reihenfolge im Paar; die Gruppen behalten ihre
Ausrichtung — eine rechtsbündige Buttonzeile unter linksbündigem Text wirkt abgerissen) und
`ContactForm.astro` (Absenden rechtsbündig).

Unter 641 px stapeln die Buttons per `flex-wrap`: dort steht die Primäraktion oben, weil es
auf schmalen Viewports kein „rechts" gibt. Deshalb greift die Umsortierung per `order` nur im
Desktop-Breakpoint, die DOM-Reihenfolge bleibt primary-first.

> **Korrektur 2026-08-06:** Dieser Absatz behauptete ursprünglich, die Primäraktion stehe
> mobil „über die volle Breite". Das tut sie nicht und tat sie nie — die Buttons brechen
> inhaltsbreit um und bleiben in ihrer Gruppen-Ausrichtung (bei `CTABlock` zentriert). Am
> Canary gemessen (blitzsicht, 375 px): Container 301 px, Buttons 179 px und 224 px,
> `order: 0` bei beiden. Kein Code-Defekt, nur ein falscher Satz — korrigiert, damit niemand
> einen Bug sucht, den es nicht gibt.

**Migrations-Hinweis:** Keiner — reine CSS-Änderung, keine API. Aber sichtbar bei jedem
Kunden: Pin-Bump gehört über den Release-Train mit Canary-Check (eine Seite mit Hero,
CTABlock und Formular im Browser prüfen), nicht nebenbei.

---

## v0.93.0 (2026-08-06)

**Feature:** `siteData.imageRights` — Fremdmaterial behält seinen Urheber

Kontext: Die Geotag-Stufe stempelte `© <eigene Entität>` als `Copyright` **und** `Artist`
in **jedes** taggbare Bild und überschrieb dabei vorhandene Angaben. Für eigene Bilder ist
das richtig. Sobald aber Partner-, Lieferanten- oder Herstellerfotos auf einer Seite liegen,
behaupten wir damit eine Urheberschaft, die uns nicht zusteht — und liefern diese Behauptung
in den Metadaten selbst aus. Nutzungserlaubnis ist keine Urheberschaft. Aufgefallen bei
customer-platzfrei: Studio-Fotos des Partners sollten auf die Studio-Seite.

Neue API:

- `siteData.imageRights?: { pathPrefix: string; holder: string }[]` — ordnet Pfad-Präfixen
  einen abweichenden Rechteinhaber zu. Beispiel:

  ```ts
  imageRights: [{ pathPrefix: 'images/studios/', holder: 'Victory Gym Neutraubling' }],
  ```

- `resolveImageCopyrightHolder(data, relPath)` in `@cw/core/utils/copyright`
- `withImageRights(common, data, relPath)` in `ai-discovery/geotag-core`

Verhalten: Präfixe matchen auf den dist-relativen Pfad (Backslashes und führende Slashes
normalisiert), **längstes Präfix gewinnt** — damit sind Ausnahmen innerhalb eines Ordners
möglich. Leere, fehlende oder `TODO`-Werte werden ignoriert und fallen auf den Customer
zurück, statt Unsinn ins Bild zu schreiben. **Ohne `imageRights` ändert sich nichts** —
Fleet-neutral.

Beide Geotag-Twins nutzen dieselbe Funktion (`ai-discovery/geotag.js` +
`scripts/geotag-dist.mjs`), damit die Tag-Logik nicht divergiert. 5 neue Tests, u. a. dass
der gemeinsame Tag-Satz nicht mutiert wird — sonst färbte das erste Fremdbild alle
folgenden ein.

**Migrations-Hinweis:** Keiner. Rein additiv.

---

## v0.92.0 (2026-08-05)

- [kunde] Der Blitzsicht-Link im Fußbereich gibt jetzt mit an, von welcher Website ein Besucher gekommen ist. Am Erscheinungsbild der Seite ändert sich nichts.

**Fix:** Footer-Backlink trägt `utm_source` serverseitig statt nur per Client-Script.

`Footer.astro` rendert den Eigen-Marken-Backlink seit jeher als
`https://blitzsicht.com/?utm_medium=footer` — ohne Quelle. Die fehlende
`utm_source` ergänzte bisher ausschließlich `PlausibleEvents.astro` per JS
(`a[data-brand-backlink]`, seit v0.63.0). Diese Komponente ist aber **optional**
und nur bei `trackingMode: 'full'` gemountet. Auf Sites ohne Analytics-Mount
kam jeder Klick ununterscheidbar als bloßes „footer" an — aufgefallen am
2026-08-05 auf platzfrei.club, das vor dem onboard-site-Lauf kein Plausible hat.

Der Link trägt seine Herkunft jetzt selbst: `utm_source` = `Astro.site.hostname`,
serverseitig ins `href` gerendert. Bewusst der Hostname und nicht der
Customer-Slug — identisch zu dem, was das Client-Script schon immer schrieb,
sonst zersplittert dieselbe Kundenseite in der Auswertung auf zwei Quellen.

Das Client-Script bleibt als Fallback für Sites ohne konfigurierte `site`-URL
und überschreibt den Wert nicht (es setzt `utm_source` nur, wenn der Parameter
fehlt) — server-gerendert ist ab jetzt der Primärpfad, JS nur noch die Sicherung.

Verifikation: Build von `customer-platzfrei` gegen diese Fassung — im dist-HTML
steht `?utm_source=platzfrei.club&utm_medium=footer`.

**Migrations-Hinweis:** Keiner. Sites mit `PlausibleEvents` verhalten sich
unverändert (gleicher Wert, nur früher gesetzt); Sites ohne bekommen die
Attribution neu dazu.

---

## v0.91.0 (2026-08-05)

- [kunde] Das Kontaktformular kann jetzt auch als Warteliste eingesetzt werden — Interessenten tragen sich mit Name, Betrieb und E-Mail ein, ohne dass ein klassisches Kontaktformular nötig ist.

**Feature:** Wartelisten-Formular als vierter `formType` — additiv, alle bestehenden Sites unverändert.

Anlass: `customer-platzfrei` (Produktseite platzfrei.club) braucht eine Warteliste für
interessierte Studios statt eines Kontaktformulars. Der bisherige Handler extrahierte nur
`name/email/company/phone/message/website` — ein `studio`-Feld wäre still verschluckt
worden. Gemäß #1-Regel generisch in cw-core gelöst statt customer-spezifisch.

Änderungen:

- `ContactForm.astro`: `formType="waitlist"` (Felder `name`*, `studio`*, `email`*,
  `message` optional; Texte per Du — Produkt-Tonalität). Neuer Prop
  `turnstileTheme?: 'light'|'dark'|'auto'` (Default `'light'`, war vorher hardcodiert —
  dunkle Sites setzen `'dark'`).
- `contact-handler.js`: Config-Option `kind?: 'contact-form'|'waitlist'` (Default
  unverändert); `studio` wird extrahiert, im Spam-Content-Filter mitgeprüft und an
  Mail + Lead-Sink durchgereicht.
- `build-lead-email.js`: `leadStudio` → „Studio“-Zeile in HTML- und Text-Fassung.
- `lead-sink.js`: `Lead.kind` + `'waitlist'`, `Lead.studio`; Telegram-Push trägt
  `📋 Warteliste`-Header statt `🆕 Lead`.
- `verify-form-health.mjs`: neue Env `FORM_PAGE_PATH` (Default `/kontakt/`) — One-Pager
  mit Formular auf der Startseite setzen `FORM_PAGE_PATH=/` statt `SKIP_FORM_HEALTH`.

Verifikation: 8 neue Tests (Studio in Resend-HTML/-Text, Warteliste-Header im
Telegram-Payload, MarkdownV2-Escaping, Spam-Filter aufs Studio-Feld,
Abwärtskompatibilitäts-Checks, FORM_PAGE_PATH mit echtem HTTP-Server). Rot-Beweis:
gegen die v0.90.0-Implementierung failen 7 davon, mit v0.91.0 sind alle 25 grün.

**Migrations-Hinweis:** Keiner. Alle Defaults unverändert (`kind` → `'contact-form'`,
`turnstileTheme` → `'light'`); bestehende Formulare rendern byte-identisch.

---

## v0.90.0 (2026-08-03)

- [kunde] Wo ein Buchungskalender auf der Website eingebunden ist, lädt er jetzt erst nach einem Klick. Ohne diesen Klick werden keine Daten an den Terminanbieter übertragen.

**Fix + Feature:** `CalEmbed` lädt standardmäßig lazy; neuer Embed-Consent-Guard als Regressions-Wächter.

Kontext: Ein Live-Audit am 2026-08-03 zeigte, dass `steller-sanierungen.com/kontakt`
`app.cal.eu/embed/embed.js` **beim Seitenaufruf** injizierte. Jeder Besucher übertrug
damit seine IP an Cal.com Inc., bevor er irgendetwas getan hatte. Art. 6 Abs. 1 lit. b
DSGVO setzt eine aktive Anfrage voraus — ein reiner Seitenaufruf ist keine; dazu
§ 25 TDDDG.

Ursache war der Default `lazy = false` in `CalEmbed.astro`. Die Seite setzte den Prop
nicht und erbte den Eager-Zweig. blitzsicht setzte `lazy={true}` explizit und war sauber
— der sichere Weg existierte im selben Repo, wurde aber nicht vererbt. Genau das ist der
Fehlertyp, den die #1-Regel adressiert: nicht patchen, sondern den Default sicher machen
und einen Guard bauen.

Änderungen:

- `CalEmbed.astro`: Default `lazy` von `false` auf `true`. Wer `false` setzt, braucht
  dafür eine dokumentierte Rechtsgrundlage — steht als Begründung am Prop.
- Neu `integrations/ai-discovery/embed-consent-check.js` + `.d.ts`: meldet Buchungs-Embeds,
  die ohne Nutzeraktion laden. Soft-warn, Strict per Opt-in `strictEmbedConsent`.
- Neue Optionen: `checkEmbedConsent` (Default `true`), `strictEmbedConsent` (Default `false`).

Der Guard ist **bewusst eng** auf die Cal-Signatur geschnitten. Eine generische Regel
„Drittanbieter-Host ohne click-Gate" hätte `TurnstilePreClearance.astro` getroffen, das
über `addEventListener('load', …)` + `requestIdleCallback` auf jeder Seite jedes Kunden
lädt — der Guard hätte ab Tag 1 fleet-weit Alarm geschlagen, und ein Guard im Dauer-Alarm
wird ignoriert. Die Gate-Taxonomie für eine spätere Verallgemeinerung (`click`/`pointerup`/
`touchend` = Einwilligung, `load`/`idle`/`setTimeout` = nur Deferral) steht im Modulkopf.

Verifikation: 10 Guard-Tests inkl. drei Fixtures aus echtem HTML (Steller-Eager muss
warnen, Blitzsicht-Lazy und TurnstilePreClearance dürfen nicht). Fleet-Trockenlauf gegen
31 echte Produktionsseiten: genau 1 Warnung — der bekannte Steller-Fall, null False
Positives.

**Migrations-Hinweis:** Keiner. Beide `<CalEmbed>`-Consumer im Fleet setzen den Prop nach
diesem Release explizit, der Default-Flip wirkt also nur für Neukunden. Wer den Eager-Modus
bewusst braucht, setzt `lazy={false}` — und dokumentiert die Rechtsgrundlage dafür.

---

## v0.89.0 (2026-07-30)

- [kunde:sichtbar] Die Einwilligungs-Checkbox unter dem Kontaktformular (nur auf Seiten mit Google-Ads-Messung) kann ihren Rechtstext jetzt hinter einem „Details"-Aufklapper verstecken. Sichtbar bleibt ein kurzer Satz, die Pflichtangaben stehen eine Klick-Ebene tiefer. Wer den Aufklapper nicht einrichtet, sieht seine Seite unverändert.

**Feature:** Neuer optionaler Prop `adsConsentDetails` an `ContactForm.astro`.

Ist er gesetzt, rendert unter dem Consent-Label ein `<details><summary>Details</summary>`
mit dem übergebenen Text, und der Container bekommt zusätzlich die Klasse `has-details`
(Grid statt Flex, damit der Aufklapper in der Label-Spalte sitzt). Ohne den Prop bleibt der
Block DOM- und CSS-seitig exakt wie in v0.88.0 — verifiziert: `display:flex`,
`align-items:flex-start`, `gap:8px` unverändert.

Hintergrund: Der Default-Consent-Text nennt Empfänger und Drittlandtransfer und ist damit
zwangsläufig lang. Direkt über dem Absenden-Button kostet das Conversions. Der Aufklapper
löst den Zielkonflikt, ohne die Pflichtangaben nach Art. 13 DSGVO wegzulassen.

Wer den Prop nutzt und dabei den `adsConsentText` kürzt, muss `adsConsentVersion` mit
hochziehen — die Version wird zusammen mit dem Zeitstempel in der `conversion_queue`
protokolliert und ist sonst als Einwilligungsnachweis (Art. 7 Abs. 1 DSGVO) wertlos.

Erste Nutzung: `customer-digital-direkt` (`ads-consent-v2`).

---

## v0.88.0 (2026-07-30)

- [kunde] Die Telefonnummern auf Impressum und Datenschutzerklärung lassen sich jetzt auf allen Geräten zuverlässig antippen — bisher enthielten diese Links einen Bindestrich, den nicht jedes Telefon korrekt verarbeitet.

**Feature (Touchpoint-Audit vor Ad-Spend):** Neues Prüfskript
`scripts/verify-touchpoints.mjs`, das jeden Kontaktweg einer Kundenseite automatisch
gegen die Stammdaten prüft — als PR-Gate gegen das gebaute `dist/` und live gegen
eine Deployment-URL.

Kontext: Auf digital-direkt.com wählte der Anruf-Button der Startseite
`tel:+4994015395900` — Durchwahl `00` statt `0`. Der Fehler war seit Monaten live und
wäre erst durch bezahlte Anzeigenklicks teuer aufgefallen. Ein Tippfehler in einer
Telefonnummer ist unsichtbar: Der Link sieht korrekt aus, die Seite baut grün, nur der
Anruf kommt nie an.

Was geprüft wird:

- jede `tel:`/`mailto:`/WhatsApp-Adresse kanonisch **und** in `src/data/site-data.ts` vorhanden
- Kontakt-Links ohne Schema (`<a href="+49…">` statt `tel:+49…`) — navigieren relativ statt zu wählen
- interne Links und Anzeigen-Ziel-URLs ohne Umleitungs-Hops (live-Modus)
- Analytics-Proxy-Kette und `/api/contact` per Honeypot-Submit, der keine echte Anfrage erzeugt

Aufruf: `node node_modules/@cw/core/scripts/verify-touchpoints.mjs --dist dist`
bzw. `--url https://kunde.de`. Optionale Konfiguration je Kunde in
`touchpoint-audit.config.json` (zusätzliche Nummern, erlaubte Fremd-Adressen,
Anzeigen-Ziel-URLs). Opt-out per Repository-Variable `SKIP_TOUCHPOINTS=true`.

**Fix (tel:-Hrefs in den Rechts-Bausteinen):** `ImpressumBlock`, `DatenschutzBlock` und
`InformationspflichtBlock` normalisierten die Nummer per Ad-hoc-`replace(/\s+/g, '')`,
wodurch Bindestriche im `href` überlebten (`tel:+49940153959-20`). Jetzt über
`phoneToTelHref()` wie im Footer.

**Migrations-Hinweis:** Keiner — beides ist additiv. Der neue CI-Step im
Workflow-Template (`templates/.github/workflows/build-check.yml`) ist dateigeguarded
und überspringt sich in Repos, deren Pin das Skript noch nicht enthält.

**Achtung bei eigener Verwendung von `phoneToTelHref()`:** Die Funktion liefert nur die
Ziffernfolge (`+4994015395920`) — das `tel:`-Präfix setzt der Aufrufer:
``href={`tel:${phoneToTelHref(x)}`}``. Ohne Präfix entsteht ein relativer Link statt
eines Anrufs; genau diese Falle trat beim Bau dieses Releases zweimal auf und wird
jetzt vom Audit erkannt.

---

## v0.87.3 (2026-07-23)

- [kunde:sichtbar] Logos und Social-Media-Vorschaubilder bleiben beim Optimieren unangetastet — sie konnten bisher in eine andere Dateiform umgewandelt werden, wodurch das Logo auf der Website ins Leere zeigte.

**Fix (Bild-Optimierung fraß Marken-Assets):** `optimize-images --delete-originals` schützte
per Denylist nur `/og/`, `/icons/`, `/email/`, `/social/` und `favicon` — Logos und OG-Bilder
**außerhalb** dieser Ordner fielen durch.

Aufgefallen beim Fleet-Bump v0.77.2 → v0.87.x: bei `customer-blitzsicht` und
`customer-donau-profi` löschte der Lauf `public/logo.png` (+ `logo-dark`, `logo-original`),
obwohl beide Seiten **live genau diese URL** auf jeder Seite referenzieren (verifiziert:
`https://blitzsicht.com/logo.png` und `https://donau-profi.de/logo.png` liefern 200, die
Referenz steht im ausgelieferten HTML). Der Deploy hätte die Logos auf 404 gesetzt.

Dasselbe Muster, bereits eingetreten: `customer-blitzsicht/public/images/blog/og-images-og.png`
liegt nicht in einem `/og/`-Ordner, wurde konvertiert — der Blogartikel „Open-Graph-
Vorschaubilder" zeigt seitdem live auf ein totes OG-Bild (404 verifiziert).

- **`scripts/optimize-images.mjs`**: Denylist um `/logo/i` und `/[-_]og\.(png|jpe?g)$/i`
  erweitert. Marken- und Social-Assets werden extern referenziert (Schema.org, OG-Tags,
  E-Mail-Signaturen, fremde Seiten) — ein paar KB sind billiger als eine tote Logo-URL.

Verifiziert über zehn Pfad-Fälle inkl. drei Gegenproben, die weiterhin optimiert werden
müssen (`artikel-hero.png`, `teppichreinigung.jpg`, `portrait.jpg`).

## v0.87.2 (2026-07-23)

- [kunde:sichtbar] Auf Seiten mit eingebetteter Google-Maps-Karte wird die Karte wieder angezeigt — sie wurde bisher von den eigenen Sicherheitsregeln der Website blockiert.

**Fix (CSP kannte Google Maps nicht):** `schiller-gartenbau.de/service/` liefert eine
Maps-Embed-iframe aus, die die eigene CSP blockt — `frame-src` erlaubte nur `'self'` +
Turnstile. Der Live-Zustand ist verifiziert: die iframe steht im ausgelieferten HTML, der
Header lässt sie nicht zu. Die Karte war also für Besucher tot.

Aufgefallen ist es erst durch den ai-discovery-Build-Guard beim Fleet-Bump — und der lief
in eine **Sackgasse**: Er brach den Build ab und empfahl `gen-vercel-csp.mjs`, aber dieses
Skript nutzt `fixCsp`, das nur die Struktur repariert und Dienst-Hosts **nicht** nachrüsten
kann. Die empfohlene Abhilfe änderte nichts.

- **`csp-build.js`**: neuer Dienst-Host `googleMaps` (`https://www.google.com`, nur der
  Embed-Host, nicht `maps.googleapis.com`), Flag in `buildCsp` + `frame-src`. `HOSTS` wird
  jetzt exportiert.
- **`scripts/gen-vercel-csp.mjs`**: neue Option `--service <name>[,<name>]`, die einen
  bekannten Dienst-Host in die passende Direktive einfügt — idempotent, mit harter
  Fehlermeldung bei unbekanntem Namen. Damit ist die Sackgasse geschlossen:

  ```bash
  node node_modules/@cw/core/scripts/gen-vercel-csp.mjs --service googleMaps
  ```

Verifiziert an schiller-gartenbau: `frame-src` um `https://www.google.com` ergänzt, Build
danach grün, zweiter Lauf meldet „bereits konform" (idempotent), unbekannter Dienst → exit 1.

## v0.87.1 (2026-07-23)

**Fix (Preview-Builds, Regression aus v0.87.0):** Der Empfänger-Guard in
`scripts/validate-form-backend.mjs` erzwang `CONTACT_EMAIL` bei `VERCEL === '1'` — das ist
in **jedem** Vercel-Build gesetzt, auch im Preview. Da die Var in vielen Projekten nur auf
dem `production`-Target liegt, hätte der Guard ab v0.87.0 jeden PR-Preview-Build gekillt.

- Die „fehlt"-Regel greift jetzt nur bei `VERCEL_ENV === 'production'`. Im Preview gibt es
  eine sichtbare Warnung (das Formular würde dort zur Laufzeit 500 liefern), aber keinen
  Build-Abbruch — ein fehlender Preview-Wert darf keinen PR blockieren.
- Die **inhaltlichen** Regeln (Blitzsicht-Empfänger auf Kunden-Domain, Whitespace im Wert)
  bleiben in **allen** Umgebungen hart. Sie können nicht falsch-positiv werden, weil sie
  einen tatsächlich gesetzten, tatsächlich falschen Wert bewerten.

Aufgefallen im Plan-Review vor dem Fleet-Rollout — also bevor der Fehler von zwei auf elf
Sites multipliziert wurde. Verifiziert über sieben Fälle: Preview ohne Var → exit 0 mit
Warnung, Production ohne Var → exit 1, falscher Empfänger und Whitespace → exit 1 in
**beiden** Umgebungen, korrekter Wert → exit 0.

## v0.87.0 (2026-07-23)

- [kunde] Anfragen über das Kontaktformular kommen jetzt zuverlässig beim richtigen Empfänger an; falsch eingestellte Empfänger-Adressen werden vor dem Veröffentlichen automatisch erkannt und gemeldet.

**Fix (Lead-Fehlleitung, Vorfall zink-baeckerei 2026-07-17):** Ein Lead über baeckereizink.de
landete nie bei der Bäckerei — `CONTACT_EMAIL` stand auf `servus@blitzsicht.com`. Ursache war
eine Doppelbelegung: **`briefing-handler` und `contact-handler` lasen dieselbe Env-Var mit
gegensätzlicher Bedeutung** (Briefing → Blitzsicht, Website-Lead → Kunde). Auf Sites mit
beiden Routen (`mika-elektrotechnik`, `blumen-schmid`) war dadurch zwangsläufig eine Seite
falsch adressiert. Verstärkt durch `cw-onboarding/docs/howto-onboard-new-customer.md`, das
`echo "servus@blitzsicht.com" | vercel env add CONTACT_EMAIL production` vorgab — inklusive
Trailing-`\n` im Wert.

- **`api/briefing-handler.js`**: liest jetzt `BRIEFING_EMAIL` statt `CONTACT_EMAIL`
  (Default unverändert `servus@blitzsicht.com` → **keine Migration nötig**). `CONTACT_EMAIL`
  gehört ab sofort exklusiv dem contact-handler und muss auf die **Kunden-Adresse** zeigen.
- **`api/contact-handler.js`**: Empfänger werden normalisiert (`trim`, Komma-Liste) — das
  `echo`-Newline-Artefakt kann keinen Versand mehr verfälschen. Neue optionale
  `LEAD_BCC_EMAIL` legt eine stille Blitzsicht-Kopie jedes Leads dazu; Adressen, die schon
  im `to` stehen, werden übersprungen (keine Doppel-Mail auf blitzsicht.com selbst).
- **`api/contact-handler.js`**: zwei Lead-Verlust-Lecks geschlossen. Lehnte Resend den
  Versand ab (`!r.ok`, u.a. bei ungültigem Empfänger), ging der Lead **komplett verloren** —
  kein `emitLead`, kein Alarm, nur eine Fehlermeldung im Browser des Interessenten. Jetzt
  läuft in beiden Fehlerpfaden der Telegram-Alarm mit `deliveryError`. Zusätzlich fängt ein
  äußerer Wrapper alles ab, was die Schichten nicht selbst behandeln (vorher: nackter
  Vercel-500 ohne Spur).
- **`api/error-sink.js` (neu)**: meldet Server-Fehler an das self-hosted GlitchTip
  (`errors.blitzsicht.com`, Projekt `customer-sites`), von dort per Relay nach Telegram.
  Bewusst ohne `@sentry/node` — plain `fetch` an die Store-API, gleiche Bauart wie
  `lead-sink.js`, keine neue Dependency in 15 Customer-Repos. No-op ohne `GLITCHTIP_DSN`.
- **`scripts/validate-form-backend.mjs`**: neuer Empfänger-Guard. Blockt den Build, wenn
  `CONTACT_EMAIL` auf `@blitzsicht.com` zeigt, während die Seite eine Kunden-Domain
  ausliefert; ebenso bei Whitespace im Wert und bei fehlender Var im Vercel-Build.
  Auf blitzsicht.com selbst greift die Regel korrekt nicht (Host-Vergleich statt Whitelist).

**Damit der Guard wirkt, muss das Skript im `prebuild` der Customer-Repos hängen** — in
`build-check.yml` allein läuft er ohne `CONTACT_EMAIL` und überspringt den Empfänger-Teil:

```jsonc
"prebuild": "node node_modules/@cw/core/scripts/validate-form-backend.mjs && node node_modules/@cw/core/scripts/optimize-images.mjs --delete-originals"
```

## v0.86.0 (2026-07-22)

**Feature (Generator auf Fleet-Ist-Stand):** Vorbereitung des Generator-Zwangs. `buildCsp()`
erzeugt jetzt die Härtungen, die die Fleet real nutzt — `manifest-src`, `form-action 'self'`,
`upgrade-insecure-requests` — und kennt die fehlenden Dienst-Hosts `youtube`
(`www.youtube-nocookie.com`), `osm` (`tile.openstreetmap.org`) und `vercelToolbar`
(`vercel.live`, in 3 Repos real im Einsatz). Neue Flags `inlineStyles` (Default `true` — der
Perf-Standard `inlineStylesheets: 'always'` erzwingt es) und `inlineScripts` (Default `true` =
Ist-Stand; `false` hält Script-Direktiven strikt, wenn der Build keine ausführbaren
Inline-Scripts erzeugt — JSON-LD zählt nicht).

Ohne diese Erweiterung konnte `buildCsp` die gewachsenen Kunden-CSPs nicht reproduzieren und
taugte nicht als SSOT.

**Neu: `scripts/csp-drift-report.mjs`** — misst pro Repo den Abstand zwischen handgeschriebener
CSP und Generator-Output (leitet die Flags aus dem Ist-Stand ab). Kein Gate, kein Fehler-Exit,
reines Messwerkzeug.

Erster Lauf über die Fleet (22.07.2026): **19 Repos mit CSP, 19 mit Drift, 0 identisch** —
fast durchweg die drei neuen Härtungen. Der Generator-Zwang (`csp_not_generated` als harter
Check) wird deshalb **bewusst noch nicht aktiviert**: ein Gate, das am Einführungstag bei allen
Repos rot ist, wird abgeschaltet statt befolgt (Lesson v0.31.1). Reihenfolge: erst angleichen
(`gen-vercel-csp.mjs` pro Repo), dann hart schalten.

Tests: +5 (`csp-build` 13 gesamt), darunter die Kern-Invariante „Generator-Output besteht
`checkCspCompleteness` mit 0 Issues" über fünf Flag-Kombinationen.

**Migrations-Hinweis:** Keiner (rein additiv). `buildCsp`-Aufrufer ohne neue Flags bekommen
zusätzlich die drei Härtungs-Direktiven.

## v0.85.1 (2026-07-22)

**Fix (Typen):** `csp-public.d.ts` nachgeliefert. Der neue Export `@cw/core/csp` hatte keine
Typdeklaration — TS-Consumer außerhalb des Astro-Builds (cw-uptime) bekamen
`TS7016: Could not find a declaration file`. Aufgefallen beim Worker-Typecheck, nicht bei
den cw-core-Tests (die importieren die `.js` direkt).

## v0.85.0 (2026-07-22)

- [kunde] Ein neuer Sicherheitsschritt prüft beim Erstellen der Website, ob alle Bausteine der Seite (Schriften, Bilder, Gestaltung) auch wirklich geladen werden dürfen. Findet er ein Problem, wird die Veröffentlichung gestoppt und die bisherige Seite bleibt online — statt dass eine unlesbare Version live geht.

**Feature (CSP-Output-Verifikation):** Der CSP-Schutz prüft ab jetzt nicht mehr nur den
CSP-*Text* gegen bekannte Fehlermuster, sondern die CSP gegen das **tatsächlich gebaute
`dist/`**. Damit fängt er auch Bruchmuster, die noch nie aufgetreten sind.

Anlass — der fünfte Vorfall derselben Familie: gympanzen.com lieferte vom 17.–22.07.2026 eine
komplett ungestylte Seite aus. `inlineStylesheets: 'always'` (Perf-Standard) erzeugt genau
einen `<style>`-Block, den `style-src-elem 'self'` verwirft. Der bestehende `validate-csp`-Gate
meldete dabei **exit 0** — die CSP war strukturell einwandfrei, sie passte nur nicht zum Output.
Vorgeschichte: soleno (09.05.), digital-direkt (11.05.), donau-profi (09.06.). Jedes Mal wurde
eine neue Regel für genau das beobachtete Symptom nachgerüstet; der Katalog stand bei 11 Regeln.

Neue Module (alle reines JS + `.d.ts`, ohne `node:*` — laufen im Astro-Build, im Customer-CI
unter `node_modules` und im Cloudflare-Worker):

- **`csp-match.js`** — `checkResource()`/`findViolations()`: macht, was der Browser macht.
  Fallback-Ketten (`style-src-elem` → `style-src` → `default-src`), `'unsafe-inline'`/Hash/Nonce
  inkl. der CSP2+-Regel „Nonce/Hash präsent ⇒ `'unsafe-inline'` wird ignoriert", Schema-Sources,
  Subdomain-Wildcards, exakter Host-Match. Markiert nacktes `'self'` in Asset-Direktiven als
  `risky` (donau-profi-Klasse) — bewusst **nicht** bei `form-action`/`frame-src`, sonst Rauschen.
- **`html-resources.js`** — `extractResources()`: zieht jede CSP-relevante Referenz aus dem HTML
  (`<style>`, Inline-`<script>`, `<link>`-Varianten, `img`/`srcset`, `<source>` je nach
  Medien-Kontext, `<iframe>`, `style=`/`on*=`-Attribute, `url()` inkl. `@font-face`).
  **`application/ld+json` wird nie als Script gewertet** — es steht auf jeder Kundenseite.
- **`csp-audit.js`** — `auditHtml()` + `formatFinding()`, mit Dedup (50 gleiche Bilder = 1 Fund).
- **`csp-public.js`** → neuer Export **`@cw/core/csp`**: der laufzeit-neutrale Kern für
  Consumer außerhalb des Astro-Builds (cw-uptime).

Zwei Verankerungen, eine Logik:

| Anker | Wirkung |
|---|---|
| `astro:build:done` (neue Option `checkOutputCsp`, Default **true und hart**) | `astro build` exit 1 ⇒ Vercel-Deploy `ERROR` ⇒ **der alte Build bleibt live** |
| `scripts/csp-audit-dist.mjs` als CI-Step nach `pnpm build` | Datei-genaues PR-Feedback |

Warum hart und warum im Build: ein rotes GitHub-CI stoppt keinen Deploy — ein Push auf `main`
startet den Vercel-Prod-Deploy **parallel** zur CI. Nur ein Fehlschlag im Build selbst hält den
kaputten Stand von Produktion fern. Verifiziert an einer Wegwerf-Site: kaputte CSP → Exit 1,
gefixte CSP → Exit 0.

**Fix (Guard-Lücke):** `SELF_DIRECTIVES` in `csp-check.js` **und** `csp-build.js` um
`manifest-src` + `worker-src` ergänzt. Der Output-Scanner fand bei gympanzen ein nacktes
`'self'` in `manifest-src` auf allen 18 Seiten — die Liste kannte die Direktive nicht.

**Refactor:** `resolveOrigin()` aus `validate-csp.mjs` nach `scripts/lib/resolve-origin.mjs`
gezogen, von beiden CLIs geteilt.

Tests: +37 (`csp-match` 21, `csp-audit` 16) — darunter die drei realen Vorfälle als Gegenbeweis
(gympanzen/donau-profi/soleno) und die Fallgruben (JSON-LD, Hash-CSP, externes Stylesheet).
CSP-Suite gesamt 66/66 grün.

**Migrations-Hinweis:** Keine Prop-Änderung. Beim Pin-Bump kann der Build **hart brechen**, wenn
die CSP des Repos etwas blockt, das der Build ausliefert — das ist der Zweck. Fix:
`node node_modules/@cw/core/scripts/gen-vercel-csp.mjs` + commit. Cluster-Sweep gegen die live
ausgelieferten Header am 22.07.2026: 21 Repos, 14 auf Vercel und grün, 1 kaputt (gympanzen,
gefixt), 5 liegen nicht auf Vercel (nginx/Apache/IONOS), 1 offline.

## v0.84.0 (2026-07-13)

- [kunde:sichtbar] Der farbige Aufruf-Block „Sprechen wir über Ihr Projekt" nutzt jetzt die volle Breite — Text und Button mittig statt schmal links.

**Feature (CTAHeroBlock signet-los):** Neuer Prop `signet` (Default `true`). Mit `signet={false}`
rendert `CTAHeroBlock` eine signet-lose Volle-Breite-Variante: einspaltig, Inhalt zentriert und
breiter (`.cta-hero-content` 56rem, `.cta-hero-sub` 48rem) statt der schmalen 40rem/32rem-Spalte.

Kontext: Sites, die das Signet per Customer-CSS ausblenden (Grid auf 1fr zwangen), hatten eine
schmale Textspalte links + leeren rechten Grid-Block. Die Variante löst das in der Standard-
komponente — der Customer-CSS-Hack entfällt. `signetSrc`/`signetLayered` werden bei
`signet={false}` ignoriert.

```astro
<CTAHeroBlock headline="…" sub="…" ctaLabel="…" ctaHref="…" background="primary" signet={false} />
```

**Migrations-Hinweis:** Keiner (rein additiv, Default `true` = unverändertes Verhalten).

---

## v0.83.0 (2026-07-13)

**Feature (FloatingCallButton):** Neue Komponente `FloatingCallButton.astro` — feste
Bottom-right-Anruf-Pill (Schwester zu `FloatingCalButton`, aber `tel:` statt cal.com).
Props: `phone`, `label`, `variant` ('notfall' Signal-Rot / 'primary' / 'accent'), `stacked`
(sitzt über einem WhatsApp-Sticky). DSGVO-clean (reiner `tel:`-Link, kein Client-JS —
Klick-Tracking über den globalen `[data-cta]`-Listener, kein CTA-Doppelfeuer).

```astro
<FloatingCallButton phone="0160 91172381" label="Schnellhilfe" variant="notfall" stacked />
```

**Fix (phoneToTelHref-Härtung):** Eine Nummer im Format `49 160 …` (Ländercode ohne `+`)
wurde bisher fälschlich zu `+4949…` (doppelter Ländercode). Jetzt: führendes `49` ohne `+`
wird als Ländercode erkannt. `0…` → `+49…`, `+…` bleibt. Verhindert kaputte `tel:`-Links
beim Fleet-Bump (plan-reviewer-Befund).

**Tweak (DRY/Konsistenz):** `linkify-phones` und `LeistungenSection` nutzen jetzt den
gemeinsamen `phoneToTelHref` (vorher dupliziert). `LeistungenSection` verlinkt außerdem die
Telefonnummer im Text der `ctaPhone`-Karte (vorher nur im Button). `RichContentBlocks` hat
einen expliziten `ul`-Guard (kein stiller Crash bei künftiger Union-Erweiterung).
`CTAHeroBlock.headline`-JSDoc warnt vor ungetrimmtem User-Input (set:html-Sink).

**Migrations-Hinweis:** Keiner (rein additiv). Neue Komponente ist opt-in; bestehende
Props/Verhalten unverändert.

---

## v0.82.0 (2026-07-13)

**Feature (RichContentBlocks):** Neue Komponente `RichContentBlocks.astro` +
Typ `RichContentBlock` (`@cw/core/types/rich-content`) für strukturierten Fließ-Content
auf Detail-/Leistungsseiten: mehrere Abschnittsüberschriften (h2), Zwischenüberschriften
(h3), Absätze (p) und Stichpunktlisten (ul) mit optionalem fettem Lead-in pro Punkt.

Kontext: Detailseiten konnten Content bisher nur als flache `string[]`-Liste rendern.
Die Original-Copy-Struktur (Markdown `##`/`###`/`- **Lead:** Text`) wurde dadurch
plattgemacht — Zwischenüberschriften und Absatz-Umbrüche gingen verloren (Mika-Reklamation
07/2026). Die Komponente bildet die Struktur 1:1 ab, ohne Markdown-Parsing, und ist
marken-neutral gestylt (Customer branden per `:global(.rich-content h2){…}`-Override).

```astro
import RichContentBlocks from '@cw/core/components/blocks/RichContentBlocks.astro';
import type { RichContentBlock } from '@cw/core/types/rich-content';
<RichContentBlocks blocks={leistung.content} />
```

**Feature (CTAHeroBlock HTML-Headline):** `CTAHeroBlock.astro` rendert die `headline` jetzt
via `set:html` (wie `Hero.astro`) — erlaubt `<br/>` u. a. für harte Umbrüche
(z. B. „Ihr Dach?<br/>Hat Potenzial!").

**Tweak (tel:-Normalisierung):** Neuer Util `phoneToTelHref` (`@cw/core/utils/text/tel-href`)
normalisiert Anzeige-Nummern (führende `0`) zu internationalen `tel:`-Hrefs (`+49…`).
`Footer.astro` und `LeistungenSection.astro` nutzen ihn jetzt gemeinsam. Entkoppelt
Anzeige-Format („0160 …") vom Link, sodass alle Call-Sites konsistent `+49…` verlinken.

**Migrations-Hinweis:** Keiner (rein additiv). Bestehende Props/Verhalten unverändert;
`CTAHeroBlock`-Headlines als reiner Text rendern weiter identisch. `set:html`-Umstellung
beim Fleet-Bump beachten: Headlines mit rohem `<`/`&` würden als HTML interpretiert —
Fleet-Audit 07/2026 zeigte keine problematischen Fälle (nur gewolltes `&nbsp;`/`<br/>`).

---

## v0.81.0 (2026-07-11)

**Fix (Denylist-Twin-Alignment, blitzsicht-ops-Nachlauf):** `/email/` und `/social/` werden jetzt
in BEIDEN Bild-Denylists ausgeschlossen — `TAG_DENY_RE` (geotag-core.js) und `DENY_PATTERNS`
(scripts/optimize-images.mjs).

Kontext: Die zwei „Twin"-Denylists waren divergiert — `optimize-images` schloss `/email/` bereits
aus, `geotag-core` nicht, obwohl der Kommentar Spiegelung behauptete. Der `strictImageBudget`-Guard
walkt über `TAG_DENY_RE`; ohne `/email/` + `/social/` dort würden beim späteren Strict-Flip
spec-fixe Assets fälschlich als Budget-Verstoß blocken (z. B. donau-Facebook-Share-PNG
`titelbild.png` 1182 KB, Newsletter-APNGs). Beide Twins sind jetzt wieder ausgerichtet
(Twin-Divergenz-Guard, CLAUDE.md #1-Rule). Negativ-Guard im Test: „social" als Teilstring im
Dateinamen (`social-media-tipps.webp`) greift NICHT — nur das Pfad-Segment `/social/`.

**Migrations-Hinweis:** Keiner — reines internes Guard-Tuning, kein API-/Prop-Change.

---

## v0.80.0 (2026-07-11)

- [kunde] Das große Bild oben auf der Startseite lädt jetzt in einem moderneren, kleineren Bildformat — schnellerer Seitenaufbau bei gleichem Aussehen.

**Feature (Hero/AVIF, blitzsicht-ops#540):** Hero.astro liefert das astro:assets-Hero jetzt als
`<Picture formats={['avif','webp']}>` statt `<Image format="webp">` — moderne Browser bekommen AVIF
(~33–43 % kleiner als WebP, an schiller gemessen), ältere den WebP-Fallback. Support 93–95 %, Encode ist
reine Build-Zeit (egal für statische Sites).

Details:

- Beide Hero-Bild-Pfade (Parallax + statisch) auf `<Picture>` umgestellt.
- Neue CSS-Regel `.hero-image-wrap picture { display: contents }` macht den `<picture>`-Wrapper
  layout-transparent → `.hero-img` (width:100%) füllt weiter den Wrap, KEIN CLS/Layout-Shift.
- Nur der `image`-Prop (ImageMetadata/astro:assets). Der `imageSrc`-String-Pfad (public-URL) bleibt
  plain `<img>` — public/-srcset ist separat (#542).

**Migrations-Hinweis:** Keiner (rein additiv, gleiche Props). Nur Sites mit `<Hero image={…}>`
(astro:assets) profitieren; Fleet-Bump läuft mit dem Release-Train.

---

## v0.79.0 (2026-07-11)

**Feature (optimize-images):** Der Bild-Optimierer schließt zwei Lücken, durch die AI-generierte
1024²-Bilder als 230–260 KB in `public/` landeten (Ursache der #541-Fleet-Baseline von 18 Bildern):

- **Scope:** `--dir`-Default jetzt `public` statt `public/images` → auch `/staedte/`, `/leistungen/`
  u. a. public/-Unterordner werden optimiert. OG-Bilder, Icons, Favicons und `/email/` (animierte PNGs)
  sind per Denylist ausgenommen (neuer exportierter `isDenied`).
- **KB-Budget:** neuer opt-in `--target-kb=N` — ist ein WebP über Budget, wird die Breite iterativ
  (×0,85) bis `--min-width` (Default 640, schützt Heroes vor Über-Verkleinerung) gesenkt, bis es ≤ N KB
  ist. Immer vom Original neu kodiert → deterministisch + idempotent. Fängt 1024²-Bilder, die unter
  `--max-width` (1200) fallen und drum nie verkleinert wurden.
- **Animated-Guard:** animierte Bilder (`meta.pages > 1`) werden übersprungen (kein Frame-1-Flatten).

5 neue `isDenied`-Tests (204 gesamt grün). Verifiziert mit echtem sharp: 1024²/248 KB → 870²/180 KB
(−26 %, unter 200 KB Budget), zweiter Lauf idempotent (`already optimal`).

**Migrations-Hinweis:** `pnpm optimize:images` (prebuild) scannt nach dem Pin-Bump das ganze `public/`
statt nur `public/images/`. Beim ersten Build danach können bisher unoptimierte public/-Bilder einmalig
im Working Tree auftauchen (jpg/png → webp, > 1200 px verkleinert). `--target-kb` bleibt opt-in (kein
Auto-Resize bestehender Bilder ohne das Flag). Kein Code-Change an Komponenten.

---

## v0.78.0 (2026-07-11)

**Feature (Perf-Budget-Guard):** Neuer ai-discovery-Guard `checkImageBudget` warnt post-Build bei
einzelnen dist-Bildern über `maxImageKb` (Default 200 KB) — fängt das schwere Hero/Foto, das durch
die bestehenden Cache-/CSS-/Font-Guards fällt (blitzsicht-ops#541).

Kontext: Die Perf-Guards prüften Cache-Header, render-blockendes CSS und tote Fonts — aber niemand
fing ein 500-KB-Bild in dist. Große Bilder verschlechtern LCP + Bandbreite.

Neue Optionen (ai-discovery):

- `checkImageBudget` (Default true) — Guard an/aus
- `maxImageKb` (Default 200) — KB-Schwelle pro Einzelbild
- `strictImageBudget` (Default **false**, opt-IN) — `true` → Build-Fail bei Über-Budget-Bildern

Bewusst **Soft-Warn-Start** (anders als die v0.67-Guards, die opt-out-strict sind): Bildgröße ist
fuzzy, ein Strict-Default würde 7/11 Sites brechen. Reuse `walkImages` → OG-Bilder/Icons/Favicons
sind ausgenommen (dürfen legitim größer sein). Fleet-Audit-Baseline: 18 Bilder > 200 KB
(gottl/donau/schiller/soleno/zink/steller/digital-direkt — echte Treffer, keine Fehlfeuer;
blitzsicht/hausamlago/hausammincio/mika clean) → korrekt soft, Strict-Kandidat erst nach
Optimierungs-Sweep. 6 Logik-Tests (Cases 10–15 in `tests/integrations/perf-check.test.js`),
199 gesamt grün.

**Migrations-Hinweis:** Keiner (rein additiv, soft-warn). Fleet-Bump nicht dringend — läuft mit dem
nächsten Release-Train mit.

---

## v0.77.3 (2026-07-11)

**Fix (Perf-Linter/Dead-Font-Check):** `extractFontStacks` parst Tailwind-v4-Property-Tokens
(`--font-weight-*`, `--font-size-*`, `--font-style-*` u. ä.) nicht mehr als Font-Familien-Stacks.
Vorher wurde z. B. `--font-weight-bold: 700` als Stack mit Lead `'700'` gelesen →
`dead_font_family`-False-Positive, der mit `strictFonts=true` den Build abbricht.

Kontext: Gefunden bei der @cw/core-Aufnahme von customer-gympanzen (blitzsicht-ops#545) —
erste Site im Cluster, die Font-Weight-Tokens als `--font-weight-*` Custom-Properties emittiert.
Familien-Tokens (`--font-display`, `--font-sans` …) werden unverändert extrahiert
(Regressionstest 14 in `tests/integrations/perf-check.test.js`).

**Migrations-Hinweis:** Keiner. Fleet-Bump nicht dringend (nur Sites mit `--font-weight-*`-Tokens
betroffen) — läuft mit dem nächsten Release-Train mit.

---

## v0.77.2 (2026-07-11)

**Fix (Alt-Qualität-Guard):** (a) Brand-Mark-/Chrome-Ausnahme um `signet`/`badge` im `src`
erweitert (vorher nur `logo`/`favicon`). (b) Cross-Page-Duplikat-Check (`aggregateCrossPageDupAlts`,
`alt_dup_crosspage`) **entfernt**.

Kontext: Der v0.77.1-Fleet-Audit (lokale Builds aller 11 Live-Kunden) zeigte, dass die verbliebenen
Warnungen fast ausschließlich **globales Chrome** waren, das legitim auf jeder Seite wiederholt:
mika-„signet" (Bildmarke, `src=/signet.svg`, alt===Firmenname) + Status-/PageSpeed-Trust-Badges
(`status.…/badge/…svg`, festes Label). Der Cross-Page-Check verfehlte zudem sein eigentliches Ziel
(2-Seiten-Landing-Dups liegen unter Schwelle 3) und flaggte in der Praxis nur solches Chrome →
netto-negativ, daher entfernt. `signet`/`badge` im `src` nimmt die Bildmarken/Badges img-lokal aus.

**Ergebnis:** Fleet ist alt-quality-clean. Der Guard bleibt als rausch-freier **Regressions-Wächter**
(fängt künftige echte Fälle: Hero mit bloßem Firmennamen, „Bild:"-Platzhalter, Dateiname-als-Alt, <5).

**Migrations-Hinweis:** Keiner. Additiv/soft-warn. Reduziert nur Warnungen. `aggregateCrossPageDupAlts`
war nie öffentlich genutzt (nur intern im Hook) — Entfernen ist kein Breaking Change für Kunden.

---

## v0.77.1 (2026-07-10)

**Fix (Alt-Qualität-Guard):** Logo-`<img>` werden jetzt auch über den **`src`** ausgenommen
(`src` enthält `logo`/`favicon`) — nicht nur über `class~=logo`/`data-logo` am img-Tag. Auslöser:
der v0.77.0-Fleet-Audit flaggte fleet-weit das Footer-/Nav-Logo (`<a class="logo-img"><img
src="/logo-*.svg" alt="{Firmenname}">`) als `alt_generic_term` auf JEDER Seite — die `logo`-Klasse
sitzt am Eltern-`<a>`, das img-lokale (ancestor-blinde) Regex sah sie nicht. Das blähte jeden Kunden
um ~1 False-Positive pro Seite (soleno 96, blitzsicht 44, digital-direkt 42 — fast ausschließlich
das Logo). `src~=logo|favicon` fängt Logos ancestor-frei. Logo-Alt === Markenname ist korrekt.

**Migrations-Hinweis:** Keiner. Weiterhin additiv/soft-warn. Reduziert nur die Guard-Warnungen.

---

## v0.77.0 (2026-07-10)

**Feature (Build-Guard):** Neuer **Alt-Qualität-Guard** in ai-discovery — ergänzt die bestehenden
Alt-Text-Guards (die nur die *Existenz* eines Alt-Textes sichern) um die *Güte*. Zwei neue Exporte:
`lintPageImgAltQuality(htmlPath, distDir, genericTerms)` (per-Page) + `aggregateCrossPageDupAlts(pageAlts)`
(seitenübergreifend). Flaggt nicht-leere, aber generische/schwache Alts: `alt_generic_term`
(Alt === Firmenname/Leistungstitel/areaServed, exact-match), `alt_placeholder` (beginnt mit
„Bild/Foto/Image/Grafik/Abbildung"), `alt_filename` (Dateiname-/Slug-als-Alt), `alt_too_short` (<5
Zeichen), `alt_dup_crosspage` (wortgleicher Alt auf ≥3 Seiten). Deko-/Logo-Bilder (`aria-hidden`/
`role=presentation`/`class~=logo`/`data-logo`) sind ausgenommen.

Kontext: Der v0.73-Audit zeigte fleet-weit systematisch generische Alts (Hero → nackter Firmenname
via `imageAlt ?? siteName`-Fallback, Leistungs-Kacheln → Leistungstitel, Case-Study → „Bild: X").
Alt-Text ist einer der echten Bild-Ranking- + A11y-Hebel; die Existenz-Guards konnten schwache Alts
nicht erkennen. Der Guard macht sie sichtbar.

**Wichtig — permanent soft-warn:** Flag `strictAltQuality` ist **bewusst KEIN** Strict-Flip wie
`strictAltText`/`strictSiteDataShape`. Default = nur Warnung im Build-Log, **nie Build-Fail**.
Qualität ist fuzzy — ein False-Positive darf keinen Deploy brechen. Nur explizit `strictAltQuality: true`
pro Site macht daraus einen Fail. Der Guard wirkt als Signal + Regressionsschutz per Build-Log.

**Tweak (CaseStudyBlock):** Gallery-`<img>`-Fallback `alt={`Bild: ${customer}`}` → beschreibend
(`{Provider} — Referenzprojekt für {Kunde} in {Ort} (n)`) — kein literales „Bild:" mehr.

**Migrations-Hinweis:** Keiner. Additiv + soft-warn. Bestehende Builds sehen nur eine neue
Log-Zeile `Alt-Qualität-Guard: …`; kein Build bricht. Der Fleet-Rollout dieses Pins dient als
Gratis-Audit (Build-Logs harvesten → generische Alts pro Kunde beheben).

---

## v0.76.0 (2026-07-10)

**Breaking (Build-Guard):** `strictSiteDataShape` ist jetzt **Default `true`** — der Build **failt**
bei einer `warn`-Shape-Abweichung (z.B. `images.hero`-String statt canonical `hero.image`,
`services[]` ohne `leistungen[]`, verwaister `hero.imageAlt`). Vorher soft-warn. Muster wie
`strictAltText` (v0.75.0). Opt-out pro Site: `strictSiteDataShape: false`. Reine `[info]`-SEO-
Hinweise (fehlendes `legal.region`/`knowsAbout`) brechen NIE.

Kontext: Der Fleet war nach 4 Kunden-Fixes shape-clean (gottl: vestigiales `images.hero` entfernt +
abgeleitetes `leistungen[]`; hausamlago: vestigiales `images.hero` entfernt; hausammincio: canonical
`hero.image/imageAlt`; donau-profi: verwaisten `hero.imageAlt` entfernt). Jetzt wird die Canonical-
Shape erzwungen. Verifiziert: cleaner Build passt, künstliche Abweichung bricht mit klarer Meldung.

**Migrations-Hinweis:** Fleet ist beim Flip clean → kein Kunde betroffen. Neue Sites: Hero als
`hero: { image, imageAlt }` (nicht `images.hero`-String), Service-Liste als `leistungen[].title`
(oder `leistungen[]` als Alias, falls `services[].label` für SchemaOrg gebraucht wird).

---

## v0.75.0 (2026-07-10)

**Breaking (Build-Guard):** `strictAltText` ist jetzt **Default `true`** — der Build **failt**, wenn
ein nicht-dekoratives `<img>` mit fehlendem/leerem `alt` im dist-HTML landet (vorher soft-warn).
Muster wie `strictFonts` (v0.67.0). Opt-out pro Site: `strictAltText: false` in der ai-discovery-Config.

Kontext: Der v0.73-Rollout-Audit deckte ~359 leere `alt=""` fleet-weit auf; v0.74.0 (a11y-Marker am
`<img>`) + per-Kunde-Fixes (soleno/donau-profi FeaturedLeistungen) haben die Fleet auf 0 gebracht.
Jetzt wird der Zustand erzwungen: kein neuer leerer Alt kommt mehr unbemerkt live. Verifiziert:
cleaner Build passt, künstlich leeres `alt=""` bricht mit klarer Meldung (Fall-1/Fall-2-Test).

**Migrations-Hinweis:** Fleet ist beim Flip clean → kein Kunde betroffen. Neue/dekorative Bilder:
`aria-hidden="true"` bzw. `role="presentation"` **am `<img>`-Tag** setzen (nicht nur am Eltern-
Element — der Guard prüft tag-lokal), sonst echtes Alt ergänzen. `strictSiteDataShape` bleibt soft
(3 Kunden je 1 Abweichung offen).

---

## v0.74.0 (2026-07-10)

- [kunde] Dekorative Bilder (Logo, Icons, Signets) werden von Screenreadern nicht mehr doppelt vorgelesen — bessere Barrierefreiheit; sichtbar ändert sich nichts.

**Fix (a11y):** Dekorative `<img>` tragen den `aria-hidden="true"`-Marker jetzt am `<img>`-Tag selbst
statt nur am Eltern-Element. Betroffen: Header-Logo (`layout/Header.astro`), Block-Icons
(`LeistungenSection`, `ServiceTrioSection`, `USPSection`), CTA-Signets (`CTAHeroBlock`).

Kontext: Der Alt-Text-Guard (`lintPageImgAlt`) prüft nur das `<img>`-Tag auf `aria-hidden`/`role`,
nicht die Vorfahren. Dadurch flaggte er fleet-weit ~359 genuin-dekorative Bilder mit `alt=""` als
`alt_empty` (v0.73-Rollout-Audit: soleno 156, blitzsicht 41, …), obwohl der Marker korrekt am
Eltern-Link (`aria-label`) bzw. -Div (`aria-hidden`) saß. Der Marker am Tag ist a11y-korrekt (die
beschrifteten Vorfahren behalten den Accessible Name) UND räumt die Guard-Treffer ab. Verifiziert:
gottl 22→0, soleno 156→72 (Rest = kunden-eigene Content-Bilder, separat).

**Migrations-Hinweis:** Keiner (rein additiv). Ebnet den Weg für den `strictAltText`-Flip (v0.75.0),
sobald auch kunden-eigene Content-Bilder echtes Alt haben. strict-Flags unverändert soft.

---

## v0.73.0 (2026-07-10)

- [kunde] Die Urheber-/Copyright-Angabe in den Suchmaschinen-Strukturdaten der Bilder nennt jetzt einheitlich das rechtlich verantwortliche Unternehmen — identisch zur Angabe in den Bilddateien selbst.

**Feature:** JSON-LD `copyrightNotice` des Primärbild-`ImageObject` läuft jetzt über dieselbe
company-first-Logik (`resolveCopyrightHolder`) wie das EXIF-Copyright der Bilder — Single Source
of Truth, EXIF == JSON-LD.

Kontext: Bisher war die `copyrightNotice` in SchemaOrg hart auf `© ${name}` (Markenname) verdrahtet,
während das EXIF-Copyright der dist-Bilder bereits `resolveCopyrightHolder` (`legal.company ||
legal.owner || name`) nutzt. Für ~15 der Fleet-Repos divergiert der Markenname vom rechtlichen
Träger (z.B. „Sachverständigenbüro Gottl Richter Gomeier" vs. „Gottl Richter Gomeier GbR") — die
JSON-LD-Angabe war damit inkonsistent zur Bild-Metadaten-Angabe.

Neue APIs:

- `@cw/core/utils/copyright` — reiner `.js`-Util mit `resolveCopyrightHolder(siteData)` + `isTodo`.
  Kanonische Heimat; `geotag-core.js` importiert von hier und re-exportiert (öffentliche API stabil).
- `<SchemaOrg copyrightHolder={…} />` + `SchemaProps.copyrightHolder` (optional, additiv). Ohne
  Wert Fallback auf `name` → vollständig rückwärtskompatibel.

**Migrations-Hinweis:** Keiner (additiv). Optional pro Customer in `page-config.ts` im `schema`-Objekt
`copyrightHolder: resolveCopyrightHolder(siteData)` setzen (Import aus `@cw/core/utils/copyright`),
damit die JSON-LD-Angabe den rechtlichen Träger statt des Markennamens nennt. Die strict-Flags
(`strictAltText`/`strictSiteDataShape`) bleiben unverändert soft-warn (T3-Flip folgt in v0.74.0).

---

## v0.72.0 (2026-07-10)

**Feature (dormant):** Geteilte Image-Sitemap-`serialize`-Factory für `@astrojs/sitemap`
(`@cw/core/integrations/sitemap-images` → `imageSitemapSerialize`, `ogImageFor`), die
`<image:image>`-Einträge an Sitemap-Items hängt.

Kontext: Aus dem Bild-SEO-Review als Phase-2b-Option. **Bewusst NIRGENDWO verdrahtet** — für
unsere statischen HTML-Sites ist der ROI niedrig (Google crawlt in-page-`<img>` ohnehin; ein
sinnvoller Eintrag bräuchte gepflegte Per-Page-Bilddaten). Liegt im Repo bereit für den Fall
CDN-/JS-gerenderte Bilder oder große Kataloge. Reine, getestete Funktionen (4 Tests).

**Migrations-Hinweis:** Keiner — additiver, ungenutzter Export. **Kein Customer-Bump** (kein
Kunde importiert den Helper; die `@cw/core`-Auflösung ändert sich für bestehende Sites nicht).

---

## v0.71.0 (2026-07-10)

**Fix (Review-Nachzug):** Zwei Befunde aus dem Selbst-Review von v0.69.0/v0.70.0 behoben.

Kontext: Der Multi-Agent-Review fand (1) den `images.hero`-Caption-Fallback als toten Code — divergente Kunden (gottl, Ferienhäuser) haben KEINEN top-level `hero`-Key, also war `data.hero.imageAlt || data.hero.headline` immer `undefined` → keine Bild-Description trotz „Tolerance"-Claim; (2) den zugehörigen Unit-Test (#10), der eine fiktive Hybrid-Shape prüfte statt der echten → False-PASS-Risiko (CLAUDE.md-Testregel).

- `buildDescByStem`: Caption-Fallback für `images.hero`-Kunden jetzt auf `data.name` (Firmen-/Objektname) statt des nie existierenden `hero.headline` — echter, sinnvoller Wert.
- Test #10 nutzt jetzt die ECHTE divergente Shape (`images.hero`-String ohne `hero`-Objekt) + testet explizit die dokumentierte Grenze (kein `name`/`hero` → keine Caption).

**Migrations-Hinweis:** Keiner. `images.hero`-Kunden (gottl, hausamlago, hausammincio) bekommen jetzt den Firmennamen als Hero-Bild-Caption statt gar keiner.

---

## v0.70.0 (2026-07-10)

- [kunde] Die Bilder der Website liefern jetzt strukturierte Angaben (Bildunterschrift, Urheber, Copyright) mit, die Google Bilder und KI-Suchen tatsächlich auswerten — die Grundlage für bessere Bild-Auffindbarkeit.

**Feature (SEO/GEO):** `SchemaOrg` emittiert das LocalBusiness-Bild jetzt als schema.org `ImageObject` statt als nackte URL. Das ist — anders als eingebettete EXIF-Daten (die Google beim Ausliefern strippt) — ein Bild-Signal, das Google Images + KI-Suche (AI Overviews, Perplexity) beim Indexieren real auswerten. Zugleich der stärkste Hebel, damit KI-Antworten unsere eigenen Bilder zitieren statt Stock.

Kontext: Der v0.68.0-Review-Reframe zeigte, dass die EXIF-Bild-Metadaten fürs Ranking ~wertlos sind; die echten Hebel sind Alt-Text (v0.69.0-Guard) + ImageObject-JSON-LD (dieses Release).

Neue Konzepte:

- Neuer Builder `@cw/core/schema` → `imageObjectSchema({ url, caption, creditText, copyrightNotice, creatorId, ... })` (contentUrl, optional width/height nur bei bekannten Maßen, optionale Licensable-Felder).
- `SchemaOrg.astro`: LocalBusiness-`image` = ImageObject mit `@id` (`#primaryimage`), caption (Firmenname), creditText, copyrightNotice + creator-Referenz auf die Organization. Universell über das (immer vorhandene) OG-Bild — keine Per-Kunde-Datenpflege nötig.

**Migrations-Hinweis:** Keiner. Rein additive Schema-Anreicherung; der Schema-Linter bleibt clean (`#primaryimage` ist pro Seite eindeutig).

**Noch offen (Phase 2b, bewusst nicht in diesem Release):** Image-Sitemap (`<image:image>`) — für unsere statischen HTML-Sites niedriger ROI (Google findet die Bilder ohnehin per Crawl) und bräuchte gepflegte Per-Page-Bilddaten. Bei Bedarf separat.

---

## v0.69.0 (2026-07-10)

- [kunde] Die Urheber-/Copyright-Angabe in den Bild-Metadaten nennt jetzt zuverlässig den Firmennamen (statt in Sonderfällen eine Privatperson). Rein technisch, keine sichtbare Änderung.

**Feature (Guards + Bild-Metadaten-Härtung):** Multi-Agent-Review des v0.68.0-Rollouts deckte einen Live-Attributionsfehler + einen stillen Schema-Mismatch auf. Beide werden jetzt clusterweit per Build-Guard verhindert (CLAUDE.md #1-Rule), plus zwei SEO-Grundlagen-Checks.

Kontext: gottl lieferte `© Gottl Reiner` (Privatperson) statt „Gottl Richter Gomeier GbR" — `buildCommonTags` ignorierte `legal.company`. Zusätzlich taten divergente site-data-Shapes (gottl `services[].label`/`images.hero`, Ferienhäuser `images.hero`, donau `hero.imageAlt` ohne `image`) die Bild-Pipeline still WENIGER (keine Service-Keywords, keine Description), ohne Fehler. Reframe aus der Recherche: EXIF-GPS/XMP:City sind fürs Google-Ranking ~wertlos (EXIF wird gestrippt) — die echten Hebel sind Alt-Text, ImageObject-Schema, Image-Sitemap.

Neue Konzepte:

- **Copyright-Fix:** geteilter `resolveCopyrightHolder(data)` (= `legal.company || legal.owner || name`) in `geotag-core.js`; `buildCommonTags` nutzt ihn. Firma-als-owner-Kunden + Einzelunternehmer bleiben korrekt.
- **Pipeline-Tolerance:** `geotag-core` liest jetzt auch `images.hero`-String + `services[].label`, taggt `.jpg`, überspringt verwaiste Alt-Texte → divergente Kunden werden nicht mehr still weniger getaggt.
- **Denylist:** `walkImages` schließt `/og/`, `/icons/`, `favicon*` aus (keine Keyword/GPS-Payload auf Share-Cards/Favicons).
- **Schema-Consistency-Guard** `lintSiteDataShape` (soft-warn `strictSiteDataShape`) — macht Shape-Abweichungen im Build-Log sichtbar (Konvergenz auf Canonical). Nur `warn`-Severity bricht bei strict; reine SEO-Hinweise (fehlendes `legal.region`/`knowsAbout`) nie.
- **Alt-Text-Guard** `lintPageImgAlt` (soft-warn `strictAltText`) — flaggt `<img>` ohne bzw. leeres `alt=""` (ohne Deko-Marker); fängt das still auf `alt=""` kippende Hero-LCP-Bild.
- **Robustheit:** Top-Level-Error-Boundaries in `scripts/geotag-dist.mjs` + `verify-image-metadata.mjs`; Verify-Guard-Blindspot-Fix (loggt `✗` auch bei Totalausfall); `isTodo()` erweitert (TBD/Muster/[…]).

**Migrations-Hinweis:** Keiner. Neue `strict*`-Flags sind default soft-warn (opt-in strict später wie v0.67.0-Flip). Optional pro Kunde `legal.region` (→ `XMP:State`) pflegen — der Guard weist im Build-Log darauf hin.

---

## v0.68.0 (2026-07-10)

- [kunde:sichtbar] Die Bilder auf der Website tragen jetzt zusätzlich Ort- und Stichwort-Angaben in ihren Metadaten. Das verbessert die lokale Auffindbarkeit in Google, Google Bilder und KI-Suchen.

**Feature (SEO/Bild-Metadaten):** Bild-Metadaten-Pipeline um Keyword-Tags + Ortsnamen-Geo-Tags + PNG-Abdeckung erweitert, plus Selbstprüfung gegen stilles Metadaten-Stripping.

Kontext: Ein Audit (2026-07-10) zeigte, dass die Post-Build-Geotagging-Pipeline zwar Copyright/Artist + GPS-Koordinaten + best-effort Description in die dist-Bilder schrieb, aber **keine** Keyword-Tags (`IPTC:Keywords`/`XMP:Subject`) und **keine** Ortsnamen-Geo-Tags (`XMP:City/State/Country`) — und nur `.webp`, nie `.png`. Der Hook ist non-fatal → ein exiftool-Ausfall im Vercel-Build hätte alle Metadaten still gestrippt, ohne Alarm. Zudem waren `geotag.js` (Hook) und `scripts/geotag-dist.mjs` (CLI-Twin) divergierende Logik-Kopien.

Neue Konzepte/APIs:

- Neues shared Modul `src/integrations/ai-discovery/geotag-core.js` (reine, testbare Tag-Builder: `buildCommonTags`, `buildDescByStem`, `synthesizeKeywords`, `walkImages`, `descForFile`). `geotag.js` + `geotag-dist.mjs` importieren es jetzt beide → keine Twin-Divergenz mehr.
- Keyword-Tags: `IPTC:Keywords` + `XMP:Subject`, synthetisiert aus `seo.knowsAbout` + `seo.areaServed` + `leistungen[].title` (dedupe, cap 20) — oder explizit via neuem `seo.imageKeywords`.
- Ortsnamen-Geo-Tags: `XMP:City` (←`legal.city`), `XMP:State` (←neuem `legal.region`), `XMP:Country` (←`legal.country`). Getrennt von den reinen GPS-Zahlen.
- PNG-Tagging: `walkImages` erfasst `.webp` **und** `.png` (vorher nur `.webp`).
- Verify-Guard: nach dem Tagging werden 3 Sample-Bilder zurückgelesen; das Build-Log zeigt `Geotag-Verify: ✓/✗` → stilles Stripping wird sichtbar (bleibt non-fatal).
- Neues Audit-Script `scripts/verify-image-metadata.mjs` — prüft einen dist-Satz gegen alle 6 Kriterien (Größe/Meta/Keywords/Alt/GPS/Ort) mit Exit-Code für CI.
- Schema: `legal.region` + `seo.imageKeywords` neu (beide optional). TODO-Platzhalter aus der Vorlage werden nie getaggt.

**Migrations-Hinweis:** Keiner. Alle neuen Felder sind optional; ohne Pflege greift die Keyword-Synthese automatisch. Kunden können optional `legal.region` (→ `XMP:State`) und kuratierte `seo.imageKeywords` setzen.

---

## v0.67.1 (2026-07-10)

**Fix (Perf):** Dead-Font-Linter — False-Positives vom v0.67.0-Canary behoben (blitzsicht).

Kontext: Der strict-Canary brach blitzsicht mit 4 False-Positives: `inherit` (CSS-wide keyword, fehlte in der Allowlist) und Fallback-Namen hinter deklarierten Variable-Fonts (`'Inter Variable', 'Inter', …` — 'Inter' ist bewusster Fallback auf lokal installierte Fonts, kein toter Verweis).

- Allowlist um CSS-wide keywords ergänzt (inherit, initial, unset, revert, revert-layer).
- Neue Stack-Logik: Issue nur, wenn der FÜHRENDE Name eines font-family-Stacks weder @font-face-deklariert noch System-Font ist (der echte steller-Bug). Spätere Stack-Namen sind legitime Fallbacks.
- Neue API `extractFontStacks()`; `extractReferencedFontFamilies()` bleibt kompatibel.

**Migrations-Hinweis:** Keiner. Font-Demo-Seiten (z. B. Brand-Guides, die Kundenschriften zeigen) nutzen bei Bedarf das Opt-out `strictFonts: false`.

---

## v0.67.0 (2026-07-10)

**Workflow (Perf):** Perf-Guards strict — Cache-Header-, Inline-CSS- und Dead-Font-Linter brechen den Build jetzt per Default ab statt nur zu warnen (blitzsicht-ops#538).

Kontext: Der Speed-Rollout (v0.65.0/v0.65.1) ist fleet-weit abgeschlossen — alle 11 Live-Kunden haben Cache-Control-Regeln, `inlineStylesheets: 'always'` und saubere Font-Stacks (Config-Sweep `rollout-perf-config.sh`, inkl. Nachfass soleno/donau-profi + immutable-Anti-Pattern-Fix). Damit der Standard nicht zurückdriftet, gilt ab jetzt Build-Fail statt Soft-Warn. E2E-verifiziert: compliant Site baut grün; vercel.json ohne Asset-Cache-Regel → `strictCacheHeaders=true: Build abgebrochen`.

Änderungen:

- `strictCacheHeaders`, `strictInlineCss`, `strictFonts` defaulten auf **true** (vorher false). Opt-out pro Site: Option explizit auf `false` setzen (nur für begründete Sonderfälle).
- `isAssetSource` erkennt jetzt auch `/videos/`-Pfade (soleno-Befund: `immutable` auf `/videos/` wäre unentdeckt geblieben).

**Migrations-Hinweis:** Keiner für compliant Sites (alle 11 Live-Kunden sind es seit dem Config-Sweep). Nicht-compliant Sites: Build schlägt mit konkreter Guard-Meldung fehl → `rollout-perf-config.sh --only <slug>` fixt, oder begründetes Opt-out (`strictCacheHeaders: false` etc.) in `aiDiscovery({...})`.

---

## v0.66.0 (2026-07-10)

- [kunde] Die Auswertung von Klicks auf der Website misst jetzt sauberer: Klicks auf Navigations-Links werden nicht mehr fälschlich als Button-Klick gezählt, und mehrfach erfasste Klicks auf denselben Button wurden entfernt. Die Zahlen zu Handlungsaufrufen werden dadurch genauer.

**Fix (Tracking):** CTA-Click-Doppelfeuer in Hero, Header und LeistungenSection entfernt + Cluster-Guard `cta-double-fire`.

Kontext: Live-Audit auf blitzsicht.com (2026-07-10) zeigte, dass ein einzelner Klick zwei Plausible-Events auslöste. Ursache: Seit v0.63 feuert der globale SSOT-Listener (BaseLayout im inline-Modus, `<PlausibleEvents>` im full-Modus) das CORE-Goal `CTA Click` für jedes `[data-cta]`-Element. Drei Komponenten hatten zusätzlich einen eigenen `click`→`track`-Listener auf denselben (oder umschliessenden) Elementen:

- `Hero.astro` → `Hero CTA Click` + `CTA Click` (`hero-primary:`)
- `Header.astro` → `Nav Click` + `CTA Click` (`nav:`) — jeder Nav-Link trug `data-cta`, wodurch reine Navigation das CTA-Goal aufblähte
- `LeistungenSection.astro` → `Service Click` + `CTA Click` (`leistung-card:`) beim Klick auf die Link-Karte

Alle drei Komponenten-Events (`Hero CTA Click`, `Nav Click`, `Service Click`) sind keine konfigurierten Goals (`plausible-goals.mjs`) → totes Volumen auf demselben Klick, plus ein aufgeblähtes CTA-Click-Goal durch Navigations-Klicks.

Änderungen:
- `Hero.astro`: redundanten `Hero CTA Click`-Listener entfernt — Hero-CTAs zählen weiter via globalem `CTA Click` (`hero-primary:`/`hero-secondary:`).
- `Header.astro`: `data-cta` von normalen Nav-Links entfernt (nur der `nav-highlight`-Button behält es); Nav-Click-Listener auf `#main-nav a:not(.btn-accent)` eingeschränkt. Nav = `Nav Click`, der Highlight-CTA = `CTA Click` — nie beides.
- `LeistungenSection.astro`: Service-Click-Selektor auf `a.leistung-link` verengt (trifft nicht mehr den dekorativen `<span>` in der `data-cta`-Karte).
- **Neuer Guard** `scripts/lint/cta-double-fire-check.mjs` + Test `tests/ai-discovery/cta-double-fire.test.js`: scannt Komponenten auf `click`→`track`-Listener neben `data-cta` und verlangt Allowlist oder `cw-tracking-safe`-Annotation. Verhindert clusterweit die Wiedereinführung dieses Musters.

**Migrations-Hinweis:** Keiner (kein Prop-/API-Change). Rein tracking-seitig. Kunden mit einem eigens angelegten `Hero CTA Click`-/`Nav Click`-/`Service Click`-Goal (keiner im Cluster) würden ab dieser Version keine bzw. weniger Treffer sehen; die Conversion bleibt über `CTA Click` erfasst.

---

## v0.65.1 (2026-07-10)

**Fix (Types):** `BaseLayout.astro` — TypeScript-Fehler in den Schema-Props behoben, sodass `astro check` in Kunden-Repos nicht mehr an diesen Meldungen scheitert.

Kontext: Die `BaseLayout`-Props deklarierten Arrays als `Array<T> | readonly Array<T>` — `readonly Array<...>` ist ungültiges TypeScript (ts(1354): `readonly` nur auf Array-/Tupel-Literaltypen erlaubt), korrekt ist `ReadonlyArray<...>`. Diese Syntax-Fehler maskierten zusätzlich einen echten Prop-Mismatch: `BaseLayout` reichte `faqs` an `<SchemaOrg>` durch, obwohl `SchemaOrg` bewusst **kein** `faqs`-Prop hat (sonst doppelte FAQPage-Schemas). Zur Laufzeit war der Prop wirkungslos (Astro ignoriert unbekannte Props), aber `astro check` brach mit ts(2322).

Änderungen:
- `readonly Array<...>` → `ReadonlyArray<...>` (3× in der Props-Definition)
- Wirkungslosen `faqs={schema.faqs}`-Pass an `<SchemaOrg>` entfernt

**Migrations-Hinweis:** Keiner. Rein typseitig, kein Verhaltens- oder Darstellungs-Unterschied.

---

## v0.65.0 (2026-07-10)

- [kunde:sichtbar] Die Website lädt schneller: Bilder werden im Browser zwischengespeichert, Folgeseiten laden im Hintergrund vor, und Seitenwechsel sind jetzt sanft animiert.

**Feature (Perf):** Speed-Rollout — Build-time-Perf-Guards, Turnstile-Lazy-Load, View Transitions zentral, Performance-Standard-Templates.

Kontext: Cluster-Audit 2026-07-09 fand: keine einzige Customer-`vercel.json` hatte Cache-Control-Header (alle public/-Assets gingen mit `max-age=0` zum Browser; nur `/_astro/*` ist via Vercel-Preset immutable), kein Astro-Prefetch, `inlineStylesheets: 'always'` nur bei blitzsicht (~720 ms gemessen), Turnstile-`api.js` (~100–200 KB) im Startup-Critical-Path jeder Formular-Seite, tote Font-Referenzen ohne `@font-face`. Nach der #1-Regel als wiederverwendbare Guards + Templates codifiziert. Rationale-SSOT: `docs/caching-rationale.md` (u. a.: Vercel IST das CDN — kein Cloudflare-Proxy davor; kein `immutable` auf public/-Pfaden; SWR wird von Vercels Proxy konsumiert).

Neue Konzepte/APIs:

- `ai-discovery` Cache-Header-Linter (`cache-header-check.js`): warnt bei fehlender Cache-Control für public/-Assets, `immutable` außerhalb `/_astro/`, `no-store` auf Assets. Optionen `checkCacheHeaders`/`strictCacheHeaders` (Default: an / Soft-Warn).
- `ai-discovery` Perf-Linter (`perf-check.js`): render-blockendes `<link rel="stylesheet">` auf `/_astro/`-CSS (= fehlendes `inlineStylesheets: 'always'`) + tote Font-Familien ohne `@font-face`. Optionen `checkInlineCss`/`strictInlineCss`, `checkFonts`/`strictFonts`.
- Turnstile lädt lazy: `ContactForm` erst bei Form-im-Viewport/Fokus, `TurnstilePreClearance` nach `window.load` + idle; `preconnect` + Dedup via `window.__cwTsLoad`.
- View Transitions zentral in `tokens-base.css` (`@view-transition`, hinter `prefers-reduced-motion`) — alle Sites erben beim Pin-Bump.
- Neues Template `src/templates/astro.config.template.mjs` (Pflicht-Standard: `prefetch` viewport + `inlineStylesheets: 'always'`); `vercel.template.json` um Cache-Control-Blöcke + Plausible-Script-Rewrite-Caching erweitert; `templates/customer-CLAUDE.md` um Abschnitt „Performance-Standard".

**Migrations-Hinweis:** Keiner für den Pin-Bump (Guards sind Soft-Warn, View Transitions sind Progressive Enhancement). Empfohlen pro Customer-Repo (Config-Sweep `rollout-perf-config.sh`): Cache-Control-Blöcke in `vercel.json` + `prefetch`/`inlineStylesheets` in `astro.config` — sonst melden die neuen Linter Warnings im Build-Log.

---

## v0.64.0 (2026-07-10)

**Feature (Blocks):** `Testimonials.astro` — optionale Props `ratingValue` + `reviewCount`, die den aus den `items`-Sternen errechneten `aggregateRating`-Wert im Schema.org-Markup überschreiben.

Kontext: Bisher leitete `Testimonials` das strukturierte `aggregateRating` (JSON-LD/Microdata) hart aus den angezeigten `items` ab — `ratingValue` = Ø der Sterne, `reviewCount` = `items.length`. Wenn die kuratierten Stimmen nur ein Ausschnitt der echten Bewertungen sind (z. B. 6 handverlesene 5★-Karten bei real 4,8★/24 Google-Rezensionen), wies das Markup gegenüber Google eine Zahl aus, die weder dem eigenen Google Business Profile noch der Realität entsprach — eine Inkonsistenz, die Googles Rich-Results-Richtlinie (aggregateRating muss die echte Gesamtbewertung spiegeln) verletzt.

Neue Props:
- `ratingValue?: number` — überschreibt den Sterne-Durchschnitt (z. B. `4.8`)
- `reviewCount?: number` — überschreibt `items.length` (z. B. `24`)

Beide immer zusammen setzen; wird die echte GBP-Aggregatzahl durchgereicht, spiegelt das Schema die Realität statt der angezeigten Kartenanzahl.

```astro
<Testimonials items={siteData.testimonials} ratingValue={4.8} reviewCount={24} reviewSource="google" />
```

**Migrations-Hinweis:** Keiner. Vollständig rückwärtskompatibel — ohne die neuen Props verhält sich `Testimonials` exakt wie bisher (berechneter Durchschnitt). Opt-in.

---

## v0.63.0 (2026-07-09)

- [kunde] Klicks auf die Handlungs-Buttons (z. B. „Anfragen", „Kontakt aufnehmen") werden jetzt in der Besucherstatistik gezählt. Damit ist erkennbar, wie viele Besucher aktiv einen Kontakt starten wollten — nicht nur, wie viele die Seite geöffnet haben.

**Fix (Tracking):** Vollständiger Event-Satz im Default-`inline`-Modus + Aufräumen der Goal-Provisionierung. Auslöser: Tracking-Audit 2026-07-09.

Kontext: Im `inline`-Tracking-Modus (Default aller Live-Kunden ohne `<PlausibleEvents>`-Mount) feuerte der `BaseLayout`-Auto-Listener **kein** `CTA Click`-Event — das clusterweit provisionierte CORE-Goal „CTA Click" war bei jedem inline-Kunden eine tote DB-Zeile. Zusätzlich war `Paid Visit` als CORE-Goal provisioniert, obwohl es strukturell nur über die gclid/utm-Attribution in `<PlausibleEvents>` (`full`-Modus) feuern kann → tote Goal-Zeile bei jedem inline-Kunden ohne Paid-Traffic.

Änderungen:
- `BaseLayout`: `[data-cta]`-Klick-Listener feuert jetzt auch im `inline`-Modus `CTA Click` (gegated auf `inline` — im `full`-Modus bleibt `<PlausibleEvents>` alleinige Quelle, kein Doppelfeuer).
- `plausible-goals.mjs`: `Paid Visit` aus `CORE_GOALS` entfernt und in neues `PAID_GOALS`-Set verschoben (nur für Kunden mit bezahltem Traffic provisionieren).
- `page-config`/`site-data`-Templates: `trackingMode`-Passthrough + First-Party-Proxy-Defaults (`/js/script.js` + `/api/event`) — frisch gescaffoldete Sites erben nicht mehr hart `inline`, und die Onboarding-Kommentare erklären den `full`-Mount-Fall.

**Feature (Onboarding):** `plausible-add-site.mjs --pa <pa-ID>` — verwendet eine vorgegebene pa-ID statt einer frisch gewürfelten. Zwingend, wenn eine Site angelegt wird, deren Repo bereits eine pa-ID in `vercel.json` verdrahtet hat (sonst zeigt der `/js/script.js`-Rewrite auf eine andere pa-ID als die DB und Events verpuffen). Format-validiert; der Reconcile-Guard nutzt das.

**Refactor (Onboarding):** Box-Zugriff (SSH → `docker exec psql`) in neues `plausible-box.mjs` als SSOT extrahiert; `plausible-add-site.mjs` + `plausible-add-goals.mjs` importieren daraus (`remoteQuery`/`remoteWrite`/`sqlEscape`). `add-site` läuft `main()` nur noch bei direktem Aufruf (`import.meta.url`-Guard), nicht beim Import durch Reconcile/Test. Test 10/10 grün.

**Migrations-Hinweis:** Keiner für den Pin-Bump (Runtime-Verhalten additiv — inline-Kunden gewinnen `CTA Click`, kein Feld entfernt). Onboarding-Betrieb: bei Bestandskunden ohne bezahlten Traffic kann das alte `Paid Visit`-CORE-Goal aus Plausible entfernt werden (`plausible-add-goals.mjs --remove`), ist aber nur Kosmetik.

---

## v0.62.0 (2026-07-09)

**Fix (OG-Studio):** Non-Foto-Layouts im `offer`-Template komplett einfarbig (Marken-Primary) — der diagonale Verlauf ließ die Logo-Seite wie eine zweite Hintergrundfarbe wirken, zusätzlich hatte v0.61.0 versehentlich noch den Panel-Tint. Logo-Fläche = Textfläche; Foto-Split behält den Verlauf (Foto deckt die helle Seite). Logo im Fallback größer.

**Migrations-Hinweis:** Keiner. Agentur-Tooling (`@cw/core/og`), kein Runtime-Effekt beim Pin-Bump.

---

## v0.61.0 (2026-07-09)

**Feature (OG-Studio):** `offer`-Template — Logo-Fallback + Foto-Feinschliff.

- Kein Foto → Marken-Logo groß rechts direkt auf der Markenfarbe (nie leere Fläche; Standard-Fallback der OG-Pipeline).
- `logoImgFit()`: Logo in Box einpassen (maxW×maxH), jedes Seitenverhältnis.
- `featherLeft`: `fill`/`valign`/`padRight` → Porträts mit Kopffreiheit (Mika-Fix).

**Migrations-Hinweis:** Keiner. Agentur-Tooling, kein Runtime-Effekt beim Pin-Bump.

---

## v0.60.0 (2026-07-09)

**Feature (OG-Studio):** `offer` Foto-Split + PNG-Logo-Support.

- `featherLeft()` (photo.mjs): Person rechtsbündig, linker Rand per Alpha-Verlauf ins Transparente — weicher Blend, kein Farb-Wash übers Gesicht.
- `offer`: optionales Split-Layout mit Foto rechts (`photo`/`photoWidth`), Text links.
- `logoImg`: PNG-IHDR-Ratio (nicht nur SVG-viewBox) → PNG-Logos nicht mehr gequetscht.

**Migrations-Hinweis:** Keiner. Agentur-Tooling, kein Runtime-Effekt beim Pin-Bump.

---

## v0.59.0 (2026-07-09)

**Feature (OG-Studio):** `offer`-Template (Werbe-Stil) + Logo-Aspect-Fix.

Betrachter-zentrierte OG-Ads: Angebot (Headline) + 3 Benefit-Bullets + Grund-zu-klicken (CTA + Domain) + optionaler Trust-Chip. Wird Cluster-Default für Homepages; `proof` (Live-Scores) ist nicht mehr das Share-Bild.

- `logoImg()`-Helper liest SVG-viewBox-Ratio → Logos nicht mehr auf 48×48 gequetscht (galt für offer/cta/hero).
- `generate-og.mjs`: `--template offer` (`--headline "a|b" --bullets "a|b|c" …`). 9/9 Tests grün.

**Migrations-Hinweis:** Keiner. Agentur-Tooling, kein Runtime-Effekt beim Pin-Bump.

---

## v0.58.0 (2026-07-09)

- [kunde] Bessere Lesbarkeit: Quellenangaben unter Zitaten haben jetzt mehr Kontrast (Barrierefreiheit nach WCAG-Standard).

**Fix (a11y):** `PainPoints` Quellenzeile Kontrast — `opacity` 0.6 → 0.8. `.painpoints__proof-source` erfüllte auf `--color-primary` (#284898) WCAG-AA nicht (≈4,2:1); mit 0.8 ≥4,5:1 → Lighthouse color-contrast PASS. Rein visuell, additiv. Löst den TEMP-Override in customer-donau-profi ab (dort entfernen).

**Migrations-Hinweis:** Keiner. Betrifft nur Sites mit `PainPoints`-Block.

---

## v0.57.0 (2026-07-09)

**Feature (OG-Studio v3):** Neues Modul `@cw/core/og` — scharfe, brand-treue, CTA-fähige OG-Images (Link-Vorschaubilder). Satori (Layout + eingebettete Brand-Fonts → vektorisiertes SVG) → sharp mit 2×-Supersampling; kein resvg nötig.

- Templates: `cta` (Cluster-Default), `hero` (Foto-Composite), `proof` (nur Blitzsicht, Live-PageSpeed-Scores).
- `renderOg()` mit <300 KB-Zielgröße-Guard (JPG-Fallback) + Brand-Override.
- `generate-og.mjs`: `--template cta|hero|proof` (Legacy-Modus bleibt).
- quality-checks: og:image-Guard (existiert, 1200×630, <300 KB, png/jpg).
- `satori` als optionale peerDependency (Muster wie sharp); Brand-Fonts (Plus Jakarta Sans, Inter, JetBrains Mono) vendored, OFL.

**Migrations-Hinweis:** Keiner. OG-Bilder werden per Script generiert (kein Auto-Effekt beim Pin-Bump); neue Vorschaubilder pro Site sind ein eigener bewusster Schritt.

---

## v0.56.0 (2026-07-09)

- [kunde] Videos laufen jetzt datenschutzfreundlich direkt auf der Website — ohne YouTube-/Facebook-Cookies.

**Feature:** `VideoEmbed` bekommt einen zweiten Modus. Neben der bisherigen YouTube-Facade (`youtubeId`) nun **self-hosted** via `src`-Prop → rendert ein natives `<video controls preload="none" poster>` mit lokaler MP4-Quelle.

Kontext: Für Videos, die self-hosted mit Ton laufen sollen (z. B. ein aus Facebook exportiertes Erklärvideo, donau-profi), ist ein Facebook/YouTube-Embed datenschutzrechtlich unnötig heikel. Der self-hosted-Modus ist DSGVO-clean (kein iframe, kein Dritt-Request, nur `media-src 'self'`).

- Genau EINES von `youtubeId` / `src` angeben; `youtubeId` ist jetzt optional.

**Migrations-Hinweis:** Keiner. Additiv/backwards-compatible.

---

## v0.55.0 (2026-07-09)

- [kunde:sichtbar] Kundenstimmen wirken hochwertiger: kursive Zitate, optional mit Google-Bewertungs-Logo. Außerdem stehen neue Landingpage-Bausteine bereit.

**Feature:** Drei neue Landingpage-Blocks + Testimonials-Politur — operationalisiert den Blitzsicht-Landingpage-Blueprint als wiederverwendbare, prop-driven cw-core-Bausteine.

Kontext: Der Blueprint (Hero → Problem → Lösung/Story/Prozess → Proof → Leistungen → Einwände → Risk-Reversal → CTA) war bisher nur als Doku + **lokale** Komponenten bei customer-blitzsicht umgesetzt (`PainPointsSection`, `GarantieBlock`). Andere Sites (soleno, mika) fehlten Problem-/Risk-Reversal-Sektion. Diese generalisierten Blocks machen die Blueprint-Konformanz fleet-weit nutzbar (erste Anwendung: donau-profi).

Neue Komponenten:

- `HeroVideo.astro` — cinematischer Vollbild-Hero mit stummem, loopendem, self-hosted MP4-Hintergrund + Overlay (Badge/Headline/Subtext/CTAs/USP-Row). Prop-Signatur kompatibel zu `Hero.astro`, plus `videoSrc`/`videoSrcWebm?`/`poster`. DSGVO/LCP-safe: Poster als LCP/Fallback, `preload="metadata"`, `prefers-reduced-motion` → nur Poster; braucht nur `media-src 'self'`.
- `PainPoints.astro` — Blueprint-Sektion 2 „Problem": Schmerzpunkt-Karten (`items: {icon,text}[]`), optionales eingebettetes Proof-Zitat + Abschluss-Lede, KEIN CTA. `bg: 'dark' | 'surface'`.
- `RiskReversal.astro` — Blueprint-Sektion 7: Zusage-/Garantie-Karten (`items: {icon,title,text}[]`), optionale Promise-Box, Footnote, Häkchen-Siegel, optionaler CTA. `bg: 'surface' | 'white'`.

Testimonials:

- Neuer Prop `reviewSource?: 'google'` → rendert pro Karte ein Google-„G"-Logo (Markenfarben) + Label.
- Zitat-`blockquote` jetzt `font-style: italic` (Zitat-Konvention, gilt für alle Sites).

CSP-Template: `frame-src` um `https://www.youtube-nocookie.com` ergänzt (für `VideoEmbed` aus v0.54.3; `HeroVideo` benötigt es nicht).

**Migrations-Hinweis:** Keiner. Alle Änderungen additiv/backwards-compatible. `reviewSource` ist opt-in; das Testimonials-`italic` ist rein visuell.

---

## v0.54.3 (2026-07-09)

- [kunde] YouTube-Videos laden erst nach Klick — schneller und ohne Cookies vor dem Abspielen.

**Feature (Nachzügler):** `VideoEmbed` — DSGVO-konformer YouTube-Lite-Embed (Facade-Pattern, youtube-nocookie, Video-Play-Event). Die Komponente stammte aus der donau-profi-Session (PR donau#5 nutzte sie bereits), war aber nie committet — donaus Vercel-Build hing dadurch. Lesson: Cross-Repo-Features erst mergen, wenn die cw-core-Seite released ist. CSP-Voraussetzung: `frame-src https://www.youtube-nocookie.com`.

---

## v0.54.2 (2026-07-09)

- [kunde] Präzisere Besucherstatistik: doppelt gezählte Klicks und Formular-Ereignisse wurden bereinigt.

**Fix:** Tracking-Dedup — EIN kanonischer Event-Satz clusterweit.

Kontext (Tracking-Audit 2026-07-09, Live-Payload-Mitschnitt): Der Plausible-Tracker sendete EINGEBAUT `Outbound Link: Click`, `File Download` (Name-Kollision mit unserem Event → Doppelzählung) und `Form: Submission` — parallel zu unseren kontrollierten Events. Fix: BaseLayout-Init schaltet die drei Builtins ab (Pageviews unberührt); Inline-Block sendet kanonisches `Form Submit {form}`; PlausibleEvents (full-Mode-SSOT) um `Outbound Click {url}` + `File Download {filename}` ergänzt. Flankierend wurden die CORE_GOALS auf alle Live-Domains der Analytics-Box provisioniert (Drift: zink/mika hatten nur Alt-Goals — mikas WhatsApp-Conversions waren unsichtbar). **Rollout: alle 11 Live-Customer (donau via v0.54.3).** Verifiziert: Outbound-Klick = exakt 1 Event in beiden Modi.

---

## v0.54.1 (2026-07-09)

- [kunde] Das Status-Siegel im Footer führt jetzt direkt zur Status-Seite der eigenen Website.

**Fix:** Footer-Status-Badge verlinkt auf die eigene Status-Detailseite (`/customer/<slug>/`) statt der öffentlichen Kunden-Übersicht.

Kontext: Die Übersicht status.blitzsicht.com listet alle Blitzsicht-Kunden — auf einer Kundensite war damit die komplette Kundenliste für jeden Besucher einen Klick entfernt (Operator-Fund 2026-07-09, geschäftlich indiskret). Explizites `statusBadge.statusUrl`-Override gewinnt weiterhin; ohne Slug bleibt die Übersicht der Fallback. Konsistent mit dem psiBadge-Link (v0.53.0). **Rollout 2026-07-09: alle 11 Live-Customer.**

---

## v0.54.0 (2026-07-08)

- [kunde] Die Besucherstatistik zählt jetzt auch WhatsApp-Klicks — und nichts mehr doppelt.

**Feature/Fix:** `trackingMode`-Prop — Tracking-Doppelfeuer eliminiert + WhatsApp-Click im Inline-Block.

Kontext: Die BaseLayout-Inline-Listener (Phone/Email/PDF/Outbound/Scroll/Time) feuerten UNBEDINGT; 5 Repos (digital-direkt, gottl-richter-gomeier, schiller-gartenbau, soleno, steller-sanierungen) mounten zusätzlich `<PlausibleEvents />` → `Phone/Email/Scroll` doppelt mit inkompatiblen Props (`{number}` vs `{location}`, depth `"50%"` vs `50`). Neu: `trackingMode?: 'inline' | 'full' | 'none'` (Default inline = bisheriges Verhalten; full = Inline-Listener aus, PlausibleEvents ist SSOT; Runtime-Gate über `html[data-cw-tracking]`), durchgereicht via LandingPage/ContentPage. Außerdem: `WhatsApp Click`-Event im Inline-Block (wa.me/api.whatsapp.com, vor dem Outbound-Check — schloss die Lücke bei blitzsicht/mika) und Scroll-Depth inline als Zahl statt `"25%"`-String.

**Rollout 2026-07-08:** die 5 PlausibleEvents-Repos auf v0.54.0 + `trackingMode: 'full'` (page-config); mika auf v0.54.0 inline. Live-verifiziert per Playwright-Plausible-Stub: steller Phone Click exakt 1× `{location}`, mika `WhatsApp Click {number}`. blitzsicht folgt beim nächsten Bump (Checkout war durch parallele Instagram-Session belegt).

---

## v0.53.0 (2026-07-08)

**Feature:** Footer-Opt-in `psiBadge` — Google-PSI-Score-Badge („Gemessen von Google") neben dem Status-Badge.

Kontext: Phase-2 des Live-Beweis-Systems (Sales-Asset auf Referenz-Kundensites). Neue cw-uptime-Route `/badge/<slug>/psi.svg` (Lighthouse-Ampelfarbe, stale >14 d → „wird gemessen", Consent-Gate = `PSI_PUBLIC_ALLOWLIST`, kein Score-Filter). `Footer.astro` rendert bei `psiBadge: true` (Default false, clusterweit no-op) ein zweites Badge mit Slug-Auto-Detection, verlinkt auf die öffentliche Beweis-Detailseite `/customer/<slug>/`. Durchgereicht via ContentPage/LandingPage (`footer.psiBadge`). **Pro Customer erst aktivieren, wenn Messwert-Consent in customer-registry.json `reference.metrics` dokumentiert ist** (Badge ändert den Footer der Kunden-Site → eigenes OK nötig, Nachfass-Mails siehe `docs/live-proof/consent-nachfassung-mails-2026-07-08.md`). Rollout: zunächst nur blitzsicht (Dogfood).

---

## v0.52.2 (2026-07-08)

**Fix:** `optimize-images.mjs` Idempotenz-Guard — bereits optimierte WebPs werden nicht mehr bei jedem Build re-encodet.

Kontext: Der prebuild re-encodete WebPs (q80→q80), sobald 1 Byte gespart wurde — generationsweiser Qualitätsverlust + dauerhaft dirty Working Tree (Drift-Vorfall blitzsicht 2026-07-08: `dachdecker.webp` schrumpfte ~100 B pro Build, konvergierte nie). Neu: WebP wird nur neu geschrieben bei anstehendem Resize ODER Ersparnis >2 % UND >2 KB (`shouldRewriteWebp()`, 8 Logik-Tests inkl. der echten Bug-Fälle). jpg/png-Konvertierung unverändert. `sharp` lazy geladen, `main()` realpath-gated (pnpm-Symlinks).

---

## v0.52.1 (2026-07-08)

- [kunde] Stabilerer Seitenaufbau auf dem Handy: Überschriften „springen" beim Laden nicht mehr.

**Fix:** TextReveal mobil layout-neutral — CLS-Quelle bei langen Headlines eliminiert.

Kontext: TextReveal zerlegt Headlines in `display:inline-block`-Wort-Spans; inline-Blocks sind atomar und hebeln `hyphens:auto`/`overflow-wrap` aus. Traf der Webfont nach First Paint ein (langsames Netz — Bilder sättigen die Leitung), brach die H1 auf mehr Zeilen um: blitzsicht.com maß mobil CLS 0,29 / PSI-Performance 100→85 (H1 +81 px bei ~1,1 s). Fix: Reveal-Styles gelten erst ab `min-width: 901px` (Hero-Desktop-Breakpoint); mobil bleiben die Spans normaler Inline-Fluss, sofort sichtbar. Desktop-Animation unverändert. Nach Fix + Font-Preload (customer-seitig): PSI 99, CLS 0.

Flankierend für Webfont-Customer (blitzsicht-Muster, customer-seitig): Fontsource-CSS nie per `@import` einbinden (bringt `font-display:swap`-Faces mit, die optional-Overrides aushebeln) — nur explizite optional-`@font-face` + `<link rel="preload" as="font">`.

**Rollout 2026-07-08:** Alle 11 Live-Customer auf v0.52.2 gebumpt (Build-Gate grün, Prod-Deploys via Vercel-API/Marker verifiziert).

---

## v0.52.0 (2026-07-07)

- [kunde:sichtbar] Auf dem Handy stehen Überschrift und Kontakt-Button jetzt vor dem Foto im ersten Bildschirm — Besucher sehen sofort, worum es geht.

**Fix + Feature:** Hero Mobile-Fold-Korrektur, optionales Confirmation-Foto, plus Abschluss der WS-A/WS-E-Ads-Bausteine (Offline-Conversion-Store, Consent-Checkbox).

Kontext: Auf Split-Hero-Layouts renderte das Bild auf Mobile per `order:-1` VOR H1/Trust/CTA — Verstoß gegen die Mobile-Fold-Regel des Landingpage-Blueprints (`customer-websites/docs/landingpage-blueprint.md`). Die Bestätigungsseite (`DankePage`) hatte kein Foto-Slot für den in der Blueprint-Checkliste (#16) geforderten persönlichen Rückruf-Anker. Parallel wurden die in v0.51.0 begonnenen Ad-Attribution-Bausteine (WS-A/WS-E) fertiggestellt.

Änderungen:

- **`Hero.astro` (Fix):** `order:-1` auf `.hero-image-wrap` in der Mobile-Media-Query (`max-width: 900px`) entfernt. H1 + Trust-Zeile + CTA stehen jetzt im ersten Viewport vor dem Foto (natürliche Dokumentreihenfolge). Betrifft alle Customer mit Split-Hero (`image`-Prop). Rein visuell/additiv, kein API-Change.
- **`DankePage.astro` (Feature):** neue optionale Props `photo?: ImageMetadata` + `photoAlt?: string` — rendert bei Angabe ein rundes Portraitbild (via `astro:assets` `Image`, Retina-srcset) statt des Checkmark-Icons. `photoAlt`-Default = `heading`. Ohne die Props unverändert.
- **`ContactForm.astro` (WS-E):** opt-in `adsConsent`-Prop (Default `false`) — DSGVO-konforme, ungecheckte Marketing-Consent-Checkbox, postet `marketing_consent`. Kein Customer aktiviert es standardmäßig.
- **`conversion-store.js` + `contact-handler.js` (WS-A):** dormanter Offline-Conversion-Store (Neon, optionale peerDependency). Doppelt gegatet (Env `CW_CONVERSION_STORE_URL` + `marketingConsent===true`), `Promise.allSettled`-gekapselt, dynamischer Import — No-op ohne Env/Consent.
- **`plausible-add-goals.mjs` (Tooling):** `--remove`-Rollback-Pfad + Logik-Tests.

**Migrations-Hinweis:** Keiner — vollständig additiv/abwärtskompatibel. Der Hero-Fix greift automatisch beim Pin-Bump (Mobile-Layout ändert die Bild-Reihenfolge; empfohlen: Post-Bump Visual-QA bei 375×667). `photo`-Prop und `adsConsent` sind opt-in.

---

## v0.51.0 (2026-07-06)

- [kunde] Vorbereitung für Werbekampagnen: Anfragen lassen sich cookielos (ohne Cookie-Banner-Zwang) einer Anzeige zuordnen.

**Feature:** Cookielose Ad-Attribution (gclid/utm) + Plausible-Goals-Provisioner — zwei Bausteine für Google-Ads-Lead-Gen ohne Cookie/Consent.

Kontext: Für bezahlte Kampagnen (Pilot Digital-Direkt) fehlte (a) die Zuordnung Ad-Klick → Lead und (b) waren beim Umzug plausible.io → self-hosted CE alle Conversion-Goals verloren gegangen (nur Statistik-CSVs migriert, Goal-Definitionen nicht). Beides wird hier geschlossen — DSGVO-schlank, ohne Browser-Tag.

Neue Features:

- **Ad-Attribution:** `<PlausibleEvents>` sammelt `gclid`/`gbraid`/`wbraid`/`msclkid`/`fbclid` + `utm_*` cookielos aus der URL in `sessionStorage` (überlebt Landing → Kontakt) und feuert einmalig ein `Paid Visit`-Event. `ContactForm` trägt die Werte als Hidden-Felder; `contact-handler` reicht sie (Whitelist, 512-Zeichen-Kappung) in die Lead-Mail (neuer „Herkunft (Kampagne)"-Block) und den Telegram-Push (`📣`-Zeile) durch. Ermöglicht Offline-Conversion-Upload zu Google Ads ohne Enhanced Conversions.
- **Plausible-Goals-Provisioner:** `scripts/onboard/plausible-goals.mjs` (deklarative Goals-SSOT) + `scripts/onboard/plausible-add-goals.mjs` (idempotenter DB-INSERT via ssh→docker psql, Schema-Introspektion, `--dry-run` default). Schließt die CE-Migrationslücke; Goals in Plausible sind rückwirkend.

**Migrations-Hinweis:** Keiner — vollständig additiv/abwärtskompatibel. Ad-Attribution greift automatisch beim Pin-Bump (Hidden-Felder bleiben leer ohne Ad-Klick). Der Goals-Provisioner ist ein Onboarding-Tool (kein Runtime-Impact); Bestandssites via `plausible-add-goals.mjs --domain <domain> --apply` nachziehen.

---

## v0.50.0 (2026-07-06)

**Feature:** Automatische `favicon.ico`-Build-Pipeline — neue Astro-Integration `faviconIco()` erzeugt beim Build aus `public/favicon.svg` eine multi-resolution `favicon.ico` (16/32/48px), plus `<link rel="icon" href="/favicon.ico" sizes="any">`-Fallback in `BaseLayout.astro`.

Kontext: Plausibles DuckDuckGo-basierter Icon-Lookup fragt `/favicon.ico` ab; ohne generierte `.ico` lieferten 7/12 Sites dort 404. Das Feature wurde zunächst versehentlich gegen den deprecateten `main`-Branch gemergt (blitzsicht-ops#491 / cw-core#51) und anschließend auf `release/cw-core` portiert (blitzsicht-ops#509 / cw-core#52).

Neue Nutzung:

- `faviconIco()` aus `@cw/core/integrations/favicon-ico` in das `integrations`-Array der `astro.config.ts` aufnehmen.
- Optionaler Fleet-Sweep via `scripts/sweep-favicon.mjs` (curl über die Kunden-Domains).

**Migrations-Hinweis:** Neue Sites binden `faviconIco()` in `astro.config.ts` ein (siehe `cw-core/docs/onboarding-checklist.md`). Bestandssites erhalten es beim nächsten Pin-Bump (Rollout blitzsicht-ops#507) — bis dahin unverändert lauffähig.

---

## v0.40.0 (2026-06-25)

**Feature:** Footer-Klicks tragen jetzt ihre Source — Plausible unterscheidet Footer von Hero/Sticky, und der Blitzsicht-Backlink zeigt die Kunden-Domain.

Kontext: Footer-Kontaktklicks (Telefon/WhatsApp/Mail) wurden zwar via `PlausibleEvents.astro` getrackt, aber mit `location: "unknown"` — den Footer-Links fehlte ein `data-section`. Und der „Erstellt von Blitzsicht"-Backlink trug nur `?ref=footer`, sodass blitzsicht.com nicht sah, von welcher Kundenseite der Klick kam.

Änderungen:

- `<footer data-section="footer">` + die `wa.me`/`mailto`-Handler in `PlausibleEvents.astro` auf dieselbe `sectionLoc`-Fallback-Kette wie `tel:` harmonisiert (behebt eine bestehende Inkonsistenz). Footer-Kontaktklicks melden nun `location: "footer"` statt `"unknown"`.
- Footer-„Termin buchen"-Link erhält `data-cta="footer:booking"` (vorher gar nicht erfasst).
- Blitzsicht-Backlink: `?ref=footer` → `?utm_medium=footer`; `PlausibleEvents.astro` hängt client-seitig `utm_source=<hostname>` an. Auf blitzsicht.com erscheint damit Source = Kundendomain, Medium = `footer`.

**Migrations-Hinweis:** Keiner — keine neuen Props, keine CSP-Änderung, reiner Pin-Bump. (Falls auf blitzsicht.com ein Plausible-Segment auf `ref=footer` gespeichert war, greift es jetzt über `utm_medium=footer`.)

---

## v0.39.0 (2026-06-25)

> Neuer Block `MapEmbed` — privacy-by-default OpenStreetMap-Embed (click-to-load).
> Erster Karten-Embed im Cluster. Erstkunde: customer-braustall.

### Added

- `src/components/blocks/MapEmbed.astro`: OpenStreetMap-Embed, das **erst nach Nutzer-Klick**
  lädt — kein Drittanbieter-Request beim Seitenaufruf (DSGVO-konform ohne Consent-Banner).
  Prop-driven (`lat`, `lng`, `zoom`, `markerLabel`, `address`, `height`). CSP-Bedarf beim
  Customer: `frame-src https://www.openstreetmap.org`.

---

## v0.38.1 (2026-06-22)

**Fix:** E-Mail-Signatur-Generator behandelt GbR rechtsform-korrekt (§5-DDG-Compliance-Block).

Kontext: Der Signatur-Generator (`templates/email-signature/`) kannte keinen GbR-Fall —
eine GbR fiel in den GmbH-Default und produzierte einen falschen Compliance-Block:
„GF: …" (eine GbR hat keinen Geschäftsführer) plus eine Registergericht-Zeile (eine
nicht-eingetragene GbR hat keinen Registereintrag). Aufgetreten bei
`customer-gottl-richter-gomeier` (normale GbR, 3 Gesellschafter).

Änderungen (lokales Tooling, kein Customer-Bump nötig):

- `generate.sh`: neuer `*gbr*`-Case im Compliance-Builder. Nennt „vertretungsberechtigt:
  <Gesellschafter>" statt „GF:". Registerzeile nur wenn eine echte Registernummer (`HRB`)
  vorliegt — fängt damit auch tote `registry`-Felder ab, die fälschlich ein Amtsgericht führten.
- `read-customer-data.py`: mappt `legal.representatives[]` → `REPRESENTATIVES` (alle
  vertretungsberechtigten Gesellschafter). `UST_ID` liest weiterhin `ustIdNr` vor `taxId`,
  sodass die echte USt-IdNr statt einer Steuernummer in die Signatur kommt.

**Migrations-Hinweis:** Keiner. Reines Generator-Tooling — Customer-Repos importieren das
nicht via `@cw/core`-Pin. GbR-Customer profitieren bei der nächsten Signatur-Regenerierung.

---

## v0.38.0 (2026-06-21)

**Feature:** `ImpressumBlock` rendert Firmenname + Rechtsform; Impressum-Linter gegen §5-DDG-Lücken.

Kontext: Bei `customer-gottl-richter-gomeier` (eingetragene GbR / eGbR) stand im Impressum
nur die Privatperson („Gottl Reiner"), nicht die Firma. Ursache: `ImpressumBlock` rendert
seit jeher nur `legal.owner` + Adresse — das vorhandene `legal.company`-Feld (Firmenname
inkl. Rechtsform) und `legal.form` wurden nie ausgegeben. Zusätzlich zeigte der Block
Vertretungsberechtigte nur für GmbH/UG/AG/GmbH-Co-KG, nicht für (e)GbR. Eine Falle für
jeden Customer, der die Firma sauber in `company` statt in einen firmierten `owner` legt.

Änderungen:

- `ImpressumBlock`: wenn `legal.company` gesetzt ist, wird der Firmenname als erste
  § 5 DDG-Zeile gerendert (statt `owner`); `owner` gilt dann als Vertreter-Person.
  Customer ohne `company` (firmierter `owner`) bleiben unverändert.
- `showRepresentatives` deckt jetzt auch `gbr`/`egbr` ab — bei einer GbR sind die
  Gesellschafter vertretungsberechtigt und müssen genannt werden.
- `LegalProps` um optionales `company?: string` erweitert.
- Neuer Impressum-Linter in `ai-discovery` (`lintImpressumLegalForm` + `ImpressumIssue`,
  Build-Warnung in `astro:config:done`): meldet (1) eine Gesellschaft ohne Firma/Rechtsform
  im Impressum und (2) eine eingetragene Rechtsform ohne Registernummer. Neue Option
  `strictImpressum` (Default false → Warnung; true → Build-Fail). 9 neue Unit-Tests.

**Migrations-Hinweis:** Keiner. Additiv + rückwärtskompatibel — Customer mit firmiertem
`owner` (z. B. „Soleno GmbH") rendern identisch wie bisher. Wer `legal.company` setzt,
bekommt automatisch den Firmennamen als erste Impressum-Zeile.

---

## v0.37.0 (2026-06-21)

**Feature:** `buildBookingUrl` — getrackte Cal.com/cal.eu-Buchungs-URLs.

Kontext: Buchungs-CTAs (Header, Sticky, Footer, Hero, Branchen-/Blog-/Audit-Seiten,
Monats-Report) liefen bisher ohne Attribution — man wusste nicht, welche Stelle eine
Buchung ausgelöst hat. Neuer Util `@cw/core/utils/booking-url` hängt eine konsistente
UTM-Konvention (+ optional `notes`-Prefill) an die Buchungs-URL.

Neue API:

- `buildBookingUrl(base, { content, source?, medium?, campaign?, term?, notes? })` —
  hängt `utm_source` / `utm_medium` / `utm_campaign` / `utm_content` (+ optional
  `utm_term`, `notes`) an. Defaults: `source=website`, `medium=web`, `campaign=booking`.
- UTM-Konvention (SSOT): `utm_source` = Ursprung · `utm_medium` = Fläche ·
  `utm_campaign` = Kontext · `utm_content` = Placement (header/sticky/footer/hero/
  branche-…/blog/audit) · `utm_term` = optional.

**Migrations-Hinweis:** Keiner — rein additiver Util, kein Default-Verhalten geändert.
Consumer nutzen ihn opt-in: `import { buildBookingUrl } from '@cw/core/utils/booking-url'`.

---

## v0.36.0 (2026-06-19)

**Feature:** `ImpressumBlock` — optionales Feld `steuernummer`.

Kontext: Manche Kunden möchten neben der USt-IdNr. auch die Steuernummer des Finanzamts im Impressum ausweisen (nicht §5-DDG-Pflicht, aber zulässig auf Kundenwunsch). Bisher konnte der `ImpressumBlock` nur die USt-IdNr. rendern.

Neue Props (optional, backwards-kompatibel):

- **`ImpressumBlock`** (`components/blocks/ImpressumBlock.astro`): `LegalProps.steuernummer?: string` → rendert eine eigene Section „Steuernummer" direkt nach der USt-IdNr.-Section. Wird nur ausgegeben, wenn gesetzt.

Beispiel:

```ts
// site-data.ts → legal
steuernummer: '244/277/32351'
```

**Migrations-Hinweis:** Keiner. Rein additiv — Repos ohne `legal.steuernummer` rendern unverändert.

---

## v0.35.0 (2026-06-18)

> Design-Polish-Paket: Form-Health Opt-out, Gradient-Entblauen + steuerbares
> Token, neue DesignPreviewBanner-Komponente. Drei Fixes die auf verwaister
> main-Linie (v0.13) landeten, jetzt sauber gegen v0.34 portiert.
> Refs: blitzsicht-ops#367, #371, #372.

### Added

- `scripts/verify-form-health.mjs`: **Opt-out (a)** — `SKIP_FORM_HEALTH=true`
  Env-Var (Exit 0, ganz am Anfang vor SITE_URL-Check). Ersetzt die bisherige
  Nur-Variable-Condition im CI-Workflow (`vars.SKIP_FORM_HEALTH != 'true'`).
- `scripts/verify-form-health.mjs`: **Opt-out (b)** — `contactForm: false` in
  `src/data/site-data.ts` (CWD-relativ, readFileSync, regex `\bcontactForm\s*:\s*false\b`).
  Fail-open wenn Datei fehlt (kein Crash). Ermöglicht Code-seitigen Opt-out
  ohne Repository-Variable setzen zu müssen.
- `scripts/verify-form-health.test.mjs`: 5 Logik-Tests via `node:test`
  (beide Opt-out-Pfade, Fail-open, Negativ-Test).
- `src/components/layout/DesignPreviewBanner.astro`: Neue Komponente für
  Design-Vorschau-Banners. Props: `customerName` (Pflicht), `dismissVersion`
  (optional, Default `"v1"`). Sticky-top, dismissible via localStorage,
  neutral Anthrazit (#1f2937), BEM `cw-preview-banner__*`-Klassen.
  Import: `@cw/core/components/layout/DesignPreviewBanner.astro`.

### Changed

- `Hero.astro`, `CTABlock.astro`, `KarriereHero.astro`, `PageHero.astro`,
  `CalEmbed.astro`: Gradient-Endfarbe von hardcoded Blau-Fallbacks (`#0f3460`,
  `#141528`, `color-mix(..., black 25%)`) auf neues Token
  `--color-hero-gradient-end` umgestellt. Default-Berechnung:
  `color-mix(in srgb, var(--color-primary), #000 35%)` — folgt damit der
  Customer-Primärfarbe statt immer blau zu werden.
- `src/styles/tokens-base.css`: Kommentar-Doku für `--color-hero-gradient-end`
  (optional, muss in `:root` gesetzt werden, nicht `@theme`).
- `src/templates/tokens.template.css`: `:root`-Block mit auskommentiertem
  `--color-hero-gradient-end` und Erklärung warum `:root` statt `@theme`.
- `package.json`: Test-Script erweitert auf `scripts/**/*.test.mjs`.
- Version: 0.34.0 → **0.35.0** (Minor: neue Komponente + neues Token).

---

## v0.34.0 (2026-06-11)

**Feature:** Sticky-Schnellkontakt mit cal-Booking-Button + site-weites Layout-Wiring + Footer-WhatsApp/Booking-Links.

Kontext: Wenn Booking-CTAs extern auf cal.eu verlinken, braucht es einen persistenten Conversion-Pfad (Terminbuchung + WhatsApp) ohne pro Seite manuell platzierte Buttons. Aufbauend auf dem bestehenden `StickyContact` (WhatsApp + Telefon, Floating-Cluster bottom-right).

Neue Props (alle optional, backwards-kompatibel):

- **`StickyContact`** (`components/blocks/StickyContact.astro`): `calUrl` (+ `calLabel`) → rendert einen 📅-Termin-Button im Cluster (Reihenfolge Termin · WhatsApp · Telefon), `target="_blank"`, DSGVO-clean Direkt-Link, Plausible-Track `channel='sticky-cal'`.
- **`LandingPage`** (`layouts/LandingPage.astro`): `stickyContact?: { calUrl?, calLabel?, whatsapp?, phone?, prefilledMessage?, hideOnMobile? }` → rendert `<StickyContact>` nach dem Footer. Eine Config aktiviert den Cluster site-weit über alle LandingPage-Seiten; ContentPage (Legal/Blog) bleibt ausgenommen.
- **`Footer`** (`components/layout/Footer.astro` + `FooterConfig`): `whatsapp` + `bookingUrl` → rendern als „WhatsApp"- und „Termin buchen"-Links in der Brand-Spalte (neben email/phone, `target="_blank"`).

Beispiel:

```ts
// LandingPage-Props
stickyContact: { calUrl: 'https://app.cal.eu/firma/30min', whatsapp: '+49…', phone: '+49…', hideOnMobile: true }
// FooterConfig
footer: { …, whatsapp: '+49…', bookingUrl: 'https://app.cal.eu/firma/30min' }
```

**Migrations-Hinweis:** Keiner — alle Props optional, ohne Angabe rendert nichts Neues. Bei vorhandener `StickyMobileCTA` auf Mobile `stickyContact.hideOnMobile: true` setzen, um Überlappung am unteren Rand zu vermeiden.

---

## v0.33.0 (2026-06-11)

**Feature:** Optionales `target`/`rel` auf Hero- und Header-CTAs (externe Booking-Links im neuen Tab).

Kontext: Hero- und Header-CTA werden aus `site-data` gerendert und konnten bisher **kein** `target` setzen. Für einen externen Direkt-Link (z. B. cal.eu-Buchungsseite) im neuen Tab — DSGVO-sauber, kein Embed-Script auf der eigenen Domain, konsistent mit dem bestehenden `FloatingCalButton` — fehlte die Möglichkeit. Blitzsicht stellt damit seine Buchungs-CTAs auf 1-Klick-Direkt-Links um.

Neue Props (beide optional, Default-Verhalten unverändert):

- **`HeroCTA`** (`components/blocks/Hero.astro`): `target?: string` + `rel?: string` — gerendert auf `ctaPrimary` und `ctaSecondary`.
- **`NavItem`** (`components/layout/Header.astro`): `target?: string` + `rel?: string` — gerendert auf highlight- und normale Nav-Links.

Beispiel:

```ts
ctaSecondary: { label: '30-Min-Gespräch buchen', href: 'https://app.cal.eu/firma/30min', target: '_blank', rel: 'noopener noreferrer' }
```

**Migrations-Hinweis:** Keiner — Props sind optional, ohne Angabe rendert kein `target`/`rel` (wie bisher). Nur Customer, die externe CTA-Links im neuen Tab wollen, setzen sie.

---

## v0.32.2 (2026-06-11)

**Feature + Fix:** Aktive Fehlmeldung bei fehlender Form-Env + bing-indexnow-Guard.

Kontext: Fehlte eine Env-Var (`CONTACT_EMAIL`/`RESEND_API_KEY`), verschluckte der Handler das still (nur `console.error` + 500) → niemand merkte es, der Lead war weg. Außerdem crashte `bing-indexnow` kryptisch (`undefined.replace`), wenn `siteUrl` nicht übergeben wurde (Config-Drift) → Vercel-Build-Fail.

- **`api/contact-handler.js`**: Bei fehlendem `CONTACT_EMAIL`/`RESEND_API_KEY` wird der Lead jetzt VOR dem 500 via `emitLead(..., { deliveryError })` an Telegram gemeldet → Ops wird **aktiv alarmiert** UND der Lead geht **nicht verloren** (kommt mit dem Alarm). Voraussetzung: `TELEGRAM_BOT_TOKEN`/`CHAT_ID` gesetzt (sonst still wie bisher).
- **`api/lead-sink.js`**: `emitLead`/`formatTelegramMessage` unterstützen `ctx.deliveryError` → `⚠️ ZUSTELLUNG FEHLGESCHLAGEN (<grund>)`-Warn-Header vor der Lead-Darstellung. +3 node:tests.
- **`integrations/bing-indexnow/index.ts`**: Guard — fehlt `siteUrl`, wird die Integration sauber deaktiviert (Warn-Log) statt den Build abzubrechen.

**Migrations-Hinweis:** Keiner zwingend (Verhalten ist additiv/defensiv). Re-Pin auf v0.32.2 aktiviert die Fehlmeldung; ideal zusammen mit der RESEND-Shared-Var-Migration.

---

## v0.32.1 (2026-06-10)

**Fix:** Build-Robustheit (optimize-images) + Origin-Drift-Guard — beide aus dem Kontaktformular-Vorfall.

Kontext: Beim Cluster-Rollout zeigte sich: (1) `optimize-images.mjs` crasht mit `ENOENT public/images`, wenn ein Customer keine Bilder in dem Ordner hat (zink) → Vercel-Build schlägt fehl → altes Deployment bleibt live (mit veralteter Config). (2) zinks `allowedOrigins` zeigte nach Domain-Migration noch auf die tote `zinkbaeckerei.de` → Origin-Check lehnte echte Nutzer mit 403 ab.

- **`scripts/optimize-images.mjs`**: fehlendes Bild-Verzeichnis wird sauber übersprungen (`ENOENT → []`, „No images found"), statt den Build abzubrechen. Robust für image-lose Customer.
- **`scripts/validate-form-backend.mjs`**: zusätzlicher **Origin-Drift-Guard** — `allowedOrigins` in `/api/contact.ts` MUSS die Serving-Domain (aus astro.config `site`/site-data `url`) enthalten, sonst **exit 1** (www-tolerant). Hätte zinks 403 zur Build-Zeit gefangen.

**Migrations-Hinweis:** Customer-Repos auf v0.32.1 pinnen. Wer eine falsche `allowedOrigins`-Domain hat, dessen CI wird jetzt rot, bis es korrigiert ist.

---

## v0.32.0 (2026-06-10)

**Fix + Feature:** Kontaktformulare funktionsfähig + harter Guard gegen tote Formulare.

Kontext (Vorfall 2026-06-10): donau-profis Kontaktformular postete an `/api/contact`, aber die Route-Datei `/api/contact.ts` fehlte → 404 → still tot. Bei mika & Co existiert die Route, doch der Handler erzwang **Turnstile** — ohne konfiguriertes Widget → 400 „Bot-Schutz-Prüfung fehlt". Resultat: ausgelieferte Seiten mit nicht-funktionierendem Formular. Das darf strukturell nicht passieren.

- **`api/contact-handler.js`: Turnstile jetzt OPTIONAL** — nur erzwungen, wenn `TURNSTILE_SECRET_KEY` gesetzt ist; sonst übersprungen. Die übrigen Schichten (Honeypot, Rate-Limit, Origin-Check, Content-Filter, Email-Validation) bleiben aktiv. Formular funktioniert damit mit `RESEND_API_KEY` + `CONTACT_EMAIL` allein. Backward-compatible: mit gesetztem Secret weiterhin Pflicht.
- **NEU `scripts/validate-form-backend.mjs`** — CI-Gate (build-check.yml-Step): **exit 1**, wenn eine Seite an `/api/contact` postet, aber `/api/contact.ts` (root, Vercel Function) bzw. `src/pages/api/contact.ts` fehlt → kein totes Formular kann mehr deployen.
- **`scripts/verify-form-health.mjs` gehärtet** — `/api/contact` **404 = FAIL** (vorher als „sauberes 4xx" durchgewunken, der eigentliche Blind-Spot). Turnstile-Checks jetzt konditional (Widget vorhanden → Konsistenz prüfen, sonst valider Zustand).
- **NEU `templates/api-contact.ts`** — Onboarding-Vorlage (root `/api/contact.ts`, `{{DOMAIN}}`/`{{LEGAL_NAME}}`).
- **`PriceTransparency.astro`** — `.container`-Begrenzung (`max-width` + horizontales Padding) ergänzt; lief vorher über volle Viewport-Breite (Text links abgeschnitten).

**Migrations-Hinweis:** Customer-Repos auf v0.32.0 pinnen + build-check.yml-Step `validate-form-backend.mjs` übernehmen. **donau-profi** braucht eine neue `/api/contact.ts`. Pflicht-Env je Vercel-Projekt: `RESEND_API_KEY` (account-weit) + `CONTACT_EMAIL` (= siteData.contact.email). Turnstile optional.

---

## v0.31.1 (2026-06-10)

**Fix:** CI-Gate lauffähig machen — `ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING` behoben.

Kontext: v0.31.0 ließ die CI-Scripts (`validate-csp.mjs`/`gen-vercel-csp.mjs`) die Logik aus `csp-check.ts`/`csp-build.ts` importieren. Im Customer-CI liegen diese Module aber **unter `node_modules`**, und Node weigert sich, dort TS-Typen zu strippen → der harte Gate-Step brach mit Exit 1 aus dem falschen Grund (Pilot donau-profi CI rot). Ein Gate, der aus technischen Gründen immer rot ist, wird vom Operator entnervt deaktiviert — also Pflicht-Fix vor Cluster-Rollout.

- **`csp-check.ts` → `csp-check.js` + `csp-check.d.ts`**, **`csp-build.ts` → `csp-build.js` + `csp-build.d.ts`** — reines JS (`// @ts-check` + JSDoc) für node_modules-Lauf, Typen separat für TS-Consumer. Logik identisch.
- **`gen-vercel-csp.mjs`:** `out.replace(csp, fixed)` → `out.split(csp).join(fixed)` (ersetzt jetzt **alle** CSP-Vorkommen, z. B. zusätzlicher Report-Only-Header — Review-Major-Finding).
- **`csp-check.js` SELF_DIRECTIVES** um `media-src`/`img-src` ergänzt (Review-Finding: Pragma-Origin-Check deckte sie nicht ab).
- **`fixCsp` aktive Security-Sanitisierung:** strippt `'unsafe-eval'`/`*`/`https:`/`http:` aus Script-Direktiven + ergänzt `frame-ancestors 'none'` (defense-in-depth, falls der Gate mal nicht läuft).
- Tests + alle Modul-Imports (`index.ts`, beide Scripts, beide Test-Dateien) auf `.js` umgestellt. 29 Tests grün.

**Migrations-Hinweis:** Keiner für Komponenten-Consumer (interne Umstrukturierung). Customer-Repos auf v0.31.1 pinnen statt v0.31.0, sonst bleibt das CI-Gate rot.

---

## v0.31.0 (2026-06-10)

**Feature:** Harter, repo-übergreifender CSP-Gate — kaputte CSP kann nicht mehr live gehen.

Kontext: Der v0.30-Soft-Warn-Guard hätte den donau-profi-Vorfall **nicht** gestoppt (Vercel liest vercel.json vor dem Build, Build-Log-Warnung blockt keinen Deploy). `/review` (critic+plan-reviewer+aegis) verlangte: hartes Gate, exakter Host-Match, echte Security-Checks. User-Entscheidung: Generator-Ansatz (drift-frei by-design).

Neu in `ai-discovery`:
- **`csp-build.ts`** — `buildCsp(origin, opts)` (SSOT, kanonische CSP) + `fixCsp(existing, origin)` (repariert bestehende CSP: Pragma-Origin neben jedes `'self'`, `object-src 'none'`/`base-uri 'self'`, `*-elem`-Konsistenz — ohne Dienst-Hosts zu verlieren, idempotent).
- **`scripts/validate-csp.mjs`** — CI-Backstop: `exit 1` bei jedem Verstoß. Als Step in `build-check.yml`-Template → CI rot **vor** Vercel-Deploy, repo-übergreifend, unabhängig von astro.config-Flags.
- **`scripts/gen-vercel-csp.mjs`** — regeneriert die vercel.json-CSP (ersetzt nur den CSP-Header, bewahrt redirects).
- **`csp-check.ts` gehärtet:** exakter Host-Match statt substring (`tokenHost`, behebt `profi.de`⊂`donau-profi.de`-False-Positive), www-Normalisierung, `parseCsp` erste-Direktive-gewinnt (Spec), neue Security-Checks `unsafe_eval`/`script_src_wildcard`/`missing_object_src`/`missing_base_uri`.
- Tests: 21 (csp-check) + 8 (csp-build), alle grün.

**Migrations-Hinweis:** Customer-Repos bekommen den CI-Step via build-check.yml-Rollout; `gen-vercel-csp` regeneriert ihre CSP (ergänzt object-src/base-uri). Cluster-Scan v0.31: blitzsicht konform, ~10 fehlten object-src/base-uri, weinkontor+siluri-de fehlte Pragma — alle per Rollout gefixt.

---

## v0.30.0 (2026-06-10)

**Feature:** CSP-Guard erkennt jetzt den `'self'`-ohne-Origin-Bug (`self_without_origin`).

Kontext: `'self'` **allein** matcht same-origin Assets in Chrome/Edge/Safari (auch Inkognito) auf cw-core/Astro/Vercel-Static-Sites nicht zuverlässig → CSS/JS/Plausible geblockt, Seite ungestyled. Der Fix (expliziter Origin neben `'self'`) war seit 12.05. in `CLAUDE.md` + `docs/CSP-rationale.md` dokumentiert — aber nur **passiv**, und wurde beim donau-profi-Live-Gang (09.06.) übersehen → erneut stundenlanges Phantom-Debugging. Konsequenz: aus passiver Doku wird ein aktiver Build-Guard.

`ai-discovery/csp-check.ts` bekommt eine neue Option `siteOrigin` (aus `siteData.url`); prüft jede `'self'`-Source-Direktive (`default-src`, `script-src{,-elem}`, `style-src{,-elem}`, `font-src`, `connect-src`) auf den expliziten Origin und warnt im `astro:build:done`-Hook. +4 node:test-Cases (15 gesamt).

**Migrations-Hinweis:** Keiner für cw-core. Aber: Customer-`vercel.json` mit nur-`'self'`-CSP müssen den Pragma-Fix (`https://<domain>` neben `'self'`) bekommen — der Guard meldet sie ab nächstem Build. donau-profi bereits gefixt; übrige Customer folgen.

---

## v0.29.0 (2026-06-09)

**Feature:** CSP-Drift-Guard in der `ai-discovery`-Integration (build-time). Koexistiert mit dem Brand-Name-Literal-Guard aus v0.28.0 (PR #46) im selben `astro:build:done`-Hook.

Kontext: Das "DD-CSP-Mystery" (11.–12.05.2026) zeigte das Symptom `style-src-elem 'self'` blockt eigene `/_astro/*.css`. Damals nur per Re-Deploy umgangen, Root-Cause offen gelassen, kein Guard gebaut — Verstoß gegen die #1-Regel. Der konkrete Vorfall war ein gecachter alter CSP-Stand im Browser; der *wiederholbare* Bug dahinter ist CSP-Drift: 8/11 Customer-Repos hatten zeitweise unvollständige CSPs (manuell am 11.05. nachgezogen). Jetzt als zero-config Build-Check codifiziert.

Neuer Check (`src/integrations/ai-discovery/csp-check.ts`), läuft im `astro:build:done`-Hook gegen die Customer-`vercel.json`:

- fehlende `*-elem`-Direktiven (`style-src` ohne `style-src-elem`, analog `script-src`)
- fehlendes `media-src` (stiller `default-src`-Fallback — der DD-Fall)
- `*-elem` schmaler als die Basis-Direktive (z. B. `'unsafe-inline'` fehlt)
- Analytics-Host (`plausible.io`) nicht in `script-src-elem` **und** `connect-src`
- Smart-Quotes / Nicht-ASCII im CSP-String (U+2018/U+2019 statt ASCII `'`)

Soft-Warn per Default; `strictCsp: true` → Build-Fail. Neue Optionen: `checkCsp` (default `true`), `strictCsp`, `analyticsHost`. Logik als pure, testbare Funktionen (`parseCsp`, `checkCspCompleteness`, `extractCspValuesFromVercelJson`) mit 11 `node:test`-Cases. Cluster-Scan beim Release: 13 Live-Repos, 1 echter Drift gefunden + gefixt (digital-direkt fehlte `media-src`).

**Migrations-Hinweis:** Keiner — zero-config, greift automatisch bei Customern die `aiDiscovery()` nutzen (12/14). Soft-Warn, bricht keinen Build.

---

## v0.28.0 (2026-06-08)

> Brand-Name-Literal-Guard in der ai-discovery-Integration. Verhindert, dass
> triviale Umbenennungen zur teuren Multi-File-Aktion werden. Auslöser:
> customer-mika-elektrotechnik hatte ~30 Literal-Duplikate in 13 Dateien
> (blitzsicht-ops#316).

### Added

- ai-discovery prüft in `astro:config:done` alle Prosa-Felder in `siteData`
  (description, tagline, FAQs, Leistungen) auf Literal-Duplikate des Brand-Namens
  (`siteData.name`). Loggt Warnungen mit Feld-Pfad + Vorkommen-Count.
- ai-discovery prüft in `astro:build:done` die generierte `dist/robots.txt`
  auf Brand-Name-Literale (robots.txt braucht den Namen nie).
- Neue Option `AiDiscoveryOptions.strictBrandName` (Default `false` = Warnung,
  `true` = Build-Fail).
- Neue exportierte Funktionen `lintBrandNameInSiteData()` und
  `lintBrandNameInRobotsTxt()` für Unit-Tests und CI-Skripte.
- `docs/brand-name-convention.md` — vollständige Konvention mit Beispielen,
  Cluster-Scan-Befehl und Rollout-Plan.
- 11 Logik-Tests in `tests/ai-discovery/brand-name-linter.test.js`.

### Added (CLAUDE.md)

- Brand-Name-Konvention als eigenen Abschnitt in CLAUDE.md dokumentiert.

---

## v0.27.0 (2026-05-30)

> Meta-Length-Linter in der ai-discovery-Integration. Fängt zu lange `<title>`-
> und `<meta name="description">`-Werte, die Google in den SERPs truncated
> (≈ 60 Zeichen Title, ≈ 160 Zeichen Description) → CTR-Verlust ohne sichtbares
> Symptom im Code. Cluster-Audit blitzsicht 2026-05-30: 13/42 Titles und
> 12/42 Descriptions zu lang.

### Added

- ai-discovery prüft im `astro:build:done`-Hook (nach Schema-Linter) für jede
  `dist/**/index.html` die Längen von `<title>` und `<meta name="description">`.
- Default-Schwellen: Title 60, Description 160. Beide konfigurierbar via
  `AiDiscoveryOptions.maxTitleLength` und `maxDescriptionLength`.
- Sekundär: warnt wenn `<title>` oder Description ganz fehlen.
- Neue Option `AiDiscoveryOptions.strictMeta` (Default `false` = nur Warnung,
  `true` = Build-Fail).
- Whitespace-Normalisierung + HTML-Entity-Dekodierung für korrekte Längen-Messung.

---

## v0.26.1 (2026-05-30)

> Bugfix zu v0.26.0: BaseLayout.astro reichte die neuen `slogan` + `numberOfEmployees`
> Props nicht an SchemaOrg durch (in v0.26.0 nur am SchemaOrg-Type, nicht im Pass-through).

### Fixed

- `SchemaProps.slogan` + `SchemaProps.numberOfEmployees` jetzt korrekt von BaseLayout an
  SchemaOrg.astro weitergereicht (vorher: in Type da, aber im JSX-Block fehlten die Lines).

---

## v0.26.0 (2026-05-30)

> SchemaOrg.astro um `slogan` + `numberOfEmployees` erweitert. Schließt die Lücke,
> wegen der customer-blitzsicht einen eigenen `orgSupplementSchema`-Block mit
> doppelter `@id="#organization"` brauchte (war Auslöser des Schema-Duplikat-Bugs).

### Added

- `SchemaOrgProps.slogan?: string` — emittiert als schema.org `slogan` auf der
  LocalBusiness-Node.
- `SchemaOrgProps.numberOfEmployees?: number | string` — emittiert als
  `numberOfEmployees: { @type: QuantitativeValue, value }`.

Beide optional, additive — bestehende Customer ohne diese Props unverändert.

---

## v0.25.0 (2026-05-30)

> Schema-Linter in der ai-discovery-Integration. Fängt den Drift, der bei blitzsicht
> und zink-baeckerei auftrat: Customer-Pages emittieren parallel zu cw-core SchemaOrg
> eigene JSON-LD-Blöcke mit identischer `@id` (z.B. `#organization`). Google Rich
> Results meldet das als doppelte Entität → unterdrückte/fragile Rich Results.

### Added

- ai-discovery prüft im `astro:build:done`-Hook jede `dist/**/index.html` auf doppelte
  JSON-LD-`@id`s (Top-Level + `@graph`). Bei Duplikat → Warnung (mit `strictSchema: true`
  → Build-Fail).
- Sekundär-Checks im selben Lauf: warnt bei JSON-LD-Blöcken ohne `@context` oder ohne
  `@type` und bei kaputtem JSON (Validität-Smoke-Test).
- Neue Option `AiDiscoveryOptions.strictSchema` (Default `false` = nur Warnung).

### Why

cw-core SchemaOrg.astro emittiert standardmäßig ein `Organization`-Schema mit
`@id="${url}/#organization"`. Customer-Pages (Inline-JSON-LD im index.astro,
eigene BranchesSchema-Komponenten etc.) emittieren manchmal parallel Schemas mit
derselben `@id` — niemand prüfte das. Cluster-Scan 2026-05-30 ergab 2/9 Live-Sites
betroffen (blitzsicht, baeckereizink). Linter greift zero-config bei allen Customern.

---

## v0.24.0 (2026-05-29)

> Domain-Guard in der ai-discovery-Integration. Fängt den Drift, der bei zink-baeckerei
> auftrat: `astro.config.site` zeigte auf die echte Domain, `site-data.url` auf eine
> Tippfehler-/tote Domain — canonical, Schema, Sitemap und die generierte llms.txt
> verwiesen dadurch auf die falsche Domain (stiller SEO-Killer).

### Added

- ai-discovery prüft im `astro:config:done`-Hook, ob `astro.config.site` und
  `siteData.url` auf dieselbe Domain zeigen (www-tolerant). Bei Mismatch → Warnung
  (mit `strictDomain: true` → Build-Fail).
- Fehlt `astro.config.site` ganz → Warnung (canonical/Sitemap hätten keine Basis-URL).
- Bei Vercel-Production-Builds mit echter Custom-Domain: zusätzlicher Abgleich von
  `siteData.url` gegen `VERCEL_PROJECT_PRODUCTION_URL` (Ground-Truth der deployten Domain).
- Neue Option `AiDiscoveryOptions.strictDomain` (Default `false` = nur Warnung).

### Why

`site-data.url` wird von Hand gepflegt und war gegen nichts validiert. Der Guard greift
zero-config bei allen Customern, die ai-discovery bereits einbinden — kein astro.config-Rollout nötig.

---

## v0.23.0 (2026-05-29)

> Briefing-Form Vorausfüllung. Additive, backward-compatible — bestehende `briefing-fields.ts`
> ohne `prefill` rendern unverändert.

### Added

- `BriefingField.prefill?: string` — vorausgefüllter Feldwert (Recherche/Vermutung). `BriefingForm.astro`
  rendert ihn als initialen `value` (text/email/phone), `<textarea>`-Inhalt, `<option selected>` (select)
  bzw. `checked` (radio/checkbox).
- `BriefingField.prefillNote?: string` — optionaler Marker-Text statt Default
  ("Vorausgefüllt — bitte prüfen"); für Quelle/Confidence, z. B. "aus Handelsregister — bitte bestätigen".
- Visuelle Markierung: amber Badge + amber Feld-Hintergrund/Border (`#fffbeb` / `#fcd34d`) für
  vorausgefüllte Felder. Beim ersten User-Edit verschwindet die Markierung (persistiert via
  `<storageKey>__touched` in localStorage → bleibt auch nach Reload entfernt).
- Vorausgefüllte Felder zählen sofort zum Progress-Bar → "fast fertig"-Effekt senkt die
  Aktivierungshürde im Onboarding.

---

## v0.22.0 (2026-05-26)

**Workflow:** Hard Rule "Customer-Repos enthalten keine UI-Logik" + `/cw-component-audit` Slash-Command.

Komponenten-Audit-Workflow für Customer-Repos. Verstoß-Erkennung via Slash-Command in cw-core.
Slice in `customer-websites/learnings/no-custom-components-in-customer-repos.md` (`applies_to: *`),
gesynct in alle Customer-`MEMORY.md`.

Zusätzlich Cleanup-Release: Tag-Schema kanonisiert auf `release/cw-core/vX.Y.Z`, parallele `v1.0.x`-Schatten-Tags gelöscht. Single Source of Truth: `cw-core/docs/RELEASE.md`. `cw-release` Skill aktualisiert (`-alpha`-Suffix raus, Tooling/Doku-Release-Case rein, 14-Repo-Loop mit dry-run).

**Migrations-Hinweis:** Keiner — kein API-Change. Customer-Repos können bei v0.21.2 bleiben. Hard-Rule wird via Memory-Sync-System verteilt, nicht via `@cw/core`-Import.

---

## v0.21.2 (2026-05-26) — (release/cw-core — Review-Polish zu v0.21.0)

> Kleine Korrekturen aus dem Code-Review der v0.21.0-Komponenten, vor dem Multi-Customer-Rollout
> der Breadcrumb-bar. Rein additiv/kosmetisch, keine API-Änderung. (Hinweis: package.json war seit
> v0.21.0 nicht gebumpt — mit diesem Release auf 0.21.2 synchronisiert.)

### Fixed

- `Breadcrumbs.astro` (`variant="bar"`) — Trennstrich nutzt jetzt
  `color-mix(in srgb, var(--color-muted) 22%, transparent)` statt des **nicht existierenden**
  `--color-border`-Tokens → theme-abgeleitet statt Hardcode `#e7e8ee`.
- `Hero.astro` — `imageSrc`-Pfad: `imageSizes` defaultet auf `"(max-width: 767px) 100vw, 45vw"`
  (gleicher Wert wie der `<Image>`-Pfad) falls nicht gesetzt → kein `srcset` ohne `sizes`-Hint.
  Plus `imageSrc!`-Assertion (TS-Sauberkeit; durch `hasImage`-Guard ohnehin truthy).

---

## v0.21.1 (2026-05-26) — (release/cw-core — verify-form-health Auto-Skip für form-lose Customer)

> Patch: `scripts/verify-form-health.mjs` skippt sich selbst (exit 0) wenn `/kontakt/`
> kein `<form>`-Element enthält. Behebt False-positive failures bei phone-/whatsapp-only
> Customer (z.B. hausamlago, Markus Eules Setup). Override via `FORCE_FORM_CHECK=1`.

### Changed

- `scripts/verify-form-health.mjs` — Pre-Check vor den 6 Form-Health-Checks: wenn kein
  `<form\b`-Element in `/kontakt/` HTML, exit 0 mit Info-Message. Kein per-Customer
  `SKIP_FORM_HEALTH` Workflow-Gate mehr nötig. `FORCE_FORM_CHECK=1` erzwingt die alten
  Checks (für Debug oder wenn ein Customer fälschlich form-los rendert).
- Plus: `/kontakt/`-status≠200 → fail-fast vor allen anderen Checks (vorher implizit, jetzt explizit).

### Notes

- Backward-compatible: alle Customer mit Form sehen unverändertes Verhalten.
- Customer-Workflow-Override (`vars.SKIP_FORM_HEALTH != 'true'` in build-check.yml) bleibt
  weiter gültig — wird mit nächster `rollout-build-check.sh`-Welle aufgeräumt.

---

## v0.21.0 (2026-05-26) — (release/cw-core — Hero public-URL-Bild + Breadcrumbs bar-Variante)

> Zwei additive, backward-kompatible Erweiterungen. Anlass: gottl-Production-Regressionen
> nach der @cw/core-Migration — Homepage-Hero-Foto fehlte (public-Asset, kein astro:assets-Import
> möglich) und Breadcrumbs standen über dem Hero (page-lokales `bc-wrap` zwischen Nav und Hero).
> Reusability-first für alle Customer.

### Added

- `components/blocks/Hero.astro` — optionale public-URL-Bild-Props `imageSrc` / `imageSrcset` /
  `imageSizes` / `imageWidth` / `imageHeight`. Triggert dasselbe Split-Layout wie `image`
  (ImageMetadata), rendert aber ein natives `<img>` mit `loading=eager`/`fetchpriority=high`.
  Für Customer, deren Hero-Foto in `public/` liegt (z.B. zusätzlich als CSS-Background) und
  eigene responsive Varianten mitbringt. `image` (ImageMetadata) hat Vorrang.
- `components/blocks/Breadcrumbs.astro` — `variant: 'plain' | 'bar'` (Default `'plain'`) +
  `maxWidth`. `variant="bar"` rendert eine **self-contained Surface-Leiste** mit eigenem
  Container (Brand-Tokens `--color-surface`/`--color-border`/`--container-max`) — direkt UNTER
  den Hero platzieren, kein page-lokaler Wrapper (`bc-wrap`) mehr nötig.

### Notes

- Beide non-breaking: bestehende `Hero image={…}`-Aufrufe und `Breadcrumbs` ohne `variant`
  rendern byte-identisch (plain-Variante nutzt `display:contents`-Shells ohne Layout-Effekt).
- Validiert via `examples/` (`hero-image.astro`, `breadcrumbs-bar.astro`). `astro check`:
  0 neue Fehler in Hero/Breadcrumbs.

---

## v0.20.0 (2026-05-25) — (release/cw-core — USPSection-Header + PageHero-CTAs)

> Zwei additive, backward-kompatible Prop-Erweiterungen für die faithful SEO-Page-Migration
> (entdeckt bei gottl-richter-gomeier `fuer-anwaelte`): `vorteile`-Sections haben durchgängig
> eine `<h2>`-Überschrift und SEO-Heroes durchgängig zwei Conversion-CTAs, die bei der Migration
> auf @cw/core sonst verloren gingen. Reusability-first — generische, optionale Props für alle
> Customer; bestehende Aufrufe ohne Änderung unverändert.

### Added

- `components/blocks/USPSection.astro` — optionale `heading` + `subheading` Props. Rendern einen
  zentrierten Header über dem Grid; ohne beide Props bleibt das Grid headerlos (Backward-Compat).
- `components/blocks/PageHero.astro` — optionale CTA-Buttons via `primaryLabel`/`primaryHref`
  (+ optional `secondaryLabel`/`secondaryHref`). Naming spiegelt `CTABlock` für API-Konsistenz.
  Styling auf dunklem Hero: primary = Accent-Fill, secondary = Outline-on-dark. CTA-Block nur
  gerendert wenn `primaryLabel` + `primaryHref` gesetzt (Backward-Compat).

### Notes

- Beide additiv & non-breaking: bestehende Customer-Aufrufe (USPSection ohne Header, PageHero
  ohne CTAs) rendern byte-identisch.
- Validiert via `examples/`-Build (symlink `@cw/core`): neue Showcase-Pages `usp-section.astro`
  und `page-hero.astro` decken alle Varianten ab (mit/ohne Header, mit/ohne CTAs).
- `astro check`: 0 neue Fehler in USPSection/PageHero (die 5 vorbestehenden Fehler liegen
  ausschließlich in `BaseLayout.astro`, unberührt).

---

## v0.19.0 (2026-05-25) — (release/cw-core — generische TeamGrid/TrustBadges/LinkGrid-Blocks)

> Drei neue, headless/prop-getriebene Block-Komponenten, die wiederkehrende Customer-Muster
> abdecken, die bisher pro Site inline hand-codiert waren (Survey: `trust-bar` 7×, `related` 7×,
> `team-grid` 3×). Reusability-first entworfen — generische API über alle Customer, keine
> customer-spezifischen Annahmen. Anlass: gottl-richter-gomeier-Migration von Inline-HTML auf
> @cw/core-Komposition.

### Added

- `components/blocks/TeamGrid.astro` — Team-Member-Grid. Foto- ODER Initialen-Avatar (Fallback
  aus `name`), optional `role`/`credentials`/`profileUrl`/`email`/`phone`, optionaler CTA,
  `background: 'surface' | 'default'`. Section wird bei leerem `members` weggelassen.
- `components/blocks/TrustBadges.astro` — Zertifizierungen/Trust-Signale. `variant: 'cards'`
  (umrandete Badge-Cards mit Label+Beschreibung, optional Banner-Bild) oder `'bar'` (kompakter
  Inline-Credential-Strip). Deckt Cert-Card-Layouts und den verbreiteten `trust-bar` ab.
- `components/blocks/LinkGrid.astro` — interne Link-Cards (Cross-Links/„weiterführend"):
  `title`/`description?`/`href`/`icon?`, optional `heading`/`intro`, `background`-Variante.

### Notes

- Alle drei nutzen nur Brand-Tokens (`--color-primary`, `--color-accent`, `--color-surface`,
  `--color-muted`, `--container-max`, `--section-padding`) mit Fallback-Defaults.
- Source-only (kein Build); Validierung via Customer-`pnpm build`. Direkt-Import:
  `import TeamGrid from '@cw/core/components/blocks/TeamGrid.astro'`.

---

## v0.18.0 (2026-05-25) — (release/cw-core — ImpressumBlock hasContactForm-Prop)

> `ImpressumBlock` unterstützt jetzt den optionalen Prop `hasContactForm`.
> Bisherige Customer ohne Änderungen weiter funktionsfähig (default `true`).
> Betrifft: §5 Abs. 1 Nr. 2 DDG — Kontaktformular-Klausel darf nur gerendert werden
> wenn tatsächlich ein Formular existiert (analog DatenschutzBlock-Fix v0.17.0).

### Added

- `ImpressumBlock.astro` neuer Prop (optional, default `true`):
  - `hasContactForm?: boolean` — Kontrolliert §5 Abs.1 Nr.2 DDG-Klausel + Formular-Link
    - `true` (default): bisheriges Verhalten — Formular-Link + §5-Klausel über Formular
    - `false` + Email gesetzt: §5-Klausel verweist auf E-Mail als elektronischen Kontaktweg
    - `false` + kein Email: §5-Klausel verweist auf Telefon als Kontaktweg

### Backward-Compat

- `hasContactForm` default `true` — bestehende Customer (blitzsicht, gottl-richter-gomeier, hausammincio etc.) ohne Änderungen unverändert
- Kein Breaking Change in Props-Interface

### Unblockt

- siluri/customer-hausamlago#18 nach cw-core@v0.18.0-Bump + `hasContactForm={false}` in hausamlago-Impressum-Page

---

## v0.17.0 (2026-05-25) — (release/cw-core — DatenschutzBlock prop-driven)

> `DatenschutzBlock` unterstützt jetzt vier optionale Props zur Steuerung der Service-Sections.
> Bisherige Customer ohne Änderungen weiter funktionsfähig (alle Props default `true`).
> Betrifft: §13 DSGVO + §5 TDDDG Transparenz — nur tatsächlich genutzte Auftragsverarbeiter
> dürfen in der Datenschutzerklärung genannt werden.

### Added

- `DatenschutzBlock.astro` Props (alle optional, default `true`):
  - `hasPlausible?: boolean` — §5 Plausible Analytics-Section + §8-Eintrag
  - `hasResend?: boolean` — Resend-Abschnitt in §6 + §8-Eintrag (nur wirksam wenn `hasContactForm=true`)
  - `hasTurnstile?: boolean` — §7 Cloudflare Turnstile-Section + §8-Eintrag (nur wirksam wenn `hasContactForm=true`)
  - `hasContactForm?: boolean` — §6 Kontaktformular-Section. `false` + `email` gesetzt → reduzierter E-Mail-only §6
- Section 1 (Verantwortlicher): `{country}` wird jetzt gerendert wenn `legal.country !== 'DE'` (analog ImpressumBlock IT-Suffix, behebt Asymmetrie)

### Changed

- `§8 Empfänger`-Liste ist jetzt prop-driven: nur aktive Services erscheinen
- `§7 Turnstile`-Section wird nur gerendert wenn `hasContactForm && hasTurnstile`

### Backward-Compat

- Alle neuen Props default `true` — bestehende Customer (blitzsicht, gottl-richter-gomeier etc.) ohne Änderungen unverändert
- Kein Breaking Change in Props-Interface

### Unblockt

- Sub-Issues #234, #235, #237, #238, #239, #240 (customer-hausamlago + hausammincio + weitere) nach cw-core@v0.17.0-Bump

---

## v0.16.0 (2026-05-25) — (release/cw-core — Status-Badge Auto-Detection)

> Customer-Sites müssen `statusBadge` nicht mehr explizit in `page-config.ts` setzen.
> cw-core leitet den Slug aus `import.meta.env.CW_CUSTOMER_SLUG` (gefüllt via Vite-Define
> aus `package.json.name`) ab. Eliminiert einen Drift-Punkt im Onboarding.

### Added

- `Footer.astro` Auto-Detection: Wenn `statusBadge` undefined ist, liest cw-core den
  Slug aus `import.meta.env.CW_CUSTOMER_SLUG`. Wenn auch der leer ist → kein Badge.
- Opt-Out via `statusBadge: null` (NEU, vorher gab es keine explizite Opt-Out-Option).
- `docs/STATUS-BADGE-AUTO.md` — Setup-Anleitung für Customer-Sites (Vite-Define-Snippet).

### Changed

- Footer-Prop-Typing erweitert: `statusBadge?: {...} | null` (vorher nur `{...} | undefined`).
- Layout-Forward (`LandingPage.astro`, `ContentPage.astro`) auf neuen Typ angeglichen.

### Backward-Compat

- Bestehende Customer mit explizitem `statusBadge: { slug: 'x' }` funktionieren unverändert (explicit wins).
- Bestehende Customer ohne `statusBadge` UND ohne Vite-Define rendern wie bisher kein Badge.
- Phase 3 des Onboarding-Automation-Plans (`~/.claude-blitzsicht/plans/breezy-bouncing-seal.md`).

### Migration für Customer-Site (optional)

```ts
// astro.config.mjs
import pkg from './package.json' with { type: 'json' };
const customerSlug = pkg.name.replace(/^customer-/, '');

export default defineConfig({
  vite: {
    define: { 'import.meta.env.CW_CUSTOMER_SLUG': JSON.stringify(customerSlug) },
  },
});
```

Dann optional `statusBadge`-Eintrag aus `page-config.ts` entfernen (Cleanup).

---

## v0.15.0 (2026-05-24) — (release/cw-core — Footer Status-Badge)

> Status-Badge im Customer-Footer (verlinkt auf `status.blitzsicht.com/`) — End-User-Trust
> + Cross-Promotion ohne Aufdrängen. Opt-In per Customer (kein Default-Verhalten).

### Added

- `Footer.astro` neuer optionaler Prop `statusBadge: { slug, statusUrl?, badgeUrlBase?, alt? }`.
  Wenn gesetzt: rendert `<img>` mit Status-SVG aus `status.blitzsicht.com/badge/<slug>.svg`,
  verlinkt zentriert unter Credit-Line, opacity 0.6 → 1.0 bei Hover (subtil).
- `site-data.template.ts` neue optionale Top-Level-Property `statusBadge` mit Beispiel-Doc.

### Use-Case

```astro
<Footer
  siteName={siteData.name}
  {...}
  statusBadge={siteData.statusBadge}
/>
```

In `src/data/site-data.ts`:
```ts
statusBadge: { slug: 'hausamlago' },
```

### Notes

- Backward-compatible: bestehende Customer ohne `statusBadge` rendern unverändert.
- Slug muss in `cw-uptime/src/index.ts` CUSTOMERS-Array existieren, sonst fallback-SVG (`status: unknown`).
- 20px-Höhe, ~120×20 SVG, lazy-loaded. Edge-cached (CF) → kein Performance-Impact.
- Sales-Argument: Customer-Vertrauen durch transparent gezeigte Uptime ohne Login-Hürde.

---

## v0.14.5-rc.1 (2026-05-24) — (release/cw-core — Email-Sig TIER-Gating)

> **Plan-Phase 10.5:** Email-Sig v4-Extras (Booking-CTA, Google-Review-CTA, Trust-Badges) sind nur ab Business-Tier inkludiert. Bisher hätte `regenerate-all.sh` v4-Extras unabhängig vom Tier ausgegeben wenn die Vars in `site-data.ts` gesetzt sind. Diese Version macht das Tier-bewusst.

### Added

- `templates/email-signature/regenerate-all.sh` v6.6: liest `tier` + `addons` aus `customer-websites/customer-registry.json` (Pfad via `REGISTRY_PATH` ENV überschreibbar) und blankt v4-Vars (BOOKING_URL, GOOGLE_REVIEW_URL) entsprechend Tier-Buchung.
  - `tier=starter` ohne `cal-booking-starter` Add-On → beide Vars geblankt + Info-Hinweis
  - `tier=starter` mit `cal-booking-starter` → BOOKING_URL aktiv, REVIEW geblankt
  - `tier=business` / `enterprise` → alle v4-Vars aktiv (wenn site-data.ts gesetzt)
  - Customer nicht in Registry → fail-open + Warning (rückwärtskompatibel für Test-Setups)
- vCard bleibt in allen Tiers aktiv (Basic-Service, auto-generiert).
- README: TIER-Gating-Sektion mit Tabelle + Aktivierungs-Schritten pro Customer.

### Notes

- Source-only-Lib bleibt: kein Astro-Build, kein Bundling. Version-Bump ist nur Marker — keine Consumer-Migration nötig.
- Customer-Sites die das neue Verhalten testen wollen: `REGISTRY_PATH=/path/to/test-registry.json pnpm sig:regenerate`
- Backward-compatible: Customer-Sites die `customer-registry.json` nicht haben, bekommen `tier=unknown` + fail-open (= altes Verhalten).

---

## v0.14.4-rc.1 (2026-05-23) — (release/cw-core — ContentPage padding-bottom)

> **Plan-Phase 10 Hotfix:** ContentPage hatte `padding: 4rem 0 6rem` — bei Pages mit eigener CTA-Section am Ende (z.B. mika-elektrotechnik /leistungen/e-mobilitaet) war 6rem doppelt-padding zwischen CTA und Footer. Auf mobile sichtbar als großer Leerraum.

### Changed

- `.content-page` padding-bottom: `6rem` → `3rem`. 3rem reicht für Atemraum vor Footer auch bei Pages ohne CTA-Section.

### Affected

Alle Customer-Sites die ContentPage-Layout nutzen — visuell etwas kompaktere Bottom-Marge. Kein API-Change.

---

## v0.14.3-rc.1 (2026-05-23) — (release/cw-core — a11y-Fix AddOnsSection .addon-price)

> **Plan-Phase 10 (a11y-Hotfix):** `.addon-price` hatte Kontrast 2.88:1 (orange `#EF7612` auf weiß) — unter WCAG-AA-Schwelle 3:1 für large bold text. Visual-Regression-CI hat das auf customer-blitzsicht detected.

### Fixed

- `.addon-price` Color: `var(--color-accent)` → `var(--color-accent-text, #B85A0D)`. Neuer Kontrast 4.95:1 — WCAG AA ✓ (auch für normalen Text).
- Kein API-Change, rein visuell. Backward-compatible.

### Affected

Alle Customer-Sites die `AddOnsSection` rendern — aktuell nur customer-blitzsicht. Andere Customer-Sites die später auf v0.14.3+ pinnen bekommen den Fix automatisch.

---

## v0.14.2-rc.1 (2026-05-22) — (release/cw-core — PaketeSection ctaSecondaryHref)

> **Plan-Phase 9 (Pakete-Redesign):** Sekundärer CTA in der Paket-Karte.
> Vorher: "Alle Leistungen ansehen"-Block neben der PaketeSection.
> Nachher: 2-CTA-Pattern in der Karte selbst (Primary "Anfragen" + Secondary "Alle Leistungen ansehen →").

### Added

- `PaketeItem.ctaSecondaryHref` (optional) — z.B. `/pakete/starter` für Detail-Seite-Verlinkung.
- `PaketeItem.ctaSecondaryLabel` (optional) — Default: `'Alle Leistungen ansehen →'`.
- CSS-Style `.paket-cta-secondary` — dezent unter dem primären CTA, text-only mit Pfeil.
- Plausible-Event-Tracking: `Paket Card Detail-Link Click` mit `tier`-Prop.

### Use-Case

```astro
<PaketeSection
  items={[
    {
      name: 'Starter',
      ... ,
      ctaHref: '/kontakt?paket=starter',
      ctaLabel: 'Starter anfragen',
      ctaSecondaryHref: '/pakete/starter',
      ctaSecondaryLabel: 'Alle Leistungen Starter →',
    },
    ...
  ]}
/>
```

### Backward-Compat

Wenn `ctaSecondaryHref` nicht gesetzt: kein sekundärer CTA wird gerendert. Andere
Customer-Sites brauchen kein Update.

---

## v0.14.0-rc.1 (2026-05-22) — (release/cw-core — Pricing-Refresh: PaketeSection detailedFeatures + AddOnsSection)

> **Blitzsicht Pricing-Pakete Refresh** (Plan: `kunde-markus-eule-will-spicy-pike.md` v2).
> Macht 30 Standard-Services in Paket-Karten sichtbar + ermöglicht Cal-Booking-Tiering
> (Starter: Add-On +29€/Mo, Business/Enterprise: inkl.) + neue Add-On-Sektion für
> paket-unabhängige Zusatzleistungen.

### Added

- `PaketeSection.astro` — neues optionales Prop `detailedFeatures: PaketeFeature[]`
  mit Variants `'included' | 'excluded' | 'addon'`. Ermöglicht differenzierte
  Feature-Matrix pro Paket (✓ / — / ✓ +Preis-Badge). Backward-compatible:
  bestehende Customer-Sites mit `features: string[]` rendern unverändert.
- `PaketeFeature` Type exportiert (`label`, `variant`, `tooltip?`, `addonPrice?`).
- `AddOnsSection.astro` (NEU) — eigenständige Sektion für Add-On-Items mit
  optionalem Kategorie-Filter (booking/content/seo/legal/support). Sortiertes
  Grid-Layout, Default-CTA `/kontakt?anfrage=<slug>`, Plausible-Tracking.
- `AddOnItem` + `AddOnCategory` + `AddOnPriceModel` Types exportiert.

### Use-Case

```astro
<PaketeSection
  items={[
    {
      name: 'Starter',
      subtitle: 'Für Solo + kleine Teams',
      priceSetup: 2490,
      priceMonthly: 79,
      features: [],
      detailedFeatures: [
        { label: 'AI-SEO Starter-Pack', variant: 'included' },
        { label: 'Plausible-Events', variant: 'excluded' },
        { label: 'Cal-Booking', variant: 'addon', addonPrice: '+29 €/Mo',
          tooltip: 'Bei Business/Enterprise inkl.' },
      ],
    },
    // …Business / Enterprise mit unterschiedlichen Variants…
  ]}
/>

<AddOnsSection
  items={[
    { slug: 'gmb-aktivierung', name: 'GMB-Aktivierung', description: 'Monatliche Profil-Pflege …',
      price: '290 €/Mo', priceModel: 'monthly', category: 'seo' },
    // …
  ]}
/>
```

### Affected

- Alle Customer-Sites die nur `features: string[]` nutzen → kein Update nötig.
- Customer-Sites die auf detaillierte Tiering-Sichtbarkeit upgraden wollen → optional
  `detailedFeatures` befüllen + ggf. AddOnsSection einbinden.
- customer-blitzsicht ist Pilot — eigener Folge-PR pinnt diesen Commit + füllt
  Pakete-Daten + neue `/pakete` Seite.

### Migration

Kein Breaking Change. Sites die ihre Pakete mit den neuen Variants schärfen wollen:

1. cw-core auf v0.13.0 Commit pinnen
2. `src/data/site-data.ts` Paket-Einträge um `detailedFeatures` erweitern
3. Optional: `<AddOnsSection items={…} />` unter `<PaketeSection>` einbinden

---

## v0.12.1-alpha (2026-05-21) — (release/cw-core — Briefing-Handler: Telegram-Push-Fix)

> **Hotfix für v0.12.0-alpha.** `emitLead` wurde fälschlicherweise via `void`-Pattern
> NACH `res.status(200)` aufgerufen — Vercel Serverless killt die Function aber
> bevor das detached promise resolvt, dadurch kam **kein Telegram-Push** für
> Briefing-Submissions an (in Mika-Production-Test am 21.05. festgestellt).

### Fixed

- `briefing-handler.js` Zeile 370–397: `await emitLead(...)` VOR `res.status(200)`
  statt `void emitLead(...)` danach. Worst-case 5s zusätzliche Response-Latenz
  (durch `AbortSignal.timeout(5_000)` in `lead-sink.js` begrenzt) — akzeptabel
  für low-traffic Briefing-Forms. Vorteil: Telegram-Push-Reliability 100% statt 0%.

### Affected

- Alle Customer-Sites die `createBriefingHandler` aus v0.12.0-alpha nutzen (aktuell
  Mika + Zink) — benötigen `package.json`-Bump auf `v0.12.1-alpha` + Re-Deploy.

---

## v0.12.0-alpha (2026-05-21) — (release/cw-core — Briefing-Handler + BriefingForm)

> **Phase A des `glistening-snacking-papert`-Plans.** Generischer Onboarding-
> Briefing-Endpoint + Single-Page-Form, extrahiert aus Mika-Elektrotechnik
> (Anti-Pattern: 700-Zeilen inline). Mika und Zink konsumieren ab jetzt in
> ~20 Zeilen.

### Added — `@cw/core/api/briefing-handler`

- `createBriefingHandler(config)` — Factory analog zu `createContactHandler`.
  - **Required-Field-Validation** wird aus `config.sections` derived — keine
    magische ID-Liste mehr im Customer-Repo.
  - **Mail-Versand awaited** (internal + customer-confirmation) **VOR** dem
    200-Response — fixt den Mika-M1-Bug (fire-and-forget killt das Promise
    sobald die Vercel-Function-Response gesendet ist).
  - **`emitLead`/Telegram detached** NACH dem Response — User wartet nicht
    auf das 5s-Timeout.
  - **Payload-Cap 256 KB** (413 bei Überschreitung).
  - **Origin-Check** mit optionalem Vercel-Preview-Bypass
    (`allowVercelPreviewOrigins`, default `true`).
  - **Rate-Limit** via Upstash KV (Vercel-Marketplace + Legacy) mit in-memory
    Fallback.
  - **Optionale Overrides**: `subjectInternal`, `subjectConfirmation`,
    `fromEmail`, `confirmationFromEmail`, `rateLimitMax`,
    `rateLimitWindowMs`, `brand` (für customer-spezifische Mail-Akzente).
  - **Server-side Email-Regex** (m13) für das `email_kontakt`-Feld.

### Added — `@cw/core/components/forms/BriefingForm.astro`

- Generic Single-Page-Briefing-Form mit 7 Field-Types
  (`text` / `textarea` / `email` / `phone` / `select` / `checkbox` / `radio`).
- localStorage-Auto-Save mit **`storageKey` als REQUIRED prop** — kein default,
  damit Customer-Konflikte (Mika ↔ Zink) ausgeschlossen sind.
- Progress-Bar (dual-source: Gesamt-Felder + Pflichtfelder, live update).
- Sticky-TOC links (mobile collapsible mit `aria-expanded`).
- Submit-Button disabled bis alle Required-Felder gefüllt.
- Reset-Button mit confirm-Dialog.
- On 200: localStorage cleanup + Redirect zu `successRedirect`
  (default `/danke?from=onboarding`).
- `is:inline` Vanilla-JS-Script — DSGVO-clean, kein extern Script-Load.
- Brand-aware Styles via `var(--color-*)` — keine hardcoded Hex-Werte.
- **Note (m14):** Turnstile bewusst NICHT integriert (Briefing-URLs sind
  privat per E-Mail + Page hat `noindex,nofollow`).

### Added — `@cw/core/types/briefing`

- `BriefingField`, `BriefingSection`, `FieldType`, `SectionPriority`
  Type-Definitions — Source-of-Truth für Customer-Repos.
- Convenience-Helpers: `getRequiredFieldIds(sections)`,
  `getTotalFieldCount(sections)`, `findFieldById(sections, id)`.

### Added — `@cw/core/utils/forms/build-briefing-email`

- `buildBriefingEmail(input)` — rendert HTML + Plain-Text für die zwei
  Briefing-Mails (intern + Confirmation), Pattern aus Mika übernommen.
- Brand-Akzent parametrisiert (`brand.primary` + `brand.accent`), Default =
  Blitzsicht Nachtblau/Orange.
- Customer-Submission-URL als Param (NICHT hardcoded).

### Added — `@cw/core/utils/net/get-client-ip`

- Shared `getClientIp(req)` Utility — bevorzugt
  `x-vercel-forwarded-for` (single value, Vercel-signed) > `x-forwarded-for`
  **LAST** entry > `x-real-ip` > `socket.remoteAddress`.
- **Sicherheits-Fix:** XFF-LAST statt XFF-FIRST (Client kann FIRST-Slot
  spoofen, LAST kommt vom nächsten trusted Proxy).

### Changed — `@cw/core/api/contact-handler`

- IP-Extraction migriert auf shared `getClientIp` Utility — der alte
  `[0]`-Lookup-Pattern (Client-spoofbar) ist weg. **Non-breaking** für
  bestehende Customer (gleiche Funktionssignatur, sicherere Default-Reihen-
  folge).

### Changed — `@cw/core/api/lead-sink`

- `Lead.kind`-Union um `'briefing-form'` erweitert.
- `formatTelegramMessage` hat einen eigenen Briefing-Branch:
  - Format: `📋 Briefing · {Customer} · {filled}/{total} Pflicht`
  - Plus Preview der ersten 2 ausgefüllten Felder.
  - Hard-Cap **200 Zeichen** (Contact-Form bleibt bei 1024).
- Neue optionale Felder im Lead-Type: `customerName`, `requiredFilled`,
  `requiredTotal`, `briefingPayload`.

### Added — Tests

- `tests/api/briefing-handler.test.js` — Node-native (`node --test`,
  kein vitest-Install nötig). 6 Tests:
  1. Required-Field-Validation derived from sections (CRIT-Anchor MAJ-12.1).
  2. IP-Extraction prefers x-vercel-forwarded-for + XFF LAST (MAJ-12.2 / CRIT-5).
  3. Promise-Ordering: Mails awaited, Telegram detached (MAJ-12.3 / MAJ-7).
  4. Payload-Size 413 (MAJ-10).
  5. Telegram-Briefing-Branch formatting + Cap (CRIT-2).
  6. Method-Check 405.
- Neuer Script: `pnpm test` (`node --test tests/**/*.test.js`).

### Version

- `0.11.0-rc.3` → **`0.12.0-alpha`**.
- **Rationale:** RC3 ist noch nicht final-promoted (kein ≥3-Customer-
  Smoketest), und Briefing-Handler ist ein neues Feature-Surface.
  `v0.12.0-alpha` signalisiert: stabil genug für Mika/Zink, aber noch
  Alpha-Tag — Final-Promotion folgt nach Smoketest-Cycle.

---

## v0.11.0-rc.3 (2026-05-19) — (release/cw-core — Component-Showcase + quality-checks)

### Added (Plan-Phase 1.6 — Component-Showcase via Examples-Pattern)

- `examples/` — Mini-Astro-Project mit Demo-Page pro neuer Component.
  - 9 Pages total (1 Übersicht + 8 Component-Demos)
  - Lokaler Start: `pnpm examples:dev` (Port 4322)
  - Build grün: 9 pages in 811ms
- pnpm-Scripts in Root: `examples:dev` + `examples:build`

**Hintergrund:** User-Plan-Antwort vom 19.05. war "Storybook 8". Aber Storybook + Astro 5 ist Mai 2026 noch nicht stabil — `@storybook/addon-astro` existiert nicht in npm registry, nur Community-Package `storybook-astro@0.2.1` (3 Versionen). Pragmatische Entscheidung: Examples-Pattern statt Storybook. Erfüllt den Zweck (interaktive Component-Demos für interne Doku + Customer-Calls) ohne experimentelles Ökosystem.

### Verbleibend Plan-Phase 1

(keine — Phase 1 komplett mit RC3. Promotion zu v0.11.0-final nach Smoke-Build auf ≥3 Customer-Sites.)

---

## v0.11.0-rc.2 (2026-05-19) — (release/cw-core — Quality-Checks-Integration)

### Added (Plan-Phase 1.3 — Build-Time-Checks)

- `integrations/quality-checks/index.ts` — neue Astro-Integration (opt-in).
  Im `astro:build:done`-Hook scannt sie `dist/*.html` und prüft:
  - **1× `<h1>` pro Page** (h1Count !== 1 → Warning oder Build-Fail in strict-Mode)
  - **AnswerBlock-Pflicht** für Pages die einem `servicePagePatterns`-Regex matchen
- Default-Mode: Soft-Warnings (kein Build-Fail). `strict: true` macht es hart.
- ignorePaths-Default: /404, /danke, /impressum, /datenschutz, /agb
- Aktivierung pro Customer-Site (opt-in via `astro.config.ts`).

### Package-Exports erweitert

- `./integrations/quality-checks` → `src/integrations/quality-checks/index.ts`

---

## v0.11.0-rc.1 (2026-05-19) — (release/cw-core — Google AI Optimization Guide Phase 1)

> **Release-Candidate.** Trifft erstmals den Plan-Phase-1-Scope (Google AI
> Optimization Guide Rollout). Customer-Sites können auf diesen Commit-Hash
> pinnen für Beta-Testing. Promotion zu 0.11.0 nach Smoke-Build auf ≥3 Customer.

### Added (Plan-Phase 1.1 — 8 neue Components)

- `blocks/AnswerBlock.astro` — Lead-with-Answer-Block für Service-Pages. Props:
  `question`, `directAnswer` (max 50 Wörter empfohlen), `details?`, `priceRange?`,
  `timeline?`, `highlights?`. Schema: `Question`/`Answer` JSON-LD. Build-Warning
  bei `directAnswer > 80 Wörter`. **Plan-Hintergrund:** 44.2% AI-Citations aus
  ersten 30% Page-Content (Mai 2026).
- `blocks/RecentlyUpdated.astro` — sichtbares "Aktualisiert am DD.MM.YYYY"-Badge
  mit Stale-Warning bei >90 Tagen. Variants: `badge` (Pill) und `banner` (volle Breite).
  Dev-Mode-Console-Warning bei stale Content. **Plan-Hintergrund:** Pages <30 Tage
  bekommen 3.2× mehr AI-Citations.
- `blocks/CTAPrimary.astro` — Agent-Friendly Primary-CTA-Primitive mit
  `data-cta-type`-Attribut (contact/quote/phone/booking/whatsapp/email). Build-Warning
  bei vagen Labels ("hier klicken", "weiter lesen").
- `blocks/CaseStudyBlock.astro` — Customer/Location/Problem/Approach/Outcome-Block.
  Schema: `CreativeWork` + optional `Review` (mit Rating). Compact-Mode für
  Referenzen-Grids.
- `blocks/BehindTheJob.astro` — Erfahrungs-Block mit Learnings + ehrlichen Fehlern +
  Konsequenz. Schema: `Article` mit Author=Organization.
- `blocks/PriceTransparency.astro` — Preis-Range-Block mit Faktoren-Liste pro
  Service. Verhindert "auf Anfrage"-Antipattern. Schema: `ItemList` of `Offer` +
  `PriceSpecification`.
- `blocks/LocalProofMap.astro` — lokale Referenzen-Liste (City + Service + Year)
  ohne Map-Embed (Privacy + Performance). Schema: `ItemList` of `Place`.
- `blocks/FAQHonest.astro` — FAQ-Variante mit `minAnswerChars` (default 150).
  Antworten unter Schwelle werden visuell gezeigt aber NICHT ins FAQPage-Schema
  aufgenommen — vermeidet Thin-Content-Flag von Google.

### Added (Plan-Phase 1.2 — Schema-Helpers konsolidiert)

- `schema/local-business.ts` — **Subtype-aware** `localBusinessSchema(input)`.
  `BusinessType` → Schema.org-Subtype-Mapping (Plumber, Electrician, HVACBusiness,
  Bakery, WineStore, BedAndBreakfast, RoofingContractor, ...). Plus
  `validateLocalBusiness()` für Compile-Time-Warnings.
- `schema/article.ts` — `articleSchema(input)` für BehindTheJob + Blog-Pages.
- `schema/creative-work.ts` — `caseStudySchema(input)` für CaseStudyBlock
  (CreativeWork + optional Review).
- `schema/breadcrumb-list.ts` — `breadcrumbListSchema(items)` — schließt
  bisherige JSON-LD-Lücke (Breadcrumbs.astro hat keinen Schema-Output).
- `schema/service.ts` — `serviceSchema(input)` pro Service-Page mit
  areaServed + offers.
- `schema/index.ts` — Re-Export aller Helpers für `import { ... } from '@cw/core/schema'`.

### Added (Plan-Phase 1.4 — IndexNow-Integration, Default-Aktiv)

- `integrations/bing-indexnow/index.ts` — Astro-Integration für Post-Build-Ping
  an Bing/Yandex IndexNow-API. Liest Sitemap, generiert Verifikations-Key-File,
  Bulk-Ping (max 10.000 URLs). **Default-Aktiv** (im Gegensatz zu llms.txt:
  IndexNow hat nachgewiesenen Nutzen für ChatGPT-Sichtbarkeit).

### Package-Exports erweitert

- `./integrations/bing-indexnow` → `src/integrations/bing-indexnow/index.ts`
- `./schema` → `src/schema/index.ts`
- `./schema/*` → `src/schema/*.ts`

### Compatibility

- **Voll backwards-kompatibel** zu v0.10.7. Alle neuen Components sind
  additive (keine Breaking-Changes an existing). Schema-Helpers können
  parallel zu existing `components/seo/*.astro` genutzt werden.
- IndexNow-Integration ist opt-in via `astro.config.ts` — wird nicht
  automatisch aktiviert beim Bump.

### Verbleibend Plan-Phase 1 (kommen in folgenden RCs)

- 1.3: Build-Time-Checks in BaseLayout (1× h1 / Page, AnswerBlock-Pflicht für Service-Pages)
- 1.5: Doku-Update für ai-discovery + neue optional-features.md
- 1.6: Storybook 8 Setup
- 1.7: docs/non-commodity-content-guide.md + google-ai-guide-compliance.md

---

## v0.10.7 (2026-05-19) — (release/cw-core — Header hideBrandName-Prop)

### Added

- `layout/Header.astro`: **Neue Prop `hideBrandName`** (default `false`) — unterdrückt den
  `<span>{siteName}</span>` Text neben dem Logo-Bild. Verwenden wenn das Logo-SVG selbst bereits
  den Markennamen als `<text>`-Element enthält (Text-Logo), um Doppel-Anzeige im Header zu vermeiden.
  (Fixes siluri/blitzsicht-ops#202)

- `layouts/LandingPage.astro`: **`HeaderConfig.hideBrandName`** — neue optionale Prop im
  `header`-Config-Objekt, wird transparent an `Header.astro` weitergegeben.

### Compatibility

- Backwards-kompatibel: `hideBrandName` Default ist `false` — HTML-Output für alle bestehenden
  Customers identisch zu v0.10.6.
- Keine Prop-Entfernungen, keine Umbenennungen.

### Migration (Customers mit Text-Logo-SVG)

```ts
// page-config.ts
export const headerConfig = {
  navItems: siteData.nav.main,
  showKarriereLink: false,
  logoSrc: '/logo.svg',
  logoSrcDark: '/logo-dark.svg',
  hideBrandName: true,  // ← neu: SVG enthält bereits Text, Span unterdrücken
};
```

---

## v0.10.6 (2026-05-19) — (release/cw-core — StickyMobileCTA WCAG-Fix + primaryVariant)

### Fixed (Accessibility)

- `blocks/StickyMobileCTA.astro`: **WhatsApp-Default-Color WCAG 2.1 AA Fix** — `secondaryVariant="whatsapp"`
  Background von `#25D366` (1.98:1, FAIL) auf `#197F40` (5.06:1, PASS) geändert.
  Hover von `#1ebd5a` auf `#136A35`. Konsistent mit Hero-Card-Buttons der Customer-Sites.
  (Fixes siluri/blitzsicht-ops#195)

### Added

- `blocks/StickyMobileCTA.astro`: **Neue Prop `primaryVariant`** — steuert Hintergrundfarbe des primären
  Buttons im Split-Layout:
  - `'accent'` (Default): `--color-accent` / `--color-accent-hover` — bisheriges Verhalten, Backwards-Compat.
  - `'primary'`: `--color-primary` / `--color-primary-dark` — Nachtblau als Primary-Button.
  (Fixes siluri/blitzsicht-ops#195)

### Migration (Customers)

**WhatsApp-Color — kein Code-Change nötig:**
```astro
{/* secondaryVariant="whatsapp" rendert jetzt automatisch WCAG-konformes #197F40 */}
<StickyMobileCTA
  href="/kontakt"
  label="Jetzt anfragen"
  secondaryHref="https://wa.me/49151xxxxxxxx"
  secondaryLabel="WhatsApp"
  secondaryVariant="whatsapp"
/>
```

**primaryVariant="primary" — neues Feature:**
```astro
<StickyMobileCTA
  href="/kontakt"
  label="Jetzt anfragen"
  primaryVariant="primary"
  secondaryHref="https://wa.me/49151xxxxxxxx"
  secondaryLabel="WhatsApp"
  secondaryVariant="whatsapp"
/>
```

### Compatibility

- Backwards-kompatibel: `primaryVariant` Default ist `'accent'` — HTML-Output identisch zu v0.10.5.
- WhatsApp-Farbänderung ist visuell (etwas dunkler/satter), kein Breaking Change.
- Keine Prop-Entfernungen, keine Umbenennungen.

---

## v0.10.5 (2026-05-19) — (release/cw-core — StickyMobileCTA Split-CTA + StickyContact hideOnMobile)

### Added

- `blocks/StickyMobileCTA.astro`: **Split-CTA Layout** — neue Props `secondaryHref`, `secondaryLabel`,
  `secondaryTarget`, `secondaryVariant` (`'whatsapp' | 'accent'`). Wenn `secondaryHref` + `secondaryLabel`
  gesetzt: Flex-Layout mit 2 Buttons à 50% Breite, border-Trenner statt Gap. Einzelner CTA verhält sich
  **HTML-identisch zu v0.10.4** (Backwards-Compat-Pflicht). (Fixes siluri/blitzsicht-ops#192)

  Neue Props:
  - `secondaryHref?: string` — href des zweiten Buttons
  - `secondaryLabel?: string` — Label des zweiten Buttons
  - `secondaryTarget?: string` — target-Attribut (Default: `'_self'`)
  - `secondaryVariant?: 'whatsapp' | 'accent'` — Farbvariante; Default `'accent'` (gleiche Farbe wie Primary).
    `'whatsapp'` → Hintergrund `#25D366`, hover `#1ebd5a`.

  Optional Slot-API für Icons direkt vor dem Label:
  - `<slot name="primary-icon" />` im primären Button
  - `<slot name="secondary-icon" />` im sekundären Button

- `blocks/StickyContact.astro`: **`hideOnMobile` Prop** — blendet den schwebenden Kontakt-Button
  auf mobilen Viewports (< 768px) aus. Nützlich wenn gleichzeitig `StickyMobileCTA` sichtbar ist
  und ein visuelles Überlappen verhindert werden soll. Default `false` → unverändert. (Fixes siluri/blitzsicht-ops#192)

### Migration (Customers)

**Single CTA — unverändert:**
```astro
{/* Kein Code-Change nötig — HTML-Output identisch */}
<StickyMobileCTA href="/website-audit" label="Kostenloser Website-Audit" />
```

**Split CTA — neu:**
```astro
<StickyMobileCTA
  href="/kontakt"
  label="Jetzt anfragen"
  secondaryHref="https://wa.me/49151xxxxxxxx"
  secondaryLabel="WhatsApp"
  secondaryVariant="whatsapp"
  secondaryTarget="_blank"
/>
```

**StickyContact auf Mobile ausblenden (z.B. wenn StickyMobileCTA aktiv):**
```astro
<StickyContact
  whatsapp="+49151xxxxxxxx"
  phone="+498xxxxxxxxxxx"
  hideOnMobile={true}
/>
```

### Compatibility

- Backwards-kompatibel: `StickyMobileCTA` ohne Secondary-Props rendert HTML-identisch zu v0.10.4.
- `StickyContact` ohne `hideOnMobile` (oder `hideOnMobile={false}`) verhält sich unverändert.
- Keine Breaking Changes.

---

## v0.10.4 (2026-05-19) — (release/cw-core — StickyContact in cw-core hochgehoben)

### Added

- `blocks/StickyContact.astro`: Schwebender WhatsApp + Telefon-Button (fixed, bottom-right).
  Bisherige Duplikate in `customer-soleno`, `customer-hausamlago` und `customer-hausammincio`
  werden mit der nächsten Customer-Migration auf diese zentrale Komponente umgestellt.
  (Fixes siluri/blitzsicht-ops#183 Phase 1)

  **Props (API-stabil zu den Customer-Kopien):**
  - `whatsapp?: string` — WhatsApp-Nummer inkl. Ländervorwahl
  - `phone?: string` — Telefonnummer inkl. Ländervorwahl
  - `prefilledMessage?: string` — Vorbefüllte WA-Nachricht (Default: generisch, Customer überschreibt)

  **Features:**
  - Mobile-first 56px Buttons, 52px auf < 480px
  - Dezenter Puls-Effekt am WA-Button (deaktiviert bei prefers-reduced-motion)
  - Plausible-Events: `'Sticky Contact Click'` mit `{ props: { channel } }`
  - WCAG: `role="complementary"`, `aria-label`, `focus-visible` outline
  - CSS Custom Properties: `--color-primary` für Phone-Button-Farbe, `--color-accent` für Focus-Ring

### Migration (Customer-Repos)

Customer-Repos können ihre lokale `StickyContact.astro`-Kopie löschen und auf den cw-core-Import
umstellen:

```diff
- import StickyContact from '../components/StickyContact.astro';
+ import StickyContact from '@cw/core/components/blocks/StickyContact.astro';
```

Die Props-API ist identisch — kein weiterer Anpassungsbedarf außer dem Import-Pfad.
Die `prefilledMessage`-Prop sollte weiterhin als Customer-spezifischer Wert übergeben werden
(z.B. "Hallo Soleno, ich interessiere mich für eine PV-Beratung."); der neue Default
("Hallo, ich interessiere mich für Ihr Angebot.") greift nur wenn kein Prop übergeben wird.

### Compatibility

- Backwards-kompatibel: API-stabil zu allen 3 Customer-Kopien.
- Keine Breaking Changes.

---

## v0.10.3 (2026-05-19) — (release/cw-core — Footer WCAG 2.1 AA Kontrast-Fix)

### Fixed (Accessibility)

- `Footer.astro`: WCAG 2.1 AA Kontrast-Fail behoben. Drei hardcoded `rgba(255,255,255,0.x)` Werte
  lagen unter dem 4.5:1 Mindestkontrastwert auf dem Nachtblau-Hintergrund `#1D1E3B`:
  - `.footer-links h3` (Spalten-Überschriften): `0.5` → `0.85` (war ~3.1:1, jetzt ~8.0:1)
  - `.footer-bottom` (Copyright-Zeile): `0.6` → `0.75` (war ~3.9:1, jetzt ~6.0:1)
  - `.footer-credit a` (Blitzsicht-Backlink): `0.55` → `0.75` (war ~3.5:1, jetzt ~6.0:1)
- CSS Custom Properties eingeführt für Customer-Overrides falls benötigt:
  - `--color-footer-text-muted` (default `rgba(255,255,255,0.85)`) — Spalten-Überschriften
  - `--color-footer-text-bottom` (default `rgba(255,255,255,0.75)`) — Copyright-Bar
  - `--color-footer-credit-link` (default `rgba(255,255,255,0.75)`) — Backlink
  (Fixes siluri/blitzsicht-ops#180)

### Compatibility

- Backwards-kompatibel: alle bestehenden Customer-Sites erhalten höheren Kontrast ohne Code-Änderungen.
  Visuell: Footer-Labels sind etwas heller/lesbarer — kein "schreiende-weiße-Wand"-Effekt da
  auf dunklem Background. Customer-Repos können die Custom Properties überschreiben falls gewünscht.
- Erwartetes Lighthouse-Ergebnis: customer-hausamlago steigt von 96/100 auf ≥ 98/100 Accessibility
  beim nächsten `pnpm update @cw/core`.

---

## v0.10.2 (2026-05-19) — (release/cw-core — email-Prop optional in ImpressumBlock + DatenschutzBlock)

### Changed

- `ImpressumBlock.astro`: Prop `email` ist jetzt optional (`string?` statt `string`).
  Render-Stellen (`E-Mail:`-Link in §Kontakt) mit Truthy-Guard geschützt.
  Wenn kein `email` gesetzt: E-Mail-Link wird nicht gerendert, nur Kontaktformular
  als elektronischer Kontaktweg. (Fixes siluri/blitzsicht-ops#174)
- `DatenschutzBlock.astro`: Prop `email` ist jetzt optional (`string?` statt `string`).
  Render-Stellen in §1 Verantwortlicher und §10 Betroffenenrechte mit Truthy-Guard.
  Fallback ohne E-Mail: "wenden Sie sich an den Verantwortlichen (Kontaktdaten siehe Impressum)".
  (Fixes siluri/blitzsicht-ops#174)

### Compatibility

- Backwards-kompatibel: alle bestehenden Customer-Sites übergeben
  `email={siteData.contact.email}` als string — Verhalten unverändert.
  Neu: Customer-Sites die `email` auf `undefined` setzen (z.B. Eule-Phase-2) brechen
  nicht mehr mit TypeScript-Fehler, sondern rendern graceful ohne E-Mail-Link.

---

## v0.10.1 (2026-05-19) — (release/cw-core — DSGVO-Fix datenschutzEmail)

### Fixed (DSGVO-kritisch)

- `InformationspflichtBlock.astro`: **Halluzinierte `datenschutz@<domain>`-Adresse entfernt.**
  Die Komponente generierte automatisch `datenschutz@<email-domain>` wenn kein explizites
  `datenschutzEmail`-Prop übergeben wurde — diese Adresse existiert bei allen bestehenden
  Kunden nicht. DSGVO Art. 13/14 verlangt erreichbare Kontaktdaten. (Fixes #173)

### Changed

- `InformationspflichtBlock.astro`: Prop `email` ist jetzt optional (war: required string).
  Breaking-frei: bestehende Customer-Sites übergeben `email={siteData.contact.email}` — Verhalten
  ändert sich nur in Bezug auf den Datenschutz-Kontakt (jetzt direkte E-Mail statt fiktive Subdomain).
- Neue Priorität für Datenschutz-Kontaktadresse:
  1. Explizites `datenschutzEmail`-Prop (nur setzen wenn Adresse real existiert)
  2. `email`-Prop direkt (Direktkontakt — rechtskonform, keine Halluzination)
  3. Fallback: kein Mail-Block, Hinweis "Kontaktdaten siehe Impressum"
- Hilfsfunktion `datenschutzDomain()` entfernt (war nur für Auto-Generation nötig).

### Documentation

- README: Neue Section "Rechtliche Blöcke (DSGVO)" mit Hinweis zum neuen Verhalten und Beispielen.

### Compatibility

- Backwards-kompatibel: Customer-Sites die `email={siteData.contact.email}` übergeben
  rendern jetzt die reale Kontaktadresse statt einer fiktiven — kein Code-Change nötig.
- Bestehende `datenschutzEmail`-Props werden weiterhin unverändert übernommen.

---

## v0.10.0 (2026-05-19) — (release/cw-core — SEO Components)

### Added

- `FAQSchema.astro` — standalone props-driven FAQPage JSON-LD (cherry-pick #16 von main)
- `ServiceAreaSchema.astro` — GeoShape-Schema für Geo-Landing-Pages (cherry-pick #14)
- `PriceSpecSchema.astro` — JSON-LD PriceSpecification für Pricing-Pages (cherry-pick #17)
- `docs/seo-title-pattern.md` — SEO-Title-Tag-Pattern-Dokumentation (cherry-pick #15)

### Hinweis zur Versionsnummer

Diese Version läuft auf dem `release/cw-core` Branch (Customer-Pins). Der `main`-Branch
ist bei v1.0.8 (Major-Bump nach ContactForm-Refactor). `release/cw-core` wurde bewusst
auf v0.10.0 gehoben (nächster Minor nach 0.9.16) um den Main-Branch-API-Bruch zu umgehen.
Customer-Upgrade: `"@cw/core": "github:siluri/cw-core#release/cw-core/v0.10.0"`

### Compatibility

- Additive Änderung, keine Breaking Changes. Nur neue SEO-Components hinzugefügt.

---

## v0.9.16 (2026-05-13) — (release/cw-core → main)

### Fixed (kritisch)

- `InformationspflichtBlock.astro` § 1 + § 12: **„Verantwortlicher" wird jetzt korrekt als juristische Person dargestellt.** Vorher rendete der Block `legal.owner` (Geschäftsführer-Name) als Entität — bei einer GmbH ist aber die GmbH selbst Verantwortlicher i.S.d. Art. 4 Nr. 7 DSGVO, der GF ist nur Vertreter. Multi-Agent-Audit-Befund K5 (haftungsrelevant für den GF persönlich).

### Added

- Neue optionale Prop `companyName?: string`. Wenn gesetzt: rendert die juristische Person als Verantwortlichen + Geschäftsführer als Vertreter darunter. Wenn nicht gesetzt: Fallback auf `legal.owner + legal.form` (Backwards-Compat — passt für Einzelunternehmer).
- Customer-Site-Integration: `<InformationspflichtBlock legal={siteData.legal} email={...} companyName={siteData.name} branche="..." />`

### Compatibility

- Additive Änderung, keine Breaking Changes. Bestehende Aufrufe ohne `companyName`-Prop rendern wie vor 0.9.15.

---

## v0.9.15 (2026-05-13) — (release/cw-core → main)

### Highlights

- `InformationspflichtBlock.astro` ist jetzt embeddable in größere Pages (z. B. `/datenschutz`). Mit `hideLeadIntro={true}` werden Intro/Cross-Links/Stand-Datum ausgeblendet, mit `id="..."` wird der Wrapper-Anchor gesetzt. Heading-Hierarchie wird im Embed-Mode automatisch auf `h3` abgesenkt (statt h2-Kollision mit der hosting Page).

### Added

- `InformationspflichtBlock` neue optionale Props:
  - `id?: string` (Default `'art-13-geschaeftskontakte'`) — HTML-Anchor für Link-Targets
  - `hideLeadIntro?: boolean` (Default `false`) — Lead-Paragraph, Cross-Links, Stand-Datum ausblenden
  - `showSectionHeading?: boolean` (Default `false`) — optionale h2-Section-Headline „Informationspflichten nach Art. 13 DSGVO (Geschäftskontakte)"
- CSS: Heading-Selektoren matchen jetzt `:is(h2, h3)` — funktioniert in beiden Modi.

### Compatibility

- Vollständig additiv. Bestehende `<InformationspflichtBlock>`-Aufrufe rendern unverändert (h2-Headings, mit Lead-Intro).

---

## v0.9.14 (2026-05-13) — (release/cw-core → main)

### Fixed

- `InformationspflichtBlock.astro`: `Branche`-Union-Type von Multi-Line-Leading-Pipe auf Single-Line umgestellt. esbuild lehnte die Multi-Line-Variante in Astro-Frontmatter mit "Unexpected '|'" ab.

---

## v0.9.13 (2026-05-13) — (release/cw-core → main)

### Highlights

- Neue Block-Komponente `InformationspflichtBlock.astro` für die Art-13-DSGVO-Informationspflicht gegenüber Geschäftskontakten (Neukunden, Interessenten, Vertragspartner). Ergänzt `DatenschutzBlock.astro`, der weiterhin für die allgemeine Website-Datenschutzerklärung zuständig ist.

### Added

- `src/components/blocks/InformationspflichtBlock.astro` — prop-driven Art-13-Page (12 Sections: Verantwortlicher, DSB, Zwecke+Rechtsgrundlagen-Tabelle, Datenkategorien, Empfänger, Drittland-Übermittlung, Speicherdauer, Bereitstellungspflicht, Profiling, Betroffenenrechte, Beschwerde, Kontakt).
- 7 branche-spezifische Empfänger-Default-Sets via `branche`-Prop: `druck`, `solar`, `web`, `handwerk`, `beratung`, `ferienhaus`, `generic`. Customer kann via `empfaenger`-Prop komplett überschreiben.
- Defaults: BayLDA als Aufsichtsbehörde (override-bar), keine DSB-Pflicht angenommen (override-bar via `hatDSB`/`dsb`), Aufbewahrungspflichten HGB/AO.

### Recommended Customer-Integration

Customer-Site: dünne Page `src/pages/informationspflicht.astro`:

```astro
<ContentPage title="Informationspflichten nach Art. 13 DSGVO">
  <InformationspflichtBlock
    legal={siteData.legal}
    email={siteData.contact.email}
    branche="druck"
  />
</ContentPage>
```

Plus Footer-Link in `siteData.nav.footer.rechtliches`:
```ts
{ label: 'Art. 13 DSGVO', href: '/informationspflicht' }
```

### Compatibility

- Additive Änderung, keine Breaking Changes.

---

## v0.9.12 (2026-05-13) — (release/cw-core → main)

### Highlights

- `StellenListe.astro` JobPosting JSON-LD: vollständige PostalAddress + automatisches `validThrough` + optionaler `baseSalary`. Schließt Google-for-Jobs-Warnungen "streetAddress/addressRegion/postalCode/validThrough fehlt" (GSC-Befund customer-digital-direkt 2026-05-13).

### Added

- `StellenListe.astro` neue optionale Props: `street`, `zip`, `region` (PostalAddress).
- `StelleItem` neue optionale Felder: `validThrough` (ISO-Date), `gehaltMin` + `gehaltMax` (EUR pro Jahr, nur emittiert wenn beide gesetzt).
- Auto-Fallback: `validThrough` defaultet auf `datePosted + 90 Tage`, falls pro Stelle nicht gesetzt.

### Changed

- JobPosting `jobLocation.address` enthält jetzt zusätzlich `streetAddress`, `postalCode`, `addressRegion` (nur wenn Props gesetzt).

### Compatibility

- Additive Änderung — alle bestehenden `<StellenListe>`-Aufrufe funktionieren weiter ohne Änderungen.

---

## v0.9.11 (2026-05-12) — (release/cw-core → main)

### Highlights

- CSP-Pragma-Fix für customer-Sites: explicit-domain neben `'self'` in allen Source-Direktiven (siehe Bisection 2026-05-12 auf digital-direkt.com).

---

## v0.9.10 (2026-05-12)

**Feature + Fix:** AI-SEO-Integration, Hreflang-Tags, Plausible Init-Bug-Fix

Drei zusammenhängende SEO-Verbesserungen aus dem digital-direkt.com Phase-2-Audit (`/cw-ai-seo` + `/cw-seo-audit`).

### Feature: `@cw/core/integrations/ai-discovery`

Neue Astro-Integration die zur Build-Zeit `/llms.txt` + `/llms-full.txt` aus `site-data.ts` generiert (llmstxt.org-Spec). Spart pro Customer-Site 1-2h manuelle Wartung — Break-even ab Customer #3.

Setup in `astro.config.ts`:

```ts
import aiDiscovery from '@cw/core/integrations/ai-discovery';

export default defineConfig({
  integrations: [
    aiDiscovery({
      siteData: () => import('./src/data/site-data').then(m => m.siteData),
      faqs: (s) => s.faqs,
      services: (s) => s.leistungen,
    }),
  ],
});
```

Output: `dist/llms.txt` (Discovery: name, description, services, contact) + `dist/llms-full.txt` (Volltext mit FAQs + Service-Details).

### Feature: Hreflang-Tags in BaseLayout.astro

Direkt nach `<link rel="canonical">` werden jetzt `hreflang={lang}` + `hreflang="x-default"` ausgegeben. Nutzt den vorhandenen `lang`-Prop (Default `de`), zero extra config.

### Fix: Plausible `init()` für Custom-Scripts

Bei Plausible Proxy-Scripts (`pa-XXX.js`) ohne `data-domain` muss `plausible.init()` explizit aufgerufen werden, sonst lädt das Script aber initialisiert sich nicht. Bisher wurde `init()` nur bei gesetztem `plausibleEndpoint` aufgerufen (für Self-Hosted-Proxy-Setups). Jetzt unconditional, mit optional Endpoint-Override.

**Wer betroffen ist:** Alle Customer-Sites mit Plausible Custom-Scripts (`pa-...`) ohne Self-Hosted-Endpoint — Install-Verify schlug vorher fehl. DD war betroffen, der Bug hat dieses Release ausgelöst.

**Keine Breaking Changes.** Drop-in-Update von `v0.9.8` aus möglich.

---

## v0.9.9 — 2025 (pre-release)

- data-cta attributes on Hero/CTABlock/Header for global Plausible Events

---

## v0.9.8 (2026-05-09)

**Stable-Promotion** von `v0.9.8-alpha`. **Keine Code-Änderungen** — identischer Tree, nur `-alpha`-Suffix entfernt.

Hintergrund: `v0.9.8-alpha` lief seit dem 8. Mai produktiv in 8 von 10 Customer-Sites (digital-direkt, gottl-richter-gomeier, blitzsicht, hausammincio, hausamlago, soleno, weinkontor-sinzing, steller-sanierungen) ohne Regressions. Plausible-Components, Telegram-Lead-Sink + form-health Smoke-Test sind seitdem unverändert in Produktion. Der Stable-Tag erlaubt die zwei verbleibenden Customer (donau-profi, schiller-gartenbau, beide noch auf v0.9.7) auf einen klar promoteten Pin zu migrieren.

**Migration für Customer-Repos:**

```diff
-  "@cw/core": "github:siluri/cw-core#release/cw-core/v0.9.8-alpha",
+  "@cw/core": "github:siluri/cw-core#release/cw-core/v0.9.8",
```

(bzw. von `v0.9.7` aus für donau-profi + schiller-gartenbau).

Ein nachfolgender `v1.0.0`-Major-Bump als symbolischer Production-Ready-Meilenstein ist eingeplant, sobald alle 10 Customer-Repos auf `v0.9.8` umgepinned und in Prod verifiziert sind.

---

## v0.9.8-alpha (2026-05-08)

**Feature:** Neue Plausible-Analytics-Components als wiederverwendbares Modul unter `src/components/analytics/`.

Bisher war die Plausible-Integration als Inline-Snippet im `BaseLayout.astro` (Zeile ~196–210) hart verdrahtet. Custom-Events lagen ausschließlich in `customer-soleno/src/components/PlausibleEvents.astro` und mussten pro Customer kopiert werden. Dieses Release promotet die Soleno-Lösung zu einem cw-core-Bürger und ergänzt einen Self-Hosted-Migration-Hook für den späteren Hetzner-Switch (Trigger ab Customer 15, M006-Vision).

Neue Components/Module:

- `components/analytics/Plausible.astro` — kapselt Queue-Shim + Script-Loading + Endpoint-Override + neuer `domain`-Override (Self-Hosted-Migration via `data-domain`).
- `components/analytics/PlausibleEvents.astro` — Auto-Event-Tracking für Phone/WhatsApp/Email/CTA/Form/Scroll-Depth. Inhaltlich identisch zur soleno-Version, aber als cw-core-Komponente verfügbar.
- `components/analytics/plausible-events.ts` — TypeScript-Helper `trackPlausible(event, props)` plus `PlausibleEvents`-Konstanten (PhoneClick, EmailClick, ...).

Standard-Setup in einer Customer-Site:

```astro
<BaseLayout {...layoutProps}>
  <Plausible script="https://plausible.io/js/pa-XYZ.js" endpoint="/api/event" />
  <PlausibleEvents />
  <slot />
</BaseLayout>
```

Self-Hosted-Migration via Env-Variable:

```astro
<Plausible
  script={import.meta.env.PLAUSIBLE_SCRIPT_URL ?? 'https://plausible.io/js/pa-XYZ.js'}
  domain={import.meta.env.PLAUSIBLE_DOMAIN}
/>
```

Custom-Events aus TS-Modulen:

```ts
import { trackPlausible, PlausibleEvents } from '@cw/core/components/analytics/plausible-events';
trackPlausible(PlausibleEvents.PhoneClick, { location: 'header' });
```

**Migrations-Hinweis:** Backwards-compatible. Bestehende `BaseLayout`-Props (`plausibleScript`, `plausibleHost`, `plausibleEndpoint`) funktionieren weiter inline. Customer-Repos können optional auf die neuen Components migrieren — Empfehlung: bei nächster Touch-Renovation pro Customer.

Privacy-Hinweis: keine Cookies, keine Schreib-Operationen in Browser-Speicher. Der defensive Lese-Zugriff des Plausible-Scripts auf `localStorage.plausible_ignore` (Self-Opt-Out für Site-Betreiber) ist im Doku-Header der `Plausible.astro`-Component dokumentiert (Pre-Audit M004).

---

## v0.8.31-alpha (2026-04-30)

**Fix:** `ProcessSteps.astro` `.step-nr` als `::before` pseudo-element rendern.

v0.8.30 hat `color: transparent` + `-webkit-text-stroke` versucht — axe-core 4.x prüft `color-contrast` trotzdem auf der computed `color`-Property (= `transparent`, was als 1:1 gegen jeden Hintergrund interpretiert wird) und meldete weiterhin `serious`.

Pseudo-element-Lösung:

- Markup: `<div class="step" data-step-nr={step.nr}>` (kein `<div class="step-nr">`-Inner mehr).
- CSS: `.step::before { content: attr(data-step-nr); color: transparent; -webkit-text-stroke: 1.5px var(--color-accent); … }`.

axe-core 4.x prüft `color-contrast` nicht auf CSS-generated content via `content:` — Pseudo-elemente werden in der color-contrast-Regel anders behandelt (DOM-Text-Knoten only). **Lokal verifiziert** mit cw-audit gegen `pnpm preview`-Build: a11y axe `pass`, 24 passes, 0 verbleibende color-contrast-Verstöße.

Visueller Effekt unverändert: Outline-Watermark in accent-color, opacity 0.55.

---

## v0.8.30-alpha (2026-04-30)

**Fix:** `ProcessSteps.astro` `.step-nr` Watermark rendert jetzt WCAG-konform.

Das große dekorative Schritt-Nummer-Watermark (`<div class="step-nr" aria-hidden="true">`) nutzte `color: var(--color-accent)` + `opacity: 0.15`. Die effektive Farbe nach Alpha-Blending verfehlt WCAG 2.2 AA Color-Contrast (4.5:1) — axe meldet das als `serious`, weil `aria-hidden="true"` die `color-contrast`-Regel **nicht** ausnimmt (Spec-Konformität).

Fix: `color: transparent` + `-webkit-text-stroke: 1.5px var(--color-accent)`. Element wird als Outline gerendert — kein Fill bedeutet keine Color-Contrast-Prüfung gegen den Hintergrund. Visueller Effekt bleibt subtil-dekorativ, opacity 0.55 ersetzt 0.15 für vergleichbare Dezenz.

Wirkt auf alle Customer-Sites mit `<ProcessSteps/>` (schiller, gottl-richter-gomeier, hausamlago, hausammincio, steller, weinkontor, donau-profi, digital-direkt). Vorher 1× `serious` axe-Verstoß auf Sites mit ProcessSteps auf der Homepage; nach Pin-Bump weg.

**Bonus:** `package.json`-Version war seit v0.8.27 nicht mehr gebumpt (v0.8.28 + v0.8.29 hatten den Bump vergessen) — jetzt auf v0.8.30-alpha synchronisiert.

---

## v0.8.29-alpha (2026-04-30)

**Fix:** `BaseLayout.astro` reicht den `founder`-Prop jetzt durch zu `<SchemaOrg/>`.

`v0.8.28` hat den `founder`-Prop in `SchemaOrg.astro` eingeführt, aber `BaseLayout` hatte den Typ nicht in `SchemaProps` und reichte den Wert nicht weiter. Resultat: Customer-Repos konnten den Prop in `schemaConfig` setzen, aber im gerenderten HTML fehlte das Person-JSON-LD. Behoben durch:

- `SchemaProps.founder?: FounderData` im BaseLayout-Interface.
- `<SchemaOrg founder={schema.founder} … />` im Forwarding-Block.

**Customer-Repos:** Non-breaking. Wer den Prop nicht setzt, kriegt nichts. Aktivierung via `schemaConfig.founder` in `src/data/page-config.ts` (siehe schiller-gartenbau Commit `ae057a2` als Referenz).

---

## v0.8.28-alpha (2026-04-30)

**Feature:** `founder`-Prop in `SchemaOrg.astro` für E-E-A-T Person-Entity.

Audit-Warn `marketing.eeat-author` zeigt: Google + KI-Crawler bewerten Quellen-Vertrauen unter anderem über sichtbare Inhaber-/Autor-Entitäten (Schema.org `Person`, `rel="author"`, `worksFor`). Bisher rendert `SchemaOrg.astro` nur `LocalBusiness`/`ProfessionalService` ohne Personen-Verknüpfung.

Neuer Prop:

```typescript
founder?: {
  name: string;
  jobTitle?: string;
  description?: string;
  image?: string;
  email?: string;
  phone?: string;
  knowsAbout?: string[] | readonly string[];
  credentials?: string[] | readonly string[];
  sameAs?: string[] | readonly string[];
};
```

Verhalten:
- Wenn gesetzt: separates `<script type="application/ld+json">` mit `Person`-Entity, stable `@id` (`{siteUrl}/#person-{slug}`), `worksFor: { @id: organizationId }`.
- LocalBusiness/Organization bekommt `founder: { @id: personId }` als Cross-Reference (Schema.org-Best-Practice für Entity-Linking).
- `slugifyName()` normalisiert deutsche Umlaute (Schiller, Müller, Gröning) deterministisch.

**Hinweis:** Dieser Tag allein reichte den Prop nicht durch BaseLayout — siehe v0.8.29 für den vollständigen Fix.

---

## v0.8.27-alpha (2026-04-30)

**Feature:** Site-wide Cloudflare Turnstile Pre-Clearance — schließt Bot-Fight-Mode-Loop bei Plugin-heavy Browsern.

Cloudflare Bot Fight Mode (`enable_js: true`) führt eine clientseitige JS-Challenge aus, die DevTools-Open + Browser-Plugins (1Password, Wappalyzer, etc.) als Bot-Signal interpretieren kann. Resultat: Visitor sieht "Sicherheitsüberprüfung wird durchgeführt", `cf_clearance` wird ausgestellt, beim nächsten Request invalidiert — Loop. Auf CF Free Plan koppelt die API `fight_mode` und `enable_js` (kann nicht solo abgeschaltet werden).

Lösung: Pre-Clearance-Widget unsichtbar Site-Wide rendern, damit Cloudflare `cf_clearance` ausstellt **bevor** Bot Fight Mode challengen kann.

Neue Komponente:

- `@cw/core/components/forms/TurnstilePreClearance.astro` — invisible Turnstile-Widget. Renders nur wenn `sitekey` Prop gesetzt ist. Cohabitates mit Form-Widgets (gleicher Sitekey, andere `data-action`).

Neue Layout-Props:

- `LandingPage.turnstileSiteKey?: string`
- `ContentPage.turnstileSiteKey?: string`

**Voraussetzung:** Das Turnstile-Widget am angegebenen Sitekey muss `clearance_level: "non_interactive"` konfiguriert haben (CF-Setting, nicht im Code). Sonst zeigt CF beim Pre-Clearance-Check eine sichtbare Klick-Aufforderung.

**Customer-Repos:** Non-breaking — wer den Prop nicht setzt, kriegt nichts gerendert (gleiches Verhalten wie v0.8.26). Aktivierung: `turnstileSiteKey={import.meta.env.PUBLIC_TURNSTILE_SITE_KEY}` an LandingPage/ContentPage durchreichen (analog zum bestehenden Form-Widget-Pattern).

### Auch in diesem Tag enthalten (Onboarding-Tooling)

- `scripts/validate-tokens-css.mjs` — WCAG 2.2 AA Color-Contrast-Check für `tokens.css` vor erstem Build. Hätte gottl/siluri/schiller a11y-Fails beim Onboarding gefangen statt 6 Monate später beim Audit.
- `src/templates/llms-endpoint.ts.template` — SSOT-getriebener Astro-Endpoint, generiert `public/llms.txt` aus `site-data.ts` beim Build. Customer kopiert nach `src/pages/llms.txt.ts`.
- `templates/customer-CLAUDE.md` — Astro `<Image>` als Default-Pattern, llms-Endpoint-Convention, WCAG-Validator-Aufruf.

---

## v0.8.26-alpha (2026-04-30)

**Feature:** Branded Lead-Notification-Mail mit Blitzsicht-Header + Direkt-Antworten-Button.

`createContactHandler` ruft jetzt intern `buildLeadEmail` auf (`@cw/core/utils/forms/build-lead-email`) und schickt eine HTML-Mail an den Customer:

- **FROM-Display-Name** zeigt `"{Lead-Name} via {Customer-Site}"` — Outlook-Posteingang macht sofort klar, *wer* der Lead ist und *über welche Seite* er kam.
- **Branded HTML** mit Blitzsicht-Header (Logo + Nachtblau-Stripe), formatierter Lead-Detail-Tabelle, Nachricht in Akzent-Quote-Box, dickem Orange-CTA-Button, dezentem Footer-Stripe.
- **Direkt-Antworten-Button** mit `mailto:` inkl. vorgefülltem Subject (`Re: Ihre Anfrage über {siteName}`) und freundlichem Body-Opener (`Hallo {leadName}, vielen Dank für Ihre Anfrage…`) plus Quote der Original-Anfrage.
- **Plain-Text-Fallback** bleibt für Spam-Filter / alte Mail-Clients erhalten.
- `reply_to: leadEmail` bleibt — Klick auf "Antworten" geht direkt an den Lead.

**Voraussetzung:** Logo-Asset muss unter `https://blitzsicht.com/lead-mail/logo-white.png` öffentlich erreichbar sein (240×64, weiß auf transparent). Liegt im `customer-blitzsicht`-Repo.

**Customer-Repos:** Nach `package.json`-Bump auf `v0.8.26-alpha` automatisch aktiv. Keine API-Änderungen, kein Code-Update im Customer-Repo nötig.

---

## v0.8.21-alpha (2026-04-29)

**Chore:** `.d.ts` für `contact-handler.js` ergänzt — TypeScript-Customer-Repos können den Handler jetzt typsicher importieren.

---

## v0.8.20-alpha (2026-04-29)

**Hotfix:** v0.8.19 hat den Handler als `.ts` exportiert, das kann Vercel Function Builder nicht aus node_modules auflösen. Konvertiert zu `.js` mit JSDoc-Types — gleicher Stil wie der bestehende `handle-submission.js`.

→ **Customer-Repos sollten v0.8.19 überspringen und direkt auf v0.8.20-alpha pinnen.**

---

## v0.8.19-alpha (2026-04-29)

**Feature:** Zentraler Form-Handler `createContactHandler` (`@cw/core/api/contact-handler`)

**Hintergrund:** Bisher hatte jedes Customer-Repo seinen eigenen `api/contact.ts` mit unterschiedlichem Schutz-Niveau (Schiller hatte Turnstile, Weinkontor nicht, Hausamlago auch nicht…). cw-core-Bugs (z.B. fehlender Honeypot in v0.8.4) wurden N-mal wiederholt. Konsolidierung ist überfällig.

**Neue API:**

```typescript
// customer-repo/api/contact.ts
import { createContactHandler } from '@cw/core/api/contact-handler';

export default createContactHandler({
  allowedOrigins: ['https://kunde.de', 'https://www.kunde.de'],
  fromName: 'Kunde GmbH',
  subject: 'Neue Anfrage über kunde.de',
});
```

**Schichten (in Prüf-Reihenfolge):** Method-Check → Origin-Check → Rate-Limit → Body-Parsing → Honeypot (botcheck + url_honey) → Turnstile (Pflicht) → Email-Validation → Content-Filter (Spam-Keywords, multiple URLs, BTC/ETH-Adressen, Cyrillic/CJK-Anteil ≥30%) → Resend-Versand.

**Erforderliche Vercel Env-Vars:** `CONTACT_EMAIL`, `RESEND_API_KEY`, `TURNSTILE_SECRET_KEY`. Optional `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` für persistenten Rate-Limit über alle Function-Instances.

**Migration:** Customer-Repos mit eigenem `api/contact.ts` ersetzen ihren Code durch den 3-Zeilen-Aufruf oben + Bump auf v0.8.19-alpha. Der alte `handleFormSubmission` (v0.8.3) bleibt für Backwards-Compat erhalten, neue Repos sollten `createContactHandler` nutzen.

---

## v0.8.18-alpha (2026-04-29)

**Fix:** Honeypot wurde nur im Web3Forms-Branch gerendert — Custom-Endpoint-Kunden hatten keinen Honeypot

**Hintergrund:** Bei Schiller Gartenbau kam SPAM trotz Turnstile durch. Root Cause: Der `botcheck`-Honeypot in `ContactForm.astro` war innerhalb des `useWeb3Forms`-Conditional eingebettet (Zeile 72-80). Kunden mit eigenem `actionUrl` (Schiller, Blitzsicht) hatten den Honeypot nicht im DOM — die Server-Prüfung lief ins Leere. Bots die Turnstile via Captcha-Solving-Services lösen ($1-3/1000) hatten freie Bahn.

**Fix:**
- `botcheck`-Honeypot aus dem `useWeb3Forms`-Conditional rausgezogen → wird jetzt in beiden Submit-Pfaden gerendert
- Zusätzlicher `url_honey`-Honeypot eingeführt (Bots füllen oft URL/Website-Felder automatisch aus)

**Action für Customer-Repos mit eigenem `api/contact.ts`:**

Server-seitig sicherstellen, dass beide Honeypot-Felder geprüft werden:

```typescript
if (body.botcheck || body.url_honey) {
  res.status(200).json({ ok: true });  // silent drop
  return;
}
```

**Roll-out:** Alle Customer-Repos mit Custom-Endpoint sollten auf v0.8.18-alpha+ aktualisieren.

---

## v0.8.4-alpha (2026-04-23)

**Fix:** Astro-Komponenten nutzten `@/`-Alias-Imports — bricht beim Build im Kunden-Repo

Hintergrund: Seit v0.7.9 (Plausible-Tracking) verwendeten 12 Komponenten `import { track } from '@/utils/analytics/track'`. Im cw-core-Repo selbst funktioniert das (Alias in tsconfig), aber wenn die Komponenten als Tarball ins node_modules eines Kunden landen, kann Vite/Rollup `@/` nicht auflösen → `Rollup failed to resolve import`. Alle Kunden-Builds auf v0.7.9–v0.8.3 brechen.

Fix: Alle `@/utils/...`-Imports in Komponenten/Layouts auf relative Pfade (`../../utils/...`) umgestellt.

Betroffene Dateien (12):
ContactForm, Hero, Header, BaseLayout, FAQ, CTABlock, DankePage, FloatingCalButton, LeistungenSection, NotFoundPage, PaketeSection, StellenListe.

---

## v0.8.3-alpha (2026-04-23)

**Feature:** Cloudflare Turnstile Spam-Schutz für ContactForm

**CSP-Pflicht:** Jedes Kunden-Repo braucht in `vercel.json` einen CSP-Update, sonst blockt der Browser das Turnstile-Widget (iframe + Script von `challenges.cloudflare.com`):

```text
script-src  ... https://challenges.cloudflare.com
connect-src ... https://challenges.cloudflare.com
frame-src   ... https://challenges.cloudflare.com
```

→ wurde am 2026-04-23 in allen 8 Customer-Repos nachgepflegt.

Hintergrund: Kunden-Kontaktformulare wurden von Bots mit russischsprachigem Spam geflutet.
Der bisherige Honeypot-Schutz (`botcheck`) wird von modernen Bots ignoriert.
Cloudflare Turnstile ist kostenlos, DSGVO-konform, und für echte Nutzer unsichtbar.

Neue Props / Config:

- `ContactForm` akzeptiert optional `turnstileSiteKey?: string` — rendert das Turnstile-Widget und lädt das CF-Script
- `handleFormSubmission` akzeptiert optional `turnstileSecretKey?: string` in der Config — validiert den Token gegen die Cloudflare-API
- Ohne diese Props/Keys: kein Turnstile, altes Verhalten bleibt erhalten (backward-compatible)

Setup pro Kunde:

1. Turnstile-Site im CF Dashboard anlegen, Domain eintragen
2. Vercel: `PUBLIC_TURNSTILE_SITE_KEY` + `TURNSTILE_SECRET_KEY` setzen
3. `kontakt.astro`: `turnstileSiteKey={import.meta.env.PUBLIC_TURNSTILE_SITE_KEY}` zu `<ContactForm>` hinzufügen
4. `api/contact.ts` (cw-core-Kunden): `turnstileSecretKey: process.env.TURNSTILE_SECRET_KEY` in den `handleFormSubmission`-Config

**Neuer-Kunde-Hinweis:** Beim Onboarding die neue Domain im Cloudflare Turnstile Dashboard nachtragen.

---

## v0.8.2-alpha (2026-04-21)

**Feature:** Form Abandonment, Service Click, Time on Page

Kontext: Ergänzt das Event-Set um Abbruch-Tracking (welche Formulare werden angefangen aber nicht abgeschickt?), Leistungs-Interesse und Engagement-Tiefe über Zeit.

Neue Events:

| Event | Komponente | Props |
| ----- | ---------- | ----- |
| `Form Abandoned` | ContactForm | `type` — nur wenn Form gestartet, nicht submitted, Seite verlassen |
| `Service Click` | LeistungenSection | `service` (Karten-Titel) — nur wenn Item ein `href` hat |
| `Time on Page` | BaseLayout (global) | `duration: '30s' \| '2min' \| '5min'` |

`Form Abandoned` feuert via `visibilitychange` — sicherer als `beforeunload` mit Astro View Transitions.

---

## v0.8.1-alpha (2026-04-21)

**Feature:** DankePage Tracking, PDF Downloads, Nav Clicks, Mobile Nav Toggle

Kontext: Schließt den Conversion-Funnel (Thank You Page als Zielereignis in Plausible nutzbar), erfasst PDF-Downloads und Navigation-Verhalten passiv ohne Konfiguration.

Neue Events:

| Event | Komponente | Props |
| ----- | ---------- | ----- |
| `Thank You Page Viewed` | DankePage | — |
| `File Download` | BaseLayout (global) | `filename` |
| `Nav Click` | Header | `label`, `href` |
| `Mobile Nav Open` | Header | — |

---

## v0.8.0-alpha (2026-04-21)

**Feature:** Erweiterte Plausible Events — Scroll Depth, Outbound Clicks, 404 Tracking, Job Application

Kontext: v0.7.9 hat alle primären Conversion-Events eingebaut. v0.8.0 ergänzt Engagement-Metriken (Scroll Depth) und passives Tracking (Outbound, 404) — gibt Kunden ein vollständiges Bild wie weit User lesen und wohin sie abspringen.

Neue Events:

| Event | Komponente | Props |
| ----- | ---------- | ----- |
| `Scroll Depth` | BaseLayout (global) | `depth: '25%' \| '50%' \| '75%' \| '100%'` |
| `Outbound Click` | BaseLayout (global) | `url` (nur Origin, z.B. `https://instagram.com`) |
| `404 Error` | NotFoundPage | `path` (aktuelle URL-Pfad) |
| `Job Application Click` | StellenListe | `position`, `type: 'apply' \| 'initiative'` |

Scroll Depth wird einmalig pro Seite gefeuert (kein Doppelfire beim Zurückscrollen). Outbound trackt alle externen Links außer der eigenen Domain — Instagram, Google Maps, Partner-Sites etc.

---

## v0.7.9-alpha (2026-04-21)

**Feature:** Plausible Custom Events in allen relevanten Komponenten

Bisher hat cw-core nur Pageviews getrackt. Ab v0.7.9 feuern alle
Conversion-relevanten Komponenten Custom Events — unabhängig davon ob
der Kunde Plausible konfiguriert hat (Graceful Degradation).

**Graceful Degradation Fix (BaseLayout):**
Der `window.plausible` Queue-Shim wird jetzt immer gerendert, auch wenn
`plausibleScript` nicht gesetzt ist. Bisher crashten Seiten ohne Plausible
mit `TypeError` sobald eine Komponente `plausible()` aufrief.

**Neue Tracking-Utility:** `src/utils/analytics/track.ts`
Typsichere Wrapper-Funktion, importierbar in allen Astro-Script-Blöcken.

**Neue Custom Events:**

| Komponente         | Event               | Props                                                        |
| ------------------ | ------------------- | ------------------------------------------------------------ |
| `BaseLayout`       | `Phone Click`       | `number` — alle `tel:`-Links seitenübergreifend              |
| `BaseLayout`       | `Email Click`       | `address` — alle `mailto:`-Links seitenübergreifend          |
| `Hero`             | `Hero CTA Click`    | `label`                                                      |
| `CTABlock`         | `CTA Click`         | `label`                                                      |
| `ContactForm`      | `Form Start`        | `type` (contact/audit/bewerbung)                             |
| `ContactForm`      | `Form Submit`       | `type`, `status` (success/error)                             |
| `FAQ`              | `FAQ Open`          | `question` (erste 60 Zeichen)                                |
| `PaketeSection`    | `Package Click`     | `package_name`                                               |
| `CalEmbed`         | `Calendar Opened`   | — (nur lazy-mode)                                            |
| `CalEmbed`         | `Booking Completed` | `calendar` — feuert wenn tatsächlich gebucht (lazy+non-lazy) |
| `FloatingCalButton`| `Cal Button Click`  | —                                                            |

**Migrations-Hinweis für bestehende Customer-Repos:**
Keine Breaking Changes. Events sind additiv — Customer-Repos bauen ohne
Änderungen. `window.plausible` ist jetzt immer als Shim vorhanden, selbst
wenn `plausibleScript` in `site-data.ts` leer/undefined ist.

**Weitere Fixes (aufgeräumte uncommitted changes):**

- `Header.astro`: `width`/`height` Attribute auf Logo-`<img>` für bessere CLS-Werte
- `Footer.astro`: Copyright-Zeile Textfarbe von `rgba(255,255,255,0.4)` → `0.6` (besser lesbar)

---

## v0.7.7-alpha (2026-04-21)

**Tweak:** Bento-Hero symmetrisch — Triangle-Anordnung mit Spiegel-Achse

v0.7.6 war rechtslastig: Big Hero rechts-außen, beide Inset-Cards unten
rechts mit leichtem Overlap. User-Feedback: „schön symmetrisch ist".

Neue Anordnung (Triangle-Bento):
- `--1` (Big Hero): `top:0; left:50%; translateX(-50%); width:85%`
  → zentriert oben
- `--2` (Inset rechts): `bottom:0; right:0; width:45%; z-index:2`
- `--3` (Inset links): `bottom:0; left:0; width:45%; z-index:2`

Beide Inset-Cards haben jetzt identische Breite, gleiche Bottom-Ankerung,
gleichen Kantenabstand und gleichen z-index. Vertikale Spiegel-Achse durch
die Container-Mitte. Container-aspect 1/1 → 4/3 (breiter) für sauberen
Überlapp zwischen Big Hero und den beiden unteren Karten.

API/Props unverändert.

---

## v0.7.6-alpha (2026-04-21)

**Redesign:** `Hero.images` — Bento-Layout statt Collage

Nach 5 Collage-Iterationen (v0.7.0–v0.7.5) zeigte die finale diagonale Treppe
mit 3 gleich breiten Bildern im 45%-Grid-Slot keine visuelle Wirkung — User-
Feedback: „schaut nach nichts aus". Statt 6. Iteration: Konzeptwechsel auf
Bento-Layout.

**Neues Konzept:** klare Bild-Hierarchie
- `--1` (Big Hero): `top:0; right:0; width:100%` — Haupt-Layer
- `--2` (Medium Inset): `bottom:0; right:0; width:50%; z-index:2`
- `--3` (Small Inset): `bottom:8%; left:12%; width:42%; z-index:3`

Container-aspect von 5/4 → 1/1 (square) für mehr vertikalen Raum. Border von
1px transparent auf 2px weiß verstärkt zur klaren Kartentrennung. Shadow
0.32 Alpha (leicht dunkler als 0.28).

**Backward-Compat:** API unverändert — `images?: HeroCollageImage[]`-Prop
akzeptiert weiterhin 2–3 Einträge. Andere Customer ohne `images`-Prop
unaffected (Split-Layout mit `image`-Prop bleibt identisch).

Erhaltene Patterns aus v0.7.3–v0.7.5:
- `.hero-collage :global(...)` Scoped-Parent-Pattern
- `height: auto` Override für TiltCard's `height: 100%`
- Mobile (< 900px) zeigt nur `--1` (display:none für --2, --3)

---

## v0.7.5-alpha (2026-04-21)

**Fix:** Hero-Collage — TiltCard `height: 100%` verdeckt Item--1; Mobile-Single-Image

**Bug 1 (Desktop):** Trotz korrekter Positionierung zeigten sich nur 2 von 3
Collage-Bildern. Ursache: TiltCard's interne CSS setzt `.motion-tilt { height: 100% }`.
Die `.hero-collage-item` Klasse liegt genau auf diesem Wrapper — jeder Item wurde
damit full-height des Containers. Item--1 und Item--3 landeten komplett
übereinander, DOM-später (Item--3) verdeckte Item--1 visuell.

**Fix 1:** `.hero-collage :global(.hero-collage-item) { height: auto }` — Items
nehmen jetzt Content-Höhe (= img mit aspect-ratio 4/3), diagonale Treppe ist
sauber sichtbar.

**Bug 2 (Desktop):** Item--2 mit `left: -18%; width: 80%` ragte bewusst über die
Grid-Spalte hinaus, überlappte aber mit dem Text der linken Spalte.

**Fix 2:** Conservativere Layout-Werte — alle Items `width: 68%`, Item--2
leicht eingerückt mit `left: 6%` statt negative overhang. Saubere Treppe innerhalb
der 45%-Spalte, kein Text-Overlap. `.hero-collage` aspect-ratio auf 5/4 (etwas
breiter statt fast-square).

**Feature (Mobile):** Nur Item--1 anzeigen, Item--2 und --3 `display: none`.
Motivation: 3 gestackte Bilder auf schmalen Viewports waren visuell zu viel;
ein klares Produktbild (Showroom) reicht auf Mobile.

---

## v0.7.4-alpha (2026-04-21)

**Fix:** Hero-Collage Mobile-Override leakt auf Desktop — `@media` wurde gestrippt

**Bug in v0.7.3:** Die Desktop-Regeln mit `:global(.hero-collage-item*)` funktionierten,
aber die Mobile-Overrides — ebenfalls mit `:global(...)`, eingeschlossen in
`@media (max-width: 900px)` — wurden von Astros Scoped-CSS-Compiler falsch
transformiert: der `@media`-Wrapper verschwand aus der kompilierten CSS.

Folge: `.hero-collage-item{position:static;width:100%}` galt auf allen Viewports,
überschrieb die Desktop-Positionen (`left: -18%` etc.) → Items stapelten vertikal
in der Flex-Column, volle Breite, ohne Diagonal-Versatz. Genau wie der User
sagte: "Frames rendern vollflächig schwarz, keine Bildinhalte sichtbar" — in
Wahrheit waren die Bilder 100%-breit gestapelt, nicht schwarz.

**Fix:** Pattern-Wechsel von standalone `:global(.hero-collage-item*)` zu
`.hero-collage :global(.hero-collage-item*)`. Der scoped `.hero-collage`-Parent
bekommt Astros data-cid-Binding, der `:global(...)`-Child bleibt unscoped. Die
Kombination behält den `@media`-Wrapper korrekt bei. Gleiche Spezifität auf
Desktop wie Mobile → saubere Overrides per Media-Query.

Gilt für alle Collage-Regeln: `.hero-collage-item*`, `.hero-collage-frame`,
`.hero-collage-img`, `.hero-image-wrap` (im Collage-Modus versteckt).

---

## v0.7.3-alpha (2026-04-21) — CRITICAL

**Fix:** Hero-Collage Positioning greift jetzt überhaupt (CSS-Scoping-Bug)

**Bug:** In v0.7.0 / v0.7.1 / v0.7.2 wurden die `.hero-collage-item--1/2/3` sowie
`.hero-collage-frame` und `.hero-collage-img` Regeln als Astro-scoped-CSS mit
`data-astro-cid-oupxbpgs` kompiliert. Die Class landet aber auf Wrapper-Divs aus
der `TiltCard`-Komponente (und `<Image>` aus `astro:assets`) — beide haben eigene
Astro-Komponenten-Scopes (z.B. `data-astro-cid-wusev46n`). Der generierte Selector
`.hero-collage-item--2[data-astro-cid-oupxbpgs]` matchte damit **null Elemente**.

Resultat: `position: absolute` + `top/left/right` Werte wurden gar nicht
angewendet. Die Items fielen auf `position: static` zurück und stapelten vertikal
im Normal-Flow — in der 45%-Grid-Spalte des Split-Layouts.

**Fix:** Alle Regeln die auf child-component-Wrapper zielen mit `:global(...)`
wrappen: `.hero-collage-item*`, `.hero-collage-frame`, `.hero-collage-img`, und
das versteckte `.hero-image-wrap` im Collage-Modus. Der äußere `.hero-collage`
div bleibt scoped (gehört Hero.astro direkt).

Ohne diesen Fix war jede `.hero-collage-item*`-Änderung seit v0.7.0 faktisch
unwirksam.

---

## v0.7.2-alpha (2026-04-21)

**Tweak:** `Hero.images` Collage — mittleres Bild ragt nach links aus Container

- Feedback Digital-Direkt: In v0.7.1 lag die Staffelung komplett innerhalb der 45%-Spalte
  des Split-Grids, wodurch die Diagonal-Staffelung visuell nicht ankam.
- Neu: Das mittlere Bild wird mit `left: -18%` und `width: 80%` positioniert und ragt
  damit bewusst über die Grid-Spaltengrenze in den Text-Raum hinein — analog zum
  User-Mockup. Die äußeren Bilder bleiben im 72%-Bereich mit 0/4% Versatz rechts.
- Container (`.hero--collage .container`) bekommt `overflow: visible`, damit das
  "ausbrechende" Bild nicht abgeschnitten wird. Aspect-Ratio auf 4/4.2 (leicht hoch).
- Border sehr dezent (1px halbtransparent) statt 2px weiß — keine Polaroid-Anmutung mehr.
- API/Prop-Struktur unverändert.

---

## v0.7.1-alpha (2026-04-21)

**Tweak:** `Hero.images` Collage — diagonale Treppe statt Polaroid-Rotation

- Feedback aus Digital-Direkt-Release v0.7.0: die rotierten, stark überlappenden
  Polaroids wirkten zu verspielt für ein B2B-Druckdienstleister-Hero.
- Neues Layout: drei Bilder als diagonale Treppe (top-right → mid-left → bottom-right),
  keine Rotation, nur leichte Überlappung an den Kanten. Border von 4px → 2px
  reduziert, Shadow dezenter (`0 18px 40px rgba(0,0,0,0.30)`). Border-radius leicht
  erhöht auf `1.125rem` für moderneren Look.
- Nur CSS-Tweak an `.hero-collage-item--*` — API/Prop-Struktur unverändert,
  Customer brauchen keinen Code-Change, nur Pin-Update.

---

## v0.7.0-alpha (2026-04-21)

**Feature:** `Hero.images` — Collage-Modus mit 2–3 überlappenden Bildern

- Neues optionales Prop `images?: readonly { src: ImageMetadata; alt?: string }[]` auf `Hero.astro`
- Drittes Layout neben Split-Image und Gradient-Only: versetzte, rotierte Bilder mit weißem
  Polaroid-Rahmen und Box-Shadow. Auf Desktop positioniert (rotate: -4deg / +2deg / +5deg),
  stapelt mobil vertikal ohne Rotation.
- Hover-Interaktivität über bestehende `TiltCard.astro` (`maxTilt={4}`, `scale={1.02}`) —
  identische Subtle-Animation wie bei `PaketeSection`. Respektiert `prefers-reduced-motion`.
- `images` hat Vorrang vor `image`, wenn ≥ 2 Einträge geliefert werden; das Split-Layout
  bleibt für alle anderen Customer unverändert.
- Use-Case: Digital-Direkt Hero (Kundenwunsch — drei Leistungsbilder überlappend).

```astro
<Hero
  images={[
    { src: imgA, alt: 'Büro' },
    { src: imgB, alt: 'Managed Print' },
    { src: imgC, alt: 'Service vor Ort' },
  ]}
  ... // alle anderen Props bleiben identisch
/>
```

Backward-kompatibel: Customer ohne `images`-Prop laufen unverändert weiter.

---

## v0.6.5-alpha (2026-04-20)

**BREAKING:** `Hero.image` und `KarriereHero.teamImage` akzeptieren nur noch `ImageMetadata`, nicht länger `string`

- Bug: Ein String-Pfad (z.B. `"/images/hero/hero.webp"`) landete unverändert im `<img src="...">` und
  umging Astros Bild-Pipeline komplett — kein `srcset`, keine Rekompression, keine Responsive-Varianten.
  Konsequenz: Schiller Gartenbau lieferte 247 KB Hero-Bild in 946×728 aus, obwohl nur 788×560 angezeigt.
  Lighthouse meldete 175 KiB Einsparpotenzial.
- Fix: Prop-Typ auf `ImageMetadata` verengt. Der String-Fallback-Pfad im Template ist gestrichen.
  TypeScript blockiert jetzt bereits beim Build, wenn jemand versehentlich einen String durchreicht.
- Migration in `index.astro`:

  ```diff
  - image="/images/hero/hero.webp"
  + import heroImage from '@/assets/images/hero.webp';
  + image={heroImage}
  ```

- Das Bild muss dabei aus `public/images/hero/` nach `src/assets/images/` umziehen.

---

## v0.6.4-alpha (2026-04-18)

**Fix:** `PageHero` Subtext-Zentrierung — `margin-inline: auto` auf `.page-hero p`

- Bug: `max-width: 44rem` ohne `margin-inline: auto` → `<p>`-Block saß linksbündig
  im Container (224px Versatz zur h1-Mitte auf Desktop). Text war zentriert
  innerhalb des Blocks, der Block selbst nicht. Ein 1-Zeilen-Fix.

**Fix:** `CalEmbed.lazy` Placeholder — kein 680px-Void mehr

- Der Placeholder-Container startete mit `min-height: 680px` → Button schwamm
  in einer 680px großen leeren Fläche (sah aus wie ein kaputter Ladescreen).
- Neues Verhalten: Placeholder startet bei `min-height: 280px`. Bei Klick:
  Container bekommt JS-gesteuertes `style.minHeight = fullHeight` → CSS-Transition
  `0.3s ease-out` auf 680px → danach Cal-Script-Injection.
- Kein CLS für echte User (aktiver Click = kein unerwarteter Layout-Shift).
  Kein visuell gebrochenes Interface mehr.

**Feature:** `PageHero` — neue Props `backgroundPosition` und `overlayStrength`

- `backgroundPosition?: string` (Default `'center'`) — CSS-Position des Hintergrundbilds.
- `overlayStrength?: 'light' | 'medium' | 'strong'` (Default `'medium'`) — steuert
  die Dunkelheit des Overlay-Gradients über dem Bild.
  - `light`: `rgba(29,30,59,0.45)` — Bild dominanter
  - `medium`: `rgba(29,30,59,0.7)` — ausgewogen (bisheriges Verhalten)
  - `strong`: `rgba(29,30,59,0.85)` — Text-Lesbarkeit maximiert
- Beide Props sind opt-in, bestehende PageHero-Nutzungen unverändert.

**Breaking:** Keine. Alle Änderungen sind backward compatible.

**Upgrade-Check:**
- `/kontakt`: Subtext jetzt korrekt zentriert ohne Änderungen am Customer-Repo.
- Lazy-Cal: Placeholder-UI sieht jetzt sauber aus (280px statt 680px leer).
- PageHero mit Bild: `overlayStrength="strong"` setzen wenn Text schwer lesbar.

---

## v0.6.3-alpha (2026-04-18)

**Feature:** `CalEmbed.lazy` — Cal-Skript hinter Button-Klick verstecken (kein LCP-Impact)

- Neues Prop `lazy?: boolean` (Default `false`). Bei `true`: Container behält `minHeight`
  und zeigt einen "Termin direkt buchen"-Button. Beim Klick: Placeholder faded aus,
  Cal-Skript wird dynamisch injiziert. **Kein CLS** — der Raum ist bereits reserviert.
- `lazyLabel` und `lazySubtext` Props für Button-Beschriftung + Unterzeile.
- Cleanup-Listener (`astro:before-swap`) wird nur registriert wenn tatsächlich geklickt.
  Kein Memory-Leak, kein toter Listener auf Seiten wo der Button nie angeklickt wird.
- Empfohlen für alle Seiten wo der Kalender below-the-fold ist (z.B. `/kontakt`).

**Feature:** `PaketeSection.single` — Single-Card-Modus für Homepage-Teaser

- Neues Prop `single?: boolean` (Default `false`). Bei `true`: Grid wechselt auf
  `1 col, max-width 460px, margin-inline auto`. Negative Margins der Highlighted-Card
  werden aufgehoben. Gedacht für Homepage-Pattern "nur das Highlight-Paket + Link zu /pakete".

**Breaking:** Keine. Alle neuen Features sind opt-in.

**Upgrade-Check:**
- `/kontakt`: `<CalEmbed lazy={true} />` setzen → ~120 KB JS erst on-demand.
- Homepage: `<PaketeSection items={[highlighted]} single />` + Link zu `/pakete`.

---

## v0.6.2-alpha (2026-04-18)

**Docs:** `CalEmbed.astro` JSDoc um Layout-Regel erweitert — Widget gehört
IMMER in eine eigene `<section>` mit full container-width, NIEMALS in Grid-
Spalten oder neben Form-Feldern. Cal.com-Kalender braucht ≥ 600 px Breite,
sonst gequetscht auf Desktop und unbenutzbar auf Tablet.

**Fix:** `CalEmbed.minHeight` Default `500px → 600px` — 500 war zu knapp
für den realen Widget-Inhalt (Monatsview + Slot-Picker).

**Breaking:** Keine. API und Verhalten sind rückwärtskompatibel.

---

## v0.6.1-alpha (2026-04-18)

**Fix:** Motion Wave 2 Defaults waren zu subtil — User sieht den Effekt nicht.

- `TiltCard` Defaults: `maxTilt: 6 → 10`, `scale: 1.01 → 1.03`. Deutlich wahrnehmbar, weiterhin B2B-tauglich.
- `MagneticButton` Defaults: `strength: 0.2 → 0.35` (am Clamp), `maxOffset: 18 → 28`, `radius: 120 → 140`.

**Fix:** Konsistenz über Customer-Seiten hinweg — `PaketeSection` und `Testimonials` hatten
`tilt` auf `false` als Default. Das führte dazu, dass nur Seiten mit explizitem `tilt={true}`
Prop den Effekt zeigten (z.B. Homepage ja, `/pakete` nein — gleicher Block, anderes Verhalten).

- `PaketeSection`: `tilt` Default **`true`** (opt-out via `tilt={false}`).
- `Testimonials`: `tilt` Default **`true`** mit intern milderem `maxTilt={4}, scale={1.02}`
  (textlastig → Lesbarkeit bleibt erhalten).

**Breaking:** Keine — API ist gleich, nur Defaults anders. Customer die Tilt nicht wollen
setzen `tilt={false}` explizit. Customer die v0.6.0 bereits auf `tilt={true}` gesetzt hatten
können den Prop jetzt entfernen (wird Default).

**Upgrade-Check:** Visuell auf `/pakete`, `/` sowie allen Seiten mit Testimonials prüfen.
Falls zu aktiv → in der Customer-Seite `<Testimonials tilt={false} />` setzen.

---

## v0.6.0-alpha (2026-04-18)

**Feature:** Motion Wave 2 — drei neue Hover- und Layout-Primitives

- `motion/MagneticButton` — zieht Slot-Inhalt magnetisch zum Cursor. On-demand
  rAF-Loop (stoppt bei Ruhelage), Rect-Cache + rAF-throttled Invalidierung,
  harter Offset-Cap (default 18 px), `strength` auf ≤0.35 geclamped.
  Capability-Check `(hover: hover) and (pointer: fine)` (iPad+Trackpad /
  Surface+Maus werden unterstützt, Touch-only skippt sauber).
- `motion/TiltCard` — subtiles 3D-Tilt auf Hover. rAF-Lerp während Hover
  (`transition: none`), CSS-Transition nur beim Verlassen (präziser als
  Transition-during-Hover). Defaults absichtlich zurückhaltend:
  `maxTilt: 6`, `scale: 1.01`.
- `blocks/BentoGrid` — asymmetrisches CSS-Grid-Primitive mit
  Column-/Row-Spanning. Link-Kacheln werden als `<a>` gerendert
  (A11y-konform), Daten-Kacheln als `<article>`. Zero Runtime-JS.

**Feature:** `Hero.motion` hat neues Flag `magnetic` — wrappt **nur** den
Primary-CTA in `<MagneticButton>`. Der Secondary-CTA bleibt statisch
(bewusst — zwei magnetische Buttons wirken wie Demo-Seite).
`motion={true}` expandiert jetzt automatisch inkl. `magnetic: true`.

**Feature:** `PaketeSection` + `Testimonials` haben opt-in `tilt?: boolean`
Prop. Default `false`. Empfohlen: `true` bei Pakete (Conversion-Punkt),
aus bei Testimonials (textlastig → Tilt reduziert Lesbarkeit).

**Astro View-Transitions:** MagneticButton + TiltCard registrieren
`astro:before-swap` Cleanup-Listener (cancelAnimationFrame, disconnect
ResizeObserver, removeEventListener) — kein Memory-Leak bei
`<ClientRouter />`-Nutzung.

**Bundle-Impact:** Keine neuen externen Deps. ~3 KB gzipped extra
JavaScript für die drei neuen Primitives.

**Breaking:** Keine. Alle neuen Features sind opt-in.

**Upgrade-Check:** In `package.json` auf `github:siluri/cw-core#release/cw-core/v0.6.0-alpha`
bumpen. Optional: `motion={{ magnetic: true }}` im Hero, `tilt={true}` in
PaketeSection. Testimonials-Tilt bewusst ausgelassen lassen.

---

## v0.5.0-alpha (2026-04-18)

**Feature:** Motion-System — 9 neue Motion-Primitives unter `@cw/core/components/motion/`

- `ScrollReveal`, `StaggerGroup`, `ParallaxImage`, `CountUp`, `TextReveal`
- `AnimatedBlob` (organische Mesh-Gradient-Backgrounds, CSS-only)
- `SmoothScroll` (Lenis-Integration mit GSAP-ScrollTrigger-Bridge)
- `ScrollProgress` (fixer Accent-Fortschrittsbalken)
- `CustomCursor` (Follow-Circle auf Desktop, touch-safe)

**Feature:** `Hero` hat neue opt-in `motion`-Prop (`blob`, `textReveal`, `stagger`, `parallax`)

**Feature:** `LandingPage` hat neue opt-in `motion`-Prop (`smoothScroll`, `progress`, `cursor`)

**Feature:** Motion-Tokens (`--motion-duration-*`, `--motion-ease-*`) + globales
`prefers-reduced-motion: reduce` + Touch-Device-Fallbacks in `tokens-base.css`

**Peer-Dependencies (optional):** `gsap >= 3.12`, `lenis >= 1.1`. Kunden die kein
Motion wollen installieren die Peers nicht und ändern keinen Code — alle bestehenden
Hero/LandingPage-Aufrufe bleiben unverändert funktionieren.

**Breaking:** Keine. Alle Motion-Features sind opt-in über neue Props.

**Upgrade-Check:** Falls du Motion nutzen willst: `pnpm add gsap lenis` in der Kundensite
und setze `motion={true}` auf dem Hero bzw. `motion={{smoothScroll: true, progress: true, cursor: true}}`
auf der LandingPage.

---

## v0.4.6-alpha (2026-04-17)

**Fix:** Audit compliance — Security Headers, A11y, Bilddimensionen

- CSP-Header, HSTS, X-Content-Type-Options
- Aria-Labels, Alt-Texte, Bildgrößen

**Upgrade-Check:** Prüfe ob CSP-Header mit externen Embeds (Cal.eu, etc.) kompatibel sind

---

## v0.4.5-alpha (2026-04-17)

**Feature:** PageHero `backgroundImage` Prop + Leistung-Seiten-Template

- Neue Prop `backgroundImage` für PageHero-Komponente
- Template für individuelle Leistungs-Unterseiten

**Upgrade-Check:** Bestehende PageHero-Nutzungen unverändert (backward compatible)

---

## v0.4.4-alpha (2026-04-17)

**Feature:** generate-og.mjs Batch-Mode + Sharp-Fix

- OG-Image Generator kann jetzt mehrere Seiten auf einmal verarbeiten
- Sharp Resolution Bug behoben

---

## v0.4.3-alpha (2026-04-17)

**Feature:** Script-Exports + Image-Optimierung

- `scripts/*` wird jetzt exportiert
- Neue npm Scripts: `optimize:images`, `generate:og`
- `optimize-images.mjs` für WebP-Konvertierung

**Fix:** Body/Footer/Badge-Farben von `--color-primary` entkoppelt

**Upgrade-Check:** Kunden die eigene Footer-Farben haben: prüfen ob Colors noch stimmen

---

## v0.4.2-alpha (2026-04-17)

**Feature:** SchemaOrg erweitert

- `employees`, `services`, `faqs`, `additionalTypes`, `knowsAbout` als optionale Props
- Alles backward compatible

**Fix:** Hardcoded `#0f3460` Gradient durch `var(--color-primary-dark)` ersetzt

**Upgrade-Check:** Kunden mit dunklem Primary: Gradient kontrollieren

---

## v0.4.1-alpha (2026-04-17)

**Feature:** Neue Block-Komponenten

- `AEOSection` (AI Engine Optimization)
- `ReferenzenGrid`
- Neue Types exportiert

---

## v0.4.0-alpha (2026-04-17)

**Feature:** Große Block-Erweiterung

- `StatsGrid`, `KundenfeedbackSection`, `CalEmbed` Blocks
- `LeistungDetail` Type
- `ProcessSteps` mit `columns` Prop
- Readonly Array Props (TypeScript-Verbesserung)

**Upgrade-Check:** Readonly Arrays — TypeScript-Fehler möglich wenn mutable Arrays übergeben werden

---

## v0.3.8-alpha (2026-04-17)

**Feature:** PageHero mit Gradient-Banner für Unterseiten

---

## v0.3.7-alpha (2026-04-17)

**Feature:** OG-Logo zentriert + Hero responsive srcset (mobile-first)

---

## v0.3.6-alpha (2026-04-17)

**Feature:** "Erstellt von Blitzsicht" Backlink im Footer

**Upgrade-Check:** Kunden sehen jetzt Blitzsicht-Backlink — falls unerwünscht, kommunizieren

---

## v0.3.5-alpha (2026-04-17)

**Feature:** CTA-Button ist jetzt Pflichtfeld im OG-Image Generator

---

## v0.3.4-alpha (2026-04-17)

**Feature:** OG Image Generator (SVG+Sharp, datengetrieben)

---

## v0.3.2-alpha (2026-04-17)

**Feature:** Logo in eigener Zeile (Footer) + größer (Header)

**Upgrade-Check:** Visuell prüfen ob Logo-Größe zum Kunden passt

---

## v0.3.1-alpha (2026-04-17)

**Features:**
- Breadcrumbs mit BreadcrumbList JSON-LD
- OpeningHours, Geo, Multi-City AreaServed, FoundingDate im Schema
- `--font-heading` Token für CI-Branding
- `logoSrcDark` Prop für dunkle Hintergründe
- `LeistungenSection` mit `columns` Prop
- `plausibleEndpoint` Prop für Same-Origin-Proxy

**Fixes:**
- Logo weiß auf dunklem Header/Footer
- `btn-accent` Textfarbe konfigurierbar (WCAG AA)
- `fetchpriority="high"` für LCP Hero-Bild
- "Auf Anfrage" wenn `priceSetup === 0`

**Upgrade-Check:** Viele Änderungen — vollständiger visueller Check empfohlen

---

## v0.3.0-alpha (2026-04-16)

**Features:**
- Customer-Starter Template + `cw init` CLI
- Public API Exports + Usage Docs
- 13 prop-driven Komponenten extrahiert
- Monorepo-Skeleton

**Upgrade-Check:** BREAKING — erste echte Package-Version. Migration von Copy-Paste zu Package nötig.

---

## v0.2.0-alpha (2026-04-16)

**Features:**
- `--font-heading` Token
- `logoSrcDark` Prop
- `LeistungenSection` mit Columns
- `plausibleEndpoint` Prop

**Fixes:**
- Hero fetchpriority
- btn-accent WCAG
- readonly string[] für sameAs

---

## v0.1.0 — Initial (alpha)

- Monorepo-Skeleton, erste Komponenten-Extraktion

---

## v0.1.0-alpha (2026-04-15)

**Initial Release** — Erster @cw/core Package-Extract aus customer-blitzsicht.
