// @ts-check
/**
 * Mail-Profile fürs iPhone (`templates/mail-profile/generate.py`).
 *
 * Die Tests fahren das echte Skript gegen einen Fixture-Kunden in einem frischen
 * Temp-Ordner, so wie der Operator es aufruft. Die plist liest Python
 * (`plistlib`), nicht ein Nachbau in JavaScript. `plutil` läuft nur, wo es
 * vorhanden ist (macOS); die CI auf Ubuntu überspringt diesen einen Schritt.
 *
 * Was hier geschützt wird:
 *   - kein Passwort-Schlüssel im Profil (Wächter `pruefe`, mit Sabotage-Gegenprobe)
 *   - Benutzer für Ein- UND Ausgang gesetzt, sonst fragt iOS danach
 *   - stabile UUID und stabiles Token über Läufe und Adresswechsel
 *   - Abbruch ohne Header-Regel in vercel.json
 *   - Rückbau: Person ohne mailAddress → ihre Dateien verschwinden
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, cpSync, rmSync, readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const GEN = join(REPO, 'templates', 'mail-profile', 'generate.py');
const FIXTURE = join(REPO, 'tests', 'fixtures', 'mail-profile', 'kunde');
const PY = process.env.PYTHON ?? 'python3';

const tmpOrdner = [];
after(() => { for (const d of tmpOrdner) rmSync(d, { recursive: true, force: true }); });

function kunde() {
  const d = mkdtempSync(join(tmpdir(), 'mail-profile-'));
  tmpOrdner.push(d);
  cpSync(FIXTURE, d, { recursive: true });
  return d;
}

/** @param {string[]} args */
function gen(...args) {
  return spawnSync(PY, [GEN, ...args], { encoding: 'utf8' });
}

/** @param {string} pfad */
function plist(pfad) {
  const r = spawnSync(PY, ['-c',
    'import plistlib,json,sys;print(json.dumps(plistlib.load(open(sys.argv[1],"rb"))))', pfad],
  { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
}

/** @param {string} repo */
function erzeugt(repo) {
  const ziel = join(repo, 'public', 'email');
  return existsSync(ziel) ? readdirSync(ziel).filter((f) => /-[0-9a-f]{16}\.(mobileconfig|html)$/.test(f)).sort() : [];
}

/** @param {string} repo */
function token(repo) {
  const m = JSON.parse(readFileSync(join(repo, 'mail-profile', 'manifest.json'), 'utf8'));
  return m.personen['anna-fixture']?.token;
}

test('bauen: Profil und Seite für Personen mit mailAddress, sonst nichts', () => {
  const repo = kunde();
  const r = gen('bauen', '--repo', repo, '--ohne-qr');
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const t = token(repo);
  assert.match(t, /^[0-9a-f]{16}$/);
  assert.deepEqual(erzeugt(repo), [`anna-fixture-${t}.mobileconfig`, `anna-fixture-iphone-${t}.html`]);
  assert.ok(existsSync(join(repo, 'public', 'email', 'install.css')), 'install.css wird mitgeliefert');

  const d = plist(join(repo, 'public', 'email', `anna-fixture-${t}.mobileconfig`));
  assert.equal(d.PayloadType, 'Configuration');
  assert.equal(d.PayloadRemovalDisallowed, false);
  const [k] = d.PayloadContent;
  assert.equal(k.PayloadType, 'com.apple.mail.managed');
  assert.equal(k.EmailAccountType, 'EmailTypeIMAP');
  assert.equal(k.EmailAddress, 'a.fixture@fixture-baeckerei.example');
  assert.equal(k.EmailAccountName, 'Anna Fixture');
  assert.equal(k.EmailAccountDescription, 'Fixture Bäckerei & Café');
  assert.equal(k.IncomingMailServerHostName, 'imap.strato.de');
  assert.equal(k.IncomingMailServerPortNumber, 993);
  assert.equal(k.IncomingMailServerUseSSL, true);
  assert.equal(k.OutgoingMailServerHostName, 'smtp.strato.de');
  assert.equal(k.OutgoingMailServerPortNumber, 465);
  assert.equal(k.OutgoingMailServerUseSSL, true);
  assert.equal(k.IncomingMailServerAuthentication, 'EmailAuthPassword');
  assert.equal(k.OutgoingMailServerAuthentication, 'EmailAuthPassword');
  assert.equal(k.IncomingMailServerUsername, 'anna.fixture@fixture-baeckerei.example');
  assert.equal(k.OutgoingMailServerUsername, 'anna.fixture@fixture-baeckerei.example');
  assert.equal(k.OutgoingPasswordSameAsIncomingPassword, true);
  const pwSchluessel = Object.keys(k).filter((s) => /password/i.test(s) && s !== 'OutgoingPasswordSameAsIncomingPassword');
  assert.deepEqual(pwSchluessel, []);

  const seite = readFileSync(join(repo, 'public', 'email', `anna-fixture-iphone-${t}.html`), 'utf8');
  assert.match(seite, new RegExp(`href="anna-fixture-${t}\\.mobileconfig"`));
  assert.match(seite, /<meta name="robots" content="noindex, nofollow">/);
  assert.doesNotMatch(seite, /<script/i, 'kein Skript: der CSP-Check im Kundenbuild prüft public/email/');
  assert.match(seite, /Fixture Bäckerei &amp; Café/, 'Werte werden escaped');
});

test('stabil: zweiter Lauf behält Token und schreibt dieselben Bytes', () => {
  const repo = kunde();
  assert.equal(gen('bauen', '--repo', repo, '--ohne-qr').status, 0);
  const t = token(repo);
  const datei = join(repo, 'public', 'email', `anna-fixture-${t}.mobileconfig`);
  const vorher = readFileSync(datei);
  assert.equal(gen('bauen', '--repo', repo, '--ohne-qr').status, 0);
  assert.equal(token(repo), t);
  assert.deepEqual(readFileSync(datei), vorher);
});

test('UUID hängt am Slug, nicht an der Adresse: Alias → lange Adresse ersetzt das Konto', () => {
  const repo = kunde();
  assert.equal(gen('bauen', '--repo', repo, '--ohne-qr').status, 0);
  const t = token(repo);
  const datei = join(repo, 'public', 'email', `anna-fixture-${t}.mobileconfig`);
  const vorher = plist(datei);
  const sd = join(repo, 'src', 'data', 'site-data.ts');
  writeFileSync(sd, readFileSync(sd, 'utf8').replace("mailAddress: 'a.fixture@", "mailAddress: 'anna.fixture@"));
  assert.equal(gen('bauen', '--repo', repo, '--ohne-qr').status, 0);
  const nachher = plist(datei);
  assert.equal(nachher.PayloadContent[0].EmailAddress, 'anna.fixture@fixture-baeckerei.example');
  assert.equal(nachher.PayloadUUID, vorher.PayloadUUID);
  assert.equal(nachher.PayloadIdentifier, vorher.PayloadIdentifier);
  assert.equal(nachher.PayloadContent[0].PayloadUUID, vorher.PayloadContent[0].PayloadUUID);
});

test('ohne Header-Regel in vercel.json: Abbruch, nichts geschrieben; mit Regel läuft es', () => {
  const repo = kunde();
  const vj = join(repo, 'vercel.json');
  const mit = readFileSync(vj, 'utf8');
  writeFileSync(vj, JSON.stringify({ headers: [] }));
  const r = gen('bauen', '--repo', repo, '--ohne-qr');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Header-Regel fehlt/);
  assert.deepEqual(erzeugt(repo), []);
  writeFileSync(vj, mit);
  assert.equal(gen('bauen', '--repo', repo, '--ohne-qr').status, 0);
  assert.equal(erzeugt(repo).length, 2);
});

test('Rückbau: Person ohne mailAddress → ihre Dateien und ihr Token verschwinden', () => {
  const repo = kunde();
  assert.equal(gen('bauen', '--repo', repo, '--ohne-qr').status, 0);
  assert.equal(erzeugt(repo).length, 2);
  const sd = join(repo, 'src', 'data', 'site-data.ts');
  writeFileSync(sd, readFileSync(sd, 'utf8')
    .replace(/\n\s*mailAddress: '[^']*',/, '')
    .replace(/\n\s*mailLogin: '[^']*',/, '')
    .replace(/\n\s*mailProvider: '[^']*',/, ''));
  const r = gen('bauen', '--repo', repo, '--ohne-qr');
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(erzeugt(repo), []);
  assert.equal(token(repo), undefined);
  assert.match(r.stdout, /2 veraltete Datei\(en\) entfernt/);
});

test('unbekannter Anbieter bricht ab', () => {
  const repo = kunde();
  const sd = join(repo, 'src', 'data', 'site-data.ts');
  writeFileSync(sd, readFileSync(sd, 'utf8').replace("mailProvider: 'strato'", "mailProvider: 'gibtsnicht'"));
  const r = gen('bauen', '--repo', repo, '--ohne-qr');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Anbieter 'gibtsnicht' unbekannt/);
});

test('Wächter pruefe: erzeugtes Profil grün, eingeschleustes Passwort rot (Sabotage)', () => {
  const repo = kunde();
  assert.equal(gen('bauen', '--repo', repo, '--ohne-qr').status, 0);
  const datei = join(repo, 'public', 'email', `anna-fixture-${token(repo)}.mobileconfig`);
  const gut = gen('pruefe', datei);
  assert.equal(gut.status, 0, gut.stdout);
  assert.match(gut.stdout, /1 geprüft, 0 rot/);

  const sabotage = join(repo, 'sabotage.mobileconfig');
  const s = spawnSync(PY, ['-c', [
    'import plistlib,sys',
    'd=plistlib.load(open(sys.argv[1],"rb"))',
    'd["PayloadContent"][0]["IncomingPassword"]="geheim"',
    'open(sys.argv[2],"wb").write(plistlib.dumps(d))',
  ].join('\n'), datei, sabotage], { encoding: 'utf8' });
  assert.equal(s.status, 0, s.stderr);
  const rot = gen('pruefe', sabotage);
  assert.equal(rot.status, 1, rot.stdout);
  assert.match(rot.stdout, /Passwort-Schlüssel PayloadContent\.0\.IncomingPassword/);
});

test('plutil -lint (nur macOS)', (t) => {
  if (spawnSync('plutil', ['-help']).error) { t.skip('plutil nicht vorhanden'); return; }
  const repo = kunde();
  assert.equal(gen('bauen', '--repo', repo, '--ohne-qr').status, 0);
  const datei = join(repo, 'public', 'email', `anna-fixture-${token(repo)}.mobileconfig`);
  const r = spawnSync('plutil', ['-lint', datei], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
