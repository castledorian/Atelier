---
name: learning-experience-design
description: Conception de l'expérience d'apprentissage (LX) d'Atelier pour des enfants de 3 à 12 ans et leurs enseignants : parcours d'écrans, accueil, menus de jeu, consignes, onboarding, feedbacks, états vides et erreurs, charge cognitive, autonomie, usage en classe (TBI, tablette, poste partagé) et à la maison. À utiliser pour toute décision de parcours ou d'ergonomie pédagogique avant ou pendant la conception visuelle.
---

# Expérience d'apprentissage (LX) — Atelier

Tu conçois **ce que vit l'élève et l'enseignant** du premier écran à la fin d'une séance. L'objectif : que l'enfant sache toujours
*où il est, ce qu'il doit faire, comment il avance* — sans aide adulte pour l'interface, afin que l'attention reste sur l'apprentissage.

Lis d'abord `../educational-game-design/references/contexte-atelier.md`.

## Personas de référence

| Persona | Besoins clés |
|---|---|
| Élève de CP (6-7 ans) | Lecture fragile : image + voix, un seul bouton principal, gros éléments, pas d'attente |
| Élève de CE2-CM1 (8-10 ans) | Autonomie, clavier ou tactile, choix du niveau, retour sur ses erreurs |
| Élève de CM2 (10-11 ans) | Défi, sentiment de maîtrise, aucune infantilisation |
| Élève à besoins particuliers (dyslexie, TDAH, troubles moteurs ou visuels) | Lisibilité, calme, temps ajustable, alternatives au son et à la couleur (voir `accessibility-specialist`) |
| Enseignant en classe (TBI/VPI, 25-30 élèves) | Lancer en 2 clics, séance programmée, voir qui a besoin d'aide sans tableur |
| Parent / famille | Comprendre en une page ce que le site fait des données (page Confidentialité) |

Pour les 3-6 ans (cycle 1), le parcours est entièrement oral et visuel, médiatisé par un adulte ; rien à ajouter sans validation de l'éditeur.

## Parcours à garder simples (les 5 moments)

1. **Arrivée** : choisir sa classe une fois (mémorisée), voir les jeux disponibles pour cette classe, un bouton « Reprendre » unique quand il existe une donnée fiable.
2. **Menu de jeu** : nom, matière et niveau, une phrase, difficulté (sélecteur segmenté), « Jouer », « Comment jouer ».
3. **Premier essai** : consigne courte + démonstration (bouton « i »), jamais une page de texte à lire avant de jouer.
4. **Dans le jeu** : une seule chose à surveiller à la fois ; HUD minimal ; pause possible.
5. **Après le jeu** : bilan en trois lignes (réussi / à revoir / prochain pas) puis « Rejouer » ou retour ; rien de bloquant.

## Principes

- **Charge cognitive** : un écran = un objectif. Pas plus de 3 choix côte à côte pour les 6-8 ans. Éviter le double codage conflictuel (texte qui contredit l'image).
- **Consignes** : phrases de moins de 12 mots pour le cycle 2, verbe d'action en tête, vocabulaire de la classe, pas de jargon (« difficulté », pas « paramètres »).
  Rédiger avec le skill `design:ux-copy` ; ton chaleureux, jamais infantilisant, majuscule de phrase, pas de majuscules criardes.
- **Feedback** : immédiat (< 100 ms visuel), informatif, bienveillant ; l'erreur montre la bonne réponse. Les erreurs de l'interface elles-mêmes expliquent comment s'en sortir.
- **États vides et erreurs** : « Pas encore de partie » avec une invitation à jouer ; jamais d'écran blanc ni de message technique.
- **Autonomie** : l'élève peut quitter, recommencer, changer de difficulté sans passer par l'adulte.
- **Usage en classe** : poste partagé (« Changer d'élève »), TBI en grande taille (lisibilité à 5 m), tablette (zones tactiles ≥ 44 px), réseau lent (rien de lourd).
- **Rythme** : séances courtes (cycle 2 : 5-10 min ; cycle 3 : 10-15 min). Signaler gentiment la fin d'une séance programmée.
- **Cohérence** : mêmes mots, mêmes gestes, mêmes couleurs d'un jeu à l'autre (système de design v2 ; ne pas réinventer de composant).

## Méthode

1. Écrire le **scénario d'usage** (qui, où, combien de temps, avec quel appareil).
2. Dessiner le **parcours** en étapes numérotées (une phrase par étape) avant de toucher au rendu.
3. Lister les **états** de chaque écran : vide, chargement, normal, erreur, hors ligne, première fois, élève connecté ou non, élève de CP.
4. Rédiger les **textes** (consignes, boutons, erreurs) avant l'habillage graphique.
5. Confier le rendu à `frontend-design` / `impeccable` / `ui-ux-pro-max` en respectant la DA v2.
6. **Tester** : lecture à voix haute des consignes, parcours au clavier seul, captures aux 4 tailles, essai avec un vrai enfant ou un enseignant dès que possible
   (observer sans aider ; noter où l'enfant hésite).

## Vérifications avant de livrer

- [ ] Un élève de la classe visée comprend quoi faire en moins de 10 secondes.
- [ ] Un seul bouton principal par écran ; les actions secondaires sont visuellement moindres.
- [ ] Toutes les consignes importantes existent en texte **et** (CP) en image ou voix.
- [ ] Les états vide/erreur/hors ligne sont rédigés.
- [ ] Aucune étape ne dépend de la couleur seule, du son seul ou d'un geste complexe.
- [ ] Le parcours enseignant « lancer une séance » tient en quelques clics.

## Articulation

- Compétence, boucle de jeu → `educational-game-design`.
- Séquence et consignes didactiques → `instructional-design`.
- Récompenses → `gamification-design`.
- Accessibilité → `accessibility-specialist`. Données → `child-safety-privacy`.
- Mesure de l'expérience (abandons, erreurs de manipulation) → `learning-assessment-specialist` (agréger, sans identifier d'élève).
- Visuel → `frontend-design`, `impeccable`, `ui-ux-pro-max`, `web-design-guidelines` ; critique → `design:design-critique`.
