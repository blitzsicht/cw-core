export const MAX_JS_KB: number;
export const AUSNAHMEN: { name: string; muster: RegExp }[];

export interface JsTeil {
  quelle: string;
  gzipBytes: number;
}
export interface JsMessung {
  gzipBytes: number;
  teile: JsTeil[];
  ausgenommen: string[];
  fehlend: string[];
  extern: string[];
}

export function ausnahmeFuer(pfad: string): string | null;
export function gzipBytes(text: string): number;
export function statischeImporte(code: string): string[];
export function loesePfad(ziel: string, von: string): string | null;
export function seitenJs(html: string, lies: (pfad: string) => string | null, seitenPfad?: string): JsMessung;
export function ueberJsBudget(
  seiten: { seite: string; messung: JsMessung }[] | undefined,
  maxKb?: number,
): { seite: string; kb: number; groesste: JsTeil[] }[];
