/**
 * Ouverture du cahier : logique pure (aucun accès au DOM), pour pouvoir la tester.
 * L'animation elle-même est dans notebookOpen.ts ; ici on décide SI elle se joue, COMBIEN de temps, et OÙ le cahier se pose.
 *
 *  - jamais pour une personne qui demande moins de mouvement (réglage du système), ni si l'animation est coupée sur la page d'accueil ;
 *  - complète (≈ 1,1 s) la première fois de la séance, puis rapide (≈ 0,4 s) : en classe, on ouvre plusieurs jeux de suite.
 */

export type OpenMode = 'none' | 'fast' | 'full';

export interface OpenInputs {
  /** le système demande moins de mouvement (prefers-reduced-motion) */
  reduced: boolean;
  /** l'animation n'a pas été coupée par la personne */
  enabled: boolean;
  /** un cahier s'est déjà ouvert pendant cette séance */
  seen: boolean;
}

export function openMode({ reduced, enabled, seen }: OpenInputs): OpenMode {
  if (reduced || !enabled) return 'none';
  return seen ? 'fast' : 'full';
}

/** Durées (ms) de chaque temps, selon le mode. Le total est donné par `total`. */
export interface Timing {
  /** le cahier glisse de l'étagère au centre */
  move: number;
  /** la couverture s'ouvre */
  cover: number;
  /** une page se tourne */
  leaf: number;
  /** décalage entre deux pages */
  leafGap: number;
  /** on entre dans la page */
  zoom: number;
  /** nombre de pages tournées */
  leaves: number;
}

export const TIMING: Record<'fast' | 'full', Timing> = {
  full: { move: 380, cover: 330, leaf: 260, leafGap: 95, zoom: 300, leaves: 3 },
  fast: { move: 140, cover: 120, leaf: 100, leafGap: 0, zoom: 130, leaves: 1 },
};

/** Les temps de la séquence, en ms depuis le début (la couverture démarre quand le cahier arrive, etc.). */
export interface Plan {
  moveEnd: number;
  coverStart: number;
  coverEnd: number;
  /** début de chaque page */
  leafStarts: number[];
  leafEnd: number;
  zoomStart: number;
  total: number;
}

export function planOf(mode: 'fast' | 'full'): Plan {
  const t = TIMING[mode];
  const moveEnd = t.move;
  const coverStart = Math.round(t.move * 0.85);
  const coverEnd = coverStart + t.cover;
  const firstLeaf = coverStart + Math.round(t.cover * 0.55);
  const leafStarts = Array.from({ length: t.leaves }, (_, i) => firstLeaf + i * t.leafGap);
  const leafEnd = leafStarts[leafStarts.length - 1] + t.leaf;
  const zoomStart = Math.max(coverEnd, leafEnd - Math.round(t.leaf * 0.35));
  return { moveEnd, coverStart, coverEnd, leafStarts, leafEnd, zoomStart, total: zoomStart + t.zoom };
}

/** Rapport largeur / hauteur d'un cahier. */
export const BOOK_RATIO = 3 / 4;

export interface Box {
  /** taille du cahier posé au centre */
  w: number;
  h: number;
  /** décalage horizontal pour que le cahier OUVERT (deux pages) soit centré ; 0 si les deux pages ne tiennent pas à l'écran */
  shift: number;
}

/** Taille du cahier au centre de l'écran et décalage du double page. */
export function centerBox(vw: number, vh: number): Box {
  const h = Math.max(120, Math.min(vh * 0.6, 470, (vw * 0.8) / BOOK_RATIO));
  const w = h * BOOK_RATIO;
  const shift = 2 * w <= vw * 0.94 ? w / 2 : 0;
  return { w, h, shift };
}

/** Agrandissement final : la page ouverte remplit tout l'écran. */
export function zoomFor(vw: number, vh: number, w: number, h: number): number {
  return Math.max(vw / w, vh / h) * 1.04;
}

// ───────────── Mémoire : réglage de la personne, et « déjà vu dans cette séance » ─────────────

const ENABLED_KEY = 'atelier.cahier-anim';
const SEEN_KEY = 'atelier.cahier-vu';

/** Vrai tant que la personne n'a pas coupé l'animation. */
export function loadAnimEnabled(): boolean {
  try {
    return localStorage.getItem(ENABLED_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function saveAnimEnabled(on: boolean): void {
  try {
    if (on) localStorage.removeItem(ENABLED_KEY);
    else localStorage.setItem(ENABLED_KEY, 'off');
  } catch {
    /* stockage indisponible : le réglage vaut pour cette page seulement */
  }
}

export function wasSeen(): boolean {
  try {
    return sessionStorage.getItem(SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function markSeen(): void {
  try {
    sessionStorage.setItem(SEEN_KEY, '1');
  } catch {
    /* sans stockage, l'animation reste complète : sans conséquence */
  }
}

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
