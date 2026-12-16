---
name: child-safety-privacy
description: Protection des mineurs et des données personnelles d'élèves de 3 à 12 ans sur Atelier : RGPD, loi Informatique et Libertés, recommandations CNIL, minimisation, durées de conservation, comptes élèves par code, rôles école/enseignant/administrateur, hébergement, sécurité Supabase (RLS), CSP, contenus sûrs, absence de traceurs, droits des familles. À utiliser avant d'ajouter une donnée, un stockage, un compte, une fonction réseau, un classement, un export, un texte libre ou une dépendance externe, et à chaque revue de sécurité.
---

# Sécurité des enfants et vie privée — Atelier

Atelier est utilisé par des **mineurs** dans un cadre scolaire. Principe : **ne collecter que ce qui est strictement nécessaire à l'apprentissage, le garder localement par défaut, et pouvoir tout effacer.**
Ce Skill n'est pas un avis juridique : pour toute question de droit, renvoie vers le DPO/référent de l'école, le DASEN et la CNIL.

Lis `../educational-game-design/references/contexte-atelier.md` (section Données et suivi), `src/pages/Privacy.tsx`, `SECURITY.md`, `src/legal.ts`, `serveur/GUIDE-SERVEUR.md`.

## Sources à consulter avant d'affirmer quoi que ce soit

- cnil.fr (dossiers « mineurs / enfants », « éducation », droits, AIPD, durées de conservation) ; eur-lex.europa.eu (RGPD) ; legifrance.gouv.fr (loi Informatique et Libertés).
- eduscol.education.fr (numérique éducatif, cadre de référence des services numériques et protection des données) ; education.gouv.fr.
- Points précis à **vérifier** : âge du consentement numérique en France (15 ans, art. 45 de la loi Informatique et Libertés à confirmer),
  base légale pour l'école publique (mission d'intérêt public), rôle de responsable de traitement (le DASEN selon la page Confidentialité du site : à confirmer avec l'école),
  recommandations CNIL récentes sur les droits des mineurs en ligne, obligation d'AIPD, règles de transfert hors UE.

## Principes non négociables

1. **Minimisation** : prénom ou pseudo, classe, résultats de parties. Rien d'autre. Ni nom de famille, ni e-mail d'élève, ni photo, ni voix enregistrée, ni géolocalisation, ni date de naissance, ni donnée de santé ou de handicap.
2. **Local par défaut** : sans compte, tout reste dans le navigateur (`localStorage`). Aucune donnée n'est envoyée sans action explicite.
3. **Aucun traceur** : pas de cookie tiers, publicité, statistique d'audience, police ou script externe. La CSP (`vite.config.ts`) n'autorise que la page et son serveur : **ne jamais l'élargir** sans justification et décision de l'éditeur.
4. **Pas de texte libre risqué** : pas de chat, de commentaire, de message entre élèves, de profil public. Les apparences (goutte, noms d'objets) sont choisies dans des listes.
5. **Pas de collecte pour la publicité, ni de revente, ni de profilage commercial.** Données utilisées uniquement pour l'école.
6. **Durées limitées** : données élèves effacées après 13 mois ; IP 24 h ; journal d'administration 1 an. Toute nouvelle donnée reçoit sa durée avant d'être créée.
7. **Droits et contrôle** : l'enseignant peut supprimer élève, classe, école ; l'élève peut tout effacer sur l'appareil (« Changer d'élève », « effacer les données du site »). Toute fonction nouvelle doit rester supprimable.
8. **Sécurité par conception** : codes élèves (8 caractères) stockés en empreinte seulement ; accès Supabase par RLS ; chaque enseignant ne voit que son école ; inscription enseignant sur invitation ;
   scores bornés côté serveur ; blocage des essais répétés ; l'administrateur lit sans modifier et sans voir les codes, avec journalisation.
9. **Clé de service** jamais dans le code ; seule la clé publique `anon` est dans `src/server/config.ts`.
10. **Transparence** : la page Confidentialité et la page « Guide enseignant » doivent rester exactes. Si tu ajoutes ou retires une donnée, tu mets le texte à jour dans le même changement.

## Particularités des enfants de 3 à 12 ans

- Les moins de 15 ans ne consentent pas seuls ; en classe, l'école et l'enseignant agissent dans le cadre scolaire, mais **l'information des familles** reste nécessaire (texte simple, une page).
- Pour 3-6 ans (cycle 1, hors périmètre actuel) : aucun compte enfant ; l'adulte médiatise ; rien n'est collecté ; voir les recommandations CNIL avant tout projet.
- Un enfant ne doit jamais être poussé à communiquer des informations personnelles ni à contacter des inconnus.
- Contenus : adaptés à l'âge, neutres, sans marque ni publicité, sans lien sortant non vérifié ; aucune injonction à partager sur un réseau social.
- Les pseudonymes doivent éviter d'identifier un enfant (conseil à l'enseignant : prénom + initiale ou pseudo choisi par la classe).

## Méthode de revue (à chaque modification touchant des données)

1. **Cartographier** : quelle donnée, pour quelle finalité, où elle est stockée (appareil / serveur / journal), qui peut la lire, combien de temps.
2. **Chercher** dans le code : `localStorage`, `fetch(`, `src/server/`, scripts `serveur/*.sql`, nouvelles dépendances (`package.json`, `npm audit`).
3. **Évaluer** : cette donnée est-elle indispensable ? Peut-on la calculer sans la stocker ? L'agréger ? La garder sur l'appareil ?
4. **Décider** : refuser, minimiser, ou accepter avec durée et suppression prévues.
5. **Documenter** : mettre à jour `Privacy.tsx`, `SECURITY.md` ou le guide si nécessaire, et signaler à l'éditeur tout point nécessitant l'avis du DASEN/CNIL (AIPD).
6. **Tester** : tests unitaires de bornes (`tests/server-bounds.test.ts`), tentative d'accès croisé entre écoles sur un jeu de données de test, jamais sur de vraies données d'élèves.

## Vérifications avant de livrer

- [ ] Aucune donnée nouvelle sans finalité, durée, suppression et mention dans la page Confidentialité.
- [ ] Aucun appel réseau vers un domaine tiers ; CSP inchangée.
- [ ] Aucune donnée de santé, handicap, religion, origine, ou jugement sur l'élève stockée (les réglages d'accessibilité restent sur l'appareil).
- [ ] Les exports (CSV, impression) contiennent le minimum et sont réservés à l'enseignant concerné.
- [ ] Les secrets ne sont pas dans le dépôt ; `npm audit` consulté.
- [ ] Les affirmations juridiques ont une source consultée ou sont marquées « à vérifier ».

## Articulation

- Évaluation et suivi : `learning-assessment-specialist` (indicateurs agrégés, aucun diagnostic médical).
- Ludification : `gamification-design` (pas de classement nominatif, pas de collecte de contenu libre).
- Parcours : `learning-experience-design`. Accessibilité : `accessibility-specialist`.
- Code et dépendances : `vercel-react-best-practices` ; revue : `mattpocock-skills:code-review`, `superpowers:requesting-code-review`.
