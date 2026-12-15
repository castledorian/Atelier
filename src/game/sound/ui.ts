import { Sfx } from '../audio';
import type { SfxName } from '../audio';
import { loadSettings, saveSettings } from '../storage';
import { loadSoundPrefs, saveSoundPrefs } from './prefs';

/**
 * Gestionnaire des sons du site (navigation, transition d'encre, lancement d'un jeu). Les bruitages à l'intérieur des jeux
 * restent dans leur propre `Sfx`, mais tous passent par les mêmes préférences (prefs.ts) et le même interrupteur général.
 *
 * Règle : aucun son au chargement. L'audio ne se débloque qu'au premier geste de la personne (toucher, clic, touche).
 */

let sfx: Sfx | null = null;
let armed = false;
let transition = false;

/** La transition d'encre fait déjà son propre bruit : pas de clic ni de bruit de page par-dessus. */
export const setTransitionSound = (on: boolean): void => {
  transition = on;
};
export const transitionSound = (): boolean => transition;

/** Éléments qui font un petit « tic » au clic (les boutons du site, pas les touches des jeux). */
const CLICKABLE = '.at-btn, .ac-nav__lien, .ac-jeu__bouton, .gm-carte, .at-seg label, .info-btn, .opt, .gp-btn, .pause-btn';

/** Prépare l'audio : débloqué au premier geste, jamais avant. */
export function armUiSound(): void {
  if (armed || typeof window === 'undefined') return;
  armed = true;
  sfx = new Sfx('ui');
  const unlock = () => sfx?.unlock();
  window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
  window.addEventListener('keydown', unlock, { capture: true, passive: true });
  window.addEventListener(
    'click',
    (e) => {
      const el = e.target instanceof Element ? e.target.closest(CLICKABLE) : null;
      if (!el || el.closest('[data-silent]') || (el as HTMLButtonElement).disabled || el.getAttribute('aria-disabled') === 'true') return;
      // un clic qui lance la transition d'encre fait le bruit de la goutte, pas celui du clic : on attend de le savoir
      window.setTimeout(() => {
        if (!transition) playUi('click');
      }, 0);
    },
    true,
  );
}

/** Joue un son du site ; `delayMs` le décale (pour suivre une animation). Sans effet si les sons sont coupés. */
export function playUi(name: SfxName, delayMs = 0): void {
  if (typeof window === 'undefined') return;
  armUiSound();
  const go = () => {
    if (!sfx || !loadSettings().sound) return;
    sfx.enabled = true;
    sfx.play(name);
  };
  if (delayMs > 0) window.setTimeout(go, delayMs);
  else go();
}

/** Aperçu de la transition d'encre complète, avec le déroulé de l'animation (réglages du son). */
export function previewTransition(): void {
  playUi('inkdrop');
  playUi('inkspread', 480);
  playUi('inkdrip', 760);
  playUi('inkdrip', 900);
  playUi('inkdrain', 1290);
  playUi('launch', 1650);
}

/** Interrupteur général : coupe ou rétablit tous les sons du site, jeux compris (c'est le réglage « Son » des jeux). */
export function setSoundOn(on: boolean): void {
  saveSettings({ ...loadSettings(), sound: on });
  saveSoundPrefs(loadSoundPrefs()); // prévient ceux qui écoutent (curseurs, musique de l'accueil)
}
