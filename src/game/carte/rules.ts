import type { Grade } from '../grade';
import { ANSWER_POINTS, PAGE_BONUS, answerPoints, multFor, streakAfterLoss } from '../scoring';
import type { Diff } from '../scoring';
import { FEATS, SCENES } from './geo';
import { greatCircleKm, heading, roundKm, toLonLat } from './geodesy';
import type { SceneId } from './geo';
import { isWater, placesFor } from './places';
import type { Kind, Tiered } from './places';

/**
 * « Le cartographe » — règles pures (aucun dessin) : géométrie des cartes, distance d'un appui au lieu demandé,
 * barème, cartes successives (« vagues ») et vies. Tout est testé dans tests/carte.test.ts.
 *
 * Pas de hasard dans le résultat : seule la distance compte. Le hasard ne choisit que l'ordre des lieux.
 */

// ───────────── Géométrie ─────────────

export interface Ring {
  /** x0, y0, x1, y1… en unités de la carte (1000 de large) */
  pts: number[];
  closed: boolean;
}

/** Lit un chemin « M x y l dx dy … z » (le format écrit par scripts/carte/build-cartes.py). */
export function parsePath(d: string): Ring[] {
  const rings: Ring[] = [];
  const toks = d.match(/[MlLz]|-?\d+(?:\.\d+)?/g) ?? [];
  let cmd = 'M';
  let cur: Ring | null = null;
  let x = 0;
  let y = 0;
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t === 'z') {
      if (cur) cur.closed = true;
      continue;
    }
    if (t === 'M' || t === 'l' || t === 'L') {
      cmd = t;
      continue;
    }
    const a = Number(t);
    const b = Number(toks[++i]);
    if (cmd === 'M') {
      x = a;
      y = b;
      cur = { pts: [x, y], closed: false };
      rings.push(cur);
      cmd = 'l';
    } else {
      x = cmd === 'L' ? a : x + a;
      y = cmd === 'L' ? b : y + b;
      cur?.pts.push(x, y);
    }
  }
  return rings;
}

const cache = new Map<string, Ring[]>();
/** Les anneaux d'une forme (lus une seule fois). */
export function ringsOf(key: string, d: string): Ring[] {
  let r = cache.get(key);
  if (!r) {
    r = parsePath(d);
    cache.set(key, r);
  }
  return r;
}

/** Point dans des anneaux fermés (règle pair-impair : les trous sont respectés). */
export function inside(rings: readonly Ring[], x: number, y: number): boolean {
  let n = false;
  for (const r of rings) {
    if (!r.closed) continue;
    const p = r.pts;
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
      const yi = p[i + 1];
      const yj = p[j + 1];
      if (yi > y !== yj > y && x < ((p[j] - p[i]) * (y - yi)) / (yj - yi) + p[i]) n = !n;
    }
  }
  return n;
}

/** Point le plus proche sur les bords des anneaux, et sa distance. */
export function nearestOn(rings: readonly Ring[], x: number, y: number): { d: number; x: number; y: number } {
  let best = { d: Infinity, x, y };
  for (const r of rings) {
    const p = r.pts;
    const n = p.length / 2;
    if (n === 1) {
      const d = Math.hypot(p[0] - x, p[1] - y);
      if (d < best.d) best = { d, x: p[0], y: p[1] };
      continue;
    }
    const segs = r.closed ? n : n - 1;
    for (let s = 0; s < segs; s++) {
      const ax = p[s * 2];
      const ay = p[s * 2 + 1];
      const bx = p[((s + 1) % n) * 2];
      const by = p[((s + 1) % n) * 2 + 1];
      const dx = bx - ax;
      const dy = by - ay;
      const L = dx * dx + dy * dy;
      const t = L > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)) : 0;
      const px = ax + t * dx;
      const py = ay + t * dy;
      const d = Math.hypot(px - x, py - y);
      if (d < best.d) best = { d, x: px, y: py };
    }
  }
  return best;
}

/** Les anneaux d'un lieu (toutes ses formes). Un point (ville) devient un anneau d'un seul point. */
export function placeRings(p: Pick<Tiered, 'scene' | 'feats'>): { rings: Ring[]; kind: 'a' | 'l' | 'p' } {
  const rings: Ring[] = [];
  let kind: 'a' | 'l' | 'p' = 'a';
  for (const f of p.feats) {
    const key = `${p.scene}:${f}`;
    const g = FEATS[key];
    if (!g) throw new Error(`forme inconnue : ${key}`);
    kind = g.k;
    if (g.k === 'p') rings.push({ pts: [g.p[0], g.p[1]], closed: false });
    else rings.push(...ringsOf(key, g.d));
  }
  return { rings, kind };
}

export const landRings = (scene: SceneId): Ring[] => ringsOf(`${scene}#land`, SCENES[scene].land);

/** Points du bord d'une mer qui sont vraiment dans l'eau (tous les ~4 unités) : la côte vue depuis la mer. */
const wetCache = new Map<string, Ring[]>();
function wetEdge(p: Pick<Tiered, 'scene' | 'feats'>, rings: readonly Ring[]): Ring[] {
  const key = `${p.scene}:${p.feats.join('+')}`;
  let w = wetCache.get(key);
  if (w) return w;
  const land = landRings(p.scene);
  const pts: number[] = [];
  for (const r of rings) {
    const q = r.pts;
    const n = q.length / 2;
    for (let s = 0; s < n; s++) {
      const ax = q[s * 2];
      const ay = q[s * 2 + 1];
      const bx = q[((s + 1) % n) * 2];
      const by = q[((s + 1) % n) * 2 + 1];
      const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 4));
      for (let k = 0; k < steps; k++) {
        const x = ax + ((bx - ax) * k) / steps;
        const y = ay + ((by - ay) * k) / steps;
        if (!inside(land, x, y)) pts.push(x, y);
      }
    }
  }
  w = [];
  for (let i = 0; i < pts.length; i += 2) w.push({ pts: [pts[i], pts[i + 1]], closed: false });
  wetCache.set(key, w);
  return w;
}

/**
 * Distance (en unités de la carte) entre un appui et un lieu, et le point du lieu le plus proche.
 * Surface : 0 à l'intérieur. Eau : un appui sur la terre ne compte pas comme « dans la mer » (distance jusqu'à l'eau).
 */
export function distanceTo(p: Pick<Tiered, 'scene' | 'feats' | 'kind'>, x: number, y: number): { d: number; x: number; y: number } {
  const { rings, kind } = placeRings(p);
  if (kind === 'a') {
    if (isWater(p.kind) && inside(landRings(p.scene), x, y)) {
      const wet = wetEdge(p, rings);
      return wet.length ? nearestOn(wet, x, y) : nearestOn(rings, x, y);
    }
    if (inside(rings, x, y)) return { d: 0, x, y };
  }
  return nearestOn(rings, x, y);
}

/** Point où écrire le nom d'un lieu : son centre (sur un point de la forme si le centre tombe dehors). */
export function labelPoint(p: Pick<Tiered, 'scene' | 'feats'>): [number, number] {
  const hit = labelCache.get(`${p.scene}:${p.feats.join('+')}`);
  if (hit) return hit;
  const r = computeLabel(p);
  labelCache.set(`${p.scene}:${p.feats.join('+')}`, r);
  return r;
}
const labelCache = new Map<string, [number, number]>();
function computeLabel(p: Pick<Tiered, 'scene' | 'feats'>): [number, number] {
  const { rings, kind } = placeRings(p);
  if (kind === 'p') return [rings[0].pts[0], rings[0].pts[1]];
  // le plus grand anneau
  let big = rings[0];
  let bigA = -1;
  for (const r of rings) {
    const q = r.pts;
    let a = 0;
    if (r.closed) for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) a += q[j] * q[i + 1] - q[i] * q[j + 1];
    else for (let i = 2; i < q.length; i += 2) a += Math.hypot(q[i] - q[i - 2], q[i + 1] - q[i - 1]);
    a = Math.abs(a);
    if (a > bigA) {
      bigA = a;
      big = r;
    }
  }
  const q = big.pts;
  if (!big.closed) {
    const m = Math.floor(q.length / 4) * 2;
    return [q[m], q[m + 1]];
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < q.length; i += 2) {
    minX = Math.min(minX, q[i]);
    maxX = Math.max(maxX, q[i]);
    minY = Math.min(minY, q[i + 1]);
    maxY = Math.max(maxY, q[i + 1]);
  }
  // on balaie quelques lignes horizontales et on garde le plus long morceau intérieur
  // on reste dans le cadre visible de la carte
  const m = 24;
  const { w: fw, h: fh } = SCENES[p.scene];
  minY = Math.max(minY, m);
  maxY = Math.min(maxY, fh - m);
  let best: [number, number] = [Math.min(fw - m, Math.max(m, (minX + maxX) / 2)), (minY + maxY) / 2];
  let bestW = -1;
  for (let k = 1; k <= 9; k++) {
    const y = minY + ((maxY - minY) * k) / 10;
    const xs: number[] = [];
    for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) {
      const yi = q[i + 1];
      const yj = q[j + 1];
      if (yi > y !== yj > y) xs.push(((q[j] - q[i]) * (y - yi)) / (yj - yi) + q[i]);
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const a = Math.max(xs[i], m);
      const b = Math.min(xs[i + 1], fw - m);
      const w = b - a - Math.abs(k - 5) * (maxX - minX) * 0.02;
      if (b > a && w > bestW) {
        bestW = w;
        best = [(a + b) / 2, y];
      }
    }
  }
  return best;
}

/**
 * Ce qu'on annonce à l'élève : le chemin réel (à vol d'oiseau) de son appui au lieu le plus proche, et la direction.
 * Cela ne change ni la note ni les points (jugés sur la carte, voir `judge`).
 */
export function realGap(p: Pick<Tiered, 'scene' | 'feats' | 'kind'>, x: number, y: number, near: { x: number; y: number }): { km: number; dir: string; wraps: boolean } {
  const from = toLonLat(p.scene, x, y);
  let to = toLonLat(p.scene, near.x, near.y);
  let km = greatCircleKm(from, to);
  // sur le planisphère, le point le plus proche « à la règle » n'est pas toujours le plus proche sur le globe
  if (p.scene === 'monde') {
    for (const r of placeRings(p).rings) {
      for (let i = 0; i < r.pts.length; i += 2) {
        const c = toLonLat(p.scene, r.pts[i], r.pts[i + 1]);
        const d = greatCircleKm(from, c);
        if (d < km) {
          km = d;
          to = c;
        }
      }
    }
  }
  const h = heading(from, to);
  return { km: roundKm(km), dir: h.text, wraps: h.wraps };
}

// ───────────── Réglages ─────────────

export const C_DIFFS: Array<{ id: Diff; label: string; hint: string }> = [
  { id: 'apprenti', label: 'Apprenti', hint: 'Les villes sont marquées d’un point, un cercle t’aide si tu hésites. Pas de chrono, 5 vies.' },
  { id: 'standard', label: 'Standard', hint: 'Carte muette et chronomètre. 3 vies.' },
  { id: 'expert', label: 'Expert', hint: 'Il faut viser juste, et le temps presse. 3 vies.' },
];
export const isCDiff = (v: unknown): v is Diff => v === 'apprenti' || v === 'standard' || v === 'expert';
export const isScene = (v: unknown): v is SceneId => v === 'france' || v === 'europe' || v === 'monde';

export const C_TUNE: Record<Diff, { lives: number; wave: number; time: number | null; minTime: number; tol: number; hint: number | null }> = {
  // time : secondes pour la première carte (−0,5 s par carte, jamais sous minTime) ; null = pas de chrono (le bonus de vitesse reste)
  apprenti: { lives: 5, wave: 6, time: null, minTime: 0, tol: 1.4, hint: 4 },
  standard: { lives: 3, wave: 8, time: 9, minTime: 5, tol: 1, hint: null },
  expert: { lives: 3, wave: 10, time: 6.5, minTime: 3.5, tol: 0.72, hint: null },
};
/** Sans chrono, le bonus de vitesse s'éteint en 10 s. */
const BONUS_WINDOW = 10;

/** Tolérances de chaque carte, en unités (1000 de large) : « dans le mille » pour une ville ou un fleuve, puis « tout près ». */
const SCENE_TOL: Record<SceneId, { point: number; line: number; near: number }> = {
  france: { point: 24, line: 9, near: 80 },
  europe: { point: 18, line: 8, near: 60 },
  monde: { point: 12, line: 7, near: 42 },
};
/** Minimum en pixels à l'écran, pour que les petits écrans ne pénalisent pas l'élève. */
const PX_HIT = 13;
const PX_NEAR = 34;

export type Grade3 = 'hit' | 'close' | 'near' | 'miss';
export const GRADE_TEXT: Record<Grade3, string> = {
  hit: 'Dans le mille !',
  close: 'Très près !',
  near: 'Tout près',
  miss: 'Pas tout à fait',
};

export interface Judge {
  grade: Grade3;
  /** part de la valeur de base gagnée (0 à 1) */
  acc: number;
  /** distance en unités de la carte */
  d: number;
  /** point du lieu le plus proche de l'appui */
  nx: number;
  ny: number;
}

/** Juge un appui. `unitsPerPx` : combien d'unités de carte vaut un pixel à l'écran (garantit une cible assez grande). */
export function judge(p: Pick<Tiered, 'scene' | 'feats' | 'kind'>, x: number, y: number, diff: Diff, unitsPerPx = 0): Judge {
  const t = SCENE_TOL[p.scene];
  const { kind } = placeRings(p);
  const k = C_TUNE[diff].tol;
  const base = kind === 'p' ? t.point : kind === 'l' ? t.line : 3;
  const hitR = Math.max(base * k, PX_HIT * unitsPerPx);
  const nearR = Math.max(t.near * k, PX_NEAR * unitsPerPx, hitR * 2);
  const n = distanceTo(p, x, y);
  const closeR = hitR + (nearR - hitR) * 0.4;
  const grade: Grade3 = n.d <= hitR ? 'hit' : n.d <= closeR ? 'close' : n.d <= nearR ? 'near' : 'miss';
  const acc = grade === 'hit' ? 1 : grade === 'close' ? 0.8 : grade === 'near' ? 0.55 : 0;
  return { grade, acc, d: n.d, nx: n.x, ny: n.y };
}

// ───────────── Partie ─────────────

export interface Outcome extends Judge {
  place: Tiered;
  points: number;
  /** temps de réponse en secondes */
  seconds: number;
  /** le temps était écoulé */
  late: boolean;
  /** kilomètres réels entre l'appui et le lieu (arrondis) */
  km: number;
  /** direction pour aller de l'appui au lieu */
  dir: string;
  /** le plus court chemin passe par le bord du planisphère */
  wraps: boolean;
  /** fin de la carte : bonus éventuel */
  waveDone: boolean;
  bonus: number;
  /** plus de vies */
  over: boolean;
}

export interface Missed {
  name: string;
  kind: Kind;
  dir: string;
  km: number;
}

export interface CarteResult {
  scene: SceneId;
  grade: Grade;
  diff: Diff;
  score: number;
  /** lieux trouvés (dans le mille, très près, tout près) */
  correct: number;
  wrong: number;
  /** dans le mille */
  bullseye: number;
  /** cartes complètes */
  waves: number;
  bestStreak: number;
  avgSeconds: number;
  missed: Missed[];
  /** identifiants des lieux ratés / trouvés (pour la révision locale) */
  missedIds: string[];
  foundIds: string[];
  time: number;
}

export const cBoard = (scene: SceneId, grade: Grade, diff: Diff): string => `${scene}-${grade}-${diff}`;

/** Mélange de Fisher-Yates avec un tirage fourni (les tests passent un tirage fixe). */
function shuffle<T>(a: T[], rng: () => number): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export class CarteRun {
  readonly pool: Tiered[];
  lives: number;
  score = 0;
  streak = 0;
  bestStreak = 0;
  correct = 0;
  wrong = 0;
  bullseye = 0;
  /** numéro de la carte en cours (1, 2, 3…) */
  wave = 0;
  /** lieux de la carte en cours, et position dans cette carte */
  queue: Tiered[] = [];
  pos = 0;
  /** lieux trouvés sur la carte en cours (leurs noms restent écrits) */
  found: Tiered[] = [];
  waveMisses = 0;
  wavesDone = 0;
  current: Tiered | null = null;
  shownAt = 0;
  private seen = new Set<string>();
  private review: Tiered[] = [];
  private missed: Missed[] = [];
  private secs: number[] = [];
  private foundIds: string[] = [];
  private missedIds: string[] = [];
  private t0: number;

  constructor(
    readonly scene: SceneId,
    readonly grade: Grade,
    readonly diff: Diff,
    private rng: () => number = Math.random,
    now = 0,
    reviewIds: readonly string[] = [],
  ) {
    this.pool = placesFor(scene, grade);
    if (this.pool.length === 0) throw new Error(`aucun lieu : ${scene} ${grade}`);
    this.lives = C_TUNE[diff].lives;
    this.t0 = now;
    // lieux ratés lors de parties précédentes : ils reviennent en premier
    this.review = reviewIds.map((id) => this.pool.find((p) => p.id === id)).filter((p): p is Tiered => !!p);
  }

  get over(): boolean {
    return this.lives <= 0;
  }

  get mult(): number {
    return multFor(this.streak);
  }

  /** Secondes pour répondre (null = pas de chrono). */
  get limit(): number | null {
    const t = C_TUNE[this.diff];
    return t.time === null ? null : Math.max(t.minTime, t.time - 0.5 * Math.max(0, this.wave - 1));
  }

  /** Une nouvelle carte : les lieux déjà ratés reviennent d'abord, puis ceux jamais vus, du palier débloqué. */
  private newWave() {
    this.wave++;
    this.pos = 0;
    this.found = [];
    this.waveMisses = 0;
    const open = this.pool.filter((p) => p.tier <= Math.min(3, this.wave));
    const size = Math.min(C_TUNE[this.diff].wave, open.length);
    const pick: Tiered[] = [];
    const take = (list: Tiered[]) => {
      for (const p of list) if (pick.length < size && !pick.includes(p)) pick.push(p);
    };
    take(this.review.filter((p) => open.includes(p)));
    take(shuffle(open.filter((p) => !this.seen.has(p.id)), this.rng));
    take(shuffle([...open], this.rng));
    this.review = this.review.filter((p) => !pick.includes(p));
    this.queue = shuffle(pick, this.rng);
  }

  /** Le lieu suivant ; son chrono démarre à `now` (ms). */
  next(now: number): Tiered {
    if (this.wave === 0 || this.pos >= this.queue.length) this.newWave();
    const p = this.queue[this.pos];
    this.current = p;
    this.shownAt = now;
    this.seen.add(p.id);
    return p;
  }

  /** Le chrono est-il écoulé ? */
  late(now: number): boolean {
    const l = this.limit;
    return l !== null && this.current !== null && (now - this.shownAt) / 1000 >= l;
  }

  /** Réponse : un appui en (x, y), ou null si le temps est écoulé. */
  answer(x: number | null, y: number | null, now: number, unitsPerPx = 0): Outcome {
    const p = this.current;
    if (!p) throw new Error('aucun lieu en cours');
    this.current = null;
    const seconds = Math.max(0, (now - this.shownAt) / 1000);
    const late = x === null || y === null || this.late(now);
    const lp = labelPoint(p);
    const j: Judge = late || x === null || y === null ? { grade: 'miss', acc: 0, d: Infinity, nx: lp[0], ny: lp[1] } : judge(p, x, y, this.diff, unitsPerPx);
    const gap = !late && x !== null && y !== null && j.d > 0 ? realGap(p, x, y, { x: j.nx, y: j.ny }) : null;
    const km = gap?.km ?? 0;
    const dir = gap?.dir ?? '';
    const wraps = gap?.wraps ?? false;
    let points = 0;
    if (j.grade !== 'miss') {
      const window = this.limit ?? BONUS_WINDOW;
      const fast = 1 - seconds / window;
      points = answerPoints(Math.round(ANSWER_POINTS * j.acc), fast, this.mult);
      this.score += points;
      this.correct++;
      if (j.grade === 'hit') this.bullseye++;
      if (j.acc >= 0.8) this.streak++;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      this.found.push(p);
      this.foundIds.push(p.id);
      this.secs.push(seconds);
    } else {
      this.wrong++;
      this.waveMisses++;
      this.lives--;
      this.streak = streakAfterLoss(this.streak, this.diff);
      if (!this.review.includes(p)) this.review.push(p);
      if (!this.missedIds.includes(p.id)) this.missedIds.push(p.id);
      if (!this.missed.some((m) => m.name === p.name)) this.missed.push({ name: p.name, kind: p.kind, dir, km });
    }
    this.pos++;
    const waveDone = this.pos >= this.queue.length;
    let bonus = 0;
    if (waveDone && !this.over) {
      this.wavesDone++;
      if (this.waveMisses === 0) {
        bonus = PAGE_BONUS;
        this.score += bonus;
      }
    }
    return { ...j, place: p, points, seconds, late, km, dir, wraps, waveDone, bonus, over: this.over };
  }

  result(now: number): CarteResult {
    return {
      scene: this.scene,
      grade: this.grade,
      diff: this.diff,
      score: this.score,
      correct: this.correct,
      wrong: this.wrong,
      bullseye: this.bullseye,
      waves: this.wavesDone,
      bestStreak: this.bestStreak,
      avgSeconds: this.secs.length ? this.secs.reduce((a, b) => a + b, 0) / this.secs.length : 0,
      missed: this.missed,
      missedIds: this.missedIds,
      foundIds: this.foundIds,
      time: Math.max(0, (now - this.t0) / 1000),
    };
  }
}
