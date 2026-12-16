/**
 * Animations et transitions : un seul endroit qui décide.
 * Le réglage « Animations » de l'appareil (clé des réglages, champ `motion`) fait foi ; sans choix enregistré, on suit le système
 * (prefers-reduced-motion). Les règles CSS `@media (prefers-reduced-motion)` restent actives en plus, par prudence.
 */

const SETTINGS_KEY = 'frappe.settings.v1';

/** L'appareil demande-t-il moins d'animations ? */
export function osReducedMotion(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/** Choix enregistré (true = animations actives), ou null s'il n'y en a pas encore. */
export function savedMotion(): boolean | null {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    const v = raw ? (JSON.parse(raw) as { motion?: unknown }).motion : undefined;
    return typeof v === 'boolean' ? v : null;
  } catch {
    return null;
  }
}

/** Les animations et transitions de page sont-elles actives ? */
export const motionOn = (): boolean => savedMotion() ?? !osReducedMotion();

/** Faut-il réduire le mouvement (transition d'encre, secousses, confettis, défilement doux) ? */
export const motionReduced = (): boolean => !motionOn();

/** Pose l'état sur la page : les feuilles de style coupent alors transitions et animations décoratives. */
export function applyMotion(on: boolean = motionOn()): void {
  if (typeof document !== 'undefined') document.documentElement.dataset.motion = on ? 'on' : 'off';
}
