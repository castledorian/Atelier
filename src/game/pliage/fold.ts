/**
 * « Pliage » — la géométrie, sans aucun hasard ni affichage : on plie, on tourne, on retourne une feuille quadrillée,
 * et on sait toujours où va chaque case. Tout est testé dans tests/pliage.test.ts.
 *
 * Repères : une case est (r, c) = (ligne, colonne), la première case est en haut à gauche.
 * Une ligne de pliage se note en « coordonnées de grille » : x et y vont de 0 à n (le bord de la feuille),
 * donc la ligne verticale du milieu d'une feuille de 8 est x = 4.
 */

export interface Cell {
  r: number;
  c: number;
}

/**
 * Sens du pli :
 *  L = la moitié gauche se rabat sur la droite, R = la droite sur la gauche,
 *  T = la moitié haute se rabat vers le bas, B = la basse vers le haut,
 *  D1 = pli sur la diagonale « \ » (le coin en haut à droite vient sur le coin en bas à gauche),
 *  D2 = pli sur la diagonale « / » (le coin en haut à gauche vient sur le coin en bas à droite).
 */
export type FoldDir = 'L' | 'R' | 'T' | 'B' | 'D1' | 'D2';

export type Step =
  | { kind: 'fold'; dir: FoldDir }
  /** quart de tour de la feuille (cw = dans le sens des aiguilles d'une montre) */
  | { kind: 'turn'; cw: boolean }
  /** on retourne la feuille comme une page : la gauche passe à droite */
  | { kind: 'flip' };

/** Forme de la feuille à un moment donné : un rectangle h × w, ou un triangle après un pli en diagonale. */
export interface Shape {
  h: number;
  w: number;
  /** après un ou deux plis en diagonale (la feuille est alors un triangle) */
  diag?: 'D1' | 'D2' | 'D12';
}

export interface Seg {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export const isFold = (s: Step): s is Extract<Step, { kind: 'fold' }> => s.kind === 'fold';
export const isDiagDir = (d: FoldDir): boolean => d === 'D1' || d === 'D2';

/** La feuille après ce geste, ou null si le geste est impossible (on ne plie pas en deux une largeur impaire, etc.). */
export function stepShape(s: Shape, st: Step): Shape | null {
  if (st.kind === 'turn') return s.diag ? null : { h: s.w, w: s.h };
  if (st.kind === 'flip') return s.diag ? null : s;
  const d = st.dir;
  if (d === 'D1') return !s.diag && s.h === s.w ? { ...s, diag: 'D1' } : null;
  if (d === 'D2') {
    if (s.h !== s.w) return null;
    if (!s.diag) return { ...s, diag: 'D2' };
    return s.diag === 'D1' ? { ...s, diag: 'D12' } : null;
  }
  if (s.diag) return null;
  if (d === 'L' || d === 'R') return s.w >= 2 && s.w % 2 === 0 ? { h: s.h, w: s.w / 2 } : null;
  return s.h >= 2 && s.h % 2 === 0 ? { h: s.h / 2, w: s.w } : null;
}

/** Où va une case de la feuille `s` après ce geste (le geste doit être possible : voir stepShape). */
export function stepCell(s: Shape, p: Cell, st: Step): Cell {
  const { r, c } = p;
  if (st.kind === 'turn') return st.cw ? { r: c, c: s.h - 1 - r } : { r: s.w - 1 - c, c: r };
  if (st.kind === 'flip') return { r, c: s.w - 1 - c };
  switch (st.dir) {
    case 'L':
      return { r, c: c < s.w / 2 ? s.w / 2 - 1 - c : c - s.w / 2 };
    case 'R':
      return { r, c: c < s.w / 2 ? c : s.w - 1 - c };
    case 'T':
      return { r: r < s.h / 2 ? s.h / 2 - 1 - r : r - s.h / 2, c };
    case 'B':
      return { r: r < s.h / 2 ? r : s.h - 1 - r, c };
    case 'D1':
      return c > r ? { r: c, c: r } : p;
    case 'D2':
      return r + c < s.h - 1 ? { r: s.h - 1 - c, c: s.h - 1 - r } : p;
  }
}

export interface Folded {
  /** la feuille de départ, puis après chaque geste (longueur = gestes + 1) */
  shapes: Shape[];
  /** pos[r][c] : où se retrouve la case (r, c) de la feuille dépliée, une fois tous les gestes faits */
  pos: Cell[][];
}

/** Suit toutes les cases d'une feuille carrée de côté n à travers une suite de gestes ; null si un geste est impossible. */
export function foldAll(n: number, steps: readonly Step[]): Folded | null {
  const shapes: Shape[] = [{ h: n, w: n }];
  for (const st of steps) {
    const next = stepShape(shapes[shapes.length - 1], st);
    if (!next) return null;
    shapes.push(next);
  }
  const pos: Cell[][] = [];
  for (let r = 0; r < n; r++) {
    const row: Cell[] = [];
    for (let c = 0; c < n; c++) {
      let p: Cell = { r, c };
      for (let i = 0; i < steps.length; i++) p = stepCell(shapes[i], p, steps[i]);
      row.push(p);
    }
    pos.push(row);
  }
  return { shapes, pos };
}

export const same = (a: Cell, b: Cell): boolean => a.r === b.r && a.c === b.c;
export const keyOf = (p: Cell): string => `${p.r},${p.c}`;

/** Les cases de la feuille pliée (une par position distincte), dans l'ordre de lecture. */
export function domain(f: Folded): Cell[] {
  const seen = new Set<string>();
  const out: Cell[] = [];
  for (const row of f.pos)
    for (const p of row) {
      const k = keyOf(p);
      if (!seen.has(k)) {
        seen.add(k);
        out.push(p);
      }
    }
  return out.sort((a, b) => a.r - b.r || a.c - b.c);
}

/** Nombre d'épaisseurs de papier sous chaque case de la feuille pliée. */
export function layerCount(f: Folded): Map<string, number> {
  const m = new Map<string, number>();
  for (const row of f.pos)
    for (const p of row) m.set(keyOf(p), (m.get(keyOf(p)) ?? 0) + 1);
  return m;
}

/** Toutes les cases de la feuille dépliée qui se trouvent sous l'une de ces positions : c'est là que l'encre apparaît. */
export function preimage(f: Folded, stamps: readonly Cell[]): Cell[] {
  const want = new Set(stamps.map(keyOf));
  const out: Cell[] = [];
  f.pos.forEach((row, r) =>
    row.forEach((p, c) => {
      if (want.has(keyOf(p))) out.push({ r, c });
    }),
  );
  return out;
}

/**
 * Les plis, tracés sur la feuille dépliée : de petits segments (un par bord de case traversé par un pli), plus les diagonales.
 * `step` est le numéro du pli (1, 2, 3…) ; les gestes qui ne plient pas (tour, retournement) n'ont pas de trait.
 */
export function creaseLines(n: number, steps: readonly Step[]): Array<Seg & { step: number }> {
  const out: Array<Seg & { step: number }> = [];
  const shapes: Shape[] = [{ h: n, w: n }];
  let folds = 0;
  for (let i = 0; i < steps.length; i++) {
    const st = steps[i];
    const s = shapes[i];
    const next = stepShape(s, st);
    if (!next) break;
    shapes.push(next);
    if (!isFold(st)) continue;
    folds++;
    if (st.dir === 'D1') {
      out.push({ x1: 0, y1: 0, x2: n, y2: n, step: folds });
      continue;
    }
    if (st.dir === 'D2') {
      out.push({ x1: n, y1: 0, x2: 0, y2: n, step: folds });
      continue;
    }
    // la position des cases avant ce pli
    const before = (p: Cell): Cell => {
      let q = p;
      for (let j = 0; j < i; j++) q = stepCell(shapes[j], q, steps[j]);
      return q;
    };
    const vertical = st.dir === 'L' || st.dir === 'R';
    const mid = vertical ? s.w / 2 : s.h / 2;
    const across = (a: Cell, b: Cell): boolean =>
      vertical ? a.r === b.r && Math.min(a.c, b.c) === mid - 1 && Math.max(a.c, b.c) === mid : a.c === b.c && Math.min(a.r, b.r) === mid - 1 && Math.max(a.r, b.r) === mid;
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++) {
        const a = before({ r, c });
        if (c + 1 < n && across(a, before({ r, c: c + 1 }))) out.push({ x1: c + 1, y1: r, x2: c + 1, y2: r + 1, step: folds });
        if (r + 1 < n && across(a, before({ r: r + 1, c }))) out.push({ x1: c, y1: r + 1, x2: c + 1, y2: r + 1, step: folds });
      }
  }
  return out;
}

/** Recolle les petits segments alignés bout à bout en traits continus (moins d'éléments à dessiner). */
export function mergeSegs(list: ReadonlyArray<Seg & { step: number }>): Array<Seg & { step: number }> {
  const vert = list.filter((s) => s.x1 === s.x2).sort((a, b) => a.step - b.step || a.x1 - b.x1 || a.y1 - b.y1);
  const hori = list.filter((s) => s.y1 === s.y2 && s.x1 !== s.x2).sort((a, b) => a.step - b.step || a.y1 - b.y1 || a.x1 - b.x1);
  const diag = list.filter((s) => s.x1 !== s.x2 && s.y1 !== s.y2);
  const run = (items: typeof list, vertical: boolean) => {
    const out: Array<Seg & { step: number }> = [];
    for (const s of items) {
      const last = out[out.length - 1];
      if (last && last.step === s.step && (vertical ? last.x1 === s.x1 && last.y2 === s.y1 : last.y1 === s.y1 && last.x2 === s.x1)) {
        if (vertical) last.y2 = s.y2;
        else last.x2 = s.x2;
      } else out.push({ ...s });
    }
    return out;
  };
  return [...run(vert, true), ...run(hori, false), ...diag];
}

/** Largeur et hauteur d'une feuille après tous les gestes (pour savoir si la suite est possible). */
export function finalShape(n: number, steps: readonly Step[]): Shape | null {
  const f = foldAll(n, steps);
  return f ? f.shapes[f.shapes.length - 1] : null;
}

// ───────────── Axes de symétrie d'une figure (modes « Le bon pli » et « Le miroir ») ─────────────

/**
 * Une ligne de pliage possible sur une feuille carrée de côté n.
 *  v : la ligne verticale x = k (k de 1 à n−1) ; h : la ligne horizontale y = k ;
 *  d1 : la diagonale « \ » ; d2 : la diagonale « / » (k vaut 0).
 */
export interface Line {
  t: 'v' | 'h' | 'd1' | 'd2';
  k: number;
}

export const sameLine = (a: Line, b: Line): boolean => a.t === b.t && a.k === b.k;
export const lineKey = (l: Line): string => `${l.t}${l.k}`;

/** Toutes les lignes sur lesquelles on peut plier une feuille de côté n (traits de la grille et deux diagonales). */
export function allLines(n: number): Line[] {
  const out: Line[] = [];
  for (let k = 1; k < n; k++) out.push({ t: 'v', k });
  for (let k = 1; k < n; k++) out.push({ t: 'h', k });
  out.push({ t: 'd1', k: 0 }, { t: 'd2', k: 0 });
  return out;
}

/** Le symétrique d'une case par rapport à une ligne ; il peut tomber hors de la feuille (alors r ou c sort de 0..n−1). */
export function mirror(n: number, p: Cell, l: Line): Cell {
  switch (l.t) {
    case 'v':
      return { r: p.r, c: 2 * l.k - 1 - p.c };
    case 'h':
      return { r: 2 * l.k - 1 - p.r, c: p.c };
    case 'd1':
      return { r: p.c, c: p.r };
    case 'd2':
      return { r: n - 1 - p.c, c: n - 1 - p.r };
  }
}

export const inside = (n: number, p: Cell): boolean => p.r >= 0 && p.r < n && p.c >= 0 && p.c < n;

export type Ink = boolean[][];

export const blank = (n: number): Ink => Array.from({ length: n }, () => Array<boolean>(n).fill(false));
export const inkCells = (ink: Ink): Cell[] => ink.flatMap((row, r) => row.flatMap((v, c) => (v ? [{ r, c }] : [])));

/**
 * Les cases dont le symétrique n'est pas encré : si la liste est vide, la ligne est un axe de symétrie
 * (les deux moitiés se recouvrent exactement quand on plie). Sinon ce sont les cases qui « dépassent » : elles s'affichent en rouge.
 */
export function mismatches(ink: Ink, l: Line): Cell[] {
  const n = ink.length;
  const bad: Cell[] = [];
  for (const p of inkCells(ink)) {
    const m = mirror(n, p, l);
    if (!inside(n, m) || !ink[m.r][m.c]) bad.push(p);
  }
  return bad;
}

export const isAxis = (ink: Ink, l: Line): boolean => inkCells(ink).length > 0 && mismatches(ink, l).length === 0;

/** Tous les axes de symétrie d'une figure parmi les lignes possibles. */
export const axesOf = (ink: Ink): Line[] => allLines(ink.length).filter((l) => isAxis(ink, l));

/** Le trait d'une ligne de pliage, en coordonnées de grille. */
export function lineSeg(n: number, l: Line): Seg {
  switch (l.t) {
    case 'v':
      return { x1: l.k, y1: 0, x2: l.k, y2: n };
    case 'h':
      return { x1: 0, y1: l.k, x2: n, y2: l.k };
    case 'd1':
      return { x1: 0, y1: 0, x2: n, y2: n };
    case 'd2':
      return { x1: n, y1: 0, x2: 0, y2: n };
  }
}

/** Phrase lue par les lecteurs d'écran pour une ligne de pliage. */
export function lineName(n: number, l: Line): string {
  if (l.t === 'd1') return 'la diagonale qui descend de gauche à droite';
  if (l.t === 'd2') return 'la diagonale qui monte de gauche à droite';
  return l.t === 'v' ? `le trait vertical après la colonne ${l.k} (sur ${n})` : `le trait horizontal après la ligne ${l.k} (sur ${n})`;
}

// ───────────── Pour l'affichage ─────────────

/**
 * Où se trouve la feuille, en cases, dans l'emplacement n × n de la feuille d'origine.
 * Un quart de tour ou un retournement se fait autour du CENTRE de cet emplacement (comme si on tournait la table) :
 * la feuille ne sort donc jamais de l'emplacement.
 */
export interface Box {
  left: number;
  top: number;
  w: number;
  h: number;
  diag?: Shape['diag'];
}

/** La place de la feuille avant le premier geste, puis après chacun (gestes + 1 cadres). */
export function paperBoxes(n: number, steps: readonly Step[]): Box[] {
  let b: Box = { left: 0, top: 0, w: n, h: n };
  const out: Box[] = [b];
  let s: Shape = { h: n, w: n };
  for (const st of steps) {
    const next = stepShape(s, st);
    if (!next) break;
    if (st.kind === 'turn') b = st.cw ? { left: n - b.top - b.h, top: b.left, w: b.h, h: b.w } : { left: b.top, top: n - b.left - b.w, w: b.h, h: b.w };
    else if (st.kind === 'flip') b = { ...b, left: n - b.left - b.w };
    else if (st.dir === 'L') b = { ...b, left: b.left + b.w / 2, w: next.w };
    else if (st.dir === 'R') b = { ...b, w: next.w };
    else if (st.dir === 'T') b = { ...b, top: b.top + b.h / 2, h: next.h };
    else if (st.dir === 'B') b = { ...b, h: next.h };
    else b = { ...b, diag: next.diag };
    out.push(b);
    s = next;
  }
  return out;
}

/**
 * La ligne droite (trait vertical ou horizontal de la grille) la plus proche d'un point de la feuille, à moins d'une demi-case,
 * parmi les lignes proposées ; null si le doigt est au milieu d'une case. x et y sont en cases (0 à n).
 */
export function nearestLine(x: number, y: number, lines: readonly Line[], tol = 0.34): Line | null {
  let best: Line | null = null;
  let d = tol;
  for (const l of lines) {
    if (l.t !== 'v' && l.t !== 'h') continue;
    const e = Math.abs((l.t === 'v' ? x : y) - l.k);
    if (e < d) {
      d = e;
      best = l;
    }
  }
  return best;
}
