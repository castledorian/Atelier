import type { Diff } from '../scoring';
import { hBoard, isRDiff, isRStep } from './rounds';
import type { RStep } from './rounds';

/** Records et derniers réglages de « Le robot », gardés sur l'appareil (rien ne part sur le réseau). */

const KEY = 'atelier.robot.v1';

export interface RBest {
  score: number;
  stars: 1 | 2 | 3;
}
interface Saved {
  prefs: { step: RStep | null; diff: Diff };
  best: Record<string, RBest>;
}

const isStars = (v: unknown): v is 1 | 2 | 3 => v === 1 || v === 2 || v === 3;

function read(): Saved {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { prefs?: { step?: unknown; diff?: unknown }; best?: Record<string, { score?: unknown; stars?: unknown }> } | null;
    const best: Record<string, RBest> = {};
    for (const [k, b] of Object.entries(v?.best ?? {})) if (b && typeof b.score === 'number' && isStars(b.stars)) best[k] = { score: b.score, stars: b.stars };
    return { prefs: { step: isRStep(v?.prefs?.step) ? v.prefs.step : null, diff: isRDiff(v?.prefs?.diff) ? v.prefs.diff : 'standard' }, best };
  } catch {
    return { prefs: { step: null, diff: 'standard' }, best: {} };
  }
}

function write(s: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* stockage refusé : on joue quand même */
  }
}

export const loadRPrefs = (): Saved['prefs'] => read().prefs;

export function saveRPrefs(step: RStep, diff: Diff) {
  const s = read();
  s.prefs = { step, diff };
  write(s);
}

export const loadRBest = (step: RStep, diff: Diff): RBest | null => read().best[hBoard(step, diff)] ?? null;

export function clearRScores() {
  const s = read();
  s.best = {};
  write(s);
}

/** Enregistre une partie ; `record` = meilleur score de cette étape à cette difficulté. Les étoiles ne redescendent jamais. */
export function saveRResult(r: { step: RStep; diff: Diff; score: number; stars: 1 | 2 | 3 }): { record: boolean; best: RBest } {
  const s = read();
  const k = hBoard(r.step, r.diff);
  const old = s.best[k];
  const record = !old || r.score > old.score;
  const best: RBest = { score: Math.max(r.score, old?.score ?? 0), stars: Math.max(r.stars, old?.stars ?? 1) as 1 | 2 | 3 };
  s.best[k] = best;
  s.prefs = { step: r.step, diff: r.diff };
  write(s);
  return { record, best };
}
