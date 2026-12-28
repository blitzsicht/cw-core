export const STANDARD_DATEI: string;
export const VERFAHREN: number;
export const FLUECHTIGE_KLASSEN: Readonly<Record<string, string>>;

export interface Eintrag {
  pruefsumme: string;
  /** W3C-Datum mit Uhrzeit und Zeitzone, oder `null`, wenn kein belegtes Datum bekannt ist. */
  datum: string | null;
}
export interface Stand {
  verfahren: number;
  seiten: Record<string, Eintrag>;
}

export function seitentext(html: string): string | null;
export function pruefsumme(html: string): string | null;
export function seitenpfad(adresse: string): string;
export function istW3cDatum(wert: unknown): boolean;
export function alsW3c(zeit: Date): string;
export function leseStand(text: string): Stand;
export function schreibeStand(seiten: Record<string, Eintrag>): string;
export function messeSeiten(distDir: string): {
  sitemaps: number;
  seiten: Map<string, string>;
  ohneText: string[];
};
export function sitemapLastmod(o: {
  distDir: string;
  projekt?: string;
  datei?: string;
  jetzt?: Date;
}): { gesetzt: number; meldungen: { stufe: 'warn' | 'info'; text: string }[] };
