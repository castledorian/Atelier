import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

// Chaque rubrique (Comment jouer, Scores…) remonte un nouveau voile : un fondu depuis l'opacité 0
// laisserait voir le jeu derrière à chaque tap (flash sur téléphone).
test('le voile des menus de jeu ne rejoue aucun fondu', () => {
  const css = readFileSync(new URL('../src/styles/v2/menus.css', import.meta.url), 'utf8');
  const bloc = /\n\.overlay--menu\s*\{([^}]*)\}/.exec(css);
  assert.ok(bloc, 'règle .overlay--menu introuvable');
  assert.match(bloc[1], /animation:\s*none\s*;/);
});
