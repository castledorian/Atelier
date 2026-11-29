import { useEffect } from 'react';
import { BackButton } from './BackButton';
import { Dialog } from './Dialog';
import { SettingsRow } from './MenuParts';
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
    <div className="overlay">
      <Dialog className="card card-game w-full max-w-[440px]" labelledBy="pause-title">
        <div className="card-top">
          <BackButton onClick={onHome} />
        </div>
        <h2 id="pause-title" className="title-sm">
          Pause
        </h2>
        <div className="rule" aria-hidden="true" />
        <div className="mt-[var(--sp)] grid gap-3">
          <button type="button" className="btn btn-primary" autoFocus onClick={onResume}>
            Reprendre
          </button>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" className="btn btn-ghost" onClick={onRestart}>
              Recommencer
            </button>
            <button type="button" className="btn btn-ghost" onClick={onMenu}>
              Menu du jeu
            </button>
          </div>
        </div>
        <div className="mt-[var(--sp)] border-t-2 border-dashed border-ink/25 pt-2">
          <SettingsRow settings={settings} onChange={onChange} shake />
        </div>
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
