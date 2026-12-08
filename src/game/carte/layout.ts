/**
 * Calculs de mise en page du Cartographe, sans canvas : faciles à tester.
 */

/** Part de la hauteur disponible que la carte doit pouvoir occuper pour qu'on l'agrandisse au départ. */
const SPARE_MIN = 1.3;
/** Zoom de départ maximal : au-delà, on ne verrait plus assez de la carte pour s'y repérer. */
const START_MAX = 1.5;

/**
 * Zoom de départ. Sur un écran en hauteur (téléphone ou tablette en portrait), la carte, plus large que haute,
 * est limitée par la largeur et laisse une grande bande vide : on l'agrandit pour employer cette place.
 * Quand la carte remplit déjà la hauteur (ordinateur, paysage), le zoom de départ reste 1 (vue d'ensemble).
 *
 * @param vw largeur disponible, @param vh hauteur disponible (pixels),
 * @param mapW @param mapH taille de la carte en unités, @param zoomMax zoom maximal autorisé
 */
export function startZoom(vw: number, vh: number, mapW: number, mapH: number, zoomMax: number): number {
  if (!(vw > 0 && vh > 0 && mapW > 0 && mapH > 0)) return 1;
  const fit = Math.min(vw / mapW, vh / mapH);
  const spare = vh / (mapH * fit);
  if (spare < SPARE_MIN) return 1;
  return Math.max(1, Math.min(spare, START_MAX, zoomMax));
}

/** Rayon (en pixels) de la tache verte qui s'étale autour de l'appui quand la réponse est juste : `k` va de 0 à 1. */
export function glowRadius(k: number, ui: number): number {
  const t = Math.max(0, Math.min(1, k));
  const ease = 1 - (1 - t) ** 3;
  return 120 * ui * (0.35 + 0.65 * ease);
}
