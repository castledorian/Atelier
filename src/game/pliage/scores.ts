import type { Grade } from '../grade';
import type { Diff } from '../scoring';
import { isPDiff, isPMode, pBoard } from './rounds';
import type { PMode } from './rounds';

/** Records et derniers réglages de « Pliage », gardés sur l'appareil (rien ne part sur le réseau). */

const KEY = 'atelier.pliage.v1';

export interface PBest {
  score: number;
  stars: 1 | 2 | 3;
}
interface Saved {
  prefs: { mode: PMode; diff: Diff };
  best: Record<string, PBest>;
}

const isStars = (v: unknown): v is 1 | 2 | 3 => v === 1 || v === 2 || v === 3;

function read(): Saved {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { prefs?: { mode?: unknown; diff?: unknown }; best?: Record<string, { score?: unknown; stars?: unknown }> } | null;
    const best: Record<string, PBest> = {};
    for (const [k, b] of Object.entries(v?.best ?? {})) if (b && typeof b.score === 'number' && isStars(b.stars)) best[k] = { score: b.score, stars: b.stars };
    return { prefs: { mode: isPMode(v?.prefs?.mode) ? v.prefs.mode : 'tampon', diff: isPDiff(v?.prefs?.diff) ? v.prefs.diff : 'standard' }, best };
  } catch {
    return { prefs: { mode: 'tampon', diff: 'standard' }, best: {} };
  }
}

function write(s: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* stockage refusé : on joue quand même */
  }
}

export const loadPPrefs = (): Saved['prefs'] => read().prefs;

export function savePPrefs(mode: PMode, diff: Diff) {
  const s = read();
  s.prefs = { mode, diff };
  write(s);
}

export const loadPBest = (mode: PMode, grade: Grade, diff: Diff): PBest | null => read().best[pBoard(mode, grade, diff)] ?? null;

/** Efface les records (les derniers réglages sont gardés). */
export function clearPScores() {
  const s = read();
  s.best = {};
  write(s);
}

/** Enregistre une partie ; `record` = meilleur score de ce jeu à cette difficulté. Les étoiles ne redescendent jamais. */
export function savePResult(r: { mode: PMode; grade: Grade; diff: Diff; score: number; stars: 1 | 2 | 3 }): { record: boolean; best: PBest } {
  const s = read();
  const k = pBoard(r.mode, r.grade, r.diff);
  const old = s.best[k];
  const record = !old || r.score > old.score;
  const best: PBest = { score: Math.max(r.score, old?.score ?? 0), stars: Math.max(r.stars, old?.stars ?? 1) as 1 | 2 | 3 };
  s.best[k] = best;
  s.prefs = { mode: r.mode, diff: r.diff };
  write(s);
  return { record, best };
}
