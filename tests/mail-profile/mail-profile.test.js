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
 *   - Rückbau: Person ohne mailAddress → ihre Dateien verschwinden, auch wenn
 *     die Zeile nur auskommentiert ist (`//` oder Blockkommentar)
 *   - erst prüfen, dann schreiben: ein Datenfehler hinterlässt keinen halben Lauf
 *   - nur SSL-Anbieter; die Header-Regel muss den Pfad /email/ treffen
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, cpSync, rmSync, readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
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
  // Absolut wie install.css, damit der Knopf auch bei trailingSlash: true trifft.
  assert.match(seite, new RegExp(`href="/email/anna-fixture-${t}\\.mobileconfig"`));
  assert.match(seite, /<meta name="robots" content="noindex, nofollow">/);
  assert.doesNotMatch(seite, /<script/i, 'kein Skript: der CSP-Check im Kundenbuild prüft public/email/');
  // Geräteweiche ohne Skript: am Computer (Maus) sind die Schritte eingeklappt, der Hinweis steht oben.
  const weiche = seite.match(/@media \(hover: hover\) and \(pointer: fine\) \{([\s\S]*?)\n\}/);
  assert.ok(weiche, 'Media-Query für Computer fehlt');
  assert.match(weiche[1], /\.aufklapp:not\(:checked\) ~ \.schritte \{ display:none; \}/);
  assert.match(weiche[1], /\.nur-computer \{ display:block; \}/);
  const auf = seite.indexOf('id="schritte-zeigen"'), schr = seite.indexOf('<div class="schritte">');
  const am = seite.indexOf('Am Computer?'), s1 = seite.indexOf('1 · Passwort bereitlegen');
  const s3 = seite.indexOf('3 · Installieren'), hand = seite.indexOf('Von Hand einrichten');
  assert.ok(am > 0 && am < auf && auf < schr && schr < s1 && s1 < s3 && s3 < hand,
    'Reihenfolge: Computer-Hinweis, Schalter, Schritte 1–3, danach die Aufklapper');
  // Ohne QR: Die Computer-Box nennt die Adresse, sonst weiß niemand, welcher Link gemeint ist.
  assert.match(seite, new RegExp(`Diese Seite auf dem iPhone in Safari öffnen:</p><p><code>https://[^<]+/email/anna-fixture-iphone-${t}\\.html</code>`),
    'ohne QR: Adresse für den Computer');
  // iPad mit Trackpad gilt der Weiche als Computer: der Text zeigt ihm den Weg zu den Schritten.
  assert.match(seite, /Auf einem iPad: „Anleitung hier ansehen“ aufklappen/);
  // VoiceOver: Außerhalb der Computer-Weiche ist der Schalter weg, nicht nur unsichtbar.
  const vorWeiche = seite.slice(seite.indexOf('<style>'), seite.indexOf('@media (hover: hover)'));
  assert.match(vorWeiche, /\.aufklapp \{ display:none; \}/, 'Schalter am iPhone ausgeblendet');
  assert.doesNotMatch(vorWeiche, /\.aufklapp \{[^}]*opacity:0/, 'nur optisch versteckt reicht nicht');
  assert.match(weiche[1], /\.aufklapp \{ display:block; position:absolute; width:1px; height:1px; opacity:0; \}/);
  // Ausdruck: die Schritte immer. Die Regel muss nach der Weiche stehen (gleiche Spezifität).
  const druck = seite.indexOf('@media print {');
  assert.ok(druck > seite.indexOf('@media (hover: hover)'), 'Druckregel nach der Weiche');
  assert.match(seite.slice(druck), /^@media print \{\n {2}\.schritte \{ display:block !important; \}\n {2}\.aufklapp-knopf \{ display:none !important; \}/);
  // install.css setzt a.btn (0,1,1). Erst a.btn.btn-gross (0,2,1) macht den Knopf groß.
  assert.match(seite, /a\.btn\.btn-gross \{ display:inline-block; font-size:1\.15rem;/);
  assert.doesNotMatch(seite, /\n\.btn-gross \{/);
  // Aufklapper in Textfarbe: Markenfarbe auf dunklem Grund lag unter 3:1.
  assert.match(seite, /summary, \.aufklapp-knopf \{ color:#111827;/);
  assert.match(seite, /prefers-color-scheme: dark\) \{ summary, \.aufklapp-knopf \{ color:#f1f5f9; \}/);
  assert.ok(seite.indexOf('install.css') < seite.indexOf('<style>'), 'eigene Stile nach install.css, sonst gewinnt dessen summary-Farbe');
  assert.match(seite, /Fixture Bäckerei &amp; Café/, 'Werte werden escaped');
});

test('QR mit segno: viewBox statt fester Größe, direkt in der weißen Tafel', (t) => {
  // Alle anderen Tests bauen mit --ohne-qr. Dieser fährt den QR-Zweig wirklich.
  // Lokal: PYTHON=<venv mit segno>/bin/python. In der CI ist segno installiert und
  // MAIL_PROFILE_QR_PFLICHT=1 gesetzt: Fehlt segno dort, wird der Test rot statt übersprungen.
  const hatSegno = spawnSync(PY, ['-c', 'import segno'], { encoding: 'utf8' }).status === 0;
  if (!hatSegno) {
    assert.notEqual(process.env.MAIL_PROFILE_QR_PFLICHT, '1', `segno fehlt für ${PY}, ist aber Pflicht`);
    t.skip(`segno fehlt für ${PY}`);
    return;
  }
  const repo = kunde();
  const r = gen('bauen', '--repo', repo);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  assert.doesNotMatch(r.stdout, /ohne QR/);
  const seite = readFileSync(join(repo, 'public', 'email', `anna-fixture-iphone-${token(repo)}.html`), 'utf8');
  const svg = seite.match(/<div class="qr-tafel">(<svg\b[^>]*>)/);
  assert.ok(svg, 'das SVG steht direkt in der qr-tafel');
  // Nur das svg-Tag: die Seite selbst hat width=device-width im viewport-meta.
  assert.match(svg[1], /\bviewBox="0 0 \d+ \d+"/);
  assert.doesNotMatch(svg[1], /\s(width|height)=/, 'feste Größe ließe CSS nur den Rahmen skalieren');
  assert.match(seite, /<title>QR-Code zu dieser Seite<\/title>/);
  assert.doesNotMatch(seite, /Diese Seite auf dem iPhone in Safari öffnen/, 'mit QR keine Adresszeile');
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

// ------------------------------------------------------------- Review-Befunde #304

/**
 * Ändert site-data.ts in der Temp-Kopie; bricht ab, wenn die Ersetzung ins Leere geht.
 * @param {string} repo @param {(s: string) => string} fn
 */
function siteData(repo, fn) {
  const sd = join(repo, 'src', 'data', 'site-data.ts');
  const vorher = readFileSync(sd, 'utf8');
  const nachher = fn(vorher);
  assert.notEqual(nachher, vorher, 'Fixture-Änderung hat nicht gegriffen');
  writeFileSync(sd, nachher);
}

/** @param {string} repo */
function personen(repo) {
  const leser = join(REPO, 'templates', 'email-signature', 'read-customer-data.py');
  const r = spawnSync(PY, [leser, repo, '--list-persons'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
}

const BEN_MIT_MAIL = "name: 'Ben Fixture',\n      mailAddress: 'ben@fixture-baeckerei.example',\n      mailProvider: 'strato',";

test('Rückbau per Kommentar: // vor mailAddress nimmt Profil und Seite herunter', () => {
  const repo = kunde();
  assert.equal(gen('bauen', '--repo', repo, '--ohne-qr').status, 0);
  assert.equal(erzeugt(repo).length, 2);
  siteData(repo, (s) => s.replace("mailAddress: 'a.fixture@", "// mailAddress: 'a.fixture@"));
  const r = gen('bauen', '--repo', repo, '--ohne-qr');
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(erzeugt(repo), []);
  assert.equal(token(repo), undefined);
});

test('Rückbau per Blockkommentar: ganze Person auskommentiert nimmt Profil und Seite herunter', () => {
  const repo = kunde();
  assert.equal(gen('bauen', '--repo', repo, '--ohne-qr').status, 0);
  assert.equal(erzeugt(repo).length, 2);
  siteData(repo, (s) => s.replace(/(\{\s*slug: 'anna-fixture'[\s\S]*?\n {4}\},)/, '/* $1 */'));
  const r = gen('bauen', '--repo', repo, '--ohne-qr');
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(erzeugt(repo), []);
  assert.deepEqual(personen(repo).map((p) => p.slug), ['ben-fixture']);
});

test('Leser: // in Werten bleibt heil (Kommentar-Entfernung achtet auf Strings)', () => {
  // Gegen den alten Leser zwangsläufig grün. Rot wird er gegen einen naiven
  // Entferner re.sub(r"//.*$", ...), der das https:// mit wegschneidet.
  const repo = kunde();
  siteData(repo, (s) => s.replace("position: 'Geschäftsführerin',", [
    "position: 'Geschäftsführerin',",
    "      photo: 'https://fixture-baeckerei.example/team/anna.jpg', // Foto",
    '      website: "https://fixture-baeckerei.example/", /* zweite Probe */',
  ].join('\n')));
  const [anna] = personen(repo);
  assert.equal(anna.photo, 'https://fixture-baeckerei.example/team/anna.jpg');
  assert.equal(anna.website, 'https://fixture-baeckerei.example/');
  assert.equal(anna.mailAddress, 'a.fixture@fixture-baeckerei.example');
});

test('Leser: Apostroph in doppelten Anführungszeichen kürzt den Namen nicht', () => {
  const repo = kunde();
  siteData(repo, (s) => s.replace("name: 'Anna Fixture',", 'name: "Anna D\'Fixture",'));
  const r = gen('bauen', '--repo', repo, '--ohne-qr');
  assert.equal(r.status, 0, r.stderr);
  const d = plist(join(repo, 'public', 'email', `anna-fixture-${token(repo)}.mobileconfig`));
  assert.equal(d.PayloadContent[0].EmailAccountName, "Anna D'Fixture");
});

test('fehlender name: ROT-Meldung mit Slug statt Traceback, nichts geschrieben', () => {
  const repo = kunde();
  siteData(repo, (s) => s.replace("\n      name: 'Anna Fixture',", ''));
  const r = gen('bauen', '--repo', repo, '--ohne-qr');
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stderr, /^ROT: anna-fixture: name fehlt/);
  assert.doesNotMatch(r.stderr, /Traceback/);
  assert.deepEqual(erzeugt(repo), []);
});

test('doppelter Slug bricht ab, statt dass ein Profil das andere überschreibt', () => {
  const repo = kunde();
  siteData(repo, (s) => s.replace("slug: 'ben-fixture',", "slug: 'anna-fixture',").replace("name: 'Ben Fixture',", BEN_MIT_MAIL));
  const r = gen('bauen', '--repo', repo, '--ohne-qr');
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stderr, /anna-fixture: Slug doppelt/);
  assert.deepEqual(erzeugt(repo), []);
});

test('Slug mit Endung -iphone bricht ab (das Aufräumen läse ihn als andere Person)', () => {
  const repo = kunde();
  siteData(repo, (s) => s.replace("slug: 'anna-fixture',", "slug: 'anna-iphone',"));
  const r = gen('bauen', '--repo', repo, '--ohne-qr');
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stderr, /anna-iphone: Slug darf nicht auf -iphone enden/);
  assert.deepEqual(erzeugt(repo), []);
});

test('erst prüfen, dann schreiben: Fehler bei Person 2 hinterlässt nichts von Person 1', () => {
  const repo = kunde();
  siteData(repo, (s) => s.replace("name: 'Ben Fixture',", `${BEN_MIT_MAIL}\n      mailLogin: 'kein-login',`));
  const r = gen('bauen', '--repo', repo, '--ohne-qr');
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stderr, /ben-fixture: mailLogin 'kein-login' ist keine E-Mail-Adresse/);
  assert.deepEqual(erzeugt(repo), []);
  assert.equal(existsSync(join(repo, 'mail-profile', 'manifest.json')), false);
});

test('einzel: --kennung als URL, mit www. oder groß geschrieben ergibt dasselbe Profil wie bauen', () => {
  const repo = kunde();
  assert.equal(gen('bauen', '--repo', repo, '--ohne-qr').status, 0);
  const website = readFileSync(join(repo, 'public', 'email', `anna-fixture-${token(repo)}.mobileconfig`));
  for (const kennung of ['fixture-baeckerei.example', 'https://www.fixture-baeckerei.example/', 'Fixture-Baeckerei.Example']) {
    const aus = mkdtempSync(join(tmpdir(), 'mail-profile-einzel-'));
    tmpOrdner.push(aus);
    const r = gen('einzel', '--name', 'Anna Fixture', '--adresse', 'a.fixture@fixture-baeckerei.example',
      '--login', 'anna.fixture@fixture-baeckerei.example', '--anbieter', 'strato',
      '--firma', 'Fixture Bäckerei & Café', '--kennung', kennung, '--slug', 'anna-fixture', '--aus', aus);
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(readFileSync(join(aus, 'anna-fixture.mobileconfig')), website, `--kennung ${kennung}`);
  }
});

test('Anbieter ohne SSL bricht ab (STARTTLS ist am iPhone ungemessen)', () => {
  // PROVIDERS, Leser und install.css hängen am Ort von generate.py: Kopie mit gleicher Lage.
  const kopie = mkdtempSync(join(tmpdir(), 'mail-profile-cwcore-'));
  tmpOrdner.push(kopie);
  cpSync(join(REPO, 'templates', 'mail-profile'), join(kopie, 'templates', 'mail-profile'), { recursive: true });
  mkdirSync(join(kopie, 'templates', 'email-signature'), { recursive: true });
  for (const f of ['read-customer-data.py', 'install.css']) {
    cpSync(join(REPO, 'templates', 'email-signature', f), join(kopie, 'templates', 'email-signature', f));
  }
  const genKopie = join(kopie, 'templates', 'mail-profile', 'generate.py');
  const lauf = (/** @type {string} */ repo) =>
    spawnSync(PY, [genKopie, 'bauen', '--repo', repo, '--ohne-qr'], { encoding: 'utf8' });

  const gut = lauf(kunde());
  assert.equal(gut.status, 0, `die Kopie selbst muss laufen: ${gut.stderr}`);

  const pj = join(kopie, 'templates', 'mail-profile', 'providers.json');
  const prov = JSON.parse(readFileSync(pj, 'utf8'));
  prov.strato.smtp = { host: 'smtp.strato.de', port: 587, ssl: false };
  writeFileSync(pj, JSON.stringify(prov));
  const repo = kunde();
  const r = lauf(repo);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stderr, /ohne SSL/);
  assert.deepEqual(erzeugt(repo), []);
});

test('Header-Regel muss /email/ treffen: Regel für einen anderen Pfad oder mit has reicht nicht', () => {
  const repo = kunde();
  const vj = join(repo, 'vercel.json');
  const vorlage = JSON.parse(readFileSync(vj, 'utf8')).headers[0];
  const mit = (/** @type {object} */ aenderung) => {
    writeFileSync(vj, JSON.stringify({ headers: [{ ...vorlage, ...aenderung }] }));
    return gen('bauen', '--repo', repo, '--ohne-qr');
  };
  for (const source of ['/downloads/(.*)\\.mobileconfig', '/email/(.*)\\.pdf']) {
    const r = mit({ source });
    assert.equal(r.status, 1, `${source}: ${r.stdout}`);
    assert.match(r.stderr, /Header-Regel fehlt/);
  }
  const bedingt = mit({ has: [{ type: 'host', value: 'nur-hier.example' }] });
  assert.equal(bedingt.status, 1, 'eine Regel mit has greift nur unter Bedingungen');
  assert.deepEqual(erzeugt(repo), []);
  for (const source of ['/email/(.*)\\.mobileconfig', '/(.*)\\.mobileconfig', '/email/:datei']) {
    const r = mit({ source });
    assert.equal(r.status, 0, `${source}: ${r.stderr}`);
  }
});
