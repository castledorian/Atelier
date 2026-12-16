import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const dir = new URL('../src/styles/', import.meta.url).pathname;
const files = [...readdirSync(dir).filter((f) => f.endsWith('.css')).map((f) => join(dir, f)), ...readdirSync(join(dir, 'v2')).filter((f) => f.endsWith('.css')).map((f) => join(dir, 'v2', f))];
const sombre = readFileSync(join(dir, 'v2', 'sombre.css'), 'utf8');

test('chaque surface ou texte « --s-… / --t-… » utilisé a son équivalent en mode sombre', () => {
  const used = new Set<string>();
  for (const f of files) {
    if (f.endsWith('sombre.css')) continue;
    for (const m of readFileSync(f, 'utf8').matchAll(/var\((--[st]-[0-9a-f-]+),/g)) used.add(m[1]);
  }
  assert.ok(used.size > 10, 'des variables doivent être utilisées');
  const missing = [...used].filter((v) => !new RegExp(`^\\s*${v}\\s*:`, 'm').test(sombre));
  assert.deepEqual(missing, []);
});

test('le thème sombre ne laisse pas d’encre fixe sur les propriétés de texte et de trait', () => {
  const left: string[] = [];
  for (const f of files) {
    if (f.endsWith('sombre.css')) continue;
    readFileSync(f, 'utf8').split('\n').forEach((l, i) => {
      if (/^\s*(color|border[a-z-]*|outline[a-z-]*)\s*:/.test(l) && /rgba\(\s*27\s*,\s*25\s*,\s*21/.test(l)) left.push(`${f}:${i + 1}`);
    });
  }
  assert.deepEqual(left, []);
});
