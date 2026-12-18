# Atelier · Le cahier ouvert

## Audit de départ

Référence `8e9c224`. Le shell React pilote les écrans. Les jeux mêlent canvas et DOM, avec des règles et des moteurs séparés du rendu. Les menus partagés, les illustrations SVG, Andika, la palette par matière et les jetons nocturnes constituent une base solide. Plusieurs générations de feuilles coexistent. Le bilan de Frappe utilise GameResult, les autres gardent leurs propres composants. Une migration simultanée augmenterait le risque de casser les séances ou les calculs.

Sur téléphone, la première classe à choisir se trouvait sous le compagnon. Le bouton principal faisait défiler la page ou ouvrait le premier jeu selon le niveau. Les aperçus chevauchaient certains dessins. Les flashes des canvas teintaient aussi les questions. Dans les tableaux, le tri était disponible, mais retrouver un prénom nécessitait de parcourir les lignes. Les onglets administratifs ne nommaient pas leur panneau.

Le build Vite regroupe scripts et styles et calcule les empreintes CSP. Le service worker met en cache le site et sépare les médias des données de compte. Les appels Supabase, l’envoi différé et les droits côté serveur restent hors du changement. La suite Node couvre en particulier les règles, les scores, la reprise et la version du cache. Elle ne mesure pas la lisibilité ou la navigation réelle. Cette revue du code ne constitue pas un audit de sécurité de l’instance distante.

## Comparaisons

Captures Chromium, mouvement réduit. La référence est à gauche, la proposition à droite. Les images montrent la zone visible au chargement. Les captures des menus sont à 1024 × 900. Aucun compte réel utilisé.

### Accueil

![Téléphone 360](360.webp)
![Tablette 768](768.webp)
![1024](1024.webp)
![1440](1440.webp)

### Frappe !

![Frappe](menu0.webp)

### Course à l’encre

![Course](menu1.webp)

### Chasse aux fautes

![Chasse](menu2.webp)

### Mémoire d’encre

![Mémoire](menu3.webp)

### Mots en orbite

![Orbite](menu4.webp)

### Le facteur

![Facteur](menu5.webp)

## Recette

- Sur une première visite, choisir CE2, parcourir les jeux puis revenir au CP pour Le facteur. Vérifier la reprise après une partie et le changement de classe.
- Ouvrir un conseil au clavier, le fermer, lancer le jeu et essayer Échap. Tab reste une commande de jeu dans Frappe et Mots en orbite. Sur écran très court, le menu défile.
- Avec des comptes de recette, vérifier les classes mixtes, le filtre par prénom avec accents, les exports complets, la consultation en lecture seule et les onglets administratifs.
- Après une première visite du build en ligne, recharger sans réseau. Les médias non encore mis en cache et les services de compte peuvent nécessiter le réseau.
- Avant intégration, contrôler le thème sombre, le zoom, les lecteurs d’écran, les fins de partie, les interactions tactiles sur appareils physiques et la compréhension des nouveaux indices avec les élèves.
