import { test } from 'node:test';
import assert from 'node:assert/strict';
import { busLevel, DEFAULT_PREFS, sanitizePrefs } from '../src/game/sound/prefs';

test('la musique est éteinte par défaut : rien ne démarre tout seul', () => {
  assert.equal(DEFAULT_PREFS.music, false);
});
test('les sons du site sont plus doux que les bruitages de jeu', () => {
  assert.ok(DEFAULT_PREFS.ui < DEFAULT_PREFS.game);
});
test('un contenu abîmé retombe sur les valeurs par défaut', () => {
  assert.deepEqual(sanitizePrefs(null), DEFAULT_PREFS);
  assert.deepEqual(sanitizePrefs('x'), DEFAULT_PREFS);
  assert.deepEqual(sanitizePrefs({ master: 'fort', game: NaN, ui: undefined, music: 'oui' }), DEFAULT_PREFS);
});
test('les volumes restent entre 0 et 1', () => {
  const p = sanitizePrefs({ master: 7, game: -2, ui: 0.4, music: true });
  assert.equal(p.master, 1);
  assert.equal(p.game, 0);
  assert.equal(p.ui, 0.4);
  assert.equal(p.music, true);
});
test('le niveau d’un canal est le produit du général et du canal', () => {
  const p = { master: 0.5, game: 1, ui: 0.6, music: false };
  assert.ok(Math.abs(busLevel(p, 'game') - 0.5) < 1e-9);
  assert.ok(Math.abs(busLevel(p, 'ui') - 0.3) < 1e-9);
  assert.equal(busLevel({ ...p, master: 0 }, 'ui'), 0);
});
