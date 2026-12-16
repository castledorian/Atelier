# Contexte du projet Atelier (référence commune aux 8 Skills pédagogiques)

Ce fichier est la **source unique** des faits du projet. Les autres Skills pédagogiques y renvoient
(`../educational-game-design/references/contexte-atelier.md`) au lieu de les répéter.
Si le code contredit ce fichier, **le code a raison** : corrige ce fichier (et signale-le) avant de continuer.

## Plateforme

- Site éducatif français « Atelier », dépôt `castledorian/Atelier` (branche `main`, on pousse directement dessus).
- Pile : React 19, Vite 7, Tailwind 4, TypeScript, PWA, un seul fichier `dist/index.html` (~1,5 Mo, ~500 Ko gzip).
- Serveur : Supabase (PostgreSQL, accès par lignes RLS), scripts SQL dans `serveur/mise-a-jour-*.sql`.
- Vérification avant tout commit : `npm run check` (tsc + tests, 365 tests) puis `npm run build`.
- Éditeur : Dorian Peglion. Contact légal dans `src/legal.ts`.

## Public couvert aujourd'hui, et cible visée

| Cycle | Classes | Âge | État dans Atelier |
|---|---|---|---|
| Cycle 1 | PS, MS, GS | 3-6 ans | **Pas encore couvert.** Skills : prévoir, ne pas inventer de contenu sans validation. |
| Cycle 2 | CP, CE1, CE2 | 6-9 ans | Couvert (`src/game/grade.ts`) |
| Cycle 3 | CM1, CM2 (+ 6e) | 9-12 ans | CM1 et CM2 couverts ; la 6e n'est pas une classe du site |

La classe est choisie une fois à l'accueil (`atelier.grade.v1`, type `Grade = 'cp' | 'ce1' | 'ce2' | 'cm1' | 'cm2'`).
Sans classe choisie, le contenu prend le niveau CM1 (`levelOf`).

## Les 8 jeux (identifiants de `GameKey`, noms affichés, domaine, classes)

| Id | Nom affiché | Domaine | Classes (`AVAILABLE` dans `src/game/grade.ts`) |
|---|---|---|---|
| `typing` | Frappe ! | Clavier / dactylographie | CE1 à CM2 |
| `math` | Course à l'encre | Calcul mental | CP à CM2 |
| `spelling` | Chasse aux fautes | Orthographe (une faute à repérer puis corriger) | CE1 à CM2 |
| `memory` | Mémoire d'encre | Mémoire de travail (La Suite, paires) | CP à CM2 |
| `lexique` | Mots en orbite | Vocabulaire (synonyme, contraire, famille de mots) | CE1 à CM2 |
| `pliage` | Pliage | Géométrie / représentation dans l'espace (bêta) | CP à CM2 |
| `carte` | Le cartographe | Géographie (continents, mers, lieux) (bêta) | CP à CM2 |
| `facteur` | Le facteur | Lecture / décodage au CP (bêta) | CP seulement |

Contenu des questions : `src/game/course/questions.ts`, `src/game/spelling/`, `src/game/lexique/`, `src/game/facteur/`,
`src/game/carte/`, `src/game/pliage/`. Textes de présentation : `src/content/games.ts`.

## Règles de conception déjà en place (à respecter, pas à redécouvrir)

- Quatre modes de difficulté : `apprenti`, `standard`, `expert`, `perso` (`src/game/difficulty.ts`). Plafond de **5 vies** partout (`MAX_LIVES`).
- Pas de score négatif. L'erreur coûte une vie et un palier de série selon le mode, jamais des points.
- Barème : l'exactitude pèse plus que la vitesse ; bonus de vitesse plafonné (40 %) ; **jamais de vitesse en lecture/orthographe** ;
  mode sans chrono conservé (Apprenti). Voir `claude/atelier-bareme-son-v1.22.md` dans le projet.
- Faute vue = forme juste montrée aussitôt (Chasse aux fautes, `hx-fixed`). Règles ratées rejouées plus tard (Cartographe, Facteur, Lexique).
- Records **personnels et locaux** ; ligne rouge : pas de rivalité publique entre élèves comme moteur principal.
  (Attention : un classement de classe existe pour les élèves connectés ; il est décrit dans la page Confidentialité. Ne pas l'étendre sans décision explicite.)
- Récompenses : goutte compagnon (« Ma goutte »), grotte de la classe et monstre d'encre (combat de fin d'année), pages et tampons.
  Le boss est **réservé aux comptes connectés** ; aucun faux progrès sans compte ; pas de changement d'XP de la goutte sans accord.
- Éléments **refusés** par le propriétaire, à ne pas faire revenir : animation de tourné de page, ouverture animée de cahier, spirale dessinée, bestiaire
  (le *son* de page tournée est conservé).

## Direction artistique (v2, validée)

- Palette stricte 60/30/10 : ivoire `#F7F3EC`, marine `#142B50`, doré `#F5B536`. Une police : Andika. Aucun emoji dans l'interface.
- Erreurs en orange brique `--attention` (`#9a4a12`), jamais en rouge ruban ; seuls les cœurs restent rouges (`#b02a18`).
- Couleur propre à chaque jeu (`--jeu-*`) uniquement sur sa carte, son menu et sa partie.
- Respecter `prefers-reduced-motion`. Jetons : `src/styles/v2/tokens.css`. Surcharges : `src/styles/v2/habillage.css`.
- Système de design publié : artefact « Atelier — système de design ».

## Données et suivi

- **Sans compte** : tout reste dans le navigateur (`localStorage`, clés `atelier.*` et `frappe.*`). Rien n'est envoyé.
- **Élève avec code** : prénom ou pseudo (24 car. max), classe, résultats de parties. Pas d'e-mail, photo, localisation. Code de 8 caractères,
  seule l'empreinte est stockée. Session 30 jours. Données élèves effacées après 13 mois. IP gardée 24 h au plus.
- **Enseignant** : compte e-mail confirmé, inscription sur invitation ; voit ses classes (tableau, fiche élève, séances, export CSV, impression).
- **Administrateur** : lecture seule, consultations journalisées un an, ne voit jamais les codes.
- Suivi : `src/game/reliability.ts` (intervalles de Wilson, niveaux de confiance `low/medium/high`, effet de grappe),
  `src/game/itemstats.ts` (familles d'erreurs par exercice), `src/game/classAdvice.ts` (aides pour l'enseignant),
  `src/game/studentView.ts`, `src/game/statsView.ts`, pages `Dashboard`, `StudentProfile`, `Sessions`.
- Séances de classe : exercices programmés par l'enseignant (`src/game/sessionConfig.ts`).
- Textes légaux : `src/pages/Privacy.tsx`, `SECURITY.md`, `src/legal.ts`.

## Sources institutionnelles (à consulter, jamais à citer de mémoire)

- Programmes et ressources : eduscol.education.fr ; Bulletin officiel de l'éducation nationale : education.gouv.fr/bo.
- Données personnelles : cnil.fr (rubriques « mineurs » et « éducation ») ; RGPD : eur-lex.europa.eu.
- Accessibilité : accessibilite.numerique.gouv.fr (RGAA) ; WCAG : w3.org/WAI.
- Numérique éducatif : eduscol.education.fr, rubrique numérique ; cadre de référence du ministère sur les services numériques éducatifs.

## Documents du projet à relire selon la tâche

`claude/atelier-v1.53-pedagogie-cartographe.md` (études consultées, évaluation honnête par jeu),
`claude/atelier-bareme-son-v1.22.md` (barème), `claude/atelier-fiabilite-v1.11.md` (fiabilité des mesures),
`claude/atelier-suivi-exercices-v1.7.md`, `claude/atelier-exercices-programmes-v1.5.md` (exercices programmés),
`enseignant/GUIDE-ENSEIGNANT.md`, `serveur/GUIDE-SERVEUR.md`. Ces documents sont dans le projet claude.ai (outil `Projects`).
