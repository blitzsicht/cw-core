// Customer-Kontaktformular-Endpoint (Vercel Function).
// Beim Onboarding nach ROOT `/api/contact.ts` kopieren (NICHT src/pages/api/ — die
// Customer-Sites sind output:'static' + Vercel Functions unter /api/). {{DOMAIN}} und
// {{LEGAL_NAME}} ersetzen. Bindet den zentralen cw-core-Handler ein.
//
// Spam-Defense: Honeypot + Rate-Limit + Origin-Check + Content-Filter (immer aktiv);
// Turnstile optional via TURNSTILE_SECRET_KEY.
//
// Pflicht-Env in Vercel (Production + Preview):
//   RESEND_API_KEY   — account-weiter Resend-Key (blitzsicht.com ist verified Sender)
//   CONTACT_EMAIL    — Empfänger der Lead-Mail (= siteData.contact.email)
// Optional:
//   CONTACT_EMAIL_RUECKRUF / CONTACT_EMAIL_EMPFEHLUNG / CONTACT_EMAIL_WAITLIST — eigener
//     Empfänger je Lead-Art (gleiches Format wie CONTACT_EMAIL). Leer oder nicht gesetzt →
//     CONTACT_EMAIL. Setzen mit `printf '%s' 'adresse@kunde.de' | vercel env add <VAR> production`.
//     Gilt für das ganze Vercel-Projekt: jedes Formular derselben Lead-Art geht an diese Liste.
//     Eine geänderte Variable wirkt erst mit dem nächsten Deployment.
//   TURNSTILE_SECRET_KEY (+ PUBLIC_TURNSTILE_SITE_KEY im Build + challenges.cloudflare.com in CSP)
//
// Rückruf-Formular (ContactForm formType="rueckruf", E-Mail freiwillig): zusätzlich
// `allowRueckruf: true` setzen. Ohne das Opt-in bleibt die E-Mail Pflicht; ein Rückruf ohne
// E-Mail wird abgelehnt und nur als Zustellfehler an Telegram/GlitchTip gemeldet.
//
// Empfehlungs-Formular (ContactForm formType="empfehlung", Vorlage
// src/templates/empfehlen.astro.template): zusätzlich `allowEmpfehlung: true` setzen. Dann
// genügt Name + E-Mail ODER Telefon; das Feld `empfohlen` (max. 80 Zeichen) landet in Mail
// und Telegram. Ohne Opt-in gilt dasselbe wie beim Rückruf.
//
// OHNE diese Datei liefert Vercel 404 auf /api/contact → totes Formular. Der CI-Guard
// `validate-form-backend.mjs` erzwingt ihre Existenz.
import { createContactHandler } from '@cw/core/api/contact-handler';

export default createContactHandler({
  allowedOrigins: ['https://{{DOMAIN}}', 'https://www.{{DOMAIN}}'],
  fromName: '{{LEGAL_NAME}}',
  subject: 'Neue Anfrage über {{DOMAIN}}',
});
