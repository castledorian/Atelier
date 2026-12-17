import type { ReactNode } from 'react';
import type { GameId } from '../game/goutte/rules';

/**
 * Les huit illustrations des cartes de jeu : un objet net, centré, au même trait (3 px), en aplats.
 * Trois couleurs du site (ivoire, marine, doré) et la couleur du jeu (`--jeu`, `--jeu-voile`, posées par `data-jeu` sur la carte).
 * Décoratives : pas de texte alternatif, le nom du jeu est écrit à côté.
 */

const INK = 'var(--encre)';
const PAPER = 'var(--papier-clair)';
const GOLD = 'var(--dore)';
const GAME = 'var(--jeu)';
const W = 3;

/** Une touche de clavier : le dessus et, dessous, l'épaisseur. */
const Key = ({ x, y, w = 40, ch, hot }: { x: number; y: number; w?: number; ch?: string; hot?: boolean }) => (
  <g>
    <rect x={x} y={y + 5} width={w} height="40" rx="9" fill={INK} />
    <rect x={x} y={y} width={w} height="40" rx="9" fill={hot ? GOLD : PAPER} stroke={INK} strokeWidth={W} />
    {ch && (
      <text x={x + w / 2} y={y + 27} textAnchor="middle" fontSize="21" fontWeight="700" fill={INK} fontFamily="var(--font-texte)">
        {ch}
      </text>
    )}
  </g>
);

const SCENES: Record<GameId, ReactNode> = {
  typing: (
    <>
      <Key x={28} y={30} w={36} ch="A" />
      <Key x={72} y={30} w={36} ch="Z" />
      <Key x={116} y={30} w={36} ch="E" hot />
      <Key x={160} y={30} w={36} ch="R" />
      <Key x={48} y={84} w={148} />
    </>
  ),
  math: (
    <>
      <rect x="38" y="22" width="164" height="98" rx="11" fill={INK} />
      <rect x="47" y="31" width="146" height="80" rx="6" fill="none" stroke={PAPER} strokeOpacity=".4" strokeWidth="2" />
      <text x="120" y="77" textAnchor="middle" fontSize="35" fontWeight="700" fill={PAPER} fontFamily="var(--font-texte)">
        2 + 3 = ?
      </text>
      <path d="M72 92h44" stroke={GOLD} strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  spelling: (
    <>
      <rect x="34" y="30" width="124" height="80" rx="8" fill={PAPER} stroke={INK} strokeWidth={W} />
      <path d="M48 54h96M48 94h96" stroke={GAME} strokeWidth="2" opacity=".5" />
      <text x="96" y="82" textAnchor="middle" fontSize="38" fontWeight="700" fill={INK} fontFamily="var(--font-texte)">
        abc
      </text>
      <g transform="translate(-16 4) rotate(38 184 72)">
        <rect x="176" y="20" width="16" height="72" rx="3" fill={GOLD} stroke={INK} strokeWidth={W} />
        <path d="M176 92h16l-8 20Z" fill={PAPER} stroke={INK} strokeWidth={W} strokeLinejoin="round" />
        <path d="M181 105h6l-3 7Z" fill={INK} />
      </g>
    </>
  ),
  lexique: (
    <>
      <ellipse cx="120" cy="70" rx="98" ry="44" fill="none" stroke={INK} strokeOpacity=".3" strokeWidth="2" />
      <circle cx="204" cy="92" r="7" fill={GOLD} stroke={INK} strokeWidth="2.5" />
      <circle cx="28" cy="58" r="5" fill={INK} />
      <path d="M120 46C98 36 68 36 42 44v62c26-8 56-8 78 2Z" fill={PAPER} stroke={INK} strokeWidth={W} strokeLinejoin="round" />
      <path d="M120 46c22-10 52-10 78-2v62c-26-8-56-8-78 2Z" fill={PAPER} stroke={INK} strokeWidth={W} strokeLinejoin="round" />
      <path d="M56 62h50M56 74h50M56 86h36M134 62h50M134 74h50M134 86h36" stroke={GAME} strokeWidth="3.5" strokeLinecap="round" />
    </>
  ),
  memory: (
    <>
      {[0, 1, 2, 3].map((i) => {
        const x = 62 + (i % 2) * 64;
        const y = 20 + Math.floor(i / 2) * 56;
        const hot = i === 1;
        return (
          <g key={i}>
            <rect x={x} y={y} width="52" height="44" rx="9" fill={hot ? GOLD : PAPER} stroke={INK} strokeWidth={W} />
            <path d={`M${x + 26} ${y + 9}c7 8 10 13 10 18a10 10 0 0 1-20 0c0-5 3-10 10-18Z`} fill={hot ? INK : GAME} />
          </g>
        );
      })}
    </>
  ),
  pliage: (
    <>
      <path d="M52 26h68v88H52Z" fill={PAPER} stroke={INK} strokeWidth={W} strokeLinejoin="round" />
      <path d="M120 26h68v88h-68Z" fill={GAME} fillOpacity=".22" stroke={INK} strokeWidth={W} strokeLinejoin="round" strokeDasharray="6 5" />
      <path d="M120 20v100" stroke={GOLD} strokeWidth="4" strokeLinecap="round" />
      <path d="M86 52c8-6 20-2 22 6s-6 10-4 18-16 8-22 0 0-18 4-24Z" fill={INK} />
      <path d="M154 52c-8-6-20-2-22 6s6 10 4 18 16 8 22 0 0-18-4-24Z" fill={INK} fillOpacity=".35" />
    </>
  ),
  carte: (
    <>
      <path d="M32 38l50-12 52 14 52-14v76l-52 14-52-14-50 12Z" fill={PAPER} stroke={INK} strokeWidth={W} strokeLinejoin="round" />
      <path d="M82 26v76M134 40v76" stroke={INK} strokeWidth="2" opacity=".35" />
      <path d="M48 74c10-14 22-10 30-2M96 48c10 6 14 18 30 14" stroke={GAME} strokeWidth="4" strokeLinecap="round" fill="none" />
      <path d="M156 16c-12 0-20 9-20 20 0 14 20 36 20 36s20-22 20-36c0-11-8-20-20-20Z" fill={GOLD} stroke={INK} strokeWidth={W} strokeLinejoin="round" />
      <circle cx="156" cy="36" r="7" fill={INK} />
    </>
  ),
  horloge: (
    <>
      <circle cx="120" cy="70" r="52" fill={PAPER} stroke={INK} strokeWidth={W} />
      <path d="M120 24v8M120 108v8M74 70h8M158 70h8" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      <path d="M120 70V46" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <path d="M120 70l26 14" stroke={GAME} strokeWidth="4.5" strokeLinecap="round" />
      <circle cx="120" cy="70" r="6" fill={GOLD} stroke={INK} strokeWidth="3" />
    </>
  ),
  robot: (
    <>
      <rect x="44" y="20" width="152" height="108" rx="8" fill={PAPER} stroke={INK} strokeWidth={W} />
      <path d="M82 20v108M120 20v108M158 20v108M44 56h152M44 92h152" stroke={INK} strokeWidth="1.6" opacity=".28" />
      <rect x="84" y="22" width="34" height="32" rx="5" fill={INK} />
      <rect x="84" y="94" width="34" height="32" rx="5" fill={INK} />
      <rect x="160" y="94" width="34" height="32" rx="5" fill={INK} />
      <path d="M63 110V74h76V38h38" stroke={GAME} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 9" fill="none" />
      <path d="M177 30l4 9 10 1-7.5 6.5 2.5 9.5-9-5.5-9 5.5 2.5-9.5-7.5-6.5 10-1Z" fill={GOLD} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <rect x="49" y="97" width="28" height="26" rx="7" fill={GAME} stroke={INK} strokeWidth="3.5" />
      <circle cx="58" cy="106" r="3" fill={PAPER} />
      <circle cx="68" cy="106" r="3" fill={PAPER} />
      <path d="M63 97v-6" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
    </>
  ),
  facteur: (
    <>
      <rect x="40" y="36" width="160" height="84" rx="8" fill={PAPER} stroke={INK} strokeWidth={W} />
      <path d="M42 40l78 54 78-54" fill="none" stroke={INK} strokeWidth={W} strokeLinejoin="round" />
      <rect x="158" y="48" width="32" height="38" rx="4" fill={GOLD} stroke={INK} strokeWidth={W} />
      <path d="M166 62h16M166 70h16M166 78h10" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
};

export function GameArt({ id, entier = false }: { id: GameId; entier?: boolean }) {
  return (
    <svg className="ga" viewBox="0 0 240 140" preserveAspectRatio={entier ? 'xMidYMid meet' : 'xMidYMid slice'} aria-hidden="true" focusable="false">
      <rect width="240" height="140" fill="var(--jeu-voile)" />
      <circle cx="120" cy="70" r="62" fill={PAPER} fillOpacity=".55" />
      {SCENES[id]}
    </svg>
  );
}
