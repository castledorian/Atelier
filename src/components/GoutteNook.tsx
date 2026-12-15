import type { CSSProperties } from 'react';
import { GoutteArt } from './GoutteArt';
import { useGoutte } from './useGoutte';
import { STAGES, levelProgress, stageOf, xpOf } from '../game/goutte/rules';

/**
 * La carte de la goutte sur l'accueil (composant « Goutte » du système de design) : le vrai dessin, son nom,
 * son stade et son niveau, la jauge d'expérience (en or : c'est une récompense) et une ligne d'état.
 * Toute la carte ouvre « Ma goutte ». Elle respire au repos, sauf si l'appareil demande moins d'animations.
 */
export default function GoutteNook({ token, onOpen }: { token: string | null; onOpen: () => void }) {
  const { view } = useGoutte(token, false);
  const lp = levelProgress(xpOf(view.counters));
  const stage = stageOf(lp.level);
  const { mood, treatsLeft } = view;
  const state =
    mood === 'sleep'
      ? 'Elle dort : joue pour la réveiller.'
      : mood === 'hungry'
        ? 'Elle a faim !'
        : treatsLeft > 0
          ? `${treatsLeft > 99 ? '99+' : treatsLeft} friandise${treatsLeft > 1 ? 's' : ''} à lui donner`
          : 'En pleine forme';
  const pct = Math.round(lp.fill * 100);
  return (
    <button type="button" className="at-fiche at-goutte at-respire ac-goutte" onClick={onOpen} aria-label={`Ma goutte ${view.look.name}, niveau ${lp.level} : ${state}. Ouvrir.`}>
      <span className="at-goutte__art" aria-hidden="true">
        <GoutteArt look={view.look} stage={stage} mood={mood} size={96} />
      </span>
      <span className="ac-goutte__txt" aria-hidden="true">
        <span className="at-etiquette">Ma goutte</span>
        <span className="at-goutte__nom">{view.look.name}</span>
        <span className="at-goutte__stade">
          {STAGES[stage].name} · niveau {lp.level}
        </span>
        <span className="at-jauge" style={{ '--rempli': `${pct}%` } as CSSProperties}>
          <i />
        </span>
        <span className="at-goutte__suite" data-alert={mood === 'hungry' ? 'yes' : 'no'}>
          {state}
        </span>
      </span>
    </button>
  );
}
