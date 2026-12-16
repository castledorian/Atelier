import type { ReactNode } from 'react';
import type { GameId } from '../game/goutte/rules';

/**
 * Les huit illustrations des cartes de jeu : un petit tableau vectoriel par jeu, dans les trois couleurs du site
 * (ivoire, marine, doré) et la couleur du jeu (`--jeu`, `--jeu-voile`, posées par `data-jeu` sur la carte).
 * Décoratives : elles n'ont pas de texte alternatif, le nom du jeu est écrit à côté.
 */

const INK = 'var(--encre)';
const PAPER = 'var(--papier-clair)';
const GOLD = 'var(--dore)';
const GAME = 'var(--jeu)';

/** Tache d'encre dans un coin : le même motif sur chaque carte, pour que la série se tienne. */
const Splash = ({ x, y, k = 1 }: { x: number; y: number; k?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`} fill={INK}>
    <path d="M0-16c6-1 9 4 14 3s8 5 4 9c-2 2 0 6-4 8-5 2-6-3-11-2-6 1-12-3-9-9 1-3-1-8 6-9Z" />
    <circle cx="-22" cy="-6" r="3" />
    <circle cx="24" cy="-18" r="2.2" />
    <circle cx="20" cy="14" r="2.6" />
  </g>
);

const Key = ({ x, y, ch, hot }: { x: number; y: number; ch: string; hot?: boolean }) => (
  <g>
    <rect x={x} y={y + 4} width="38" height="38" rx="7" fill={INK} opacity=".85" />
    <rect x={x} y={y} width="38" height="38" rx="7" fill={hot ? GOLD : PAPER} stroke={INK} strokeWidth="2.5" />
    <text x={x + 19} y={y + 26} textAnchor="middle" fontSize="20" fontWeight="700" fill={INK} fontFamily="var(--font-texte)">
      {ch}
    </text>
  </g>
);

const SCENES: Record<GameId, ReactNode> = {
  typing: (
    <>
      <g transform="rotate(-6 120 70)">
        <Key x={34} y={62} ch="A" />
        <Key x={78} y={44} ch="Z" />
        <Key x={122} y={32} ch="E" hot />
        <Key x={166} y={44} ch="R" />
      </g>
      <Splash x={206} y={112} k={0.8} />
    </>
  ),
  math: (
    <>
      <rect x="22" y="20" width="196" height="92" rx="8" fill={INK} />
      <text x="120" y="78" textAnchor="middle" fontSize="38" fontWeight="700" fill={PAPER} fontFamily="var(--font-texte)">
        2 + 3 = ?
      </text>
      <path d="M44 98h56" stroke={GOLD} strokeWidth="4" strokeLinecap="round" />
      <Splash x={206} y={118} k={0.9} />
    </>
  ),
  spelling: (
    <>
      <g transform="rotate(-5 110 70)">
        <rect x="42" y="30" width="132" height="76" rx="6" fill={PAPER} stroke={INK} strokeWidth="2.5" />
        <path d="M54 52h108M54 94h108" stroke={GAME} strokeWidth="1.5" opacity=".55" />
        <text x="108" y="82" textAnchor="middle" fontSize="38" fontWeight="700" fill={INK} fontFamily="var(--font-texte)">
          abc
        </text>
      </g>
      <g transform="rotate(38 188 76)">
        <rect x="176" y="22" width="16" height="84" rx="2" fill={GOLD} stroke={INK} strokeWidth="2.5" />
        <path d="M176 106h16l-8 18Z" fill={PAPER} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M181 118h6l-3 6Z" fill={INK} />
      </g>
    </>
  ),
  lexique: (
    <>
      <path d="M120 40c-20-12-46-12-76-4v64c30-8 56-8 76 4Z" fill={PAPER} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M120 40c20-12 46-12 76-4v64c-30-8-56-8-76 4Z" fill={PAPER} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M58 54c18-3 36-3 52 3M58 68c18-3 36-3 52 3M58 82c18-3 36-3 52 3M130 57c16-6 34-6 52-3M130 71c16-6 34-6 52-3" stroke={GAME} strokeWidth="3" strokeLinecap="round" fill="none" />
      <ellipse cx="120" cy="52" rx="92" ry="30" fill="none" stroke={INK} strokeWidth="1.8" strokeDasharray="2 7" strokeLinecap="round" opacity=".7" transform="rotate(-8 120 52)" />
      <circle cx="206" cy="30" r="7" fill={GOLD} stroke={INK} strokeWidth="2" />
      <circle cx="34" cy="38" r="5" fill={INK} />
    </>
  ),
  memory: (
    <>
      {[0, 1, 2, 3].map((i) => {
        const x = 62 + (i % 2) * 64;
        const y = 22 + Math.floor(i / 2) * 52;
        const hot = i === 1;
        return (
          <g key={i}>
            <rect x={x} y={y} width="52" height="44" rx="9" fill={hot ? GOLD : PAPER} stroke={INK} strokeWidth="2.5" />
            <path d={`M${x + 26} ${y + 9}c7 8 10 13 10 18a10 10 0 0 1-20 0c0-5 3-10 10-18Z`} fill={hot ? INK : GAME} />
          </g>
        );
      })}
      <Splash x={200} y={112} k={0.7} />
    </>
  ),
  pliage: (
    <>
      <path d="M52 26h72v88H52Z" fill={PAPER} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M124 26h64v88h-64Z" fill={GAME} opacity=".22" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" strokeDasharray="6 5" />
      <path d="M124 20v100" stroke={GOLD} strokeWidth="4" strokeLinecap="round" />
      <path d="M86 52c8-6 20-2 22 6s-6 10-4 18-16 8-22 0 0-18 4-24Z" fill={INK} />
      <path d="M162 52c-8-6-20-2-22 6s6 10 4 18 16 8 22 0 0-18-4-24Z" fill={INK} opacity=".35" />
    </>
  ),
  carte: (
    <>
      <path d="M32 38l50-12 52 14 52-14v76l-52 14-52-14-50 12Z" fill={PAPER} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M82 26v76M134 40v76" stroke={INK} strokeWidth="1.8" opacity=".5" />
      <path d="M48 74c10-14 22-10 30-2M96 48c10 6 14 18 30 14M152 86c8-10 20-8 30-14" stroke={GAME} strokeWidth="4" strokeLinecap="round" fill="none" />
      <path d="M150 18c-12 0-20 9-20 20 0 14 20 36 20 36s20-22 20-36c0-11-8-20-20-20Z" fill={GOLD} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="150" cy="38" r="7" fill={INK} />
    </>
  ),
  facteur: (
    <>
      <rect x="40" y="40" width="130" height="80" rx="6" fill={PAPER} stroke={INK} strokeWidth="2.5" />
      <path d="M42 44l63 44 63-44" fill="none" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="128" y="52" width="32" height="38" rx="3" fill={GOLD} stroke={INK} strokeWidth="2.5" transform="rotate(6 144 71)" />
      <path d="M137 66h14M137 74h14M137 82h9" stroke={INK} strokeWidth="2.5" strokeLinecap="round" transform="rotate(6 144 71)" />
      <path d="M52 108h38" stroke={GAME} strokeWidth="4" strokeLinecap="round" />
      <Splash x={206} y={34} k={0.7} />
    </>
  ),
};

/** Petite étoile dorée à quatre branches : la touche de vie commune à toutes les scènes. */
const Spark = ({ x, y, k = 1 }: { x: number; y: number; k?: number }) => (
  <path className="ga__etincelle" transform={`translate(${x} ${y}) scale(${k})`} fill={GOLD} d="M0-9c1.2 5 3.8 7.8 9 9-5.2 1.2-7.8 4-9 9-1.2-5-3.8-7.8-9-9 5.2-1.2 7.8-4 9-9Z" />
);

export function GameArt({ id, entier = false }: { id: GameId; entier?: boolean }) {
  return (
    <svg className="ga" viewBox="0 0 240 140" preserveAspectRatio={entier ? 'xMidYMid meet' : 'xMidYMid slice'} aria-hidden="true" focusable="false">
      <rect width="240" height="140" fill="var(--jeu-voile)" />
      <circle cx="30" cy="12" r="70" fill={GAME} opacity=".12" />
      <circle cx="226" cy="132" r="54" fill={GAME} opacity=".1" />
      <g className="ga__scene">{SCENES[id]}</g>
      <Spark x={20} y={30} k={0.8} />
      <Spark x={222} y={22} k={0.55} />
      {/* le bord bas de l'image est une vague de papier : la carte ressemble à une page posée sur l'encre */}
      <path d="M0 126c22-9 40 5 68-1s46-11 76-2 52 7 96-4v21H0Z" fill="var(--papier-clair)" />
      <path d="M0 126c22-9 40 5 68-1s46-11 76-2 52 7 96-4" fill="none" stroke={INK} strokeOpacity=".16" strokeWidth="1.4" />
    </svg>
  );
}
