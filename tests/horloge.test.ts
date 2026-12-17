import assert from 'node:assert/strict';
import test from 'node:test';
import { jumpsOf as jumpsOfTime, addMinutes, digitalOf, durationOf, durationWords, hourAngle, minuteAngle, minutesOf, sameTime, wordsOf } from '../src/game/horloge/time';
import { DURATIONS, DURATIONS_FINE, FAULT_TEXT, H_STEPS, HorlogeGame, LIVES, MINUTES, MIN_STEP, ROUNDS, STEPS_BY_GRADE, defaultStep, faultOfPlaced, kindFor, lureTimes, makeDuree, makeLire, makePlacer, stepsFor } from '../src/game/horloge/rounds';
import type { HStep } from '../src/game/horloge/rounds';

const rngOf = (seed: number) => {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};
const STEPS: HStep[] = [1, 2, 3, 4, 5, 6];

test('les heures s’écrivent en lettres comme on les dit', () => {
  assert.equal(wordsOf({ h: 3, m: 0 }), 'trois heures');
  assert.equal(wordsOf({ h: 1, m: 0 }), 'une heure');
  assert.equal(wordsOf({ h: 12, m: 0 }), 'midi');
  assert.equal(wordsOf({ h: 8, m: 30 }), 'huit heures et demie');
  assert.equal(wordsOf({ h: 12, m: 30 }), 'midi et demi');
  assert.equal(wordsOf({ h: 7, m: 15 }), 'sept heures et quart');
  assert.equal(wordsOf({ h: 3, m: 45 }), 'quatre heures moins le quart');
  assert.equal(wordsOf({ h: 11, m: 45 }), 'midi moins le quart');
  assert.equal(wordsOf({ h: 3, m: 40 }), 'quatre heures moins vingt');
  assert.equal(wordsOf({ h: 3, m: 35 }), 'quatre heures moins vingt-cinq');
  assert.equal(wordsOf({ h: 3, m: 5 }), 'trois heures cinq');
  assert.equal(wordsOf({ h: 9, m: 25 }), 'neuf heures vingt-cinq');
  assert.equal(wordsOf({ h: 12, m: 55 }), 'une heure moins cinq');
});

test('l’écriture chiffrée et les durées', () => {
  assert.equal(digitalOf({ h: 3, m: 0 }), '3 h');
  assert.equal(digitalOf({ h: 7, m: 5 }), '7 h 05');
  assert.equal(digitalOf({ h: 4, m: 40 }), '4 h 40');
  assert.equal(durationOf(45), '45 min');
  assert.equal(durationOf(120), '2 h');
  assert.equal(durationOf(105), '1 h 45 min');
  assert.equal(durationWords(105), '1 heure 45 minutes');
  assert.equal(durationWords(60), '1 heure');
});

test('ajouter des minutes fait le tour du cadran', () => {
  assert.deepEqual(addMinutes({ h: 8, m: 45 }, 225), { h: 12, m: 30 }); // l’exemple du programme : 8 h 45 → 12 h 30
  assert.deepEqual(addMinutes({ h: 11, m: 30 }, 45), { h: 12, m: 15 });
  assert.deepEqual(addMinutes({ h: 12, m: 0 }, 60), { h: 1, m: 0 });
  assert.deepEqual(addMinutes({ h: 6, m: 0 }, 720), { h: 6, m: 0 });
  assert.deepEqual(addMinutes({ h: 1, m: 0 }, -60), { h: 12, m: 0 });
  assert.equal(minutesOf({ h: 12, m: 0 }), 0);
  assert.ok(sameTime({ h: 12, m: 15 }, { h: 12, m: 15 }));
});

test('les angles : la petite aiguille avance avec les minutes', () => {
  assert.equal(minuteAngle({ h: 3, m: 30 }), 180);
  assert.equal(minuteAngle({ h: 3, m: 15 }), 90);
  assert.equal(hourAngle({ h: 3, m: 0 }), 90);
  assert.equal(hourAngle({ h: 3, m: 30 }), 105);
  assert.equal(hourAngle({ h: 12, m: 0 }), 0);
});

test('les étapes par classe suivent le cycle 2', () => {
  assert.deepEqual(stepsFor('cp'), [1]);
  assert.deepEqual(stepsFor('ce1'), [1, 2, 3, 5]);
  assert.deepEqual(stepsFor('ce2'), [3, 4, 5, 6]);
  for (const g of Object.keys(STEPS_BY_GRADE) as Array<keyof typeof STEPS_BY_GRADE>) assert.ok(stepsFor(g).includes(defaultStep(g)) || g === 'cm1' || g === 'cm2', `étape par défaut absente pour ${g}`);
  assert.equal(H_STEPS.length, 6);
});

test('« Lis l’heure » : une seule bonne réponse, trois choix différents, dans la grille de l’étape', () => {
  for (const step of [1, 2, 3, 4] as HStep[]) {
    for (let seed = 1; seed <= 150; seed++) {
      const r = makeLire(step, rngOf(seed));
      assert.equal(r.choices.length, 3, `étape ${step} graine ${seed}`);
      assert.equal(new Set(r.choices.map(minutesOf)).size, 3, 'deux choix identiques');
      assert.ok(sameTime(r.choices[r.answer], r.time));
      assert.equal(r.faults.filter((f) => f === null).length, 1);
      for (const c of r.choices) assert.ok(MINUTES[step].includes(c.m), `minutes hors grille à l’étape ${step}`);
    }
  }
});

test('les fausses réponses sont les erreurs classiques', () => {
  // 3 h 30 lu avec les aiguilles échangées donne 6 h 15 : la petite aiguille sur le 6, la grande sur le 3
  const lures = lureTimes(4, { h: 3, m: 30 });
  assert.ok(lures.some((l) => l.fault === 'inverse' && sameTime(l.time, { h: 6, m: 15 })));
  assert.ok(lures.some((l) => l.fault === 'heure' && sameTime(l.time, { h: 4, m: 30 })));
  assert.ok(lures.some((l) => l.fault === 'minutes' && l.time.h === 3));
  // à l’étape 1 il n’y a que des heures entières
  assert.ok(lureTimes(1, { h: 5, m: 0 }).every((l) => l.time.m === 0));
});

test('« Place les aiguilles » : jamais déjà posé à 12 h, ni deux fois de suite la même heure', () => {
  for (const step of STEPS) {
    let last = undefined as ReturnType<typeof makePlacer>['time'] | undefined;
    for (let seed = 1; seed <= 120; seed++) {
      const r = makePlacer(step, rngOf(seed), last);
      assert.ok(!sameTime(r.time, { h: 12, m: 0 }), 'la réponse est déjà sur le cadran de départ');
      assert.ok(MINUTES[step].includes(r.time.m));
      if (last) assert.ok(!sameTime(r.time, last));
      last = r.time;
    }
  }
  // le pas de la grande aiguille permet d’atteindre toutes les minutes de l’étape
  for (const step of STEPS) {
    const pas = MIN_STEP[step];
    for (const m of MINUTES[step]) assert.ok(pas === 0 ? m === 0 : m % pas === 0, `étape ${step} : ${m} min inaccessible au pas ${pas}`);
  }
});

test('« Les durées » : la bonne durée est dans les choix, les trois sont différents', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const r = makeDuree(rngOf(seed));
    assert.ok(DURATIONS.includes(r.minutes));
    assert.equal(addMinutes(r.start, r.minutes).h, r.end.h);
    assert.equal(r.choices[r.answer], r.minutes);
    assert.equal(r.choices.length, 3);
    assert.equal(new Set(r.choices).size, 3);
    assert.ok(r.choices.every((c) => c >= 15 && c <= 240));
  }
});

test('les parties alternent lire et placer, et l’étape 5 ne pose que des durées', () => {
  assert.deepEqual([0, 1, 2, 3].map((i) => kindFor(3, i)), ['lire', 'placer', 'lire', 'placer']);
  assert.ok([0, 1, 2, 3, 9].every((i) => kindFor(5, i) === 'duree'));
});

test('le genre de l’erreur quand on place mal les aiguilles', () => {
  assert.equal(faultOfPlaced({ h: 3, m: 30 }, { h: 6, m: 15 }), 'inverse');
  assert.equal(faultOfPlaced({ h: 3, m: 30 }, { h: 4, m: 30 }), 'heure');
  assert.equal(faultOfPlaced({ h: 3, m: 30 }, { h: 3, m: 0 }), 'minutes');
  assert.equal(faultOfPlaced({ h: 3, m: 30 }, { h: 5, m: 15 }), 'deux');
  assert.ok(Object.values(FAULT_TEXT).every((t) => t.length > 20));
});

test('une partie : 10 questions, points, série et étoiles', () => {
  const g = new HorlogeGame(3, 'standard', rngOf(7));
  let now = 0;
  g.begin(now);
  for (let i = 0; i < ROUNDS; i++) {
    const r = g.round;
    now += 2500;
    const o = r.kind === 'placer' ? g.submitTime(r.time, now) : g.submitChoice(r.answer, now);
    assert.equal(o.kind, 'ok');
    assert.ok(o.kind === 'ok' && o.points >= 100);
    g.next();
    g.begin(now);
  }
  assert.ok(g.over);
  const res = g.result;
  assert.equal(res.rounds, ROUNDS);
  assert.equal(res.firstTry, ROUNDS);
  assert.equal(res.stars, 3);
  assert.equal(res.bestStreak, ROUNDS);
  assert.equal(res.wrong, 0);
  assert.ok(res.score > ROUNDS * 100, 'la série doit rapporter plus que 100 points par réponse');
});

test('Standard : trois erreurs finissent la partie ; Apprenti : un deuxième essai à moitié prix', () => {
  const g = new HorlogeGame(2, 'standard', rngOf(3));
  g.begin(0);
  for (let i = 0; i < 3; i++) {
    const r = g.round;
    const o = r.kind === 'placer' ? g.submitTime({ h: r.time.h === 5 ? 6 : 5, m: 5 }, 1000) : g.submitChoice((r.answer + 1) % 3, 1000);
    assert.equal(o.kind, 'no');
    assert.ok(o.kind === 'no' && !o.retry);
    g.next();
    if (!g.over) g.begin(1000);
  }
  assert.ok(g.over);
  assert.ok(g.result.noLives);
  assert.equal(LIVES.standard, 3);

  const a = new HorlogeGame(2, 'apprenti', rngOf(3));
  a.begin(0);
  const r = a.round;
  const wrong = r.kind === 'placer' ? { h: r.time.h === 5 ? 6 : 5, m: 5 } : null;
  const first = r.kind === 'placer' ? a.submitTime(wrong!, 1000) : a.submitChoice((r.answer + 1) % 3, 1000);
  assert.ok(first.kind === 'no' && first.retry && !first.lostLife);
  const second = r.kind === 'placer' ? a.submitTime(r.time, 2000) : a.submitChoice(r.answer, 2000);
  assert.ok(second.kind === 'ok' && !second.first);
  assert.ok(second.kind === 'ok' && second.points <= 100 * 1.4 * 0.5 + 1, 'un 2e essai vaut la moitié des points');
  a.next();
  assert.equal(a.result.firstTry, 0);
});

test('la page « à relire » garde les questions ratées sans doublon', () => {
  const g = new HorlogeGame(4, 'standard', rngOf(11));
  g.begin(0);
  const r = g.round;
  r.kind === 'placer' ? g.submitTime({ h: 12, m: 5 }, 100) : g.submitChoice((r.answer + 1) % 3, 100);
  g.next();
  assert.equal(g.result.missed.length, 1);
  assert.ok(g.result.missed[0].includes(':'));
});

test('la description des aiguilles ne donne pas l’heure, seulement la position', async () => {
  const { handsText } = await import('../src/game/horloge/time');
  assert.equal(handsText({ h: 3, m: 30 }), 'La petite aiguille est entre le 3 et le 4. La grande aiguille est sur le 6.');
  assert.equal(handsText({ h: 7, m: 0 }), 'La petite aiguille est sur le 7. La grande aiguille est sur le 12.');
  assert.equal(handsText({ h: 12, m: 45 }), 'La petite aiguille est entre le 12 et le 1. La grande aiguille est sur le 9.');
});

test('une durée se calcule en sauts', async () => {
  const { jumpsOf } = await import('../src/game/horloge/time');
  const j = jumpsOf({ h: 8, m: 45 }, 225);
  assert.deepEqual(j.map((x) => x.min), [15, 180, 30]);
  assert.deepEqual(j[j.length - 1].to, { h: 12, m: 30 });
  assert.deepEqual(jumpsOf({ h: 8, m: 30 }, 15).map((x) => x.min), [15]);
  assert.deepEqual(jumpsOf({ h: 3, m: 0 }, 120).map((x) => x.min), [120]);
  for (let h = 1; h <= 12; h++) for (const m of [0, 15, 30, 45]) for (const d of DURATIONS) assert.equal(jumpsOf({ h, m }, d).reduce((s, x) => s + x.min, 0), d);
});

test('« Durées en minutes » (CE2) : des durées de 10 min à 3 h par 5 min, départ et arrivée sur la grille des 5 minutes', () => {
  let nonQuart = 0;
  for (let seed = 1; seed <= 300; seed++) {
    const r = makeDuree(rngOf(seed), undefined, true);
    assert.ok(DURATIONS_FINE.includes(r.minutes));
    assert.equal(r.start.m % 5, 0);
    assert.equal(r.end.m % 5, 0);
    assert.equal(r.choices[r.answer], r.minutes);
    assert.equal(new Set(r.choices).size, 3);
    assert.ok(r.choices.every((c) => c >= 5 && c <= 240));
    if (r.minutes % 15 !== 0) nonQuart++;
  }
  assert.ok(nonQuart > 100, 'les durées en minutes doivent sortir des quarts d’heure');
  for (let h = 1; h <= 12; h++) for (const m of [0, 5, 20, 40, 55]) for (const d of DURATIONS_FINE) assert.equal(jumpsOfTime({ h, m }, d).reduce((s, x) => s + x.min, 0), d);
});

test('Les étapes de durées ne posent que des durées ; les durées du CE1 restent en quarts d’heure', () => {
  assert.equal(kindFor(5, 0), 'duree');
  assert.equal(kindFor(6, 1), 'duree');
  for (let seed = 1; seed <= 100; seed++) {
    const r = makeDuree(rngOf(seed));
    assert.equal(r.minutes % 15, 0);
    assert.equal(r.start.m % 15, 0);
  }
});
