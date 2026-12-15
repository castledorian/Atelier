import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AMP_END, MAX_LAG, T, ampAtTime, coverRadius, farthestCorner, lagAt, makeSeed, makeStreaks, radiusAtTime, revealY, shouldAnimate, wobble } from '../src/game/inkGeometry';

/** Générateur déterministe pour des tests reproductibles. */
const seeded = (n: number) => () => {
  n = (n * 1664525 + 1013904223) % 4294967296;
  return n / 4294967296;
};

test('farthestCorner : le coin le plus éloigné, quel que soit le point de départ', () => {
  assert.equal(farthestCorner(1000, 600, 0, 0), Math.hypot(1000, 600));
  assert.equal(farthestCorner(1000, 600, 1000, 600), Math.hypot(1000, 600));
  assert.equal(farthestCorner(1000, 600, 500, 300), Math.hypot(500, 300));
});

test('wobble reste entre -1 et 1 : la tache ne s’écarte jamais plus que prévu du rond', () => {
  const seed = makeSeed(seeded(7));
  assert.ok(Math.abs(seed.reduce((a, h) => a + h.w, 0) - 1) < 1e-9);
  for (let i = 0; i < 720; i++) {
    const v = wobble((i / 720) * Math.PI * 2, seed, i * 0.01);
    assert.ok(v >= -1 && v <= 1, `wobble hors bornes : ${v}`);
  }
});

test('la tache couvre tout l’écran : même à son creux le plus profond, elle atteint le coin le plus éloigné', () => {
  for (const [w, h, x, y] of [
    [1440, 900, 10, 10],
    [390, 844, 195, 400],
    [820, 1180, 810, 1170],
    [1920, 1080, 960, 540],
  ] as const) {
    const end = coverRadius(w, h, x, y, AMP_END);
    assert.ok(end * (1 - AMP_END) >= farthestCorner(w, h, x, y), `${w}x${h} en (${x},${y})`);
  }
});

test('radiusAtTime : nul pendant la chute, croît sans jamais reculer, atteint le rayon final à la couverture', () => {
  const end = coverRadius(1440, 900, 700, 400, AMP_END);
  assert.equal(radiusAtTime(0, 70, end), 0);
  assert.equal(radiusAtTime(T.drop, 70, end), 0);
  let prev = 0;
  for (let t = 0; t <= T.cover; t += 10) {
    const r = radiusAtTime(t, 70, end);
    assert.ok(r >= prev - 1e-9, `recul à ${t} ms`);
    prev = r;
  }
  assert.ok(Math.abs(radiusAtTime(T.cover, 70, end) - end) < 1e-6);
  assert.ok(Math.abs(radiusAtTime(T.splat, 70, end) - 70) < 1e-6);
});

test('ampAtTime décroît de l’impact à la couverture', () => {
  assert.ok(ampAtTime(T.drop) > ampAtTime(T.cover));
  assert.ok(Math.abs(ampAtTime(T.cover) - AMP_END) < 1e-9);
});

test('revealY : tout est couvert au début, plus rien à la fin, et l’encre ne remonte jamais', () => {
  const streaks = makeStreaks(seeded(3), 1440);
  for (let x = 0; x <= 1440; x += 6) {
    const lag = lagAt(x, streaks, 1.3);
    assert.ok(lag >= 0 && lag <= MAX_LAG, `retard hors bornes en ${x}`);
    assert.equal(revealY(0, lag, 900), 0);
    assert.ok(revealY(1, lag, 900) >= 900, 'il reste de l’encre à l’écran à la fin');
    let prev = 0;
    for (let p = 0; p <= 1; p += 0.02) {
      const y = revealY(p, lag, 900);
      assert.ok(y >= prev - 1e-9);
      prev = y;
    }
  }
});

test('shouldAnimate : pas d’animation si la réduction des animations est demandée, ni si l’onglet est masqué', () => {
  assert.equal(shouldAnimate(false, false), true);
  assert.equal(shouldAnimate(true, false), false);
  assert.equal(shouldAnimate(false, true), false);
});
