export type ZaehlerIssueType = 'zaehler_ohne_besucheradresse' | 'zaehler_regel_abweichend' | 'zaehler_rueckfall_fehlt';

export interface ZaehlerIssue {
  type: ZaehlerIssueType;
  details: string;
}

export interface ZaehlerRegel {
  src: string;
  has: { type: string; key: string; value: string }[];
  transforms: { type: string; op: string; target: { key: string }; args: string }[];
  dest: string;
}

export const ZAEHLER_QUELLE: string;
export const ZAEHLER_ZIEL: string;
export function zaehlerRegel(): ZaehlerRegel;
export function checkZaehler(vercelJsonRaw: string): ZaehlerIssue[];
export function mitZaehlerRegel(raw: string): string;
