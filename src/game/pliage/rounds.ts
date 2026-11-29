import type { Grade } from '../grade';
import { ANSWER_POINTS, answerPoints, multFor, streakAfterLoss } from '../scoring';
import type { Diff } from '../scoring';
import { allLines, axesOf, blank, creaseLines, domain, foldAll, inkCells, inside, isAxis, keyOf, layerCount, lineKey, mergeSegs, mirror, mismatches, preimage, same, stepShape } from './fold';
import type { Cell, Ink, Line, Seg, Shape, Step } from './fold';

/**
 * « Pliage » — règles, niveaux, génération des feuilles et barème.
 *
 * Trois jeux, une seule idée : la réponse se DÉDUIT toujours (aucune réponse à deviner parmi trois), et chaque feuille est
 * fabriquée par le programme à partir de sa solution, donc elle a toujours une bonne réponse connue.
 *  - Plie, tamponne, déplie : la feuille se plie, une tache d'encre traverse toutes les épaisseurs ; où seront les taches une fois dépliée ?
 *  - Le bon pli : sur quelle ligne plier pour que les deux moitiés de la figure se recouvrent ?
 *  - Le miroir : la moitié d'une figure est dessinée, on dessine l'autre moitié.
 */

export type PMode = 'tampon' | 'pli' | 'miroir';

export const P_MODES: Array<{ id: PMode; label: string; hint: string }> = [
  { id: 'tampon', label: 'Plie, tamponne, déplie', hint: 'La feuille se plie, l’encre traverse : où seront les taches une fois dépliée ?' },
  { id: 'pli', label: 'Le bon pli', hint: 'Trouve la ligne qui plie la figure en deux moitiés qui se recouvrent.' },
  { id: 'miroir', label: 'Le miroir', hint: 'Dessine l’autre moitié de la figure, comme dans un miroir.' },
];

export const P_DIFFS: Array<{ id: Diff; label: string; hint: string }> = [
  { id: 'apprenti', label: 'Apprenti', hint: 'Les plis sont tracés et numérotés, pas de vie perdue. Le temps ne presse pas.' },
  { id: 'standard', label: 'Standard', hint: 'Les plis sont tracés. 3 vies.' },
  { id: 'expert', label: 'Expert', hint: 'Aucun trait pour t’aider, et le temps presse. 3 vies.' },
];

export const isPMode = (v: unknown): v is PMode => v === 'tampon' || v === 'pli' || v === 'miroir';
export const isPDiff = (v: unknown): v is Diff => v === 'apprenti' || v === 'standard' || v === 'expert';

/** Nombre de feuilles dans une partie. */
export const ROUNDS = 10;
/** Vies : en Apprenti, on ne perd jamais (null). */
export const LIVES: Record<Diff, number | null> = { apprenti: null, standard: 3, expert: 3 };
/** « Le bon pli » : nombre d'essais par feuille (le deuxième vaut moitié moins de points). */
export const PLI_TRIES: Record<Diff, number> = { apprenti: 2, standard: 1, expert: 1 };

export const pBoard = (mode: PMode, grade: Grade, diff: Diff): string => `${mode}-${grade}-${diff}`;

// ───────────── Niveaux : quatre marches par classe ─────────────

/** Plie, tamponne, déplie. `stamps` : nombre de taches ; `turns` / `flips` : quarts de tour et retournements entre deux plis. */
export interface TamponTier {
  n: number;
  folds: number;
  turns?: number;
  flips?: number;
  /** plis en diagonale : un seul (D1 ou D2) ou les deux à la suite */
  diag?: 'one' | 'two';
  stamps: number;
}

const T = (n: number, folds: number, stamps = 1, extra: Partial<TamponTier> = {}): TamponTier => ({ n, folds, stamps, ...extra });

export const TAMPON_TIERS: Record<Grade, TamponTier[]> = {
  cp: [T(4, 1), T(4, 1, 2), T(4, 2), T(6, 1)],
  ce1: [T(4, 2), T(6, 1), T(6, 1, 2), T(6, 2)],
  ce2: [T(6, 2), T(8, 2), T(6, 1, 2), T(8, 3)],
  // chaque classe reprend en douceur (le premier palier est plus facile que le dernier de la classe d'avant), puis monte
  cm1: [T(6, 2), T(6, 0, 2, { diag: 'one' }), T(8, 3, 1, { turns: 1 }), T(8, 3, 1, { turns: 2 })],
  cm2: [T(8, 2, 1, { turns: 1 }), T(8, 0, 1, { diag: 'two' }), T(8, 3, 1, { turns: 1 }), T(8, 3, 1, { turns: 1, flips: 1 })],
};

/** Le bon pli. `axes` : où peut se trouver l'axe (au milieu, décalé, en diagonale) ; `trap` : part de feuilles sans aucun axe. */
export interface PliTier {
  n: number;
  axes: Array<'center' | 'off' | 'diag'>;
  cells: [number, number];
  trap?: number;
}

export const PLI_TIERS: Record<Grade, PliTier[]> = {
  cp: [
    { n: 4, axes: ['center'], cells: [4, 6] },
    { n: 4, axes: ['center'], cells: [5, 8] },
    { n: 4, axes: ['center'], cells: [6, 9] },
    { n: 4, axes: ['center'], cells: [6, 10] },
  ],
  ce1: [
    { n: 4, axes: ['center'], cells: [6, 9] },
    { n: 6, axes: ['center'], cells: [6, 10] },
    { n: 6, axes: ['center'], cells: [8, 12] },
    { n: 6, axes: ['center'], cells: [9, 13] },
  ],
  ce2: [
    { n: 6, axes: ['center'], cells: [8, 12] },
    { n: 6, axes: ['center', 'off'], cells: [8, 12] },
    { n: 6, axes: ['center', 'off', 'diag'], cells: [8, 14] },
    { n: 8, axes: ['center', 'off', 'diag'], cells: [10, 16] },
  ],
  cm1: [
    { n: 6, axes: ['center', 'off', 'diag'], cells: [8, 14] },
    { n: 8, axes: ['center', 'off', 'diag'], cells: [10, 16] },
    { n: 8, axes: ['off', 'diag'], cells: [10, 18], trap: 0.15 },
    { n: 8, axes: ['center', 'off', 'diag'], cells: [12, 20], trap: 0.2 },
  ],
  cm2: [
    { n: 8, axes: ['center', 'off', 'diag'], cells: [10, 18] },
    { n: 8, axes: ['off', 'diag'], cells: [12, 20], trap: 0.15 },
    { n: 8, axes: ['center', 'off', 'diag'], cells: [14, 22], trap: 0.25 },
    { n: 8, axes: ['off', 'diag'], cells: [14, 22], trap: 0.3 },
  ],
};

/** Le miroir. `cells` : combien de cases il faut ajouter pour compléter la figure. */
export interface MirTier {
  n: number;
  axes: Array<'center' | 'off' | 'diag'>;
  cells: [number, number];
}

export const MIROIR_TIERS: Record<Grade, MirTier[]> = {
  cp: [
    { n: 4, axes: ['center'], cells: [3, 4] },
    { n: 4, axes: ['center'], cells: [4, 5] },
    { n: 4, axes: ['center'], cells: [4, 6] },
    { n: 4, axes: ['center'], cells: [5, 7] },
  ],
  ce1: [
    { n: 4, axes: ['center'], cells: [4, 6] },
    { n: 6, axes: ['center'], cells: [5, 7] },
    { n: 6, axes: ['center'], cells: [6, 9] },
    { n: 6, axes: ['center'], cells: [7, 10] },
  ],
  ce2: [
    { n: 6, axes: ['center'], cells: [6, 9] },
    { n: 6, axes: ['center', 'off'], cells: [6, 9] },
    { n: 6, axes: ['center', 'off'], cells: [6, 10] },
    { n: 8, axes: ['center', 'off'], cells: [8, 12] },
  ],
  cm1: [
    { n: 6, axes: ['diag', 'off'], cells: [7, 11] },
    { n: 8, axes: ['center', 'off'], cells: [9, 13] },
    { n: 8, axes: ['center', 'off', 'diag'], cells: [10, 14] },
    { n: 8, axes: ['off', 'diag'], cells: [11, 16] },
  ],
  cm2: [
    { n: 8, axes: ['center', 'off', 'diag'], cells: [9, 12] },
    { n: 8, axes: ['off', 'diag'], cells: [10, 14] },
    { n: 8, axes: ['off', 'diag'], cells: [12, 16] },
    { n: 8, axes: ['off', 'diag'], cells: [14, 18] },
  ],
};

/** Marche du niveau (0 à 3) pour la feuille numéro `round` : la partie monte doucement, plus tard et plus haut en Expert. */
export function tierFor(round: number, diff: Diff): number {
  if (diff === 'apprenti') return Math.min(2, Math.floor((round * 3) / ROUNDS));
  if (diff === 'standard') return Math.min(3, Math.floor((round * 4) / ROUNDS));
  return Math.min(3, 1 + Math.floor((round * 3) / ROUNDS));
}

// ───────────── Les feuilles ─────────────

export interface TamponRound {
  mode: 'tampon';
  tier: number;
  n: number;
  steps: Step[];
  /** la feuille avant le premier geste, puis après chacun (steps.length + 1 formes) */
  shapes: Shape[];
  /** où tombent les taches sur la feuille pliée */
  stamps: Cell[];
  /** les cases de la feuille dépliée qui recevront de l'encre : la bonne réponse */
  answer: Cell[];
  /** épaisseurs de papier sous une tache */
  layers: number;
  /** les plis, tracés sur la feuille dépliée */
  creases: Array<Seg & { step: number }>;
}

export interface PliRound {
  mode: 'pli';
  tier: number;
  n: number;
  ink: Ink;
  /** tous les axes de symétrie de la figure (au moins un, sauf piège) */
  valid: Line[];
  /** une feuille sans aucun axe : il faut répondre « aucun pli ne marche » */
  none: boolean;
  /** le bouton « aucun pli ne marche » est proposé */
  canNone: boolean;
}

export interface MirRound {
  mode: 'miroir';
  tier: number;
  n: number;
  axis: Line;
  /** la moitié déjà dessinée */
  given: Ink;
  /** les cases à ajouter : la bonne réponse */
  answer: Cell[];
}

export type Round = TamponRound | PliRound | MirRound;

type Rng = () => number;
const pick = <T>(list: readonly T[], rng: Rng): T => list[Math.floor(rng() * list.length)];
const range = (lo: number, hi: number, rng: Rng) => lo + Math.floor(rng() * (hi - lo + 1));

/** Suite de gestes pour une feuille de côté n (plis en moitié, quarts de tour et retournements entre deux plis). */
function buildSteps(t: TamponTier, rng: Rng, extras: boolean): Step[] | null {
  if (t.diag) {
    const first: Step = { kind: 'fold', dir: t.diag === 'two' ? 'D1' : pick(['D1', 'D2'] as const, rng) };
    return t.diag === 'two' ? [first, { kind: 'fold', dir: 'D2' }] : [first];
  }
  for (let attempt = 0; attempt < 200; attempt++) {
    // où glisser les quarts de tour et retournements : entre deux plis seulement (après le dernier pli, ils ne changeraient rien)
    const slots: Step[][] = Array.from({ length: Math.max(0, t.folds - 1) }, () => []);
    if (extras && slots.length > 0) {
      for (let i = 0; i < (t.turns ?? 0); i++) slots[Math.floor(rng() * slots.length)].push({ kind: 'turn', cw: rng() < 0.5 });
      for (let i = 0; i < (t.flips ?? 0); i++) slots[Math.floor(rng() * slots.length)].push({ kind: 'flip' });
    }
    let shape: Shape = { h: t.n, w: t.n };
    const steps: Step[] = [];
    let lastVertical: boolean | null = null;
    let ok = true;
    for (let k = 0; k < t.folds && ok; k++) {
      const dirs = (['L', 'R', 'T', 'B'] as const).filter((d) => stepShape(shape, { kind: 'fold', dir: d }));
      if (dirs.length === 0) {
        ok = false;
        break;
      }
      // on préfère alterner un pli vertical et un pli horizontal (plus lisible), mais pas toujours
      let choices: readonly (typeof dirs)[number][] = dirs;
      if (lastVertical !== null && rng() < 0.8) {
        const alt = dirs.filter((d) => (d === 'L' || d === 'R') !== lastVertical);
        if (alt.length > 0) choices = alt;
      }
      const dir = pick(choices, rng);
      lastVertical = dir === 'L' || dir === 'R';
      const st: Step = { kind: 'fold', dir };
      steps.push(st);
      shape = stepShape(shape, st) as Shape;
      for (const e of slots[k] ?? []) {
        const next = stepShape(shape, e);
        if (!next) {
          ok = false;
          break;
        }
        steps.push(e);
        shape = next;
        if (e.kind === 'turn') lastVertical = lastVertical === null ? null : !lastVertical;
      }
    }
    if (ok) return steps;
  }
  return null;
}

export function makeTampon(grade: Grade, tier: number, rng: Rng, diff: Diff = 'standard'): TamponRound {
  const t = TAMPON_TIERS[grade][Math.max(0, Math.min(3, tier))];
  const steps = buildSteps(t, rng, diff !== 'apprenti');
  const f = steps ? foldAll(t.n, steps) : null;
  if (!steps || !f) throw new Error('feuille impossible');
  const layers = layerCount(f);
  const most = Math.max(...layers.values());
  // la tache tombe là où il y a le plus d'épaisseurs : c'est là que le raisonnement est le plus complet
  const spots = domain(f).filter((p) => layers.get(keyOf(p)) === most);
  const stamps: Cell[] = [];
  const pool = spots.slice();
  for (let i = 0; i < t.stamps && pool.length > 0; i++) stamps.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  return {
    mode: 'tampon',
    tier,
    n: t.n,
    steps,
    shapes: f.shapes,
    stamps,
    answer: preimage(f, stamps),
    layers: most,
    creases: mergeSegs(creaseLines(t.n, steps)),
  };
}

// ───── figures symétriques ─────

/** Choisit un axe selon le niveau. */
function chooseAxis(n: number, kinds: ReadonlyArray<'center' | 'off' | 'diag'>, rng: Rng): Line {
  const kind = pick(kinds, rng);
  if (kind === 'diag') return { t: pick(['d1', 'd2'] as const, rng), k: 0 };
  const t = pick(['v', 'h'] as const, rng);
  if (kind === 'center') return { t, k: n / 2 };
  const ks: number[] = [];
  for (let k = 2; k <= n - 2; k++) if (k !== n / 2) ks.push(k);
  return { t, k: pick(ks, rng) };
}

/**
 * Une tache de cases collées les unes aux autres, qui part près de l'axe et grandit au hasard.
 * `allowed` dit quelles cases on a le droit de prendre ; `touch` : cases où commencer (près de l'axe).
 */
function blob(n: number, size: number, touch: Cell[], allowed: (p: Cell) => boolean, rng: Rng): Cell[] {
  const starts = touch.filter(allowed);
  if (starts.length === 0) return [];
  const got = new Map<string, Cell>();
  const first = pick(starts, rng);
  got.set(keyOf(first), first);
  let guard = 0;
  while (got.size < size && guard++ < 400) {
    const from = pick([...got.values()], rng);
    const d = pick([[0, 1], [1, 0], [0, -1], [-1, 0]], rng);
    const p = { r: from.r + d[0], c: from.c + d[1] };
    if (inside(n, p) && allowed(p)) got.set(keyOf(p), p);
  }
  return [...got.values()];
}

/** Les cases qui touchent un axe (là où une figure symétrique « se recolle ») et dont le symétrique reste sur la feuille. */
function touching(n: number, a: Line): Cell[] {
  const out: Cell[] = [];
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) {
      const near = a.t === 'v' ? c === a.k - 1 || c === a.k : a.t === 'h' ? r === a.k - 1 || r === a.k : a.t === 'd1' ? Math.abs(r - c) <= 1 : Math.abs(r + c - (n - 1)) <= 1;
      if (near && inside(n, mirror(n, { r, c }, a))) out.push({ r, c });
    }
  return out;
}

function symmetricInk(n: number, axis: Line, cells: [number, number], rng: Rng): Ink {
  const ink = blank(n);
  const want = range(cells[0], cells[1], rng);
  // on dessine d'un côté, puis on recopie de l'autre
  const seeds = blob(n, Math.max(2, Math.round(want / 2)), touching(n, axis), (p) => inside(n, mirror(n, p, axis)), rng);
  for (const p of seeds) {
    const m = mirror(n, p, axis);
    ink[p.r][p.c] = true;
    if (inside(n, m)) ink[m.r][m.c] = true;
  }
  return ink;
}

export function makePli(grade: Grade, tier: number, rng: Rng): PliRound {
  const t = PLI_TIERS[grade][Math.max(0, Math.min(3, tier))];
  const trap = (t.trap ?? 0) > 0 && rng() < (t.trap ?? 0);
  let best: Ink | null = null;
  for (let attempt = 0; attempt < 60; attempt++) {
    const axis = chooseAxis(t.n, t.axes, rng);
    const ink = symmetricInk(t.n, axis, t.cells, rng);
    const count = inkCells(ink).length;
    if (count < t.cells[0] - 2 || count > t.cells[1] + 2) continue;
    if (!isAxis(ink, axis)) continue;
    if (trap) {
      // un piège : la figure ressemble à une figure symétrique, mais une seule case de travers casse tous les axes
      const cells: Cell[] = [];
      for (let r = 0; r < t.n; r++) for (let c = 0; c < t.n; c++) cells.push({ r, c });
      const order = cells.sort(() => rng() - 0.5);
      for (const p of order) {
        const broken = ink.map((row) => row.slice());
        broken[p.r][p.c] = !broken[p.r][p.c];
        if (inkCells(broken).length >= t.cells[0] - 2 && axesOf(broken).length === 0) {
          best = broken;
          break;
        }
      }
      if (best) break;
      continue;
    }
    // aux premières classes, la figure ne doit avoir aucun axe « hors programme » (diagonale, axe décalé) même par hasard
    const found = axesOf(ink);
    const allowed = (l: Line): boolean => (l.t === 'd1' || l.t === 'd2' ? t.axes.includes('diag') : l.k === t.n / 2 ? t.axes.includes('center') : t.axes.includes('off'));
    if (found.some((l) => !allowed(l))) continue;
    // on préfère les figures qui n'ont qu'un ou deux axes : une réponse nette
    if (found.length > 2) {
      best = best ?? ink;
      continue;
    }
    best = ink;
    break;
  }
  if (!best) {
    // dernier recours, toujours valable : une petite croix posée sur le milieu
    best = blank(t.n);
    const m = t.n / 2;
    best[0][m - 1] = best[0][m] = true;
    for (let c = m - 2; c <= m + 1; c++) best[1][c] = true;
    best[2][m - 1] = best[2][m] = true;
  }
  const valid = axesOf(best);
  return { mode: 'pli', tier, n: t.n, ink: best, valid, none: valid.length === 0, canNone: (t.trap ?? 0) > 0 };
}

export function makeMiroir(grade: Grade, tier: number, rng: Rng): MirRound {
  const t = MIROIR_TIERS[grade][Math.max(0, Math.min(3, tier))];
  for (let attempt = 0; attempt < 200; attempt++) {
    const axis = chooseAxis(t.n, t.axes, rng);
    const goal = range(t.cells[0], t.cells[1], rng);
    // le côté dessiné : un des deux, au hasard
    const side = rng() < 0.5;
    const onSide = (p: Cell): boolean => {
      if (axis.t === 'v') return side ? p.c < axis.k : p.c >= axis.k;
      if (axis.t === 'h') return side ? p.r < axis.k : p.r >= axis.k;
      return axis.t === 'd1' ? (side ? p.r >= p.c : p.r <= p.c) : side ? p.r + p.c >= t.n - 1 : p.r + p.c <= t.n - 1;
    };
    const given = blank(t.n);
    const seeds = blob(t.n, goal + 2, touching(t.n, axis), (p) => onSide(p) && inside(t.n, mirror(t.n, p, axis)), rng);
    for (const p of seeds) given[p.r][p.c] = true;
    const answer = inkCells(given)
      .map((p) => mirror(t.n, p, axis))
      .filter((m) => inside(t.n, m) && !given[m.r][m.c]);
    const uniq = [...new Map(answer.map((p) => [keyOf(p), p])).values()];
    if (uniq.length < t.cells[0] || uniq.length > t.cells[1] + 2) continue;
    return { mode: 'miroir', tier, n: t.n, axis, given, answer: uniq.sort((a, b) => a.r - b.r || a.c - b.c) };
  }
  throw new Error('figure impossible');
}

/** Une signature pour ne pas proposer deux fois de suite la même feuille. */
export function roundSig(r: Round): string {
  if (r.mode === 'tampon') return `t|${r.n}|${JSON.stringify(r.steps)}|${r.stamps.map(keyOf).join(';')}`;
  if (r.mode === 'pli') return `p|${r.n}|${inkCells(r.ink).map(keyOf).join(';')}`;
  return `m|${r.n}|${lineKey(r.axis)}|${inkCells(r.given).map(keyOf).join(';')}`;
}

export function makeRound(mode: PMode, grade: Grade, tier: number, rng: Rng, diff: Diff = 'standard'): Round {
  return mode === 'tampon' ? makeTampon(grade, tier, rng, diff) : mode === 'pli' ? makePli(grade, tier, rng) : makeMiroir(grade, tier, rng);
}

// ───────────── La partie ─────────────

/** Nombre de cases à trouver (sert à régler le temps attendu). */
export const workOf = (r: Round): number => (r.mode === 'tampon' ? r.answer.length : r.mode === 'miroir' ? r.answer.length : 3);

/** Temps (secondes) en dessous duquel la vitesse est « maximale », et au-delà duquel elle ne rapporte plus rien. */
export function timeRef(r: Round, diff: Diff): { fast: number; slow: number } {
  const k = diff === 'expert' ? 1 : diff === 'standard' ? 1.4 : 1.9;
  const fast = (r.mode === 'tampon' ? 2.5 + 0.8 * r.answer.length : r.mode === 'miroir' ? 2 + 0.9 * r.answer.length : 3.5) * k;
  return { fast, slow: fast * 3 };
}

/** De 0 (lent) à 1 (très rapide). */
export function fastOf(r: Round, diff: Diff, seconds: number): number {
  const { fast, slow } = timeRef(r, diff);
  return Math.max(0, Math.min(1, (slow - seconds) / (slow - fast)));
}

export interface Done {
  /** la feuille a été réussie */
  ok: boolean;
  /** du premier coup */
  first: boolean;
  seconds: number;
  points: number;
}

export interface PResult {
  mode: PMode;
  grade: Grade;
  diff: Diff;
  score: number;
  stars: 1 | 2 | 3;
  rounds: number;
  correct: number;
  firstTry: number;
  wrong: number;
  bestStreak: number;
  avgSeconds: number;
  /** la partie s'est arrêtée parce qu'il n'y avait plus de vie */
  noLives: boolean;
}

export type Outcome =
  | { kind: 'ok'; points: number; first: boolean; seconds: number; mult: number }
  /** `retry` : on peut réessayer la même feuille (Le bon pli en Apprenti) ; `bad` : les cases qui ne se recouvrent pas ; `lostLife` : une vie en moins */
  | { kind: 'no'; retry: boolean; lostLife: boolean; bad: Cell[]; seconds: number };

const sameSet = (a: readonly Cell[], b: readonly Cell[]): boolean => a.length === b.length && new Set(a.map(keyOf)).size === a.length && a.every((p) => b.some((q) => same(p, q)));

export class PliageGame {
  readonly mode: PMode;
  readonly grade: Grade;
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
  private last = '';
  readonly done: Done[] = [];
  private bestStreak = 0;
  private lostAll = false;

  constructor(mode: PMode, grade: Grade, diff: Diff, rng: Rng = Math.random) {
    this.mode = mode;
    this.grade = grade;
    this.diff = diff;
    this.rng = rng;
    this.lives = LIVES[diff];
    this.round = this.fresh();
  }

  private fresh(): Round {
    let r = makeRound(this.mode, this.grade, tierFor(this.index, this.diff), this.rng, this.diff);
    for (let i = 0; i < 12 && roundSig(r) === this.last; i++) r = makeRound(this.mode, this.grade, tierFor(this.index, this.diff), this.rng, this.diff);
    this.last = roundSig(r);
    return r;
  }

  get mult(): number {
    return multFor(this.streak);
  }

  get total(): number {
    return ROUNDS;
  }

  /** Le chronomètre démarre quand la feuille est prête (après l'animation du pliage). */
  begin(nowMs: number) {
    this.startedAt = nowMs;
  }

  /** Fin d'une pause commencée à `pausedAt` : le temps de pause ne compte pas (si la feuille est apparue pendant la pause, son chrono part maintenant). */
  resume(pausedAt: number, nowMs: number) {
    this.startedAt = this.startedAt > pausedAt ? nowMs : this.startedAt + Math.max(0, nowMs - pausedAt);
  }

  private seconds(nowMs: number): number {
    return Math.max(0, (nowMs - this.startedAt) / 1000);
  }

  private win(nowMs: number): Outcome {
    const seconds = this.seconds(nowMs);
    const first = this.tries === 0;
    const factor = first ? 1 : 0.5;
    const mult = this.mult;
    const points = Math.round(answerPoints(ANSWER_POINTS * factor, fastOf(this.round, this.diff, seconds), mult));
    this.points += points;
    if (first) this.streak++;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    this.done.push({ ok: true, first, seconds, points });
    return { kind: 'ok', points, first, seconds, mult };
  }

  private lose(nowMs: number, bad: Cell[], retry: boolean): Outcome {
    const seconds = this.seconds(nowMs);
    this.tries++;
    let lostLife = false;
    if (this.lives !== null) {
      this.lives--;
      lostLife = true;
    }
    this.streak = streakAfterLoss(this.streak, this.diff);
    if (this.lives !== null && this.lives <= 0) {
      this.lostAll = true;
      retry = false;
    }
    if (!retry) this.done.push({ ok: false, first: false, seconds, points: 0 });
    return { kind: 'no', retry, lostLife, bad, seconds };
  }

  /** Plie, tamponne, déplie et Le miroir : la liste des cases touchées. */
  submitCells(cells: readonly Cell[], nowMs: number): Outcome {
    const r = this.round;
    if (r.mode !== 'tampon' && r.mode !== 'miroir') throw new Error('mauvais mode');
    if (sameSet(cells, r.answer)) return this.win(nowMs);
    const bad = [...cells.filter((p) => !r.answer.some((q) => same(p, q))), ...r.answer.filter((q) => !cells.some((p) => same(p, q)))];
    return this.lose(nowMs, bad, false);
  }

  /** Le bon pli : la ligne choisie, ou « aucun pli ne marche ». */
  submitLine(line: Line | 'none', nowMs: number): Outcome {
    const r = this.round;
    if (r.mode !== 'pli') throw new Error('mauvais mode');
    const good = line === 'none' ? r.none : r.valid.some((v) => v.t === line.t && v.k === line.k);
    if (good) return this.win(nowMs);
    const bad = line === 'none' ? [] : mismatches(r.ink, line);
    return this.lose(nowMs, bad, this.tries + 1 < PLI_TRIES[this.diff] && !this.lostAll);
  }

  /** Passe à la feuille suivante (ou termine la partie). */
  next() {
    this.index++;
    this.tries = 0;
    if (this.index >= ROUNDS || this.lostAll) {
      this.over = true;
      return;
    }
    this.round = this.fresh();
  }

  get result(): PResult {
    const correct = this.done.filter((d) => d.ok).length;
    const firstTry = this.done.filter((d) => d.first).length;
    const played = this.done.length;
    const share = played ? firstTry / played : 0;
    return {
      mode: this.mode,
      grade: this.grade,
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
    };
  }
}

/** Toutes les lignes sur lesquelles on peut plier une figure de côté n (réexportée pour l'écran). */
export const candidateLines = allLines;
