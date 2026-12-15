import type { CSSProperties, ReactNode } from 'react';
import { BetaBadge } from './MenuParts';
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

/** Les cahiers ne sont pas alignés au cordeau : une légère inclinaison, toujours la même pour un même rang. */
const TILTS = ['-1.2deg', '0.8deg', '-0.5deg', '1.1deg', '-0.9deg', '0.5deg', '-1deg', '0.9deg'];

const Arrow = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

/** Un cahier (composant « Cahier ») : un clic ouvre le jeu ; le « i » montre un extrait. Pas d'animation d'ouverture. */
export function Cahier({ c, index, onPlay, onPreview }: { c: Card; index: number; onPlay: () => void; onPreview: () => void }) {
  const stamps = c.stamps?.() ?? 0;
  return (
    <li className="ac-cahier" data-jeu={JEU_THEME[c.id]} style={{ '--tilt': TILTS[index % TILTS.length] } as CSSProperties}>
      <button type="button" className="at-cahier" aria-describedby={`ac-d-${c.id}`} onClick={onPlay}>
        <span className="at-cahier__couv" aria-hidden="true" />
        <span className="at-cahier__elastique" aria-hidden="true" />
        <span className="at-cahier__etiquette">
          <span className="at-cahier__matiere">
            {c.tag}
            {c.beta && <BetaBadge className="at-beta" />}
          </span>
          <span className="at-cahier__nom">{c.name}</span>
          <span className="ac-cahier__phrase" aria-hidden="true">
            {c.text}
          </span>
        </span>
        {stamps > 0 && (
          <span className="ac-tampons" role="img" aria-label={`Tampons : ${stamps} sur 6`}>
            {Array.from({ length: 6 }, (_, k) => (
              <i key={k} data-on={k < stamps ? 'yes' : 'no'} />
            ))}
          </span>
        )}
      </button>
      <span className="ac-bulle" id={`ac-d-${c.id}`}>
        {c.text}
      </span>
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
      <span className="at-reprise__mini" aria-hidden="true" />
      <span className="at-reprise__txt">
        <span className="at-etiquette">{r.kind === 'session' ? 'Séance de la classe' : 'Reprendre'}</span>
        <b>{name}</b>
        <small>{detail}</small>
      </span>
      <span className="at-reprise__fleche">
        <Arrow />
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
