import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FEATS, SCENES } from '../src/game/carte/geo';
import type { SceneId } from '../src/game/carte/geo';
import { allPlaces, placesFor, scenesFor } from '../src/game/carte/places';
import { C_TUNE, CarteRun, distanceTo, inside, judge, labelPoint, landRings, nearestOn, parsePath, placeRings } from '../src/game/carte/rules';
import { heading } from '../src/game/carte/geodesy';
import { GRADES } from '../src/game/grade';
import type { Diff } from '../src/game/scoring';
import { seeded } from './helpers';

const GRADE_IDS = GRADES.map((g) => g.id);
const SCENE_IDS: SceneId[] = ['france', 'europe', 'monde'];
const DIFFS: Diff[] = ['apprenti', 'standard', 'expert'];
const place = (id: string) => {
  const [scene] = id.split(':') as [SceneId];
  const p = allPlaces(scene).find((x) => x.id === id);
  assert.ok(p, id);
  return p;
};

// ───────────── Géométrie ─────────────

test('Lecture des chemins : déplacements relatifs, anneaux fermés ou ouverts', () => {
  const r = parsePath('M10 20l5 0 0 5-5 0zM100 100l3-4');
  assert.equal(r.length, 2);
  assert.deepEqual(r[0], { pts: [10, 20, 15, 20, 15, 25, 10, 25], closed: true });
  assert.deepEqual(r[1], { pts: [100, 100, 103, 96], closed: false });
  assert.equal(inside(r, 12, 22), true);
  assert.equal(inside(r, 30, 22), false);
});

test('Toutes les formes demandées existent, et chaque lieu a un point où écrire son nom', () => {
  for (const s of SCENE_IDS)
    for (const p of allPlaces(s)) {
      for (const f of p.feats) assert.ok(FEATS[`${s}:${f}`], `${s}:${f}`);
      const [x, y] = labelPoint(p);
      assert.ok(x > -40 && x < 1040 && y > -40 && y < SCENES[s].h + 40, `${p.id} : nom hors de la carte`);
    }
});

test('Chaque ville est sur la terre ferme, chaque mer sur l’eau (au point du nom)', () => {
  for (const s of SCENE_IDS) {
    const land = landRings(s);
    for (const p of allPlaces(s)) {
      const [x, y] = labelPoint(p);
      // une ville de la côte peut tomber juste au bord du trait de côte simplifié : à moins de 6 unités
      if (p.kind === 'ville' || p.kind === 'capitale') assert.ok(inside(land, x, y) || nearestOn(land, x, y).d < 6, `${p.id} dans l’eau`);
      if (p.kind === 'mer' || p.kind === 'ocean') assert.equal(inside(land, x, y), false, `${p.id} sur la terre`);
    }
  }
});

test('Une ville est dans le mille sur elle-même, et ratée à l’autre bout de la France', () => {
  const lyon = place('france:lyon');
  const { rings } = placeRings(lyon);
  const [x, y] = rings[0].pts;
  assert.equal(judge(lyon, x, y, 'standard').grade, 'hit');
  const brest = placeRings(place('france:brest')).rings[0].pts;
  assert.equal(judge(lyon, brest[0], brest[1], 'standard').grade, 'miss');
});

test('Les villes sont à leur place : Marseille au sud de Lille, Brest à l’ouest de Strasbourg', () => {
  const at = (id: string) => placeRings(place(id)).rings[0].pts;
  assert.ok(at('france:marseille')[1] > at('france:lille')[1] + 400);
  assert.ok(at('france:brest')[0] < at('france:strasbourg')[0] - 600);
  // Paris est en Île-de-France, Lyon en Auvergne-Rhône-Alpes
  const [px, py] = at('france:paris');
  assert.equal(distanceTo(place('france:idf'), px, py).d, 0);
  const [lx, ly] = at('france:lyon');
  assert.equal(distanceTo(place('france:ara'), lx, ly).d, 0);
  assert.ok(distanceTo(place('france:bretagne'), lx, ly).d > 200);
});

test('Une mer ne se trouve pas sur la terre, même quand sa forme mord sur la côte', () => {
  const med = place('france:mediterranee');
  const [mx, my] = labelPoint(med);
  assert.equal(distanceTo(med, mx, my).d, 0);
  const lyon = placeRings(place('france:lyon')).rings[0].pts;
  assert.ok(distanceTo(med, lyon[0], lyon[1]).d > 100);
  // la Corse est une île : un appui au milieu de l'île n'est pas « dans la Méditerranée »
  const [cx, cy] = labelPoint(place('france:corse'));
  assert.ok(distanceTo(med, cx, cy).d > 0);
});

test('Un continent : l’intérieur est dans le mille ; l’Afrique est au sud de l’Europe', () => {
  const af = place('monde:afrique');
  const eu = place('monde:europe');
  const [ax, ay] = labelPoint(af);
  const [ex, ey] = labelPoint(eu);
  assert.equal(judge(af, ax, ay, 'expert').grade, 'hit');
  assert.ok(ay > ey);
  assert.equal(judge(af, ex, ey, 'standard').grade, 'miss');
});

test('Un fleuve : un appui sur son tracé est dans le mille', () => {
  const loire = place('france:loire');
  const r = placeRings(loire).rings[0].pts;
  const i = Math.floor(r.length / 4) * 2;
  assert.equal(judge(loire, r[i] + 3, r[i + 1], 'standard').grade, 'hit');
});

test('Plus on est loin, moins on gagne : dans le mille > très près > tout près > raté', () => {
  const p = place('france:dijon');
  const [x, y] = placeRings(p).rings[0].pts;
  const order = ['hit', 'close', 'near', 'miss'];
  let last = 0;
  for (let dx = 0; dx <= 140; dx += 4) {
    const g = order.indexOf(judge(p, x + dx, y, 'standard').grade);
    assert.ok(g >= last, `distance ${dx}`);
    last = g;
  }
  assert.equal(last, 3);
});

test('La cible n’est jamais minuscule à l’écran : au moins 13 pixels pour « dans le mille »', () => {
  const p = place('france:dijon');
  const [x, y] = placeRings(p).rings[0].pts;
  // carte affichée sur 300 px : 1 px = 3,3 unités
  assert.equal(judge(p, x + 40, y, 'expert', 1000 / 300).grade, 'hit');
  assert.notEqual(judge(p, x + 40, y, 'expert', 0).grade, 'hit');
});

test('Directions : nord en haut, est à droite', () => {
  assert.equal(heading([0, 0], [10, 0]).text, 'l’est');
  assert.equal(heading([0, 0], [0, 10]).text, 'le nord');
  assert.equal(heading([0, 0], [-10, -10]).text, 'le sud-ouest');
});

// ───────────── Contenus ─────────────

test('Chaque classe a au moins 6 lieux sur chaque carte proposée, dont au moins 4 dès la première carte', () => {
  for (const g of GRADE_IDS)
    for (const s of scenesFor(g)) {
      const ps = placesFor(s, g);
      assert.ok(ps.length >= 6, `${s} ${g} : ${ps.length}`);
      assert.ok(ps.filter((p) => p.tier === 1).length >= 4, `${s} ${g} : palier 1`);
    }
});

test('Pas d’Europe avant le CM1 ; le CM2 a plus de lieux que le CP', () => {
  assert.equal(scenesFor('ce2').includes('europe'), false);
  assert.equal(scenesFor('cm1').includes('europe'), true);
  for (const s of ['france', 'monde'] as SceneId[]) assert.ok(placesFor(s, 'cm2').length > placesFor(s, 'cp').length * 2);
});

test('Une classe plus grande ne perd jamais un lieu plus facile (sauf l’Amérique, coupée en deux au CE1)', () => {
  for (const s of SCENE_IDS)
    for (let i = 1; i < GRADE_IDS.length; i++) {
      const before = placesFor(s, GRADE_IDS[i - 1]).filter((p) => p.id !== 'monde:amerique');
      const after = new Set(placesFor(s, GRADE_IDS[i]).map((p) => p.id));
      for (const p of before) assert.ok(after.has(p.id), `${p.id} disparaît en ${GRADE_IDS[i]}`);
    }
});

test('Pas deux lieux du même nom sur une carte', () => {
  for (const s of SCENE_IDS) {
    const names = allPlaces(s).map((p) => p.name);
    assert.equal(new Set(names).size, names.length, s);
  }
});

// ───────────── Partie ─────────────

const center = (r: CarteRun) => labelPoint(r.current!);

test('Une carte complète sans faute rapporte le bonus, et la carte suivante débloque le palier 2', () => {
  const r = new CarteRun('france', 'ce2', 'standard', seeded(3), 0);
  let t = 0;
  r.next(t);
  assert.ok(r.queue.every((p) => p.tier === 1));
  let o;
  do {
    const [x, y] = center(r);
    o = r.answer(x, y, (t += 1500));
    assert.notEqual(o.grade, 'miss', o.place.id);
    if (!o.waveDone) r.next(t);
  } while (!o.waveDone);
  assert.equal(o.bonus, 400);
  assert.equal(r.wavesDone, 1);
  r.next(t);
  assert.equal(r.wave, 2);
  assert.ok(r.queue.some((p) => p.tier === 2));
});

test('Un raté coûte une vie, recule la série, et le lieu revient au début de la carte suivante', () => {
  const r = new CarteRun('france', 'cm1', 'standard', seeded(5), 0);
  let t = 0;
  const first = r.next(t);
  const o = r.answer(-500, -500, (t += 1000));
  assert.equal(o.grade, 'miss');
  assert.equal(r.lives, C_TUNE.standard.lives - 1);
  assert.ok(o.dir.length > 0 && o.km > 0);
  while (r.pos < r.queue.length) {
    r.next(t);
    const [x, y] = center(r);
    r.answer(x, y, (t += 1000));
  }
  r.next(t);
  assert.equal(r.queue[0] === first || r.queue.includes(first), true);
});

test('Le temps écoulé compte comme un raté (Standard), jamais en Apprenti', () => {
  const s = new CarteRun('monde', 'ce1', 'standard', seeded(1), 0);
  s.next(0);
  assert.equal(s.late(9500), true);
  assert.equal(s.answer(null, null, 9500).grade, 'miss');
  const a = new CarteRun('monde', 'ce1', 'apprenti', seeded(1), 0);
  a.next(0);
  assert.equal(a.limit, null);
  assert.equal(a.late(60000), false);
});

test('Le chrono se resserre de carte en carte, sans descendre sous le minimum', () => {
  const r = new CarteRun('france', 'cm2', 'expert', seeded(2), 0);
  r.next(0);
  const l1 = r.limit!;
  r.wave = 30;
  assert.equal(r.limit, C_TUNE.expert.minTime);
  assert.ok(l1 > C_TUNE.expert.minTime);
});

test('Vite et juste rapporte plus que lent et juste ; la série multiplie les points', () => {
  const a = new CarteRun('france', 'cm1', 'standard', seeded(9), 0);
  a.next(0);
  const [x, y] = center(a);
  const fast = a.answer(x, y, 500).points;
  const b = new CarteRun('france', 'cm1', 'standard', seeded(9), 0);
  b.next(0);
  const slow = b.answer(x, y, 8000).points;
  assert.ok(fast > slow);
  const c = new CarteRun('france', 'cm1', 'standard', seeded(9), 0);
  c.streak = 6;
  c.next(0);
  assert.equal(c.answer(x, y, 500).points, fast * 3);
});

test('Plus de vies : partie finie ; le bilan liste les lieux à revoir', () => {
  for (const d of DIFFS) {
    const r = new CarteRun('monde', 'cm2', d, seeded(4), 0);
    let t = 0;
    while (!r.over) {
      r.next(t);
      r.answer(-900, -900, (t += 800));
    }
    const res = r.result(t);
    assert.equal(res.wrong, C_TUNE[d].lives);
    assert.equal(res.missed.length, C_TUNE[d].lives);
    assert.equal(res.score, 0);
  }
});

test('Toutes les cartes de toutes les classes se jouent jusqu’au bout en visant le centre', () => {
  for (const g of GRADE_IDS)
    for (const s of scenesFor(g))
      for (const d of DIFFS) {
        const r = new CarteRun(s, g, d, seeded(7), 0);
        let t = 0;
        for (let i = 0; i < 40; i++) {
          r.next(t);
          const [x, y] = center(r);
          const o = r.answer(x, y, (t += 1200));
          assert.notEqual(o.grade, 'miss', `${s} ${g} ${d} ${o.place.id}`);
        }
        assert.ok(r.wavesDone >= 3);
      }
});

test('CP et CE1 : seule la carte du monde ; la carte de France vient au CE2, avec les repères du programme', () => {
  assert.deepEqual(scenesFor('cp'), ['monde']);
  assert.deepEqual(scenesFor('ce1'), ['monde']);
  assert.equal(scenesFor('ce2').includes('france'), true);
  const fr = placesFor('france', 'ce2').map((p) => p.name);
  for (const n of ['Paris', 'Lyon', 'Marseille', 'Lille', 'Toulouse', 'la Seine', 'la Loire', 'les Alpes', 'le Massif central']) assert.ok(fr.includes(n), n);
  for (const n of ['Nantes', 'l’Espagne', 'Calais']) assert.equal(fr.includes(n), false, n);
  const names = placesFor('monde', 'cp').map((p) => p.name);
  assert.ok(names.includes('l’Afrique') && names.includes('la France'));
});
