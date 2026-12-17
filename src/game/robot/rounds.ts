import type { Grade } from '../grade';
import { ANSWER_POINTS, answerPoints, multFor, streakAfterLoss } from '../scoring';
import type { Diff } from '../scoring';
import { DIR_TEXT, MAX_CARDS, cardCount, keyOf, programText, run, shortest } from './program';
import type { Dir, Level, Pos, Program, Run, Simple } from './program';

/**
 * « Le robot » — étapes, génération des labyrinthes, essais et barème.
 *
 * Compétence : coder le déplacement d'un robot (avancer, tourner à gauche ou à droite, répéter) pour l'amener à l'arrivée (cycle 2 : coder des
 * déplacements ; cycle 3 : programmer les déplacements d'un robot). Cinq étapes, une seule difficulté nouvelle à chaque fois :
 * tout droit · tourner · labyrinthe · répéter · défi avec des boucles.
 * Chaque labyrinthe est fabriqué à partir de sa solution : il a toujours une réponse connue, que l'on montre quand l'élève n'y arrive pas.
 */

export type RStep = 1 | 2 | 3 | 4 | 5;

export const R_STEPS: Array<{ id: RStep; label: string; hint: string }> = [
  { id: 1, label: 'Tout droit', hint: 'Compte les pas jusqu’à l’étoile, puis écris le nombre.' },
  { id: 2, label: 'Tourner', hint: 'Avancer et tourner. Gauche et droite sont celles du robot.' },
  { id: 3, label: 'Labyrinthe', hint: 'Plusieurs virages : contourne les murs.' },
  { id: 4, label: 'Répéter', hint: 'Un bloc répète des ordres : moins de cartes pour le même chemin.' },
  { id: 5, label: 'Défi des boucles', hint: 'Des chemins plus longs, avec très peu de cartes.' },
];

export const R_DIFFS: Array<{ id: Diff; label: string; hint: string }> = [
  { id: 'apprenti', label: 'Apprenti', hint: 'Les mains du robot sont dessinées (G et D). 5 essais par labyrinthe.' },
  { id: 'standard', label: 'Standard', hint: 'Le robot n’a plus ses mains dessinées. 3 essais par labyrinthe.' },
  { id: 'expert', label: 'Expert', hint: 'Le robot n’a plus ses mains dessinées. 2 essais par labyrinthe.' },
];

/** Les étapes proposées selon la classe : repérer et coder des déplacements (CP, CE1), algorithmes simples (CE2), boucles (cycle 3). */
export const STEPS_BY_GRADE: Record<Grade, RStep[]> = {
  cp: [1, 2],
  ce1: [2, 3],
  ce2: [3, 4],
  cm1: [4, 5],
  cm2: [4, 5],
};

export const stepsFor = (g: Grade): RStep[] => STEPS_BY_GRADE[g];
export const defaultStep = (g: Grade): RStep => (g === 'cp' ? 1 : g === 'ce1' ? 2 : g === 'ce2' ? 3 : 4);

export const isRStep = (v: unknown): v is RStep => v === 1 || v === 2 || v === 3 || v === 4 || v === 5;
export const isRDiff = (v: unknown): v is Diff => v === 'apprenti' || v === 'standard' || v === 'expert';

export const ROUNDS = 6;
/** Essais (lancements du robot) par labyrinthe : on a le droit de se tromper et de corriger. */
export const TRIES: Record<Diff, number> = { apprenti: 5, standard: 3, expert: 2 };
/** Les mains du robot (G et D) sont dessinées sur lui : une aide pour ne pas confondre sa gauche et celle de l'écran. */
export const HANDS: Record<Diff, boolean> = { apprenti: true, standard: false, expert: false };
/**
 * Cartes en plus du programme modèle, aux étapes de boucles. Chaque carte compte, tours compris (avancer = 1, tourner = 1, une boucle = 1 + ses cartes).
 * Apprenti n'est pas limité (la boucle est conseillée, pas imposée) ; Standard et Expert gardent une marge confortable.
 */
export const SLACK: Record<Diff, number | null> = { apprenti: null, standard: 4, expert: 2 };
/** Aux étapes sans boucle, seul Expert limite les cartes : le plus court chemin (tours compris) plus ce nombre. */
export const EXPERT_SLACK = 3;
/** Aux étapes de boucles, un programme sans boucle doit dépasser le modèle d'au moins ce nombre de cartes (sinon la boucle ne sert à rien). */
export const LOOP_NEED = 3;

export const hBoard = (step: RStep, diff: Diff): string => `etape${step}-${diff}`;
export const isLoopStep = (s: RStep): boolean => s >= 4;
/** Étape « Tout droit » : une ligne droite (pas de quadrillage) ; on compte les pas puis on écrit le nombre (de 1 à LINE_LEN). */
export const LINE_LEN = 9;
/** Taille de la grille : 1 × 10 (tout droit), 3 × 3 (tourner), 5 × 5 (labyrinthe), 6 × 6 puis 7 × 7 (boucles). */
export const gridSize = (s: RStep): number => ({ 1: 6, 2: 3, 3: 5, 4: 6, 5: 7 })[s];

export type Fault = 'mur' | 'depasse' | 'ailleurs';
export const FAULT_TEXT: Record<Fault, string> = {
  mur: 'Le robot a heurté un mur. Regarde bien où il se tourne : sa gauche n’est pas toujours la tienne.',
  depasse: 'Le robot est passé sur l’arrivée sans s’y arrêter. Enlève ou change les derniers ordres.',
  ailleurs: 'Le robot s’est arrêté loin de l’arrivée. Compte les cases et les virages, puis relance.',
};

type Rng = () => number;
const pick = <T,>(list: readonly T[], rng: Rng): T => list[Math.floor(rng() * list.length)];
const between = (a: number, b: number, rng: Rng): number => a + Math.floor(rng() * (b - a + 1));
const times = (n: number, op: Simple): Simple[] => Array.from({ length: n }, () => op);

export interface Round {
  step: RStep;
  level: Level;
  /** un programme qui réussit (le modèle, ou le plus court) */
  solution: Program;
  /** le nombre de cartes du modèle */
  best: number;
  /** objectif de cartes : supprimé (c'était un indice trompeur) ; toujours null */
  budget: number | null;
}

// ───────────── Fabriquer un labyrinthe à partir de sa solution ─────────────

/** Des corps de boucle qui, répétés, font avancer le robot en escalier (il garde sa direction). */
const BODIES: Simple[][] = [
  ['F', 'R', 'F', 'L'],
  ['F', 'L', 'F', 'R'],
  ['F', 'F', 'R', 'F', 'L'],
  ['F', 'F', 'L', 'F', 'R'],
  ['F', 'R', 'F', 'F', 'L'],
  ['F', 'L', 'F', 'F', 'R'],
];

function modelFor(step: RStep, rng: Rng): Program {
  if (step === 1) return times(between(2, 5, rng), 'F');
  const side = (): Simple => (rng() < 0.5 ? 'L' : 'R');
  // Tourner : 1 ou 2 virages au plus, quelques pas (grille 3 × 3)
  if (step === 2) return [...(rng() < 0.25 ? [side()] : []), ...times(between(1, 2, rng), 'F'), side(), ...times(between(1, 2, rng), 'F')];
  if (step === 3) {
    // Labyrinthe : 2 ou 3 virages (grille 5 × 5)
    const p: Program = [];
    const segs = between(3, 4, rng);
    for (let k = 0; k < segs; k++) {
      p.push(...times(between(1, 2, rng), 'F'));
      if (k < segs - 1) p.push(side());
    }
    return p;
  }
  const body = pick(BODIES, rng);
  const loop = { rep: between(3, 4, rng), body };
  if (step === 4) return [...(rng() < 0.4 ? (['F'] as Simple[]) : []), loop, ...(rng() < 0.4 ? (['F'] as Simple[]) : [])];
  return [...times(between(1, 2, rng), 'F'), loop, side(), ...times(between(1, 3, rng), 'F')];
}

/** Pose le programme sur une grille au hasard (départ, direction) sans sortie ni croisement ; les cases hors chemin deviennent des murs avec la probabilité `wallP`. */
function place(p: Program, size: number, wallP: number, rng: Rng): Level | null {
  for (let k = 0; k < 160; k++) {
    const start = { x: between(0, size - 1, rng), y: between(0, size - 1, rng), dir: between(0, 3, rng) as Dir };
    const bare: Level = { w: size, h: size, walls: [], start, goal: { x: start.x, y: start.y } };
    const r = run(bare, p);
    if (r.crashed) continue;
    const last = r.states[r.states.length - 1];
    // un chemin qui ne repasse jamais deux fois sur la même case, et qui ne finit pas où il commence
    const seq: string[] = [];
    for (const st of r.states) {
      const c = keyOf(st.x, st.y);
      if (seq[seq.length - 1] !== c) seq.push(c);
    }
    if (new Set(seq).size !== seq.length || seq.length < 2) continue;
    const visited = new Set(seq);
    const walls: string[] = [];
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!visited.has(keyOf(x, y)) && rng() < wallP) walls.push(keyOf(x, y));
    return { w: size, h: size, walls, start, goal: { x: last.x, y: last.y } };
  }
  return null;
}

const WALL_P: Record<RStep, number> = { 1: 0, 2: 0.3, 3: 0.4, 4: 0.5, 5: 0.5 };

/** Un labyrinthe de l'étape : toujours résoluble. Aux étapes de boucles, aucun raccourci ne dispense de la boucle. */
export function makeRound(step: RStep, _diff: Diff, rng: Rng): Round {
  if (step === 1) {
    const n = between(2, 9, rng);
    const level: Level = { w: LINE_LEN + 1, h: 1, walls: [], start: { x: 0, y: 0, dir: 1 }, goal: { x: n, y: 0 } };
    return { step, level, solution: times(n, 'F'), best: n, budget: null };
  }
  const size = gridSize(step);
  for (let attempt = 0; attempt < 600; attempt++) {
    const model = modelFor(step, rng);
    const level = place(model, size, attempt < 300 ? WALL_P[step] : 1, rng);
    if (!level) continue;
    const best = shortest(level);
    if (!best) continue;
    if (isLoopStep(step)) {
      const cards = cardCount(model);
      // la boucle doit être utile : le plus court chemin sans boucle (tours compris) est nettement plus long que le modèle
      if (best.length < cards + LOOP_NEED) continue;
      return { step, level, solution: model, best: cards, budget: null };
    }
    // un vrai labyrinthe a des virages : au moins deux à l'étape 3, au moins un à l'étape 2
    const turns = best.program.filter((i) => i !== 'F').length;
    if (turns < (step === 3 ? 2 : step === 2 ? 1 : 0)) continue;
    if (step === 2 && (turns > 2 || best.length > 6)) continue;
    if (step === 3 && turns > 3) continue;
    return { step, level, solution: best.program, best: best.length, budget: null };
  }
  throw new Error(`Aucun labyrinthe pour l’étape ${step}`);
}

/** Le nombre maximal de cartes posables (assez large pour qu'un programme juste ne soit jamais refusé). */
export const limitOf = (_r?: Round): number => MAX_CARDS;
/** L'objectif de cartes (Expert, boucles) : le dépasser fait gagner moins de points, mais ne bloque jamais. */
export const goalOf = (r: Round): number | null => r.budget;

// ───────────── La partie ─────────────

export interface Done {
  ok: boolean;
  first: boolean;
  tries: number;
  cards: number;
  short: boolean;
  points: number;
}

export interface RResult {
  step: RStep;
  diff: Diff;
  score: number;
  stars: 1 | 2 | 3;
  rounds: number;
  correct: number;
  firstTry: number;
  wrong: number;
  bestStreak: number;
  /** labyrinthes réussis avec le programme le plus court (ou aussi court que le modèle) */
  shortest: number;
  /** les labyrinthes ratés, avec une solution écrite en phrase (page « à relire ») */
  missed: string[];
}

export type Outcome =
  | { kind: 'ok'; points: number; first: boolean; mult: number; cards: number; short: boolean; run: Run }
  /** `retry` : on peut corriger le programme ; sinon la solution est montrée */
  | { kind: 'no'; fault: Fault; retry: boolean; run: Run };

/** Combien le programme est proche du modèle : 1 = aussi court, 0 = deux fois plus long ou plus (sert au petit bonus d'efficacité). */
export const efficiency = (cards: number, best: number): number => Math.max(0, Math.min(1, 1 - (cards - best) / Math.max(2, best)));

export class RobotGame {
  readonly step: RStep;
  readonly diff: Diff;
  private rng: Rng;
  index = 0;
  points = 0;
  streak = 0;
  round: Round;
  tries = 0;
  over = false;
  readonly done: Done[] = [];
  private readonly missedList: string[] = [];
  private bestStreak = 0;

  constructor(step: RStep, diff: Diff, rng: Rng = Math.random) {
    this.step = step;
    this.diff = diff;
    this.rng = rng;
    this.round = makeRound(step, diff, rng);
  }

  get mult(): number {
    return multFor(this.streak);
  }

  get total(): number {
    return ROUNDS;
  }

  /** Lance le robot avec ce programme. Un programme vide ou trop long est refusé (l'écran ne le propose pas). */
  submit(program: Program): Outcome {
    const cards = cardCount(program);
    if (cards === 0 || cards > limitOf(this.round)) throw new Error('programme refusé');
    const r = run(this.round.level, program);
    if (r.reached) return this.win(cards, r);
    return this.lose(r);
  }

  private win(cards: number, r: Run): Outcome {
    const first = this.tries === 0;
    const mult = this.mult;
    const short = cards <= this.round.best;
    const points = Math.round(answerPoints(ANSWER_POINTS * (first ? 1 : 0.5), efficiency(cards, this.round.best), mult));
    this.points += points;
    if (first) this.streak++;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    this.done.push({ ok: true, first, tries: this.tries + 1, cards, short, points });
    return { kind: 'ok', points, first, mult, cards, short, run: r };
  }

  private lose(r: Run): Outcome {
    this.tries++;
    const retry = this.tries < TRIES[this.diff];
    if (!retry) {
      this.streak = streakAfterLoss(this.streak, this.diff);
      this.done.push({ ok: false, first: false, tries: this.tries, cards: 0, short: false, points: 0 });
      this.missedList.push(`Labyrinthe ${this.index + 1} : ${programText(this.round.solution)}`);
    }
    const fault: Fault = r.crashed ? 'mur' : r.passedGoal ? 'depasse' : 'ailleurs';
    return { kind: 'no', fault, retry, run: r };
  }

  next() {
    this.index++;
    this.tries = 0;
    if (this.index >= ROUNDS) {
      this.over = true;
      return;
    }
    this.round = makeRound(this.step, this.diff, this.rng);
  }

  get result(): RResult {
    const correct = this.done.filter((d) => d.ok).length;
    const firstTry = this.done.filter((d) => d.first).length;
    const played = this.done.length;
    const share = played ? firstTry / played : 0;
    return {
      step: this.step,
      diff: this.diff,
      score: this.points,
      stars: share >= 0.8 ? 3 : share >= 0.5 ? 2 : 1,
      rounds: played,
      correct,
      firstTry,
      wrong: played - correct,
      bestStreak: this.bestStreak,
      shortest: this.done.filter((d) => d.ok && d.short).length,
      missed: [...new Set(this.missedList)].slice(0, 4),
    };
  }
}

// ───────────── Dire où est le robot (lecteurs d'écran) ─────────────

/** La grille décrite en mots : où est le robot, où est l'arrivée, combien de murs. Sans donner le chemin. */
export function levelText(l: Level, pos: Pos & { dir: Dir } = l.start): string {
  if (l.h === 1) return `Une bande de ${l.w} cases : le robot est sur la première et regarde vers la droite. Compte les cases jusqu’à l’étoile.`;
  const col = (p: Pos) => `colonne ${p.x + 1}, ligne ${p.y + 1}`;
  return `Labyrinthe de ${l.w} colonnes sur ${l.h} lignes, ${l.walls.length} mur${l.walls.length > 1 ? 's' : ''}. Le robot est en ${col(pos)} et regarde ${DIR_TEXT[pos.dir]}. L’arrivée est en ${col(l.goal)}.`;
}
