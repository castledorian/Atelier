import { MATH_FAMILIES, familyOfCalc } from './itemstats';
import { ruleInfo, rulesOf } from './encre/rules';

/**
 * « Erreur n°1 de la classe » : pour chaque jeu de calcul et d'orthographe, la famille qui pèse le plus dans les erreurs,
 * ce que les élèves répondent à la place, un exemple précis, et quoi faire en classe.
 * Les conseils sont écrits à la main (pas de calcul caché) ; les chiffres, eux, viennent des parties réellement jouées.
 */

export interface HelpText {
  /** pourquoi les élèves se trompent, en une phrase */
  why: string;
  /** gestes concrets, du plus simple au plus ambitieux (3 au plus) */
  steps: string[];
}

export const MATH_HELP: Record<string, HelpText> = {
  tables: {
    why: 'Les produits des tables de 6 à 9 ne sont pas encore automatisés : l’élève se trompe d’une rangée (7 × 8 = 54 au lieu de 56) ou recompte sur ses doigts.',
    steps: [
      'Trois minutes de rappel oral, tables mélangées, en demandant « comment l’as-tu trouvé ? ».',
      'Faire dire une stratégie d’appui plutôt que réciter : 9 × 7 = 10 × 7 − 7 ; 6 × 8 = 3 × 8 doublé.',
      'Rejouer la Course à l’encre en Apprenti : plusieurs courtes séances sur des jours différents valent mieux qu’une longue.',
    ],
  },
  'tables-envers': {
    why: 'L’élève sait que 7 × 8 = 56 mais ne fait pas le lien inverse (56 ÷ 7, ou 7 × ? = 56).',
    steps: [
      'Écrire la famille de quatre égalités au tableau : 7 × 8, 8 × 7, 56 ÷ 7, 56 ÷ 8.',
      'Poser la question « dans 56, combien de fois 7 ? » en s’appuyant sur la table connue.',
      'Faire inventer à chaque élève une famille d’égalités qu’un voisin complète.',
    ],
  },
  decalage: {
    why: 'La règle « on ajoute des zéros » masque l’idée de fond : chaque chiffre change de rang. Quand on divise, certains décalent dans le mauvais sens.',
    steps: [
      'Utiliser le tableau de numération : placer le nombre, puis le faire glisser d’un rang vers la gauche (× 10) ou la droite (÷ 10).',
      'Faire dire « chaque chiffre devient dix fois plus grand / plus petit ».',
      'Comparer × 10 et ÷ 10 sur le même nombre pour fixer le sens.',
    ],
  },
  'decalage-dec': {
    why: 'Avec un décimal, « ajouter un zéro » donne une réponse fausse (3,4 × 10 ≠ 3,40) : c’est le décalage des chiffres qu’il faut comprendre.',
    steps: [
      'Montrer que la virgule ne bouge pas : ce sont les chiffres qui changent de colonne dans le tableau de numération.',
      'Contre-exemple au tableau : 3,4 × 10 = 34, et non 3,40.',
      'Faire vérifier par un ordre de grandeur : 3,4 × 10 est proche de 30.',
    ],
  },
  dizaines: {
    why: 'Multiplier 3 × 40 oblige à gérer le zéro : on l’oublie ou on le rajoute au mauvais endroit.',
    steps: [
      'Calculer d’abord 3 × 4, puis « fois 10 », en disant « 3 fois 4 dizaines = 12 dizaines ».',
      'Écrire le calcul en deux temps au tableau avant de donner le résultat.',
      'Alterner dizaines et centaines pour que la règle ne devienne pas un truc.',
    ],
  },
  mul: {
    why: 'Les multiplications d’un grand nombre font surtout perdre une retenue ou un produit partiel.',
    steps: [
      'Décomposer : 23 × 4 = 20 × 4 + 3 × 4, en écrivant chaque produit.',
      'Faire estimer le résultat avant de calculer, pour repérer une réponse absurde.',
      'Demander d’expliquer où se place la retenue plutôt que de refaire le calcul.',
    ],
  },
  div: {
    why: 'La division est souvent vécue comme une suite de gestes appris par cœur, sans lien avec la multiplication.',
    steps: [
      'Reformuler : « 84 ÷ 4, combien de fois 4 dans 84 ? » puis vérifier par une multiplication.',
      'Partir de tables connues pour trouver le quotient par approches successives.',
      'Faire vérifier chaque quotient par produit + reste.',
    ],
  },
  add: {
    why: 'Dans les additions, la faute vient surtout d’une retenue oubliée ou de colonnes mal alignées.',
    steps: [
      'Poser en colonnes avec les unités sous les unités ; écrire la retenue au-dessus de la colonne suivante.',
      'Proposer aussi le calcul réfléchi : 48 + 27 = 48 + 20 + 7.',
      'Faire estimer le résultat à la dizaine avant de calculer.',
    ],
  },
  sub: {
    why: 'Dans les soustractions, on inverse souvent le plus grand et le plus petit chiffre d’une colonne, ou on oublie la retenue.',
    steps: [
      'Commencer par la différence « en avançant » : de 47 à 82, combien ?',
      'Vérifier chaque soustraction par l’addition inverse.',
      'Montrer la retenue sur du matériel ou sur la droite numérique.',
    ],
  },
  comp: {
    why: 'Les compléments (… + ? = …) demandent de passer par une dizaine, et l’élève cherche plutôt à soustraire.',
    steps: [
      'Passer par la dizaine ou la centaine : 58 + ? = 100, d’abord 2 pour arriver à 60, puis 40.',
      'Dessiner la droite numérique avec les « sauts ».',
      'Jouer au « complément à 100 » à l’oral en début de séance.',
    ],
  },
  double: {
    why: 'Les doubles et moitiés sont perdus quand le nombre n’est pas décomposé.',
    steps: [
      'Décomposer : double de 16 = 2 × 10 + 2 × 6.',
      'Relier moitié et partage équitable, puis moitié et double inverses.',
      'Faire un rituel court de doubles et moitiés.',
    ],
  },
  frac: {
    why: 'Les fractions sont mal comprises quand on ne les relie pas à une part de surface ou de bande.',
    steps: [
      'Dessiner une bande, la partager et colorier : montrer que 3/4 et 6/8 sont la même part.',
      'Pour deux fractions égales, multiplier haut et bas par le même nombre.',
      'Placer les fractions sur une droite graduée pour les comparer.',
    ],
  },
  'dec-add': {
    why: 'Pour additionner des décimaux, on aligne souvent les chiffres au lieu d’aligner les virgules.',
    steps: [
      'Poser en colonnes en alignant les virgules, en ajoutant des zéros si besoin.',
      'Faire estimer le résultat avant de calculer.',
      'Relier à la monnaie : 2,50 € + 0,75 €.',
    ],
  },
  'dec-autre': {
    why: 'Les calculs avec décimaux échouent surtout parce que la valeur de chaque chiffre après la virgule n’est pas claire.',
    steps: [
      'Revenir à la lecture : 3,4 c’est 3 unités et 4 dixièmes.',
      'Placer les nombres sur une droite graduée pour ressentir leur taille.',
      'Passer par des centimes, des cm et des mm pour donner du sens.',
    ],
  },
  autre: {
    why: 'Ces calculs sont variés : regardez l’exemple le plus raté pour trouver le point commun.',
    steps: [
      'Ouvrir la fiche des élèves concernés et regarder leurs réponses.',
      'Faire expliquer à voix haute une réponse fausse par l’élève lui-même.',
      'Rejouer la Course à l’encre en Apprenti pour retrouver confiance.',
    ],
  },
};

export const SPELLING_HELP: Record<string, HelpText> = {
  doublon: {
    why: 'Une lettre double est oubliée ou ajoutée : la forme du mot n’est pas encore mémorisée.',
    steps: [
      'Chercher un mot de la même famille qui fait entendre la lettre : « pomme / pommier ».',
      'Montrer d’abord la bonne forme ; si la faute est écrite au tableau, la barrer et la corriger aussitôt.',
      'Faire écrire de mémoire quelques mots à deux jours d’intervalle.',
    ],
  },
  jumeaux: {
    why: 'Deux mots qui sonnent pareil sont échangés (a / à, et / est, on / ont) : le sens n’est pas interrogé.',
    steps: [
      'Une paire à la fois, pas toute la liste : d’abord a / à.',
      'Appliquer le test de remplacement (« avait », « était ») et le dire à voix haute.',
      'Demander pourquoi : « tu as choisi ce mot parce que… ».',
    ],
  },
  accordeur: {
    why: 'L’accord est oublié parce que le mot qui commande n’est pas repéré (sujet, nom).',
    steps: [
      'Poser la question « qui fait l’action ? » et souligner le sujet.',
      'Relier avec une flèche le mot qui commande l’accord à celui qui change.',
      'Dicter des phrases courtes, un seul accord à vérifier à la fois.',
    ],
  },
  terminaisons: {
    why: 'Les fins en -é, -er, -ez, -ait se prononcent pareil : seul le test de remplacement permet de choisir.',
    steps: [
      'Remplacer par « vendre » ou « vendu » et dire quelle forme sonne juste.',
      'Une paire à la fois, comme -é / -er avant -ez.',
      'Faire souligner les verbes d’un texte court et justifier chaque terminaison.',
    ],
  },
};

export const HELP_FALLBACK: HelpText = {
  why: 'Ce type d’exercice est le plus raté de la classe.',
  steps: ['Faire expliquer à voix haute une réponse fausse par l’élève.', 'Reprendre un exemple au tableau avec toute la classe.', 'Rejouer le jeu en difficulté Apprenti.'],
};

export const helpFor = (game: 'math' | 'spelling', family: string): HelpText => (game === 'math' ? MATH_HELP : SPELLING_HELP)[family] ?? HELP_FALLBACK;

/** Ligne d'un type d'exercice ou d'un exercice précis, telle que la classe l'envoie. */
export interface ErrRow {
  game: string;
  kind: 'rule' | 'item';
  item: string;
  label: string;
  players: number;
  shown: number;
  wrong: number;
  err: number;
  picks: Record<string, number>;
}

export interface TopError {
  game: 'math' | 'spelling';
  family: string;
  label: string;
  /** part des erreurs du jeu, en % */
  share: number;
  wrong: number;
  shown: number;
  err: number;
  players: number;
  /** réponses les plus choisies à la place de la bonne */
  picks: Record<string, number>;
  /** exercice précis le plus raté de cette famille */
  example: { label: string; wrong: number; picks: Record<string, number> } | null;
  /** les exercices précis les plus ratés de cette famille (4 au plus), avec la mauvaise réponse choisie */
  misses: Array<{ label: string; wrong: number; picks: Record<string, number> }>;
  help: HelpText;
}

/** Il faut au moins ce nombre d'erreurs pour désigner une « erreur n°1 » : en dessous, ce serait du bruit. */
export const MIN_TOP_WRONG = 5;

/** Les exercices précis les plus ratés qui appartiennent à la famille (le calcul se reclasse par son écriture ; la phrase par son identifiant). */
export function missesOf(game: 'math' | 'spelling', family: string, rows: readonly ErrRow[], max = 4): TopError['misses'] {
  return rows
    .filter((r) => r.game === game && r.kind === 'item' && r.wrong >= 2)
    .filter((r) => (game === 'math' ? familyOfCalc(`${r.item} = ?`) === family : r.item.startsWith(`${family}-`)))
    .sort((a, b) => b.wrong - a.wrong || b.err - a.err)
    .slice(0, max)
    .map((r) => ({ label: r.label, wrong: r.wrong, picks: r.picks }));
}

/** La famille qui pèse le plus dans les erreurs d'un jeu, ou null s'il n'y a pas assez d'erreurs. */
export function topError(game: 'math' | 'spelling', rows: readonly ErrRow[]): TopError | null {
  const fam = rows.filter((r) => r.game === game && r.kind === 'rule' && r.wrong > 0);
  const total = fam.reduce((n, r) => n + r.wrong, 0);
  const top = [...fam].sort((a, b) => b.wrong - a.wrong || b.players - a.players)[0];
  if (!top || top.wrong < MIN_TOP_WRONG) return null;
  return {
    game,
    family: top.item,
    label: top.label,
    share: Math.round((100 * top.wrong) / total),
    wrong: top.wrong,
    shown: top.shown,
    err: top.err,
    players: top.players,
    picks: top.picks,
    example: missesOf(game, top.item, rows, 1)[0] ?? null,
    misses: missesOf(game, top.item, rows),
    help: helpFor(game, top.item),
  };
}

/** Premier geste conseillé pour une famille connue par son nom affiché (fiche d'un élève) ; null si le jeu n'est pas suivi ou le nom inconnu. */
export function firstStepByLabel(game: string, label: string): string | null {
  if (game === 'math') {
    const id = Object.entries(MATH_FAMILIES).find(([, l]) => l === label)?.[0];
    return id ? MATH_HELP[id]?.steps[0] ?? null : null;
  }
  if (game === 'spelling') {
    const id = rulesOf('orthographe').find((r) => ruleInfo(r).name === label);
    return id ? SPELLING_HELP[id]?.steps[0] ?? null : null;
  }
  return null;
}
