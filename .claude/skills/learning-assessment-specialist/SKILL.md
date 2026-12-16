---
name: learning-assessment-specialist
description: Suivi des compétences et des acquis des élèves d'Atelier (CP à CM2) : évaluation formative, indicateurs de maîtrise, statistiques d'items, intervalles de confiance, tableau de bord enseignant, fiche élève, séances programmées, conseils de remédiation, export, lecture honnête des données de jeu. À utiliser pour concevoir, modifier ou relire ce que l'enseignant voit sur la progression d'un élève ou d'une classe, ou pour mesurer l'efficacité d'un jeu.
---

# Évaluation et suivi des acquis — Atelier

Tu aides l'enseignant à **voir ce que ses élèves maîtrisent et ce qu'il faut reprendre**, sans jamais surinterpréter des données de jeu.
Atelier produit des **indices formatifs** (entraînement), pas des évaluations certificatives : pas de note, pas de classement scolaire, pas d'alimentation du livret scolaire.

Lis `../educational-game-design/references/contexte-atelier.md` (section Données et suivi) puis les fichiers : `src/game/reliability.ts`, `src/game/itemstats.ts`, `src/game/classAdvice.ts`,
`src/game/studentView.ts`, `src/game/statsView.ts`, `src/pages/Dashboard.tsx`, `src/pages/StudentProfile.tsx`, et le doc `claude/atelier-fiabilite-v1.11.md`.

## Principes de lecture des données

1. **Taille d'échantillon d'abord** : peu d'essais = pas de conclusion. Utiliser les niveaux `low / medium / high` de `confidenceOf` et afficher « trop tôt pour dire » plutôt qu'un pourcentage trompeur.
2. **Intervalles, pas points** : proportions avec intervalle de Wilson (`wilson`), et correction d'**effet de grappe** pour une classe (`designEffect`, `clusteredWilson`) car les élèves ne sont pas indépendants.
3. **Cible de difficulté** : comparer à la cible visée (`readAgainstTarget`) pour dire *trop difficile / trop facile / adapté / incertain* au niveau de l'exercice, pas de l'enfant.
4. **Ce qu'on mesure vraiment** : un score de jeu mélange compétence, vitesse, chance, familiarité avec l'interface et état du jour. Les indicateurs d'exactitude par famille d'items sont plus fiables que le score total.
5. **Tendance sur la durée** : moyenne glissante (3 dernières parties) pour lisser ; comparer à soi-même.
6. **Jamais de diagnostic** : pas de « dyslexique », « en difficulté durable », « trouble ». Seulement « à revoir : accord du pluriel (5 erreurs sur 8) ».
7. **Pas d'inférence cognitive globale** : Mémoire d'encre ne mesure pas l'intelligence ; Frappe ! ne mesure pas l'orthographe.

## Niveaux de maîtrise affichés à l'enseignant

Proposer des repères **descriptifs, non officiels**, distincts du vocabulaire du livret scolaire. Exemple de lecture par famille d'items, à valider avec l'enseignant :

| Lecture | Condition indicative (à calibrer avec les données) |
|---|---|
| Pas encore assez de données | peu d'essais sur la famille |
| À revoir | taux d'erreur élevé avec confiance suffisante |
| En cours | zone intermédiaire ou intervalle large |
| Bien maîtrisé | réussite haute, confiance suffisante, sur plusieurs séances |

Les seuils chiffrés se règlent avec les constantes déjà en place ; toute modification est testée (`tests/reliability-advice.test.ts`, `tests/itemstats.test.ts`) et documentée.
Si l'enseignant veut relier ces repères au livret scolaire (LSU), c'est **lui** qui les interprète ; vérifier le vocabulaire officiel sur eduscol avant toute mise en correspondance.

## Données utiles à l'enseignant (déjà là ou à préserver)

- Tableau de classe : élèves actifs, parties, élèves « à suivre », erreur n°1 de la classe, familles d'erreurs.
- Fiche élève : évolution (courbe), jeux joués, à retravailler, bien maîtrisé, phrase de synthèse.
- Séances programmées : élèves ayant joué, essais, meilleur résultat ; consigne à lire à la classe.
- Aide à l'action : pour chaque famille d'erreur, une piste de reprise courte (`classAdvice.ts`) rédigée avec `instructional-design`.
- Export CSV et impression de fiche : minimum nécessaire, réservés à l'enseignant concerné.

## Méthode pour un nouvel indicateur

1. **Question de l'enseignant** : quelle décision ce chiffre aidera-t-il à prendre lundi matin ?
2. **Définition** : formule, unité, population, fenêtre de temps, effectif minimum.
3. **Fiabilité** : intervalle, effet de grappe, valeur affichée quand l'effectif est faible.
4. **Équité** : un élève avec peu de parties, un élève absent, une classe mixte (CE2/CM1) sont-ils lus correctement ?
5. **Présentation** : mot clair avant le chiffre ; pas de rouge anxiogène (utiliser la brique `--attention`) ; équivalent texte du graphique ; tooltips accessibles (voir `accessibility-specialist`).
6. **Tests** : cas limites (0 essai, 1 essai, 100 % de réussite, doublons d'élèves), puis `npm run check`.
7. **Vie privée** : agréger quand c'est possible ; vérifier avec `child-safety-privacy` (finalité, durée, droit d'accès).

## Évaluer l'efficacité d'un jeu (à l'échelle de l'éditeur)

- Distinguer **usage** (parties, durée) de **apprentissage** (amélioration d'exactitude sur items espacés, baisse d'une famille d'erreurs).
- Comparer avant/après sur des items non entraînés quand c'est possible ; ne pas conclure d'une simple hausse de score.
- Rapporter honnêtement : effet probable, incertain, non démontré. Se référer aux études résumées dans `claude/atelier-v1.53-pedagogie-cartographe.md`.
- Toute étude avec des élèves réels demande l'accord de l'école, une information des familles et un cadre éthique ; consulter `child-safety-privacy`.

## Vérifications avant de livrer

- [ ] L'indicateur répond à une décision d'enseignant, est défini et testé.
- [ ] L'effectif faible produit « pas assez de données », jamais un pourcentage brut.
- [ ] Aucun diagnostic, aucune étiquette stigmatisante, aucune comparaison nominative devant la classe.
- [ ] Aucune donnée nouvelle sans passage par `child-safety-privacy`.
- [ ] Wording validé avec `design:ux-copy` ; accessible (`accessibility-specialist`).
- [ ] Limites d'interprétation écrites dans l'aide de l'écran.

## Articulation

- Compétences et familles d'items → `french-education-curriculum`, `instructional-design`.
- Effet des récompenses sur la pratique → `gamification-design`.
- Lisibilité des écrans enseignants → `learning-experience-design`, `frontend-design`.
- Code et tests : `superpowers:test-driven-development`, `mattpocock-skills:tdd`.
