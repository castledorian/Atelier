import type { ReactNode } from 'react';
import { GoutteArt } from './GoutteArt';
import { defaultLook } from '../game/goutte/rules';

/**
 * Navigation principale de l'accueil : barre latérale marine sur ordinateur et tablette, barre fixe en bas sur téléphone.
 * Les mêmes boutons, deux mises en page (voir accueil.css). Chaque entrée mène à un écran qui existait déjà.
 */

export interface NavItem {
  id: string;
  label: string;
  icon: ReactNode;
  onClick: () => void;
  /** page affichée en ce moment */
  current?: boolean;
  /** pastille de nombre (séances à faire) */
  badge?: number | null;
  /** libellé abrégé pour la barre du bas (téléphone) */
  court?: string;
  /** présent dans la barre du bas sur téléphone (cinq au plus) */
  phone?: boolean;
}

const Ico = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {children}
  </svg>
);

export const ICONS = {
  accueil: (
    <Ico>
      <path d="M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6" />
    </Ico>
  ),
  jeux: (
    <Ico>
      <rect x="2.5" y="7" width="19" height="11" rx="5" />
      <path d="M7 10.5v4M5 12.5h4M15.5 11.5h.01M18 13.5h.01" />
    </Ico>
  ),
  seances: (
    <Ico>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4V3h6v1M9 10l1.6 1.6L14 8M9 16h6" />
    </Ico>
  ),
  goutte: (
    <Ico>
      <path d="M12 3s-6 6.5-6 11a6 6 0 0 0 12 0c0-4.5-6-11-6-11Z" />
    </Ico>
  ),
  grotte: (
    <Ico>
      <path d="M3 20c0-9 4-15 9-15s9 6 9 15M8 20c0-4 1.6-7 4-7s4 3 4 7" />
    </Ico>
  ),
  ecole: (
    <Ico>
      <path d="M2 9l10-5 10 5-10 5Z M6 11.5V16c0 1.5 3 3 6 3s6-1.5 6-3v-4.5M22 9v6" />
    </Ico>
  ),
  reglages: (
    <Ico>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1" />
    </Ico>
  ),
  code: (
    <Ico>
      <circle cx="8" cy="14" r="4" />
      <path d="M11 11l9-8M16 6l3 3M14 8l2 2" />
    </Ico>
  ),
  admin: (
    <Ico>
      <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6ZM9 12l2 2 4-4" />
    </Ico>
  ),
  son: (
    <Ico>
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5ZM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
    </Ico>
  ),
  muet: (
    <Ico>
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5ZM16 9.5l5 5M21 9.5l-5 5" />
    </Ico>
  ),
  aide: (
    <Ico>
      <circle cx="12" cy="12" r="9.5" />
      <path d="M9.2 9.3a3 3 0 1 1 4.4 2.6c-.9.5-1.6 1.1-1.6 2.1M12 17.2h.01" />
    </Ico>
  ),
};

export default function SideNav({ items, logo }: { items: NavItem[]; logo: string }) {
  return (
    <nav className="ac-nav" aria-label="Navigation principale">
      <div className="ac-nav__marque">
        <img className="ac-logo" src={logo} alt="" width={44} height={44} />
        <p className="ac-nom">Atelier</p>
      </div>
      <ul className="ac-nav__liste">
        {items.map((it) => (
          <li key={it.id} data-phone={it.phone ? 'yes' : 'no'}>
            <button type="button" className="ac-nav__lien" aria-current={it.current ? 'page' : undefined} onClick={it.onClick}>
              <span className="ac-nav__ico">{it.icon}</span>
              <span className="ac-nav__txt">
                {it.court ? (
                  <>
                    <span className="ac-long">{it.label}</span>
                    <span className="ac-court" aria-hidden="true">
                      {it.court}
                    </span>
                  </>
                ) : (
                  it.label
                )}
              </span>
              {it.badge ? (
                <span className="ac-nav__badge" aria-label={`${it.badge} à faire`}>
                  {it.badge}
                </span>
              ) : null}
            </button>
          </li>
        ))}
      </ul>
      <div className="ac-nav__mascotte" aria-hidden="true">
        <GoutteArt look={defaultLook()} stage={0} mood="happy" size={120} className="at-respire" />
        <p>Apprendre, c’est gagner&nbsp;!</p>
      </div>
    </nav>
  );
}
