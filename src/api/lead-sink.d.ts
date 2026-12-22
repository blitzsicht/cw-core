export interface Lead {
  /** Customer-Slug für Message-Header (z.B. 'soleno'). */
  project: string;
  /** Anzeigename des Customers (gleich wie ContactHandlerConfig.fromName). */
  fromName: string;
  name?: string;
  /** Bei `kind: 'briefing-form'`, `'rueckruf'` und `'empfehlung'` darf email leer sein. */
  email: string;
  company?: string;
  /** Studio-/Betriebsname (Wartelisten-Formular). */
  studio?: string;
  phone?: string;
  website?: string;
  message?: string;
  /** Gewünschtes Rückruf-Zeitfenster (kind 'rueckruf'). */
  zeitfenster?: string;
  /** Vorname oder Firma der empfohlenen Person (kind 'empfehlung'), max. 80 Zeichen. */
  empfohlen?: string;
  kind?: 'contact-form' | 'audit' | 'bewerbung' | 'briefing-form' | 'waitlist' | 'rueckruf' | 'empfehlung';

  /** Nur bei `ctx.deliveryError`: Label und Wert der `extraFields`. */
  zusatzfelder?: [string, string][];
  /** Nur `ctx.minimal`: Betreff der Anfrage. */
  subject?: string;
  /** Nur `ctx.minimal`: Wert des Feldes `paket`. */
  paket?: string;
  /** Ad-Herkunft (gclid + utm_*), cookielos aus Hidden-Feldern durchgereicht. */
  attribution?: Record<string, string>;

  /** Briefing-only: Anzeigename des Kunden ("Mika Elektrotechnik"). */
  customerName?: string;
  /** Briefing-only: ausgefuellte Pflichtfelder. */
  requiredFilled?: number;
  /** Briefing-only: Gesamt-Pflichtfelder. */
  requiredTotal?: number;
  /** Briefing-only: Form-Payload fuer Telegram-Preview. */
  briefingPayload?: Record<string, string>;
}

export interface LeadCtx {
  ip?: string;
  ua?: string;
  origin?: string;
  /** Datenschutz-Modus: nur Projekt, Art, Paket, Zeit und Herkunft. */
  minimal?: boolean;
  /** Mail kam nicht an: Meldung mit Warnkopf und vollem Inhalt. */
  deliveryError?: string;
}

/**
 * Telegram-Push für Form-Submits. Liefert, ob Telegram die Meldung angenommen hat.
 * No-op wenn TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID nicht gesetzt.
 * Wirft niemals. Vor der HTTP-Antwort abwarten, danach beendet Vercel die Function.
 */
export function emitLead(lead: Lead, ctx: LeadCtx): Promise<boolean>;
