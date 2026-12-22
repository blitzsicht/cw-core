/** Beispielinhalte der Seite `selbsttest-baustein`. Kein Bezug zu einem Kunden. */
import type { SelbsttestErgebnis, SelbsttestFrage } from '@cw/core/components/blocks/Selbsttest.astro';

/** Erster Test: drei Fragen, Ergebnisse mit Knopf, Plausible-Ereignisse. */
export const fragen: SelbsttestFrage[] = [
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

export const ergebnisse: SelbsttestErgebnis[] = [
  { ab: 0, titel: 'Eine schlanke Seite reicht', text: 'Wer Sie sind, was Sie tun, wie man Sie erreicht. Mehr würde nur Pflege kosten.' },
  {
    ab: 2,
    titel: 'Eine Seite mit eigenen Leistungsseiten',
    text: 'Je Leistung eine Seite, dazu ein kurzer Weg zur Anfrage.',
    link: { href: '/kontakt/', text: 'Anfrage senden' },
  },
  {
    ab: 5,
    titel: 'Eine Seite mit Funktion',
    text: 'Buchung oder Bestellung gehört in die Seite, nicht hinter einen Link.',
    link: { href: '/pakete/', text: 'Pakete ansehen' },
  },
];

/** Zweiter Test auf derselben Seite: zwei Fragen, ohne Überschrift, ohne Knopf, ohne Ereignisse. */
export const fragenZwei: SelbsttestFrage[] = [
  {
    text: 'Wie viele Menschen pflegen Ihre Inhalte?',
    antworten: [
      { text: 'Eine Person', punkte: 0 },
      { text: 'Mehrere Personen', punkte: 1 },
    ],
  },
  {
    text: 'Wie wichtig ist Ihnen ein Blog?',
    antworten: [
      { text: 'Unwichtig', punkte: 0 },
      { text: 'Wichtig', punkte: 1 },
    ],
  },
];

export const ergebnisseZwei: SelbsttestErgebnis[] = [
  { ab: 0, titel: 'Ohne Blog starten', text: 'Sie können später ergänzen, was fehlt.' },
  { ab: 2, titel: 'Mit Blog planen', text: 'Dann lohnt sich ein fester Rhythmus für neue Beiträge.' },
];
