import test from 'node:test';
import assert from 'node:assert/strict';
import { topRuns } from '../src/game/topRuns';

const g = (t: number, score: number, board = 'a') => ({ t, score, board, ok: 1, err: 0 });

test('top 5 du même niveau, du meilleur au moins bon, la partie qui vient de finir marquée', () => {
  const v = topRuns([g(1, 100), g(2, 900, 'b'), g(3, 300), g(4, 200)], 'a');
  assert.deepEqual(v.rows.map((r) => r.score), [300, 200, 100]);
  assert.deepEqual(v.rows.map((r) => r.current), [false, true, false]);
  assert.equal(v.toBeat, 101);
  assert.equal(v.record, false);
});

test('record battu : première place et au moins une partie avant', () => {
  const v = topRuns([g(1, 100), g(2, 250)], 'a');
  assert.equal(v.record, true);
  assert.equal(v.toBeat, 0);
});

test('première partie : ni record fêté, ni écart', () => {
  const v = topRuns([g(1, 100)], 'a');
  assert.equal(v.record, false);
  assert.equal(v.toBeat, 0);
});

test('égaler le record n’est pas le battre : il reste 1 point', () => {
  const v = topRuns([g(1, 100), g(2, 100)], 'a');
  assert.equal(v.record, false);
  assert.equal(v.toBeat, 1);
});

test('partie classée au-delà de la 5e place : elle reste visible à son rang', () => {
  const v = topRuns([1, 2, 3, 4, 5, 6].map((i) => g(i, 700 - i * 100)), 'a');
  assert.equal(v.rows.length, 5);
  assert.deepEqual(v.rows[4], { rank: 6, score: 100, t: 6, current: true });
});

test('scores à zéro ignorés', () => {
  assert.deepEqual(topRuns([g(1, 0)], 'a').rows, []);
});
