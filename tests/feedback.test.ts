import { test } from 'node:test';
import assert from 'node:assert/strict';
import { juiceFor, scaledCount } from '../src/game/feedback';

const TIERS = [1, 2, 3, 4, 5, 6];

test('Feedback : à ×1, rien ne change par rapport à avant (valeurs historiques)', () => {
  const j = juiceFor(1);
  assert.equal(j.tier, 1);
  assert.equal(j.burst, 1);
  assert.equal(j.shake, 3, 'tremblement d’une bonne réponse à Course à l’encre et au Cartographe');
  assert.equal(j.hitStop, 0);
  assert.equal(j.pitch, 1);
  assert.equal(j.amp, 1, 'tremblement léger des jeux en HTML : 3 px et ×1,006 comme avant');
  assert.equal(scaledCount(20, 1), 20);
  assert.equal(scaledCount(9, 1), 9);
});

test('Feedback : chaque palier sonne un peu plus fort que le précédent, jamais moins', () => {
  for (const key of ['burst', 'shake', 'hitStop', 'pitch', 'amp'] as const) {
    for (let i = 1; i < TIERS.length; i++) {
      assert.ok(juiceFor(TIERS[i])[key] >= juiceFor(TIERS[i - 1])[key], `${key} au palier ×${TIERS[i]}`);
    }
  }
  assert.ok(juiceFor(6).burst > juiceFor(1).burst);
  assert.ok(juiceFor(6).shake > juiceFor(1).shake);
  assert.ok(juiceFor(6).pitch > juiceFor(1).pitch);
});

test('Feedback : la récompense reste sobre, bien en dessous d’une erreur', () => {
  const top = juiceFor(6);
  assert.ok(top.burst <= 1.9, `particules ×${top.burst}`);
  assert.ok(top.shake <= 7 && top.shake < 12, 'une erreur secoue à 12 à Course à l’encre');
  assert.ok(top.hitStop <= 0.048 && top.hitStop < 0.09, 'une erreur fige 90 ms');
  assert.ok(top.pitch < 1.6, 'environ une quinte, jamais strident');
  assert.ok(top.amp <= 2.25);
  assert.equal(juiceFor(2).hitStop, 0, 'pas de pause d’impact avant le palier ×3');
  assert.ok(juiceFor(3).hitStop > 0);
});

test('Feedback : paliers hors bornes ou invalides ramenés entre ×1 et ×6', () => {
  assert.deepEqual(juiceFor(0), juiceFor(1));
  assert.deepEqual(juiceFor(-3), juiceFor(1));
  assert.deepEqual(juiceFor(NaN), juiceFor(1));
  assert.deepEqual(juiceFor(99), juiceFor(6));
  assert.deepEqual(juiceFor(Infinity), juiceFor(1));
  assert.deepEqual(juiceFor(2.6), juiceFor(3));
});

test('Feedback : nombre de particules adapté au palier, jamais nul', () => {
  assert.equal(scaledCount(20, 6), 38);
  assert.equal(scaledCount(9, 6), 17);
  assert.ok(scaledCount(20, 4) > scaledCount(20, 2));
  assert.equal(scaledCount(0, 6), 1);
  assert.equal(scaledCount(1, 1), 1);
});

test('Feedback : la hauteur du son monte de 1,5 demi-ton par palier (×6 ≈ une quinte)', () => {
  assert.ok(Math.abs(juiceFor(2).pitch - Math.pow(2, 1.5 / 12)) < 1e-12);
  const semitones = 12 * Math.log2(juiceFor(6).pitch);
  assert.ok(Math.abs(semitones - 7.5) < 1e-9, `${semitones} demi-tons`);
});
