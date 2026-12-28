# Le cartographe — audit, travaux réalisés et propositions (28 décembre 2026)

Branche `claude/cartographe-excellence`, partie de `main` (2bc3314). Rien n'est déployé.
De la branche `astra/premium-refinement`, un seul changement concernait `Carte.tsx` (`summary` ajouté aux éléments interactifs) : il est repris.

Captures avant (haut) et après (bas) : [téléphone](captures/telephone.jpg) · [ordinateur](captures/ordinateur.jpg)

## 1. Audit géographique

### Erreurs confirmées et corrigées
| Constat | Correction |
|---|---|
| La Crimée était rattachée à la Russie (choix de Natural Earth) | Rattachée à l'Ukraine, position officielle française (diplomatie.gouv.fr) |
| Trou dans l'océan Pacifique au méridien 180° (345 km à 40° N 179° E) | Anneaux densifiés avant projection dans `build-cartes.py` |
| Distances du monde calculées avec un coefficient unique : Paris–Montréal +38 %, Paris–Tokyo +49 %, Tokyo–San Francisco +230 %, 60° N +67 % | Distance sur la sphère (`geodesy.ts`), arrondie, « environ » |
| Tokyo–San Francisco annoncé « à l'ouest » | Cap calculé par le plus court chemin, avec la mention « en passant par le bord de la carte » |

### Contrôles exécutés
- Avant correction, les cartes régénérées depuis le script étaient identiques au fichier versionné.
- 67 points de contrôle saisis à la main à partir de coordonnées réelles : 66/67 avant (Pacifique), 67/67 après.
- Régions françaises comparées à un contour dérivé de l'IGN/INSEE : 98,76 % des points de grille concordants (19 272 / 19 513 ; écarts aux côtes et aux limites).
- 28 villes françaises dans leur commune ; Le Havre et La Rochelle **non vérifiées** (absentes du fichier simplifié de référence).

### Non vérifié
Le tracé des frontières pays par pays, des fleuves et des massifs n'a pas été comparé à une source IGN. Les massifs sont des contours simplifiés.
Les repères de `facts.ts` viennent de connaissances géographiques courantes ; seule une partie des positions est testée.

## 2. Audit pédagogique
- Programme d'histoire-géographie du cycle 3 : [BO du 28 mai 2026, annexe 4](https://www.education.gouv.fr/sites/default/files/document/annexe-4-programme-d-histoire-geographie-cycle-3-516779.pdf). CM1 dès 2026-2027, CM2 et 6e en 2027.
- [Fiche Éduscol « cartographie, cycles 2 et 3 »](https://eduscol.education.gouv.fr/sites/default/files/document/fichehgcartoc2c32026-127502.pdf) : la France se représente avec ses outre-mer.
- **Absents du jeu** : les DROM, le Maroni, les lacs, plusieurs chefs-lieux de région, les « aires régionales » du CM1. Ne pas présenter le jeu comme couvrant le programme.
- La répartition des lieux par classe dans `places.ts` est un choix de jeu, pas un repère officiel.
- La carte de France porte désormais « France métropolitaine ».

## 3. Ce qui a changé pour l'élève
- Correction d'une erreur : repère court par lieu, distance réelle et direction, trait sur la carte, 4,2 s (on peut toucher pour continuer).
- « Mon atlas » : pages par carte, lieux trouvés et à revoir, avec leur repère. Aucun nouveau critère de maîtrise.
- Atlas et révisions séparés pour chaque élève connecté sur un appareil partagé. Les autres statistiques locales restent communes à l'appareil (non modifiées). Aucune donnée nouvelle n'est envoyée.
- Style : mer bleue lavée, vaguelettes, reliefs au crayon, équateur, cartouche.

Inchangés : points, difficultés, tolérances, jugement des réponses, serveur, base de données.

## 4. Sources
| Source | Version | Licence | Usage |
|---|---|---|---|
| Natural Earth (`natural-earth-vector`) | 5.2.0-pre, commit ca96624 | domaine public | données du jeu |
| `gregoiredavid/france-geojson` (dérivé IGN/INSEE) | dépôt consulté le 28/12/2026 | voir le dépôt | contrôle seulement, non embarqué |

Transformations : projections Natural Earth (monde) et conique conforme de Lambert (France, Europe), simplification, rattachement de la Crimée, densification.
Régénération : `python3 -I scripts/carte/build-cartes.py <dossier geojson de Natural Earth>`.

## 5. Tests
`npm run check` : 471 réussis, 0 échec (dont `tests/carte-geo.test.ts` et le test d'appareil partagé). `npm run build` : réussi, 1 746 Ko (558 Ko compressé environ), + 17 Ko.
Navigateur (Chrome) : 360×800, 390×844, 768×1024, 1024×768, 1366×768, 1440×900, 1920×1080 ; CP, CE2, CM1, CM2 ; clavier ; aucune erreur de page.
**Non testés** : appareils physiques, pincement réel, lecteur d'écran, hors ligne après mise à jour.

## 6. Limites restantes
- La carte du monde reste petite sur téléphone tenu droit (conseil de tourner l'écran).
- Le nom « l'Espagne » peut recouvrir le cartouche « France métropolitaine » pendant la correction.
- Pas encore d'encart outre-mer, de légende ni d'audio des noms.

## 7. Propositions à valider (rien n'est activé)

### P1 — Validation des réponses (priorité 1)
À 360 px de large, le rayon tactile minimal vaut environ 48 km (France), 234 km (Europe), 1 447 km (monde).
Réponses aujourd'hui acceptées à tort : Paris pointé en Belgique, Lyon en Suisse, Munich en Autriche, Bruxelles en France, Madrid en France (monde), Nantes en pleine terre validé pour l'Atlantique.
Cibles minuscules : Andorre 7×6 px, Luxembourg 3×4 px.
Proposition : refuser le « juste » quand le doigt est dans un autre pays ou une autre région ; si la cible est trop petite, proposer un zoom avant de juger au lieu d'élargir la tolérance.
Conséquence : scores un peu plus bas sur téléphone, non comparables aux anciens ; `tests/carte.test.ts` à adapter.

### P2 — États de maîtrise et répétition espacée
Découvert → En cours → À consolider → Bien connu → Mémorisé durablement, plus « À revoir ».
« Bien connu » : 3 réussites sans aide sur 2 jours différents. « Mémorisé » : réussite à 7 jours puis à 3 semaines.
Retour : plus loin dans la partie, lendemain, J+3, J+7, J+21 ; jamais d'obligation ni de série à perdre.
Conséquence : des lieux aujourd'hui « bien connus » redescendraient « en cours ».

### P3 — Modes Découverte, Apprentissage, Révision, Défi
Découverte : toucher un lieu pour lire son nom et son repère, sans chrono ni vies. Apprentissage : indices, sans points. Révision : lieux à revoir. Défi : le jeu actuel, inchangé.
Les trois nouveaux modes n'écrivent aucun score : séances enseignant et historiques restent comparables.

### P4 — Suivi enseignant
Lieux difficiles, confusions, réussite par catégorie, avec ou sans aide. Demande des champs en base, des RPC et des règles RLS : à cadrer avec la confidentialité.

### P5 — Programme
Encarts DROM, Maroni, lacs, chefs-lieux manquants, aires régionales du CM1.
