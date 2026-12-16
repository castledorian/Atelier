import assert from 'node:assert/strict';
import test from 'node:test';
import { ringLayout } from '../src/game/boss/ring';

const SIZES: Array<[number, number]> = [
  [343, 440],
  [760, 480],
  [1000, 560],
  [1500, 700],
];

test('chaque élève a une place, dans la scène', () => {
  for (const [W, H] of SIZES) {
    for (const n of [1, 2, 5, 12, 24, 30, 36]) {
      const r = ringLayout(W, H, n, 7);
      assert.equal(r.spots.length, n, `${n} élèves sur ${W}x${H}`);
      for (const p of r.spots) {
        assert.ok(p.x - p.size / 2 >= -1 && p.x + p.size / 2 <= W + 1, `largeur ${W}x${H} n=${n} x=${p.x} s=${p.size}`);
        assert.ok(p.y <= H, `bas ${W}x${H} n=${n}`);
        assert.ok(p.y - p.size * 0.8 - 20 >= -1, `haut (nom compris) ${W}x${H} n=${n} y=${p.y} s=${p.size}`);
      }
    }
  }
});

test('plus la classe est petite, plus les personnages sont grands', () => {
  const small = ringLayout(1000, 560, 4, 6).spots[0].size;
  const big = ringLayout(1000, 560, 30, 6).spots[0].size;
  assert.ok(small > big);
});

test('les personnages ne se marchent pas dessus sur un même rang', () => {
  const r = ringLayout(1000, 560, 20, 6);
  for (let i = 0; i < r.spots.length; i++) {
    for (let j = i + 1; j < r.spots.length; j++) {
      const a = r.spots[i];
      const b = r.spots[j];
      const dx = Math.abs(a.x - b.x);
      const dy = Math.abs(a.y - b.y);
      assert.ok(dx > a.size * 0.3 || dy > a.size * 0.35, `places ${i} et ${j} trop proches`);
    }
  }
});

test('sans élève, une place existe quand même', () => {
  assert.equal(ringLayout(800, 500, 0).spots.length, 1);
});
