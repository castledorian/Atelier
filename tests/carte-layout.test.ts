import assert from 'node:assert/strict';
import { test } from 'node:test';
import { glowRadius, startZoom } from '../src/game/carte/layout';

test('Cartographe : ordinateur et paysage gardent la vue d’ensemble', () => {
  assert.equal(startZoom(960, 580, 1000, 882, 3), 1); // France, PC 1280 × 720
  assert.equal(startZoom(1000, 940, 1000, 882, 3), 1); // France, grand écran
  assert.equal(startZoom(800, 300, 1000, 509, 3), 1); // monde, téléphone en paysage
});

test('Cartographe : en portrait, la carte est agrandie pour employer la hauteur, avec un plafond', () => {
  for (const [w, h] of [[1000, 882], [1000, 710], [1000, 509]] as const) {
    const z = startZoom(358, 630, w, h, 4);
    assert.ok(z > 1 && z <= 1.5, `${w}×${h} : ${z}`);
  }
  assert.equal(startZoom(760, 1000, 1000, 710, 4), 1.5);
});

test('Cartographe : le zoom de départ ne dépasse jamais le zoom maximal ni 1 en dessous', () => {
  assert.equal(startZoom(358, 630, 1000, 509, 1.2), 1.2);
  assert.equal(startZoom(358, 630, 1000, 509, 1), 1);
  assert.equal(startZoom(0, 0, 1000, 509, 3), 1);
  assert.equal(startZoom(358, 630, 0, 0, 3), 1);
});

test('Cartographe : la tache de la bonne réponse grandit sans jamais dépasser son rayon maximal', () => {
  const r = [0, 0.25, 0.5, 0.75, 1, 3].map((k) => glowRadius(k, 1));
  for (let i = 1; i < r.length; i++) assert.ok(r[i] >= r[i - 1]);
  assert.equal(r[r.length - 1], 120);
  assert.ok(r[0] > 0 && r[0] < 60);
  assert.equal(glowRadius(1, 1.35), 162);
});
