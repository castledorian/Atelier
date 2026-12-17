import type { ReactNode } from 'react';
import { useFit } from './FitCard';
import { BetaBadge } from './MenuParts';
import { GameArt } from './GameArt';
import { JEU_THEME } from '../content/games';
import type { GameId } from '../game/goutte/rules';

/**
 * Le menu de lancement commun aux huit jeux (composant « MenuJeu » du système de design), toujours dans le même ordre :
 *  1. l'identité : la couverture du cahier (couleur du jeu) et son étiquette (matière, niveau, nom, une phrase) ;
 *  2. « Difficulté » (Apprenti, Standard, Expert) quand le jeu en a ;
 *  3. le choix propre au jeu (son, consigne, jeu, carte…) : des cartes à choisir, qui ne lancent rien seules ;
 *  4. les options propres au jeu, s'il en a ;
 *  5. « Jouer » (seul bouton principal, couleur du jeu) et « Comment jouer » ; puis Scores, Mes progrès, Réglages.
 * Les rubriques (Comment jouer, Scores…) s'ouvrent dans `GameSub`, sur la même feuille.
 */

const astuces: Record<GameId, string> = {
  typing: 'Regarde la première lettre du mot le plus près de la marge.',
  math: 'Fais le calcul dans ta tête, puis compare les réponses.',
  spelling: 'Relis la phrase tout doucement. Vérifie les petits mots aussi.',
  memory: 'Imagine des chemins entre les taches pour retenir leur place.',
  lexique: 'Relis la consigne à chaque mot. Cherches-tu le même sens ou un autre lien ?',
  facteur: 'Dis le nom du dessin. Écoute le premier son, puis lis le mot entier.',
  pliage: 'Imagine le pli comme un miroir.',
  carte: 'Repère les côtes et les frontières avant de poser ta goutte.',
};

export interface MenuChoice<T extends string> {
  id: T;
  label: string;
  hint?: string;
  /** record ou tampons déjà obtenus, en une ligne courte */
  record?: string;
  disabled?: boolean;
}

interface Props<D extends string, V extends string> {
  game: GameId;
  subject: string;
  /** niveau de classe (CP à CM2), quand le jeu en dépend */
  grade?: string;
  title: string;
  phrase: string;
  beta?: boolean;
  onHome: () => void;
  diff?: { options: ReadonlyArray<{ id: D; label: string }>; value: D; hint?: string; onChange: (d: D) => void };
  variant?: { legend: string; options: ReadonlyArray<MenuChoice<V>>; value: V; onChange: (v: V) => void };
  /** options propres au jeu (ex. page de départ) */
  extra?: ReactNode;
  onPlay: () => void;
  playDisabled?: boolean;
  /** « Record : 1 240 » pour le choix en cours */
  record?: string;
  /** élève connecté : « Inès · CM1 B » */
  player?: string;
  /** note courte sous le bouton (ex. séance de la classe) */
  note?: ReactNode;
  onHowto: () => void;
  onScores?: () => void;
  onProgress?: () => void;
  onSettings?: () => void;
  /** clé de recalcul de l'ajustement à l'écran */
  fitKey?: unknown;
  /** focus sur « Jouer » à l'ouverture (non quand le clavier tactile du jeu est affiché) */
  focusPlay?: boolean;
}

const Back = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </svg>
);
const Play = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
    <path d="M8 5.5v13l10.5-6.5z" />
  </svg>
);
const Star = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z" />
  </svg>
);
const Trend = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M4 17l6-6 4 4 6-7M15 8h5v5" />
  </svg>
);
const Gear = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <circle cx="12" cy="12" r="3.2" />
    <path d="M12 2.8v2.6M12 18.6v2.6M21.2 12h-2.6M5.4 12H2.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8M18.5 18.5l-1.8-1.8M7.3 7.3L5.5 5.5" />
  </svg>
);

export function GameMenu<D extends string, V extends string>(p: Props<D, V>) {
  const fit = useFit<HTMLElement>(p.fitKey);
  const label = p.grade ? `${p.subject} · ${p.grade}` : p.subject;
  return (
    <div className="overlay">
      <section ref={fit} className="at-feuille gm" data-jeu={JEU_THEME[p.game]} aria-labelledby="gm-title">
        <div className="gm-haut">
          <button type="button" className="at-btn at-btn--discret gm-retour" onClick={p.onHome}>
            <Back />
            Accueil
          </button>
          {p.player && <p className="gm-joueur">{p.player}</p>}
        </div>

        <header className="gm-couv">
          <div className="gm-art" aria-hidden="true">
            <GameArt id={p.game} entier />
          </div>
          <div className="gm-etiquette">
            <p className="at-etiquette gm-matiere">
              {label}
              {p.beta && <BetaBadge className="at-beta" />}
            </p>
            <h1 id="gm-title" className="gm-titre">
              {p.title}
            </h1>
            <p className="gm-phrase">{p.phrase}</p>
          </div>
        </header>

        {p.diff && (
          <div className="gm-bloc">
            <h2 className="gm-legende" id="gm-diff">
              Difficulté
            </h2>
            <div className="at-seg gm-seg" role="radiogroup" aria-labelledby="gm-diff">
              {p.diff.options.map((d) => (
                <button key={d.id} type="button" role="radio" aria-checked={p.diff?.value === d.id} onClick={() => p.diff?.onChange(d.id)}>
                  <span>{d.label}</span>
                </button>
              ))}
            </div>
            {p.diff.hint && (
              <p className="at-aide gm-aide" aria-live="polite">
                {p.diff.hint}
              </p>
            )}
          </div>
        )}

        {p.variant && (
          <div className="gm-bloc">
            <h2 className="gm-legende" id="gm-var">
              {p.variant.legend}
            </h2>
            <div className="gm-choix" role="radiogroup" aria-labelledby="gm-var" data-n={p.variant.options.length}>
              {p.variant.options.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  role="radio"
                  aria-checked={p.variant?.value === o.id}
                  disabled={o.disabled}
                  className="gm-carte"
                  onClick={() => p.variant?.onChange(o.id)}
                >
                  <span className="gm-carte__nom">{o.label}</span>
                  {o.hint && <span className="gm-carte__texte">{o.hint}</span>}
                  {o.record && <span className="gm-carte__record">{o.record}</span>}
                </button>
              ))}
            </div>
          </div>
        )}

        {p.extra && <div className="gm-bloc">{p.extra}</div>}

        <details className="gm-astuce">
          <summary>Un petit conseil</summary>
          <p>{astuces[p.game]}</p>
        </details>
        <div className="gm-action">
          <button type="button" className="at-btn at-btn--principal at-btn--large gm-jouer" autoFocus={p.focusPlay ?? true} disabled={p.playDisabled} onClick={p.onPlay}>
            <Play />
            Jouer
          </button>
          <button type="button" className="at-btn at-btn--secondaire" onClick={p.onHowto}>
            Comment jouer
          </button>
          {p.record && <p className="gm-record">{p.record}</p>}
        </div>
        {p.note && <p className="gm-note">{p.note}</p>}

        {(p.onScores || p.onProgress || p.onSettings) && (
          <nav className="gm-liens" aria-label="Plus d’options">
            {p.onScores && (
              <button type="button" className="at-btn at-btn--discret" onClick={p.onScores}>
                <Star />
                Scores
              </button>
            )}
            {p.onProgress && (
              <button type="button" className="at-btn at-btn--discret" onClick={p.onProgress}>
                <Trend />
                Mes progrès
              </button>
            )}
            {p.onSettings && (
              <button type="button" className="at-btn at-btn--discret" onClick={p.onSettings}>
                <Gear />
                Réglages
              </button>
            )}
          </nav>
        )}
      </section>
    </div>
  );
}

/** Une rubrique du menu (Comment jouer, Scores, Mes progrès, Réglages) : même feuille, même couleur, « Retour » en haut. */
export function GameSub({ game, title, onBack, children, fitKey }: { game: GameId; title: string; onBack: () => void; children: ReactNode; fitKey?: unknown }) {
  const fit = useFit<HTMLElement>(fitKey ?? title);
  return (
    <div className="overlay">
      <section ref={fit} className="at-feuille gm gm--rubrique" data-jeu={JEU_THEME[game]} aria-labelledby="gm-sub-title">
        <div className="gm-haut">
          <button type="button" className="at-btn at-btn--discret gm-retour" onClick={onBack} autoFocus>
            <Back />
            Retour
          </button>
        </div>
        <div className="gm-filet" aria-hidden="true" />
        <h2 id="gm-sub-title" className="gm-titre gm-titre--rubrique">
          {title}
        </h2>
        <div className="gm-corps">{children}</div>
      </section>
    </div>
  );
}
