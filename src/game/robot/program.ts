/**
 * « Le robot » — la grille, les ordres et l'exécution d'un programme.
 *
 * Le robot est posé sur une case, il regarde dans une direction. Trois ordres : avancer d'une case, tourner d'un quart de tour à gauche,
 * tourner d'un quart de tour à droite. Aux étapes avancées, un bloc « Répéter n fois » contient quelques ordres.
 * Gauche et droite sont celles du robot (sa main gauche), pas celles de l'écran : c'est la difficulté du repérage dans l'espace.
 * Tout est calculé ici, sans rien dessiner : l'écran n'a plus qu'à rejouer la trace.
 */

/** 0 = haut (nord), 1 = droite (est), 2 = bas (sud), 3 = gauche (ouest). */
export type Dir = 0 | 1 | 2 | 3;
export const DX: readonly number[] = [0, 1, 0, -1];
export const DY: readonly number[] = [-1, 0, 1, 0];
export const DIR_TEXT: readonly string[] = ['vers le haut', 'vers la droite', 'vers le bas', 'vers la gauche'];

export interface Pos {
  x: number;
  y: number;
}
export interface Start extends Pos {
  dir: Dir;
}

export interface Level {
  w: number;
  h: number;
  /** les cases murées, écrites « x,y » */
  walls: string[];
  start: Start;
  goal: Pos;
}

export type Simple = 'F' | 'L' | 'R';
export interface Loop {
  rep: number;
  body: Simple[];
}
export type Instr = Simple | Loop;
export type Program = Instr[];

export const isLoop = (i: Instr): i is Loop => typeof i !== 'string';

/** Le nombre maximal d'ordres posés (cartes) dans un programme, boucles comprises. */
export const MAX_CARDS = 18;
export const REP_MIN = 2;
export const REP_MAX = 5;
/** Le nombre maximal d'ordres dans une boucle. */
export const LOOP_BODY_MAX = 5;

export const keyOf = (x: number, y: number): string => `${x},${y}`;
export const wallSet = (l: Level): Set<string> => new Set(l.walls);
export const inside = (l: Level, x: number, y: number): boolean => x >= 0 && y >= 0 && x < l.w && y < l.h;

/** Le nombre de cartes d'un programme : un ordre vaut 1 ; une boucle vaut 1 + les ordres qu'elle contient. */
export const cardCount = (p: Program): number => p.reduce((n, i) => n + (isLoop(i) ? 1 + i.body.length : 1), 0);

/** Les ordres dans l'ordre où le robot les exécute, chacun avec la carte qui l'a produit. */
export function flatten(p: Program): Array<{ op: Simple; at: { i: number; j: number | null } }> {
  const out: Array<{ op: Simple; at: { i: number; j: number | null } }> = [];
  p.forEach((ins, i) => {
    if (!isLoop(ins)) out.push({ op: ins, at: { i, j: null } });
    else for (let r = 0; r < ins.rep; r++) ins.body.forEach((op, j) => out.push({ op, at: { i, j } }));
  });
  return out;
}

export interface State extends Start {
  /** la carte en cours d'exécution (null au départ) */
  at: { i: number; j: number | null } | null;
  /** le robot a heurté un mur ou le bord : la case visée */
  bump?: Pos;
}

export interface Run {
  /** l'état de départ, puis un état après chaque ordre */
  states: State[];
  crashed: boolean;
  reached: boolean;
  /** le robot est passé sur l'arrivée sans s'y arrêter */
  passedGoal: boolean;
}

export function turn(d: Dir, op: 'L' | 'R'): Dir {
  return ((d + (op === 'R' ? 1 : 3)) % 4) as Dir;
}

/** Exécute le programme : s'arrête au premier mur. L'arrivée est réussie si le programme se termine dessus. */
export function run(level: Level, program: Program): Run {
  const walls = wallSet(level);
  let cur: State = { ...level.start, at: null };
  const states: State[] = [cur];
  let crashed = false;
  let passedGoal = false;
  for (const { op, at } of flatten(program)) {
    if (op === 'L' || op === 'R') {
      cur = { x: cur.x, y: cur.y, dir: turn(cur.dir, op), at };
    } else {
      const nx = cur.x + DX[cur.dir];
      const ny = cur.y + DY[cur.dir];
      if (!inside(level, nx, ny) || walls.has(keyOf(nx, ny))) {
        states.push({ ...cur, at, bump: { x: nx, y: ny } });
        crashed = true;
        break;
      }
      cur = { x: nx, y: ny, dir: cur.dir, at };
    }
    states.push(cur);
    if (cur.x === level.goal.x && cur.y === level.goal.y) passedGoal = true;
  }
  const last = states[states.length - 1];
  const reached = !crashed && last.x === level.goal.x && last.y === level.goal.y;
  return { states, crashed, reached, passedGoal: passedGoal && !reached };
}

/**
 * Le plus petit nombre d'ordres simples (sans boucle) pour aller de départ à l'arrivée, et un programme qui le réalise.
 * Recherche en largeur sur (case, direction) : sert à régler le nombre d'ordres autorisés (Expert) et à repérer les raccourcis.
 */
export function shortest(level: Level): { length: number; program: Simple[] } | null {
  const walls = wallSet(level);
  const id = (x: number, y: number, d: number) => (y * level.w + x) * 4 + d;
  const prev = new Map<number, { from: number; op: Simple } | null>();
  const s = level.start;
  const startId = id(s.x, s.y, s.dir);
  prev.set(startId, null);
  const queue: Array<[number, number, Dir]> = [[s.x, s.y, s.dir]];
  for (let q = 0; q < queue.length; q++) {
    const [x, y, d] = queue[q];
    const here = id(x, y, d);
    if (x === level.goal.x && y === level.goal.y) {
      const ops: Simple[] = [];
      for (let at = here; ; ) {
        const p = prev.get(at);
        if (!p) break;
        ops.push(p.op);
        at = p.from;
      }
      ops.reverse();
      return { length: ops.length, program: ops };
    }
    const next: Array<[number, number, Dir, Simple]> = [
      [x, y, turn(d, 'L'), 'L'],
      [x, y, turn(d, 'R'), 'R'],
    ];
    const nx = x + DX[d];
    const ny = y + DY[d];
    if (inside(level, nx, ny) && !walls.has(keyOf(nx, ny))) next.push([nx, ny, d, 'F']);
    for (const [px, py, pd, op] of next) {
      const k = id(px, py, pd);
      if (prev.has(k)) continue;
      prev.set(k, { from: here, op });
      queue.push([px, py, pd]);
    }
  }
  return null;
}

// ───────────── Dire un programme avec des mots ─────────────

const SIMPLE_WORD: Record<Simple, string> = { F: 'avancer', L: 'tourner à gauche', R: 'tourner à droite' };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function sayRun(ops: Simple[]): string[] {
  const out: string[] = [];
  for (let k = 0; k < ops.length; ) {
    if (ops[k] === 'F') {
      let n = 0;
      while (ops[k] === 'F') (n++, k++);
      out.push(n === 1 ? 'avancer d’une case' : `avancer de ${n} cases`);
    } else out.push(SIMPLE_WORD[ops[k++]]);
  }
  return out;
}

/** Le programme en phrase : « Avancer de 2 cases, tourner à droite, répéter 3 fois (avancer d’une case, tourner à gauche). » */
export function programText(p: Program): string {
  const parts: string[] = [];
  let simple: Simple[] = [];
  const flush = () => {
    parts.push(...sayRun(simple));
    simple = [];
  };
  for (const ins of p) {
    if (!isLoop(ins)) simple.push(ins);
    else {
      flush();
      parts.push(`répéter ${ins.rep} fois (${sayRun(ins.body).join(', ')})`);
    }
  }
  flush();
  return parts.length ? `${cap(parts.join(', '))}.` : 'Aucun ordre.';
}
