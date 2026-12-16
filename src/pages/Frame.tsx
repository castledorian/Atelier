import type { ReactNode } from 'react';

/**
 * Deux habillages, choisis par page (attribut `data-theme` sur le bureau, voir styles/pro.css) :
 *  - « pro » : accueil, connexion, espaces enseignant et administration, pages d'information. Sobre, net, très lisible.
 *  - « cahier » : l'univers des jeux (papier, encre, machine à écrire), la grotte et « Ma goutte ».
 */
export type Theme = 'pro' | 'cahier';

/**
 * Cadre commun des pages hors jeu (accueil, connexion, espace école) : la même feuille sur le même bureau.
 * `wide` : page de données (espace enseignant, administration) — la feuille s'élargit sur les grands écrans,
 * pour que les tableaux tiennent sans défilement horizontal.
 * `dark` : la grotte, où la feuille devient sombre.
 * `scene` : l'accueil, où il n'y a plus de feuille mais un bureau de classe : les cahiers sont posés sur un sous-main.
 * `theme` : habillage ; par défaut « pro », sauf la grotte (« cahier »).
 * `tool` : outil de travail (espace enseignant, administration) : papier uni, seule la marge rouge reste, texte sans empattement
 * (voir styles/refonte.css). Le cahier réglé reste pour les pages vues par les élèves et le public.
 */
export function Frame({
  children,
  wide = false,
  fill = false,
  dark = false,
  scene = false,
  tool = false,
  theme,
  jeu,
}: {
  children: ReactNode;
  wide?: boolean;
  fill?: boolean;
  dark?: boolean;
  scene?: boolean;
  tool?: boolean;
  theme?: Theme;
  /** jeu auquel appartient la page (couleur des boutons) */
  jeu?: string;
}) {
  const look: Theme = theme ?? (dark ? 'cahier' : 'pro');
  if (scene) {
    return (
      <div className="desk desk-scene" data-theme={look}>
        <main className="scene">
          <div className="scene-in">{children}</div>
        </main>
      </div>
    );
  }
  return (
    <div className="desk" data-theme={look} data-look={tool ? 'outil' : undefined} data-jeu={jeu} data-plein={jeu ? undefined : ''}>
      <main className={`sheet${wide ? ' sheet-wide' : ''}${dark ? ' sheet-cave' : ''}`}>
        <div className="page">
          <div className={`page-in${wide ? ' page-wide' : ''}${fill ? ' page-fill' : ''}`}>{children}</div>
        </div>
      </main>
    </div>
  );
}

export function Notice({ kind = 'info', children }: { kind?: 'info' | 'error' | 'ok'; children: ReactNode }) {
  return (
    <p className={`notice notice-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      {children}
    </p>
  );
}
