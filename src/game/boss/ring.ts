/**
 * La disposition du grand combat : la créature au centre, la classe en cercle autour d'elle.
 * Pur calcul (aucun écran) : on donne la taille de la scène et le nombre d'élèves, on reçoit la place de chacun.
 * Les élèves sont sur un ou plusieurs rangs (ellipses emboîtées) ; ceux du fond sont un peu plus petits, ceux de devant un peu plus grands.
 * Le plus grand personnage possible est choisi, tant que tout le monde tient sans se marcher dessus et que chaque nom reste lisible.
 */

export interface Spot {
  /** pieds du personnage, en pixels dans la scène */
  x: number;
  y: number;
  /** largeur du personnage, en pixels (déjà ajustée à la profondeur) */
  size: number;
  /** ordre d'empilement : plus bas = plus loin */
  z: number;
  /** vrai si le personnage est derrière la créature */
  behind: boolean;
}

export interface Ring {
  /** centre de la créature */
  cx: number;
  cy: number;
  /** centre de la créature : un peu plus haut que celui du cercle (les personnages sont placés par les pieds) */
  bossY: number;
  /** largeur de la boîte de la créature */
  boss: number;
  spots: Spot[];
  /** taille de la police des prénoms, en pixels */
  font: number;
}

const MAX = 156;
const MIN = 22;
/** hauteur réservée au prénom, au-dessus de la tête */
const LABEL = 22;

/** Angles régulièrement espacés le long de la courbe (et non de l'angle) : sur une ellipse aplatie, les côtés ne se tassent pas. */
function evenAngles(rx: number, ry: number, count: number, shift: number): number[] {
  const N = 720;
  const cum: number[] = [0];
  const t0 = Math.PI / 2; // départ en bas (devant)
  let px = Math.cos(t0) * rx;
  let py = Math.sin(t0) * ry;
  for (let i = 1; i <= N; i++) {
    const a = t0 + (i / N) * Math.PI * 2;
    const x = Math.cos(a) * rx;
    const y = Math.sin(a) * ry;
    cum.push(cum[i - 1] + Math.hypot(x - px, y - py));
    px = x;
    py = y;
  }
  const total = cum[N];
  const out: number[] = [];
  for (let k = 0; k < count; k++) {
    const want = ((k + shift) / count) * total;
    let lo = 0;
    let hi = N;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] <= want % total) lo = mid;
      else hi = mid;
    }
    out.push(t0 + (lo / N) * Math.PI * 2);
  }
  return out;
}

const circ = (a: number, b: number): number => Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));

interface Plan {
  cx: number;
  cy: number;
  rings: Array<{ rx: number; ry: number; count: number }>;
  fits: boolean;
}

function plan(W: number, H: number, n: number, s: number, boss: number, longest: number): Plan {
  const font = Math.max(12, Math.min(16, s * 0.27));
  const nameW = Math.min(longest, 9) * font * 0.55 + 8;
  // le dessin n'occupe qu'une partie de sa boîte carrée : on peut serrer un peu
  const slot = Math.max(s * 0.7, Math.min(nameW, s * 1.3));
  const cx = W / 2;
  const cy = H * 0.52;
  const rxMax = W / 2 - Math.max(s, nameW) * 0.5 - 6;
  const ryBack = cy - (s * 0.8 + LABEL + 6);
  const ryFront = H - 8 - cy;
  const ryMax = Math.min(ryBack, ryFront);
  const rxMin = boss / 2 + s * 0.45;
  const ryMin = Math.max(boss * 0.18, s * 0.35);
  if (rxMax < rxMin || ryMax < ryMin) return { cx, cy, rings: [], fits: false };
  const rings: Plan['rings'] = [];
  // rangs de l'extérieur vers l'intérieur, séparés d'une hauteur de personnage
  const gapY = s * 0.8 + LABEL * 0.6;
  for (let j = 0; j < 6; j++) {
    const ry = ryMax - j * gapY;
    const rx = rxMax - j * s * 0.9;
    if (ry < ryMin || rx < rxMin) break;
    rings.push({ rx, ry, count: Math.max(1, Math.floor(circ(rx, ry) / slot)) });
  }
  const cap = rings.reduce((t, r) => t + r.count, 0);
  if (cap < n) return { cx, cy, rings, fits: false };
  // répartition : chaque rang reçoit sa part de la classe, au prorata de sa capacité
  let left = n;
  const out = rings.map((r, i) => {
    const take = i === rings.length - 1 ? left : Math.min(r.count, Math.round((n * r.count) / cap), left);
    left -= take;
    return { ...r, count: take };
  });
  // ce qui resterait (arrondis) va sur le rang qui a de la place
  for (const r of out.length ? out : []) {
    const room = Math.max(0, Math.floor(circ(r.rx, r.ry) / slot) - r.count);
    const add = Math.min(room, left);
    r.count += add;
    left -= add;
  }
  return { cx, cy, rings: out.filter((r) => r.count > 0), fits: left === 0 };
}

export function ringLayout(W: number, H: number, n: number, longest = 6, bossBox?: number): Ring {
  const count = Math.max(1, n);
  const boss = bossBox ?? Math.max(120, Math.min(W * 0.46, H * 0.72));
  let s = MAX;
  let chosen: Plan = plan(W, H, count, s, boss, longest);
  while (!chosen.fits && s > MIN) {
    s -= 2;
    chosen = plan(W, H, count, s, boss, longest);
  }
  const font = Math.max(11, Math.min(16, s * 0.27));
  const spots: Spot[] = [];
  let rings = chosen.rings;
  if (!chosen.fits) {
    // vraiment trop de monde pour la scène : tout le monde reste, un peu serré, réparti au prorata de la longueur de chaque rang
    rings = chosen.rings.length ? chosen.rings : [{ rx: W * 0.36, ry: H * 0.28, count }];
    const len = rings.map((r) => circ(r.rx, r.ry));
    const sum = len.reduce((t, v) => t + v, 0);
    let left = count;
    rings = rings.map((r, i) => {
      const take = i === rings.length - 1 ? left : Math.min(left, Math.round((count * len[i]) / sum));
      left -= take;
      return { ...r, count: take };
    });
  }
  rings.forEach((r, j) => {
    // départ en bas (devant), un demi-pas de décalage d'un rang à l'autre pour ne pas aligner les têtes
    const angles = evenAngles(r.rx, r.ry, r.count, j % 2 ? 0.5 : 0);
    for (let k = 0; k < r.count; k++) {
      const a = angles[k];
      const x = chosen.cx + Math.cos(a) * r.rx;
      const y = chosen.cy + Math.sin(a) * r.ry;
      const depth = (Math.sin(a) + 1) / 2; // 0 = tout au fond, 1 = tout devant
      const size = s * (0.86 + 0.16 * depth);
      spots.push({ x, y, size, z: Math.round(y * 10), behind: y < chosen.cy + boss * 0.12 });
    }
  });
  // l'ordre des coups fait le tour de la créature (et non rang après rang)
  spots.sort((p, q) => Math.atan2(p.y - chosen.cy, p.x - chosen.cx) - Math.atan2(q.y - chosen.cy, q.x - chosen.cx));
  return { cx: chosen.cx, cy: chosen.cy, bossY: chosen.cy - s * 0.32, boss, spots: spots.slice(0, count), font };
}
