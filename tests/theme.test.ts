import test from 'node:test';
import assert from 'node:assert/strict';
import { isThemePref, NEXT_THEME, THEME_LABEL, resolveTheme } from '../src/game/theme';

test('isThemePref accepte seulement les trois choix', () => {
  for (const v of ['auto', 'light', 'dark']) assert.ok(isThemePref(v));
  for (const v of ['', 'Dark', null, undefined, 3]) assert.ok(!isThemePref(v));
});

test('le bouton parcourt auto, clair, sombre puis revient', () => {
  assert.equal(NEXT_THEME.auto, 'light');
  assert.equal(NEXT_THEME.light, 'dark');
  assert.equal(NEXT_THEME.dark, 'auto');
  for (const k of ['auto', 'light', 'dark'] as const) assert.ok(THEME_LABEL[k].length > 0);
});

test('un choix explicite l’emporte sur l’appareil', () => {
  assert.equal(resolveTheme('dark'), 'dark');
  assert.equal(resolveTheme('light'), 'light');
});

test('le clair est le thème par défaut tant que rien n’est choisi', async () => {
  const { savedTheme } = await import('../src/game/theme');
  assert.equal(savedTheme(), 'light');
});
