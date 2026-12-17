import type { Diff } from '../scoring';
import { hBoard, isHDiff, isHStep } from './rounds';
import type { HStep } from './rounds';

/** Records et derniers réglages de « L'Horloge », gardés sur l'appareil (rien ne part sur le réseau). */

const KEY = 'atelier.horloge.v1';

export interface HBest {
  score: number;
  stars: 1 | 2 | 3;
}
interface Saved {
  prefs: { step: HStep | null; diff: Diff };
  best: Record<string, HBest>;
}

const isStars = (v: unknown): v is 1 | 2 | 3 => v === 1 || v === 2 || v === 3;

function read(): Saved {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { prefs?: { step?: unknown; diff?: unknown }; best?: Record<string, { score?: unknown; stars?: unknown }> } | null;
    const best: Record<string, HBest> = {};
    for (const [k, b] of Object.entries(v?.best ?? {})) if (b && typeof b.score === 'number' && isStars(b.stars)) best[k] = { score: b.score, stars: b.stars };
    return { prefs: { step: isHStep(v?.prefs?.step) ? v.prefs.step : null, diff: isHDiff(v?.prefs?.diff) ? v.prefs.diff : 'standard' }, best };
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

export const loadHPrefs = (): Saved['prefs'] => read().prefs;

export function saveHPrefs(step: HStep, diff: Diff) {
  const s = read();
  s.prefs = { step, diff };
  write(s);
}

export const loadHBest = (step: HStep, diff: Diff): HBest | null => read().best[hBoard(step, diff)] ?? null;

export function clearHScores() {
  const s = read();
  s.best = {};
  write(s);
}

/** Enregistre une partie ; `record` = meilleur score de cette étape à cette difficulté. Les étoiles ne redescendent jamais. */
export function saveHResult(r: { step: HStep; diff: Diff; score: number; stars: 1 | 2 | 3 }): { record: boolean; best: HBest } {
  const s = read();
  const k = hBoard(r.step, r.diff);
  const old = s.best[k];
  const record = !old || r.score > old.score;
  const best: HBest = { score: Math.max(r.score, old?.score ?? 0), stars: Math.max(r.stars, old?.stars ?? 1) as 1 | 2 | 3 };
  s.best[k] = best;
  s.prefs = { step: r.step, diff: r.diff };
  write(s);
  return { record, best };
}
