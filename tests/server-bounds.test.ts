import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { PARCELS } from '../src/game/facteur/rounds';
import { todoFor } from '../src/server/versionLogic';

/** Un colis mal rangé revient une fois : une partie peut compter jusqu'à 2 × PARCELS colis rangés. La borne du serveur doit l'accepter. */
test('Facteur : la borne de colis du serveur accepte le maximum réel, dans tous les fichiers SQL', () => {
  const files = readdirSync('serveur').filter((f) => f.endsWith('.sql'));
  let seen = 0;
  for (const f of files) {
    const m = /if c > (\d+) or w > c then return 'plus de colis/.exec(readFileSync(`serveur/${f}`, 'utf8'));
    if (!m) continue;
    seen++;
    assert.ok(Number(m[1]) >= 2 * PARCELS, `${f} : borne ${m[1]} < ${2 * PARCELS}`);
  }
  assert.ok(seen >= 3);
});

test('mise à jour « refus » proposée aux serveurs qui ne la connaissent pas', () => {
  const todo = todoFor({ version: 23, features: { niveaux: true }, missing: [] });
  assert.ok(todo.some((t) => t.file === 'mise-a-jour-refus.sql'));
  assert.ok(!todoFor({ version: 24, features: { niveaux: true, refus: true }, missing: [] }).some((t) => t.file === 'mise-a-jour-refus.sql'));
});
