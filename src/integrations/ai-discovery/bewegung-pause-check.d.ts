export const GRENZE_SEKUNDEN: number;
export const PAUSE_ATTRIBUTE: string[];

export interface Animation {
  dauer: number | null;
  /** `null`: Wiederholung unlesbar (Kurzschreibweise nur aus unaufgelöster Variable). */
  endlos: boolean | null;
  name: string;
}
export interface Subjekt {
  tag: string | null;
  klassen: string[];
  id: string | null;
  attribute: string[];
}
export interface EndlosRegel {
  selektor: string;
  subjekt: Subjekt;
  animation: Animation;
  kontext: string | null;
}
export interface BewegungFund {
  art: 'video' | 'animation';
  was: string;
  dauer: number | null;
  anzahl: number;
}
export interface VideoFund {
  src: string | null;
  quellen: string[];
  preload: string | null;
  autoplay: boolean;
  hero: boolean;
  controls: boolean;
  zeile: number;
}

export function bereinige(css: string): string;
export function eigeneEigenschaften(cssTexte: string[]): Map<string, string>;
export function loeseVariablen(wert: string, werte: Map<string, string>): string;
export function dauerSekunden(token: string): number | null;
export function animationenAusBlock(paare: Array<[string, string]>): Animation[];
export function subjektVon(selektor: string): Subjekt | null;
export function endlosRegeln(cssTexte: string[], grenze?: number): EndlosRegel[];
export function bewegungOhnePause(html: string, cssTexte: string[]): BewegungFund[];
export function videosAusHtml(html: string): VideoFund[];
export function lokaleStylesheets(html: string, seitenPfad?: string): string[];
export function nurReduziert(kopf: string): boolean;
