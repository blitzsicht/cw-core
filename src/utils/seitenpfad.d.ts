export interface Seite {
  /** Text der Stufe. */
  titel: string;
  /** Adresse der Elternseite. */
  eltern?: string;
  /** Warum die Seite direkt unter der Startseite steht. Pflicht ohne `eltern`. */
  eigenstaendig?: string;
}
export type Seitenbaum = Record<string, Seite>;
export function pfadFuer(
  pfad: string,
  seitenbaum: Seitenbaum,
  optionen?: { start?: string },
): { items: { label: string; href?: string }[]; ausSeitenbaum: boolean; eigenstaendig?: string };
