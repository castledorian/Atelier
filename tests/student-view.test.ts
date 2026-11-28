import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deltaOf, flagOf, focusGame, gameSummaries, missedItems, progressSeries, strengthsAndWeaknesses, summarySentence, trendOf, weeklyActivity } from '../src/game/studentView';
import type { GameRecent, StudentItem, StudentRun } from '../src/game/studentView';

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 10, 26, 12);
const run = (o: Partial<StudentRun>): StudentRun => ({ at: NOW - DAY, game: 'math', mode: 'cm1-standard', kind: 'game', session: false, score: 300, wave: 4, wpm: 0, acc: 80, correct: 20, duration: 100, ...o });
const item = (o: Partial<StudentItem>): StudentItem => ({ game: 'math', level: 'cm1', k: 'rule', item: 'tables', label: 'Tables de multiplication', shown: 20, wrong: 8, picks: {}, ...o });

test('résumé par jeu : les entraînements ne comptent pas comme des parties', () => {
  const s = gameSummaries([run({ score: 200, acc: 70 }), run({ score: 400, acc: 90 }), run({ kind: 'drill', score: 999 }), run({ game: 'typing', score: 50, acc: 100 })]);
  assert.equal(s[0].game, 'math');
  assert.equal(s[0].runs, 2);
  assert.equal(s[0].best, 400);
  assert.equal(s[0].acc, 80);
  assert.equal(s[1].game, 'typing');
});

test('courbe : ordre chronologique, moyenne lissée sur 3 parties', () => {
  const series = progressSeries([run({ at: 3, acc: 90 }), run({ at: 1, acc: 60 }), run({ at: 2, acc: 75 }), run({ at: 9, game: 'typing', acc: 10 })], 'math');
  assert.deepEqual(series.map((p) => p.acc), [60, 75, 90]);
  assert.equal(series[2].smooth, 75);
  assert.equal(progressSeries([], 'math').length, 0);
});

test('tendance : il faut au moins 6 parties, et un écart de 5 points', () => {
  const mk = (accs: number[]) => progressSeries(accs.map((acc, i) => run({ at: i + 1, acc })), 'math');
  assert.equal(trendOf(mk([50, 60])).kind, 'few');
  const up = trendOf(mk([50, 50, 50, 50, 50, 70, 70, 70, 70, 70]));
  assert.equal(up.kind, 'up');
  assert.equal(up.kind === 'up' ? up.delta : 0, 20);
  assert.equal(trendOf(mk([70, 70, 70, 70, 70, 50, 50, 50, 50, 50])).kind, 'down');
  assert.equal(trendOf(mk([60, 61, 60, 61, 60, 61, 60, 61])).kind, 'flat');
});

test('points faibles et forts : seuils sur le nombre de manches, calculs précis à part', () => {
  const { weak, strong } = strengthsAndWeaknesses([
    item({ item: 'frac', label: 'Fractions', shown: 30, wrong: 15 }),
    item({ item: 'add', label: 'Additions', shown: 40, wrong: 2 }),
    item({ item: 'div', label: 'Divisions', shown: 5, wrong: 5 }),
    item({ item: 'sub', label: 'Soustractions', shown: 20, wrong: 5 }),
    item({ k: 'item', item: '7 × 8', label: '7 × 8', shown: 4, wrong: 4 }),
  ]);
  assert.deepEqual(weak.map((w) => w.label), ['Fractions']);
  assert.deepEqual(strong.map((w) => w.label), ['Additions']);
});

test('exercices précis les plus ratés, avec les réponses données à la place', () => {
  const m = missedItems([item({ k: 'item', item: '7 × 8', label: '7 × 8', shown: 6, wrong: 5, picks: { '54': 3 } }), item({ k: 'item', item: '6 × 6', label: '6 × 6', shown: 5, wrong: 1 })]);
  assert.equal(m.length, 1);
  assert.equal(m[0].label, '7 × 8');
  assert.equal(m[0].picks['54'], 3);
});

test('activité hebdomadaire sur 8 semaines', () => {
  const w = weeklyActivity([run({ at: NOW - DAY }), run({ at: NOW - 2 * DAY }), run({ at: NOW - 10 * DAY }), run({ at: NOW - 100 * DAY })], NOW);
  assert.equal(w.length, 8);
  assert.equal(w[7].runs, 2);
  assert.equal(w[6].runs, 1);
  assert.equal(w.reduce((s, x) => s + x.runs, 0), 3);
});

const g = (o: Partial<GameRecent>): GameRecent => ({ game: 'math', n: 5, n_prev: 5, acc_recent: 80, acc_prev: 78, ...o });

test('repère d’attention : jamais une note, toujours une aide', () => {
  const base = { last_played: NOW - DAY, games: [g({})] };
  assert.equal(flagOf({ ...base, last_played: null }, NOW).flag, 'never');
  assert.equal(flagOf({ ...base, last_played: NOW - 20 * DAY }, NOW).flag, 'inactive');
  assert.equal(flagOf({ ...base, games: [g({ acc_recent: 50 })] }, NOW).flag, 'struggling');
  assert.equal(flagOf({ ...base, games: [g({ acc_recent: 85, acc_prev: 70 })] }, NOW).flag, 'rising');
  assert.equal(flagOf(base, NOW).flag, 'steady');
  assert.equal(flagOf({ last_played: NOW - DAY }, NOW).flag, 'steady');
});

test('repères calculés jeu par jeu, jamais sur un mélange de jeux', () => {
  // très bon en calcul, en difficulté en lecture : la moyenne des deux (69 %) cacherait le problème
  const f = flagOf({ last_played: NOW - DAY, games: [g({ game: 'math', acc_recent: 92 }), g({ game: 'facteur', acc_recent: 46 })] }, NOW);
  assert.equal(f.flag, 'struggling');
  assert.equal(f.game, 'facteur');
  // Frappe ! : précision de frappe, jamais prise pour une réussite
  assert.equal(flagOf({ last_played: NOW - DAY, games: [g({ game: 'typing', acc_recent: 40 })] }, NOW).flag, 'steady');
  // moins de 3 parties récentes : pas de repère
  assert.equal(flagOf({ last_played: NOW - DAY, games: [g({ n: 2, acc_recent: 20 })] }, NOW).flag, 'steady');
  // progrès : il faut assez de parties anciennes pour comparer
  assert.equal(flagOf({ last_played: NOW - DAY, games: [g({ acc_recent: 90, acc_prev: 60, n_prev: 1 })] }, NOW).flag, 'steady');
  assert.equal(focusGame([g({ game: 'math', acc_recent: 92 }), g({ game: 'lexique', acc_recent: 70 })])?.game, 'lexique');
  assert.equal(deltaOf(g({ acc_recent: 80, acc_prev: 70 })), 10);
  assert.equal(deltaOf(null), null);
});

test('phrase de synthèse', () => {
  assert.match(summarySentence('Léa', [], [], [], { kind: 'few' }), /pas encore joué/);
  const s = summarySentence('Léa', [run({})], [{ game: 'math', level: 'cm1', label: 'Fractions', shown: 30, wrong: 15, err: 50, errLo: 33, picks: {} }], [], { kind: 'up', delta: 12 });
  assert.match(s, /progresse/);
  assert.match(s, /fractions/);
});

import { todoFor } from '../src/server/versionLogic';
test('un serveur qui ne connaît pas encore la fiche élève réclame sa mise à jour', () => {
  const old = todoFor({ version: 18, features: { goutte: true }, missing: [] });
  assert.ok(old.some((t) => t.file === 'mise-a-jour-eleves.sql'));
  // première version de la fiche lancée, mais pas la révision (réussite jeu par jeu, envois hors connexion) : à relancer
  const first = todoFor({ version: 19, features: { goutte: true, eleves: true }, missing: [] });
  assert.ok(first.some((t) => t.file === 'mise-a-jour-eleves.sql'));
  const second = todoFor({ version: 20, features: { goutte: true, eleves: true, eleves_fiable: true }, missing: [] });
  assert.ok(second.some((t) => t.file === 'mise-a-jour-eleves.sql'));
  const third = todoFor({ version: 21, features: { goutte: true, eleves: true, eleves_fiable: true, eleves_classe: true }, missing: [] });
  assert.ok(third.some((t) => t.file === 'mise-a-jour-eleves.sql'));
  const ok = todoFor({ version: 22, features: { goutte: true, eleves: true, eleves_fiable: true, eleves_classe: true, eleves_seance: true, niveaux: true }, missing: [] });
  assert.ok(!ok.some((t) => t.file === 'mise-a-jour-eleves.sql'));
  assert.ok(!ok.some((t) => t.file === 'mise-a-jour-niveaux.sql'));
  // un serveur à jour jusqu'à la fiche élève, sans l'indicateur « niveaux », doit recevoir la mise à jour des classes mixtes
  const mixed = todoFor({ version: 22, features: { goutte: true, eleves: true, eleves_fiable: true, eleves_classe: true, eleves_seance: true }, missing: [] });
  assert.ok(mixed.some((t) => t.file === 'mise-a-jour-niveaux.sql'));
});

import { classIsActive } from '../src/game/studentView';
test('vacances : un élève absent n’est signalé que si sa classe joue', () => {
  const absent = { last_played: NOW - 20 * DAY };
  assert.equal(flagOf(absent, NOW, (x) => x, true).flag, 'inactive');
  assert.equal(flagOf(absent, NOW, (x) => x, false).flag, 'steady');
  assert.equal(classIsActive([NOW - 20 * DAY, NOW - 3 * DAY, null], NOW), true);
  assert.equal(classIsActive([NOW - 20 * DAY, NOW - 9 * DAY, null], NOW), false);
  assert.equal(classIsActive([], NOW), false);
});

import { classWeakPoints } from '../src/game/studentView';
test('ce que la classe rate le plus : seuil de 25 %, les plus ratés d’abord, familles et exercices séparés', () => {
  const r = (o: { kind: 'rule' | 'item'; err: number; players: number; item: string }) => o;
  const { rules, items } = classWeakPoints([
    r({ kind: 'rule', err: 20, players: 9, item: 'add' }),
    r({ kind: 'rule', err: 55, players: 4, item: 'frac' }),
    r({ kind: 'rule', err: 55, players: 8, item: 'div' }),
    r({ kind: 'item', err: 70, players: 3, item: '7 × 8' }),
  ]);
  assert.deepEqual(rules.map((x) => x.item), ['div', 'frac']);
  assert.deepEqual(items.map((x) => x.item), ['7 × 8']);
});

import { errorShare, hardestOf, statusOf } from '../src/game/studentView';
const rec = (o: Partial<GameRecent>): GameRecent => ({ game: 'math', n: 5, n_prev: 5, acc_recent: 80, acc_prev: 70, ...o });

test('erreurs de la classe : parts en % qui font toujours 100, familles sans erreur omises', () => {
  const rows = [
    { item: 'add', wrong: 10 },
    { item: 'sub', wrong: 10 },
    { item: 'dbl', wrong: 10 },
    { item: 'ok', wrong: 0 },
  ];
  const r = errorShare(rows);
  assert.equal(r.length, 3);
  assert.equal(r.reduce((n, x) => n + x.share, 0), 100);
  assert.deepEqual(r.map((x) => x.share).sort(), [33, 33, 34]);
  assert.deepEqual(errorShare([{ wrong: 0 }]), []);
  assert.equal(errorShare([{ wrong: 7 }])[0].share, 100);
  const big = errorShare([{ wrong: 50 }, { wrong: 30 }, { wrong: 20 }]);
  assert.deepEqual(big.map((x) => x.share), [50, 30, 20]);
});

test('situation d’un élève : à revoir ou réussite, jamais une note', () => {
  const NOWX = NOW;
  const ok = statusOf({ flag: 'steady', label: 'Régulier', game: null }, NOWX - DAY, [rec({})], NOWX);
  assert.equal(ok.status, 'ok');
  assert.equal(ok.label, 'Réussite');
  assert.equal(statusOf({ flag: 'rising', label: '', game: 'math' }, NOWX - DAY, [rec({})], NOWX).note, 'en progrès');
  assert.equal(statusOf({ flag: 'struggling', label: '', game: 'math' }, NOWX - DAY, [rec({ acc_recent: 40 })], NOWX).label, 'À revoir');
  // pas assez de parties : on ne félicite pas à tort
  assert.equal(statusOf({ flag: 'steady', label: 'Régulier', game: null }, NOWX - DAY, [rec({ n: 1 })], NOWX).status, 'few');
  assert.equal(statusOf({ flag: 'steady', label: '', game: null }, NOWX - 20 * DAY, [rec({})], NOWX).status, 'pause');
  assert.equal(statusOf({ flag: 'never', label: '', game: null }, null, undefined, NOWX).status, 'never');
  assert.equal(statusOf({ flag: 'inactive', label: '', game: null }, NOWX - 20 * DAY, [rec({})], NOWX).status, 'pause');
});

test('jeu le plus difficile : celui où la réussite est la plus basse, avec la famille la plus ratée', () => {
  const h = hardestOf([rec({ game: 'math', acc_recent: 80 }), rec({ game: 'spelling', acc_recent: 45 })], { game: 'spelling', label: 'Accord sujet-verbe' });
  assert.equal(h.game, 'spelling');
  assert.equal(h.exercise, 'Accord sujet-verbe');
  assert.deepEqual(hardestOf(undefined, null), { game: null, exercise: null, exerciseGame: null });
  // Frappe ! (précision de frappe) ne compte pas comme un jeu de réussite
  assert.equal(hardestOf([rec({ game: 'typing', acc_recent: 10 })], null).game, null);
});
