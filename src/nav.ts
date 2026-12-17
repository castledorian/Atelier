import type { InfoView } from './pages/Info';

/**
 * Navigation entre les écrans du site (accueil, jeux, pages d'information, espaces connectés).
 * Tout est pur (aucun accès au navigateur) pour pouvoir être testé : Shell.tsx s'en sert pour
 *  - l'historique du navigateur : un écran = une entrée, donc « Retour » (navigateur, geste d'Android) revient à l'écran précédent ;
 *  - le titre de l'onglet, propre à chaque écran (les personnes qui ont plusieurs onglets ouverts, ou un lecteur d'écran, s'y repèrent) ;
 *  - la garde des écrans réservés (on ne revient pas, par l'historique, dans l'espace d'un compte déconnecté).
 */

export type GameView = 'typing' | 'math' | 'memory' | 'spelling' | 'lexique' | 'facteur' | 'pliage' | 'carte' | 'horloge' | 'robot';
export type View = 'home' | 'login' | 'dashboard' | 'admin' | 'cave' | 'goutte' | InfoView | 'sessions' | GameView;

export const GAME_VIEWS: readonly GameView[] = ['typing', 'math', 'memory', 'spelling', 'lexique', 'facteur', 'pliage', 'carte', 'horloge', 'robot'];
export const isGameView = (v: View): v is GameView => (GAME_VIEWS as readonly string[]).includes(v);

export const HOME_TITLE = 'Atelier — jeux pour apprendre';

/** Titre de l'onglet pour chaque écran (le titre de l'écran d'abord, puis le nom du site). */
export const VIEW_TITLE: Record<View, string> = {
  home: HOME_TITLE,
  login: 'Connexion — Atelier',
  dashboard: 'Espace enseignant — Atelier',
  admin: 'Administration — Atelier',
  cave: 'La grotte — Atelier',
  goutte: 'Ma goutte — Atelier',
  news: 'Nouveautés — Atelier',
  about: 'À propos — Atelier',
  a11y: 'Accessibilité — Atelier',
  privacy: 'Confidentialité — Atelier',
  credits: 'Crédits — Atelier',
  contact: 'Contact — Atelier',
  sessions: 'Séances de classe — Atelier',
  typing: 'Frappe ! — Atelier',
  math: 'Course à l’encre — Atelier',
  memory: 'Mémoire d’encre — Atelier',
  spelling: 'Chasse aux fautes — Atelier',
  lexique: 'Mots en orbite — Atelier',
  facteur: 'Le facteur — Atelier',
  pliage: 'Pliage — Atelier',
  carte: 'Le cartographe — Atelier',
  horloge: 'L’Horloge — Atelier',
  robot: 'Le robot — Atelier',
};

export const viewTitle = (v: View): string => VIEW_TITLE[v];

/** Ce que le site écrit dans l'historique du navigateur pour chaque écran. */
export interface NavState {
  atelier: true;
  view: View;
}

/** L'écran noté dans une entrée d'historique, ou null si l'entrée n'est pas de nous (ou illisible). */
export function readNavState(state: unknown): View | null {
  if (typeof state !== 'object' || state === null) return null;
  const s = state as { atelier?: unknown; view?: unknown };
  if (s.atelier !== true || typeof s.view !== 'string') return null;
  return Object.prototype.hasOwnProperty.call(VIEW_TITLE, s.view) ? (s.view as View) : null;
}

export type HistoryStep = 'replace' | 'push' | 'none';

/**
 * Que faire de l'historique quand l'écran affiché devient `view` ?
 *  - au premier affichage : on marque l'entrée de départ (replace), sans en ajouter une seconde, sinon « Retour » depuis l'accueil
 *    ne quitterait le site qu'au deuxième geste ;
 *  - si l'entrée courante note déjà cet écran (on y est arrivé par « Retour » ou « Avancer ») : rien ;
 *  - sinon : nouvelle entrée (push).
 */
export function historyStep(first: boolean, state: unknown, view: View): HistoryStep {
  if (first) return 'replace';
  return readNavState(state) === view ? 'none' : 'push';
}

export interface Who {
  teacher: boolean;
  student: boolean;
  admin: boolean;
}

/** Écran réellement permis : un écran réservé redevient l'accueil si le compte n'est plus là (mêmes règles que Shell.tsx). */
export function allowedView(view: View, who: Who): View {
  switch (view) {
    case 'dashboard':
      return who.teacher ? view : 'home';
    case 'admin':
      return who.teacher && who.admin ? view : 'home';
    case 'sessions':
      return who.student ? view : 'home';
    case 'goutte':
      return who.student && !who.teacher ? view : 'home';
    case 'cave':
      return who.student || who.teacher ? view : 'home';
    default:
      return view;
  }
}
