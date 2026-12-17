import { useRef } from 'react';
import { hourAngle, minuteAngle } from '../game/horloge/time';
import type { Jump, Time } from '../game/horloge/time';
import { digitalOf, durationOf } from '../game/horloge/time';

/** Les pièces dessinées de « L'Horloge » : le cadran à aiguilles et l'aide des durées. Décor et saisie sont gérés par l'écran du jeu. */

const C = 100;
const pt = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return { x: C + r * Math.sin(a), y: C - r * Math.cos(a) };
};

/** Angle « déroulé » : l'aiguille prend toujours le plus court chemin (de 55 min à 0 min, elle avance de 5 min au lieu de reculer d'un tour). */
function useUnwrapped(target: number): number {
  const prev = useRef(target);
  const delta = ((((target - prev.current) % 360) + 540) % 360) - 180;
  prev.current += delta;
  return prev.current;
}

const TICKS = Array.from({ length: 60 }, (_, i) => i);
const HOURS = Array.from({ length: 12 }, (_, i) => i + 1);
const MINS = Array.from({ length: 12 }, (_, i) => i * 5);

interface FaceProps {
  time: Time;
  /** all : chiffres des heures et des minutes · hours : les heures seulement · none : les traits seulement */
  face: 'all' | 'hours' | 'none';
  /** l'heure juste, dessinée en pointillés (correction) */
  ghost?: Time | null;
  label: string;
  /** petite horloge (durées) : les chiffres des minutes sont retirés */
  small?: boolean;
}

export function ClockFace({ time, face, ghost, label, small }: FaceProps) {
  const hAngle = useUnwrapped(hourAngle(time));
  const mAngle = useUnwrapped(minuteAngle(time));
  const showMins = face === 'all' && !small;
  return (
    <svg className="hl-clock" data-small={small ? '' : undefined} viewBox="0 0 200 200" role="img" aria-label={label} focusable="false">
      <circle className="hl-face" cx={C} cy={C} r="84" />
      {TICKS.map((i) => {
        const big = i % 5 === 0;
        const a = pt(i * 6, big ? 70 : 77);
        const b = pt(i * 6, 82);
        return <line key={i} className={big ? 'hl-tick hl-tick--big' : 'hl-tick'} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
      })}
      {face !== 'none' &&
        HOURS.map((h) => {
          const p = pt(h * 30, 57);
          return (
            <text key={h} className="hl-num" x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" aria-hidden="true">
              {h}
            </text>
          );
        })}
      {showMins &&
        MINS.map((m) => {
          const p = pt((m || 60) * 6, 93);
          return (
            <text key={m} className="hl-min" x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" aria-hidden="true">
              {m === 0 ? 60 : m}
            </text>
          );
        })}
      {ghost && (
        <g className="hl-ghost" aria-hidden="true">
          <line x1={C} y1={C} x2={pt(hourAngle(ghost), 44).x} y2={pt(hourAngle(ghost), 44).y} className="hl-ghost-h" />
          <line x1={C} y1={C} x2={pt(minuteAngle(ghost), 68).x} y2={pt(minuteAngle(ghost), 68).y} className="hl-ghost-m" />
        </g>
      )}
      <g className="hl-hand" style={{ transform: `rotate(${hAngle}deg)` }}>
        <line className="hl-hour" x1={C} y1={C + 8} x2={C} y2={C - 44} />
      </g>
      <g className="hl-hand" style={{ transform: `rotate(${mAngle}deg)` }}>
        <line className="hl-minute" x1={C} y1={C + 10} x2={C} y2={C - 68} />
      </g>
      <circle className="hl-pin" cx={C} cy={C} r="6" />
    </svg>
  );
}

/** L'aide d'Apprenti pour une durée : les étapes de repère, d'une heure à l'autre ; les minutes de chaque saut apparaissent après la réponse. */
export function JumpsAid({ jumps, reveal }: { jumps: Jump[]; reveal: boolean }) {
  if (!jumps.length) return null;
  return (
    <ol className="hl-jumps" aria-label="Pour t’aider, les étapes du calcul">
      {jumps.map((j, i) => (
        <li key={i}>
          <span className="hl-jump-time">{digitalOf(j.from)}</span>
          <span className="hl-jump-arrow" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="18" height="18" focusable="false">
              <path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span className="hl-jump-time">{digitalOf(j.to)}</span>
          <span className="hl-jump-min">{reveal ? `+ ${durationOf(j.min)}` : '+ ?'}</span>
        </li>
      ))}
    </ol>
  );
}

/** Pictogrammes de commande des aiguilles (moins et plus). */
export function Plus({ minus }: { minus?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" focusable="false">
      <path d={minus ? 'M5 12h14' : 'M5 12h14M12 5v14'} fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}
