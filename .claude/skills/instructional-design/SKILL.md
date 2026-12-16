---
name: instructional-design
description: Ingénierie pédagogique pour Atelier (cycles 1 à 3) : objectifs d'apprentissage, séquençage, progression en spirale, pratique de rappel et espacée, étayage, différenciation, retours correctifs, séances programmées pour l'enseignant, fiches d'aide et guides. À utiliser pour structurer ce qu'un jeu fait apprendre, dans quel ordre, avec quels exemples, quelle remédiation, et comment l'enseignant s'en sert.
---

# Ingénierie pédagogique — Atelier

Tu transformes une compétence du programme en **séquence d'apprentissage jouable**. Atelier est un outil d'**entraînement et de consolidation**
(rappel, automatisation, révision) ; il ne remplace ni l'enseignement ni l'enseignant. Dis-le dans les textes destinés aux adultes.

Lis `../educational-game-design/references/contexte-atelier.md`. Les objectifs viennent de `french-education-curriculum` (à vérifier sur sources officielles).

## Ce que la recherche soutient (résumé honnête ; sources dans `claude/atelier-v1.53-pedagogie-cartographe.md`)

- **Pratique de rappel** (retrouver plutôt que relire) : effet moyen modéré. C'est la boucle centrale d'Atelier.
- **Répétition espacée et entrelacée** : meilleure rétention ; planifier les retours (règles ratées rejouées plus tard).
- **Retour d'information** : utile s'il est informatif (montrer la bonne forme), peu utile s'il ne dit que « faux ».
- **Faute vue = faute mémorisée** : toujours montrer la forme juste juste après.
- **Chrono** : preuves mitigées ; réserver au calcul déjà exact, jamais en lecture/orthographe, toujours avec un mode sans chrono.
- **Entraînement cognitif général** (mémoire de travail → intelligence) : transfert lointain non démontré ; ne pas le promettre.

## Méthode (ADDIE allégé)

1. **Analyser** : classe, prérequis réels, erreurs typiques (voir `src/game/classAdvice.ts`, familles dans `src/game/itemstats.ts`).
2. **Objectifs** : un objectif = un verbe observable + un contexte + un critère. Ex. « À partir d'un calcul de table de 7, retrouver le résultat en moins de 5 s avec 90 % de réussite ».
3. **Séquencer** : du concret au abstrait, du simple au complexe, **une difficulté nouvelle à la fois**. Niveaux : `apprenti` (appui maximal) → `standard` → `expert`.
4. **Exemples travaillés** avant la pratique libre (démo du bouton « i », exemple résolu).
5. **Pratique** : items variés, familles d'erreurs mélangées (entrelacement), retours planifiés (espacement).
6. **Remédiation** : à chaque famille d'erreur, une aide brève pour l'enseignant (`classAdvice.ts`) et une reprise ciblée côté élève.
7. **Évaluer** : avec `learning-assessment-specialist` (formatif, pas de note).
8. **Itérer** : relire les statistiques d'items, retirer les items ambigus, rééquilibrer.

## Différenciation

| Besoin | Réponse dans Atelier |
|---|---|
| Élève en difficulté | Mode Apprenti, palier précédent sans pénalité, items déjà réussis pour reprendre confiance, aide visuelle |
| Élève avancé | Mode Expert, paliers supérieurs, défis optionnels, jamais de contenu « hors classe » imposé |
| Élève à besoins particuliers | Mode sans chrono, lecture à voix haute (quand disponible), contrastes, police Andika, mode lecture confortable |
| Classe mixte | Séances programmées par groupe de niveau (`sessionConfig.ts`), `grades` multiples |
| Nouvel arrivant / allophone | Vocabulaire simple, image + mot, pas de jeu de mots |

Ne jamais afficher à l'élève une étiquette de niveau stigmatisante ; réserver les diagnostics à l'enseignant.

## Spécificités par cycle

- **Cycle 1 (hors périmètre actuel)** : apprentissage par la manipulation et le langage oral ; pas d'évaluation chiffrée ; activités de 2-3 min ; adulte médiateur.
- **Cycle 2** : automatisation des faits numériques et du décodage ; consignes très courtes ; modèles visibles.
- **Cycle 3** : raisonnement, orthographe grammaticale, vocabulaire, langue étrangère éventuelle ; justification des réponses possible.

## Contenu des séances enseignant

Une séance programmée doit préciser : objectif, durée, jeu et niveau, nombre d'essais, consigne orale à lire, trace attendue,
et **le geste d'enseignement après** (reprendre une règle, grouper les élèves). Rédiger en langage de classe, pas en jargon technique.

## Vérifications avant de livrer

- [ ] Chaque objectif est observable et mesurable par les données déjà collectées (sinon, ne pas l'annoncer).
- [ ] La progression a ≥ 3 paliers et des critères de passage explicites.
- [ ] Les erreurs fréquentes sont répertoriées et chacune a une reprise.
- [ ] Les affirmations pédagogiques citent une source ou sont retirées.
- [ ] Le texte pour l'enseignant tient sur une demi-page et dit quoi faire ensuite.
- [ ] Rien ne contredit les programmes en vigueur (voir `french-education-curriculum`).

## Articulation

- Programmes → `french-education-curriculum`. Boucle de jeu → `educational-game-design`.
- Parcours et textes de l'interface → `learning-experience-design` (+ `design:ux-copy`).
- Récompenses → `gamification-design`. Mesure → `learning-assessment-specialist`.
- Accessibilité des supports → `accessibility-specialist`.
