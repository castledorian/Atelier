import assert from 'node:assert/strict';
import test from 'node:test';
import { cardCount, flatten, programText, run, shortest } from '../src/game/robot/program';
import type { Level, Program } from '../src/game/robot/program';
import { LINE_LEN, FAULT_TEXT, R_STEPS, ROUNDS, RobotGame, LOOP_NEED, STEPS_BY_GRADE, TRIES, defaultStep, isLoopStep, limitOf, makeRound, stepsFor } from '../src/game/robot/rounds';
import type { RStep } from '../src/game/robot/rounds';
import type { Diff } from '../src/game/scoring';

const rngOf = (seed: number) => {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};
const STEPS: RStep[] = [1, 2, 3, 4, 5];
const DIFFS: Diff[] = ['apprenti', 'standard', 'expert'];

const room: Level = { w: 4, h: 4, walls: ['1,0'], start: { x: 0, y: 3, dir: 0 }, goal: { x: 2, y: 1 } };

test('Le robot avance, tourne à gauche et à droite (la sienne), et s’arrête au premier mur', () => {
  // il regarde le haut en (0,3) : avancer 2 fois → (0,1), tourner à droite → il regarde la droite, avancer 2 fois → (2,1)
  const r = run(room, ['F', 'F', 'R', 'F', 'F']);
  assert.equal(r.reached, true);
  assert.deepEqual(r.states.at(-1), { x: 2, y: 1, dir: 1, at: { i: 4, j: null } });
  // tourner à gauche depuis le haut : il regarde la gauche
  assert.equal(run(room, ['L']).states.at(-1)?.dir, 3);
  // mur en (1,0) : il avance trois fois vers le haut, tourne à droite et avance en (1,0)? non : il est en (0,0) puis (1,0) est un mur
  const bump = run(room, ['F', 'F', 'F', 'R', 'F']);
  assert.equal(bump.crashed, true);
  assert.deepEqual(bump.states.at(-1)?.bump, { x: 1, y: 0 });
  assert.equal(bump.reached, false);
  // le bord de la grille est un mur
  assert.equal(run(room, ['L', 'F']).crashed, true);
});

test('Une boucle répète ses ordres ; chaque pas garde la carte qui l’a produit', () => {
  const p: Program = [{ rep: 3, body: ['F', 'R', 'F', 'L'] }];
  assert.equal(cardCount(p), 5);
  assert.equal(flatten(p).length, 12);
  assert.deepEqual(flatten(p)[5].at, { i: 0, j: 1 });
  const wide: Level = { w: 5, h: 5, walls: [], start: { x: 0, y: 4, dir: 0 }, goal: { x: 3, y: 1 } };
  assert.equal(run(wide, p).reached, true);
  assert.equal(cardCount(['F', 'F', { rep: 2, body: ['F'] }]), 4);
});

test('« Passé sur l’arrivée sans s’arrêter » est repéré', () => {
  const r = run(room, ['F', 'F', 'R', 'F', 'F', 'F']);
  assert.equal(r.reached, false);
  assert.equal(r.passedGoal, true);
  assert.equal(run(room, ['F']).passedGoal, false);
});

test('Le plus court programme : la recherche en largeur trouve une solution qui réussit', () => {
  const s = shortest(room);
  assert.ok(s);
  assert.equal(s.length, 5);
  assert.equal(run(room, s.program).reached, true);
  assert.equal(shortest({ ...room, walls: ['0,2', '1,3', '1,2'] }), null);
});

test('Un programme se dit en phrase', () => {
  assert.equal(programText(['F', 'F', 'R', 'F']), 'Avancer de 2 cases, tourner à droite, avancer d’une case.');
  assert.equal(programText(['F', { rep: 3, body: ['F', 'L'] }]), 'Avancer d’une case, répéter 3 fois (avancer d’une case, tourner à gauche).');
  assert.equal(programText([]), 'Aucun ordre.');
});

test('Les classes : CP tout droit et tourner, cycle 3 les boucles ; l’étape par défaut existe', () => {
  assert.deepEqual(stepsFor('cp'), [1, 2]);
  assert.deepEqual(stepsFor('ce1'), [2, 3]);
  assert.deepEqual(stepsFor('ce2'), [3, 4]);
  assert.deepEqual(stepsFor('cm1'), [4, 5]);
  for (const g of Object.keys(STEPS_BY_GRADE) as Array<keyof typeof STEPS_BY_GRADE>) assert.ok(stepsFor(g).includes(defaultStep(g)), g);
  assert.equal(R_STEPS.length, 5);
  assert.equal(stepsFor('cp').some(isLoopStep), false);
});

test('Chaque labyrinthe est résoluble : la solution annoncée réussit, dans la limite de cartes', () => {
  for (const step of STEPS)
    for (const diff of DIFFS)
      for (let seed = 1; seed <= 60; seed++) {
        const r = makeRound(step, diff, rngOf(seed * 7 + step));
        assert.equal(run(r.level, r.solution).reached, true, `étape ${step} ${diff} graine ${seed}`);
        assert.equal(cardCount(r.solution), r.best);
        assert.ok(r.best <= limitOf(r), 'la solution doit tenir dans la limite');
        assert.ok(r.level.walls.every((w) => w !== `${r.level.start.x},${r.level.start.y}` && w !== `${r.level.goal.x},${r.level.goal.y}`), 'mur sur le départ ou l’arrivée');
      }
});

test('Étape 1 : une ligne droite sans mur ; le nombre de pas est entre 2 et 9 et tient dans le compteur', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const r = makeRound(1, 'standard', rngOf(seed));
    assert.equal(r.level.h, 1);
    assert.equal(r.level.walls.length, 0);
    assert.ok(r.best >= 2 && r.best <= 9 && r.best <= LINE_LEN);
    assert.equal(r.budget, null);
    assert.equal(r.level.goal.x, r.best);
  }
});

test('Étapes 2 et 3 : pas de boucle ; seul Expert a un objectif de cartes (le plus court plus la marge)', () => {
  for (const step of [2, 3] as RStep[])
    for (const diff of DIFFS)
      for (let seed = 1; seed <= 40; seed++) {
        const r = makeRound(step, diff, rngOf(seed));
        assert.ok(r.solution.every((i) => typeof i === 'string'));
        const s = shortest(r.level);
        assert.equal(r.best, s?.length);
        assert.equal(r.budget, null);
      }
});

test('Étapes 4 et 5 : la boucle est utile (un programme sans boucle est nettement plus long) ; Apprenti n’est pas limité', () => {
  for (const step of [4, 5] as RStep[])
    for (const diff of DIFFS)
      for (let seed = 1; seed <= 50; seed++) {
        const r = makeRound(step, diff, rngOf(seed * 3));
        assert.ok(r.solution.some((i) => typeof i !== 'string'), 'le modèle contient une boucle');
        assert.equal(r.budget, null);
        const flat = shortest(r.level);
        assert.ok(flat && flat.length >= r.best + LOOP_NEED, `étape ${step} ${diff} graine ${seed} : un raccourci sans boucle tient dans la limite`);
      }
});

test('Le total de cartes compte les tours : la limite laisse toujours de la marge sur le plus court chemin, tours compris', () => {
  for (const step of [2, 3] as RStep[])
    for (let seed = 1; seed <= 80; seed++) {
      const r = makeRound(step, 'expert', rngOf(seed * 7));
      const flat = shortest(r.level);
      assert.ok(flat);
      const turns = flat.program.filter((i) => i === 'L' || i === 'R').length;
      assert.equal(flat.length, flat.program.length, 'chaque tour est une carte');
      assert.ok(limitOf(r) >= flat.length, `étape ${step} graine ${seed} : ${turns} tour(s) compris, limite ${limitOf(r)} pour ${flat.length}`);
    }
  for (const step of [4, 5] as RStep[])
    for (const diff of ['standard', 'expert'] as const)
      for (let seed = 1; seed <= 80; seed++) {
        const r = makeRound(step, diff, rngOf(seed * 5));
        assert.ok(limitOf(r) >= cardCount(r.solution) + 2, 'le modèle tient avec de la marge');
      }
});

test('Les niveaux de difficulté croissante : la taille de la grille et la complexité suivent l’étape', () => {
  const avg = (step: RStep) => {
    let n = 0;
    for (let seed = 1; seed <= 40; seed++) n += run(makeRound(step, 'standard', rngOf(seed)).level, makeRound(step, 'standard', rngOf(seed)).solution).states.length;
    return n / 40;
  };
  assert.ok(avg(1) < avg(3), 'tout droit plus court que le labyrinthe');
  assert.equal(makeRound(1, 'standard', rngOf(1)).level.h, 1);
  assert.equal(makeRound(2, 'standard', rngOf(1)).level.w, 3);
  assert.equal(makeRound(3, 'standard', rngOf(1)).level.w, 5);
  assert.equal(makeRound(4, 'standard', rngOf(1)).level.w, 6);
  assert.equal(makeRound(5, 'standard', rngOf(1)).level.w, 7);
});

test('Une partie : réussite du premier coup, essais, solution montrée après le dernier essai', () => {
  const g = new RobotGame(2, 'standard', rngOf(5));
  const sol = g.round.solution;
  const o = g.submit(sol);
  assert.equal(o.kind, 'ok');
  if (o.kind === 'ok') {
    assert.equal(o.first, true);
    assert.ok(o.points >= 100);
  }
  g.next();
  assert.equal(g.index, 1);
  // des essais ratés : on peut réessayer TRIES - 1 fois, puis la partie passe à la suite
  const bad: Program = ['F'];
  for (let t = 1; t < TRIES.standard; t++) {
    const x = g.submit(bad);
    assert.equal(x.kind, 'no');
    if (x.kind === 'no') assert.equal(x.retry, true);
  }
  const last = g.submit(bad);
  assert.equal(last.kind === 'no' && last.retry, false);
  assert.equal(g.result.wrong, 1);
  assert.ok(g.result.missed[0].startsWith('Labyrinthe 2 : '));
});

test('Un essai raté puis réussi vaut la moitié des points et ne fait pas monter la série', () => {
  const a = new RobotGame(2, 'standard', rngOf(9));
  const b = new RobotGame(2, 'standard', rngOf(9));
  const sol = a.round.solution;
  const first = a.submit(sol);
  b.submit(['L']);
  const second = b.submit(sol);
  assert.ok(first.kind === 'ok' && second.kind === 'ok');
  if (first.kind === 'ok' && second.kind === 'ok') assert.ok(second.points < first.points);
  assert.equal(a.streak, 1);
  assert.equal(b.streak, 0);
});

test('Le genre d’erreur est dit : mur, passé l’arrivée, loin de l’arrivée', () => {
  const g = new RobotGame(1, 'apprenti', rngOf(3));
  const r = g.round;
  const n = r.solution.length;
  const o1 = g.submit([...r.solution, 'F', 'F', 'F', 'F', 'F', 'F', 'F']);
  assert.ok(o1.kind === 'no');
  if (o1.kind === 'no') assert.ok(['mur', 'depasse'].includes(o1.fault));
  if (n > 1) {
    const o2 = g.submit(r.solution.slice(0, n - 1));
    assert.ok(o2.kind === 'no' && o2.fault === 'ailleurs');
  }
  for (const f of Object.values(FAULT_TEXT)) assert.ok(f.length > 20);
});

test('Étapes 2 et 3 : le plus court chemin contient des virages (un seul au moins, deux au moins au labyrinthe)', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const t = (st: RStep) => shortest(makeRound(st, 'standard', rngOf(seed)).level)!.program.filter((i) => i !== 'F').length;
    assert.ok(t(2) >= 1);
    assert.ok(t(3) >= 2);
  }
});

test('Difficulté par étape : peu de virages et de pas aux premières étapes', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const a = shortest(makeRound(2, 'standard', rngOf(seed)).level)!;
    assert.ok(a.program.filter((i) => i !== 'F').length <= 2 && a.length <= 6, 'Tourner : au plus 2 virages, 6 cartes');
    const b = shortest(makeRound(3, 'standard', rngOf(seed)).level)!;
    const t = b.program.filter((i) => i !== 'F').length;
    assert.ok(t >= 2 && t <= 3, 'Labyrinthe : 2 ou 3 virages');
  }
});

test('Un programme vide ou trop long est refusé ; une partie fait ROUNDS labyrinthes', () => {
  const g = new RobotGame(1, 'expert', rngOf(2));
  assert.throws(() => g.submit([]));
  assert.throws(() => g.submit(Array.from({ length: limitOf(g.round) + 1 }, () => 'F' as const)));
  const h = new RobotGame(2, 'apprenti', rngOf(4));
  for (let i = 0; i < ROUNDS; i++) {
    assert.equal(h.over, false);
    h.submit(h.round.solution);
    h.next();
  }
  assert.equal(h.over, true);
  assert.equal(h.result.stars, 3);
  assert.equal(h.result.firstTry, ROUNDS);
});
