import { test } from 'node:test';
import assert from 'node:assert/strict';
import { installFakeStorage } from './helpers';
import { loadLastGame, noteGame, setGoutteOwner } from '../src/game/goutte/store';

installFakeStorage();

test('le dernier jeu joué est gardé, avec sa date', () => {
  setGoutteOwner('eleve-reprise');
  assert.equal(loadLastGame(), null);
  noteGame('math', 'cm1-standard', 10, 30, 1_000);
  noteGame('spelling', 'cm1-standard', 10, 45, 2_000);
  assert.deepEqual(loadLastGame(), { game: 'spelling', at: 2_000 });
});

test('une partie de moins de 20 secondes ne compte pas', () => {
  setGoutteOwner('eleve-court');
  noteGame('memory', 'cm1', 5, 12, 3_000);
  assert.equal(loadLastGame(), null);
});

test('chaque élève a son propre dernier jeu (tablette partagée)', () => {
  setGoutteOwner('eleve-a');
  noteGame('lexique', 'cm1', 5, 60, 4_000);
  setGoutteOwner('eleve-b');
  assert.equal(loadLastGame(), null);
  setGoutteOwner('eleve-a');
  assert.equal(loadLastGame()?.game, 'lexique');
});

test('une valeur abîmée est ignorée', () => {
  setGoutteOwner('eleve-abime');
  localStorage.setItem('atelier.last.v1:eleve-abime', '{"game":"inconnu","at":5}');
  assert.equal(loadLastGame(), null);
});
