/** Beispielinhalte der Laborseiten `scroll-geschichte` und `selbsttest`. Kein Bezug zu einem Kunden. */
import type { Schritt } from '../components/ScrollGeschichte.astro';
import type { Ergebnis, Frage } from '../components/Selbsttest.astro';

export const schritte: Schritt[] = [
  {
    titel: 'Gespräch',
    text: 'Wir klären, wen die Seite erreichen soll und was danach passieren soll. Daraus entsteht eine Liste, keine Präsentation.',
    frage: 'Was sollte vorher feststehen?',
    antwort: 'Ein Ansprechpartner, der entscheiden darf. Alles andere lässt sich im Gespräch sortieren.',
  },
  {
    titel: 'Inhalte',
    text: 'Texte, Bilder und Leistungen kommen an einen Ort. Was fehlt, steht mit Namen und Termin daneben.',
    frage: 'Wer schreibt die Texte?',
    antwort: 'Beide Wege gehen: selbst liefern oder aus einem Gespräch schreiben lassen und freigeben.',
  },
  {
    titel: 'Entwurf',
    text: 'Der Entwurf läuft im Browser, nicht als Bild. So zeigt sich sofort, wie er sich auf dem Telefon verhält.',
    frage: 'Wie viele Runden gibt es?',
    antwort: 'So viele, wie echte Einwände kommen. Meist sind es zwei.',
  },
  {
    titel: 'Prüfung',
    text: 'Ladezeit, Bedienung mit der Tastatur und Kontraste werden gemessen, bevor jemand die Seite sieht.',
    frage: 'Was passiert bei einem Fehler?',
    antwort: 'Die Seite geht nicht online, bis der Befund behoben und erneut gemessen ist.',
  },
  {
    titel: 'Start',
    text: 'Die Adresse zeigt auf die neue Seite. Danach beginnt die Pflege, denn Inhalte veralten schneller als Technik.',
    frage: 'Und danach?',
    antwort: 'Ein kurzer Bericht im Monat: was gelesen wurde, was nicht, was als Nächstes sinnvoll ist.',
  },
];

export const fragen: Frage[] = [
  {
    text: 'Wie kommen neue Kunden heute zu Ihnen?',
    antworten: [
      { text: 'Fast nur über Empfehlungen', punkte: 0 },
      { text: 'Teils, teils', punkte: 1 },
      { text: 'Vor allem über die Suche', punkte: 2 },
    ],
  },
  {
    text: 'Wie oft ändern sich Ihre Inhalte?',
    antworten: [
      { text: 'Einmal im Jahr', punkte: 0 },
      { text: 'Alle paar Wochen', punkte: 1 },
      { text: 'Jede Woche', punkte: 2 },
    ],
  },
  {
    text: 'Was soll ein Besucher auf der Seite tun?',
    antworten: [
      { text: 'Adresse und Öffnungszeiten finden', punkte: 0 },
      { text: 'Eine Anfrage schicken', punkte: 1 },
      { text: 'Selbst buchen oder bestellen', punkte: 2 },
    ],
  },
];

export const ergebnisse: Ergebnis[] = [
  { ab: 0, titel: 'Eine schlanke Seite reicht', text: 'Wer Sie sind, was Sie tun, wie man Sie erreicht. Mehr würde nur Pflege kosten.' },
  { ab: 2, titel: 'Eine Seite mit eigenen Leistungsseiten', text: 'Je Leistung eine Seite, dazu ein kurzer Weg zur Anfrage.' },
  { ab: 5, titel: 'Eine Seite mit Funktion', text: 'Buchung oder Bestellung gehört in die Seite, nicht hinter einen Link.' },
];
