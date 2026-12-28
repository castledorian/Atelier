import type { SceneId } from './geo';

/**
 * Lieux à revoir du « Cartographe », gardés sur l'appareil (rien ne part sur le réseau).
 * Un lieu raté gagne un point (3 au plus) ; trouvé dans une autre partie, il en perd un ; à 0, il sort de la liste.
 * La partie suivante les repropose d'abord : retrouver un lieu après un délai ancre mieux la mémoire que le relire.
 */

const KEY = 'atelier.carte.review.v1';
export const C_REVIEW_MAX = 3;

type Store = Record<string, number>;
/** Une liste par élève connecté (poste partagé) ; sans compte, celle de l'appareil. */
const keyOf = (owner: string | null) => (owner ? `${KEY}.${owner}` : KEY);

function read(owner: string | null): Store {
  try {
    const v = JSON.parse(localStorage.getItem(keyOf(owner)) ?? 'null') as Record<string, unknown> | null;
    const out: Store = {};
    if (v && typeof v === 'object') for (const [k, n] of Object.entries(v)) if (typeof n === 'number' && n > 0 && k.length <= 60) out[k] = Math.min(C_REVIEW_MAX, Math.round(n));
    return out;
  } catch {
    return {};
  }
}

function write(s: Store, owner: string | null) {
  try {
    localStorage.setItem(keyOf(owner), JSON.stringify(s));
  } catch {
    /* stockage refusé : on joue quand même */
  }
}

/** Identifiants (« scène:lieu ») à revoir pour une carte, du plus raté au moins raté. */
export function reviewIds(scene: SceneId, owner: string | null = null): string[] {
  const s = read(owner);
  return Object.keys(s)
    .filter((id) => id.startsWith(`${scene}:`))
    .sort((a, b) => s[b] - s[a]);
}

/** Met à jour la liste après une partie. */
export function noteCarteReview(missed: readonly string[], found: readonly string[], owner: string | null = null) {
  const s = read(owner);
  for (const id of missed) s[id] = Math.min(C_REVIEW_MAX, (s[id] ?? 0) + 1);
  for (const id of found) {
    if (!(id in s) || missed.includes(id)) continue;
    s[id] -= 1;
    if (s[id] <= 0) delete s[id];
  }
  write(s, owner);
}
