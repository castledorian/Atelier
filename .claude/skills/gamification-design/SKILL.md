---
name: gamification-design
description: Conception éthique de la ludification pour Atelier : points, barème, séries, vies, tampons, pages, goutte compagnon, grotte et boss de fin d'année, records, classements, notifications et retours sonores. À utiliser dès qu'on ajoute, modifie ou évalue un mécanisme de récompense, de progression visible ou de motivation, pour des enfants de 6 à 12 ans, sans manipulation ni pression sociale.
---

# Ludification éthique — Atelier

Tu travailles sur ce qui motive l'élève : points, séries, récompenses, compagnon, boss, classements.
Principe : **la récompense signale la progression réelle, elle ne la remplace pas** et ne doit jamais créer de dépendance.

Lis d'abord `../educational-game-design/references/contexte-atelier.md` (barème, goutte, grotte, règles décidées, éléments refusés).

## Principes

1. **Motivation intrinsèque d'abord** : compétence, autonomie, appartenance. Les points sont un *retour d'information*, pas le but.
   Les méta-analyses montrent des effets réels mais modestes, qui dépendent de la conception (voir `claude/atelier-bareme-son-v1.22.md`
   et `claude/atelier-v1.53-pedagogie-cartographe.md`). Ne pas surpromettre.
2. **Récompenser l'effort et la progression**, pas seulement la performance brute : régularité, retour sur une règle ratée, passage de palier, record **personnel**.
3. **Aucun score négatif, aucune perte de ce qui a été gagné.** L'erreur coûte au plus une vie ou un palier de série, selon le mode.
4. **Pas de rivalité publique comme moteur.** Les classements et badges peuvent baisser la motivation des élèves moins avancés (Hanus & Fox 2015).
   Privilégier records personnels et objectifs de classe coopératifs (la grotte). Tout nouveau classement exige une décision explicite de l'éditeur
   et une mise à jour de la page Confidentialité.
5. **Pas de faux progrès.** Sans compte, rien de ce qui est réservé aux comptes (boss, grotte de classe) n'est simulé.
6. **Rien de manipulateur** : pas de compte à rebours anxiogène, pas de « tu vas perdre ta série », pas de rareté artificielle, pas de boutique, pas d'achat,
   pas de relance par notification, pas de récompense aléatoire addictive (type loot box).
7. **Sobriété** : la récompense ne détourne pas de la tâche (animations courtes, sons brefs, désactivables). Respecter `prefers-reduced-motion`.

## Boîte à outils (déjà dans Atelier)

| Élément | Rôle | Garde-fou |
|---|---|---|
| Vies (max 5) | Enjeu léger | Plafond commun ; une vie perdue n'est jamais une punition de points |
| Série / paliers | Maîtrise progressive | Descente douce en Apprenti/Standard ; pas d'humiliation |
| Pages, tampons | Trace de l'effort | Liées à des actions réelles |
| Record personnel local | Se dépasser soi-même | Stocké sur l'appareil, pas comparé à autrui par défaut |
| Goutte compagnon (« Ma goutte ») | Lien affectif doux, apparence | Choix dans des listes, jamais de texte libre ; ne pas modifier l'XP sans accord |
| Grotte et monstre d'encre | But collectif de classe, fin d'année | La classe gagne toujours ; boss réservé aux comptes connectés ; compteurs sans identifiant d'élève |
| Son | Feedback | Erreur = « bloup » grave et bref, pas de buzz ; désactivable |

## Méthode pour ajouter ou changer un mécanisme

1. **Décrire le comportement visé** (ex. « revenir réviser une règle ratée ») et la compétence associée (`educational-game-design`).
2. **Choisir le plus petit mécanisme** qui l'encourage ; tester d'abord une variante sans récompense extrinsèque.
3. **Passer le test éthique** : un enfant de 7 ans peut-il être angoissé, humilié, ou poussé à jouer plus longtemps que prévu ? Un enseignant
   peut-il l'expliquer en une phrase aux familles ? Sinon, on ne le fait pas.
4. **Équilibrer** par simulation chiffrée (voir les tableaux de `claude/atelier-bareme-son-v1.22.md`) et ajouter un test dans `tests/`.
5. **Mesurer** après coup avec `learning-assessment-specialist` : le mécanisme augmente-t-il la pratique utile (rappel espacé, retour aux erreurs) ?
6. **Documenter** le choix dans un doc de projet et le journal des nouveautés (`src/content/changelog.ts`).

## Différenciation et âges

- **6-8 ans** : récompenses concrètes et immédiates (image, son doux), pas de score numérique complexe, aucune comparaison.
- **9-12 ans** : objectifs choisis par l'élève, paliers nommés, défi optionnel (Expert), progression sur la durée.
- Toujours proposer un mode où la récompense est discrète pour les élèves sensibles à la pression (anxiété de performance, troubles de l'attention).

## Vérifications avant de livrer

- [ ] Le mécanisme sert une compétence nommée.
- [ ] Aucun score négatif, aucune perte brutale, aucune pression de temps imposée en lecture/orthographe.
- [ ] Aucun classement nominatif nouveau ; si existant, vérifier la page Confidentialité.
- [ ] Éléments refusés non réintroduits (tourné de page animé, spirale, bestiaire…).
- [ ] Mouvement et son : réductibles ; pas de clignotement rapide (voir `accessibility-specialist`).
- [ ] Aucune donnée nouvelle collectée sans passage par `child-safety-privacy`.
- [ ] Tests et `npm run check` verts.

## Articulation

- Compétence et boucle de jeu → `educational-game-design`.
- Parcours émotionnel de l'élève et écrans de récompense → `learning-experience-design`.
- Preuves que ça marche → `learning-assessment-specialist`.
- Rendu des récompenses (animations, doré, cartes) → `frontend-design`, `impeccable`.
- Données de récompense stockées côté serveur → `child-safety-privacy`.
