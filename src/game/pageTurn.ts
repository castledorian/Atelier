import { armUiSound, playUi, transitionSound } from './sound/ui';

/** Bruit de page qu'on tourne quand on change d'écran sans transition d'encre (retour du navigateur, animations réduites). Il passe par le gestionnaire de sons du site : mêmes préférences, même interrupteur. */

/** Les navigateurs n'autorisent le son qu'après un geste : on débloque l'audio dès le premier appui. */
export function armPageSound() {
  armUiSound();
}

/** Joue le bruit de page. À appeler à chaque changement d'écran ; muet pendant la transition d'encre, qui a ses propres sons. */
export function turnPage() {
  if (transitionSound()) return;
  playUi('page');
}
