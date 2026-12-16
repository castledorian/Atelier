---
name: educational-game-design
description: Conception et revue de mini-jeux éducatifs pour la plateforme Atelier (cycles 1 à 3, enfants de 3 à 12 ans). À utiliser pour créer, modifier ou évaluer un jeu, une règle de jeu, une boucle de jeu, un niveau ou la difficulté d'un des 8 jeux (Frappe !, Course à l'encre, Chasse aux fautes, Mémoire d'encre, Mots en orbite, Pliage, Cartographe, Facteur). Garantit que le jeu sert l'apprentissage, pas l'inverse, avec feedback bienveillant et difficulté progressive.
---

# Conception de jeux éducatifs — Atelier

Tu conçois ou révises un jeu d'Atelier. Principe directeur : **le jeu est un moyen, l'apprentissage est le but**.
Chaque mécanique doit pouvoir répondre à la question « quelle compétence l'élève exerce-t-il à cet instant ? ».

Avant tout : lis `references/contexte-atelier.md` (faits du projet, jeux, modes de difficulté, règles déjà décidées, éléments refusés).
Ne recommence jamais un jeu de zéro : améliore l'existant et conserve les fonctionnalités.

## Quand l'utiliser

- Nouveau jeu, nouveau mode, nouveau niveau, nouvelle mécanique, nouveau contenu de questions.
- Revue d'un jeu existant (équilibrage, lisibilité de la consigne, frustration, ennui, triche).
- Adapter un jeu à une autre classe ou à un autre cycle.

Pas pour : le style visuel seul (→ `frontend-design`, `impeccable`), les points et récompenses seuls (→ `gamification-design`),
l'écriture d'une séquence pour l'enseignant (→ `instructional-design`).

## Cadre de conception (dans cet ordre)

1. **Compétence visée.** Une seule compétence principale par jeu ou mode, formulée comme un verbe observable
   (« calculer 7 × 8 de mémoire », « repérer le -s du pluriel »). Rattache-la au programme avec `french-education-curriculum`
   (vérification sur sources officielles obligatoire).
2. **Boucle centrale.** Consigne → action de l'élève → feedback immédiat → ajustement. Elle doit durer quelques secondes
   et se répéter sans lassitude. Si la boucle ne contient pas de rappel actif (retrouver, produire), elle apprend peu.
3. **Défi et appui.** Le défi doit être atteignable avec un effort : viser environ 70-85 % de réussite (cible utilisée par
   `readAgainstTarget` dans `src/game/reliability.ts`). Trop facile ennuie, trop dur décourage.
4. **Feedback.** Immédiat, informatif, bienveillant : dire *ce qui était juste*, montrer la forme correcte, jamais de moquerie ni de son punitif.
   L'erreur est une information (une vie, pas des points négatifs).
5. **Progression.** Paliers visibles, montée automatique prudente, retour en arrière sans honte. Voir « Difficulté » ci-dessous.
6. **Fin de partie.** Un bilan court : ce que j'ai réussi, ce que je peux revoir, un prochain pas. Pas de classement humiliant.

## Spécificités par âge

| Cycle | Ce qui change dans la conception |
|---|---|
| Cycle 1 (3-6 ans, **hors périmètre actuel**) | Consignes **orales ou en pictogrammes**, pas de lecture requise, aucune pression de temps, gros éléments tactiles, 1 consigne = 1 action, parties de 2-3 minutes, aide parentale/enseignant possible. Ne rien ajouter sans validation de l'éditeur. |
| Cycle 2 (CP-CE2, 6-9 ans) | Lecture en cours d'acquisition au CP : doubler le texte par l'image ou la voix (cf. `src/game/facteur/voice.ts`). Clavier lent au début, privilégier le tactile. Phrases de consigne courtes (une idée par phrase). Chrono doux ou absent. |
| Cycle 3 (CM1-CM2, 9-12 ans) | Autonomie plus grande, goût du défi, sensibilité à la comparaison : offrir de la maîtrise et du choix de difficulté plutôt que de la rivalité. Textes plus riches possibles. |

Mémoire de travail et attention limitées : pas plus de 4 éléments à retenir en même temps pour les plus jeunes (à moduler selon le jeu et à vérifier avec `learning-assessment-specialist`).

## Difficulté et différenciation

- S'appuyer sur `apprenti / standard / expert / perso` (`src/game/difficulty.ts`) ; ne pas créer un cinquième système parallèle.
- La difficulté varie sur **un paramètre à la fois** (taille des nombres, vitesse, nombre d'éléments, longueur du mot…) pour rester lisible.
- Chaque palier a un **critère de passage explicite** (ex. N réussites sur M essais) et un **filet de sécurité** (retour au palier précédent sans pénalité de points).
- Le mode sans chrono doit rester disponible partout où le temps n'est pas la compétence visée.
- Prévoir l'enseignant : réglages de séance (`src/game/sessionConfig.ts`) pour différencier par groupe, sans nommer les élèves « faibles » à l'écran.

## Contraintes du projet (non négociables)

- Aucune dépendance externe lourde ; fluide sur machines et réseaux d'école anciens.
- Aucun traceur ; données locales par défaut. Voir `child-safety-privacy`.
- Accessibilité : clavier, TBI, tactile, `prefers-reduced-motion`, cible tactile ≥ 44 px, pas de signal par la couleur seule. Voir `accessibility-specialist`.
- Direction artistique v2 et règles de couleur : voir le contexte et `frontend-design`/`impeccable`. Aucun emoji dans l'interface.
- Éléments refusés : ne pas les réintroduire.

## Vérifications avant de livrer

- [ ] Compétence principale nommée et rattachée au programme (source officielle consultée, lien ou référence notée).
- [ ] Consigne comprise sans lecture experte (relire à voix haute : tient-elle en 2 phrases ?).
- [ ] Au moins 3 paliers de difficulté, un critère de passage, un mode sans pression de temps si pertinent.
- [ ] Feedback d'erreur informatif ; forme correcte montrée.
- [ ] Test automatisé pour toute règle de génération de contenu ou de score (`tests/`), puis `npm run check`.
- [ ] Captures aux 3 formats (ordinateur, tablette, téléphone) sans débordement.
- [ ] Les données enregistrées sont listées ; rien de nouveau n'est collecté sans passage par `child-safety-privacy`.

## Articulation avec les autres Skills

| Quand… | Passe la main à |
|---|---|
| Choisir la compétence et son niveau | `french-education-curriculum` |
| Séquencer l'apprentissage et les consignes | `instructional-design`, `learning-experience-design` |
| Points, séries, récompenses, goutte, grotte | `gamification-design` |
| Mesurer si l'élève progresse, tableau enseignant | `learning-assessment-specialist` |
| Accessibilité d'un écran ou d'un jeu | `accessibility-specialist` |
| Données, comptes, stockage, RGPD | `child-safety-privacy` |
| Rendu visuel premium | `frontend-design`, `impeccable`, `ui-ux-pro-max` |
| Code React, performance, composants | `vercel-react-best-practices`, `vercel-composition-patterns`, `superpowers:test-driven-development` |

## Interdits

Pas de ressort de manipulation (peur de perdre, compte à rebours anxiogène, achats, publicité), pas de contenu non validé présenté comme conforme au programme,
pas de promesse de gain cognitif général (« rend plus intelligent ») : les études montrent surtout des effets proches.
