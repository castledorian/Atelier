import type { GameId } from '../game/goutte/rules';

/**
 * Couleur de chaque jeu dans le système de design (attribut `data-jeu`, voir styles/v2/composants.css) :
 * le cahier de l'accueil, puis le menu, le jeu et les résultats prennent la même couleur d'accent.
 */
export const JEU_THEME: Record<GameId, string> = {
  typing: 'frappe',
  math: 'course',
  spelling: 'chasse',
  lexique: 'orbite',
  memory: 'memoire',
  pliage: 'pliage',
  carte: 'carte',
  facteur: 'facteur',
  horloge: 'horloge',
  robot: 'robot',
};

/** Présentation des jeux : utilisée par l'accueil (avant le choix de la classe) et par la page « À propos ». */

export const GAMES: Array<{ id: GameId; name: string; tag: string; grades: string; text: string; short: string; beta?: boolean }> = [
  { id: 'typing', name: 'Frappe !', short: 'Tape les mots avant qu’ils n’atteignent la marge.', tag: 'Clavier', grades: 'CE1 à CM2', text: 'Taper les mots avant qu’ils n’atteignent la marge : la précision d’abord, puis la vitesse. Des tampons récompensent les progrès.' },
  { id: 'math', name: 'Course à l’encre', short: 'Calcule vite et fuis la tache d’encre.', tag: 'Maths', grades: 'CP à CM2', text: 'Calcul mental selon le programme de la classe, page après page. Il faut viser la bonne réponse avant que l’encre ne rattrape la plume.' },
  { id: 'spelling', name: 'Chasse aux fautes', short: 'Trouve la faute dans la phrase, puis corrige-la.', tag: 'Orthographe', grades: 'CE1 à CM2', text: 'Une phrase contient une faute fréquente à cet âge (accords, homophones, lettres doubles…) : on la repère, puis on la corrige. Un rappel de la règle suit la partie.' },
  { id: 'memory', name: 'Mémoire d’encre', short: 'Retiens les taches qui s’allument.', tag: 'Mémoire', grades: 'CP à CM2', text: 'Retenir une suite de taches qui s’allument (La Suite) ou retrouver leurs places (Les Cases). La suite s’allonge page après page.' },
  { id: 'lexique', name: 'Mots en orbite', short: 'Relie le mot du centre à son synonyme, son contraire ou sa famille.', tag: 'Vocabulaire', grades: 'CE1 à CM2', text: 'Un mot au centre, des taches-mots autour : on touche celle qui répond à la consigne (même sens, contraire, même famille). Le rythme monte doucement.' },
  { id: 'pliage', name: 'Pliage', short: 'Plie la feuille dans ta tête : où sera l’encre ?', tag: 'Géométrie', beta: true, grades: 'CP à CM2', text: 'Une feuille se plie, une tache d’encre la traverse : où sera l’encre une fois dépliée ? Trois jeux : Plie, tamponne, déplie ; Le bon pli (axes de symétrie) ; Le miroir (compléter une figure).' },
  { id: 'carte', name: 'Le cartographe', short: 'Pose ta goutte d’encre au bon endroit de la carte.', tag: 'Géographie', beta: true, grades: 'CP à CM2', text: 'Un lieu est demandé (continent, mer, ville, fleuve, montagne, région, pays, capitale) : on le place sur la carte muette, le plus juste et le plus vite possible. Trois cartes : la France, l’Europe et le monde, selon la classe.' },
  { id: 'facteur', name: 'Le facteur', short: 'Range chaque colis dans la boîte qui porte son mot.', tag: 'Lecture', beta: true, grades: 'CP', text: 'Un colis avec une image avance sur le tapis : on le range dans la boîte aux lettres qui porte le bon mot. Quatre niveaux, qui suivent les sons vus en classe.' },
  { id: 'horloge', name: 'L’Horloge', short: 'Lis l’heure, place les aiguilles, calcule des durées.', tag: 'Maths', beta: true, grades: 'CP à CE2', text: 'Une horloge à aiguilles : on lit l’heure (3 choix), puis on place les aiguilles avec les boutons + et − pour une heure donnée. Cinq étapes, des heures entières aux durées : heures, demi-heures, quarts d’heure, minutes, puis le temps écoulé entre deux heures. Quand on se trompe, l’horloge juste s’affiche avec ce qu’il faut regarder.' },
  { id: 'robot', name: 'Le robot', short: 'Écris le programme qui mène le robot jusqu’à l’arrivée.', tag: 'Programmation', beta: true, grades: 'CP à CM2', text: 'Un robot dans un labyrinthe à carreaux : on lui donne des ordres (avancer, tourner à gauche, tourner à droite, puis répéter) et on le regarde les exécuter pour atteindre l’arrivée sans toucher un mur. Un essai raté montre où le robot s’est arrêté ; on corrige le programme et on relance. Au bout des essais, un chemin possible est joué. Du tout droit du CP aux boucles du cycle 3. Aucune limite de cartes : un programme plus court rapporte seulement un petit bonus.' },
];
