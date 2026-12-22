export interface TransitionSternFund {
  type: 'transition_stern';
  selektor: string;
  eigenschaft: string;
  wert: string;
  kontext: string | null;
}
export function bereinige(css: string): string;
export function teileSelektoren(liste: string): string[];
export function istUniversal(selektor: string): boolean;
export function findeTransitionAufStern(css: string): TransitionSternFund[];
export function verlinkteStylesheets(html: string): string[];
export function cssPfadImDist(href: string, base?: string): string | null;
