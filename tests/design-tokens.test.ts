import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Cliquet de cohérence (v1.111) : le nombre de valeurs différentes pour les points de rupture, les coins et les couleurs
 * en dur ne doit jamais remonter. Quand on en retire, on abaisse la limite ici. Les nouveaux composants passent par
 * les jetons de src/styles/v2/tokens.css (--rayon-…, --texte-…, --esp-…).
 */
const dir = new URL('../src/styles/', import.meta.url).pathname;
const files = [...readdirSync(dir).filter((f) => f.endsWith('.css')).map((f) => join(dir, f)), ...readdirSync(join(dir, 'v2')).filter((f) => f.endsWith('.css')).map((f) => join(dir, 'v2', f))];
const all = files.map((f) => readFileSync(f, 'utf8')).join('\n');
const tokens = readFileSync(join(dir, 'v2', 'tokens.css'), 'utf8');

const distinct = (re: RegExp) => new Set([...all.matchAll(re)].map((m) => m[0])).size;

test('les jetons de coins et de texte existent', () => {
  for (const v of ['--rayon-xs', '--rayon-s', '--rayon-m', '--rayon-l', '--rayon-xl', '--rayon-xxl', '--texte-mention', '--texte-detail', '--texte-compact', '--texte-standard', '--texte-article', '--texte-chapo']) {
    assert.match(tokens, new RegExp(`${v}:`), v);
  }
});

test('points de rupture : pas plus de 20 valeurs différentes', () => {
  assert.ok(distinct(/@media \((?:max|min)-width: ?\d+px\)/g) <= 20);
});

test('coins : pas plus de 13 valeurs en pixels écrites en dur', () => {
  assert.ok(distinct(/border-radius: ?\d+(?:\.\d+)?px/g) <= 13);
});

test('couleurs : pas plus de 207 hexadécimaux écrits en dur', () => {
  assert.ok(distinct(/#[0-9a-fA-F]{6}\b/g) <= 207);
});

test('tailles de texte : au plus 15 valeurs en pixels écrites en dur', () => {
  assert.ok(distinct(/font-size: ?\d+(?:\.\d+)?px/g) <= 15);
});
