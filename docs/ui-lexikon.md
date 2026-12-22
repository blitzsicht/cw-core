# UI/UX-Lexikon

Vom Gefühl zum Fachwort und vom Fachwort zum Bestand. Wer „das Menü wächst aus dem Knopf heraus“ sagt, findet hier
`origin-aware`, ob cw-core das kann und wann es passt.

Stand: 22.12.2026, `release/cw-core` fc81eeef.

## Regeln

- **Nichts auf Vorrat bauen.** Ein Effekt entsteht, wenn eine Seite ihn braucht, mit eigenem Issue.
- **Eine Bewegungsschicht:** CSS plus `src/scripts/motion-runtime.ts`. Keine zweite Animationsbibliothek.
- **Jede Bewegung** hat einen Endzustand unter `prefers-reduced-motion`, ist per Tastatur erreichbar und lässt sich
  anhalten, wenn sie länger als 5 s von selbst läuft (WCAG 2.2.2).
- **Marken:**
  - ✓ Baustein vorhanden, Datei genannt
  - ~ verwandt, aber nicht dasselbe
  - ✗ am Stand oben nicht vorhanden (in `src/` gesucht und die naheliegende Stelle gelesen)
  - ? nicht geprüft
- **KB** stehen nur dort, wo gemessen wurde: `motion-runtime.ts` 1,1 KB gzip, `lenis` 7,0 KB (nur `SmoothScroll`),
  Messung 21.12.2026. Für nicht gebaute Effekte gibt es keine Zahl.

## Die 20 Effekte aus den zwei Reels

„Einordnung“ ist eine Empfehlung: **Website** = kann auf einer Kundenseite eine Aufgabe erfüllen, **App** = setzt
eine Oberfläche voraus, die unsere Seiten nicht haben, **Zier** = Schmuck ohne Aufgabe.

### Formulare, Knöpfe, Navigation

| Name | Was passiert | Wann sinnvoll · wann nicht | Stand in cw-core | Reduced Motion · Tastatur | Einordnung |
|---|---|---|---|---|---|
| button to progress | Der Knopf wird beim Absenden zum Fortschritt | Formulare mit Wartezeit · nicht bei Antwort unter 0,3 s | ~ `src/components/forms/ContactForm.astro` sperrt den Knopf nur | Text „Wird gesendet“ statt Balken · `aria-busy` | Website |
| checkmark draw | Haken zeichnet sich nach Erfolg | Bestätigung nach Formular · nicht bei jeder Kleinigkeit | ✗ | Haken sofort fertig · Erfolg auch als Text | Website |
| hold to confirm | Knopf gedrückt halten, Füllung läuft | Endgültiges wie Löschen · nie zum Absenden einer Anfrage | ✗ | Bestätigungsdialog als Ersatz · Leertaste halten | App |
| toggle squash | Schalterknopf staucht sich beim Umlegen | Sofort wirksame Einstellung · nicht für Formularfelder mit Absenden | ✗ (kein Schalter im Bestand) | ohne Stauchen umlegen · `role="switch"` | App |
| origin-aware menu | Menü wächst aus seinem Auslöser | Dropdowns und Popover · nicht bei Modalfenstern | ✗ (`src/components/layout/Header.astro` hat nur den Burger) | nur einblenden · Escape schließt, Fokus zurück | Website, sobald es ein Dropdown gibt |
| tab pill glide | Markierung gleitet zum gewählten Reiter | 2 bis 5 Reiter · nicht bei umbrechender Reiterzeile | ~ `src/components/blocks/AddOnsSection.astro` hat Reiter ohne Gleiten | Markierung springt · Pfeiltasten | Website |
| search expand | Lupe klappt zum Suchfeld auf | Seiten mit Suche · ohne Suche sinnlos | ✗ | Feld sofort offen · Fokus ins Feld | App |
| magnetic button | Knopf zieht zum Mauszeiger | Genau eine Hauptaktion · nicht an jedem Knopf | ✓ `src/components/motion/MagneticButton.astro` | aus · Tastatur unberührt, nur Maus | Website, sparsam |

### Anzeige und Laden

| Name | Was passiert | Wann sinnvoll · wann nicht | Stand in cw-core | Reduced Motion · Tastatur | Einordnung |
|---|---|---|---|---|---|
| number odometer | Ziffern rollen einzeln auf den neuen Wert | Werte, die sich sichtbar ändern (Rechner) · nicht für feste Zahlen | ~ `src/components/motion/CountUp.astro` zählt nur hoch | Zahl wechselt direkt · Wert als Text lesbar | Website (Rechner) |
| skeleton handoff | Platzhalter geht weich in den Inhalt über | Nachgeladene Inhalte · nicht bei statischem HTML wie unserem | ✗ | ohne Schimmer · `aria-busy` | App |
| toast stack | Kurzmeldungen stapeln sich | Rückmeldungen ohne Seitenwechsel · nie für Fehler, die man lesen muss | ✗ | erscheinen ohne Flug · `role="status"` | App |
| text decode | Zeichen würfeln, bis der Text steht | Höchstens eine Überschrift bei Technikmarken · nie im Fließtext | ~ `src/components/motion/TextReveal.astro` blendet Wörter ein | Text sofort · Screenreader liest den fertigen Text | Zier |
| liquid heart | Herz füllt sich mit Flüssigkeit | Merken oder Gefällt-mir · ohne Merkliste sinnlos | ✗ | Herz sofort voll · `aria-pressed` | Zier |

### Ziehen, Wischen, Tiefe

| Name | Was passiert | Wann sinnvoll · wann nicht | Stand in cw-core | Reduced Motion · Tastatur | Einordnung |
|---|---|---|---|---|---|
| drag lift | Gezogenes Element hebt sich ab | Sortierbare Listen · ohne Sortieren sinnlos | ✗ | ohne Anheben · Verschieben per Tasten | App |
| swipe actions | Wischen legt Aktionen frei | Listen am Handy · nie als einziger Weg | ✗ | ohne Nachfedern · Knöpfe als Ersatz | App |
| delete collapse | Gelöschte Zeile fällt zusammen | Listen mit Löschen · ohne Liste sinnlos | ✗ | Zeile verschwindet direkt · Fokus auf Nachbarn | App |
| velocity tilt | Element neigt sich nach Zieh-Tempo | Ziehbare Karten · nicht für ruhende Karten | ~ `src/components/motion/TiltCard.astro` neigt nach Zeigerposition | keine Neigung · nur Zeigergeräte | Zier |
| carousel depth | Seitliche Karten liegen kleiner dahinter | Bildstrecke mit 3 bis 7 Motiven · nie für Pflichtinformationen | ✗ (`src/components/blocks/Testimonials.astro` ist ein Laufband) | flache Reihe · Pfeiltasten | Zier |
| avatar fan-out | Gestapelte Köpfe fächern auf | Team oder Teilnehmer auf wenig Platz · nicht bei Platz für alle | ✗ (`src/components/blocks/TeamGrid.astro` zeigt alle) | ohne Fächern sichtbar · öffnet auch bei Fokus | Zier |
| dark mode wipe | Neues Farbschema wischt über die Seite | Seiten mit Dunkelmodus · wir haben keinen | ✗ | Schema wechselt direkt · Schalter mit Namen | App |

## Weitere Bewegungsbegriffe

Zum Nachschlagen beim Beschreiben. Die Spalte „Sag es so“ ist die Alltagsbeschreibung.

| Begriff | Sag es so |
|---|---|
| fade in / fade out | taucht auf, verblasst |
| slide in | kommt von der Seite rein |
| scale in | wächst beim Erscheinen |
| pop in | ploppt mit kleinem Überschwinger auf |
| reveal | wird freigelegt, wie hinter einem Vorhang |
| stagger | kommen nacheinander, wie eine Kaskade |
| orchestration | mehrere Bewegungen wirken wie eine |
| crossfade | eins blendet ins andere über |
| morph | eine Form wird zur anderen |
| shared element transition | das Vorschaubild wird zur großen Karte |
| continuity transition | man verliert beim Wechsel die Orientierung nicht |
| layout animation | Elemente rücken weich an den neuen Platz |
| accordion / collapse | klappt auf und zu |
| direction-aware transition | vor geht nach links, zurück nach rechts |
| view transition | der Browser überblendet zwischen zwei Seiten |
| page transition | Übergang beim Seitenwechsel |
| scroll reveal | erscheint beim Runterscrollen |
| scroll-driven animation | läuft genau so weit, wie man scrollt |
| parallax | Hintergrund scrollt langsamer |
| transform origin | der Punkt, aus dem etwas wächst oder um den es dreht |
| origin-aware animation | das Menü wächst aus dem Knopf heraus |
| 3D tilt / flip | kippt oder wendet sich räumlich |
| press feedback | drückt sich beim Klicken leicht ein |
| hover effect | reagiert beim Drüberfahren |
| drag to reorder | ziehen, die anderen machen Platz |
| swipe to dismiss | wegwischen |
| rubber-banding | gibt nach und schnalzt zurück |
| shake / wiggle | wackelt bei falscher Eingabe |
| ripple | Kreis breitet sich vom Tipp aus |
| ease-out | startet schnell, landet weich (Standard für Oberflächen) |
| ease-in | startet träge (wirkt zäh, meiden) |
| ease-in-out | weich los und weich an |
| spring | federt wie mit Gewicht |
| interruptible animation | lässt sich mitten in der Bewegung umlenken |
| anticipation | holt kurz aus |
| follow-through | schwingt nach |
| squash & stretch | staucht und streckt sich |
| line drawing | Linie zeichnet sich selbst |
| clip-path / mask | wird durch eine Form beschnitten, hart oder weich |
| before / after slider | Schieber zwischen Vorher und Nachher |
| marquee | Laufband |
| pulse | pocht dezent |
| float | schwebt auf und ab |
| idle animation | bewegt sich, während nichts passiert |
| skeleton / shimmer | graue Platzhalter mit Glanz beim Laden |
| number ticker | Zahl läuft hoch |
| tabular numbers | Ziffern gleich breit, nichts zappelt |
| typewriter | Text tippt sich |
| jank | es ruckelt |
| layout thrashing | Skript misst und schreibt im Wechsel, es ruckelt |

Faustregel: Je öfter jemand eine Bewegung sieht, desto kürzer und leiser muss sie sein. Animiert werden `transform`
und `opacity`, nicht Höhe, Breite oder Position.

## Komponenten

| Name | Bedeutung | Stand |
|---|---|---|
| accordion | aufklappbare Fragen | ✓ `src/components/blocks/FAQHonest.astro` |
| breadcrumbs | Pfad zur aktuellen Seite | ✓ `src/components/blocks/Breadcrumbs.astro` |
| table of contents | Sprungliste der Abschnitte | ✓ `src/components/blocks/PageTOC.astro` |
| sticky CTA | Knopf, der beim Scrollen bleibt | ✓ `src/components/blocks/StickyMobileCTA.astro` |
| toast | kurze Meldung, verschwindet selbst | ✗ |
| drawer / sheet | Fläche, die vom Rand hereinfährt | ? |
| modal / dialog | Fenster, das den Rest sperrt | ? |
| popover | kleine Fläche am Auslöser, schließt beim Klick daneben | ? |
| tooltip | Hinweis beim Drüberfahren oder Fokus | ? |
| combobox | Auswahlfeld zum Tippen und Filtern | ? |
| command palette | Suchfenster für Befehle per Tastenkürzel | ? |
| segmented control | zwei bis vier Optionen als eine Leiste | ? |
| stepper | Schrittanzeige in mehrstufigen Abläufen | ~ `src/components/blocks/ProcessSteps.astro` zeigt Schritte ohne Fortschritt |
| empty state | was eine leere Liste sagt und anbietet | ? |

## Layouts

| Name | Bedeutung | Stand |
|---|---|---|
| bento grid | unterschiedlich große Kacheln in einem Raster | ✓ `src/components/blocks/BentoGrid.astro` |
| full bleed | Element über die ganze Fensterbreite | ✓ `src/components/motion/FullBleed.astro` |
| card grid | gleich große Karten | ✓ `src/components/blocks/LinkGrid.astro` |
| split screen | zwei Hälften, meist Text und Bild | ? |
| holy grail | Kopf, Fuß, Inhalt mit zwei Seitenspalten | ? |
| masonry | versetzte Kacheln ungleicher Höhe | ? |
| sticky sidebar | Seitenspalte, die stehen bleibt | ? |
| F- und Z-Muster | typische Blickwege auf Text- und Werbeseiten | Regel, kein Baustein |
| container queries | Baustein richtet sich nach seinem Platz, nicht nach dem Fenster | ? |

## Stilrichtungen

Die installierte Skill `ui-ux-pro-max` führt Stile, Paletten und Schriftpaare. Für Kunden gilt ihre Marke vor jedem
Katalog.

| Name | Erkennbar an |
|---|---|
| Swiss / International | strenges Raster, serifenlose Schrift, viel Weißraum |
| editorial | Magazinsatz, große Serifen, Spalten |
| minimalism | wenig Elemente, wenig Farbe |
| neo-brutalism | dicke Rahmen, harte Schatten, grelle Flächen |
| glassmorphism | milchige, halbtransparente Flächen |
| claymorphism | weiche, knetartige Formen |

## Paarungen

| Name | Bedeutung |
|---|---|
| Serif + Sans | Serifenschrift für Überschriften, serifenlose für Text |
| superfamily | eine Schriftfamilie mit beiden Varianten, passt ohne Probieren |
| type scale | feste Stufen der Schriftgrößen, etwa Faktor 1,25 oder 1,333 |
| 60-30-10 | 60 % Grundfarbe, 30 % Zweitfarbe, 10 % Akzent |
| komplementär | Farben gegenüber im Farbkreis, starker Kontrast |
| analog | Nachbarn im Farbkreis, ruhig |

## Regeln

| Name | Aussage |
|---|---|
| Nielsens Heuristiken | zehn Prüfpunkte, etwa sichtbarer Systemzustand und Rückgängig |
| Gestaltgesetze | Nähe und Ähnlichkeit lassen Dinge zusammengehören |
| Fitts | große, nahe Ziele trifft man schneller |
| Hick | mehr Auswahl, längere Entscheidung |
| Jakob | Besucher erwarten, was sie von anderen Seiten kennen |
| WCAG 2.2 | Regelwerk für Barrierefreiheit, Kontrast, Tastatur, Zielgröße |
| 8-px-Raster | Abstände als Vielfache von 8 |
| Zeilenlänge | 45 bis 75 Zeichen lesen sich gut |

## Schemata

| Name | Bedeutung | Stand |
|---|---|---|
| design tokens | benannte Farben, Abstände, Schriften | ✓ `src/styles/tokens-base.css` |
| DTCG | W3C-Gruppenformat für Tokens als JSON | ? |
| DESIGN.md | Markenregeln als Datei, die Agenten lesen | ? |
| JSON-LD (schema.org) | strukturierte Daten für Suchmaschinen | ✓ `docs/schema-org-namen.md` |
| component props | die Einstellungen eines Bausteins | ✓ je Datei unter `src/components/` |

## Nachschlagen außerhalb

- [component.gallery](https://component.gallery/components/): Komponenten mit ihren Alternativnamen.
- MIT-lizenzierte Vorlagen zum Nachbauen (React, nicht einbinden): `magicuidesign/magicui`,
  `ibelick/motion-primitives`, `codse/animata`.
- `DavidHDev/react-bits` hat keine Standardlizenz: vor jeder Übernahme lesen.

## Herkunft

Die Begriffe unter „Weitere Bewegungsbegriffe“ sind gekürzt und ins Deutsche übertragen aus
[`emilkowalski/skills`, `animation-vocabulary`](https://github.com/emilkowalski/skills) (Stand 82d613b2). Die übrigen
Tabellen sind eigene Zusammenstellung aus Fachwissen, ohne Einzelbeleg je Zeile.

```text
MIT License

Copyright (c) 2026 Emil Kowalski

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
