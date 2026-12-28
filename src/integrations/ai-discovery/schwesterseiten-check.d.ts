/** Zwei Schwesterseiten und der Anteil ihrer gemeinsamen Fünf-Wort-Folgen (0 bis 1). */
export interface SchwesterPaar {
  a: string;
  b: string;
  anteil: number;
}

/** Eine Gruppe fast gleicher Seiten. */
export interface SchwesterFund {
  /** Ordner der Gruppe, bei mehreren Ordnern mit `…` (`/leistungen/…/`). */
  ort: string;
  seiten: string[];
  /** Zahl der Ordner, über die sich die Gruppe verteilt. */
  serien: number;
  mittel: number;
  von: number;
  bis: number;
  spitze: SchwesterPaar;
}

export const SCHWELLE: number;
export const MIN_SEITEN: number;
export const MIN_WOERTER: number;

/** Fünf-Wort-Folgen des Textes in `<main>`; `null` ohne `<main>` oder mit zu wenig Text. */
export function wortfolgen(html: string): Set<string> | null;

export function pruefeSchwesterseiten(
  eingabe: { pfad: string; html: string }[],
  optionen?: { ausnahmen?: string[] },
): { geprueft: number; funde: SchwesterFund[] };

/** Zeilen für das Build-Log, die erste ist die Kopfzeile. */
export function meldung(fund: SchwesterFund): string[];
