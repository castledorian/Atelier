import type { Grade } from '../grade';
import type { Diff } from '../scoring';
import type { SceneId } from './geo';
import { isCDiff, isScene } from './rules';

/**
 * « Le cartographe » — ce qui reste sur l'appareil : les 10 meilleurs scores de chaque carte (par classe et difficulté)
 * et les derniers réglages du menu. Rien n'est envoyé ailleurs.
 */

export interface CScore {
  id: string;
  name: string;
  score: number;
  /** cartes complètes */
  waves: number;
  date: number;
}

const KEY = 'atelier.carte.v1';
export const MAX_C_SCORES = 10;

interface Saved {
  prefs: { scene: SceneId; diff: Diff };
  boards: Record<string, CScore[]>;
}

const ok = (s: unknown): s is CScore => {
  const v = s as CScore | null;
  return !!v && typeof v.id === 'string' && typeof v.name === 'string' && typeof v.score === 'number' && typeof v.waves === 'number' && typeof v.date === 'number';
};

function read(): Saved {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { prefs?: { scene?: unknown; diff?: unknown }; boards?: Record<string, unknown> } | null;
    const boards: Record<string, CScore[]> = {};
    for (const [k, list] of Object.entries(v?.boards ?? {})) if (Array.isArray(list)) boards[k] = list.filter(ok).slice(0, MAX_C_SCORES);
    return {
      prefs: { scene: isScene(v?.prefs?.scene) ? v.prefs.scene : 'france', diff: isCDiff(v?.prefs?.diff) ? v.prefs.diff : 'standard' },
      boards,
    };
  } catch {
    return { prefs: { scene: 'france', diff: 'standard' }, boards: {} };
  }
}

function write(s: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* stockage refusé : on joue quand même */
  }
}

export const loadCPrefs = (): Saved['prefs'] => read().prefs;

export function saveCPrefs(scene: SceneId, diff: Diff) {
  const s = read();
  s.prefs = { scene, diff };
  write(s);
}

export const loadCScores = (board: string): CScore[] => read().boards[board] ?? [];

/** Ajoute une partie ; renvoie le rang obtenu (1 = record), ou -1 hors du top 10. */
export function addCScore(board: string, entry: CScore): { scores: CScore[]; rank: number } {
  const s = read();
  const list = [...(s.boards[board] ?? []), entry].sort((a, b) => b.score - a.score || a.date - b.date).slice(0, MAX_C_SCORES);
  s.boards[board] = list;
  write(s);
  return { scores: list, rank: list.findIndex((x) => x.id === entry.id) + 1 || -1 };
}

export function clearCScores(board?: string) {
  const s = read();
  if (board) delete s.boards[board];
  else s.boards = {};
  write(s);
}

/** Le meilleur score d'une carte (pour les cartes du menu). */
export const bestC = (scene: SceneId, grade: Grade, diff: Diff): number => loadCScores(`${scene}-${grade}-${diff}`)[0]?.score ?? 0;
