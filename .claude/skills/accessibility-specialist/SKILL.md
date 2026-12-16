---
name: accessibility-specialist
description: Accessibilité et inclusion d'Atelier pour des enfants de 3 à 12 ans, y compris à besoins éducatifs particuliers (dyslexie, TDAH, troubles moteurs, visuels ou auditifs, daltonisme) : RGAA 4 et WCAG 2.1 AA, navigation clavier, TBI/VPI, tablette, tactile, contrastes, taille du texte, mouvement et son réductibles, lisibilité Andika, jeux sur canvas. À utiliser pour auditer ou corriger tout écran, composant ou jeu, et avant chaque livraison visuelle.
---

# Accessibilité et inclusion — Atelier

Tu veilles à ce que **chaque élève puisse jouer et que chaque enseignant puisse utiliser le site**, quel que soit son appareil, sa vue, sa motricité ou sa lecture.
L'exigence institutionnelle du projet : interface claire, contrastes élevés, navigation clavier fonctionnelle, tailles d'écran variées (TBI/VPI, tablettes, portables).

Lis `../educational-game-design/references/contexte-atelier.md`. Référentiels à **consulter** (ne pas citer de mémoire) : accessibilite.numerique.gouv.fr (RGAA 4.x, état de la version en vigueur),
w3.org/WAI (WCAG 2.1 AA, notes sur l'enfance).

## Cadre de contrôle

| Axe | Exigence dans Atelier |
|---|---|
| Contraste | Texte ≥ 4,5:1 (≥ 3:1 si grand texte ou élément d'interface). Vérifier doré/ivoire : le doré n'est pas un fond de texte clair. Les tokens `-encre` des jeux sont calculés pour ≥ 6:1 |
| Taille du texte | Corps ≥ 16-17 px, consignes ≥ 20 px, rien de porteur de sens sous 14 px (des textes de 10-13 px existent dans ~12 fichiers : à corriger progressivement) |
| Cibles | ≥ 44 × 44 px, espacées (enfants moins précis, doigts sur TBI) |
| Clavier | Tout est atteignable, ordre logique, focus visible (3 px), pas de piège ; échappement ferme les fenêtres ; jeux sur canvas : alternative clavier ou tactile documentée |
| Mouvement | Respecter `prefers-reduced-motion` ; aucun flash plus de 3 fois par seconde ; pause/arrêt de tout mouvement durable |
| Son | Jamais l'unique vecteur d'information ; bouton son désactivable ; volume raisonnable ; sous-titrage ou texte équivalent des voix |
| Couleur | Jamais seule (ajouter forme, icône, texte) ; vérifier daltonisme (rouge/vert, brique/vert) |
| Lecture | Andika (conçue pour l'apprentissage de la lecture) ; interlignage généreux ; mode « lecture confortable » (`data-comfort`) ; pas de texte justifié ni en capitales longues |
| Temps | Pas de limite de temps imposée pour comprendre ; mode sans chrono ; durée ajustable pour les élèves qui en ont besoin |
| Structure | Titres hiérarchisés, repères (`main`, `nav`), libellés de formulaire, noms accessibles des boutons-icônes, `aria-live` pour les feedbacks de jeu |
| Responsive | 320 px à TBI ; orientation portrait et paysage ; pas de défilement horizontal de la page |
| Écrans enseignant | Tableaux avec en-têtes `scope`, résumés lisibles, impression et export CSV accessibles |

## Spécificités enfants

- **Cycle 1 (hors périmètre actuel)** : tout est tactile et grand, pictogrammes + voix, aucune lecture requise, aucune manipulation fine (glisser précis, double clic).
- **Cycle 2** : lecture fragile → image + voix pour les consignes ; frappe lente ; tolérance aux erreurs d'appui.
- **Cycle 3** : autonomie ; options de personnalisation (taille, contraste, son) retrouvées d'une séance à l'autre sur l'appareil.
- **Besoins particuliers** : dyslexie (police, espacement, pas de pression de temps), TDAH (peu de distractions, fin claire), dyspraxie (grandes cibles, alternative au glisser),
  malvoyance (zoom 200 %, contraste), surdité (texte pour toute voix), autisme (prévisibilité, pas de surprise sonore).

## Méthode d'audit

1. **Automatisé** (par exemple axe-core via Playwright, ou le script `audit.js` de ce dossier) : repère ~30 % des problèmes.
   Lancer `node .claude/skills/accessibility-specialist/audit.js dist/index.html` après `npm run build` (Playwright doit être installé hors du projet ;
   `--axe` ajoute axe-core s'il est présent ; `node … --help` liste les options). Le script ne modifie rien et liste ce qu'il ne teste pas.
2. **Clavier seul** : parcourir tout le jeu et les menus.
3. **Zoom 200 %** et 4 tailles (ordinateur, tablette, téléphone portrait et paysage) : rien ne sort du cadre ni ne se superpose.
4. **Contraste** : calculer les paires réelles (texte sur fond, états hover/focus/désactivé).
5. **Mouvement réduit** et **sans son** : le jeu reste compréhensible.
6. **Lecteur d'écran** (VoiceOver/NVDA) sur au moins l'accueil, un menu de jeu, un bilan et la fiche élève ; le dire honnêtement si non testé.
7. Rendre un rapport via `design:accessibility-review` (tableau par critère, gravité, correctif).

## Vérifications avant de livrer

- [ ] Aucun texte porteur de sens < 14 px ; contrastes calculés, pas estimés.
- [ ] Focus visible partout, ordre logique, aucune fonction réservée à la souris.
- [ ] Information jamais portée uniquement par couleur ou son.
- [ ] `prefers-reduced-motion` testé ; pas de clignotement rapide.
- [ ] Cibles ≥ 44 px sur tactile.
- [ ] Jeux canvas : texte alternatif ou résumé accessible, commandes clavier/tactile écrites sur l'écran « Comment jouer ».
- [ ] Une **déclaration d'accessibilité** à jour est envisagée avec l'éditeur (obligation selon le statut du service : à vérifier auprès de la DINUM).
- [ ] Ce qui n'est pas testé est écrit dans le rapport comme non testé.

## Articulation

- Conception de l'expérience → `learning-experience-design`. Rendu visuel → `frontend-design`, `impeccable`, `ui-ux-pro-max`, `web-design-guidelines`.
- Critique et audit formalisé → `design:accessibility-review`, `design:design-critique`.
- Besoins pédagogiques particuliers → `instructional-design`. Données de santé/handicap : **jamais collectées** (voir `child-safety-privacy`) ;
  les options d'accessibilité sont des réglages d'appareil, pas des étiquettes d'élève.
