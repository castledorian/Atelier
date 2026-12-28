import type { Grade } from '../grade';
import type { SceneId } from './geo';
import { placesFor, scenesFor } from './places';

/**
 * « Mon atlas » : les lieux que l'élève a déjà trouvés sur la carte, gardés sur l'appareil seulement.
 * Un lieu est « repéré » dès qu'il est trouvé une fois, « bien connu » quand il l'a été 3 fois (dans des parties différentes).
 * Rien ne se perd : l'atlas ne fait que grandir. Une erreur ne retire jamais rien.
 */

const KEY = 'atelier.carte.atlas.v1';
/** Sur un poste partagé, chaque élève connecté a son propre atlas ; sans compte, l'atlas est celui de l'appareil. */
export const atlasKey = (owner: string | null = null) => (owner ? `${KEY}.${owner}` : KEY);
export const KNOWN_AT = 3;

export type Atlas = Record<string, number>;

export function cleanAtlas(v: unknown): Atlas {
  const out: Atlas = {};
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    for (const [k, n] of Object.entries(v as Record<string, unknown>)) {
      if (typeof n === 'number' && n > 0 && k.length <= 60 && k.includes(':')) out[k] = Math.min(KNOWN_AT, Math.round(n));
    }
  }
  return out;
}

/** Ajoute les lieux trouvés pendant une partie (une seule fois chacun par partie) ; `fresh` : ceux qui entrent dans l'atlas. */
export function atlasAfter(store: Atlas, found: readonly string[]): { store: Atlas; fresh: string[] } {
  const next = { ...store };
  const fresh: string[] = [];
  for (const id of new Set(found)) {
    if (!id.includes(':')) continue;
    if (!next[id]) fresh.push(id);
    next[id] = Math.min(KNOWN_AT, (next[id] ?? 0) + 1);
  }
  return { store: next, fresh };
}

export interface AtlasStat {
  scene: SceneId;
  seen: number;
  known: number;
  total: number;
}

/** Où en est l'atlas sur une carte, pour les lieux de la classe. */
export function atlasStat(store: Atlas, scene: SceneId, grade: Grade): AtlasStat {
  const places = placesFor(scene, grade);
  let seen = 0;
  let known = 0;
  for (const p of places) {
    const n = store[p.id] ?? 0;
    if (n > 0) seen++;
    if (n >= KNOWN_AT) known++;
  }
  return { scene, seen, known, total: places.length };
}

export const atlasStats = (store: Atlas, grade: Grade): AtlasStat[] => scenesFor(grade).map((s) => atlasStat(store, s, grade));

export function loadAtlas(owner: string | null = null): Atlas {
  try {
    return cleanAtlas(JSON.parse(localStorage.getItem(atlasKey(owner)) ?? 'null'));
  } catch {
    return {};
  }
}

/** Enregistre une partie ; renvoie le nombre de lieux nouveaux. */
export function noteAtlas(found: readonly string[], owner: string | null = null): number {
  const { store, fresh } = atlasAfter(loadAtlas(owner), found);
  try {
    localStorage.setItem(atlasKey(owner), JSON.stringify(store));
  } catch {
    /* stockage refusé : on joue quand même */
  }
  return fresh.length;
}
