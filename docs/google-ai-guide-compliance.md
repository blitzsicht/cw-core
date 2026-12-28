# Suchrichtlinien von Google und Bing: Stand und Umsetzung in cw-core

> **Zweck:** Was sagen Google und Bing zu KI-Antworten in der Suche, was davon setzt cw-core um, was bewusst nicht.
> **Stand:** 28.12.2026. Jede Aussage über Google und Bing ist an diesem Tag an der Originalseite gelesen, wörtliche Zitate
> stehen in Anführungszeichen auf Englisch. Vor dem nächsten Gebrauch das
> [Änderungsprotokoll](https://developers.google.com/search/updates) ([RSS](https://developers.google.com/search/updates/search_docs_updates.rss)) gegenlesen.

## Kurzfassung

- Für KI-Antworten gelten dieselben Grundlagen wie für die Suche. Google nennt AEO und GEO „still SEO“.
- Zusatzdateien wie llms.txt, besondere Auszeichnung oder zerlegte Texte bringen in Google nichts.
- Was zählt: eigene, nützliche Inhalte, eine Seite, die sich lesen und indexieren lässt, und Angaben, die stimmen.
- Weder Google noch Bing garantieren eine Nennung. Das sagen wir auch Kunden nie zu.

## Google

| Thema | Was gilt | Quelle |
|---|---|---|
| Leitfaden zu KI-Funktionen | Zuletzt geändert am 02.12.2026. Die frühere Seite „AI features and your website“ leitet seitdem dorthin. | [Leitfaden](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) |
| Voraussetzung | Eine Seite muss indexiert und mit Textauszug zeigbar sein, und die Website muss in der Search Console für die KI-Funktionen eingeschlossen sein. | Leitfaden, „Search technical requirements“ |
| Eigene Inhalte | „unique, compelling, and useful“ wirkt langfristig mehr als jeder andere Rat im Leitfaden. | Leitfaden, „non-commodity content“ |
| Seiten für jede Suchvariante | Verstößt gegen die Spam-Richtlinien, wenn sie vor allem Rankings oder KI-Antworten beeinflussen sollen („scaled content abuse“). | Leitfaden, [Spam-Richtlinien](https://developers.google.com/search/docs/essentials/spam-policies) |
| Türseiten | „Doorway abuse“ umfasst Seiten für einzelne Regionen oder Städte, die auf eine Seite führen, und Seiten, die einander wesentlich gleichen. | Spam-Richtlinien |
| llms.txt | „Google Search ignores them“: weder Nutzen noch Schaden. | Leitfaden, „Mythbusting“ |
| Strukturierte Daten | Für KI-Antworten nicht nötig, „no special schema.org markup you need to add“. Sinnvoll bleiben sie für Rich Results. | Leitfaden, „Mythbusting“ |
| Unternehmenstyp | „Use the most specific LocalBusiness sub-type possible“. | [LocalBusiness](https://developers.google.com/search/docs/appearance/structured-data/local-business) |
| FAQ-Auszeichnung | Rich Results für FAQ zeigt Google seit dem 07.05.2026 nicht mehr. | Änderungsprotokoll, 08.05. und 15.06.2026 |
| `<lastmod>` | Google nutzt das Feld, wenn es „consistently and verifiably […] accurate“ ist. Eine Uhrzeit braucht eine Zeitzone (Protokoll 07.12.2026), ein reines Datum bleibt erlaubt. Ein neues Copyright-Jahr ist keine Änderung. | [Sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) |

### Schalter und Messung in der Search Console

- **Schalter „Search generative AI“** (Einstellungen der Property, weltweit seit 31.08.2026): Standard ist „Include“, bei einer
  Property mit übergeordneter Property „Inherit control from parent“. „Exclude“ nimmt die Website aus KI-Übersichten, KI-Modus
  und den KI-Funktionen in Discover heraus. Der Schalter ist kein Ranking-Signal und regelt nicht das Training von Modellen.
  [Hilfeseite](https://support.google.com/webmasters/answer/16908024)
- **KI-Bericht** (seit 01.12.2026): Klicks und durchschnittliche CTR zusätzlich zu den Impressionen. Themengruppen („AI query groups“)
  und der Anteil an den Impressionen kommen schrittweise.
  [Ankündigung](https://developers.google.com/search/blog/2026/12/search-generative-ai-insights)
- **API** (seit 09.12.2026): Der Parameter `scope` mit dem Wert `generativeAi` liefert in der Search Analytics API Klicks,
  Impressionen und CTR der KI-Funktionen, zurück bis 18.05.2026. Keine Position, keine Aufteilung nach Suchanfragen.
  [Ankündigung](https://developers.google.com/search/blog/2026/12/search-console-api-ai-platforms)

## Bing und Copilot

Quelle: [Bing Webmaster Guidelines](https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a), nur mit JavaScript lesbar.

- Bing nennt GEO ausdrücklich: Es geht um die Eignung von Inhalten als Beleg in KI-Antworten. Die Grundlagen der Suche gelten dafür weiter.
- Keine Zusage: „SEO does not guarantee rankings or traffic, and GEO does not guarantee grounding or citations in AI experiences“.
- Änderungen meldet man über IndexNow, wenn Seiten hinzukommen, sich ändern oder wegfallen. Ein richtiges `<lastmod>` hilft Bing zusätzlich.
- Strukturierte Daten „may support clearer grounding“, garantieren aber keine Sichtbarkeit und müssen zum sichtbaren Inhalt passen.
- Doppelte Inhalte unter mehreren Adressen schwächen die Zuordnung. Text, der KI-Systeme steuern soll, kann zum Ausschluss führen.

## Was cw-core macht

| Baustein | Wozu | Fundstelle |
|---|---|---|
| Ortsseiten-Schutz | Warnt ab drei fast gleichen Seiten (Orte, Varianten) | `checkSchwesterseiten`, `schwesterseiten-check.js` |
| Änderungsdatum je Seite | `<lastmod>` stimmt oder fehlt, mit Uhrzeit und Zeitzone | [sitemap-lastmod.md](./sitemap-lastmod.md) |
| Unternehmenstyp | `LocalBusiness` plus der genaue Typ, den die Seite nennt. `ProfessionalService` ist nicht mehr Vorgabe, schema.org führt ihn als veraltet | `SchemaOrg.astro`, `src/schema/local-business.ts` |
| `nofollow` im Footer | Der Agentur-Link auf jeder Kundenseite vererbt keine Wertung | `Footer.astro` |
| IndexNow | Meldet die Adressen der Sitemap beim Produktions-Build an Bing und die übrigen Teilnehmer | [bing-indexnow.md](./bing-indexnow.md) |
| Bausteine für eigene Inhalte | `AnswerBlock`, `CaseStudyBlock`, `BehindTheJob`, `PriceTransparency`, `LocalProofMap`, `FAQHonest`, `RecentlyUpdated`, `CTAPrimary` | [non-commodity-content-guide.md](./non-commodity-content-guide.md) |
| Prüfungen im Build | JSON-LD, Meta-Längen, Überschriften, Alt-Texte: standardmäßig Warnungen, je Prüfung auf Abbruch stellbar | `ai-discovery`, `quality-checks` |

## Was cw-core nicht macht

### llms.txt wird erzeugt, ist aber kein Hebel für Sichtbarkeit

`ai-discovery` schreibt bei jedem Build `/llms.txt` und `/llms-full.txt`. Google wertet die Dateien nicht aus, die Bing-Richtlinien
nennen sie nicht. Sie bleiben, weil sie nichts kosten und einzelne Agenten sie lesen können. In Angeboten, Berichten und
Kundentexten stehen sie nicht als Maßnahme für Suche oder KI-Antworten.

### Keine eigene Auszeichnung für KI

`aiOptimized`, `@type: AIContent`, `aiKeywords` und Ähnliches gibt es im Output nicht. Google braucht keine besondere Auszeichnung.

### Keine künstlichen FAQ

Fragen kommen vom Betrieb und seinen Kunden. FAQ-Auszeichnung ist weder ein Weg zu Rich Results (eingestellt) noch einer in
KI-Antworten. `FAQHonest` lässt Antworten unter `minAnswerChars` (Vorgabe 150 Zeichen) aus dem Schema weg.

### Keine Ortsseiten aus einer Vorlage

Eine Seite je Ort braucht eigenen Inhalt zum Ort: ausgeführte Arbeiten, Ansprechpartner, Bilder, Besonderheiten. Fehlt der, gehört
der Ort als Absatz auf die Leistungsseite. Der Ortsseiten-Schutz meldet Serien, bei denen im Mittel mindestens 35 % der
Fünf-Wort-Folgen gleich sind.

### Keine Zusage von Nennungen

Weder „AI-ready“ noch „GEO-optimiert“ als Werbeaussage. Messbar ist der KI-Bericht der Search Console, zusagen lässt sich nichts.

## Studien Dritter

Hinweise, keine Regeln von Google oder Bing. Zahlen am 28.12.2026 an den Originalseiten gelesen.

| Quelle | Datum | Aussage |
|---|---|---|
| [SISTRIX, AI Overviews in Germany](https://www.sistrix.com/blog/ai-overviews-in-germany/) | 25.02.2026 | Mit KI-Übersicht fällt die Klickrate auf Position 1 in Deutschland von 27 % auf 11 % |
| [Zyppy, AI Citation Ranking Factors](https://signal.zyppy.com/p/ai-citation-ranking-factors) | 07.05.2026 | Auswertung von 54 Quellen: Erreichbarkeit der Seite vorn (9,5), llms.txt zuletzt (2). Zusammenhänge, keine Ursachen |
| [Ahrefs, AI Overview Citations](https://ahrefs.com/blog/ai-overview-citations-top-10/) | 2026 | 38 % der Nennungen in KI-Übersichten stammen aus den ersten zehn Ergebnissen |

## Verwandte Dokumentation

- [sitemap-lastmod.md](./sitemap-lastmod.md): Änderungsdatum je Seite
- [non-commodity-content-guide.md](./non-commodity-content-guide.md): Bausteine für eigene Inhalte
- [bing-indexnow.md](./bing-indexnow.md): IndexNow einrichten
- [optional-features.md](./optional-features.md): weitere Funktionen

`cw-audit` prüft fertige Seiten auf dieselben Punkte (z. B. `aiCargoCultCheck`, `programmaticContentCheck`, `localBusinessSubtypeCheck`,
`bingIndexNowCheck`).
