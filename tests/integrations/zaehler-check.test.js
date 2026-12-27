// @ts-check
/**
 * Schickt die Website dem Zähler die Adresse des Besuchers mit (blitzsicht-ops#1514)?
 * Lauf: `node --test tests/integrations/zaehler-check.test.js`
 *
 * Fehlt die Regel, zählt ein Besucher als mehrere, und nichts wird rot. Geprüft werden die Meldung im Build, das Einfügen in
 * eine vorhandene vercel.json und das Skript, das beides für eine Kundenseite tut.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ZAEHLER_ZIEL, checkZaehler, mitZaehlerRegel, zaehlerRegel } from '../../src/integrations/ai-discovery/zaehler-check.js';

const SKRIPT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'scripts', 'onboard', 'wire-site-analytics.mjs');
const PA = 'pa-ABCDEFGHIJKLMNOPQRSTU';

/** Eine Seite, die zählt, aber die Adresse nicht mitschickt. Die Kurzform in `headers` steht so in vier Kundenrepos. */
const ALT = `{
  "headers": [
    { "source": "/images/(.*)", "headers": [{ "key": "Cache-Control", "value": "public, max-age=86400" }] }
  ],
  "rewrites": [
    { "source": "/js/script.js", "destination": "https://events.blitzsicht.com/js/${PA}.js" },
    { "source": "/api/event", "destination": "${ZAEHLER_ZIEL}" }
  ],
  "redirects": []
}
`;
const typen = (/** @type {string} */ raw) => checkZaehler(raw).map((i) => i.type);

test('meldet eine Seite, die ohne Besucheradresse zählt, und nennt den Befehl', () => {
  const [issue, ...rest] = checkZaehler(ALT);
  assert.equal(issue.type, 'zaehler_ohne_besucheradresse');
  assert.match(issue.details, /--nur-adresse --apply/);
  assert.deepEqual(rest, []);
});

test('schweigt bei einer Seite ohne Zählung, bei der Regel samt Rückfall und bei kaputtem JSON', () => {
  assert.deepEqual(typen('{ "headers": [] }'), []);
  assert.deepEqual(typen(mitZaehlerRegel(ALT)), []);
  assert.deepEqual(typen('{ kaputt'), []);
});

test('jede Abweichung der Regel wird gemeldet', () => {
  /** @type {[string, (v: any) => void, string][]} */
  const faelle = [
    ['anhängen statt setzen', (v) => { v.routes[0].transforms[0].op = 'append'; }, 'zaehler_regel_abweichend'],
    ['andere Quelle', (v) => { v.routes[0].has[0].key = 'x-forwarded-for'; }, 'zaehler_regel_abweichend'],
    ['anderes Ziel', (v) => { v.routes[0].dest = 'https://stats.blitzsicht.com/api/event'; }, 'zaehler_regel_abweichend'],
    ['andere Kopfzeile', (v) => { v.routes[0].transforms[0].target.key = 'x-real-ip'; }, 'zaehler_regel_abweichend'],
    ['doppelt', (v) => { v.routes.push(zaehlerRegel()); }, 'zaehler_regel_abweichend'],
    ['Rückfall entfernt', (v) => { v.rewrites = []; }, 'zaehler_rueckfall_fehlt'],
  ];
  for (const [name, kaputt, erwartet] of faelle) {
    const v = JSON.parse(mitZaehlerRegel(ALT));
    kaputt(v);
    assert.deepEqual(typen(JSON.stringify(v)), [erwartet], name);
  }
});

test('Einfügen lässt jede vorhandene Zeile stehen und ist beim zweiten Mal wirkungslos', () => {
  const neu = mitZaehlerRegel(ALT);
  assert.deepEqual(JSON.parse(neu).routes, [zaehlerRegel()]);
  const zeilen = neu.split('\n');
  assert.deepEqual(ALT.split('\n').filter((z) => !zeilen.includes(z)), []);
  assert.equal(mitZaehlerRegel(neu), neu);
});

test('Einfügen bricht ab, statt zu raten: keine Zählung, fremder routes-Block', () => {
  assert.throws(() => mitZaehlerRegel('{ "rewrites": [] }'), /Erst die Zählung verdrahten/);
  const fremd = JSON.stringify({ ...JSON.parse(ALT), routes: [{ src: '/alt', dest: '/neu' }] });
  assert.throws(() => mitZaehlerRegel(fremd), /von Hand/);
});

/** @param {string} vercel @param {string[]} args */
function fahre(vercel, ...args) {
  const repo = mkdtempSync(join(tmpdir(), 'zaehler-'));
  writeFileSync(join(repo, 'vercel.json'), vercel);
  const r = spawnSync(process.execPath, [SKRIPT, '--repo', repo, ...args], { encoding: 'utf8' });
  return { rc: r.status, aus: r.stdout + r.stderr, danach: readFileSync(join(repo, 'vercel.json'), 'utf8') };
}

test('Skript, --nur-adresse: ohne --apply bleibt die Datei, mit --apply kommt nur die Regel dazu', () => {
  const probe = fahre(ALT, '--nur-adresse');
  assert.equal(probe.rc, 0, probe.aus);
  assert.equal(probe.danach, ALT);
  const echt = fahre(ALT, '--nur-adresse', '--apply');
  assert.equal(echt.rc, 0, echt.aus);
  assert.equal(echt.danach, mitZaehlerRegel(ALT));
  assert.match(echt.aus, /Datenschutzerklärung/);
});

test('Skript, --nur-adresse: eine Seite ohne Zählung wird rot statt still übersprungen', () => {
  const r = fahre('{ "rewrites": [] }', '--nur-adresse', '--apply');
  assert.equal(r.rc, 1);
  assert.equal(r.danach, '{ "rewrites": [] }');
});

test('Skript, neue Seite: --pa setzt Weiterleitungen und Regel, eine alte Seite gilt nicht mehr als fertig', () => {
  const neu = fahre('{ "headers": [] }', '--pa', PA, '--apply');
  assert.equal(neu.rc, 0, neu.aus);
  assert.deepEqual(typen(neu.danach), []);
  assert.equal(JSON.parse(neu.danach).routes.length, 1);
  const alt = fahre(ALT, '--pa', PA, '--apply');
  assert.equal(JSON.parse(alt.danach).routes.length, 1, 'nur die Rewrites geprüft, die Regel übersehen');
  assert.match(fahre(neu.danach, '--pa', PA, '--apply').aus, /bereits korrekt/);
});
