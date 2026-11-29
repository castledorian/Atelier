import assert from 'node:assert/strict';
import { test } from 'node:test';
import { allLines, creaseLines, domain, foldAll, inkCells, isAxis, keyOf, layerCount, mergeSegs, mirror, mismatches, nearestLine, paperBoxes, preimage, axesOf, blank, stepShape } from '../src/game/pliage/fold';
import type { Cell, Step } from '../src/game/pliage/fold';
import { LIVES, MIROIR_TIERS, PLI_TIERS, PliageGame, ROUNDS, TAMPON_TIERS, fastOf, makeMiroir, makePli, makeTampon, pBoard, roundSig, tierFor } from '../src/game/pliage/rounds';
import type { Round } from '../src/game/pliage/rounds';
import { GRADES } from '../src/game/grade';
import type { Grade } from '../src/game/grade';
import type { Diff } from '../src/game/scoring';
import { installFakeStorage, seeded } from './helpers';

const fold = (dir: 'L' | 'R' | 'T' | 'B' | 'D1' | 'D2'): Step => ({ kind: 'fold', dir });
const GRADE_IDS = GRADES.map((g) => g.id);
const DIFFS: Diff[] = ['apprenti', 'standard', 'expert'];
const at = (r: number, c: number): Cell => ({ r, c });

// ───────────── Géométrie ─────────────

test('Un pli L sur une feuille de 4 : les colonnes 0 et 3, 1 et 2 se recouvrent', () => {
  const f = foldAll(4, [fold('L')]);
  assert.ok(f);
  assert.deepEqual(f.shapes[1], { h: 4, w: 2 });
  assert.deepEqual(f.pos[0][0], at(0, 1));
  assert.deepEqual(f.pos[0][3], at(0, 1));
  assert.deepEqual(f.pos[0][1], at(0, 0));
  assert.deepEqual(f.pos[0][2], at(0, 0));
});

test('Les quatre sens de pli se recouvrent bien par symétrie', () => {
  for (const dir of ['L', 'R', 'T', 'B'] as const) {
    const f = foldAll(6, [fold(dir)]);
    assert.ok(f);
    for (let r = 0; r < 6; r++)
      for (let c = 0; c < 6; c++) {
        const m = dir === 'L' || dir === 'R' ? at(r, 5 - c) : at(5 - r, c);
        assert.deepEqual(f.pos[r][c], f.pos[m.r][m.c], `${dir} (${r},${c})`);
      }
  }
});

test('On ne plie pas en deux une largeur impaire ; après un pli en diagonale, plus de pli droit', () => {
  assert.equal(foldAll(6, [fold('L'), fold('L')]), null); // 6 → 3 → impossible
  assert.ok(foldAll(8, [fold('L'), fold('L'), fold('L')]));
  assert.equal(foldAll(8, [fold('L'), fold('L'), fold('L'), fold('L')]), null);
  assert.equal(foldAll(6, [fold('D1'), fold('L')]), null);
  assert.equal(foldAll(6, [fold('D2'), fold('D1')]), null);
  assert.equal(stepShape({ h: 4, w: 6 }, fold('D1')), null); // pas carré
  assert.ok(foldAll(6, [fold('D1'), fold('D2')]));
});

test('Quart de tour : le coin en haut à gauche passe en haut à droite (sens des aiguilles d’une montre)', () => {
  const f = foldAll(4, [{ kind: 'turn', cw: true }]);
  assert.ok(f);
  assert.deepEqual(f.pos[0][0], at(0, 3));
  assert.deepEqual(f.pos[0][3], at(3, 3));
  const g = foldAll(4, [{ kind: 'turn', cw: false }]);
  assert.ok(g);
  assert.deepEqual(g.pos[0][0], at(3, 0));
});

test('Quatre quarts de tour, ou deux retournements, ramènent chaque case à sa place', () => {
  const turn: Step = { kind: 'turn', cw: true };
  const f = foldAll(6, [turn, turn, turn, turn]);
  const g = foldAll(6, [{ kind: 'flip' }, { kind: 'flip' }]);
  assert.ok(f && g);
  for (let r = 0; r < 6; r++)
    for (let c = 0; c < 6; c++) {
      assert.deepEqual(f.pos[r][c], at(r, c));
      assert.deepEqual(g.pos[r][c], at(r, c));
    }
});

test('Un retournement échange gauche et droite', () => {
  const f = foldAll(4, [{ kind: 'flip' }]);
  assert.ok(f);
  assert.deepEqual(f.pos[2][0], at(2, 3));
});

test('Pli en diagonale : la case (0,3) tombe sur (3,0), la diagonale ne bouge pas', () => {
  const f = foldAll(4, [fold('D1')]);
  assert.ok(f);
  assert.deepEqual(f.pos[0][3], at(3, 0));
  assert.deepEqual(f.pos[2][2], at(2, 2));
  const layers = layerCount(f);
  assert.equal(domain(f).length, 10);
  assert.equal(layers.get('2,2'), 1);
  assert.equal(layers.get('3,0'), 2);
  const g = foldAll(4, [fold('D2')]);
  assert.ok(g);
  assert.deepEqual(g.pos[0][0], at(3, 3));
});

test('Deux plis en diagonale : quatre épaisseurs au plus, triangle plus petit', () => {
  const f = foldAll(8, [fold('D1'), fold('D2')]);
  assert.ok(f);
  assert.equal(Math.max(...layerCount(f).values()), 4);
  assert.ok(domain(f).length < 36);
});

test('Plusieurs plis : le nombre d’épaisseurs double à chaque pli droit', () => {
  const f = foldAll(8, [fold('L'), fold('T'), fold('L')]);
  assert.ok(f);
  assert.equal(Math.max(...layerCount(f).values()), 8);
  assert.equal(Math.min(...layerCount(f).values()), 8);
  assert.equal(domain(f).length, 8);
});

test('La tache d’encre traverse : les cases de l’encre sont les symétriques de la tache (un pli L sur 4×4)', () => {
  const f = foldAll(4, [fold('L')]);
  assert.ok(f);
  const cells = preimage(f, [at(1, 1)]);
  assert.deepEqual(cells.map(keyOf).sort(), ['1,0', '1,3']);
  const g = foldAll(4, [fold('T'), fold('R')]);
  assert.ok(g);
  assert.equal(preimage(g, [at(0, 0)]).length, 4);
});

test('Les plis tracés : une ligne droite au milieu, puis les deux lignes du pli suivant', () => {
  const one = mergeSegs(creaseLines(4, [fold('L')]));
  assert.deepEqual(one, [{ x1: 2, y1: 0, x2: 2, y2: 4, step: 1 }]);
  const two = mergeSegs(creaseLines(4, [fold('L'), fold('T')]));
  assert.equal(two.length, 2);
  assert.ok(two.some((s) => s.x1 === 2 && s.x2 === 2 && s.y1 === 0 && s.y2 === 4 && s.step === 1));
  assert.ok(two.some((s) => s.y1 === 2 && s.y2 === 2 && s.x1 === 0 && s.x2 === 4 && s.step === 2));
  // deux plis du même côté sur 8 : le second pli se marque en x = 2 et x = 6 (et pas au milieu, déjà plié)
  const same = mergeSegs(creaseLines(8, [fold('L'), fold('L')]));
  const xs = same.filter((s) => s.step === 2).map((s) => s.x1).sort();
  assert.deepEqual(xs, [2, 6]);
  assert.deepEqual(mergeSegs(creaseLines(6, [fold('D1')])), [{ x1: 0, y1: 0, x2: 6, y2: 6, step: 1 }]);
});

test('Un pli après un quart de tour est tracé du bon côté de la feuille d’origine', () => {
  // pli L, quart de tour, pli L : le second pli, vu sur la feuille dépliée, est horizontal
  const lines = mergeSegs(creaseLines(4, [fold('L'), { kind: 'turn', cw: true }, fold('L')]));
  const second = lines.filter((s) => s.step === 2);
  assert.equal(second.length, 1);
  assert.equal(second[0].y1, second[0].y2);
});

// ───────────── Symétrie ─────────────

test('Axes de symétrie : un H est symétrique en vertical et en horizontal, pas en diagonale', () => {
  const ink = blank(4);
  for (const [r, c] of [[0, 0], [1, 0], [2, 0], [3, 0], [0, 3], [1, 3], [2, 3], [3, 3], [1, 1], [1, 2]]) ink[r][c] = true;
  const axes = axesOf(ink).map((l) => `${l.t}${l.k}`);
  assert.ok(axes.includes('v2'));
  assert.ok(!axes.includes('d1'));
  assert.deepEqual(mismatches(ink, { t: 'v', k: 2 }), []);
  assert.ok(mismatches(ink, { t: 'v', k: 1 }).length > 0);
  assert.equal(isAxis(blank(4), { t: 'v', k: 2 }), false);
});

test('Le symétrique d’une case par rapport à chaque sorte de ligne', () => {
  assert.deepEqual(mirror(6, at(1, 0), { t: 'v', k: 3 }), at(1, 5));
  assert.deepEqual(mirror(8, at(1, 0), { t: 'v', k: 3 }), at(1, 5));
  assert.deepEqual(mirror(6, at(0, 2), { t: 'h', k: 3 }), at(5, 2));
  assert.deepEqual(mirror(6, at(1, 4), { t: 'd1', k: 0 }), at(4, 1));
  assert.deepEqual(mirror(6, at(0, 1), { t: 'd2', k: 0 }), at(4, 5));
});

// ───────────── Feuilles générées : toutes les classes, tous les niveaux, beaucoup de hasards ─────────────

test('Plie, tamponne, déplie : chaque feuille a une bonne réponse exacte et réalisable', () => {
  for (const grade of GRADE_IDS) {
    for (let tier = 0; tier < 4; tier++) {
      for (const diff of DIFFS) {
        for (let seed = 1; seed <= 40; seed++) {
          const r = makeTampon(grade, tier, seeded(seed * 97 + tier), diff);
          const spec = TAMPON_TIERS[grade][tier];
          const label = `${grade} niveau ${tier} ${diff} graine ${seed}`;
          const f = foldAll(r.n, r.steps);
          assert.ok(f, label);
          assert.equal(r.n, spec.n, label);
          assert.equal(r.stamps.length, spec.stamps, label);
          assert.equal(r.answer.length, r.layers * spec.stamps, `${label} : réponses`);
          assert.ok(r.answer.length <= 8, `${label} : au plus 8 taches à placer`);
          assert.equal(new Set(r.answer.map(keyOf)).size, r.answer.length, label);
          // toute case de la réponse tombe sous une tache, et toute tache est dans la feuille pliée
          for (const p of r.answer) assert.ok(r.stamps.some((s) => keyOf(s) === keyOf(f.pos[p.r][p.c])), label);
          for (const s of r.stamps) assert.ok(domain(f).some((p) => keyOf(p) === keyOf(s)), label);
          assert.equal(r.shapes.length, r.steps.length + 1, label);
          if (!spec.diag) {
            const folds = r.steps.filter((s) => s.kind === 'fold').length;
            assert.equal(folds, spec.folds, label);
            assert.equal(r.layers, 2 ** folds, label);
            // pas de geste à la fin : un quart de tour final ne changerait rien au raisonnement
            assert.equal(r.steps[r.steps.length - 1].kind, 'fold', label);
          }
          if (diff === 'apprenti') assert.ok(r.steps.every((s) => s.kind === 'fold'), `${label} : pas de rotation en Apprenti`);
          if (r.steps.some((s) => s.kind === 'turn')) assert.ok((spec.turns ?? 0) > 0, label);
          assert.ok(r.creases.length > 0, label);
        }
      }
    }
  }
});

test('Les niveaux de rotation et de retournement existent bien au CM1 et au CM2 (Standard)', () => {
  const kinds = new Set<string>();
  for (let seed = 1; seed <= 60; seed++) {
    for (const grade of ['cm1', 'cm2'] as Grade[])
      for (let tier = 0; tier < 4; tier++) for (const s of makeTampon(grade, tier, seeded(seed), 'standard').steps) kinds.add(s.kind);
  }
  assert.ok(kinds.has('turn') && kinds.has('flip') && kinds.has('fold'));
  // et jamais avant le CM1
  for (const grade of ['cp', 'ce1', 'ce2'] as Grade[])
    for (let tier = 0; tier < 4; tier++) for (let seed = 1; seed <= 30; seed++) assert.ok(makeTampon(grade, tier, seeded(seed), 'standard').steps.every((s) => s.kind === 'fold'));
});

test('Le bon pli : les axes annoncés sont de vrais axes ; les pièges n’ont aucun axe', () => {
  let traps = 0;
  for (const grade of GRADE_IDS) {
    for (let tier = 0; tier < 4; tier++) {
      for (let seed = 1; seed <= 60; seed++) {
        const spec = PLI_TIERS[grade][tier];
        const r = makePli(grade, tier, seeded(seed * 31 + tier));
        const label = `${grade} niveau ${tier} graine ${seed}`;
        assert.equal(r.n, spec.n, label);
        assert.ok(inkCells(r.ink).length > 0, label);
        assert.deepEqual(r.valid.map((l) => `${l.t}${l.k}`), axesOf(r.ink).map((l) => `${l.t}${l.k}`), label);
        for (const l of r.valid) assert.equal(mismatches(r.ink, l).length, 0, label);
        assert.equal(r.none, r.valid.length === 0, label);
        assert.equal(r.canNone, (spec.trap ?? 0) > 0, label);
        if (r.none) {
          traps++;
          assert.ok(r.canNone, `${label} : un piège n'est jamais proposé sans le bouton « aucun »`);
        } else assert.ok(r.valid.length >= 1, label);
      }
    }
  }
  assert.ok(traps > 0, 'des pièges sont bien générés');
});

test('Le bon pli : les axes décalés et les diagonales apparaissent aux classes prévues', () => {
  const seen = new Set<string>();
  for (let seed = 1; seed <= 80; seed++) for (const l of makePli('cm2', 2, seeded(seed)).valid) seen.add(l.t);
  assert.ok(seen.has('d1') || seen.has('d2'));
  const off = new Set<number>();
  for (let seed = 1; seed <= 120; seed++) for (const l of makePli('cm1', 2, seeded(seed)).valid) if (l.t === 'v' || l.t === 'h') off.add(l.k);
  assert.ok([...off].some((k) => k !== 4), 'au moins un axe décalé');
  // au CP : jamais de diagonale ni d'axe décalé
  for (let seed = 1; seed <= 80; seed++) for (let tier = 0; tier < 4; tier++) for (const l of makePli('cp', tier, seeded(seed)).valid) assert.ok((l.t === 'v' || l.t === 'h') && l.k === 2, 'axe au milieu au CP');
});

test('Le miroir : en ajoutant les cases de la réponse, la figure devient symétrique', () => {
  for (const grade of GRADE_IDS) {
    for (let tier = 0; tier < 4; tier++) {
      for (let seed = 1; seed <= 50; seed++) {
        const spec = MIROIR_TIERS[grade][tier];
        const r = makeMiroir(grade, tier, seeded(seed * 13 + tier));
        const label = `${grade} niveau ${tier} graine ${seed}`;
        assert.equal(r.n, spec.n, label);
        assert.ok(r.answer.length >= spec.cells[0] && r.answer.length <= spec.cells[1] + 2, `${label} : ${r.answer.length} cases`);
        const whole = r.given.map((row) => row.slice());
        for (const p of r.answer) {
          assert.equal(r.given[p.r][p.c], false, `${label} : on ne demande pas une case déjà dessinée`);
          whole[p.r][p.c] = true;
        }
        assert.ok(isAxis(whole, r.axis), `${label} : la figure complète est symétrique`);
        assert.equal(new Set(r.answer.map(keyOf)).size, r.answer.length, label);
      }
    }
  }
});

test('Mêmes graines, mêmes feuilles ; et deux feuilles de suite ne sont jamais identiques', () => {
  const a = new PliageGame('tampon', 'cm1', 'standard', seeded(5));
  const b = new PliageGame('tampon', 'cm1', 'standard', seeded(5));
  assert.equal(roundSig(a.round), roundSig(b.round));
  for (const mode of ['tampon', 'pli', 'miroir'] as const) {
    const g = new PliageGame(mode, 'ce2', 'standard', seeded(11));
    let prev = roundSig(g.round);
    for (let i = 0; i < 6; i++) {
      g.next();
      const sig = roundSig(g.round);
      assert.notEqual(sig, prev, mode);
      prev = sig;
    }
  }
});

// ───────────── La partie : barème, vies, essais ─────────────

const solve = (g: PliageGame, now: number) => {
  const r: Round = g.round;
  if (r.mode === 'pli') return g.submitLine(r.none ? 'none' : r.valid[0], now);
  return g.submitCells(r.answer, now);
};
const missCells = (g: PliageGame, now: number) => {
  const r = g.round;
  if (r.mode === 'pli') {
    // une ligne qui n'est pas un axe
    const wrong = [...Array(r.n - 1).keys()].map((k) => ({ t: 'v' as const, k: k + 1 })).find((l) => !r.valid.some((v) => v.t === l.t && v.k === l.k));
    return g.submitLine(r.none && !wrong ? 'none' : (wrong ?? { t: 'h', k: 1 }), now);
  }
  return g.submitCells([], now);
};

test('Tierfor : la partie monte doucement, plus haut en Expert, jamais plus haut que la 3e marche en Apprenti', () => {
  const ap = Array.from({ length: ROUNDS }, (_, i) => tierFor(i, 'apprenti'));
  const st = Array.from({ length: ROUNDS }, (_, i) => tierFor(i, 'standard'));
  const ex = Array.from({ length: ROUNDS }, (_, i) => tierFor(i, 'expert'));
  assert.equal(Math.max(...ap), 2);
  assert.equal(Math.min(...ap), 0);
  assert.equal(st[0], 0);
  assert.equal(Math.max(...st), 3);
  assert.equal(ex[0], 1);
  assert.equal(Math.max(...ex), 3);
  for (const t of [ap, st, ex]) for (let i = 1; i < t.length; i++) assert.ok(t[i] >= t[i - 1], 'jamais de recul');
});

test('Partie parfaite : 10 feuilles, 3 étoiles, série qui monte, points qui augmentent', () => {
  for (const mode of ['tampon', 'pli', 'miroir'] as const) {
    const g = new PliageGame(mode, 'cm1', 'standard', seeded(3));
    let t = 0;
    const gains: number[] = [];
    while (!g.over) {
      g.begin(t);
      const o = solve(g, t + 4000);
      assert.equal(o.kind, 'ok', mode);
      if (o.kind === 'ok') gains.push(o.points);
      g.next();
      t += 10000;
    }
    const res = g.result;
    assert.equal(res.rounds, ROUNDS, mode);
    assert.equal(res.correct, ROUNDS);
    assert.equal(res.firstTry, ROUNDS);
    assert.equal(res.stars, 3);
    assert.equal(res.bestStreak, ROUNDS);
    assert.equal(res.score, gains.reduce((a, b) => a + b, 0));
    assert.ok(gains[ROUNDS - 1] > gains[0], 'le palier de série fait monter les points');
    assert.equal(res.noLives, false);
  }
});

test('La vitesse rapporte, mais seulement quand c’est juste, et au plus 40 % de plus', () => {
  const g = new PliageGame('tampon', 'ce2', 'standard', seeded(2));
  const slow = fastOf(g.round, 'standard', 999);
  const quick = fastOf(g.round, 'standard', 0.1);
  assert.equal(slow, 0);
  assert.equal(quick, 1);
  const a = new PliageGame('tampon', 'ce2', 'standard', seeded(2));
  const b = new PliageGame('tampon', 'ce2', 'standard', seeded(2));
  a.begin(0);
  b.begin(0);
  const oa = solve(a, 500);
  const ob = solve(b, 600000);
  assert.ok(oa.kind === 'ok' && ob.kind === 'ok');
  if (oa.kind === 'ok' && ob.kind === 'ok') {
    assert.equal(ob.points, 100);
    assert.equal(oa.points, 140);
  }
  // une réponse fausse ne rapporte rien, même très vite
  const c = new PliageGame('tampon', 'ce2', 'standard', seeded(2));
  c.begin(0);
  assert.equal(c.submitCells([], 100).kind, 'no');
  assert.equal(c.points, 0);
});

test('Standard : trois erreurs et la partie s’arrête ; Apprenti : aucune vie perdue', () => {
  const g = new PliageGame('tampon', 'cm2', 'standard', seeded(8));
  assert.equal(LIVES.standard, 3);
  for (let i = 0; i < 3; i++) {
    g.begin(0);
    const o = missCells(g, 1000);
    assert.equal(o.kind, 'no');
    g.next();
  }
  assert.equal(g.over, true);
  assert.equal(g.result.noLives, true);
  assert.equal(g.result.stars, 1);

  const a = new PliageGame('tampon', 'cm2', 'apprenti', seeded(8));
  while (!a.over) {
    a.begin(0);
    const o = missCells(a, 1000);
    assert.equal(o.kind, 'no');
    if (o.kind === 'no') assert.equal(o.lostLife, false);
    a.next();
  }
  assert.equal(a.result.rounds, ROUNDS);
  assert.equal(a.result.noLives, false);
  assert.equal(a.lives, null);
});

test('Une erreur fait reculer la série d’un palier (Standard) ou la remet à zéro (Expert)', () => {
  const run = (diff: Diff) => {
    const g = new PliageGame('tampon', 'cm1', diff, seeded(4));
    for (let i = 0; i < 7; i++) {
      g.begin(0);
      solve(g, 5000);
      g.next();
    }
    assert.equal(g.streak, 7);
    g.begin(0);
    missCells(g, 5000);
    return g.streak;
  };
  assert.equal(run('standard'), 3);
  assert.equal(run('expert'), 0);
});

test('Le bon pli : en Apprenti on a deux essais (le second vaut moitié moins), sinon un seul', () => {
  const g = new PliageGame('pli', 'ce2', 'apprenti', seeded(6));
  g.begin(0);
  const first = missCells(g, 1000);
  assert.ok(first.kind === 'no' && first.retry);
  const ok = solve(g, 600000);
  assert.ok(ok.kind === 'ok');
  if (ok.kind === 'ok') {
    assert.equal(ok.first, false);
    assert.equal(ok.points, 50);
  }
  g.next();
  assert.equal(g.streak, 0, 'un essai raté ne fait pas monter la série');
  g.begin(0);
  missCells(g, 1000);
  const second = missCells(g, 2000);
  assert.ok(second.kind === 'no' && !second.retry, 'pas de troisième essai');
  const s = new PliageGame('pli', 'ce2', 'standard', seeded(6));
  s.begin(0);
  const one = missCells(s, 1000);
  assert.ok(one.kind === 'no' && !one.retry);
});

test('Le bon pli : une mauvaise ligne renvoie les cases qui ne se recouvrent pas', () => {
  const g = new PliageGame('pli', 'cm1', 'standard', seeded(10));
  const r = g.round;
  assert.equal(r.mode, 'pli');
  if (r.mode !== 'pli') return;
  const wrong = [...Array(r.n - 1).keys()].map((k) => ({ t: 'h' as const, k: k + 1 })).find((l) => !r.valid.some((v) => v.t === l.t && v.k === l.k));
  assert.ok(wrong);
  const o = g.submitLine(wrong, 3000);
  assert.ok(o.kind === 'no' && o.bad.length > 0);
});

test('Mauvais jeu appelé : une erreur franche', () => {
  const g = new PliageGame('tampon', 'cp', 'standard', seeded(1));
  assert.throws(() => g.submitLine('none', 0));
  const p = new PliageGame('pli', 'cp', 'standard', seeded(1));
  assert.throws(() => p.submitCells([], 0));
});

test('La réponse ne se devine pas : taper trop ou pas assez de cases est faux', () => {
  const make = () => new PliageGame('tampon', 'ce1', 'expert', seeded(9));
  const r = make().round;
  assert.equal(r.mode, 'tampon');
  if (r.mode !== 'tampon') return;
  const missing = make();
  missing.begin(0);
  assert.equal(missing.submitCells(r.answer.slice(1), 100).kind, 'no');
  const extra = make();
  extra.begin(0);
  const free = [...Array(r.n * r.n).keys()].map((i) => at(Math.floor(i / r.n), i % r.n)).find((p) => !r.answer.some((q) => keyOf(q) === keyOf(p)));
  assert.ok(free);
  assert.equal(extra.submitCells([...r.answer, free], 100).kind, 'no');
  // les doublons ne comptent pas comme une réponse juste
  const dup = make();
  dup.begin(0);
  assert.equal(dup.submitCells([...r.answer, r.answer[0]], 100).kind, 'no');
});

test('Records et dernier réglage gardés sur l’appareil', async () => {
  installFakeStorage();
  const s = await import('../src/game/pliage/scores');
  assert.equal(s.loadPBest('tampon', 'cm1', 'standard'), null);
  const first = s.savePResult({ mode: 'tampon', grade: 'cm1', diff: 'standard', score: 900, stars: 2 });
  assert.equal(first.record, true);
  const lower = s.savePResult({ mode: 'tampon', grade: 'cm1', diff: 'standard', score: 500, stars: 3 });
  assert.equal(lower.record, false);
  assert.deepEqual(s.loadPBest('tampon', 'cm1', 'standard'), { score: 900, stars: 3 });
  assert.equal(s.loadPBest('pli', 'cm1', 'standard'), null);
  s.savePPrefs('miroir', 'expert');
  assert.deepEqual(s.loadPPrefs(), { mode: 'miroir', diff: 'expert' });
  s.clearPScores();
  assert.equal(s.loadPBest('tampon', 'cm1', 'standard'), null);
  assert.deepEqual(s.loadPPrefs(), { mode: 'miroir', diff: 'expert' });
  assert.equal(pBoard('pli', 'cp', 'apprenti'), 'pli-cp-apprenti');
});

test('La place de la feuille suit les plis, les quarts de tour et ne sort jamais de l’emplacement d’origine', () => {
  const boxes = paperBoxes(8, [fold('L'), { kind: 'turn', cw: true }, fold('T')]);
  assert.equal(boxes.length, 4);
  assert.deepEqual(boxes[0], { left: 0, top: 0, w: 8, h: 8 });
  assert.deepEqual(boxes[1], { left: 4, top: 0, w: 4, h: 8 });
  // le quart de tour se fait autour du centre de l'emplacement : la bande verticale de droite devient une bande horizontale du bas
  assert.deepEqual(boxes[2], { left: 0, top: 4, w: 8, h: 4 });
  assert.deepEqual(boxes[3], { left: 0, top: 6, w: 8, h: 2 });
  const ccw = paperBoxes(8, [fold('L'), { kind: 'turn', cw: false }]);
  assert.deepEqual(ccw[2], { left: 0, top: 0, w: 8, h: 4 });
  const flip = paperBoxes(8, [fold('L'), { kind: 'flip' }]);
  assert.deepEqual(flip[2], { left: 0, top: 0, w: 4, h: 8 });
  const diag = paperBoxes(6, [fold('D1'), fold('D2')]);
  assert.equal(diag[1].diag, 'D1');
  assert.equal(diag[2].diag, 'D12');
  assert.deepEqual(paperBoxes(4, [fold('R'), fold('B')])[2], { left: 0, top: 0, w: 2, h: 2 });
  // sur toutes les feuilles possibles : jamais en dehors de l'emplacement, et les cases suivent le même chemin que la place
  for (const grade of GRADE_IDS)
    for (let tier = 0; tier < 4; tier++)
      for (let seed = 1; seed <= 25; seed++) {
        const r = makeTampon(grade, tier, seeded(seed * 7 + tier), 'expert');
        const bs = paperBoxes(r.n, r.steps);
        bs.forEach((b, i) => {
          assert.ok(b.left >= 0 && b.top >= 0 && b.left + b.w <= r.n && b.top + b.h <= r.n, `${grade} ${tier} ${seed} cadre ${i}`);
          assert.equal(b.w, r.shapes[i].w);
          assert.equal(b.h, r.shapes[i].h);
        });
      }
});

test('La ligne visée : la plus proche du doigt, rien au milieu d’une case', () => {
  const lines = allLines(6);
  assert.deepEqual(nearestLine(3.1, 2.4, lines), { t: 'v', k: 3 });
  assert.deepEqual(nearestLine(1.5, 4.9, lines), { t: 'h', k: 5 });
  assert.equal(nearestLine(1.5, 2.5, lines), null);
  // entre un trait vertical et un trait horizontal : le plus proche gagne
  assert.deepEqual(nearestLine(2.1, 3.3, lines), { t: 'v', k: 2 });
  // les diagonales ne se visent pas au doigt
  assert.equal(nearestLine(1.5, 1.5, lines.filter((l) => l.t === 'd1' || l.t === 'd2')), null);
});

// ───────────── Progression (une partie monte doucement) ─────────────

test('Le bon pli : aucune feuille « sans axe » avant le deuxième palier, et jamais plus d’une sur trois', () => {
  for (const g of GRADE_IDS) {
    const tiers = PLI_TIERS[g];
    assert.equal(tiers[0].trap ?? 0, 0, `${g} : pas de piège dès la première feuille`);
    for (const t of tiers) assert.ok((t.trap ?? 0) <= 0.3, `${g} : trop de feuilles sans axe`);
  }
});

test('Plie, tamponne, déplie : le premier palier d’une classe n’est jamais plus dur que son dernier', () => {
  const weight = (t: (typeof TAMPON_TIERS)['cp'][number]) => t.n + 3 * t.folds + 2 * (t.turns ?? 0) + 3 * (t.flips ?? 0) + (t.diag ? 6 : 0) + 2 * (t.stamps - 1);
  for (const g of GRADE_IDS) {
    const tiers = TAMPON_TIERS[g];
    assert.ok(weight(tiers[0]) < weight(tiers[3]), `${g} : la partie doit monter`);
  }
  // et en CM2, on ne commence pas par trois plis, un quart de tour et un retournement
  assert.ok((TAMPON_TIERS.cm2[0].folds ?? 0) <= 2);
  assert.ok((TAMPON_TIERS.cm1[0].folds ?? 0) <= 2);
});

test('Le miroir : le nombre de cases à dessiner augmente d’un palier à l’autre', () => {
  for (const g of GRADE_IDS) {
    const t = MIROIR_TIERS[g];
    for (let i = 1; i < t.length; i++) assert.ok(t[i].cells[1] >= t[i - 1].cells[1], `${g} : palier ${i}`);
  }
});
