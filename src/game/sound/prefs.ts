/**
 * Préférences sonores, gardées sur l'appareil (localStorage) : aucune donnée n'est envoyée.
 *
 *  - `master` : volume général, de 0 à 1, pour tous les sons ;
 *  - `game`   : bruitages des jeux (frappes, bonnes réponses, victoires…) ;
 *  - `ui`     : sons du site (clics, transition d'encre, lancement d'un jeu) ;
 *  - `music`  : musique d'ambiance de l'accueil. Éteinte par défaut : aucun son ne démarre tout seul.
 *
 * « Couper tous les sons » reste le réglage `sound` des réglages des jeux (storage.ts) : une seule vérité pour tout le site.
 */

export type Bus = 'game' | 'ui';

export interface SoundPrefs {
  master: number;
  game: number;
  ui: number;
  music: boolean;
}

/** Valeurs par défaut, choisies pour ne pas fatiguer : un peu en dessous du maximum, sons du site plus discrets que ceux des jeux. */
export const DEFAULT_PREFS: SoundPrefs = { master: 0.85, game: 1, ui: 0.6, music: false };

const KEY = 'atelier.sound.v1';

const clamp01 = (n: number): number => (n < 0 ? 0 : n > 1 ? 1 : n);

/** Remet en forme ce qui a été lu (valeur absente, abîmée ou hors limites : on reprend le défaut). */
export function sanitizePrefs(raw: unknown): SoundPrefs {
  const o = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const num = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? clamp01(v) : d);
  return {
    master: num(o.master, DEFAULT_PREFS.master),
    game: num(o.game, DEFAULT_PREFS.game),
    ui: num(o.ui, DEFAULT_PREFS.ui),
    music: o.music === true,
  };
}

/** Niveau d'un groupe de sons, de 0 (muet) à 1 : volume général × volume du groupe. */
export const busLevel = (p: SoundPrefs, bus: Bus): number => clamp01(p.master) * clamp01(p[bus]);

let current: SoundPrefs | null = null;
const listeners = new Set<() => void>();

export function loadSoundPrefs(): SoundPrefs {
  if (current) return current;
  let raw: unknown = null;
  try {
    raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
  } catch {
    raw = null;
  }
  current = sanitizePrefs(raw);
  return current;
}

export function saveSoundPrefs(next: SoundPrefs): void {
  current = sanitizePrefs(next);
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* stockage plein ou interdit : les réglages valent pour la session */
  }
  listeners.forEach((f) => f());
}

/** Pour réagir aux changements (curseurs, autre onglet non géré : un seul appareil, un seul onglet de jeu). */
export function onSoundPrefs(f: () => void): () => void {
  listeners.add(f);
  return () => listeners.delete(f);
}
