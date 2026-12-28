# Änderungsdatum in der Sitemap (`<lastmod>`)

Google wertet `<lastmod>` nur, wenn es nachweislich stimmt
([Build and submit a sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap),
gelesen am 28.12.2026). Es soll die letzte wesentliche Änderung zeigen: Haupttext, strukturierte Daten oder Links. Eine
neue Jahreszahl im Copyright zählt dort ausdrücklich nicht. Bing nennt genaue `lastmod`-Werte in seinen
[Webmaster Guidelines](https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a) als Hilfe, um Änderungen zu erkennen.

Das Build-Datum taugt deshalb nicht. Das git-Datum fehlt auf Vercel, weil dort nur ein flacher Klon liegt.

## So geht es

Im Kundenrepo liegt `src/data/sitemap-lastmod.json`. Sie hält je Seite aus der Sitemap eine Prüfsumme des Textes in
`<main>` und ein Datum mit Uhrzeit und Zeitzone.

| Beim Build | In der Sitemap |
|---|---|
| Text gleich | Datum aus der Datei |
| Text geändert oder Seite neu | kein `<lastmod>` für diese Seite, eine Warnung im Build-Log |
| `null` als Datum | kein `<lastmod>`, keine Warnung |
| Datei fehlt | nichts ändert sich |
| `<lastmod>` kommt schon aus `sitemap({ serialize })` | bleibt stehen; steht überall der Bautag, warnt der Build |

`sitemap()` muss in `astro.config` vor `aiDiscovery()` stehen, wie in der Vorlage.

## Anlegen und fortschreiben

```bash
pnpm build
node node_modules/@cw/core/scripts/sitemap-lastmod-fortschreiben.mjs
```

Danach die Datei einchecken, am besten im selben Commit wie die Textänderung.

- **Erster Lauf:** in einem vollen Klon. Das Datum kommt aus der git-Historie, wenn genau eine Datei unter `src/pages/` die
  Seite erzeugt. Commits mit `chore`, `ci`, `build`, `style`, `test` oder `refactor` zählen nicht. Der Befehl zeigt zu jedem
  Datum den Betreff des Commits. War das keine Textänderung (nur Links, nur Einbau eines Messpunkts), das Datum auf `null` setzen.
  Seiten aus dynamischen Routen bekommen `null` und ihr erstes Datum bei der nächsten Textänderung.
- **Danach:** Nur Seiten mit anderem Text und neue Seiten bekommen das Datum von jetzt.
- **`--datum-behalten`:** neue Prüfsummen, alte Daten. Für Tippfehler und für cw-core-Updates, die nur Wortlaut in Bausteinen ändern.
- **`--trockenlauf`:** zeigt die Änderungen, schreibt nichts.

Optionen von `aiDiscovery()`: `sitemapLastmod: false` schaltet ab, `sitemapLastmodDatei` nennt einen anderen Ort.

## Was nicht zählt

Skripte, Stile, Kommentare, Attribute (also auch gehashte Dateinamen) und Leerraum. Ein ausgetauschtes Bild ohne neuen Text
ändert das Datum deshalb nicht. Ebenso das Jahr einer Copyright-Zeile und die tagesabhängigen Stellen aus cw-core:
Bewertungszahlen, „Stand: heute“ im `InformationspflichtBlock`, „aktuell“ in `RecentlyUpdated`.

Gibt eine Kundenseite im `<main>` selbst etwas aus, das vom Tag oder von der Umgebung abhängt („heute geöffnet“), verlöre sie
ihr Datum beim nächsten Build. Dann das Element mit `data-lastmod-egal` kennzeichnen.
