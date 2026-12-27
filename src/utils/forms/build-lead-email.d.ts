export interface BuildLeadEmailInput {
  /** z.B. 'Sachverständigenbüro Gottl Richter Gomeier' */
  siteName: string;
  /** z.B. 'noreply@blitzsicht.com' */
  fromAddress: string;
  leadName?: string;
  /** Darf beim Rückruf-Wunsch leer sein — dann führt der Knopf auf `tel:` statt `mailto:`. */
  leadEmail: string;
  leadCompany?: string;
  /** Studio-/Betriebsname (Wartelisten-Formular) */
  leadStudio?: string;
  leadPhone?: string;
  leadWebsite?: string;
  leadMessage?: string;
  /** Gewünschtes Rückruf-Zeitfenster (ContactForm formType="rueckruf"). */
  leadCallbackSlot?: string;
  /** Vorname oder Firma der empfohlenen Person (ContactForm formType="empfehlung"). */
  leadEmpfohlen?: string;
  /** gclid + utm_* (Ad-Herkunft) */
  leadAttribution?: Record<string, string>;
  /** Zusätzliche „Label: Wert“-Paare in der Lead-Mail (Reihenfolge bleibt) */
  extraFields?: Array<[string, string]>;
  /**
   * Zusatzfelder für das Zitat „Ursprüngliche Anfrage“ hinter dem Antwort-Knopf. Es geht an den
   * Kunden zurück, deshalb keine technischen Felder (z. B. Seitenpfad).
   */
  quoteFields?: Array<[string, string]>;
  /** Betreff der Lead-Mail (intern beim Customer) */
  subject: string;
}

export interface BuildLeadEmailOutput {
  /** RFC-5322 quoted From-Header inkl. Display-Name "Lead-Name via Customer" */
  fromHeader: string;
  subject: string;
  /** Branded HTML mit Blitzsicht-Header + Direkt-Antworten-Button */
  html: string;
  /** Plain-Text-Fallback */
  text: string;
}

export function buildLeadEmail(input: BuildLeadEmailInput): BuildLeadEmailOutput;
