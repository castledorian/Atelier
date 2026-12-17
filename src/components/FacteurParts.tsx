import { useState } from 'react';
import { pictureOf } from '../game/facteur/pictures';
import { parts, plain } from '../game/facteur/words';
import type { FWord } from '../game/facteur/words';

/** Pièces visuelles du « Facteur », partagées par le jeu et son extrait animé de l'accueil. */

export type MailboxState = 'idle' | 'off' | 'hint' | 'no' | 'ok';

/** Les lettres d'un mot ; les lettres muettes sont grisées. */
export function Mark({ mark }: { mark: string }) {
  return (
    <>
      {parts(mark).map((p, i) => (
        <span key={i} className={p.mute ? 'fct-mute' : undefined}>
          {p.text}
        </span>
      ))}
    </>
  );
}

export function PictureView({ word }: { word: FWord }) {
  const pic = pictureOf(word);
  const [broken, setBroken] = useState(false);
  if (!pic) return null;
  if (pic.src && !broken) return <img className="fct-img" src={pic.src} alt="" draggable={false} onError={() => setBroken(true)} />;
  return (
    <span className="fct-emoji" aria-hidden="true">
      {pic.emoji}
    </span>
  );
}

export function Mailbox({ i, word, state, onTap }: { i: number; word: FWord; state: MailboxState; onTap?: (i: number) => void }) {
  return (
    <button
      type="button"
      className="fct-box"
      data-state={state}
      aria-disabled={state === 'off' ? true : undefined}
      aria-label={`Boîte ${i + 1} : ${plain(word.mark)}`}
      onClick={onTap ? () => onTap(i) : undefined}
      tabIndex={onTap ? undefined : -1}
    >
      <svg className="fct-box-art" viewBox="0 0 120 80" aria-hidden="true" focusable="false">
        <path className="fct-box-body" d="M8 78 V32 a52 30 0 0 1 104 0 V78 Z" />
        <path className="fct-box-shine" d="M16 74 V33 a44 24 0 0 1 22 -20 C26 26 24 48 24 74 Z" />
        <path className="fct-box-door" d="M30 78 V50 H90 V78" />
        <rect className="fct-box-slot" x="30" y="30" width="60" height="7" rx="3.5" />
        <g className="fct-box-flag">
          <rect x="104" y="12" width="4" height="30" />
          <rect x="94" y="12" width="14" height="10" rx="2" />
        </g>
      </svg>
      <span className="fct-word" style={{ fontSize: `clamp(20px, min(${(46 / Math.max(5, plain(word.mark).length)).toFixed(2)}cqw, 8cqh), 54px)` }}>
        <Mark mark={word.mark} />
      </span>
    </button>
  );
}

/** Les trois étoiles de fin de partie : dessinées, pleines ou vides (jamais un caractère de texte). */
export function Stars({ n }: { n: number }) {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <svg key={i} className={i < n ? 'fct-star is-on is-new' : 'fct-star'} style={{ animationDelay: `${i * 0.14}s` }} viewBox="0 0 48 46" aria-hidden="true" focusable="false">
          <path d="M24 3.5l5.9 12.2 13.4 1.8-9.8 9.3 2.5 13.3L24 33.5 11.9 40.1l2.5-13.3-9.8-9.3 13.4-1.8z" />
        </svg>
      ))}
    </>
  );
}

/** Pictogrammes de l'aide : un trait, une épaisseur (comme le reste du site). */
export function FctIcon({ name }: { name: 'colis' | 'boite' | 'retour' }) {
  return (
    <svg className="fct-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {name === 'colis' && (
        <>
          <path d="M3.5 8 12 4l8.5 4v8L12 20l-8.5-4z" />
          <path d="M3.5 8 12 12l8.5-4M12 12v8" />
        </>
      )}
      {name === 'boite' && (
        <>
          <path d="M4 20v-8a6 6 0 0 1 12 0v8z" />
          <path d="M8 11h4M20 20v-9M20 11h-3" />
        </>
      )}
      {name === 'retour' && (
        <>
          <path d="M5 12a7 7 0 1 1 2.1 5" />
          <path d="M5 6v6h6" />
        </>
      )}
    </svg>
  );
}
