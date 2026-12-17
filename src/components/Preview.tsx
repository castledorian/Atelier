import type { SfxName } from '../game/audio';

/** Petit « i » : ouvre l'extrait animé d'un jeu (fenêtre d'aperçu, voir PreviewWindow). */
/** `small` : version discrète (accueil) — 28 px visibles, zone tactile de 44 px. */
export function InfoButton({ onClick, label = 'Voir un extrait du jeu', small = false }: { onClick: () => void; label?: string; small?: boolean }) {
  return (
    <button type="button" className={small ? 'info-btn info-btn-sm' : 'info-btn'} onClick={onClick} aria-label={label} title={label}>
      <span aria-hidden="true">i</span>
    </button>
  );
}

export type PreviewGame = 'typing' | 'math' | 'memory' | 'spelling' | 'lexique' | 'facteur' | 'pliage' | 'carte' | 'horloge' | 'robot';

export interface PreviewStep {
  /** titre court, en gras */
  title: string;
  /** une ou deux phrases */
  text: string;
  /** un exemple concret, court */
  example: string;
  /** petit son joué quand l'élève arrive sur cette étape */
  sound: SfxName;
}

export interface PreviewInfo {
  title: string;
  /** à quoi sert le jeu, en une phrase */
  goal: string;
  steps: PreviewStep[];
}

/** Textes des extraits, jeu par jeu : une idée par étape, en phrases courtes. */
export const PREVIEWS: Record<PreviewGame, PreviewInfo> = {
  typing: {
    title: 'Frappe !',
    goal: 'Tape les mots pour faire éclater les taches avant qu’elles n’atteignent la marge.',
    steps: [
      { title: 'Les taches tombent', text: 'Chaque tache d’encre porte un mot. Elle descend vers le bas de la page.', example: 'Une tache avec le mot « lune » descend vers la marge.', sound: 'spawn' },
      { title: 'Tape le mot', text: 'Écris-le lettre après lettre au clavier : la tache éclate quand le mot est fini.', example: 'Pour « lune », tape l, puis u, puis n, puis e.', sound: 'key' },
      { title: 'Protège la marge', text: 'Si une tache touche la marge en bas, tu perds une vie. Garde-les le plus longtemps possible !', example: 'Une tache atteint la marge : ♥ en moins.', sound: 'breach' },
      { title: 'Sans faute, plus de points', text: 'Enchaîne les lettres sans te tromper : ton combo monte et chaque mot rapporte davantage.', example: 'lune ✓ pomme ✓ arbre ✓ : ton combo monte à 3.', sound: 'mult' },
    ],
  },
  math: {
    title: 'Course à l’encre',
    goal: 'Choisis la bonne réponse avant qu’elle ne tombe, et fais reculer l’encre.',
    steps: [
      { title: 'Un calcul', text: 'Le calcul s’affiche en haut de la page.', example: '7 × 8 = ?', sound: 'ready' },
      { title: 'Trois réponses', text: 'Trois étiquettes descendent. La plume se place sous celle que tu choisis.', example: '54 · 56 · 63 : tu places la plume sous 56.', sound: 'select' },
      { title: 'Valide', text: 'Bonne réponse : l’encre recule. Mauvaise réponse, ou trop lent : elle monte.', example: '56 ✓ l’encre recule. 63 ✗ l’encre monte.', sound: 'correct' },
      { title: 'Au clavier', text: 'Flèches ← → pour choisir une colonne, Entrée pour valider. Les touches 1, 2 et 3 marchent aussi.', example: 'Touche 2 : la plume va sous la réponse du milieu.', sound: 'key' },
    ],
  },
  memory: {
    title: 'Mémoire d’encre',
    goal: 'Retiens l’ordre dans lequel les taches s’allument, puis refais-le.',
    steps: [
      { title: 'Regarde', text: 'Les taches s’allument une à une. Retiens bien leur ordre.', example: 'Les taches 2, puis 5, puis 1 s’allument.', sound: 'n2' },
      { title: 'Refais la suite', text: 'Quand c’est fini, touche les cases dans le même ordre.', example: 'Tu touches 2, puis 5, puis 1.', sound: 'select' },
      { title: 'La suite s’allonge', text: 'À chaque réussite, il y a une tache de plus à retenir. Jusqu’où iras-tu ?', example: 'Suite de 3 réussie : la suivante en compte 4.', sound: 'mult' },
      { title: 'Deux jeux', text: 'Dans « Les Cases », les taches apparaissent un instant : il faut retrouver leurs places.', example: 'La Suite : l’ordre compte. Les Cases : seule la place compte.', sound: 'ding' },
    ],
  },
  lexique: {
    title: 'Mots en orbite',
    goal: 'Trouve le mot qui répond à la consigne avant que l’encre n’atteigne le centre.',
    steps: [
      { title: 'Un mot et une consigne', text: 'Au centre, un mot et une consigne : même sens, contraire ou même famille de mots.', example: 'MAISON · « même sens que ».', sound: 'ready' },
      { title: 'Les mots arrivent', text: 'Des taches d’encre portant chacune un mot avancent vers le centre, de toutes les directions.', example: 'logis · jardin · toit · maison : lequel a le même sens ?', sound: 'spawn' },
      { title: 'Touche le bon mot', text: 'Touche la tache dont le mot répond à la consigne.', example: '« logis » a le même sens que « maison » : tu le touches.', sound: 'select' },
      { title: 'Onde de choc', text: 'Une bonne réponse fait éclater les taches et montre comment le mot est construit. Trois de suite : la série monte.', example: 'en- + terr + -er : préfixe, racine, suffixe.', sound: 'mult' },
    ],
  },
  facteur: {
    title: 'Le facteur',
    goal: 'Lis les mots et range chaque colis dans la bonne boîte aux lettres.',
    steps: [
      { title: 'Un colis arrive', text: 'Un colis avance doucement sur le tapis. Regarde son image.', example: 'Le colis montre une vache.', sound: 'spawn' },
      { title: 'Lis les trois mots', text: 'Chaque boîte porte un mot. Les lettres grises ne se prononcent pas.', example: 'vélo · vache · vis : le « e » de vache est gris.', sound: 'select' },
      { title: 'Pas grave si tu te trompes', text: 'La boîte se grise. Le colis reviendra un peu plus tard.', example: 'Tu touches « vélo » : la boîte se grise.', sound: 'error' },
      { title: 'La bonne boîte', text: 'Le colis part dans la boîte et le mot est lu à voix haute.', example: '« vache » ✓ le colis est rangé.', sound: 'correct' },
    ],
  },
  carte: {
    title: 'Le cartographe',
    goal: 'Un lieu est demandé : pose ta goutte d’encre au bon endroit de la carte, le plus juste et le plus vite possible.',
    steps: [
      { title: 'Un lieu s’affiche', text: 'En haut de l’écran, un nom apparaît : une ville, une mer, un fleuve, un pays…', example: 'VILLE · Lyon', sound: 'spawn' },
      { title: 'Vise sur la carte', text: 'Touche la carte à cet endroit. Au clavier, les flèches déplacent le viseur et Entrée pose l’encre.', example: 'Lyon est au bord du Rhône, à l’est de la France.', sound: 'select' },
      { title: 'Dans le mille !', text: 'Plus tu es près et rapide, plus tu gagnes. Trois bonnes réponses d’affilée font monter la série.', example: 'Dans le mille ! +140', sound: 'correct' },
      { title: 'Raté ? La carte t’aide', text: 'Le bon endroit s’allume, avec la distance et la direction. Le lieu reviendra un peu plus tard.', example: 'Lyon : 180 km plus vers le sud-est', sound: 'error' },
    ],
  },
  horloge: {
    title: 'L’Horloge',
    goal: 'Lis l’heure sur l’horloge, place les aiguilles pour une heure donnée, puis calcule le temps écoulé.',
    steps: [
      { title: 'Deux aiguilles', text: 'La petite aiguille montre l’heure. La grande aiguille montre les minutes : chaque chiffre vaut 5 minutes.', example: 'Petite aiguille sur le 3, grande sur le 6 : trois heures et demie.', sound: 'select' },
      { title: 'Lis l’heure', text: 'Trois heures sont proposées, écrites en chiffres et en lettres. Touche celle que montre l’horloge.', example: '3 h 30 · trois heures et demie', sound: 'correct' },
      { title: 'Place les aiguilles', text: 'Une heure est donnée : avance les aiguilles avec les boutons + et −, puis valide.', example: '7 h 15 : la petite aiguille vers le 7, la grande sur le 3.', sound: 'select' },
      { title: 'Une erreur t’apprend', text: 'L’horloge juste s’affiche avec ce qu’il faut regarder. Tu peux reprendre juste après.', example: 'Les aiguilles sont échangées : la petite donne l’heure.', sound: 'error' },
      { title: 'Les durées', text: 'À la dernière étape, on calcule le temps écoulé entre deux heures, en trois sauts : jusqu’à l’heure pile, les heures, les minutes.', example: 'De 8 h 45 à 12 h 30 : 15 min, 3 h, 30 min : 3 h 45 min.', sound: 'ding' },
    ],
  },
  robot: {
    title: 'Le robot',
    goal: 'Écris le programme qui mène le robot jusqu’à l’étoile, sans toucher un mur, puis regarde-le l’exécuter.',
    steps: [
      { title: 'Le robot et son arrivée', text: 'Le robot regarde dans une direction. Il doit s’arrêter sur l’étoile. Les murs sont des cases d’encre.', example: 'Le robot regarde vers le haut, l’étoile est deux cases plus haut.', sound: 'select' },
      { title: 'Compose le programme', text: 'Touche les cartes : avancer d’une case, tourner à gauche, tourner à droite. Gauche et droite sont celles du robot.', example: 'Avancer, avancer, tourner à droite, avancer.', sound: 'select' },
      { title: 'Lance et regarde', text: 'Le robot exécute les cartes une par une ; la carte en cours s’éclaire.', example: 'Il s’arrête sur l’étoile : bravo !', sound: 'correct' },
      { title: 'Raté ? Corrige', text: 'On voit où le robot s’est arrêté. Retire ou change une carte, puis relance. Après plusieurs essais, un chemin possible est joué.', example: 'Il a heurté un mur : sa droite n’est pas celle de l’écran.', sound: 'error' },
      { title: 'Les boucles', text: 'Aux étapes avancées, une carte « Répéter » refait plusieurs fois les mêmes ordres : moins de cartes pour le même chemin.', example: 'Répéter 3 fois : avancer, tourner à droite, avancer, tourner à gauche.', sound: 'ding' },
    ],
  },
  pliage: {
    title: 'Pliage',
    goal: 'Plie la feuille dans ta tête : où sera l’encre, quelle ligne plie la figure, comment finir le dessin ?',
    steps: [
      { title: 'La feuille se plie', text: 'La feuille quadrillée se plie en deux, une fois ou plusieurs fois, parfois avec un quart de tour.', example: 'On rabat la gauche sur la droite, puis le haut sur le bas.', sound: 'page' },
      { title: 'L’encre traverse', text: 'Une tache d’encre tombe sur la feuille pliée : elle traverse toutes les épaisseurs de papier.', example: 'Après deux plis, il y a 4 épaisseurs : donc 4 taches une fois dépliée.', sound: 'spawn' },
      { title: 'Où sont les taches ?', text: 'Déplie la feuille dans ta tête, puis touche les cases où l’encre apparaîtra. Les plis tracés t’aident.', example: 'Une tache dans le coin : ses symétriques par les plis ont de l’encre aussi.', sound: 'select' },
      { title: 'Le bon pli', text: 'Dans « Le bon pli », trouve la ligne qui plie la figure en deux moitiés qui se recouvrent exactement.', example: 'Un cœur se plie sur sa ligne du milieu, pas sur une diagonale.', sound: 'correct' },
      { title: 'Le miroir', text: 'Dans « Le miroir », la moitié d’une figure est dessinée : dessine l’autre moitié, comme dans un miroir.', example: 'La moitié gauche est faite : tu dessines la droite.', sound: 'ding' },
    ],
  },
  spelling: {
    title: 'Chasse aux fautes',
    goal: 'Les créatures d’encre ont semé des fautes : trouve-les et corrige-les, sans perdre toutes tes vies.',
    steps: [
      { title: 'Une créature écrit', text: 'Une créature d’encre apparaît et écrit sa phrase. Une faute s’y cache.', example: '« Les enfants joue dehors. »', sound: 'scribble' },
      { title: 'Touche le mot fautif', text: 'Touche le mot mal écrit. Attention : un mot juste touché par erreur, et la créature attaque.', example: 'Tu touches « joue » : c’est lui qui est fautif.', sound: 'select' },
      { title: 'Choisis la correction', text: 'Plusieurs écritures sont proposées. Une mauvaise réponse te coûte une vie.', example: 'joue · jouent · joues : « ils jouent », le verbe s’accorde avec « enfants ».', sound: 'select' },
      { title: 'La phrase est corrigée', text: 'La phrase est corrigée, et une astuce aide à retenir la règle.', example: '« Les enfants jouent dehors. »', sound: 'impact' },
    ],
  },
};
