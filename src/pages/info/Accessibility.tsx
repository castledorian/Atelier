import { LEGAL } from '../../legal';
import { Facts, Page, Section, ul } from './shared';
import type { PageProps } from './shared';

export function Accessibility({ onBack, onNav }: PageProps) {
  return (
    <Page
      id="a11y"
      eyebrow="Pour tous les élèves"
      title="Accessibilité"
      intro="Atelier s’inspire du référentiel RGAA. Aucun audit externe : le site n’est pas déclaré conforme."
      onBack={onBack}
      onNav={onNav}
    >
      <Facts
        items={[
          { big: '14 px', small: 'texte des pages' },
          { big: '44 px', small: 'cibles au doigt' },
          { big: 'Clavier', small: 'menus et boutons' },
        ]}
      />

      <Section id="x-ok" title="Ce qui est en place">
        <ul className={ul}>
          <li>Page en français, titres structurés, contrastes renforcés.</li>
          <li>Contour visible sur l’élément actif ; erreurs et confirmations annoncées aux lecteurs d’écran.</li>
          <li>Animations réduites si l’appareil le demande.</li>
          <li>Sons coupables dans chaque jeu ; musique d’accueil coupée avec le même réglage.</li>
          <li>Tableau interactif, tablette, téléphone. Difficulté « Apprenti » : plus de temps et d’erreurs permises.</li>
          <li>Ni CAPTCHA, ni publicité, ni contenu d’un autre site.</li>
        </ul>
      </Section>

      <Section id="x-limites" title="Limites connues">
        <ul className={ul}>
          <li>
            Les jeux sont <strong>visuels et chronométrés</strong> : difficilement utilisables avec un lecteur d’écran. Dans « Le facteur », les images n’ont pas de description : elle
            donnerait la réponse.
          </li>
          <li>Mémoire d’encre repose sur des éléments visuels, sans équivalent sonore.</li>
          <li>
            Pliage repose sur des figures à plier dans sa tête. Chaque case est un bouton utilisable au clavier (Tab, puis Entrée ou Espace), chaque trait de pliage aussi, et la figure est décrite ligne par ligne
            pour les lecteurs d’écran ; mais le raisonnement reste visuel.
          </li>
          <li>
            Le cartographe se joue sur une carte muette : il se joue entièrement au clavier (flèches pour le viseur, Maj pour viser finement, Entrée pour poser l’encre), la position du viseur est annoncée
            par sa case du quadrillage, et chaque résultat est lu (distance et direction) ; mais situer un lieu reste une tâche visuelle.
          </li>
          <li>
            L’Horloge se joue au clavier (1, 2 ou 3 pour choisir une réponse ; flèches pour avancer les aiguilles, Entrée pour valider) ou avec des boutons + et − de 54 px. Chaque cadran est décrit aux lecteurs d’écran par la
            position de ses aiguilles, sans donner la réponse ; mais lire un cadran reste une tâche visuelle, et l’heure juste est lue à voix haute après une bonne réponse seulement si le son est activé.
          </li>
          <li>
            Le robot se joue entièrement au clavier (↑ avancer, ← à gauche, → à droite, R pour une boucle, Retour arrière pour retirer la dernière carte, Entrée pour lancer) ou avec des cartes de 60 px. Le labyrinthe est décrit aux lecteurs
            d’écran (position du robot, direction, arrivée) sans donner le chemin ; mais suivre un trajet sur la grille reste une tâche visuelle.
          </li>
          <li>Pas de réglage de police (dyslexie) ni de contraste maximal ; la taille du texte se règle dans chaque jeu.</li>
          <li>
            Les boutons font 44 px au doigt (tablette, téléphone). À la souris, les tableaux de l’espace enseignant sont plus compacts (de 30 à 37 px environ) pour montrer plus d’élèves à la fois. Les liens placés dans une phrase
            gardent la taille du texte.
          </li>
          <li>
            Le texte des pages (accueil, informations, espaces enseignant et administration) fait au moins 14 px. Dans les jeux, la taille s’adapte à l’écran ; quelques étiquettes secondaires (compteurs, dates,
            légendes de graphiques) y restent plus petites.
          </li>
          <li>Glisser la plume (Course à l’encre) est plus simple au doigt ou à la souris ; des touches existent aussi.</li>
        </ul>
      </Section>

      <Section id="x-aide" title="Une difficulté&nbsp;?">
        <p>
          <button type="button" className="link inline-link" onClick={() => onNav('contact')}>
            Écrivez-nous
          </button>{' '}
          en précisant l’appareil, le navigateur et l’aide technique utilisée.
        </p>
        <p className="text-[14px] text-ink/70">Déclaration établie le {LEGAL.updated}, mise à jour le 3 décembre 2026.</p>
      </Section>
    </Page>
  );
}
