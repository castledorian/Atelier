/**
 * Échelle de feedback commune : plus la série d'un élève monte (palier ×1 à ×6), plus une bonne réponse « sonne » fort.
 * Un même geste (réponse juste) donne ainsi la même sensation dans tous les jeux : l'éclaboussure grossit, le tremblement
 * s'appuie un peu plus, le son monte d'un cran, et à partir du palier ×3 une très brève pause d'impact souligne le coup.
 *
 * Règles :
 *  1. À ×1, rien ne change par rapport à avant (échelle 1, tremblement de base, son à sa hauteur d'origine, aucune pause).
 *  2. Les erreurs ne passent jamais par ici : elles gardent leur retour propre (bref, grave, sans moquerie).
 *  3. La récompense reste sobre : au plus ×1,9 sur les particules, un tremblement de 7 au plus (une erreur fait 12),
 *     une pause d'impact de 48 ms au plus (une erreur fait 90 ms), le son monte d'environ une quinte au plus.
 *  4. Les jeux appliquent leurs propres réglages (Secousses, Animations, Son) : ce module ne fait que dire « combien ».
 *
 * Fonctions pures : aucune dépendance au navigateur, donc testables.
 */

/** Palier maximal de la série (le même que dans scoring.ts). */
const TIER_MAX = 6;

export interface Juice {
  /** palier de série, de 1 à 6 */
  tier: number;
  /** facteur sur le nombre de particules (1 à ×6 → 1,9) */
  burst: number;
  /** amplitude du tremblement d'une bonne réponse, dans l'unité du jeu (3 à ×1 : la valeur historique) */
  shake: number;
  /** pause d'impact en secondes (0 jusqu'au palier ×2) */
  hitStop: number;
  /** facteur sur la vitesse de lecture du son (1 à ×1 ; environ 1,5 à ×6 : environ une quinte plus haut) */
  pitch: number;
  /** facteur sur la force du tremblement des jeux en HTML (1 à ×1) */
  amp: number;
}

const clampTier = (mult: number): number => {
  const m = Number.isFinite(mult) ? Math.round(mult) : 1;
  return m < 1 ? 1 : m > TIER_MAX ? TIER_MAX : m;
};

/** Ce qu'une bonne réponse doit produire au palier `mult`. */
export function juiceFor(mult: number): Juice {
  const tier = clampTier(mult);
  const up = tier - 1;
  return {
    tier,
    burst: 1 + 0.18 * up,
    shake: 3 + 0.8 * up,
    hitStop: tier >= 3 ? 0.012 * (tier - 2) : 0,
    // 1,5 demi-ton par palier : ×6 = 7,5 demi-tons plus haut (une quinte), jamais strident
    pitch: Math.pow(2, (1.5 * up) / 12),
    amp: 1 + 0.25 * up,
  };
}

/** Un nombre de particules prévu à ×1, adapté au palier (au moins 1). */
export const scaledCount = (n: number, mult: number): number => Math.max(1, Math.round(n * juiceFor(mult).burst));
