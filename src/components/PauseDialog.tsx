import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Dialog } from './Dialog';
import { Goutte, Groupe, Switch } from './Controls';
import SoundPanel from './SoundPanel';
import type { Settings } from '../game/storage';

/** La pause commune des jeux : reprendre, recommencer, menu du jeu, et les réglages (son, secousses, taille du texte). */
export function PauseDialog({
  settings,
  onChange,
  onResume,
  onRestart,
  onMenu,
  onHome,
}: {
  settings: Settings;
  onChange: (p: Partial<Settings>) => void;
  onResume: () => void;
  onRestart: () => void;
  onMenu: () => void;
  onHome: () => void;
}) {
  return (
    <PausePanel onResume={onResume} onRestart={onRestart} onMenu={onMenu} onHome={onHome}>
      <Switch checked={settings.sound} onChange={(v) => onChange({ sound: v })} label="Son" hint="Bruitages et voix du jeu." />
      <Switch checked={settings.shake} onChange={(v) => onChange({ shake: v })} label="Secousses" hint="L’écran tremble quand on se trompe." />
      <Switch checked={settings.comfort} onChange={(v) => onChange({ comfort: v })} label="Lecture confortable" hint="Lettres plus espacées, lignes plus aérées." />
    </PausePanel>
  );
}

/** Le panneau de pause, commun à tous les jeux : actions en haut, réglages rapides (`children`) puis « Tous les réglages ». */
export function PausePanel({
  focus = true,
  onResume,
  onRestart,
  onMenu,
  onHome,
  children,
}: {
  focus?: boolean;
  onResume: () => void;
  onRestart: () => void;
  onMenu: () => void;
  onHome: () => void;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="overlay overlay--pause">
      {open && <SoundPanel reading onClose={() => setOpen(false)} />}
      <Dialog className="sn pz" labelledBy="pause-title" onEscape={onResume}>
        <header className="rg-tete">
          <span className="rg-badge" aria-hidden="true">
            <Goutte />
          </span>
          <div className="rg-tete__texte">
            <h2 className="rg-titre" id="pause-title">
              Pause
            </h2>
            <p className="rg-sous">Le jeu est arrêté.</p>
          </div>
          <button type="button" className="rg-fermer" onClick={onResume} aria-label="Reprendre la partie">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        <div className="rg-corps">
          <div className="pz-actions">
            <button type="button" className="at-btn at-btn--principal pz-reprendre" autoFocus={focus} onClick={onResume}>
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M8 5.5v13l11-6.5Z" fill="currentColor" />
              </svg>
              Reprendre
            </button>
            <button type="button" className="at-btn at-btn--secondaire" onClick={onRestart}>
              Recommencer
            </button>
            <button type="button" className="at-btn at-btn--secondaire" onClick={onMenu}>
              Menu du jeu
            </button>
          </div>
          <Groupe titre="Réglages rapides">
            {children}
            <div className="rg-ligne rg-action">
              <span className="rg-texte">
                <span className="rg-nom">Volumes, thème, taille du texte</span>
              </span>
              <button type="button" className="at-btn at-btn--secondaire rg-essai" onClick={() => setOpen(true)}>
                Tous les réglages
              </button>
            </div>
          </Groupe>
        </div>
        <footer className="rg-pied">
          <p className="rg-note">La partie en cours sera perdue.</p>
          <button type="button" className="at-btn at-btn--secondaire" onClick={onHome}>
            Quitter vers l’accueil
          </button>
        </footer>
      </Dialog>
    </div>
  );
}

/** Met le jeu en pause quand la fenêtre perd le focus ou que l'onglet est caché (téléphone mis en veille…). */
export function useAutoPause(active: boolean, pause: () => void) {
  useEffect(() => {
    if (!active) return;
    const onHide = () => {
      if (document.hidden) pause();
    };
    window.addEventListener('blur', pause);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.removeEventListener('blur', pause);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [active, pause]);
}
