import type { ReactNode, Ref } from 'react';
import { Dialog } from './Dialog';
import { JEU_THEME } from '../content/games';
import type { GameId } from '../game/goutte/rules';

/**
 * Écrans communs pendant une partie (phase D) : la pause et la fin de partie.
 * Même feuille que le menu du jeu (filet de la couleur du cahier en haut), mais posée sur la partie en cours.
 * Les sept autres jeux s'en serviront à leur tour ; chacun garde son contenu propre (statistiques, aide ciblée…).
 */

const Back = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </svg>
);

/** Le cadre : une feuille modale, filet de couleur, « Accueil » en haut. `wide` : deux colonnes sur grand écran (fin de partie). */
export function GamePanel({
  game,
  titleId,
  wide = false,
  onHome,
  children,
}: {
  game: GameId;
  titleId: string;
  wide?: boolean;
  onHome?: () => void;
  children: ReactNode;
}) {
  return (
    <div className="overlay">
      <Dialog className={`at-feuille gp${wide ? ' gp--large' : ''}`} labelledBy={titleId}>
        <div className="gp-filet" aria-hidden="true" data-jeu={JEU_THEME[game]} />
        {onHome && (
          <div className="gp-haut">
            <button type="button" className="at-btn at-btn--discret" onClick={onHome}>
              <Back />
              Accueil
            </button>
          </div>
        )}
        <div className="gp-corps" data-jeu={JEU_THEME[game]}>
          {children}
        </div>
      </Dialog>
    </div>
  );
}

/** La pause : « Reprendre » d'abord, puis Recommencer et Menu du jeu ; les réglages du jeu en bas. */
export function GamePause({
  game,
  focus = true,
  onResume,
  onRestart,
  onMenu,
  onHome,
  settings,
}: {
  game: GameId;
  /** focus sur « Reprendre » (non quand le clavier tactile du jeu est affiché) */
  focus?: boolean;
  onResume: () => void;
  onRestart: () => void;
  onMenu: () => void;
  onHome: () => void;
  settings?: ReactNode;
}) {
  return (
    <GamePanel game={game} titleId="pause-title" onHome={onHome}>
      <h2 id="pause-title" className="gp-titre">
        Pause
      </h2>
      <div className="gp-actions gp-actions--pile">
        <button type="button" className="at-btn at-btn--principal at-btn--large" autoFocus={focus} onClick={onResume}>
          Reprendre
        </button>
        <div className="gp-actions">
          <button type="button" className="at-btn at-btn--secondaire" onClick={onRestart}>
            Recommencer
          </button>
          <button type="button" className="at-btn at-btn--secondaire" onClick={onMenu}>
            Menu du jeu
          </button>
        </div>
      </div>
      {settings && <div className="gp-reglages">{settings}</div>}
    </GamePanel>
  );
}

/** Le résultat d'une partie : étiquette, titre, grand score (avec « Nouveau record » quand c'est vrai) et quelques chiffres réels. */
export function GameResult({
  label,
  title,
  titleId,
  score,
  unit = 'points',
  record = false,
  cells,
}: {
  label: string;
  title: string;
  titleId: string;
  score: ReactNode;
  unit?: string;
  record?: boolean;
  cells: ReadonlyArray<[string, string]>;
}) {
  return (
    <>
      <p className="at-etiquette gp-etiquette">{label}</p>
      <h2 id={titleId} className="gp-titre">
        {title}
      </h2>
      <div className="gp-score-ligne">
        <p className="gp-score">
          {score}
          <span className="gp-unite">{unit}</span>
        </p>
        {record && <p className="gp-record">Nouveau record&nbsp;!</p>}
      </div>
      {cells.length > 0 && (
        <dl className="gp-chiffres" style={{ gridTemplateColumns: `repeat(${cells.length}, minmax(0, 1fr))` }}>
          {cells.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}
    </>
  );
}

/** Les deux boutons de fin : Rejouer (principal, couleur du jeu) et Menu du jeu. */
export function GameEndActions({ replayRef, armed, onReplay, onMenu }: { replayRef?: Ref<HTMLButtonElement>; armed: boolean; onReplay: () => void; onMenu: () => void }) {
  return (
    <div className="gp-actions">
      <button ref={replayRef} type="button" className="at-btn at-btn--principal at-btn--large" aria-disabled={!armed} onClick={() => armed && onReplay()}>
        Rejouer
      </button>
      <button type="button" className="at-btn at-btn--secondaire" onClick={() => armed && onMenu()}>
        Menu du jeu
      </button>
    </div>
  );
}

/** Ne pas envoyer la touche d’activation au moteur qui écoute sur window. */
export function PauseButton({ onPause }: { onPause: () => void }) {
  return (
    <button
      type="button"
      className="pause-btn"
      aria-keyshortcuts="Escape"
      aria-label="Pause"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') e.stopPropagation();
      }}
      onClick={onPause}
    >
      <span />
      <span />
    </button>
  );
}
