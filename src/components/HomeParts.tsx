import type { ReactNode } from 'react';
import { GameArt } from './GameArt';
import { InfoButton } from './Preview';
import type { PreviewGame } from './Preview';
import { JEU_THEME } from '../content/games';
import type { GameId } from '../game/goutte/rules';
import type { Resume } from '../game/resume';
import { whenLabel } from '../game/resume';
import type { BossPhase } from '../game/boss/state';

/** Pièces de l'accueil élève, construites sur les composants du système de design (classes `at-*`, mise en page `ac-*`). */

export interface Card {
  id: GameId & PreviewGame;
  tag: string;
  name: string;
  text: string;
  stamps?: () => number;
  beta?: boolean;
}

const Arrow = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

/** Une carte de jeu : l'illustration, la matière, le nom, une phrase, les tampons gagnés et le bouton « jouer ». Un clic ouvre le menu du jeu ; le « i » montre un extrait. */
export function CarteJeu({ c, onPlay, onPreview, dernier = false }: { c: Card; onPlay: () => void; onPreview: () => void; dernier?: boolean }) {
  const stamps = c.stamps?.() ?? 0;
  return (
    <li className="ac-jeu" data-jeu={JEU_THEME[c.id]} data-dernier={dernier ? 'yes' : undefined}>
      <h3 className="ac-jeu__h">
        <button type="button" className="ac-jeu__bouton" aria-labelledby={`ac-n-${c.id}`} aria-describedby={`ac-d-${c.id}`} onClick={onPlay}>
        <span className="ac-jeu__visuel" aria-hidden="true">
          <GameArt id={c.id} />
          {c.beta && <span className="ac-jeu__beta">Bêta</span>}
          {dernier && <span className="ac-jeu__ruban">Dernier jeu</span>}
        </span>
        <span className="ac-jeu__corps">
          <span className="ac-jeu__matiere">
            <span className="ac-jeu__tag">{c.tag}</span>
            {c.beta && <span className="ac-jeu__sr">Bêta</span>}
          </span>
          <span className="ac-jeu__nom" id={`ac-n-${c.id}`}>
            {c.name}
          </span>
          <span className="ac-jeu__texte" id={`ac-d-${c.id}`}>
            {c.text}
          </span>
          <span className="ac-jeu__pied">
            {stamps > 0 ? (
              <span className="ac-tampons" role="img" aria-label={`Tampons : ${stamps} sur 6`}>
                {Array.from({ length: 6 }, (_, k) => (
                  <i key={k} data-on={k < stamps ? 'yes' : 'no'} />
                ))}
              </span>
            ) : (
              <span />
            )}
            <span className="ac-jeu__jouer" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5.5v13l11-6.5Z" />
              </svg>
            </span>
          </span>
        </span>
        </button>
      </h3>
      <InfoButton small onClick={onPreview} label={`Voir un extrait : ${c.name}`} />
    </li>
  );
}

/** Le bouton « Reprendre » (composant « Reprise ») : séance de classe d'abord, sinon le dernier jeu joué. */
export function Reprise({ r, name, onOpen }: { r: Resume; name: string; onOpen: () => void }) {
  const more = r.kind === 'session' && r.count > 1 ? ` · ${r.count} séances à faire` : '';
  const detail = r.kind === 'session' ? `${r.title} · ${r.left} essai${r.left > 1 ? 's' : ''} restant${r.left > 1 ? 's' : ''}${more}` : `Joué ${whenLabel(r.at)}`;
  return (
    <button type="button" className="at-reprise ac-reprise" data-jeu={JEU_THEME[r.game]} onClick={onOpen}>
      <span className="ac-reprise__visuel" aria-hidden="true">
        <GameArt id={r.game} />
      </span>
      <span className="at-reprise__txt">
        <span className="at-etiquette">{r.kind === 'session' ? 'Séance de la classe' : 'Reprendre'}</span>
        <b>{name}</b>
        <small>{detail}</small>
        <span className="ac-reprise__action">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
            <path d="M8 5.5v13l11-6.5Z" />
          </svg>
          Continuer
        </span>
      </span>
    </button>
  );
}

/** Sans compte : la goutte endormie, en pointillés, et une invitation. Aucune fausse progression. */
export function GoutteInvite({ art, onCode }: { art: ReactNode; onCode: () => void }) {
  return (
    <section className="at-goutte ac-goutte ac-goutte--invite" aria-labelledby="ac-invite-t">
      <span className="at-goutte__art" aria-hidden="true">
        {art}
      </span>
      <span className="ac-goutte__txt">
        <span className="at-etiquette">Ma goutte</span>
        <h2 className="at-goutte__nom" id="ac-invite-t">
          Une goutte t’attend
        </h2>
        <span className="at-goutte__stade">Avec ton code de classe, elle grandit quand tu joues.</span>
        <button type="button" className="at-btn at-btn--secondaire ac-goutte__code" onClick={onCode}>
          J’ai un code
        </button>
      </span>
    </section>
  );
}

const CAVE_TEXT: Record<BossPhase, (name: string) => string> = {
  won: () => 'L’encre a été vaincue. Revoir l’exploit de la classe.',
  final: (n) => `${n} vous attend : le grand combat est ouvert.`,
  growing: (n) => `Quelque chose grossit au fond : on l’appelle déjà ${n}.`,
  early: () => 'Quelque chose dort au fond. Mieux vaut ne pas s’approcher… pour l’instant.',
};

/** La porte de la grotte (réservée aux comptes connectés, règle inchangée). */
export function GrotteCarte({ phase, formName, size, onOpen }: { phase: BossPhase; formName: string; size: number; onOpen: () => void }) {
  return (
    <button type="button" className="at-fiche ac-grotte" onClick={onOpen}>
      <span className="cave-door-art ac-grotte__trou" aria-hidden="true">
        <span className="cave-door-drop" data-size={size} />
      </span>
      <span className="ac-grotte__txt">
        <span className="at-etiquette">Fin d’année</span>
        <span className="ac-grotte__nom">La grotte</span>
        <span className="ac-grotte__phrase">{(CAVE_TEXT[phase] ?? CAVE_TEXT.early)(formName)}</span>
      </span>
      <span className="ac-grotte__fleche">
        <Arrow />
      </span>
    </button>
  );
}
