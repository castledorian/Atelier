import { test } from 'node:test';
import assert from 'node:assert/strict';
import { topError, MATH_HELP, SPELLING_HELP, helpFor, HELP_FALLBACK } from '../src/game/classAdvice';
import type { ErrRow } from '../src/game/classAdvice';
import { MATH_FAMILIES } from '../src/game/itemstats';
import { rulesOf } from '../src/game/encre/rules';

const row = (p: Partial<ErrRow>): ErrRow => ({ game: 'math', kind: 'rule', item: 'tables', label: 'Tables', players: 3, shown: 40, wrong: 10, err: 25, picks: {}, ...p });

test('toutes les familles de calcul et d’orthographe ont un conseil', () => {
  for (const k of Object.keys(MATH_FAMILIES)) assert.ok(MATH_HELP[k], k);
  for (const k of rulesOf('orthographe')) assert.ok(SPELLING_HELP[k], k);
  for (const h of [...Object.values(MATH_HELP), ...Object.values(SPELLING_HELP)]) assert.ok(h.steps.length >= 2 && h.steps.length <= 3 && h.why.length > 20);
});

test('l’erreur n°1 est la famille avec le plus d’erreurs, et son exemple le plus raté', () => {
  const rows = [
    row({ item: 'add', label: 'Additions', wrong: 6, shown: 30 }),
    row({ item: 'tables', label: 'Tables', wrong: 18, picks: { '54': 5, '48': 2 } }),
    row({ kind: 'item', item: '7 × 8', label: '7 × 8', wrong: 7, picks: { '54': 5 } }),
    row({ kind: 'item', item: '12 + 15', label: '12 + 15', wrong: 9 }),
  ];
  const t = topError('math', rows)!;
  assert.equal(t.family, 'tables');
  assert.equal(t.share, 75);
  assert.equal(t.example?.label, '7 × 8');
  assert.deepEqual(t.picks, { '54': 5, '48': 2 });
});

test('pas d’erreur n°1 avec trop peu d’erreurs', () => {
  assert.equal(topError('math', [row({ wrong: 4 })]), null);
  assert.equal(topError('spelling', [row({ wrong: 20 })]), null);
});

test('orthographe : exemple rattaché par l’identifiant, famille inconnue = conseil générique', () => {
  const rows = [row({ game: 'spelling', item: 'jumeaux', label: 'Mots qui sonnent pareil', wrong: 9 }), row({ game: 'spelling', kind: 'item', item: 'jumeaux-ab12', label: 'Il a mangé', wrong: 4 }), row({ game: 'spelling', kind: 'item', item: 'accordeur-cd34', label: 'Autre', wrong: 8 })];
  assert.equal(topError('spelling', rows)?.example?.label, 'Il a mangé');
  assert.equal(helpFor('math', 'inconnue'), HELP_FALLBACK);
});

import { firstStepByLabel } from '../src/game/classAdvice';
test('premier geste retrouvé par le nom de la famille', () => {
  assert.ok(firstStepByLabel('math', MATH_FAMILIES.tables));
  assert.ok(firstStepByLabel('spelling', 'Les accords'));
  assert.equal(firstStepByLabel('facteur', 'Mots du niveau 1'), null);
  assert.equal(firstStepByLabel('math', 'inconnu'), null);
});

test('les exercices précis ratés de la famille, avec la mauvaise réponse', () => {
  const rows = [
    row({ item: 'tables', label: 'Tables', wrong: 18 }),
    row({ kind: 'item', item: '7 × 8', label: '7 × 8', wrong: 7, picks: { '54': 5 } }),
    row({ kind: 'item', item: '6 × 9', label: '6 × 9', wrong: 3, picks: { '56': 2 } }),
    row({ kind: 'item', item: '12 + 15', label: '12 + 15', wrong: 9 }),
  ];
  const t = topError('math', rows)!;
  assert.deepEqual(t.misses.map((m) => m.label), ['7 × 8', '6 × 9']);
  assert.deepEqual(t.misses[0].picks, { '54': 5 });
});
