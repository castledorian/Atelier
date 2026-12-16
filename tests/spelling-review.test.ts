import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONSOL_DAYS, CONSOL_MAX, addDays, afterGame, cleanState, dueIds } from '../src/game/spelling/review';
import { RETRY_MAX } from '../src/game/spelling/engine';

const D0 = '2026-12-16';
const none = new Set<string>();

test('révision espacée : une phrase ratée revient à la partie suivante', () => {
  const st = afterGame({ retry: [], consol: [] }, new Set(['a', 'b']), ['b'], D0);
  assert.deepEqual(st.retry, ['b']);
  assert.deepEqual(dueIds(st, D0), ['b']);
});

test('révision espacée : revue et réussie, elle revient une dernière fois 3 jours plus tard, pas avant', () => {
  const st = afterGame({ retry: ['b'], consol: [] }, new Set(['b', 'c']), [], D0);
  assert.deepEqual(st.retry, []);
  assert.deepEqual(st.consol, [{ id: 'b', due: addDays(D0, CONSOL_DAYS) }]);
  assert.deepEqual(dueIds(st, D0), [], 'pas le jour même');
  assert.deepEqual(dueIds(st, addDays(D0, 2)), [], 'pas avant 3 jours');
  assert.deepEqual(dueIds(st, addDays(D0, 3)), ['b']);
});

test('révision espacée : révisée et réussie une seconde fois, elle sort pour de bon', () => {
  const day = addDays(D0, 3);
  const st = afterGame({ retry: [], consol: [{ id: 'b', due: day }] }, new Set(['b']), [], day);
  assert.deepEqual(st, { retry: [], consol: [] });
});

test('révision espacée : ratée à la révision, elle repart au début du circuit', () => {
  const day = addDays(D0, 3);
  const st = afterGame({ retry: [], consol: [{ id: 'b', due: day }] }, new Set(['b']), ['b'], day);
  assert.deepEqual(st.retry, ['b']);
  assert.deepEqual(st.consol, []);
});

test('révision espacée : une phrase non jouée reste en attente, dans les deux listes', () => {
  const st = afterGame({ retry: ['r'], consol: [{ id: 'c', due: D0 }] }, new Set(['x']), [], D0);
  assert.deepEqual(st.retry, ['r']);
  assert.deepEqual(st.consol, [{ id: 'c', due: D0 }]);
});

test('révision espacée : plafonds respectés et pas de doublon entre les listes', () => {
  const many = Array.from({ length: 30 }, (_, i) => `m${i}`);
  const st = afterGame({ retry: [], consol: [] }, new Set(many), many, D0);
  assert.ok(st.retry.length <= RETRY_MAX);
  const big = afterGame({ retry: many.slice(0, RETRY_MAX), consol: [] }, new Set(many.slice(0, RETRY_MAX)), [], D0);
  assert.ok(big.consol.length <= CONSOL_MAX);
  assert.ok(dueIds({ retry: ['a', 'b'], consol: [{ id: 'a', due: D0 }, { id: 'z', due: D0 }] }, D0).length === 3);
  assert.ok(dueIds({ retry: many, consol: [{ id: 'q', due: D0 }] }, D0).length <= RETRY_MAX);
});

test('révision espacée : un état abîmé sur l’appareil ne casse rien', () => {
  assert.deepEqual(cleanState(null), { retry: [], consol: [] });
  assert.deepEqual(cleanState('x'), { retry: [], consol: [] });
  const c = cleanState({ retry: ['a', 3, 'a'], consol: [{ id: 'k', due: 'demain' }, { id: 'k', due: D0 }, { id: 'k', due: D0 }, null] });
  assert.deepEqual(c.retry, ['a']);
  assert.deepEqual(c.consol, [{ id: 'k', due: D0 }]);
});

test('révision espacée : addDays passe bien les fins de mois et d’année', () => {
  assert.equal(addDays('2026-12-30', 3), '2027-01-02');
  assert.equal(addDays('2026-02-27', 3), '2026-03-02');
  void none;
});
