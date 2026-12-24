/**
 * Pictogrammes de « Comment jouer » : dessinés au trait, dans la couleur du jeu, à la place des emojis et des signes typographiques
 * (leur dessin changeait d'un appareil à l'autre). Décoratifs : la phrase à côté dit tout.
 */
const PICS = {
  oeil: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  main: 'M9 12.5V5a1.6 1.6 0 0 1 3.2 0v6l5.3 1.2a2.4 2.4 0 0 1 1.8 2.8l-.8 3.8a2.7 2.7 0 0 1-2.6 2.2h-4a3 3 0 0 1-2.3-1.1L5.3 14.800a1.500 1.5 0 0 1 2.3-1.900Z',
  coeur: 'M12 20S3.500 15 3.5 8.900A4.500 4.5 0 0 1 12 6.800a4.500 4.5 0 0 1 8.5 2.100C20.500 15 12 20 12 20Z',
  ampoule: 'M9.500 18h5M10.500 21h3M8.500 14.500A6 6 0 1 1 15.5 14.500c-.7.6-1 1.2-1 2h-5c0-.8-.3-1.4-1-2Z',
  eclair: 'M13 2.5 5 13.500h6l-1 8 8-11h-6Z',
  cible: 'M12 20.500a8.500 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17ZM12 15.500a3.500 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM12 12h.01',
  onde: 'M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.200 2.200M16.200 16.200l2.200 2.200M18.400 5.600l-2.2 2.200M7.800 16.200l-2.2 2.2',
  grille: 'M4 4h16v16H4ZM4 9.300h16M4 14.700h16M9.300 4v16M14.700 4v16',
  pli: 'M4 5h16v14H4ZM12 5v14M15 9.500l2.500 2.5-2.5 2.5',
  axe: 'M12 3v2.500M12 8.500V11M12 14v2.500M12 19.500V21M8 7l-4 5 4 5M16 7l4 5-4 5',
  miroir: 'M12 3v18M9 7 4 12l5 5ZM15 7l5 5-5 5Z',
  valider: 'M4.500 12.5 10 18 19.5 6.5',
} as const;

export type HowPicId = keyof typeof PICS;

export function HowPic({ id }: { id: HowPicId }) {
  return (
    <span className="howto-pic" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" focusable="false">
        <path d={PICS[id]} />
      </svg>
    </span>
  );
}
