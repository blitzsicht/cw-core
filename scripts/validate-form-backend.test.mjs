// @ts-check
/**
 * validate-form-backend: Empfänger-Guard für CONTACT_EMAIL und CONTACT_EMAIL_<ART>.
 *
 * Lauf: `node --test scripts/validate-form-backend.test.mjs`
 *
 * Das Skript läuft als eigener Prozess gegen ein Fixture-Repo (Formular postet an
 * /api/contact, Route vorhanden, Domain kunde.example). Die Env wird pro Lauf komplett
 * vorgegeben, damit nichts aus der Shell (VERCEL, CONTACT_EMAIL) hineinleckt.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SKRIPT = join(dirname(fileURLToPath(import.meta.url)), 'validate-form-backend.mjs');
let repo = '';

before(() => {
  repo = mkdtempSync(join(tmpdir(), 'vfb-'));
  mkdirSync(join(repo, 'src/pages'), { recursive: true });
  mkdirSync(join(repo, 'api'), { recursive: true });
  writeFileSync(join(repo, 'src/pages/kontakt.astro'), '<ContactForm actionUrl="/api/contact" />\n');
  writeFileSync(
    join(repo, 'api/contact.ts'),
    // allowRueckruf: sonst greift CONTACT_EMAIL_RUECKRUF nicht, und der Wächter warnt (Review #310, Befund 2).
    "export default createContactHandler({ allowedOrigins: ['https://kunde.example', 'https://www.kunde.example'], allowRueckruf: true });\n",
  );
  writeFileSync(join(repo, 'astro.config.mjs'), "export default { site: 'https://kunde.example' };\n");
});

after(() => { if (repo) rmSync(repo, { recursive: true, force: true }); });

/** @param {Record<string, string>} env */
function lauf(env, ziel = repo) {
  const r = spawnSync(process.execPath, [SKRIPT, ziel], {
    env: { PATH: process.env.PATH || '', ...env },
    encoding: 'utf-8',
  });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
}

const PROD = { VERCEL: '1', VERCEL_ENV: 'production', CONTACT_EMAIL: 'anfrage@kunde.example' };

test('nur CONTACT_EMAIL (Kundenadresse) → grün', () => {
  const r = lauf(PROD);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /CONTACT_EMAIL ok/);
});

test('CONTACT_EMAIL_RUECKRUF mit Kundenadresse → grün, eigene Zeile', () => {
  const r = lauf({ ...PROD, CONTACT_EMAIL_RUECKRUF: 'bewerbung@kunde.example' });
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /CONTACT_EMAIL_RUECKRUF ok \(1 Adresse/);
});

test('CONTACT_EMAIL_RUECKRUF zeigt auf Blitzsicht → rot', () => {
  const r = lauf({ ...PROD, CONTACT_EMAIL_RUECKRUF: 'leads@blitzsicht.com' });
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /CONTACT_EMAIL_RUECKRUF zeigt auf Blitzsicht/);
});

test('CONTACT_EMAIL_EMPFEHLUNG mit abschließendem Newline → rot', () => {
  const r = lauf({ ...PROD, CONTACT_EMAIL_EMPFEHLUNG: 'empfehlung@kunde.example\n' });
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /CONTACT_EMAIL_EMPFEHLUNG enthält führenden\/abschließenden Whitespace/);
});

test('CONTACT_EMAIL_WAITLIST leer → Warnung, grün (Handler fällt auf CONTACT_EMAIL zurück)', () => {
  const r = lauf({ ...PROD, CONTACT_EMAIL_WAITLIST: '' });
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /CONTACT_EMAIL_WAITLIST ist gesetzt, aber leer/);
});

test('Gegenprobe: CONTACT_EMAIL selbst auf Blitzsicht bleibt rot wie bisher', () => {
  const r = lauf({ ...PROD, CONTACT_EMAIL: 'leads@blitzsicht.com' });
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /CONTACT_EMAIL zeigt auf Blitzsicht/);
});

// ---------------------------------------------------------------------------------------------
// Review #310 (Nacharbeit)

// Befund 6 (Altfehler): `/@blitzsicht\.com$/` ließ Anzeigenamen und Subdomains durch.
test('CONTACT_EMAIL mit Anzeigename auf Blitzsicht → rot', () => {
  const r = lauf({ ...PROD, CONTACT_EMAIL: 'Joe <servus@blitzsicht.com>' });
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /CONTACT_EMAIL zeigt auf Blitzsicht/);
});

test('CONTACT_EMAIL auf einer Blitzsicht-Subdomain → rot', () => {
  const r = lauf({ ...PROD, CONTACT_EMAIL: 'leads@mail.blitzsicht.com' });
  assert.equal(r.code, 1, r.out);
});

test('CONTACT_EMAIL_RUECKRUF mit Anzeigename auf Blitzsicht → rot', () => {
  const r = lauf({ ...PROD, CONTACT_EMAIL_RUECKRUF: 'Blitzsicht <leads@blitzsicht.com>' });
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /CONTACT_EMAIL_RUECKRUF zeigt auf Blitzsicht/);
});

test('Kontrolle: Kundenadresse mit Anzeigename → grün', () => {
  const r = lauf({ ...PROD, CONTACT_EMAIL: 'Anfrage <anfrage@kunde.example>' });
  assert.equal(r.code, 0, r.out);
});

test('Kontrolle: Domain, die nur auf blitzsicht.com endet (notblitzsicht.com) → grün', () => {
  const r = lauf({ ...PROD, CONTACT_EMAIL: 'info@notblitzsicht.com' });
  assert.equal(r.code, 0, r.out);
});

// Befund 2: Eine Art-Variable ohne passendes Opt-in im Endpoint wirkt nie und meldete trotzdem ✓.
test('CONTACT_EMAIL_EMPFEHLUNG ohne allowEmpfehlung → Warnung statt ok, grün', () => {
  const r = lauf({ ...PROD, CONTACT_EMAIL_EMPFEHLUNG: 'empfehlung@kunde.example' });
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /CONTACT_EMAIL_EMPFEHLUNG ist gesetzt, wirkt aber nicht/);
  assert.doesNotMatch(r.out, /CONTACT_EMAIL_EMPFEHLUNG ok/);
});

test('CONTACT_EMAIL_WAITLIST ohne kind: waitlist → Warnung statt ok, grün', () => {
  const r = lauf({ ...PROD, CONTACT_EMAIL_WAITLIST: 'warteliste@kunde.example' });
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /CONTACT_EMAIL_WAITLIST ist gesetzt, wirkt aber nicht/);
});

// Befund 3: Postet kein Formular an /api/contact, entfiel die Empfänger-Prüfung ganz, auch wenn
// eine andere Route (z. B. /api/waitlist) den Handler nutzt.
let nurWarteliste = '';
before(() => {
  nurWarteliste = mkdtempSync(join(tmpdir(), 'vfb-wl-'));
  mkdirSync(join(nurWarteliste, 'src/pages'), { recursive: true });
  mkdirSync(join(nurWarteliste, 'api'), { recursive: true });
  writeFileSync(join(nurWarteliste, 'src/pages/warteliste.astro'), '<ContactForm actionUrl="/api/waitlist" />\n');
  writeFileSync(
    join(nurWarteliste, 'api/waitlist.ts'),
    "export default createContactHandler({ allowedOrigins: ['https://kunde.example'], kind: 'waitlist' });\n",
  );
  writeFileSync(join(nurWarteliste, 'astro.config.mjs'), "export default { site: 'https://kunde.example' };\n");
});
after(() => { if (nurWarteliste) rmSync(nurWarteliste, { recursive: true, force: true }); });

test('nur /api/waitlist, CONTACT_EMAIL_WAITLIST auf Blitzsicht → rot', () => {
  const r = lauf({ VERCEL: '1', VERCEL_ENV: 'production', CONTACT_EMAIL_WAITLIST: 'leads@blitzsicht.com' }, nurWarteliste);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /CONTACT_EMAIL_WAITLIST zeigt auf Blitzsicht/);
});

test('Kontrolle: nur /api/waitlist, keine Empfänger-Variable gesetzt → grün (kein neuer Pflichtwert)', () => {
  const r = lauf({ VERCEL: '1', VERCEL_ENV: 'production' }, nurWarteliste);
  assert.equal(r.code, 0, r.out);
});

test('Kontrolle: nur /api/waitlist, Kundenadresse → grün', () => {
  const r = lauf({ VERCEL: '1', VERCEL_ENV: 'production', CONTACT_EMAIL_WAITLIST: 'warteliste@kunde.example' }, nurWarteliste);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /CONTACT_EMAIL_WAITLIST ok/);
});
