import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CarteRun } from '../src/game/carte/rules';
import { placesFor } from '../src/game/carte/places';

test('les lieux à revoir passent en tête de la première carte', () => {
  const pool = placesFor('france', 'cm1');
  const ids = pool.filter((p) => p.tier === 1).slice(0, 3).map((p) => p.id);
  const run = new CarteRun('france', 'cm1', 'apprenti', () => 0.5, 0, ids);
  run.next(0);
  for (const id of ids) assert.ok(run.queue.some((p) => p.id === id), id);
});

test('identifiants inconnus ignorés', () => {
  const run = new CarteRun('france', 'cm1', 'apprenti', () => 0.5, 0, ['france:nimporte']);
  run.next(0);
  assert.ok(run.queue.length > 0);
});
