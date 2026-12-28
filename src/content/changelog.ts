/**
 * Historique des versions affiché dans la page « Nouveautés ».
 * Pour publier une nouveauté : ajouter une entrée EN TÊTE de RELEASES (la plus récente d'abord).
 * Le numéro de la première entrée devient le numéro de version affiché en bas de chaque page.
 */

export type ChangeKind = 'new' | 'better' | 'fix';

export interface Release {
  version: string;
  /** date lisible, ex. « 17 novembre 2026 » */
  date: string;
  /** date ISO (AAAA-MM-JJ), pour le classement et la balise <time> */
  iso: string;
  title: string;
  changes: Array<{ kind: ChangeKind; text: string }>;
}

export const KIND_LABEL: Record<ChangeKind, string> = {
  new: 'Nouveau',
  better: 'Amélioré',
  fix: 'Corrigé',
};

export const RELEASES: Release[] = [
  {
    version: '1.116',
    date: '28 décembre 2026',
    iso: '2026-12-28',
    title: 'Le cartographe : des cartes plus justes et plus belles',
    changes: [
      { kind: 'fix', text: "Les distances et les directions sont maintenant réelles, surtout sur la carte du monde." },
      { kind: 'fix', text: "La Crimée est bien en Ukraine et l'océan Pacifique n'a plus de trou." },
      { kind: 'better', text: "Après une erreur, un petit repère aide à retrouver le lieu, et Mon atlas devient un carnet." },
      { kind: 'better', text: "Nouveau dessin des mers, des montagnes et de l'équateur." },
    ],
  },
  {
    version: '1.115',
    date: '25 décembre 2026',
    iso: '2026-12-25',
    title: 'Fins de partie harmonisées et réactions de jeu',
    changes: [
      { kind: 'better', text: "Fin de partie : titre centré, étoiles qui arrivent une à une et grand score qui monte. Course, Mémoire, Mots en orbite, Chasse aux fautes et Cartographe ont le même score animé." },
      { kind: 'new', text: "Le facteur : un cachet « Posté » tombe sur la bonne boîte." },
      { kind: 'new', text: "Pliage : la feuille se rouvre comme une vraie page. Le robot : son chemin réussi se dessine en doré. L'Horloge : deux ondes, comme une sonnerie, à chaque bonne réponse." },
    ],
  },
  {
    version: '1.114',
    date: '25 décembre 2026',
    iso: '2026-12-25',
    title: 'Fin de partie : tes meilleures parties, ton record à battre, et R pour rejouer',
    changes: [
      { kind: 'new', text: "Le facteur, Pliage, L'Horloge et Le robot : à la fin, les cinq meilleures parties du niveau sur cet appareil, avec la tienne surlignée (sans prénom)." },
      { kind: 'new', text: "Les mêmes jeux disent combien de points il manquait pour battre ton record, et le fêtent d'une gerbe d'encre quand c'est fait." },
      { kind: 'new', text: "La touche R relance une partie depuis l'écran de fin (sauf dans Frappe !, où R est une lettre à taper)." },
    ],
  },
  {
    version: '1.113',
    date: '24 décembre 2026',
    iso: '2026-12-24',
    title: 'Menus de jeu : fini le flash sur téléphone',
    changes: [
      { kind: 'fix', text: 'Dans le menu d’un jeu, ouvrir « Comment jouer », « Scores », « Mes progrès » ou « Réglages » (puis revenir) ne laisse plus voir le jeu derrière le temps d’un éclair.' },
    ],
  },
  {
    version: '1.112',
    date: '24 décembre 2026',
    iso: '2026-12-24',
    title: 'Audit complet : menus de jeu en grand, thème sombre fiable, dernières pages alignées',
    changes: [
      { kind: 'better', text: 'Menus des dix jeux redessinés : un volet à la couleur du jeu, les choix à côté, « Jouer » toujours visible. Sur téléphone, le menu occupe tout l’écran et n’est plus jamais rapetissé.' },
      { kind: 'better', text: '« Comment jouer » : des pictogrammes dessinés remplacent les emojis, qui changeaient d’un appareil à l’autre.' },
      { kind: 'better', text: 'Connexion, « Ma goutte », « Mes séances », Nouveautés et fins de partie : mêmes cartes, mêmes jauges et mêmes ombres que le reste du site.' },
      { kind: 'fix', text: 'Thème sombre : onglets et boutons de la connexion redevenus lisibles, étiquettes et échelle du Cartographe, points de vitesse et yeux de l’encre dans la Course, mention « Bêta ».' },
      { kind: 'fix', text: 'Téléphone : plus de bande claire au-dessus de la barre du bas, bouton « Accueil » à sa taille normale, avancement de l’Horloge visible.' },
      { kind: 'fix', text: 'Course à l’encre : flèches et « Valider » bien centrés. Chasse aux fautes : l’aide de la première phrase ne cache plus la suite du texte.' },
      { kind: 'better', text: 'Espace enseignant : le site vous vouvoie partout, « Se déconnecter » n’est plus le bouton le plus voyant, et les tableaux larges défilent aussi au clavier.' },
    ],
  },
  {
    version: '1.111',
    date: '18 décembre 2026',
    iso: '2026-12-18',
    title: 'Accueil plus accessible, jeux visibles dès l’ouverture sur téléphone',
    changes: [
      { kind: 'better', text: "Accueil sur téléphone : l'illustration décorative s'efface et la carte « Ma goutte » se raccourcit, si bien que les premiers jeux apparaissent dès l'ouverture, sans faire défiler." },
      { kind: 'new', text: "Nouveau lien « Aller au contenu » : premier élément atteint avec la touche Tab, il mène directement au contenu de la page (utile au clavier et au lecteur d'écran)." },
      { kind: 'better', text: "Accessibilité : le nom de chaque jeu est un titre de niveau 3 dans la liste de l'accueil, ce qui permet aux lecteurs d'écran de passer d'un jeu à l'autre par les titres." },
      { kind: 'better', text: "Coulisses : échelle commune pour les coins et la taille du texte (368 réglages migrés sans changement d'apparence), points de rupture rapprochés (23 à 20) et un test qui empêche le désordre de revenir." },
    ],
  },
  {
    version: '1.110',
    date: '18 décembre 2026',
    iso: '2026-12-18',
    title: 'Plus de boucles au robot ; l’horloge et les boîtes prennent vie',
    changes: [
      { kind: 'better', text: 'Le facteur : la boîte qui reçoit le colis rebondit, et les boîtes se balancent à peine au repos. Pliage : le plateau s’illumine à la réussite. L’Horloge : l’horloge se balance comme un tic-tac à chaque bonne réponse.' },
      { kind: 'better', text: 'L’Horloge, durées : après la réponse, l’aiguille de l’horloge de départ tourne jusqu’à l’arrivée et un compteur « Écoulé » suit ; l’horloge d’arrivée « tamponne » quand elle est rejointe.' },
      { kind: 'better', text: 'Le robot : l’étoile respire doucement et le robot saute de joie quand il arrive.' },
      { kind: 'fix', text: 'Le robot : la carte « Répéter » et les boucles disparaissent. Les étapes 4 et 5 deviennent « Grand labyrinthe » (6 × 6) et « Grand défi » (7 × 7), avec plus de murs et de virages.' },
      { kind: 'fix', text: 'Le robot : le plateau est rogné aux coins arrondis du cadre, plus de coin carré qui dépasse derrière.' },
    ],
  },
  {
    version: '1.109',
    date: '17 décembre 2026',
    iso: '2026-12-17',
    title: 'Menu pause et options de jeu : même style que les Réglages',
    changes: [
      { kind: 'better', text: 'Le menu pause de tous les jeux reprend le panneau des Réglages : en-tête marine à filet doré, « Reprendre » en grand, puis des interrupteurs à goutte pour le son, les secousses, la lecture confortable et les animations.' },
      { kind: 'better', text: 'Les anciennes cases à « x » et les boutons qui changeaient de valeur à chaque clic (thème, taille du texte) laissent place à de vrais interrupteurs ; « Tous les réglages » ouvre le panneau complet (volumes, thème, taille du texte).' },
      { kind: 'better', text: 'Les réglages des menus de jeu utilisent les mêmes interrupteurs, et la disposition des touches (AZERTY ou QWERTY) se choisit avec deux pastilles.' },
      { kind: 'better', text: 'Les cases à cocher du site (espace enseignant, contact) sont redessinées : carré arrondi, coche dorée, focus bien visible.' },
    ],
  },
  {
    version: '1.108',
    date: '17 décembre 2026',
    iso: '2026-12-17',
    title: 'Le robot : toujours jouable, « Tout droit » sur une bande de cases',
    changes: [
      { kind: 'better', text: 'Accueil : « Bêta » devient un poinçon incliné en haut à gauche de l’image du jeu, en face du bouton « i », au lieu de se mêler à la matière (Lecture, Géométrie…).' },
      { kind: 'better', text: 'Le robot : grilles adaptées à chaque étape (bande de 1 × 10 pour « Tout droit », 3 × 3 pour « Tourner » avec 1 ou 2 virages, 5 × 5 pour le labyrinthe, 6 × 6 et 7 × 7 pour les boucles). L’image d’accueil ne traverse plus de bloc.' },
      { kind: 'fix', text: 'Le robot : plus aucun objectif ni limite de cartes (c’était un mauvais indice). On écrit son programme librement ; un programme court rapporte seulement un petit bonus.' },
      { kind: 'better', text: 'Le robot, étape « Tout droit » : le robot avance sur une bande de cases ; on compte les pas, on écrit le nombre avec − et +, puis on lance.' },
    ],
  },
  {
    version: '1.107',
    date: '17 décembre 2026',
    iso: '2026-12-17',
    title: 'Nouveau jeu : Le robot',
    changes: [
      { kind: 'new', text: 'Le robot (CP à CM2, en bêta) : on écrit un programme avec des cartes (avancer, tourner à gauche, tourner à droite) pour mener un robot jusqu’à l’étoile dans un labyrinthe à carreaux, puis on le regarde l’exécuter.' },
      { kind: 'new', text: 'Cinq étapes : tout droit et tourner (CP, CE1), labyrinthe (CE1, CE2), puis la carte « Répéter » avec les boucles (CE2 à CM2). Gauche et droite sont celles du robot ; en Apprenti, ses deux mains sont dessinées (G et D).' },
      { kind: 'new', text: 'Un essai raté montre où le robot s’est arrêté (mur, passé l’arrivée, trop court) ; on corrige et on relance. Après tous les essais, un chemin possible est joué. En Expert, le nombre de cartes est limité.' },
    ],
  },
  {
    version: '1.106',
    date: '17 décembre 2026',
    iso: '2026-12-17',
    title: 'L’Horloge suit le programme',
    changes: [
      { kind: 'better', text: 'L’Horloge au CP ne propose que les heures entières, comme le programme ; le CE1 ajoute les demi-heures, les quarts d’heure et les durées en quarts d’heure.' },
      { kind: 'new', text: 'Nouvelle étape « Durées en minutes » au CE2 (de 8 h 30 à 8 h 50, de 15 h 40 à 16 h 05) ; le CE2 n’a plus les heures entières ni les demi-heures seules, déjà acquises au CE1.' },
    ],
  },
  {
    version: '1.105',
    date: '17 décembre 2026',
    iso: '2026-12-17',
    title: 'Le Cartographe suit le programme',
    changes: [
      { kind: 'better', text: 'La carte de France n’est proposée qu’au CE2, comme le programme ; au CP et au CE1, le Cartographe montre le planisphère (continents, océans, la France).' },
      { kind: 'better', text: 'Au CE2, la France est allégée : les cinq premières agglomérations (Paris, Lyon, Marseille, Lille, Toulouse), les grands fleuves, les principaux massifs et les mers. Les autres villes et les pays voisins viennent au CM1 et au CM2.' },
      { kind: 'better', text: 'L’Europe arrive au CM1 (au lieu du CE2), et le planisphère du CE2 se limite aux continents, aux océans et à la France.' },
    ],
  },
  {
    version: '1.104',
    date: '17 décembre 2026',
    iso: '2026-12-17',
    title: 'Chaque classe a les jeux de son niveau',
    changes: [
      { kind: 'better', text: 'Le cartographe au CP : seule la carte du monde est proposée (continents, océans, la France), comme le demande le programme ; la carte de France (villes, fleuves, massifs) arrive au CE1.' },
      { kind: 'better', text: 'Course à l’encre au CP : les dizaines entières s’additionnent sans dépasser 90 (30 + 40, plus de 30 + 70) et les soustractions partent de 90 au plus.' },
      { kind: 'fix', text: 'L’extrait du Cartographe sur l’accueil montre la première carte de la classe choisie.' },
    ],
  },
  {
    version: '1.103',
    date: '17 décembre 2026',
    iso: '2026-12-17',
    title: 'Nouveau jeu : L’Horloge (CP à CE2)',
    changes: [
      { kind: 'new', text: 'L’Horloge : lire l’heure sur un cadran à aiguilles (trois réponses, en chiffres et en lettres) et placer les aiguilles avec les boutons + et − pour une heure donnée.' },
      { kind: 'new', text: 'Cinq étapes selon la classe : heures entières, demi-heures, quarts d’heure, minutes, puis les durées entre deux heures (en trois sauts : jusqu’à l’heure pile, les heures, les minutes).' },
      { kind: 'new', text: 'Quand on se trompe, le jeu dit ce qu’il faut regarder (petite aiguille pour l’heure, grande aiguille pour les minutes) et montre l’heure juste en pointillés.' },
      { kind: 'better', text: 'Trois difficultés : Apprenti (tous les chiffres, une aide pour les durées, un deuxième essai), Standard (les heures seulement, 3 vies), Expert (un cadran sans chiffres, 3 vies).' },
      { kind: 'better', text: 'Les scores restent sur l’appareil ; « Mes progrès », l’extrait de l’accueil et le jeu au clavier sont prêts.' },
    ],
  },
  {
    version: '1.102',
    date: '17 décembre 2026',
    iso: '2026-12-17',
    title: 'Accueil sur téléphone : cartes nettes et pied de page lisible',
    changes: [
      { kind: 'fix', text: "Accueil sur téléphone et tablette : les cartes des jeux n'ont plus de cadre rectangulaire derrière leurs coins arrondis (une ombre carrée dépassait autour de chaque carte)." },
      { kind: 'fix', text: "Accueil sur téléphone : en bas de page, les liens (Nouveautés, À propos, Accessibilité…) et le numéro de version ne passent plus sous la barre de navigation, y compris sur les téléphones avec une barre de geste en bas. Sur les anciens navigateurs, la page suit maintenant le bord visible de l'écran." },
    ],
  },
  {
    version: '1.101',
    date: '17 décembre 2026',
    iso: '2026-12-17',
    title: 'Le facteur : les colis arrivent même sans animations',
    changes: [
      { kind: 'fix', text: "Le facteur : quand les animations sont coupées (réglage « Animations » ou demande de l'appareil), le colis restait figé au milieu du tapis. Il glisse maintenant une seule fois depuis la gauche à chaque nouveau colis, puis attend. Le tapis ne défile en boucle que si les animations sont actives." },
    ],
  },
  {
    version: '1.100',
    date: '17 décembre 2026',
    iso: '2026-12-17',
    title: 'Étoiles et pictogrammes dessinés dans tous les jeux',
    changes: [
      { kind: 'fix', text: "Pliage : les étoiles de fin de partie sont dessinées (comme dans Le facteur) au lieu de caractères de texte, et le bouton « Valider » a une coche dessinée." },
      { kind: 'fix', text: "Course à l'encre : les flèches de colonne et la coche de « Valider » sont dessinées, au même trait que le reste du site." },
    ],
  },
  {
    version: '1.99',
    date: '17 décembre 2026',
    iso: '2026-12-17',
    title: 'Le facteur dans la nouvelle présentation',
    changes: [
      { kind: 'better', text: "Le facteur : l'écran de jeu reprend les couleurs et les ombres du reste du site (ivoire, marine, doré), en thème clair comme en thème sombre. Les boîtes aux lettres ont un relief, une porte et une plaque vissée dessous qui porte le mot." },
      { kind: 'better', text: "Le facteur : le colis est en papier kraft doré avec son ruban adhésif, le tapis a son reflet, et la scène a un fond doux. Le colis est plus grand sur tablette et téléphone." },
      { kind: 'better', text: "Le facteur : la barre de progression est ronde et dorée, avec le nombre de colis rangés (par exemple 3 / 16). Les boîtes se soulèvent légèrement au survol et ont un contour de focus visible au clavier." },
      { kind: 'fix', text: "Le facteur : plus aucun caractère de texte à la place d'une icône. Les étoiles de fin de partie et les pictogrammes de l'aide sont dessinés, et les étoiles apparaissent l'une après l'autre (sans mouvement si le réglage de l'appareil le demande)." },
    ],
  },
  {
    version: '1.98',
    date: '17 décembre 2026',
    iso: '2026-12-17',
    title: 'Pages d\'information sur deux colonnes',
    changes: [
      { kind: 'fix', text: "Thème sombre : le bouton choisi (période, classe, jeu), le bouton principal et les info-bulles avaient un texte blanc sur fond clair, donc illisible. Le texte est maintenant foncé." },
      { kind: 'better', text: "Espace enseignant : même en-tête que l'Administration. Quand une fiche élève est ouverte, elle prend toute la place (plus de choix d'école et de classe au-dessus, qui se chevauchaient avec « Retour à la classe »)." },
      { kind: 'better', text: "Aide, Contact, À propos, Accessibilité, Confidentialité, Crédits et Nouveautés : le contenu est en cartes à gauche, avec à droite « Sur cette page » (accès direct aux sections) et « Autres pages ». Sur tablette et téléphone, les repères passent sous le contenu." },
    ],
  },
  {
    version: '1.97',
    date: '17 décembre 2026',
    iso: '2026-12-17',
    title: 'Administration réorganisée, vague sans grain',
    changes: [
      { kind: 'better', text: "Administration : en-tête clair, menu des sections à gauche (avec une ligne d'explication), contenu en cartes. Les chiffres clés sont regroupés (le site, l'activité, à surveiller), les parties par jour et les écoles ont chacune leur carte." },
      { kind: 'better', text: "Administration : fini les gros cadres noirs sur les conseils d'équilibrage ; chaque conseil a un liseré doré (orange brique si urgent). Sur tablette et téléphone, le menu devient une rangée défilante." },
      { kind: 'better', text: "Administration : le détail d'une école, le journal et les invitations passent aussi en cartes, avec un en-tête d'école et des boutons alignés." },
      { kind: 'fix', text: "La vague à gauche avance maintenant par pas d'un pixel entier : plus de grain ni de scintillement sur son bord." },
    ],
  },
  {
    version: '1.96',
    date: '17 décembre 2026',
    iso: '2026-12-17',
    title: 'Du relief, des nuances et un bord d\'encre vivant',
    changes: [
      { kind: 'better', text: "Le bord de la barre latérale ondule davantage : deux nappes d'encre, la claire derrière et la foncée devant, glissent très lentement. Tout reste immobile si les animations sont coupées." },
      { kind: 'better', text: "Les trois couleurs (ivoire, marine, doré) gardent leur valeur et gagnent leurs nuances : fond d'ivoire plus clair en haut, barre marine en dégradé, bouton et menu actif dorés avec un reflet léger." },
      { kind: 'better', text: "Les ombres sont reprises en cinq niveaux teintés de marine : cartes, cartes survolées, menus et info-bulles, fenêtres avec un voile dégradé derrière. En thème sombre, le relief vient d'un filet de lumière en haut des surfaces." },
    ],
  },
  {
    version: '1.95',
    date: '17 décembre 2026',
    iso: '2026-12-17',
    title: 'Toutes les pages sur tout l\'écran',
    changes: [
      { kind: 'better', text: "L'espace école, l'administration, la fiche élève, les séances, la grotte, Ma goutte, la connexion et les pages d'information occupent maintenant tout l'écran sur ordinateur, au lieu d'une feuille étroite sur un fond bleu." },
      { kind: 'better', text: "Le menu marine de l'accueil est présent sur toutes ces pages (barre du bas sur téléphone et tablette étroite) : on change de page sans se perdre, et la page en cours est repérée." },
      { kind: 'better', text: "Sur grand écran et tableau interactif, le texte et les tableaux sont agrandis pour se lire de loin. Les cartes d'indicateurs de l'administration remplissent toujours la ligne." },
    ],
  },
  {
    version: '1.94',
    date: '17 décembre 2026',
    iso: '2026-12-17',
    title: 'Des réglages façon menu de jeu',
    changes: [
      { kind: 'better', text: "La page Réglages est refaite : en-tête marine à filet doré, deux rubriques (Affichage et Son), groupes de lignes lisibles sur téléphone, tablette et tableau interactif." },
      { kind: 'new', text: "Les cases à cocher deviennent des interrupteurs à glissière dont le bouton est une goutte d'encre. Le doré dit « activé », et la position du bouton le dit aussi, pas seulement la couleur." },
      { kind: 'new', text: "Les volumes ont une jauge où l'encre monte dans la rainure, avec la valeur en pourcentage et un bouton rond pour écouter. Le thème et la taille du texte se choisissent en pastilles." },
    ],
  },
  {
    version: '1.93',
    date: '16 décembre 2026',
    iso: '2026-12-16',
    title: 'Le combat de fin, tous autour du monstre',
    changes: [
      { kind: 'better', text: "Le monstre d'encre n'est plus dans un cadre : la classe l'entoure en cercle, chaque goutte posée autour de lui, les plus grandes devant." },
      { kind: 'better', text: "Le prénom de chaque élève se lit juste au-dessus de sa goutte (ou de son chapeau). La place s'adapte au nombre d'élèves, de quelques-uns à une classe entière." },
      { kind: 'better', text: "Animation plus soignée : l'élève qui frappe s'élance vers le monstre, un trait d'encre part, le monstre encaisse, une onde marque l'impact, et toute la classe saute de joie à la victoire. Tout reste coupé si les animations sont désactivées." },
    ],
  },
  {
    version: '1.92',
    date: '16 décembre 2026',
    iso: '2026-12-16',
    title: 'Un accueil plus net',
    changes: [
      { kind: 'better', text: "Les huit illustrations des jeux sont redessinées : un objet centré, un trait unique, des aplats propres sur un fond clair. Plus de taches ni de décor autour." },
      { kind: 'better', text: "L'accueil est épuré : la bande « Apprendre, jouer, progresser », le pot à crayons, les livres, la goutte en plus dans le haut de page et les étincelles sont retirés." },
    ],
  },
  {
    version: '1.91',
    date: '16 décembre 2026',
    iso: '2026-12-16',
    title: 'Un accueil plus vivant',
    changes: [
      { kind: 'better', text: "Les jeux ont leurs illustrations dès l'arrivée, même avant de choisir son niveau : plus de liste de texte seul." },
      { kind: 'better', text: "Les cartes de jeu ont un bord de papier ondulé, des étincelles dorées qui scintillent doucement et se posent l'une après l'autre. Sur téléphone, elles passent sur deux colonnes avec l'illustration entière." },
      { kind: 'new', text: "Le haut de page devient un bureau d'écolier : pot à crayons, pile de livres et la goutte qui veille. La goutte du menu grandit, et une bande d'encre referme la page." },
    ],
  },
  {
    version: '1.90',
    date: '16 décembre 2026',
    iso: '2026-12-16',
    title: 'Les bonnes réponses sonnent de plus en plus fort',
    changes: [
      { kind: 'better', text: "Course à l'encre, Mémoire d'encre, Mots en orbite, Pliage, Le facteur et Le cartographe : plus la série monte (×1 à ×6), plus une bonne réponse se fait sentir. L'éclaboussure grossit, le tremblement s'appuie un peu plus et le son monte d'un cran à chaque palier. Dès ×3, une très brève pause souligne le coup dans Course à l'encre. À ×1, rien ne change." },
      { kind: 'better', text: "La réussite reste sobre (jamais plus fort qu'une erreur, son jamais strident) et tout se règle comme avant : Secousses, Animations et Son. Frappe ! garde son système d'effets." },
    ],
  },
  {
    version: '1.89',
    date: '16 décembre 2026',
    iso: '2026-12-16',
    title: "Équilibrage : un objectif qui monte avec l'année",
    changes: [
      { kind: 'better', text: "Administration › Équilibrage : les objectifs de réussite (Apprenti 95 %, Standard 85 %, Expert 65 %) sont ceux de la FIN d'année. Pendant l'année, l'objectif suit une courbe qui monte vite à l'automne puis se stabilise : en décembre, Standard vise 75 % et non 85 %. Un niveau n'est plus jugé « trop difficile » parce qu'il est encore en route." },
      { kind: 'new', text: "Un tableau « Courbe de progression visée » donne l'objectif de chaque mois, de la rentrée à juillet. Chaque ligne affiche l'objectif de la période étudiée et, entre parenthèses, celui de juillet ; le bilan à copier et le CSV portent les deux." },
    ],
  },
  {
    version: '1.88',
    date: '16 décembre 2026',
    iso: '2026-12-16',
    title: 'Une goutte dans la DA du site',
    changes: [
      { kind: 'better', text: "Les gouttes sont redessinées dans les couleurs du site : contours marine, reflet de papier, ombre d'encre au creux du corps, ceinture de papier avec boucle dorée, joues douces. Un liseré de papier découpé les détache du fond, clair ou foncé." },
      { kind: 'better', text: "Chapeaux, armes, boucliers et accessoires reprennent la même palette (doré, brique, marine, ivoire). Les teintes Encre bleue, Brique, Or et Nuit étoilée sont harmonisées avec le reste du site ; aucun objet n'est perdu." },
    ],
  },
  {
    version: '1.87',
    date: '16 décembre 2026',
    iso: '2026-12-16',
    title: 'Mode sombre : tout est lisible',
    changes: [
      { kind: 'better', text: "Mode sombre contrôlé écran par écran : accueil, menus et aides des jeux, réglages, pages d'information, parties. Le contraste de chaque texte est mesuré et atteint au moins 4,5:1." },
      { kind: 'fix', text: "Les pages Nouveautés, À propos, Accessibilité, Confidentialité, Crédits et Contact, ainsi que les boutons au survol, restent lisibles en sombre." },
    ],
  },
  {
    version: '1.86',
    date: '16 décembre 2026',
    iso: '2026-12-16',
    title: 'Mode sombre',
    changes: [
      { kind: 'new', text: "Un thème sombre pour tout le site, plus doux pour les yeux le soir. Il se règle dans les réglages : Automatique (comme l'appareil), Clair ou Sombre." },
      { kind: 'better', text: 'Les jeux suivent le thème : la carte, la Course à l\'encre, la Chasse aux fautes, le Facteur et la Mémoire changent de fond sans rien perdre en lisibilité.' },
    ],
  },
  {
    version: '1.85',
    date: '16 décembre 2026',
    iso: '2026-12-16',
    title: 'Le cartographe : mon atlas',
    changes: [
      { kind: 'new', text: 'Chaque lieu trouvé entre dans « Mon atlas » : repéré dès la première fois, bien connu après trois parties. On le voit dans « Mes progrès » (par carte) et le bilan annonce les nouveaux lieux. Rien ne se perd ; gardé sur l’appareil.' },
    ],
  },
  {
    version: '1.84',
    date: '16 décembre 2026',
    iso: '2026-12-16',
    title: 'Course à l’encre : collectionne les tables maîtrisées',
    changes: [
      { kind: 'new', text: 'Dans « Réviser une table », réussir les 12 calculs du premier coup fait entrer la table dans ta collection (« Maîtrisée »). Une table maîtrisée le reste, rien ne se perd. Gardé sur l’appareil.' },
    ],
  },
  {
    version: '1.83',
    date: '16 décembre 2026',
    iso: '2026-12-16',
    title: 'Un réglage pour les animations et les transitions de page',
    changes: [
      { kind: 'new', text: 'Nouveau réglage « Animations » (Réglages de l’accueil, téléphone comme ordinateur, et menus des jeux) : activé, les pages et les jeux sont plus vivants ; désactivé, les pages changent sans transition d’encre et les animations décoratives s’arrêtent. Par défaut, il suit le réglage de l’appareil.' },
    ],
  },
  {
    version: '1.82',
    date: '16 décembre 2026',
    iso: '2026-12-16',
    title: 'Course à l’encre : réviser une table, du temps pour les gros calculs',
    changes: [
      { kind: 'new', text: 'Nouveau bouton « Réviser une table » : on choisit la table de 2 à 9 et on s’entraîne sur 12 calculs, dans les deux sens, sans pression et sans toucher au record.' },
      { kind: 'better', text: 'L’étiquette tombe un peu plus lentement quand le calcul est lourd (plus de chiffres, décimaux, fractions). Les faits de table gardent le même rythme.' },
    ],
  },
  {
    version: '1.81',
    date: '16 décembre 2026',
    iso: '2026-12-16',
    title: 'Chasse aux fautes : une révision qui dure',
    changes: [
      { kind: 'better', text: 'Une phrase ratée revient à la partie suivante ; si elle est réussie, elle revient une dernière fois trois jours plus tard pour vérifier qu’elle est bien retenue. Tout reste sur l’appareil.' },
    ],
  },
  {
    version: '1.80',
    date: '16 décembre 2026',
    iso: '2026-12-16',
    title: 'Mémoire d’encre : un défi propre au CM2',
    changes: [
      { kind: 'better', text: 'Mémoire d’encre : le CM2 a maintenant un peu plus de taches à retrouver, des suites plus rapides et une observation plus courte que le CM1. Le CM1 ne change pas, ses records restent valables.' },
    ],
  },
  {
    version: '1.79',
    date: '16 décembre 2026',
    iso: '2026-12-16',
    title: 'Mots en orbite : ma collection de familles',
    changes: [
      { kind: 'new', text: 'Chaque famille de mots trouvée (terre, mer, dent…) rejoint une collection gardée sur l’appareil. Le bilan annonce les nouvelles familles, et « Mes progrès » montre la collection avec les mots découpés.' },
    ],
  },
  {
    version: '1.78',
    date: '16 décembre 2026',
    iso: '2026-12-16',
    title: 'Les effets s’adaptent à l’ordinateur',
    changes: [
      { kind: 'better', text: 'Frappe !, Course à l’encre, Mémoire d’encre et Mots en orbite : si l’ordinateur peine, le jeu allège d’abord sa résolution puis réduit de moitié les éclaboussures, pour garder la fluidité.' },
    ],
  },
  {
    version: '1.77',
    date: '16 décembre 2026',
    iso: '2026-12-16',
    title: 'Le cartographe plus fluide sur les vieux postes',
    changes: [
      { kind: 'better', text: 'Cartographe : l’écran n’est redessiné que quand quelque chose change, le fond et la carte sont réunis en une seule image, et la pulsation de la correction passe à 30 images par seconde. Résultat : nettement moins d’à-coups sur un ordinateur ancien.' },
    ],
  },
  {
    version: '1.76',
    date: '16 décembre 2026',
    iso: '2026-12-16',
    title: 'La goutte à portée de pouce',
    changes: [
      { kind: 'better', text: 'Sur téléphone, la goutte remonte sous l’en-tête de l’accueil, avant la liste des jeux, au lieu d’être tout en bas.' },
    ],
  },
  {
    version: '1.75',
    date: '16 décembre 2026',
    iso: '2026-12-16',
    title: 'Un accueil qui invite à continuer',
    changes: [
      { kind: 'better', text: 'La tuile « Reprendre » montre l’illustration du jeu et un bouton « Continuer » bien visible.' },
      { kind: 'new', text: 'Le dernier jeu joué porte un repère « Dernier jeu » dans la liste.' },
    ],
  },
  {
    version: '1.74',
    date: '16 décembre 2026',
    iso: '2026-12-16',
    title: 'Textes plus lisibles en jeu',
    changes: [
      { kind: 'better', text: 'Chasse aux fautes et Pliage : compteur de phrases, étiquettes et légendes passés à 14 px minimum.' },
    ],
  },
  {
    version: '1.73',
    date: '16 décembre 2026',
    iso: '2026-12-16',
    title: 'Menus de jeu lisibles sur petit écran',
    changes: [
      { kind: 'fix', text: 'Sur un petit téléphone, l’en-tête des menus de jeu n’est plus écrasé : le menu défile et tout reste lisible.' },
    ],
  },
  {
    version: '1.72',
    date: '16 décembre 2026',
    iso: '2026-12-16',
    title: 'Réglages de lecture à l’accueil',
    changes: [
      { kind: 'new', text: 'Accueil : l’entrée « Réglages » ouvre aussi la lecture confortable et la taille du texte des jeux, sur ordinateur comme sur téléphone. Ces choix restent sur l’appareil et s’appliquent tout de suite.' },
    ],
  },
  {
    version: '1.71',
    date: '16 décembre 2026',
    iso: '2026-12-16',
    title: 'Les réglages du son sur téléphone',
    changes: [
      { kind: 'new', text: 'Téléphone : l’entrée « Son » de la barre du bas ouvre les réglages du son (volumes, musique d’ambiance, écoute), comme sur ordinateur.' },
      { kind: 'better', text: 'Le bouton « Mes jeux » de la barre de navigation est retiré : il ne faisait que faire défiler la page, et les jeux sont déjà sous « Jouer maintenant ».' },
    ],
  },
  {
    version: '1.70',
    date: '16 décembre 2026',
    iso: '2026-12-16',
    title: 'La grotte refaite',
    changes: [
      { kind: 'better', text: 'La grotte passe en nuit marine : lanterne dorée, parois bleutées, cadre arrondi, sans bandes vides sur téléphone.' },
      { kind: 'better', text: 'Nom de la forme et points de vie dans une carte claire, flèches rondes ivoire, « Plus d’informations » et zone enseignant lisibles, jauges arrondies.' },
      { kind: 'better', text: 'Combat final et diplôme de victoire habillés dans le même style.' },
    ],
  },
  {
    version: '1.69',
    date: '16 décembre 2026',
    iso: '2026-12-16',
    title: 'Démos centrées et pages vérifiées',
    changes: [
      { kind: 'fix', text: 'Fenêtre « i » des jeux : les démos du Cartographe, de Mémoire d’encre, de Frappe !, de la Course et de Mots en orbite sont centrées et sans bandeau vide, sur ordinateur, tablette et téléphone (y compris à l’horizontale).' },
      { kind: 'better', text: 'Fenêtre « i » habillée dans le style du site, avec une figure du Pliage plus grande.' },
      { kind: 'better', text: 'Espace enseignant et administration : mêmes couleurs que le reste du site (le rouge est réservé aux cœurs), titres sans capitales espacées.' },
      { kind: 'fix', text: 'Administration sur téléphone : onglets sur deux lignes, dates du graphique lisibles. Courbe d’évolution de la fiche élève à la bonne taille sur téléphone.' },
    ],
  },
  {
    version: '1.68',
    date: '15 décembre 2026',
    iso: '2026-12-15',
    title: 'Nouveau logo et espace Administration',
    changes: [
      { kind: 'new', text: 'Nouveau logo : un « A » ivoire sur fond marine, avec sa goutte d’encre dorée. Il se retrouve dans l’onglet du navigateur et sur l’écran d’accueil du téléphone ou de la tablette.' },
      { kind: 'fix', text: 'L’espace Administration est de nouveau accessible depuis l’accueil, sur ordinateur comme sur téléphone (bouton dans l’en-tête et entrée « Admin » de la barre du bas).' },
      { kind: 'better', text: 'Environ 1 300 lignes de styles devenus inutiles ont été supprimées : le site est un peu plus léger.' },
    ],
  },
  {
    version: '1.67',
    date: '15 décembre 2026',
    iso: '2026-12-15',
    title: 'Tout le site dans la même encre',
    changes: [
      { kind: 'better', text: 'Connexion, séances, espace école, informations et Ma goutte : même fond ivoire, même encre marine, mêmes boutons que l’accueil.' },
      { kind: 'better', text: 'Une seule police, Andika, conçue pour apprendre à lire, sur tout le site (les polices machine à écrire ne sont plus chargées : le site est plus léger).' },
      { kind: 'fix', text: 'L’accueil défile de nouveau à la molette, sur ordinateur, tablette et téléphone.' },
    ],
  },
  {
    version: '1.66',
    date: '15 décembre 2026',
    iso: '2026-12-15',
    title: 'Toute l’Atelier passe à l’encre marine',
    changes: [
      { kind: 'better', text: 'Les menus de jeu ont une nouvelle présentation : l’illustration du jeu, son nom et sa consigne, sur fond ivoire.' },
      { kind: 'better', text: 'Les jeux utilisent maintenant les couleurs de l’accueil : encre marine, papier ivoire, touches dorées, et une police plus facile à lire.' },
    ],
  },
  {
    version: '1.65',
    date: '15 décembre 2026',
    iso: '2026-12-15',
    title: 'Les sons de l’encre et des réglages à toi',
    changes: [
      { kind: 'new', text: 'Des sons doux pour la transition d’encre : goutte, étalement, coulures, retrait, et un petit « bloup » à l’ouverture d’un jeu.' },
      { kind: 'new', text: 'Réglages du son : volume général, volume des jeux, volume du site, écoute de chaque groupe, bouton « Son / Muet » sur l’accueil.' },
      { kind: 'better', text: 'La musique de l’accueil ne démarre plus toute seule : elle s’active dans les réglages du son. Aucun son au chargement du site.' },
    ],
  },
  {
    version: '1.64',
    date: '15 décembre 2026',
    iso: '2026-12-15',
    title: 'Un Atelier aux couleurs de l’encre',
    changes: [
      { kind: 'new', text: 'Quand tu ouvres un jeu ou une page, une goutte d’encre tombe sous ton doigt, s’étale sur l’écran, puis s’écoule. Elle disparaît si tu as demandé moins d’animations.' },
      { kind: 'new', text: 'Une barre de navigation sur le côté (en bas sur téléphone) : Accueil, Mes jeux, Mes séances, Ma goutte, La grotte, Aide.' },
      { kind: 'better', text: 'L’accueil a de nouvelles couleurs (ivoire, marine, doré) et des cartes illustrées pour chaque jeu. Les gouttes de l’image d’accueil s’écartent quand la souris passe.' },
    ],
  },
  {
    version: '1.63',
    date: '15 décembre 2026',
    iso: '2026-12-15',
    title: 'Frappe ! fait peau neuve',
    changes: [
      { kind: 'better', text: 'Frappe ! : un bandeau plus lisible (score, vies, vague) aux couleurs du cahier bleu.' },
      { kind: 'better', text: 'Les erreurs s’affichent en brique douce, les bonus en or : on comprend tout de suite ce qui se passe.' },
      { kind: 'better', text: 'Nouvelles fenêtres de pause et de fin de partie, avec un tampon « Nouveau record ! » quand tu bats ton record.' },
    ],
  },
  {
    version: '1.62',
    date: '15 décembre 2026',
    iso: '2026-12-15',
    title: 'Les huit jeux se lancent de la même façon',
    changes: [
      { kind: 'better', text: 'Un seul menu pour tous les jeux : la couleur du cahier, la difficulté, le choix du jeu, puis « Jouer ».' },
      { kind: 'better', text: 'Le prénom n’est plus demandé avant de jouer : sans compte, il se règle une fois dans « Réglages ».' },
      { kind: 'better', text: 'Le facteur : les quatre paliers de sons s’appellent désormais des étapes.' },
    ],
  },
  {
    version: '1.61',
    date: '15 décembre 2026',
    iso: '2026-12-15',
    title: 'Un nouvel accueil',
    changes: [
      { kind: 'better', text: 'L’accueil est plus clair : tes cahiers au centre, ta goutte et la grotte à côté.' },
      { kind: 'new', text: 'Un bouton « Reprendre » ramène à la séance de ta classe ou au dernier jeu joué.' },
      { kind: 'better', text: 'Un texte plus facile à lire, avec une police faite pour apprendre à lire.' },
    ],
  },
  {
    version: '1.60',
    date: '15 décembre 2026',
    iso: '2026-12-15',
    title: 'Refonte graphique : un vrai cahier d’écolier sur toutes les pages',
    changes: [
      { kind: 'better', text: 'Toutes les pages (accueil, connexion, espace enseignant, administration, informations) sont écrites sur une page de cahier : réglure Seyès bleue, marge rouge, titres à la machine à écrire. Boutons, onglets et champs suivent le même trait d’encre que les jeux.' },
      { kind: 'better', text: 'Accueil : un bloc de feuilles réglées posé sur le bureau. Le choix du niveau est plus visible, et les cahiers des jeux se rangent par trois ou quatre sur tablette et ordinateur.' },
      { kind: 'better', text: 'Téléphone : les cahiers sont posés à plat l’un sous l’autre, avec la phrase qui explique chaque jeu écrite sur l’étiquette (plus besoin de la bulle, absente sur écran tactile).' },
      { kind: 'better', text: 'Espace enseignant et administration : papier uni sans réglure derrière les chiffres, seule la marge rouge reste ; boutons, onglets et tableaux en texte droit et net. La machine à écrire est gardée pour les titres de page.' },
      { kind: 'better', text: 'Lisibilité : la réglure est beaucoup plus discrète, les étiquettes des cahiers et les fiches des menus ont un fond uni, le voile derrière un menu de jeu est plus opaque, et sur téléphone le bouton « i » et les gommettes ne se chevauchent plus.' },
      { kind: 'better', text: 'Menus des jeux : des fiches bristol (lignes bleues, filet rouge en tête), un peu plus grandes sur tablette. Liens à l’encre bleue, chiffres clés de l’espace enseignant tamponnés.' },
    ],
  },
  {
    version: '1.59',
    date: '15 décembre 2026',
    iso: '2026-12-15',
    title: 'Un seul bureau pour tout le site, l’espace enseignant plus lisible, l’ouverture animée retirée',
    changes: [
      { kind: 'fix', text: 'Accueil : l’ouverture animée des cahiers est retirée (peu agréable, et plus lente qu’utile). Un clic sur un cahier ouvre le jeu directement, avec le bruit de page. Le réglage qui la coupait disparaît avec elle.' },
      { kind: 'better', text: 'Le même bureau en bois derrière l’accueil, les jeux et l’espace enseignant, une feuille de la même teinte de papier, et des titres en machine à écrire partout : on ne change plus d’ambiance en passant d’un écran à l’autre.' },
      { kind: 'better', text: 'Espace enseignant : onglets soulignés (l’onglet choisi a un trait rouge), cartes « À suivre » et pastilles aux traits fins, volets avec un « + » rond. Un seul geste risqué, « Nouveaux codes pour la classe », est à part, en rouge, et sa confirmation dit ce qu’elle fait.' },
      { kind: 'better', text: 'Cibles tactiles : les boutons « i », les onglets et les volets répondent au doigt sur 44 px au moins. La bulle d’un cahier n’apparaît plus sur écran tactile, où elle débordait de la page.' },
    ],
  },
  {
    version: '1.58',
    date: '15 décembre 2026',
    iso: '2026-12-15',
    title: 'Un bureau de classe : l’accueil, les espaces enseignant et les pages d’information passent en style « pro »',
    changes: [
      { kind: 'new', text: 'Accueil : les jeux sont des cahiers posés sur un sous-main, sur un bureau en bois. Chaque cahier a sa couleur de couverture (bleu, rouge, vert, violet…), son étiquette (matière et nom du jeu) et ses gommettes pour les tampons gagnés. La phrase qui explique le jeu apparaît en bulle au survol ou au clavier.' },
      { kind: 'new', text: 'Quand on choisit un cahier, il vient au centre, s’ouvre, ses pages se tournent, puis le jeu apparaît. Complète la première fois de la séance, rapide ensuite ; un toucher, Entrée, Espace ou Échap la passe. Aucune image ni bibliothèque : tout est dessiné, donc léger pour les vieux ordinateurs.' },
      { kind: 'new', text: 'Réglage « Ouverture animée des cahiers » en bas de l’accueil pour la couper (gardé sur l’appareil). Elle ne se joue jamais si le système demande moins de mouvement.' },
      { kind: 'better', text: 'Deux habillages : « cahier » (papier, encre, machine à écrire) reste celui des jeux, de la grotte et de « Ma goutte » ; « pro » (texte sans empattement du système, bords arrondis, traits fins, ombres douces, boutons plus calmes) habille l’accueil, la connexion, l’espace enseignant, l’administration et les pages d’information.' },
      { kind: 'better', text: 'Les cahiers s’adaptent à l’écran : deux colonnes sur téléphone, trois sur tablette en portrait, quatre sur ordinateur ou tableau interactif, avec une taille calculée pour que deux rangées tiennent sans défilement.' },
    ],
  },
  {
    version: '1.57',
    date: '9 décembre 2026',
    iso: '2026-12-09',
    title: 'Espace école : blocs d’erreurs repliables, calcul précis avec la réponse donnée, page plus large',
    changes: [
      { kind: 'better', text: 'Résultats de la classe : « Erreur n°1 », « Erreurs fréquentes » et « Exercices précis les plus ratés » sont repliés par une flèche, avec un résumé d’une ligne toujours visible.' },
      { kind: 'fix', text: 'Erreur n°1 : on voit maintenant sur quel calcul les élèves se trompent (47 + 35 → réponse donnée : 82), et non plus un cumul de réponses sans son énoncé. Demande la mise à jour serveur serveur/mise-a-jour-detail-erreurs.sql ; sans elle, l’écran fonctionne comme avant.' },
      { kind: 'better', text: 'Textes réduits : une seule consigne d’aide visible, les autres gestes se déplient ; les longues explications passent en bas du bloc.' },
      { kind: 'better', text: 'Sur grand écran (ordinateur, tableau interactif), l’espace école et l’administration utilisent toute la largeur (jusqu’à 1400 px) au lieu de laisser des marges vides.' },
    ],
  },
  {
    version: '1.56',
    date: '9 décembre 2026',
    iso: '2026-12-09',
    title: 'Course à l’encre CM1 plus accessible, et Frappe ! mieux lue dans l’administration',
    changes: [
      { kind: 'fix', text: 'Administration › Équilibrage : Frappe ! n’a pas de victoire possible, elle n’affiche plus « presque toutes les parties sont perdues » ni un pourcentage de parties gagnées trompeur.' },
      { kind: 'better', text: 'Course à l’encre, CM1 : l’encre tombe un peu plus lentement (10,8 s au départ, 7 s au plus rapide) ; les parties réelles d’une classe de CM1 plafonnaient à 65 % de réussite pour 85 % visés.' },
    ],
  },
  {
    version: '1.55',
    date: '9 décembre 2026',
    iso: '2026-12-09',
    title: 'Parties du Facteur refusées à tort, et élève identifié derrière chaque refus',
    changes: [
      { kind: 'fix', text: 'Le facteur : le serveur refusait les parties à plus de 16 colis, alors qu’un colis mal rangé revient et qu’une partie peut en compter jusqu’à 32. De vrais élèves voyaient donc leur partie refusée. La borne est corrigée (mise à jour SQL « refus » à lancer dans Supabase).' },
      { kind: 'new', text: 'Administration, Équilibrage › Activité : sous le tableau des parties refusées, un tableau « Quel élève ? » avec le prénom, la classe, l’école, le nombre de refus, la date et les valeurs envoyées, pour pouvoir lui demander.' },
      { kind: 'new', text: 'Une étape facultative (mise-a-jour-refus-recuperation.sql) rend aux élèves les parties de Facteur refusées à tort pendant les 90 derniers jours.' },
    ],
  },
  {
    version: '1.54',
    date: '8 décembre 2026',
    iso: '2026-12-08',
    title: 'Espace enseignant : l’erreur n°1 de la classe et comment aider',
    changes: [
      { kind: 'new', text: 'Espace enseignant : une carte « Erreur n°1 de la classe » en calcul et en orthographe. Elle donne le type d’exercice qui pèse le plus, la part des erreurs, le nombre d’élèves concernés, ce qu’ils répondent à la place, l’exemple le plus raté, et trois gestes pour les aider en classe.' },
      { kind: 'new', text: 'Fiche d’un élève : sous chaque point à retravailler, une ligne « Pour l’aider » avec le premier geste conseillé.' },
      { kind: 'better', text: 'Il faut au moins 5 erreurs avant de désigner une erreur n°1 : aucune conclusion sur trop peu de données.' },
    ],
  },
  {
    version: '1.53',
    date: '8 décembre 2026',
    iso: '2026-12-08',
    title: 'Cartographe : cartes plus grandes, validation plus propre, lieux à revoir',
    changes: [
      { kind: 'fix', text: 'Cartographe : sur téléphone et tablette en hauteur, la carte démarre agrandie (jusqu’à 1,5 fois) au lieu de rester minuscule ; le bouton « − » permet de tout revoir. Sur ordinateur et TBI en largeur, rien ne change.' },
      { kind: 'fix', text: 'Cartographe : quand la réponse est juste, la zone verte n’est plus un tracé qui traverse toute la carte, mais une lueur locale qui s’efface autour du lieu. Le nom s’affiche près de ton appui.' },
      { kind: 'new', text: 'Cartographe : les lieux ratés reviennent en premier à la partie suivante (et sortent de la liste quand tu les retrouves). Ils restent sur ton appareil, rien n’est envoyé.' },
    ],
  },
  {
    version: '1.52',
    date: '3 décembre 2026',
    iso: '2026-12-03',
    title: 'Le bouton « Retour » fonctionne, un titre par écran',
    changes: [
      { kind: 'fix', text: 'Le bouton « Retour » du navigateur et le geste de retour d’Android ramènent à l’écran précédent (jeu → accueil, page d’information → accueil…) au lieu de quitter le site.' },
      { kind: 'better', text: 'Le titre de l’onglet change à chaque écran (« Frappe ! — Atelier », « Accessibilité — Atelier »…).' },
      { kind: 'better', text: 'À chaque changement d’écran, le focus va sur le titre : un lecteur d’écran l’annonce et la navigation au clavier repart d’en haut.' },
      { kind: 'better', text: 'Les petites étiquettes « SCORE », « PAGE » et « VAGUE » des jeux sont plus grandes.' },
    ],
  },
  {
    version: '1.51',
    date: '3 décembre 2026',
    iso: '2026-12-03',
    title: 'Texte plus lisible et déclaration d’accessibilité exacte',
    changes: [
      { kind: 'better', text: 'Le texte des pages (accueil, informations, espaces enseignant et administration) fait au moins 14 px : étiquettes, légendes, pied de page, pastilles.' },
      { kind: 'better', text: 'Le bouton « Se déconnecter » et le volet « Niveau » passent à 44 px ; au doigt, les titres de colonnes, les noms d’élèves et les volets de l’espace enseignant aussi.' },
      { kind: 'fix', text: 'La description du site annonce huit jeux au lieu de six.' },
      { kind: 'fix', text: 'La page « Accessibilité » dit désormais précisément ce qui est en place, avec ses exceptions (tableaux compacts à la souris, petites étiquettes dans les jeux).' },
    ],
  },
  {
    version: '1.50',
    date: '30 novembre 2026',
    iso: '2026-11-30',
    title: 'Pastille « Bêta » sur les jeux en cours de finition',
    changes: [
      { kind: 'new', text: 'Le facteur, Pliage et Le cartographe portent une pastille « Bêta » sur l’accueil, dans la liste des jeux et sur leur écran titre : ils sont jouables, mais on les peaufine encore.' },
    ],
  },
  {
    version: '1.49',
    date: '30 novembre 2026',
    iso: '2026-11-30',
    title: 'Le cartographe : cartes vérifiées, plus grandes et zoomables',
    changes: [
      { kind: 'fix', text: 'Les cartes sont vérifiées par des tests : chaque ville est dans sa région, chaque capitale dans son pays, les fleuves passent par leurs villes et les distances sont justes.' },
      { kind: 'better', text: 'Zoom : boutons + et −, pincement à deux doigts, molette, touches + − 0, clic droit pour déplacer. La carte se déplace aussi toute seule quand on vise près du bord.' },
      { kind: 'better', text: 'Tout est plus lisible : textes, points, viseur et loupe grandissent avec l’écran (tablette, tableau interactif), bandeau du haut plus net, grille plus contrastée.' },
      { kind: 'better', text: 'La carte occupe mieux l’écran : feuille plus large sur ordinateur, bandeau compact sur téléphone en paysage, France mise en valeur sur ses voisins, échelle en kilomètres.' },
      { kind: 'better', text: 'À la correction, la carte cadre l’endroit touché et le bon endroit, puis revient à ta vue.' },
    ],
  },
  {
    version: '1.48',
    date: '29 novembre 2026',
    iso: '2026-11-29',
    title: 'Tous les jeux : pause, rejouer d’une touche, effets',
    changes: [
      { kind: 'new', text: 'Pliage, Le facteur et Chasse aux fautes ont maintenant une vraie pause (bouton Menu ou touche Échap) : reprendre, recommencer ou revenir au menu. Dans Pliage, le temps de pause ne compte pas pour les points.' },
      { kind: 'new', text: 'Ces trois jeux se mettent aussi en pause tout seuls quand on change d’onglet ou que la tablette se met en veille.' },
      { kind: 'better', text: 'Dans tous les jeux, la touche R relance une partie tout de suite depuis l’écran de fin.' },
      { kind: 'better', text: 'Pliage et Le facteur : une éclaboussure d’encre salue chaque bonne réponse, et l’écran tremble un peu en cas d’erreur (comme les autres jeux). Chasse aux fautes tremble quand la créature attaque. Les secousses se coupent dans les réglages.' },
    ],
  },
  {
    version: '1.47',
    date: '29 novembre 2026',
    iso: '2026-11-29',
    title: 'Nouveau jeu : Le cartographe (géographie)',
    changes: [
      { kind: 'new', text: 'Le cartographe, 8e jeu, du CP au CM2 : un lieu est demandé, on pose une goutte d’encre sur la carte muette. Plus on est près et rapide, plus on gagne.' },
      { kind: 'new', text: 'Trois cartes : la France (villes, mers, fleuves, montagnes, régions), l’Europe à partir du CE2 (pays, capitales, mers) et le monde (continents, océans, grands pays).' },
      { kind: 'new', text: 'Un raté montre le bon endroit, la distance et la direction (« 120 km plus vers le sud-est »), et le lieu revient au début de la carte suivante.' },
      { kind: 'new', text: 'Au clavier : les flèches déplacent le viseur, Entrée pose l’encre. Sur tablette, une loupe aide à viser. Pause, rejouer tout de suite (touche R) et 10 meilleurs scores gardés sur l’appareil.' },
    ],
  },
  {
    version: '1.46',
    date: '29 novembre 2026',
    iso: '2026-11-29',
    title: 'Pliage : une animation stable, sans sursaut',
    changes: [
      { kind: 'fix', text: 'Pliage : la feuille ne change plus de couleur d’un coup entre deux gestes, ce qui faisait clignoter l’écran sur téléphone.' },
      { kind: 'fix', text: 'Pliage : le bouton « Passer » ne recouvre plus la feuille ; il est sous le dessin, avec les autres boutons, et rien ne bouge quand les textes apparaissent.' },
      { kind: 'better', text: 'Pliage : le quart de tour (CM1 et CM2 seulement) fait pivoter la feuille sur elle-même, sans balayer un grand cercle qui sortait du cadre. Les autres plis ne tournent jamais.' },
      { kind: 'fix', text: 'Pliage : sur écran tactile, la case touchée ne reste plus grisée.' },
    ],
  },
  {
    version: '1.45',
    date: '29 novembre 2026',
    iso: '2026-11-29',
    title: 'Chasse aux fautes : cœurs du CE2 en Expert',
    changes: [
      { kind: 'fix', text: 'Chasse aux fautes : en Expert, le CE2 avait moins de cœurs (4) que le CM1 et le CM2 (5). Il en a maintenant 5.' },
    ],
  },
  {
    version: '1.44',
    date: '29 novembre 2026',
    iso: '2026-11-29',
    title: 'Pliage : une montée régulière du CP au CM2',
    changes: [
      { kind: 'better', text: 'Pliage suit maintenant l’âge : axes au milieu au CP et au CE1, axes décalés au CE2, diagonales et quarts de tour à partir du CM1, retournements au CM2.' },
      { kind: 'better', text: 'Plie, tamponne, déplie : le nombre de gestes monte d’une classe à l’autre (environ 1,3 au CP, 1,9 au CE2, 3,0 au CM1, 3,5 au CM2) au lieu de sauter au CM2.' },
    ],
  },
  {
    version: '1.43',
    date: '29 novembre 2026',
    iso: '2026-11-29',
    title: 'Pliage : plus clair, plus progressif',
    changes: [
      { kind: 'better', text: 'Pliage : après un pli raté dans « Le bon pli », on voit se replier un pli qui marche, au lieu de deux explications mélangées.' },
      { kind: 'better', text: 'Plie, tamponne, déplie : la feuille pliée vient au centre et grossit à la fin (lisible sur téléphone), et un bouton « Revoir le pliage » reste disponible après une erreur.' },
      { kind: 'better', text: 'Les parties démarrent plus doucement en CM1 et en CM2 (au plus deux plis au départ), et les figures sans axe de symétrie sont plus rares et arrivent plus tard.' },
      { kind: 'better', text: 'Au clavier, les flèches passent d’une case à l’autre dans Pliage.' },
      { kind: 'fix', text: 'Pliage ne reste plus jamais bloqué si l’animation d’un pli ne se termine pas (poste lent, onglet en veille).' },
    ],
  },
  {
    version: '1.42',
    date: '29 novembre 2026',
    iso: '2026-11-29',
    title: 'Nouveau jeu : Pliage',
    changes: [
      { kind: 'new', text: 'Pliage, du CP au CM2 : la géométrie du pli et de la symétrie, en trois jeux. Aucune réponse ne se devine : chaque feuille se résout en réfléchissant.' },
      { kind: 'new', text: 'Plie, tamponne, déplie : la feuille se plie sous tes yeux, une tache d’encre la traverse, et il faut toucher les cases où l’encre sera une fois la feuille dépliée. Du CM1 au CM2, la feuille tourne ou se retourne entre deux plis.' },
      { kind: 'new', text: 'Le bon pli : trouve la ligne qui plie la figure en deux moitiés qui se recouvrent (au milieu, décalée ou en diagonale). Parfois, aucun pli ne marche.' },
      { kind: 'new', text: 'Le miroir : la moitié d’une figure est dessinée, dessine l’autre moitié ; à la fin, la figure se plie sur son axe pour vérifier.' },
      { kind: 'better', text: 'Trois difficultés comme dans les autres jeux : Apprenti (plis tracés et numérotés, pas de vie perdue), Standard (plis tracés, 3 vies), Expert (aucun trait, le temps presse). Scores et « Mes progrès » restent sur l’appareil.' },
    ],
  },
  {
    version: '1.41',
    date: '28 novembre 2026',
    iso: '2026-11-28',
    title: 'Tableau des élèves : correction',
    changes: [
      { kind: 'fix', text: 'Espace enseignant : le tableau des élèves ne passe plus par-dessus « Mon compte » (les lignes dépassaient de leur cadre) : il grandit avec ses lignes et la page défile.' },
      { kind: 'better', text: 'Colonnes de largeur fixe, lignes plus compactes, code et actions regroupés sous une seule colonne.' },
    ],
  },
  {
    version: '1.40',
    date: '28 novembre 2026',
    iso: '2026-11-28',
    title: 'Espace enseignant : erreurs de la classe et tableau des élèves',
    changes: [
      { kind: 'new', text: 'Erreurs fréquentes de la classe : pour le calcul et pour l’orthographe, la part de chaque type d’exercice (additions, soustractions, doubles et moitiés, règles…) dans toutes les erreurs, pour cibler les notions à reprendre.' },
      { kind: 'better', text: 'Tableau des élèves refait : « À revoir » ou « Réussite » (sans note ni pourcentage), jeu et type d’exercice les plus difficiles, plus de défilement horizontal ; sur un petit écran, une fiche par élève.' },
      { kind: 'fix', text: 'Bulles « i » : plus de clignotement au survol, plus besoin de cliquer pour les ouvrir, et un clic sur le « i » ne déclenche plus rien autour (tri d’une colonne, ouverture d’une fiche).' },
    ],
  },
  {
    version: '1.39',
    date: '28 novembre 2026',
    iso: '2026-11-28',
    title: 'Bruit de page',
    changes: [
      { kind: 'new', text: 'Quand on change d’écran (accueil, jeux, espaces), un léger bruit de page qu’on tourne se fait entendre (sans animation). Il suit le réglage « son » des jeux.' },
      { kind: 'better', text: 'Administration : l’avertissement de mise à jour du serveur signale aussi la mise à jour « classes mixtes ».' },
    ],
  },
  {
    version: '1.38',
    date: '28 novembre 2026',
    iso: '2026-11-28',
    title: 'Fiche élève imprimée, plus claire',
    changes: [
      { kind: 'better', text: 'Fiche à imprimer : sans date ni adresse du site dans les coins, graphiques encadrés, mise en page plus aérée sur une ou plusieurs feuilles.' },
      { kind: 'better', text: 'Réglage conseillé : résumé, repères, graphique par jeu, acquis et à travailler. Détails, régularité et appréciation se cochent au besoin.' },
      { kind: 'better', text: 'Appréciation : saisie possible avant l’impression ; laissée vide, elle laisse un grand cadre vierge à remplir à la main.' },
    ],
  },
  {
    version: '1.37',
    date: '28 novembre 2026',
    iso: '2026-11-28',
    title: 'Confort visuel',
    changes: [
      { kind: 'better', text: 'Accueil : le « i » se soulève avec sa carte au survol.' },
      { kind: 'better', text: 'Le choix du niveau s’ouvre en petit panneau qui ne pousse plus la page ; les jeux apparaissent en fondu.' },
      { kind: 'better', text: 'Traits plus nets : les séparateurs en pointillés deviennent des filets pleins, les épaisseurs fractionnaires sont arrondies.' },
    ],
  },
  {
    version: '1.36',
    date: '28 novembre 2026',
    iso: '2026-11-28',
    title: 'Accueil plus aéré',
    changes: [
      { kind: 'better', text: 'Accueil refait : les jeux se rangent sur 1, 2 ou 3 colonnes selon l’écran (téléphone, tablette, ordinateur, en portrait comme en paysage).' },
      { kind: 'better', text: 'Cartes de jeux plus aérées, boutons « i » plus discrets, en-tête avec le nouveau logo et le compte sur une ligne.' },
      { kind: 'better', text: 'La grotte et la goutte forment un bloc à part, sous les jeux.' },
    ],
  },
  {
    version: '1.35',
    date: '28 novembre 2026',
    iso: '2026-11-28',
    title: 'Classes mixtes et fiche élève à imprimer',
    changes: [
      { kind: 'new', text: 'Classes mixtes : l’enseignant coche plusieurs niveaux (ex. CM1 et CM2) ; chaque élève choisit le sien parmi ceux de sa classe.' },
      { kind: 'new', text: 'Fiche élève : « Imprimer la fiche… » ouvre un choix de ce qui sort (période, repères, graphique de chaque jeu, listes d’exercices, appréciation).' },
      { kind: 'better', text: 'Sur papier : une page A4 compacte en noir et blanc, avec un graphique par jeu (et plus seulement celui affiché), des lignes pour l’appréciation et les signatures.' },
    ],
  },
  {
    version: '1.34',
    date: '28 novembre 2026',
    iso: '2026-11-28',
    title: 'Pages d’information plus claires',
    changes: [
      { kind: 'better', text: 'À propos, Accessibilité, Confidentialité, Crédits, Contact : textes raccourcis, repères chiffrés en tête, détails dans des sections qui se déplient.' },
      { kind: 'better', text: 'Nouveautés : les trois dernières versions restent visibles, les autres sont repliées.' },
      { kind: 'better', text: 'Confidentialité : bouton « Tout déplier » ; l’impression déplie tout.' },
    ],
  },
  {
    version: '1.33',
    date: '27 novembre 2026',
    iso: '2026-11-27',
    title: 'Code allégé, images gardées en mémoire',
    changes: [
      { kind: 'better', text: 'Les images du monstre et les voix du facteur restent en mémoire sur l’appareil : elles ne sont plus retéléchargées à chaque nouvelle version du site (utile sur un réseau d’école lent).' },
      { kind: 'better', text: 'Code interne nettoyé : fonctions inutilisées retirées, pages d’information, d’administration et quatre jeux (Chasse aux fautes, Course, Mémoire, Lexique) et leurs moteurs de dessin découpés en fichiers plus courts ; couleurs et polices du dessin regroupées en un seul endroit. Rien ne change à l’écran.' },
    ],
  },
  {
    version: '1.32',
    date: '27 novembre 2026',
    iso: '2026-11-27',
    title: 'La goutte garde la grotte',
    changes: [
      { kind: 'better', text: 'La goutte quitte le haut de l’accueil : elle attend maintenant à côté de la porte de la grotte, et seulement quand un élève est connecté.' },
      { kind: 'better', text: 'Ma goutte : l’écran principal ne montre plus que la goutte et ses soins ; Habiller, Goûters, Succès et Évolution s’ouvrent chacun dans sa propre vue.' },
      { kind: 'new', text: 'Sons doux quand on nourrit, caresse ou déballe un cadeau, avec un bouton pour couper le son (le même réglage que dans les jeux).' },
      { kind: 'fix', text: 'Le cadre de la goutte garde la même taille quand elle parle, mange ou réagit : plus rien ne bouge sur la page.' },
      { kind: 'better', text: 'Le choix du nom de la goutte est retiré pour l’instant.' },
    ],
  },
  {
    version: '1.31',
    date: '27 novembre 2026',
    iso: '2026-11-27',
    title: 'Niveau au choix, grotte épurée, goutte vivante',
    changes: [
      { kind: 'new', text: 'L’élève peut choisir un autre niveau pour ses parties libres (réviser ou prendre de l’avance) ; celui de sa classe reste la valeur par défaut.' },
      { kind: 'better', text: 'La grotte ne montre plus que le monstre, ses flèches et ses points de vie (égaux aux fautes) ; la courbe et l’équipe passent dans « Plus d’informations ».' },
      { kind: 'better', text: 'Le monstre grandit vraiment d’une forme à l’autre : la dernière est toujours la plus grande.' },
      { kind: 'new', text: 'Ma goutte : ventre et bonheur, 12 saveurs de friandises à collectionner, animation quand on la nourrit ou la caresse, cadeaux à déballer.' },
      { kind: 'better', text: 'Progression plus longue : les objets se gagnent en jouant régulièrement, pas en quelques parties.' },
    ],
  },
  {
    version: '1.30',
    date: '26 novembre 2026',
    iso: '2026-11-26',
    title: 'Fiche élève et pages plus claires',
    changes: [
      { kind: 'new', text: 'Espace enseignant : cliquez sur un élève pour ouvrir sa fiche (courbe de réussite, points à retravailler, points maîtrisés, exercices les plus ratés, régularité).' },
      { kind: 'new', text: 'Espace enseignant : un repère par élève (« En progrès », « Réussite basse », « N’a pas joué depuis 2 semaines ») et une liste « À suivre ».' },
      { kind: 'new', text: 'Administration : conseils exercice par exercice (à diminuer, à équilibrer, à améliorer) avec la marge d’incertitude de chaque chiffre.' },
      { kind: 'better', text: 'Pages enseignant, administration et informations : présentation plus aérée et plus lisible, même sur petit écran.' },
      { kind: 'fix', text: 'Repères des élèves calculés jeu par jeu (un élève n’est plus jugé sur une moyenne de jeux différents).' },
      { kind: 'fix', text: 'Erreurs d’une partie jouée sans réseau : gardées sur l’appareil et envoyées au retour de la connexion.' },
      { kind: 'fix', text: 'Administration : aucun conseil tiré de moins de 10 élèves, et marge d’incertitude plus juste.' },
      { kind: 'new', text: 'Espace enseignant : « Ce que la classe rate le plus », avec les mauvaises réponses les plus choisies.' },
      { kind: 'new', text: 'Fiche élève imprimable (deux pages A4), pour une réunion avec la famille.' },
      { kind: 'fix', text: 'Pendant les vacances de la classe, plus d’alerte « n’a pas joué depuis 2 semaines ».' },
      { kind: 'new', text: 'Résultats d’une séance : les questions les plus ratées, avec les mauvaises réponses les plus choisies.' },
      { kind: 'better', text: 'Administration : la page Équilibrage est rangée en quatre onglets (À régler, Réussite, Erreurs, Activité).' },
    ],
  },
  {
    version: '1.29',
    date: '23 novembre 2026',
    iso: '2026-11-23',
    title: 'La grotte en travaux',
    changes: [{ kind: 'better', text: 'La grotte est masquée le temps de la refaire. Les parties continuent de compter pour elle.' }],
  },
  {
    version: '1.27',
    date: '21 novembre 2026',
    iso: '2026-11-21',
    title: 'Le facteur se complète',
    changes: [
      { kind: 'new', text: 'Le facteur : extrait animé sur l’accueil (bouton « i »).' },
      { kind: 'new', text: 'Le facteur : « Mes progrès » et mots à revoir, reproposés dans les séances suivantes.' },
      { kind: 'better', text: 'Administration : statistiques par niveau de classe, par classe, activité et conseils de réglage.' },
    ],
  },
  {
    version: '1.26',
    date: '20 novembre 2026',
    iso: '2026-11-20',
    title: 'Grotte : bon compte',
    changes: [
      { kind: 'fix', text: 'La grotte n’affiche plus un chiffre qui change : elle attend la réponse de la classe.' },
      { kind: 'fix', text: 'Les parties d’avant la grotte de classe sont comptées (fichier de reprise à lancer).' },
    ],
  },
  {
    version: '1.25',
    date: '20 novembre 2026',
    iso: '2026-11-20',
    title: 'La grotte parle',
    changes: [
      { kind: 'fix', text: 'Le facteur nourrit enfin la grotte : colis ratés et rangés comptent comme dans les autres jeux.' },
      { kind: 'new', text: 'La créature de la grotte dit aux enfants de partir.' },
    ],
  },
  {
    version: '1.24',
    date: '20 novembre 2026',
    iso: '2026-11-20',
    title: 'Le facteur relié à la classe, textes plus courts',
    changes: [
      { kind: 'new', text: 'Le facteur : scores par niveau (avec bouton pour les effacer), séances de classe et record dans le tableau de bord enseignant.' },
      { kind: 'better', text: 'Textes raccourcis partout : consignes, cartes de l’accueil, pages d’information.' },
      { kind: 'better', text: 'Confirmation d’effacement dans la page (« Effacer » puis « Sûr ? »), à la place de la fenêtre du navigateur.' },
      { kind: 'better', text: 'Boutons, listes et champs d’au moins 44 px, pour les doigts sur tablette.' },
      { kind: 'better', text: 'La musique d’accueil respecte le réglage « Son ».' },
      { kind: 'better', text: 'Tapis du facteur plus léger pour les vieux ordinateurs.' },
      { kind: 'fix', text: '« À propos » présente bien tous les jeux.' },
      { kind: 'fix', text: 'Administrateurs : lancer serveur/mise-a-jour-facteur.sql en dernier.' },
    ],
  },
  {
    version: '1.23',
    date: '19 novembre 2026',
    iso: '2026-11-19',
    title: 'Le facteur : un jeu de lecture pour le CP',
    changes: [
      { kind: 'new', text: 'Le facteur (CP) : un colis-image avance sur le tapis, on le range dans la boîte qui porte son mot. Quatre niveaux, qui suivent les sons vus en classe.' },
      { kind: 'new', text: 'Le colis défile doucement (une trentaine de secondes) et refait un tour s’il arrive au bout, sans pénalité. Pas de vie : une boîte fausse se grise, le colis raté revient plus tard.' },
      { kind: 'new', text: 'Lettres muettes grisées (vach-e). Le mot est lu à voix haute une fois le colis rangé ; étoiles et record restent sur l’appareil.' },
    ],
  },
  {
    version: '1.22',
    date: '19 novembre 2026',
    iso: '2026-11-19',
    title: 'Un barème commun et une ambiance sonore',
    changes: [
      { kind: 'better', text: 'Barème commun : Course, Mémoire, Chasse aux fautes et Mots en orbite comptent comme Frappe ! (série ×1 à ×6, environ 100 points la bonne réponse). Les anciens records restent mais sont vite battus.' },
      { kind: 'better', text: 'Perdre une vie : Apprenti et Standard redescendent d’un palier, Expert repart de ×1. Aucun point retiré. Bonus de vitesse limité à 40 %, absent en orthographe.' },
      { kind: 'new', text: 'Accueil : musique douce, sans bouton, uniquement sur cette page.' },
      { kind: 'new', text: 'Mots en orbite a son « i » sur l’accueil : un extrait animé en 4 étapes.' },
      { kind: 'better', text: 'Son d’erreur plus doux.' },
      { kind: 'better', text: 'Difficulté du CP revue : Course sans gros calcul (tout sous 100, pas de retenue cachée), Mémoire limitée à 4 taches (5 en Expert) ; jusqu’à 6 au CE1 et 8 au CE2.' },
      { kind: 'fix', text: 'Administrateurs : lancer serveur/mise-a-jour-bareme.sql en dernier, sinon les parties à haut score sont refusées.' },
    ],
  },
  {
    version: '1.21',
    date: '19 novembre 2026',
    iso: '2026-11-19',
    title: 'Mots en orbite : taches d’encre et mots par classe',
    changes: [
      { kind: 'better', text: 'Les ennemis sont des taches d’encre avec leur mot dessous. Un toucher sur le bon mot suffit.' },
      { kind: 'better', text: 'Mots adaptés à chaque classe (nouveau niveau CE1, nouvelles familles au CM2) ; la difficulté règle la part de mots durs et de pièges.' },
    ],
  },
  {
    version: '1.20',
    date: '18 novembre 2026',
    iso: '2026-11-18',
    title: 'Nouveau jeu : Mots en orbite',
    changes: [
      { kind: 'new', text: 'Mots en orbite : un mot au centre, des mots qui arrivent de partout. On touche celui qui est un synonyme, un contraire ou de la même famille.' },
      { kind: 'new', text: 'Une bonne réponse lance une onde de choc ; le mot est découpé en préfixe, racine et suffixe, et le jeu accélère doucement.' },
      { kind: 'new', text: 'Mots du CE2 au CM2, trois difficultés, « Mots à revoir » sur l’appareil, classements, séances et grotte comme les autres jeux.' },
      { kind: 'better', text: '60 images par seconde, qualité réduite sur un ordinateur lent ; jouable au doigt, à la souris et au clavier.' },
    ],
  },
  {
    version: '1.19',
    date: '18 novembre 2026',
    iso: '2026-11-18',
    title: 'La grotte compte toutes les fautes',
    changes: [
      { kind: 'better', text: 'Toutes les fautes nourrissent le monstre de la classe, même sans bonne réponse ; hors connexion, elles sont envoyées au retour du réseau (rejouer mise-a-jour-grotte.sql).' },
      { kind: 'new', text: 'Observation d’un élève en lecture seule : son accueil, ses séances, sa grotte et toutes ses parties.' },
    ],
  },
  {
    version: '1.18',
    date: '18 novembre 2026',
    iso: '2026-11-18',
    title: 'Une grotte par classe, observation administrateur',
    changes: [
      { kind: 'new', text: 'Une grotte par classe : le même monstre sur tous les appareils, qui grandit avec les fautes de tous (mise à jour « grotte » du serveur nécessaire).' },
      { kind: 'new', text: 'L’administrateur observe en lecture seule une école, une grotte ou un élève ; chaque observation est notée.' },
      { kind: 'better', text: 'Les codes d’élèves ne sont plus lisibles depuis le navigateur, même par les enseignants.' },
    ],
  },
  {
    version: '1.17',
    date: '18 novembre 2026',
    iso: '2026-11-18',
    title: 'La grotte change d’ambiance',
    changes: [
      { kind: 'better', text: 'Une grotte sombre, lanterne en main, jusqu’au monstre d’encre ; il grossit avec chaque faute de l’année.' },
      { kind: 'new', text: 'Ambiance de caverne (coupée si le son est désactivé).' },
      { kind: 'better', text: 'Enseignant : on coche les classes qui descendent dans la grotte.' },
    ],
  },
  {
    version: '1.16',
    date: '18 novembre 2026',
    iso: '2026-11-18',
    title: 'Un compte plus facile à repérer',
    changes: [
      { kind: 'better', text: 'Une fois connecté, le nom, la classe et « Changer d’élève » (ou « Se déconnecter ») sont en haut à droite.' },
      { kind: 'better', text: '« Mes séances » et « Mon espace école » ont leur bouton sous le titre.' },
    ],
  },
  {
    version: '1.15',
    date: '18 novembre 2026',
    iso: '2026-11-18',
    title: 'Un accueil plus simple',
    changes: [
      { kind: 'better', text: 'Accueil allégé : « Élève » et « Enseignant » passent en haut à droite, le texte de présentation disparaît.' },
    ],
  },
  {
    version: '1.14',
    date: '18 novembre 2026',
    iso: '2026-11-18',
    title: 'La grotte de fin d’année',
    changes: [
      { kind: 'new', text: 'La grotte (élèves et enseignants connectés) : une créature d’encre grossit à chaque faute et faiblit à chaque règle retravaillée. En juin, la classe l’affronte.' },
    ],
  },
  {
    version: '1.13',
    date: '18 novembre 2026',
    iso: '2026-11-18',
    title: 'Codes d’élèves protégés',
    changes: [
      { kind: 'better', text: 'Le serveur ne garde plus les codes, seulement une empreinte : imprimez la fiche à la création ou au renouvellement.' },
      { kind: 'new', text: 'Bouton « Nouveaux codes pour la classe » pour réimprimer toutes les fiches.' },
    ],
  },
  {
    version: '1.12',
    date: '18 novembre 2026',
    iso: '2026-11-18',
    title: 'Fenêtres accessibles, connexion protégée',
    changes: [
      { kind: 'better', text: 'Fenêtres pilotables au clavier (focus gardé, Échap ferme) ; onglets et réglages aux flèches.' },
      { kind: 'better', text: 'Session élève de 30 jours, prolongée tant qu’il joue ; connexion et espace enseignant refusés dans une page d’un autre site.' },
      { kind: 'fix', text: 'Le site hors ligne se met à jour tout seul à chaque version.' },
    ],
  },
  {
    version: '1.11',
    date: '18 novembre 2026',
    iso: '2026-11-18',
    title: 'Serveur plus sûr, données mieux gardées',
    changes: [
      { kind: 'better', text: 'Limites d’envoi comptées sur l’heure de réception du serveur.' },
      { kind: 'new', text: 'Code d’invitation pour créer une école ; rappel dès le 15 juin pour exporter puis effacer les résultats.' },
      { kind: 'better', text: 'Parties et élèves inactifs depuis plus de 13 mois effacés automatiquement.' },
    ],
  },
  {
    version: '1.10',
    date: '17 novembre 2026',
    iso: '2026-11-17',
    title: 'Mémoire d’encre plus lisible',
    changes: [
      { kind: 'fix', text: 'Mémoire d’encre : menu à la bonne taille en Full HD ; titre toujours visible.' },
    ],
  },
  {
    version: '1.9',
    date: '17 novembre 2026',
    iso: '2026-11-17',
    title: 'Tableaux triables, écrans plus lisibles',
    changes: [
      { kind: 'new', text: 'Tableaux enseignant et administration : un clic sur une colonne trie, au clavier comme à la souris.' },
      { kind: 'better', text: 'Tableau enseignant plus lisible : quatre fois plus d’élèves visibles, sans glisser sur le côté.' },
      { kind: 'fix', text: 'Menus, aides, scores et progrès sans défilement, même en texte très grand ; bulles « i » entières à l’écran.' },
    ],
  },
  {
    version: '1.8',
    date: '17 novembre 2026',
    iso: '2026-11-17',
    title: 'Menus harmonisés, « Mes progrès » partout',
    changes: [
      { kind: 'better', text: 'Chasse aux fautes : même menu que les autres jeux. Mémoire d’encre : menu entier sans défilement.' },
      { kind: 'new', text: '« Mes progrès » dans tous les jeux : dernières parties, règles et lettres à revoir, entraînement ciblé. Tout reste sur l’appareil, effaçable.' },
      { kind: 'better', text: 'Bulles « i » : étapes à ton rythme (Précédent / Suivant), taille fixe, exemple et son à chaque étape.' },
    ],
  },
  {
    version: '1.7',
    date: '17 novembre 2026',
    iso: '2026-11-17',
    title: 'Suivi des exercices',
    changes: [
      { kind: 'new', text: 'Course et Chasse aux fautes comptent, de façon anonyme, les calculs et phrases les plus ratés.' },
      { kind: 'new', text: 'Administration : onglet « Équilibrage » (réussite par niveau face à l’objectif, exercices les plus ratés, export CSV).' },
    ],
  },
  {
    version: '1.6',
    date: '17 novembre 2026',
    iso: '2026-11-17',
    title: 'Chasse aux fautes, nouvelle version',
    changes: [
      { kind: 'new', text: 'Chaque créature écrit sa phrase sous tes yeux ; bonne réponse, la phrase est corrigée au stylo rouge ; erreur, la créature crache son encre.' },
      { kind: 'better', text: 'Nouveaux sons, mise en page identique sur tous les écrans, jeu plus sobre (bonus et collection retirés).' },
      { kind: 'better', text: 'Pied de page sur une seule ligne.' },
    ],
  },
  {
    version: '1.5',
    date: '17 novembre 2026',
    iso: '2026-11-17',
    title: 'Exercices calés sur les programmes',
    changes: [
      { kind: 'better', text: 'Course à l’encre : calculs conformes aux programmes 2024 (CP–CE2) et 2025 (CM1–CM2) ; pourcentages retirés du cours moyen.' },
      { kind: 'better', text: 'Un calcul sur quatre reprend une page précédente ; les fausses réponses sont les vraies erreurs d’élèves.' },
      { kind: 'new', text: 'Chasse aux fautes : près de 300 phrases du CE1 au CM2, avec révision de l’année précédente ; règle « Le Caméléon » dès le CE2.' },
      { kind: 'better', text: 'Au CM1 et CM2 : accords à sujet éloigné ou inversé, participe passé.' },
    ],
  },
  {
    version: '1.4',
    date: '17 novembre 2026',
    iso: '2026-11-17',
    title: 'Un accueil qui explique le site',
    changes: [
      { kind: 'better', text: 'L’accueil présente le site en une phrase et montre les jeux avant de choisir sa classe.' },
    ],
  },
  {
    version: '1.3',
    date: '17 novembre 2026',
    iso: '2026-11-17',
    title: 'Les pages d’information',
    changes: [
      { kind: 'new', text: 'Pages Nouveautés, À propos, Accessibilité, Crédits et Contact ; numéro de version en bas de page.' },
    ],
  },
  {
    version: '1.2',
    date: '17 novembre 2026',
    iso: '2026-11-17',
    title: 'Trois difficultés par classe',
    changes: [
      { kind: 'better', text: 'Apprenti, Standard et Expert recalibrés dans les quatre jeux, du CP au CM2.' },
      { kind: 'new', text: 'Mémoire d’encre : trois difficultés, classement séparé. Chasse aux fautes ouverte au CE1 et au CE2.' },
      { kind: 'new', text: 'Espace administrateur en lecture seule, avec journal.' },
      { kind: 'fix', text: 'Téléphone en paysage : la Course se met en pause au lieu de laisser la plume toucher une réponse.' },
    ],
  },
  {
    version: '1.1',
    date: '16 novembre 2026',
    iso: '2026-11-16',
    title: 'Chasse aux fautes, séances, protection des données',
    changes: [
      { kind: 'new', text: 'Chasse aux fautes (orthographe) et séances de classe (un jeu, un nombre d’essais limité).' },
      { kind: 'new', text: 'Classe choisie à l’accueil : seuls les jeux de son âge apparaissent. Bouton « i » : un extrait animé par jeu.' },
      { kind: 'new', text: 'Page Confidentialité, note pour les familles, mentions légales.' },
      { kind: 'better', text: 'Parties vérifiées par le serveur ; le site ne contacte que son serveur. Textes d’au moins 14 px, boutons d’au moins 44 px.' },
      { kind: 'better', text: 'Tests automatiques avant chaque mise en ligne ; suppression sécurisée du compte enseignant.' },
    ],
  },
  {
    version: '1.0',
    date: '15 novembre 2026',
    iso: '2026-11-15',
    title: 'Ouverture d’Atelier',
    changes: [
      { kind: 'new', text: 'Frappe !, Course à l’encre et Mémoire d’encre.' },
      { kind: 'new', text: 'Comptes enseignants, classes, codes d’élève et classements, sur un serveur hébergé en France.' },
      { kind: 'new', text: 'Installable comme une application, utilisable sans connexion, fluide sur les ordinateurs anciens.' },
    ],
  },
];

/** Numéro de version affiché dans le pied de page. */
export const APP_VERSION = RELEASES[0].version;

const SEEN_KEY = 'atelier.news.seen.v1';

/** Vrai tant que la dernière version n'a pas été lue sur cet appareil (sert au petit repère « nouveau »). */
export function hasUnreadNews(): boolean {
  try {
    return localStorage.getItem(SEEN_KEY) !== APP_VERSION;
  } catch {
    return false;
  }
}

export function markNewsRead() {
  try {
    localStorage.setItem(SEEN_KEY, APP_VERSION);
  } catch {
    /* stockage refusé : le repère reste affiché, sans gravité */
  }
}
