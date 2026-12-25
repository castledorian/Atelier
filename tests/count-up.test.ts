import test from 'node:test';
import assert from 'node:assert/strict';
import { countAt } from '../src/game/countUp';

test('le score monte de 0 à sa valeur exacte, sans jamais la dépasser ni redescendre', () => {
  assert.equal(countAt(3200, 0), 0);
  assert.equal(countAt(3200, 1), 3200);
  assert.equal(countAt(3200, 7), 3200);
  let avant = 0;
  for (let p = 0; p <= 1; p += 0.05) {
    const v = countAt(3200, p);
    assert.ok(v >= avant && v <= 3200);
    avant = v;
  }
});
