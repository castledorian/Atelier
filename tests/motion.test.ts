import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shouldAnimate } from '../src/game/inkGeometry';

test('transition d’encre : coupée si les animations sont désactivées, ou si l’onglet est masqué', () => {
  assert.equal(shouldAnimate(false, false), true);
  assert.equal(shouldAnimate(true, false), false);
  assert.equal(shouldAnimate(false, true), false);
});
