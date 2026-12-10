# Containerbreite: Text läuft über die volle Inhaltsbreite des Containers

Seit v0.201.0. Entscheidung des Operators vom 10.12.2026 (Option 2): Inhalt im `.container` füllt dessen
Inhaltsbreite (bei 1440 px rund 1104 px). Das gilt auf allen Kundenseiten. Gemeint ist nicht „von Rand zu Rand“.
Zentrierte Blöcke (CTA-Band, Abschnittskopf) bleiben zentriert, nur ohne Breitengrenze. Bilder, Logos und Bildraster
behalten ihre Größe.

**Anlass:** Am 09.12. stand auf blitzsicht.com Fließtext in halber Breite; daraus entstand die Layout-Regel in v0.200.0.
Am 10.12. zeigte siluri zweimal dasselbe (customer-siluri#20, #26). Dort endete das CTA-Band auf 93 von 95 Seiten bei
672 von 1152 px (`.cta-inner { max-width: 42rem }`), und die Regel aus v0.200.0 hätte 70 % (48rem) durchgelassen.

## Was gilt

| Mittel | Wirkung | Standard |
|---|---|---|
| `--text-max` | Lesebreite für Text in allen Bausteinen | `none` |
| `--hero-title-max` | Breite der Hero-Titel (Hero, HeroVideo, KarriereHero) | `none` |
| `--lead-max` | Alias aus v0.200.0 für `.pt-intro` und `.fh-subheading`; fällt auf `--text-max` zurück | – |
| `data-zeilenlaenge="<grund>"` | bewusst schmale Stelle; die Layout-Regel `textbreite` lässt sie samt Inhalt aus | – |

Die Tokens setzt ein Kunde nur nach ausdrücklicher Entscheidung im `:root` seiner `tokens.css`. Eine Grenze, die genau
dem gesetzten Token entspricht, meldet die Regel nicht, weil sie eine Entscheidung ist und kein Versehen.

## Wächter

| Wächter | Was er sieht | Wo er läuft |
|---|---|---|
| `scripts/textbreite-bausteine.mjs` (+ `.test.mjs`) | jede feste `max-width` in `src/components`, `src/styles`, `src/templates` und `src/layouts`, die nicht unten als Ausnahme steht; Ausnahmen der Klasse `marker` brauchen ihren `data-zeilenlaenge` im Markup (ein Kommentar zählt nicht) | `pnpm test` (CI) |
| Layout-Regel `textbreite` in `checks/layout-regeln.mjs` | gerenderte Seiten: px-`max-width`, an der ein Element ansteht und schmaler bleibt als sein Elternelement | `site-checks.yml` jedes Kunden, meldend (`.github/layout-regeln-blocking` stellt hart) |
| `checks/flotte-textbreite.mjs` | live über alle Sites der Registry, mit eingespielter Änderung | von Hand vor einem Release |

## Inventar (Stand v0.201.0, Gegenprobe 10.12.2026)

### Umgestellt auf `var(--text-max, none)`

| Baustein | Stelle (bis v0.200.0) |
|---|---|
| AddOnsSection | `.section-subheading` 42rem |
| BewerbungsForm | `.email-fallback` 32rem (Text ohne Formular) |
| CTABlock | `.cta-inner` 42rem |
| CTAHeroBlock | `.cta-hero-content` 40rem, `.no-signet .cta-hero-content` 56rem, `.no-signet .cta-hero-sub` 48rem, `.cta-hero-sub` 32rem |
| EmpfehlungSection | `.empfehlung-intro`, `.empfehlung-praemie-box`, `.empfehlung-schritte`, je 40rem (`.empfehlung-share` bleibt schmal, siehe unten) |
| FAQ | `.faq-list` 48rem |
| GoogleBewertungen | `.gb-hinweis` 40rem |
| Hero | `.hero-sub` 52ch, `.hero--backdrop .hero-content` 40rem |
| HeroVideo | `.hero-sub` 56ch |
| KarriereHero | `.hero-sub` 52ch |
| KundenfeedbackSection | `.feedback-header`, `.feedback-note`, je 44rem |
| LinkGrid | `.link-grid-intro` 36rem |
| PageHero | `.page-hero p` 44rem |
| PainPoints | `.painpoints__subline` 640px, `.painpoints__proof` 640px, `.painpoints__lede` 720px |
| PriceList | `.pl-note` 40rem, `.pl-foot` 48rem |
| ProcessSteps | `.weg-text p` 36ch |
| ReferenzenGrid | `.referenzen-disclaimer p` 48rem |
| RiskReversal | `.riskrev__footnote` 44rem |
| StellenListe | `.stellen-list` 56rem, `.initiativ-box` 36rem |
| TeamGrid | `.team-grid-intro` 36rem |
| TechExcellence | `.tech-intro`, `.tech-footer`, je 48rem |
| Testimonials | `.pruefhinweis` 40rem |
| USPSection | `.usp-header .usp-sub` 44rem |
| Vorlage lokale-seite | `.intro` 48rem |
| FAQHonest, PriceTransparency | `var(--lead-max, 60ch)` → `var(--lead-max, var(--text-max, none))` |

### Hero-Titel auf `var(--hero-title-max, none)`

Hero `.hero-content .hero-title` 18ch, HeroVideo `h1` 18ch, KarriereHero `h1` 20ch.

### Containerbreite statt schmalem Container

| Baustein | Vorher | Jetzt |
|---|---|---|
| AEOSection | `.container.aeo-container` 48rem | `var(--text-max, var(--container-max, 72rem))` |
| RiskReversal | `.riskrev__container` 64rem | `var(--container-max, 72rem)` |
| PainPoints | `.painpoints__container` 1200px (breiter als der Container, fiel wegen des schmalen Texts nicht auf) | `calc(var(--container-max, 72rem) - 3rem)` = Inhaltsbreite des `.container` |
| InformationspflichtBlock | 48rem, zentriert, eigener Seitenrand (cw-core#82) | Breite des umgebenden Containers wie DatenschutzBlock |

### Bleibt fest (Ausnahmen in `scripts/textbreite-bausteine.mjs`)

| Klasse | Stellen | Grund |
|---|---|---|
| Seitencontainer | AddOnsSection `.addons-grid`, BentoGrid `.bento-grid`, PaketeSection `.pakete-grid` 72rem, PriceList `.pricelist` 72rem, BriefingForm 78rem, DesignPreviewBanner 72rem, alle `var(--container-max)` | Breite des Containers |
| Medien | CTAHeroBlock-Signets 300/320px, TrustBadges `.trust-banner` 48rem, VideoEmbed 56rem, Footer-Logo 200px | Bilder, Logos und Video behalten ihre Größe |
| Fußzeile | Footer `.footer-brand p` 28ch | Spalte im Fußzeilen-Raster, außerhalb von `<main>` |
| `marker` (mit `data-zeilenlaenge`) | BewerbungsForm `.form-wrap`, Vorbestellung `.vb` und das Teilen-Feld der EmpfehlungSection `.empfehlung-share` 40rem, linksbündig (`formular`), Kuechenliste `.kl` (`werkzeug`), DankePage `.danke-content` und RiskReversal mit einer Karte (`einzelkarte`), PaketeSection (`karten`), MapEmbed `.map-privacy` (`kartenhinweis`) | bewusst schmal, siehe Entscheidungsliste im PR |

Nicht auf Breiten geprüft wird die Prop `maxWidth` von Breadcrumbs. Sie ist ein Inline-Style, Standard
`var(--container-max)`, also Containerbreite.

## Gegenprobe (10.12.2026)

Gemessen an `examples/src/pages/textbreite.astro` bei 1440 px mit `reducedMotion: reduce`. Die Seite nutzt LandingPage;
ExampleLayout würde `<main>` bei 900 px deckeln.

| Stand | Befunde `textbreite` | Text breiter als der Container |
|---|---|---|
| v0.200.0 (54a7566c), Seite hineinkopiert | 38, jede der 22 Gruppen auf der Seite gemeldet | 0 |
| v0.200.0 + Änderung als CSS eingespielt (`flotte-textbreite.mjs`) | 0 | – |
| v0.201.0 (Branch, echter Build) | 0 | 0, nach der PainPoints-Korrektur; vorher 4 |

Statischer Wächter am Stand v0.200.0: 43 feste Grenzen ohne Ausnahme in 26 Dateien, 9 fehlende Marker. Auf v0.201.0: 0. Die
Markerprüfung suchte zuerst den Text irgendwo in der Datei; der erklärende CSS-Kommentar hielt sie grün, als das Attribut
an EmpfehlungSection fehlte. Seit derselben Fassung zählt nur das Markup, und der Test nimmt jedem der 9 Marker einzeln
das Attribut weg: Jedes Mal fehlt er.

Simulation und echter Build stimmen nur für die Selektoren des aktuellen Stands überein. Für Kunden auf älteren Versionen
ist der Flottenscan eine Näherung; die Spalte „Rest“ zeigt, was dort übrig bleibt.

## Flottenscan (10.12.2026)

`checks/flotte-textbreite.mjs --registry --fotos`, alle 19 Live-Sites, 1440 px, höchstens 60 Seiten je Site. Ergebnis und
Kontaktbögen liegen im Review-Ordner unter `containerbreite-2026-12-10-v3`.

| Messung | Wert |
|---|---|
| Befunde `textbreite` vorher | 2053 |
| davon aus cw-core-Bausteinen, fallen mit v0.201.0 weg | 761 |
| eigene Lesespalten der Kundenrepos, bleiben als Warnung | 1292, auf allen 19 Sites |
| längste Zeile nachher | Pflichtinformationen 176 Zeichen (12 Sites), FAQ 160 (3), sonst ≤ 150 |
| nicht geprüft | gowohnen.com ohne Sitemap: nur die Startseite |

Zwei Läufe hintereinander ergaben je Site dieselben Zahlen, bis auf eine Live-Site, deren Inhalt sich dazwischen
änderte (+2 vorher, Rest gleich). Der Augenschein an den Bögen brachte zwei Korrekturen: PainPoints zog Text auf 1200 px,
und das Teilen-Feld der Empfehlung lief über 1100 px. Beides ist behoben. Die Zeilenlänge misst das Skript je Textblock als
Inhaltsbreite geteilt durch die mittlere Zeichenbreite. Die erste Fassung mittelte über ganze Elemente und meldete
unmögliche 348 Zeichen.
