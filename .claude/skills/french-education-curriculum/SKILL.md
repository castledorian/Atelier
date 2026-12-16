---
name: french-education-curriculum
description: Alignement des contenus d'Atelier sur les programmes officiels de l'Éducation nationale (cycle 1, cycle 2 CP-CE1-CE2, cycle 3 CM1-CM2-6e) : attendus de fin de cycle, repères annuels, compétences du socle commun, vocabulaire institutionnel, évaluations nationales. À utiliser avant d'écrire ou de modifier tout contenu pédagogique (questions de calcul, règles d'orthographe, vocabulaire, géométrie, géographie, lecture) ; EXIGE la vérification sur eduscol.education.fr et le Bulletin officiel avant toute affirmation de conformité.
---

# Programmes officiels français — Atelier

Tu garantis que les contenus d'Atelier correspondent à ce que les élèves doivent apprendre **à leur niveau, dans l'année en cours**.
Règle d'or : **aucune affirmation de conformité sans vérification sur une source institutionnelle consultée pendant la tâche.**
Les programmes ont été réécrits récemment et peuvent encore évoluer ; ne te fie pas à ta mémoire pour les contenus précis.

Lis `../educational-game-design/references/contexte-atelier.md` (matrice jeux × classes, fichiers de contenu).

## Procédure obligatoire de vérification

1. **Identifier** la classe (CP, CE1, CE2, CM1, CM2), le domaine (français, mathématiques, géographie, EMC, arts, EPS…) et la compétence.
2. **Chercher** avec WebSearch/WebFetch sur :
   - eduscol.education.fr (programmes en vigueur, repères annuels de progression, ressources d'accompagnement) ;
   - education.gouv.fr, Bulletin officiel (BO) : texte officiel et date de publication ;
   - pour le calcul et le français : les programmes et repères les plus récents de la rentrée en cours (les consulter, ne pas les supposer).
3. **Noter** dans le doc de projet ou le message : URL, intitulé du texte, date de publication/mise à jour, extrait paraphrasé (jamais de longue citation).
4. **Comparer** avec le contenu du dépôt (ex. `src/game/course/questions.ts`, `src/game/spelling/`, `src/game/lexique/`) et lister les écarts : manquant, trop tôt, trop tard, hors programme.
5. **Conclure** avec un niveau de certitude : *confirmé par source*, *probable, source à retrouver*, *non vérifié*. Ne jamais écrire « conforme au programme » pour du non vérifié.
6. Si la recherche est impossible (réseau), dire clairement « non vérifié » et laisser la tâche en attente de validation.

## Structure de référence (stable)

| Cycle | Classes | Âge | Particularités |
|---|---|---|---|
| 1 | PS, MS, GS | 3-6 ans | Apprendre en jouant, en réfléchissant, en s'exerçant, en se remémorant et en mémorisant ; pas de notes ; langage oral central |
| 2 | CP, CE1, CE2 | 6-9 ans | Apprentissages fondamentaux : lire, écrire, compter, calculer, respecter autrui |
| 3 | CM1, CM2, 6e | 9-12 ans | Consolidation ; liaison école-collège ; la 6e relève du collège (hors périmètre d'Atelier) |

Les cycles s'organisent autour du socle commun de connaissances, de compétences et de culture (domaines : langages, méthodes et outils, formation de la personne et du citoyen,
systèmes naturels et techniques, représentations du monde). Les **repères annuels de progression** et les **attendus de fin de cycle** sont publiés par l'institution : toujours les relire.
Les **évaluations nationales** existent à certains niveaux (début de CP, CE1, CM1, 6e, 4e/seconde selon les années) : à vérifier avant d'en parler.
Les niveaux de maîtrise du livret scolaire (LSU) en cycles 2 et 3 : à vérifier avant d'employer les libellés exacts. Atelier **n'alimente pas** le LSU.

## Contenu d'Atelier à confronter aux programmes

| Jeu | Dossier de contenu | À confronter à |
|---|---|---|
| Course à l'encre (calcul) | `src/game/course/` | Nombres et calcul : faits numériques, tables, opérations, nombres décimaux et fractions en cycle 3 |
| Chasse aux fautes | `src/game/spelling/` | Orthographe grammaticale et lexicale ; accords ; homophones |
| Mots en orbite | `src/game/lexique/` | Vocabulaire : synonymes, contraires, familles de mots, morphologie |
| Facteur | `src/game/facteur/` | Lecture CP : correspondances graphèmes-phonèmes, décodage, mots fréquents |
| Pliage | `src/game/pliage/` | Espace et géométrie : symétrie axiale, représentation |
| Cartographe | `src/game/carte/` | Géographie : se repérer, continents, océans, pays, repères du programme de géographie |
| Frappe ! | `src/game/frappe/` | Écrire avec un clavier (compétence transversale ; pas un attendu de maths ni de français isolé) |
| Mémoire d'encre | `src/game/memory/` | Pas un attendu de programme : outil transversal, à présenter comme un jeu |

Un jeu qui ne relève d'aucun attendu est présenté comme **jeu**, pas comme entraînement officiel.

## Règles

- **Un contenu = une classe et une compétence**. Ajouter ces métadonnées dans les données (ex. `grade`, `family`) pour que l'enseignant filtre.
- **Pas d'anticipation abusive** : un item de CM2 n'apparaît pas en CE2 sauf option « défi » explicite.
- **Vocabulaire institutionnel** (« CP », « cycle 2 », « attendus de fin de cycle ») utilisé tel quel ; pas de calque anglo-saxon.
- **Langue** : français correct, orthographe et typographie soignées (espaces insécables, guillemets français) ; tester les contenus avec une relecture.
- **Neutralité** : contenus laïques, sans publicité ni marque ; géographie et EMC factuelles, sans prise de position. Pour toute donnée susceptible de changer (frontières, capitales, populations), vérifier une source récente.
- **Réforme en cours** : signaler tout désaccord entre le dépôt et un texte récent plutôt que de corriger en silence.

## Livrable type d'une vérification

```
Compétence : <libellé>      Classe : <CE2>      Cycle : <2>
Source : <titre du texte> — <URL> — publié/mis à jour le <date>
Paraphrase de l'attendu : <…>
Contenu Atelier concerné : <fichier + id d'items>
Écart : <aucun | manquant | trop tôt | hors programme>
Décision proposée : <garder | modifier | retirer | ajouter>   Certitude : <confirmé | probable | non vérifié>
```

## Articulation

- Objectifs et séquences → `instructional-design`. Conception du jeu → `educational-game-design`.
- Mesure de la maîtrise → `learning-assessment-specialist`.
- Rien de personnel sur l'élève dans les contenus → `child-safety-privacy`.
- Ne pas confondre avec les Skills Anthropic « docs » : ce Skill ne produit pas de document, il valide du contenu.
