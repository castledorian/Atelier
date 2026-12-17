import type { Grade } from '../grade';
import { ANSWER_POINTS, answerPoints, multFor, streakAfterLoss } from '../scoring';
import type { Diff } from '../scoring';
import { addMinutes, digitalOf, durationOf, minutesOf, sameTime, wordsOf } from './time';
import type { Time } from './time';

/**
 * « L'Horloge » — règles, étapes, génération des questions et barème.
 *
 * Compétence : lire l'heure sur une horloge à aiguilles, placer les aiguilles pour une heure donnée, puis calculer une durée (cycle 2).
 * Six étapes, une seule difficulté nouvelle à chaque fois : heures entières · demi-heures · quarts d'heure · minutes par 5 · durées en quarts d'heure · durées en minutes.
 * Dans les quatre premières, la partie alterne « Lis l'heure » (3 choix) et « Place les aiguilles » (boutons + et −, sans glisser).
 * Chaque question est fabriquée à partir de sa solution : elle a toujours une bonne réponse connue.
 */

export type HStep = 1 | 2 | 3 | 4 | 5 | 6;
export type HKind = 'lire' | 'placer' | 'duree';

export const H_STEPS: Array<{ id: HStep; label: string; hint: string }> = [
  { id: 1, label: 'Heures entières', hint: '3 h, 7 h, midi : la grande aiguille est sur le 12.' },
  { id: 2, label: 'Demi-heures', hint: 'Les heures entières, et la demie : la grande aiguille est sur le 6.' },
  { id: 3, label: 'Quarts d’heure', hint: 'Heure pile, et quart, demie, moins le quart.' },
  { id: 4, label: 'Les minutes', hint: 'Chaque chiffre du cadran vaut 5 minutes.' },
  { id: 5, label: 'Les durées', hint: 'Combien de temps entre deux heures, en heures, demi-heures et quarts d’heure ?' },
  { id: 6, label: 'Durées en minutes', hint: 'De 8 h 30 à 8 h 50 : combien de minutes ?' },
];

export const H_DIFFS: Array<{ id: Diff; label: string; hint: string }> = [
  { id: 'apprenti', label: 'Apprenti', hint: 'Tous les chiffres sont sur le cadran, une aide pour les durées, pas de vies, un 2e essai.' },
  { id: 'standard', label: 'Standard', hint: 'Les heures sont écrites sur le cadran. 3 vies.' },
  { id: 'expert', label: 'Expert', hint: 'Un cadran sans chiffres, seulement les traits. 3 vies.' },
];

/**
 * Les étapes proposées selon la classe, d'après le programme de mathématiques du cycle 2 (« repérage dans le temps et les durées ») :
 * CP, heures entières ; CE1, heures, demi-heures et quarts d'heure, durées en heures, demi-heures et quarts d'heure ;
 * CE2, heures et minutes, durées en minutes. Le CM n'a pas d'étape : le jeu n'y est pas proposé.
 */
export const STEPS_BY_GRADE: Record<Grade, HStep[]> = {
  cp: [1],
  ce1: [1, 2, 3, 5],
  ce2: [3, 4, 5, 6],
  cm1: [6],
  cm2: [6],
};

export const stepsFor = (g: Grade): HStep[] => STEPS_BY_GRADE[g];
export const defaultStep = (g: Grade): HStep => (g === 'cp' ? 1 : g === 'ce1' ? 2 : g === 'ce2' ? 3 : 6);

export const isHStep = (v: unknown): v is HStep => v === 1 || v === 2 || v === 3 || v === 4 || v === 5;
export const isHDiff = (v: unknown): v is Diff => v === 'apprenti' || v === 'standard' || v === 'expert';

export const ROUNDS = 10;
export const LIVES: Record<Diff, number | null> = { apprenti: null, standard: 3, expert: 3 };
/** Essais par question : Apprenti peut corriger une fois (la moitié des points). */
export const TRIES: Record<Diff, number> = { apprenti: 2, standard: 1, expert: 1 };
/** Les chiffres du cadran : tous (heures et minutes), seulement les heures, ou aucun. */
export const FACE: Record<Diff, 'all' | 'hours' | 'none'> = { apprenti: 'all', standard: 'hours', expert: 'none' };

export const hBoard = (step: HStep, diff: Diff): string => `etape${step}-${diff}`;

/** Les minutes possibles à chaque étape. */
export const MINUTES: Record<HStep, number[]> = {
  1: [0],
  2: [0, 30],
  3: [0, 15, 30, 45],
  4: [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55],
  5: [0, 15, 30, 45],
  6: [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55],
};

/** Pas de la grande aiguille quand on place les aiguilles ; 0 = elle reste sur le 12 (étape 1). */
export const MIN_STEP: Record<HStep, number> = { 1: 0, 2: 30, 3: 15, 4: 5, 5: 5, 6: 5 };

/** Les durées possibles à l'étape 5, en minutes (de 30 min à 4 h). */
export const DURATIONS = [30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180, 195, 210, 225, 240];

/** Les durées possibles à l'étape 6, en minutes, de 10 min à 3 h par 5 min (8 h 30 à 8 h 50, 15 h 40 à 16 h 05). */
export const DURATIONS_FINE = Array.from({ length: 35 }, (_, i) => 10 + i * 5);

/** Le genre d'erreur, pour dire à l'enfant ce qu'il faut regarder. */
export type Fault = 'inverse' | 'heure' | 'minutes' | 'deux' | 'duree';

export interface LireRound {
  kind: 'lire';
  time: Time;
  choices: Time[];
  faults: Array<Fault | null>;
  answer: number;
}
export interface PlacerRound {
  kind: 'placer';
  time: Time;
}
export interface DureeRound {
  kind: 'duree';
  start: Time;
  end: Time;
  minutes: number;
  choices: number[];
  answer: number;
}
export type Round = LireRound | PlacerRound | DureeRound;

type Rng = () => number;
const pick = <T,>(list: readonly T[], rng: Rng): T => list[Math.floor(rng() * list.length)];
const hourOf = (n: number): number => ((((n - 1) % 12) + 12) % 12) + 1;

function shuffle<T>(list: readonly T[], rng: Rng): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Une heure au hasard dans la grille de l'étape. */
export function randomTime(step: HStep, rng: Rng): Time {
  return { h: 1 + Math.floor(rng() * 12), m: pick(MINUTES[step], rng) };
}

/** Les fausses réponses les plus tentantes : aiguilles échangées, heure voisine, mauvaises minutes. Toutes dans la grille de l'étape. */
export function lureTimes(step: HStep, t: Time): Array<{ time: Time; fault: Fault }> {
  const grid = MINUTES[step];
  const out: Array<{ time: Time; fault: Fault }> = [];
  // les aiguilles échangées : « 3 h 30 » lu comme « 6 h 15 » (la petite aiguille sur le 6, la grande sur le 3)
  if (t.m % 5 === 0 && t.m !== 0) out.push({ time: { h: t.m / 5, m: (t.h % 12) * 5 }, fault: 'inverse' });
  out.push({ time: { h: hourOf(t.h + 1), m: t.m }, fault: 'heure' });
  out.push({ time: { h: hourOf(t.h - 1), m: t.m }, fault: 'heure' });
  for (const m of grid) if (m !== t.m) out.push({ time: { h: t.h, m }, fault: 'minutes' });
  return out.filter((c) => grid.includes(c.time.m) && c.time.h >= 1 && c.time.h <= 12 && !sameTime(c.time, t));
}

export function makeLire(step: HStep, rng: Rng, avoid?: Time): LireRound {
  let time = randomTime(step, rng);
  for (let i = 0; i < 12 && avoid && sameTime(time, avoid); i++) time = randomTime(step, rng);
  const pool = lureTimes(step, time);
  const chosen: Array<{ time: Time; fault: Fault }> = [];
  // on prend deux leurres différents, de genres différents quand c'est possible
  for (const c of shuffle(pool, rng)) {
    if (chosen.length >= 2) break;
    if (chosen.some((x) => sameTime(x.time, c.time))) continue;
    if (chosen.length === 1 && chosen[0].fault === c.fault && pool.some((p) => p.fault !== c.fault && !sameTime(p.time, chosen[0].time))) continue;
    chosen.push(c);
  }
  const all = shuffle([{ time, fault: null as Fault | null }, ...chosen], rng);
  return { kind: 'lire', time, choices: all.map((a) => a.time), faults: all.map((a) => a.fault), answer: all.findIndex((a) => a.fault === null) };
}

export function makePlacer(step: HStep, rng: Rng, avoid?: Time): PlacerRound {
  let time = randomTime(step, rng);
  // le cadran de départ montre 12 h : la réponse ne doit pas être déjà posée
  for (let i = 0; i < 40 && (sameTime(time, { h: 12, m: 0 }) || (avoid && sameTime(time, avoid))); i++) time = randomTime(step, rng);
  return { kind: 'placer', time };
}

export function makeDuree(rng: Rng, avoid?: Time, fine = false): DureeRound {
  const grid: HStep = fine ? 6 : 5;
  let start = randomTime(grid, rng);
  for (let i = 0; i < 12 && avoid && sameTime(start, avoid); i++) start = randomTime(grid, rng);
  const minutes = pick(fine ? DURATIONS_FINE : DURATIONS, rng);
  const end = addMinutes(start, minutes);
  const near = (fine ? [5, -5, 10, -10, 15, -15, 60, -60] : [15, -15, 30, -30, 60, -60]).map((d) => minutes + d).filter((d) => d >= (fine ? 5 : 15) && d <= 240 && d !== minutes);
  const lures: number[] = [];
  for (const d of shuffle(near, rng)) if (lures.length < 2 && !lures.includes(d)) lures.push(d);
  const all = shuffle([minutes, ...lures], rng);
  return { kind: 'duree', start, end, minutes, choices: all, answer: all.indexOf(minutes) };
}

export function roundSig(r: Round): string {
  return r.kind === 'duree' ? `d|${digitalOf(r.start)}|${r.minutes}` : `${r.kind[0]}|${digitalOf(r.time)}`;
}

/** Les parties alternent « lis l'heure » et « place les aiguilles » ; les étapes 5 et 6 ne posent que des durées. */
export const kindFor = (step: HStep, index: number): HKind => (step >= 5 ? 'duree' : index % 2 === 0 ? 'lire' : 'placer');

export function makeRound(step: HStep, index: number, rng: Rng, avoid?: Time): Round {
  const k = kindFor(step, index);
  return k === 'lire' ? makeLire(step, rng, avoid) : k === 'placer' ? makePlacer(step, rng, avoid) : makeDuree(rng, avoid, step === 6);
}

// ───────────── Le retour d'erreur : ce qu'il faut regarder ─────────────

/** Genre de l'erreur quand l'enfant a placé `got` au lieu de `want`. */
export function faultOfPlaced(want: Time, got: Time): Fault {
  if (want.m !== 0 && got.h === (want.m / 5 === 0 ? 12 : want.m / 5) && got.m === (want.h % 12) * 5) return 'inverse';
  if (got.m === want.m) return 'heure';
  if (got.h === want.h) return 'minutes';
  return 'deux';
}

export const FAULT_TEXT: Record<Fault, string> = {
  inverse: 'Attention : la petite aiguille montre l’heure, la grande aiguille montre les minutes.',
  heure: 'Les minutes sont bonnes. Regarde la petite aiguille : quel chiffre vient-elle de passer ?',
  minutes: 'L’heure est bonne. Regarde la grande aiguille : chaque chiffre vaut 5 minutes.',
  deux: 'Ni l’heure ni les minutes ne sont justes. La petite aiguille donne l’heure, la grande donne les minutes.',
  duree: 'Compte en deux temps : d’abord jusqu’à l’heure pile, puis les heures, puis les minutes.',
};

// ───────────── La partie ─────────────

/** Temps (secondes) en dessous duquel la vitesse est « maximale », et au-delà duquel elle ne rapporte plus rien. */
export function timeRef(kind: HKind, diff: Diff): { fast: number; slow: number } {
  const k = diff === 'expert' ? 1 : diff === 'standard' ? 1.4 : 1.9;
  const fast = (kind === 'lire' ? 3 : kind === 'placer' ? 7 : 10) * k;
  return { fast, slow: fast * 3 };
}

export function fastOf(kind: HKind, diff: Diff, seconds: number): number {
  const { fast, slow } = timeRef(kind, diff);
  return Math.max(0, Math.min(1, (slow - seconds) / (slow - fast)));
}

export interface Done {
  ok: boolean;
  first: boolean;
  seconds: number;
  points: number;
}

export interface HResult {
  step: HStep;
  diff: Diff;
  score: number;
  stars: 1 | 2 | 3;
  rounds: number;
  correct: number;
  firstTry: number;
  wrong: number;
  bestStreak: number;
  avgSeconds: number;
  noLives: boolean;
  /** les questions ratées, écrites pour la page « à relire » */
  missed: string[];
}

export type Outcome =
  | { kind: 'ok'; points: number; first: boolean; seconds: number; mult: number }
  /** `retry` : on peut corriger sur la même question ; `fault` : ce qu'il faut regarder ; `lostLife` : une vie en moins */
  | { kind: 'no'; retry: boolean; lostLife: boolean; fault: Fault; seconds: number };

export class HorlogeGame {
  readonly step: HStep;
  readonly diff: Diff;
  private rng: Rng;
  index = 0;
  points = 0;
  streak = 0;
  lives: number | null;
  round: Round;
  tries = 0;
  over = false;
  private startedAt = 0;
  private last: Time | undefined;
  readonly done: Done[] = [];
  private readonly missedList: string[] = [];
  private bestStreak = 0;
  private lostAll = false;

  constructor(step: HStep, diff: Diff, rng: Rng = Math.random) {
    this.step = step;
    this.diff = diff;
    this.rng = rng;
    this.lives = LIVES[diff];
    this.round = this.fresh();
  }

  private fresh(): Round {
    const r = makeRound(this.step, this.index, this.rng, this.last);
    this.last = r.kind === 'duree' ? r.start : r.time;
    return r;
  }

  get mult(): number {
    return multFor(this.streak);
  }

  get total(): number {
    return ROUNDS;
  }

  begin(nowMs: number) {
    this.startedAt = nowMs;
  }

  /** Fin d'une pause commencée à `pausedAt` : le temps de pause ne compte pas. */
  resume(pausedAt: number, nowMs: number) {
    this.startedAt = this.startedAt > pausedAt ? nowMs : this.startedAt + Math.max(0, nowMs - pausedAt);
  }

  private seconds(nowMs: number): number {
    return Math.max(0, (nowMs - this.startedAt) / 1000);
  }

  private win(nowMs: number): Outcome {
    const seconds = this.seconds(nowMs);
    const first = this.tries === 0;
    const mult = this.mult;
    const points = Math.round(answerPoints(ANSWER_POINTS * (first ? 1 : 0.5), fastOf(this.round.kind, this.diff, seconds), mult));
    this.points += points;
    if (first) this.streak++;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    this.done.push({ ok: true, first, seconds, points });
    return { kind: 'ok', points, first, seconds, mult };
  }

  private lose(nowMs: number, fault: Fault): Outcome {
    const seconds = this.seconds(nowMs);
    this.tries++;
    let lostLife = false;
    if (this.lives !== null) {
      this.lives--;
      lostLife = true;
    }
    this.streak = streakAfterLoss(this.streak, this.diff);
    if (this.lives !== null && this.lives <= 0) this.lostAll = true;
    const retry = this.tries < TRIES[this.diff] && !this.lostAll;
    if (!retry) {
      this.done.push({ ok: false, first: false, seconds, points: 0 });
      this.missedList.push(describeRound(this.round));
    }
    return { kind: 'no', retry, lostLife, fault, seconds };
  }

  /** « Lis l'heure » et « Les durées » : le numéro du choix touché. */
  submitChoice(i: number, nowMs: number): Outcome {
    const r = this.round;
    if (r.kind === 'placer') throw new Error('mauvais mode');
    if (i === r.answer) return this.win(nowMs);
    return this.lose(nowMs, r.kind === 'lire' ? (r.faults[i] ?? 'minutes') : 'duree');
  }

  /** « Place les aiguilles » : l'heure montrée par les aiguilles. */
  submitTime(t: Time, nowMs: number): Outcome {
    const r = this.round;
    if (r.kind !== 'placer') throw new Error('mauvais mode');
    if (sameTime(t, r.time)) return this.win(nowMs);
    return this.lose(nowMs, faultOfPlaced(r.time, t));
  }

  next() {
    this.index++;
    this.tries = 0;
    if (this.index >= ROUNDS || this.lostAll) {
      this.over = true;
      return;
    }
    this.round = this.fresh();
  }

  get result(): HResult {
    const correct = this.done.filter((d) => d.ok).length;
    const firstTry = this.done.filter((d) => d.first).length;
    const played = this.done.length;
    const share = played ? firstTry / played : 0;
    return {
      step: this.step,
      diff: this.diff,
      score: this.points,
      stars: share >= 0.85 ? 3 : share >= 0.6 ? 2 : 1,
      rounds: played,
      correct,
      firstTry,
      wrong: played - correct,
      bestStreak: this.bestStreak,
      avgSeconds: played ? this.done.reduce((s, d) => s + d.seconds, 0) / played : 0,
      noLives: this.lostAll,
      missed: [...new Set(this.missedList)].slice(0, 6),
    };
  }
}

/** La question, écrite pour la page « à relire ». */
export function describeRound(r: Round): string {
  if (r.kind === 'duree') return `de ${digitalOf(r.start)} à ${digitalOf(r.end)} : ${durationOf(r.minutes)}`;
  return `${digitalOf(r.time)} : ${wordsOf(r.time)}`;
}

/** Le nombre de minutes entre deux heures du cadran, en avançant (0 à 719). */
export const elapsed = (a: Time, b: Time): number => (((minutesOf(b) - minutesOf(a)) % 720) + 720) % 720;
