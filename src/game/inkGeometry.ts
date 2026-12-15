/**
 * Transition d'encre : la géométrie, sans aucun accès au navigateur (donc testable).
 * Le dessin et le déroulé sont dans ink.ts ; ici, seulement les formules.
 *
 * Une tache qui s'étale n'est jamais un rond : son rayon varie selon la direction. On le fabrique avec quelques ondulations
 * de poids connus (leur somme vaut 1), donc l'écart au rond est borné et on sait garantir que l'écran sera entièrement couvert.
 */

export interface Harmonic {
  /** nombre d'ondulations sur le tour */
  k: number;
  phase: number;
  /** poids ; la somme des poids d'une graine vaut 1 */
  w: number;
}
export type Seed = Harmonic[];

const TAU = Math.PI * 2;

/** Graine de la forme d'une tache : `ks` ondulations, poids décroissants. */
export function makeSeed(rand: () => number, ks: readonly number[] = [2, 3, 5, 7]): Seed {
  const raw = ks.map((_, i) => 1 / (i + 1));
  const total = raw.reduce((a, b) => a + b, 0);
  return ks.map((k, i) => ({ k, phase: rand() * TAU, w: raw[i] / total }));
}

/** Écart relatif à un rond dans la direction `theta`, toujours entre -1 et 1. `drift` fait vivre la forme (secondes). */
export function wobble(theta: number, seed: Seed, drift = 0): number {
  let v = 0;
  for (const h of seed) v += h.w * Math.sin(h.k * theta + h.phase + drift * h.k * 0.9);
  return v;
}

/** Distance du point (x, y) au coin le plus éloigné de l'écran : le rayon qu'il faut pour tout couvrir. */
export function farthestCorner(w: number, h: number, x: number, y: number): number {
  const dx = Math.max(x, w - x);
  const dy = Math.max(y, h - y);
  return Math.hypot(dx, dy);
}

/** Rayon moyen final : même avec l'ondulation la plus creuse (1 - amp), la tache atteint le coin le plus éloigné. */
export function coverRadius(w: number, h: number, x: number, y: number, ampEnd: number): number {
  return (farthestCorner(w, h, x, y) / (1 - ampEnd)) * 1.02;
}

export const easeOut = (t: number): number => 1 - Math.pow(1 - clamp01(t), 2.2);
export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - clamp01(t), 3);
export const easeIn = (t: number): number => Math.pow(clamp01(t), 2);
export const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);

/** Retard maximal d'une colonne quand l'encre se retire (part de la durée totale). */
export const MAX_LAG = 0.4;

export interface Streak {
  x: number;
  /** demi-largeur, en pixels */
  w: number;
  /** retard supplémentaire (0 à 0,24) : plus il est grand, plus la coulure reste longtemps */
  h: number;
}

/** Coulures qui restent quand l'encre se retire : une dizaine de bandes étroites, de longueurs inégales. */
export function makeStreaks(rand: () => number, width: number): Streak[] {
  const n = Math.max(6, Math.round(width / 120));
  const out: Streak[] = [];
  for (let i = 0; i < n; i++) out.push({ x: rand() * width, w: 20 + rand() * 26, h: 0.05 + rand() * 0.08 });
  return out;
}

/** Retard de la colonne x : un fond irrégulier (0 à 0,16) plus les coulures. Toujours entre 0 et MAX_LAG. */
export function lagAt(x: number, streaks: readonly Streak[], phase: number): number {
  let lag = 0.08 + 0.05 * Math.sin(x / 140 + phase) + 0.03 * Math.sin(x / 57 + phase * 2.3);
  for (const s of streaks) {
    const d = (x - s.x) / s.w;
    lag += s.h * Math.exp(-d * d);
  }
  return Math.min(MAX_LAG, Math.max(0, lag));
}

/**
 * Distance parcourue par le bord de l'encre quand elle se retire vers le haut : 0 au début (tout est couvert),
 * `h + 80` à la fin (plus rien). `p` va de 0 à 1 ; `lag` vient de lagAt : plus il est grand, plus la colonne reste
 * en arrière, et c'est ce qui laisse pendre une coulure arrondie sous la nappe d'encre.
 */
export function revealY(p: number, lag: number, h: number): number {
  const q = clamp01((p - lag) / (1 - MAX_LAG));
  return Math.pow(q, 1.5) * (h + 80);
}

/** Une coulure qui part d'un bord pendant que l'encre arrive. */
export interface Drip {
  edge: 'top' | 'left' | 'right';
  /** position le long du bord */
  pos: number;
  /** largeur, en pixels */
  w: number;
  /** longueur finale */
  len: number;
  /** durée de la descente, en ms */
  dur: number;
}

export function makeDrips(rand: () => number, width: number, height: number): Drip[] {
  const out: Drip[] = [];
  const top = Math.max(8, Math.round(width / 90));
  for (let i = 0; i < top; i++) out.push({ edge: 'top', pos: rand() * width, w: 10 + rand() * 26, len: height * (0.12 + rand() * 0.38), dur: 380 + rand() * 360 });
  const side = Math.max(3, Math.round(height / 220));
  for (let i = 0; i < side; i++) {
    out.push({ edge: 'left', pos: rand() * height * 0.7, w: 8 + rand() * 14, len: height * (0.1 + rand() * 0.25), dur: 360 + rand() * 300 });
    out.push({ edge: 'right', pos: rand() * height * 0.7, w: 8 + rand() * 14, len: height * (0.1 + rand() * 0.25), dur: 360 + rand() * 300 });
  }
  return out;
}

/** Les éclaboussures : des gouttelettes projetées autour de l'impact. */
export interface Droplet {
  angle: number;
  /** distance finale, en multiples du rayon de l'impact */
  dist: number;
  size: number;
}

export function makeDroplets(rand: () => number, n = 16): Droplet[] {
  const out: Droplet[] = [];
  for (let i = 0; i < n; i++) out.push({ angle: (i / n) * TAU + (rand() - 0.5) * 0.5, dist: 1.1 + rand() * 1.9, size: 2.5 + rand() * 6.5 });
  return out;
}

/** Durées, en millisecondes. Le déroulé : chute, impact, étalement, couverture, pause, retrait. */
export const T = {
  drop: 200,
  splat: 480,
  cover: 1150,
  hold: 140,
  reveal: 900,
} as const;

/** Rayon moyen de la tache à l'instant t (ms depuis le début), entre l'impact et la couverture totale. */
export function radiusAtTime(t: number, impactR: number, endR: number): number {
  if (t <= T.drop) return 0;
  if (t < T.splat) return impactR * easeOutCubic((t - T.drop) / (T.splat - T.drop));
  const v = (t - T.splat) / (T.cover - T.splat);
  return impactR + (endR - impactR) * easeOut(v);
}

/** Amplitude de l'ondulation : très marquée à l'impact, plus douce quand l'encre a tout gagné. */
export const AMP_START = 0.3;
export const AMP_END = 0.14;
export function ampAtTime(t: number): number {
  const v = clamp01((t - T.drop) / (T.cover - T.drop));
  return AMP_START + (AMP_END - AMP_START) * v;
}

/** Faut-il animer ? Non si la personne a demandé moins de mouvement, ou si l'onglet est masqué (rien ne se dessinerait). */
export function shouldAnimate(reducedMotion: boolean, hidden: boolean): boolean {
  return !reducedMotion && !hidden;
}
