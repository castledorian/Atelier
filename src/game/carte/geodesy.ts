/**
 * Des unités de la carte à la Terre : projections inverses, distance réelle et direction à annoncer à l'élève.
 *
 * Les cartes sont des projections : une règle posée dessus ment (sur le planisphère, jusqu'à 3 fois près des pôles
 * et à travers le Pacifique). Ces calculs ne servent qu'à ce qui est **dit** à l'élève (« environ 500 km vers l'est ») :
 * le barème et la validation restent mesurés sur la carte, comme avant.
 *
 * Les projections et leurs cadres doivent rester identiques à scripts/carte/build-cartes.py (vérifié dans les tests).
 */
import type { SceneId } from './geo';

export type LonLat = [lon: number, lat: number];
type XY = [number, number];

const RAD = Math.PI / 180;
/** rayon moyen de la Terre (IUGG) */
const EARTH_KM = 6371;

interface Proj {
  fwd: (lon: number, lat: number) => XY;
  inv: (x: number, y: number) => LonLat;
}

const neY = (p: number) => {
  const p2 = p * p;
  const p4 = p2 * p2;
  return p * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)));
};
const neK = (p: number) => {
  const p2 = p * p;
  const p4 = p2 * p2;
  return 0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4));
};
/** Projection « Natural Earth » (planisphère). */
const naturalEarth: Proj = {
  fwd: (lon, lat) => [lon * RAD * neK(lat * RAD), -neY(lat * RAD)],
  inv: (x, y) => {
    let lo = -Math.PI / 2;
    let hi = Math.PI / 2;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      if (neY(mid) < -y) lo = mid;
      else hi = mid;
    }
    return [x / neK(lo) / RAD, lo / RAD];
  },
};

/** Conique conforme de Lambert (France, Europe). */
function lambert(lat1: number, lat2: number, lat0: number, lon0: number): Proj {
  const t = (f: number) => Math.tan(Math.PI / 4 + f / 2);
  const n = Math.log(Math.cos(lat1 * RAD) / Math.cos(lat2 * RAD)) / Math.log(t(lat2 * RAD) / t(lat1 * RAD));
  const F = (Math.cos(lat1 * RAD) * t(lat1 * RAD) ** n) / n;
  const r0 = F / t(lat0 * RAD) ** n;
  return {
    fwd: (lon, lat) => {
      const r = F / t(lat * RAD) ** n;
      const a = n * RAD * (lon - lon0);
      return [r * Math.sin(a), -(r0 - r * Math.cos(a))];
    },
    inv: (x, y) => {
      const dy = r0 + y;
      const r = Math.hypot(x, dy);
      return [lon0 + Math.atan2(x, dy) / n / RAD, (2 * Math.atan((F / r) ** (1 / n)) - Math.PI / 2) / RAD];
    },
  };
}

interface Frame {
  p: Proj;
  x0: number;
  y0: number;
  k: number;
}

/** Le cadre d'une carte : la même boîte lon/lat ramenée à 1000 unités de large que dans le script. */
function frame(p: Proj, lonMin: number, lonMax: number, latMin: number, latMax: number): Frame {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  for (let i = 0; i <= 40; i++) {
    for (let j = 0; j <= 40; j++) {
      const [x, y] = p.fwd(lonMin + ((lonMax - lonMin) * i) / 40, latMin + ((latMax - latMin) * j) / 40);
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
    }
  }
  return { p, x0, y0, k: 1000 / (x1 - x0) };
}

const FRAMES: Record<SceneId, Frame> = {
  monde: frame(naturalEarth, -180, 180, -85, 85),
  france: frame(lambert(44, 49, 46.5, 3), -5.6, 10.2, 41.2, 51.4),
  europe: frame(lambert(40, 62, 52, 12), -25, 45, 34, 71.5),
};

export function toMapXY(scene: SceneId, lon: number, lat: number): XY {
  const f = FRAMES[scene];
  const [x, y] = f.p.fwd(lon, lat);
  return [(x - f.x0) * f.k, (y - f.y0) * f.k];
}

export function toLonLat(scene: SceneId, x: number, y: number): LonLat {
  const f = FRAMES[scene];
  return f.p.inv(x / f.k + f.x0, y / f.k + f.y0);
}

/** Distance à vol d'oiseau (orthodromie) en kilomètres. */
export function greatCircleKm(a: LonLat, b: LonLat): number {
  const s1 = Math.sin(((b[1] - a[1]) * RAD) / 2);
  const s2 = Math.sin(((b[0] - a[0]) * RAD) / 2);
  const h = s1 * s1 + Math.cos(a[1] * RAD) * Math.cos(b[1] * RAD) * s2 * s2;
  return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

const DIRS = ['le nord', 'le nord-est', 'l’est', 'le sud-est', 'le sud', 'le sud-ouest', 'l’ouest', 'le nord-ouest'];

export interface Heading {
  text: string;
  /** le plus court chemin sort d'un bord du planisphère et revient par l'autre */
  wraps: boolean;
}

/**
 * Direction à suivre, à cap constant (celle qu'on lit sur une carte scolaire), par le chemin le plus court :
 * de Tokyo à San Francisco, on va vers l'est, même si l'est de la carte s'arrête au Japon.
 */
export function heading(a: LonLat, b: LonLat): Heading {
  let dLon = b[0] - a[0];
  const wraps = Math.abs(dLon) > 180;
  if (wraps) dLon -= Math.sign(dLon) * 360;
  const merc = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (Math.max(-85, Math.min(85, lat)) * RAD) / 2));
  const bearing = Math.atan2(dLon * RAD, merc(b[1]) - merc(a[1])) / RAD;
  return { text: DIRS[((Math.round(bearing / 45) % 8) + 8) % 8], wraps };
}

/** Un ordre de grandeur honnête : à 10 km près en dessous de 1 000 km, à 100 km près au-delà. */
export function roundKm(km: number): number {
  const step = km < 1000 ? 10 : 100;
  return Math.max(10, Math.round(km / step) * step);
}
