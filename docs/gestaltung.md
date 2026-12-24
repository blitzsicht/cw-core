# Gestaltung: Karte, Knopf, Abschnitt, Überfahren

Verbindlich für alle Bausteine in cw-core und alle Kundenseiten. Entscheidung des Operators vom 23.12.2026.

**Anlass:** Zwei Blöcke auf derselben Seite sahen verschieden aus, obwohl beide aus cw-core kamen. Jeder brachte eigene Rundungen,
Innenabstände, Titelgrößen und Reaktionen mit. H2 und Textbreite hielten, weil es dafür Token, Regel und Wächter gab. Dasselbe
gibt es jetzt für den Rest. Werte: `src/styles/gestaltung.css`, eingebunden über `tokens-base.css`.

## Was fest ist und was die Marke bestimmt

| Fest | Wert | Token |
|---|---|---|
| Kartentitel | 1,125rem | `--h3-size` |
| Unterabschnitt (H3 ohne Karte) | 1,5rem | `--h3-abschnitt-size` |
| Karte innen | 1,5rem | `--karte-innen` |
| Kartenrand | 1 px | – |
| Knopf | mindestens 48 px hoch, 0,75rem × 1,5rem, 1rem/700 | `--knopf-hoehe`, `--knopf-innen`, `--knopf-schrift` |
| Kopf des Abschnitts bis zum Inhalt | 2,5rem, zwischen H2 und Untertitel 0,75rem | `--kopf-abstand` |
| Abschnitt oben und unten | 48 px am Handy bis 80 px am Desktop, Variante `eng` halb so viel | `--abschnitt` |

| Marke, je Kunde im `@theme` oder `:root` | Standard | Token |
|---|---|---|
| Rundung von Karten und Bildern | 0,75rem | `--ecke` |
| Rundung von Knöpfen und Feldern | 0,5rem | `--knopf-ecke` |
| Randfarbe | 15 % der Textfarbe | `--linie` |
| Schatten beim Überfahren | weich, 10 % | `--hover-schatten` |
| Größe der Abschnitts-H2 | 28 bis 40 px, für alle Blöcke gleich | `--h2-size` |
| Farben, Schriften | – | `--color-*`, `--font-*` |

Wer ein festes Token überschreibt, bekommt einen Befund. In Inhaltsseiten (`ContentPage`, `RichContentBlocks`) bleibt die H3 bei
`--h3-size`, weil die H2 dort selbst nur 1,375 bis 1,5rem hat. `--section-padding` gibt es nicht mehr.

## Bausteine

```astro
<KartenRaster anzahl={2}>
  <Karte><h3>Beratung</h3><p>Wir kommen vorbei.</p></Karte>
  <Karte href="/ablauf"><h3>Ablauf</h3><p>So läuft es ab.</p></Karte>
</KartenRaster>
<Knopf href="/kontakt">Anfragen</Knopf>
```

- **Karte:** `ruhig` (Kasten, Standard), `bild` (Bild randlos oben), `linie` (nur eine Linie oben). Mit `href` ist die ganze Fläche
  anklickbar. `betont` hebt eine Karte hervor.
- **Knopf:** `primaer`, `sekundaer`, `chip`. Auf hellem Grund ist `sekundaer` gefüllt, auf dunklem steht er mit `aufDunkel` als Rand.
- **KartenRaster:** wählt die Spalten so, dass keine Karte allein in der letzten Reihe steht. 4 Karten stehen 2 + 2.
- **Überschrift mit betontem Wort:** `heading="Der Weg <b>zu uns</b>"` geht in allen Blöcken mit `heading`. Stärke über
  `--section-heading-weight` und `--section-heading-em-weight`.

Alle Varianten auf einer Seite: `examples/src/pages/gestaltung.astro`.

## Überfahren

Nur was anklickbar ist, reagiert: Rand in der Akzentfarbe und ein Schatten. Nichts bewegt sich. Die Regel steht hinter
`@media (hover: hover)`, weil ein Telefon den Zustand nach dem Antippen festhält. Der Druckpunkt beim Klicken bleibt.

## Breadcrumb

Ein Breadcrumb zeigt den Platz in der Struktur, nicht den Klickweg. Die Stufen kommen aus einem Seitenbaum (`utils/seitenpfad`):
Jede Seite nennt ihre Elternseite oder mit `eigenstaendig` den Grund, warum sie direkt unter der Startseite steht.

## Ausnahmen

Nur mit Grund am Element: `data-gestaltung="<grund>"`, für das Überfahren `data-hover="<grund>"`. In cw-core stehen sie in
`scripts/gestaltung-bestand.json`.

## Wächter

| Wächter | Prüft | Läuft in |
|---|---|---|
| `scripts/gestaltung-bausteine.mjs` | feste Maße in cw-core-Bausteinen | `pnpm test` |
| `tests/gestaltung/tokens.test.js` | Tokens und Rollenfarben kommen durch einen Tailwind-Build | `pnpm test` |
| `checks/gestaltung-regeln.spec.ts` | die gebaute Seite im Browser, samt Überfahren und Breadcrumb | `site-checks.yml` jedes Kunden, meldend; hart mit `.github/gestaltung-regeln-blocking` |
| `checks/flotte-gestaltung.mjs` | alle Live-Seiten | von Hand vor einem Release |
