/**
 * Schema für die `persons`-Liste in customer-X/src/data/site-data.ts.
 * Eine Person = eine generierte HTML-E-Mail-Signatur.
 *
 * Verwendung in customer-X/src/data/site-data.ts:
 *   import type { EmailSigPerson } from '@cw/core/templates/email-signature/persons';
 *   ...
 *   persons: [
 *     { slug: 'markus-steller', name: 'Markus Steller', position: 'Geschäftsführer',
 *       email: 'markus.steller@digital-direkt.com', phone: '+49 9401 53959-20',
 *       layout: 'a', salutation: 'Hallo Markus' },
 *   ] as const satisfies readonly EmailSigPerson[],
 *
 * Das JSON-Schema (persons.schema.json) hält die kanonische Definition für
 * Pipeline-Tools (read-customer-data.py liest gegen diese Struktur).
 */

export type EmailSigPerson = {
  /** URL-safe Identifier, wird zum Dateinamen (lowercase + Bindestriche). */
  slug: string;
  /** Anzeigename in der Signatur. */
  name: string;
  /** Position/Rolle in der Signatur. */
  position?: string;
  /** Person-E-Mail (überschreibt legal.email aus site-data.ts). */
  email: string;
  /** Person-Telefon (überschreibt legal.phone aus site-data.ts). */
  phone?: string;
  /**
   * Layout-Override. 'auto' = Aspect-Ratio-Detection. 'kunde' = eigene Vorlage
   * unter email-signatures/_layout/PERSON.html.template im Kundenrepo (fehlt sie,
   * bricht der Generator ab; Platzhalter siehe README.md, „Kunden-Layout“).
   */
  layout?: 'a' | 'b' | 'auto' | 'kunde';
  /** Anrede in der Begleitmail (z.B. "Servus Markus"). */
  salutation?: string;
  /**
   * Optional: Aktiviert animiertes Logo (APNG). Erstes Frame zeigt ruhendes
   * Logo, wird in Outlook Desktop als statisches Bild gerendert.
   */
  /** Absolute URL zu einem quadratischen Portraetfoto (PNG/JPG). Erscheint rund neben den Angaben. */
  photo?: string;
  animationEffect?: 'shine-sweep' | 'fade-reveal' | 'subtle-pulse' | 'color-shift' | 'underline-grow' | 'accent-sweep';
  /**
   * iPhone-Mailprofil (templates/mail-profile/generate.py): Absenderadresse im
   * Profil, darf ein Alias sein. Ohne Angabe entsteht für die Person kein Profil.
   * Flach statt verschachtelt, weil read-customer-data.py Objekte plattmacht.
   */
  mailAddress?: string;
  /** Benutzername am Mailserver (bei STRATO die volle Postfachadresse). Ohne Angabe: mailAddress. */
  mailLogin?: string;
  /** Schlüssel aus templates/mail-profile/providers.json. Pflicht neben mailAddress. */
  mailProvider?: 'strato';
};
