#!/usr/bin/env node
/**
 * Tests für registry-add-customer.mjs: `--business-type` ist Pflicht, kein stiller Standard.
 * Läuft als eigener Prozess gegen eine Registry im Temp-Ordner.
 *
 * Ausführen:  node --test scripts/onboard/registry-add-customer.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const SKRIPT = resolve(import.meta.dirname, 'registry-add-customer.mjs');

/** @param {string[]} args */
function lauf(args) {
  const registry = join(mkdtempSync(join(tmpdir(), 'registry-')), 'customer-registry.json');
  writeFileSync(registry, JSON.stringify({ schema_version: 7, customers: [] }, null, 2) + '\n');
  const r = spawnSync(process.execPath, [SKRIPT, '--slug', 'muster', '--domain', 'muster.test', '--registry', registry, ...args], { encoding: 'utf8' });
  return { rc: r.status, text: r.stdout + r.stderr, kunden: JSON.parse(readFileSync(registry, 'utf8')).customers };
}

test('ohne --business-type: Abbruch, nichts geschrieben, Meldung nennt Werte und Beispiel', () => {
  for (const args of [['--apply'], ['--apply', '--business-type', ''], ['--apply', '--business-type']]) {
    const e = lauf(args);
    assert.equal(e.rc, 1, args.join(' '));
    assert.deepEqual(e.kunden, []);
    assert.match(e.text, /--business-type <typ> ist Pflicht/);
    assert.match(e.text, /plumber/);
    assert.match(e.text, /Beispiel: --business-type plumber/);
  }
});

test('mit --business-type: der angegebene Wert steht in der Registry', () => {
  const e = lauf(['--apply', '--business-type', 'plumber']);
  assert.equal(e.rc, 0, e.text);
  assert.equal(e.kunden[0].business_type, 'plumber');
  assert.doesNotMatch(e.text, /veraltet|Tippfehler/);
});

test('Branche ohne eigenen Typ geht durch, mit Hinweis; Schreibfehler im Format nicht', () => {
  const frei = lauf(['--apply', '--business-type', 'facility-service']);
  assert.equal(frei.kunden[0].business_type, 'facility-service');
  assert.match(frei.text, /keinen eigenen schema\.org-Typ/);
  const falsch = lauf(['--apply', '--business-type', 'Facility Service']);
  assert.equal(falsch.rc, 1);
  assert.deepEqual(falsch.kunden, []);
});

test('professional-service bleibt möglich, aber nur ausdrücklich und mit Hinweis', () => {
  const e = lauf(['--apply', '--business-type', 'professional-service']);
  assert.equal(e.kunden[0].business_type, 'professional-service');
  assert.match(e.text, /veraltet/);
});

test('die Vorschlagsliste entspricht TYPE_MAP in src/schema/local-business.ts', () => {
  const quelle = readFileSync(resolve(import.meta.dirname, '../../src/schema/local-business.ts'), 'utf8');
  const map = quelle.match(/const TYPE_MAP[^{]*\{([\s\S]*?)\n\};/)?.[1] ?? '';
  const kennungen = [...map.matchAll(/^\s*"?([a-z-]+)"?:/gm)].map((m) => m[1]).filter((k) => k !== 'professional-service');
  assert.ok(kennungen.length > 10, 'TYPE_MAP gelesen');
  const liste = lauf([]).text.match(/schema\.org-Typ: (.*)/)?.[1].split(', ') ?? [];
  assert.deepEqual(liste.sort(), kennungen.sort());
});
