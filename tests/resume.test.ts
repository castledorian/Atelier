import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickResume, whenLabel } from '../src/game/resume';
import type { SessionInfo } from '../src/server/types';

const session = (over: Partial<SessionInfo>): SessionInfo => ({
  id: 's1',
  title: 'Les accords',
  game: 'spelling',
  config: {},
  max_attempts: 3,
  attempts_used: 0,
  best_score: null,
  active: true,
  ...over,
});
const all = () => true;

test('une séance de classe à faire passe avant le dernier jeu', () => {
  const r = pickResume([session({})], { game: 'math', at: 1 }, all);
  assert.deepEqual(r, { kind: 'session', game: 'spelling', title: 'Les accords', left: 3, count: 1 });
});

test('une séance épuisée ou fermée ne compte pas', () => {
  const r = pickResume([session({ attempts_used: 3 }), session({ id: 's2', active: false })], { game: 'math', at: 1 }, all);
  assert.deepEqual(r, { kind: 'last', game: 'math', at: 1 });
});

test('plusieurs séances : la première, avec le nombre total', () => {
  const r = pickResume([session({}), session({ id: 's2', game: 'memory', attempts_used: 1 })], null, all);
  assert.equal(r?.kind, 'session');
  assert.equal(r?.kind === 'session' && r.count, 2);
});

test('un dernier jeu absent du niveau choisi n’est pas proposé', () => {
  assert.equal(
    pickResume([], { game: 'facteur', at: 1 }, (g) => g !== 'facteur'),
    null,
  );
});

test('rien de connu : pas de reprise', () => {
  assert.equal(pickResume(null, null, all), null);
});

test('date de la dernière partie en mots simples', () => {
  const now = new Date('2026-12-15T15:00:00+01:00').getTime();
  assert.equal(whenLabel(new Date('2026-12-15T09:00:00+01:00').getTime(), now), 'aujourd’hui');
  assert.equal(whenLabel(new Date('2026-12-14T18:00:00+01:00').getTime(), now), 'hier');
  assert.equal(whenLabel(new Date('2026-12-11T18:00:00+01:00').getTime(), now), 'il y a 4 jours');
  assert.equal(whenLabel(new Date('2026-11-02T18:00:00+01:00').getTime(), now), 'le 2 novembre');
});
