// @ts-check
/**
 * Proben für den Befehl, der die Änderungsdaten fortschreibt, als echter Aufruf in echten git-Repos.
 * Lauf: `node --test scripts/sitemap-lastmod-fortschreiben.test.mjs`
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { leseStand } from '../src/integrations/ai-discovery/sitemap-lastmod.js';
import { schreibeFort, seitenquelle } from './sitemap-lastmod-fortschreiben.mjs';

const SKRIPT = join(dirname(fileURLToPath(import.meta.url)), 'sitemap-lastmod-fortschreiben.mjs');
/** @type {string[]} */
const ordner = [];
after(() => ordner.forEach((d) => rmSync(d, { recursive: true, force: true })));
const neuerOrdner = () => {
  const p = mkdtempSync(join(tmpdir(), 'cw-lastmod-cli-'));
  ordner.push(p);
  return p;
};
/** @param {string} p @param {string} datei @param {string} inhalt */
const schreibe = (p, datei, inhalt) => {
  mkdirSync(dirname(join(p, datei)), { recursive: true });
  writeFileSync(join(p, datei), inhalt);
};
/** @param {string} p @param {Record<string, string>} seiten Pfad → Text */
function baue(p, seiten) {
  rmSync(join(p, 'dist'), { recursive: true, force: true });
  for (const [pfad, text] of Object.entries(seiten)) schreibe(p, `dist${pfad}index.html`, `<body><main>${text}</main></body>`);
  schreibe(p, 'dist/sitemap-0.xml', `<urlset>${Object.keys(seiten).map((s) => `<url><loc>https://t.de${s}</loc></url>`).join('')}</urlset>`);
}
/** @param {string} p @param {string} betreff @param {string} datum */
function commit(p, betreff, datum) {
  const git = (/** @type {string[]} */ ...a) => execFileSync('git', a, {
    cwd: p, stdio: 'pipe',
    env: { ...process.env, GIT_COMMITTER_DATE: datum, GIT_AUTHOR_DATE: datum, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null' },
  });
  if (!existsSync(join(p, '.git'))) {
    git('init', '-q');
    git('config', 'user.name', 'Test');
    git('config', 'user.email', 'test@example.invalid');
  }
  git('add', '-A');
  git('commit', '-q', '-m', betreff);
}
/** @param {string} p @param {string[]} args */
const rufe = (p, ...args) => {
  const r = spawnSync(process.execPath, [SKRIPT, ...args], { cwd: p, encoding: 'utf-8' });
  return { code: r.status, aus: r.stdout, err: r.stderr };
};
/** @param {string} p */
const stand = (p) => leseStand(readFileSync(join(p, 'src/data/sitemap-lastmod.json'), 'utf-8')).seiten;

/** Repo mit statischen Seiten, einer dynamischen Route und automatischen Commits obendrauf. */
function repo() {
  const p = neuerOrdner();
  schreibe(p, '.gitignore', 'dist\n');
  schreibe(p, 'src/pages/index.astro', 'v1');
  schreibe(p, 'src/pages/kontakt/index.astro', 'v1');
  schreibe(p, 'src/pages/orte/[ort].astro', 'v1');
  commit(p, 'feat: Seiten', '2026-03-01T10:00:00+01:00');
  schreibe(p, 'src/pages/index.astro', 'v2');
  commit(p, 'Neuer Text auf der Startseite', '2026-04-02T10:00:00+02:00');
  schreibe(p, 'src/pages/index.astro', 'v3');
  commit(p, 'chore(deps): Klammern', '2026-06-01T10:00:00+02:00');
  schreibe(p, 'src/pages/neu.astro', 'v1');
  commit(p, 'refactor: Seite aus Vorlage', '2026-06-02T10:00:00+02:00');
  baue(p, { '/': 'Start', '/kontakt/': 'Kontakt', '/orte/a/': 'Ort A', '/neu/': 'Neu' });
  return p;
}

test('Erstbefüllung: git-Datum nur bei eindeutiger Seitendatei, automatische Commits zählen nicht', () => {
  const p = repo();
  const r = rufe(p);
  assert.equal(r.code, 0, r.err);
  assert.match(r.aus, /4 Seite\(n\), davon 2 mit Datum aus der git-Historie, 2 ohne Datum/);
  assert.match(r.aus, /^ {2}\/ {2}2026-04-02 {2}Neuer Text auf der Startseite$/m, 'der Betreff macht das Datum prüfbar');
  const s = stand(p);
  assert.equal(s['/'].datum, '2026-04-02T08:00:00+00:00', 'der chore-Commit vom Juni zählt nicht');
  assert.equal(s['/kontakt/'].datum, '2026-03-01T09:00:00+00:00');
  assert.equal(s['/orte/a/'].datum, null, 'dynamische Route');
  assert.equal(s['/neu/'].datum, null, 'nur ein automatischer Commit');
});

test('Erstbefüllung im flachen Klon und ohne git: Prüfsummen, aber kein Datum', () => {
  const voll = repo();
  const flach = neuerOrdner();
  execFileSync('git', ['clone', '-q', '--depth', '1', `file://${voll}`, join(flach, 'k')], { stdio: 'pipe' });
  const k = join(flach, 'k');
  baue(k, { '/': 'Start' });
  const r = rufe(k);
  assert.match(r.aus, /der Klon ist flach/);
  assert.deepEqual(Object.values(stand(k)).map((e) => e.datum), [null]);

  const ohne = neuerOrdner();
  schreibe(ohne, 'src/pages/index.astro', 'v1');
  baue(ohne, { '/': 'Start' });
  assert.match(rufe(ohne).aus, /in keinem git-Repo/);
  assert.equal(stand(ohne)['/'].datum, null);
});

test('Erstbefüllung: nicht eingecheckte Änderung an der Seitendatei ergibt kein Datum', () => {
  const p = repo();
  schreibe(p, 'src/pages/index.astro', 'v4');
  rufe(p);
  assert.equal(stand(p)['/'].datum, null);
  assert.notEqual(stand(p)['/kontakt/'].datum, null);
});

test('Fortschreiben: nur die geänderte und die neue Seite bekommen das Datum von jetzt, entfernte fallen heraus', () => {
  const p = repo();
  rufe(p);
  const vorher = stand(p);
  baue(p, { '/': 'Start', '/kontakt/': 'Kontakt, neu geschrieben', '/dazu/': 'Dazu', '/neu/': 'Neu' });
  const start = Date.now() - 1000;
  const r = rufe(p);
  assert.match(r.aus, /4 Seite\(n\): 1 geändert, 1 neu, 1 entfernt/);
  const s = stand(p);
  assert.deepEqual(s['/'], vorher['/']);
  assert.deepEqual(s['/neu/'], vorher['/neu/'], 'null bleibt null, solange der Text gleich ist');
  for (const pfad of ['/kontakt/', '/dazu/']) assert.ok(Date.parse(String(s[pfad].datum)) >= start, pfad);
  assert.ok(!('/orte/a/' in s));
  assert.match(rufe(p).aus, /ist aktuell/, 'zweiter Lauf ohne Änderung schreibt nichts');
});

test('--datum-behalten erneuert nur die Prüfsumme, --trockenlauf schreibt nichts', () => {
  const p = repo();
  rufe(p);
  const vorher = stand(p);
  baue(p, { '/': 'Start!', '/kontakt/': 'Kontakt', '/orte/a/': 'Ort A', '/neu/': 'Neu' });
  assert.match(rufe(p, '--trockenlauf').aus, /1 geändert[\s\S]*nicht geschrieben/);
  assert.deepEqual(stand(p), vorher);
  rufe(p, '--datum-behalten');
  assert.equal(stand(p)['/'].datum, vorher['/'].datum);
  assert.notEqual(stand(p)['/'].pruefsumme, vorher['/'].pruefsumme);
});

test('anderer Rechenweg: ohne --datum-behalten Abbruch, damit nicht jede Seite als neu gilt', () => {
  const p = repo();
  rufe(p);
  const datei = join(p, 'src/data/sitemap-lastmod.json');
  const alt = readFileSync(datei, 'utf-8').replace(/"verfahren": \d+/, '"verfahren": 0');
  writeFileSync(datei, alt);
  const r = rufe(p);
  assert.equal(r.code, 1);
  assert.match(r.err, /anderen Rechenweg/);
  assert.equal(readFileSync(datei, 'utf-8'), alt);
  assert.equal(rufe(p, '--datum-behalten').code, 0);
});

test('Aufruffehler sagen, was fehlt', () => {
  const p = neuerOrdner();
  assert.match(rufe(p).err, /dist fehlt\. Erst bauen/);
  assert.equal(rufe(p).code, 1);
  mkdirSync(join(p, 'dist'));
  assert.match(rufe(p).err, /keine Sitemap/);
  assert.equal(rufe(p, '--quatsch').code, 2);
  assert.equal(rufe(p, '--dist').code, 2);
});

test('seitenquelle: zwei Kandidaten sind nicht eindeutig', () => {
  const p = neuerOrdner();
  schreibe(p, 'src/pages/a.astro', '');
  assert.equal(seitenquelle(p, '/a/'), 'src/pages/a.astro');
  schreibe(p, 'src/pages/a/index.md', '');
  assert.equal(seitenquelle(p, '/a/'), null);
});

test('schreibeFort: ein Pfad wie „/constructor/“ ist kein vorhandener Eintrag', () => {
  const r = schreibeFort({ alt: {}, seiten: new Map([['/constructor/', 'x']]), jetzt: '2026-12-28T10:00:00+00:00' });
  assert.deepEqual(r.neu, ['/constructor/']);
});
