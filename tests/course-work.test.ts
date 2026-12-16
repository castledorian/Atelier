import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanTables, masteredNow } from '../src/game/course/tables';
import { calcWork, isTableFact, LEVEL_IDS, tableQuestions, travelTime } from '../src/game/course/questions';

test('calcWork : un fait de table ne change rien, un calcul chargé laisse plus de temps', () => {
  assert.equal(calcWork('7 × 8 = ?'), 1);
  assert.ok(calcWork('347 + 99 = ?') > calcWork('7 × 8 = ?'));
  assert.ok(calcWork('0,6 + 2,45 = ?') > calcWork('48 + 29 = ?'));
  assert.ok(calcWork('3/4 de 20 = ?') > 1);
  for (const t of ['1 234 + 5 678 = ?', '12,5 × 100 = ?', 'Double de 38 = ?', '8 × ? = 56']) {
    const w = calcWork(t);
    assert.ok(w >= 1 && w <= 1.25, `${t} : ${w}`);
  }
});

test('travelTime : sans texte, comportement d’avant ; avec texte, jamais plus court', () => {
  for (const l of LEVEL_IDS) {
    for (const n of [0, 10, 47]) {
      assert.equal(travelTime(l, n, 'standard', '7 × 8 = ?'), travelTime(l, n));
      assert.ok(travelTime(l, n, 'standard', '347 + 99 = ?') >= travelTime(l, n));
    }
  }
});

test('isTableFact : reconnaît la table choisie dans les deux sens, ni plus ni moins', () => {
  assert.ok(isTableFact('7 × 8 = ?', 7));
  assert.ok(isTableFact('8 × 7 = ?', 7));
  assert.ok(isTableFact('7 × ? = 42', 7));
  assert.ok(isTableFact('42 ÷ 7 = ?', 7));
  assert.ok(!isTableFact('6 × 8 = ?', 7));
  assert.ok(!isTableFact('17 × 4 = ?', 7));
  assert.ok(!isTableFact('70 + 7 = ?', 7));
});

test('tableQuestions : une table, ses faits dans les deux sens, sans doublon', () => {
  for (const n of [2, 3, 4, 5, 6, 7, 8, 9]) {
    const qs = tableQuestions(n, 12);
    assert.equal(qs.length, 12, `table de ${n}`);
    assert.equal(new Set(qs.map((q) => q.text)).size, 12);
    for (const q of qs) {
      assert.ok(isTableFact(q.text, n), q.text);
      assert.ok(q.near.length >= 2, `${q.text} : erreurs plausibles`);
    }
  }
});

test('tables maîtrisées : seulement un entraînement réussi sans faute sur une table de 2 à 9', () => {
  assert.equal(masteredNow(7, true, 0), true);
  assert.equal(masteredNow(7, true, 1), false);
  assert.equal(masteredNow(7, false, 0), false);
  assert.equal(masteredNow(null, true, 0), false);
  assert.equal(masteredNow(10, true, 0), false);
  assert.deepEqual(cleanTables([9, 2, 2, 'x', 12, 5]), [2, 5, 9]);
  assert.deepEqual(cleanTables('oups'), []);
});
