import { useState } from 'react';
import type { ReactNode } from 'react';
import SideNav, { ICONS } from './SideNav';
import type { NavItem } from './SideNav';
import SoundPanel from './SoundPanel';
import type { InfoView } from '../pages/Info';

/**
 * Cadre commun des pages hors jeu : la barre latérale marine de l'accueil à gauche (barre fixe en bas sur téléphone), la page à droite, sur toute
 * la largeur. Le menu est le même partout : on change de page sans changer de pièce. Les jeux ont leur propre cadre (feuille) et n'en font pas partie.
 */

export type NavId = 'accueil' | 'seances' | 'goutte' | 'grotte' | 'ecole' | 'admin' | 'code' | 'aide';

export interface NavGo {
  home: () => void;
  sessions: () => void;
  goutte: () => void;
  cave: () => void;
  dashboard: () => void;
  admin?: () => void;
  login: () => void;
  info: (v: InfoView) => void;
}

export interface NavWho {
  student: boolean;
  teacher: boolean;
  online: boolean;
  goutteOn: boolean;
  caveOn: boolean;
}

/** Les entrées du menu pour la personne connectée. `current` : page affichée. `todo` : séances à faire (pastille). `reglages` : ouvre la fenêtre des réglages. */
export function navItems(who: NavWho, go: NavGo, current: NavId | null, reglages: () => void, todo: number | null = null): NavItem[] {
  const showGoutte = who.goutteOn && who.student && !who.teacher;
  const showCave = who.caveOn && (who.student || who.teacher);
  const connected = who.student || who.teacher;
  return [
    { id: 'accueil', label: 'Accueil', icon: ICONS.accueil, onClick: go.home, current: current === 'accueil', phone: true },
    ...(who.student ? [{ id: 'seances', label: 'Mes séances', icon: ICONS.seances, onClick: go.sessions, current: current === 'seances', badge: todo, phone: true }] : []),
    ...(showGoutte ? [{ id: 'goutte', label: 'Ma goutte', icon: ICONS.goutte, onClick: go.goutte, current: current === 'goutte', phone: true }] : []),
    ...(showCave ? [{ id: 'grotte', label: 'La grotte', icon: ICONS.grotte, onClick: go.cave, current: current === 'grotte', phone: !showGoutte && !(who.teacher && go.admin) }] : []),
    ...(who.teacher ? [{ id: 'ecole', label: 'Mon espace école', icon: ICONS.ecole, onClick: go.dashboard, current: current === 'ecole', phone: true }] : []),
    ...(who.teacher && go.admin ? [{ id: 'admin', label: 'Administration', court: 'Admin', icon: ICONS.admin, onClick: go.admin, current: current === 'admin', phone: true }] : []),
    ...(!connected && who.online ? [{ id: 'code', label: 'J’ai un code', icon: ICONS.code, onClick: go.login, current: current === 'code', phone: true }] : []),
    { id: 'son', label: 'Réglages', icon: ICONS.reglages, onClick: reglages, phone: true },
    { id: 'aide', label: 'Aide et contact', icon: ICONS.aide, onClick: () => go.info('contact'), current: current === 'aide', phone: !(who.teacher && go.admin) },
  ];
}

export default function AppLayout({ who, go, current, children }: { who: NavWho; go: NavGo; current: NavId | null; children: ReactNode }) {
  const [reglages, setReglages] = useState(false);
  const logo = `${import.meta.env.BASE_URL}favicon.svg`;
  return (
    <div className="ac-app ac-app--page" data-ds="eleve" data-theme="pro">
      <SideNav items={navItems(who, go, current, () => setReglages(true))} logo={logo} />
      <div className="ac-colonne">{children}</div>
      {reglages && <SoundPanel reading onClose={() => setReglages(false)} />}
    </div>
  );
}
