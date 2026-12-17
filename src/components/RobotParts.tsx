import { useRef } from 'react';
import { isLoop, keyOf } from '../game/robot/program';
import type { Level, Pos, Program, Simple, State } from '../game/robot/program';

/** Les pièces dessinées du « Robot » : le labyrinthe à carreaux, le robot, les cartes d'ordres. La saisie est gérée par l'écran du jeu. */

const CELL = 40;
const center = (n: number) => n * CELL + CELL / 2;

/** Angle « déroulé » : le robot prend toujours le plus court quart de tour (de gauche à haut, il tourne de 90°, pas de 270°). */
function useUnwrapped(target: number): number {
  const prev = useRef(target);
  const delta = ((((target - prev.current) % 360) + 540) % 360) - 180;
  prev.current += delta;
  return prev.current;
}

interface BoardProps {
  level: Level;
  robot: Pick<State, 'x' | 'y' | 'dir' | 'bump'>;
  /** les mains du robot (G et D) dessinées sur lui */
  hands: boolean;
  /** le chemin du dernier essai, en pointillés */
  trail?: Pos[];
  label: string;
}

export function RobotBoard({ level, robot, hands, trail, label }: BoardProps) {
  const angle = useUnwrapped(robot.dir * 90);
  const walls = new Set(level.walls);
  const W = level.w * CELL;
  const H = level.h * CELL;
  const cells: Array<{ x: number; y: number }> = [];
  for (let y = 0; y < level.h; y++) for (let x = 0; x < level.w; x++) cells.push({ x, y });
  const bump = robot.bump;
  return (
    <svg className="rb-board" viewBox={`-4 -4 ${W + 8} ${H + 8}`} role="img" aria-label={label} preserveAspectRatio="xMidYMid meet">
      <rect className="rb-paper" x="0" y="0" width={W} height={H} rx="6" />
      {cells.map(({ x, y }) =>
        walls.has(keyOf(x, y)) ? (
          <g key={`${x},${y}`} className="rb-wall">
            <rect x={x * CELL + 3} y={y * CELL + 3} width={CELL - 6} height={CELL - 6} rx="7" />
            <path d={`M${x * CELL + 10} ${y * CELL + 13}h9`} />
          </g>
        ) : (
          <rect key={`${x},${y}`} className="rb-cell" x={x * CELL} y={y * CELL} width={CELL} height={CELL} />
        ),
      )}
      <rect className="rb-frame" x="0" y="0" width={W} height={H} rx="6" />

      {trail && trail.length > 1 && <polyline className="rb-trail" points={trail.map((p) => `${center(p.x)},${center(p.y)}`).join(' ')} />}

      <g className="rb-goal" transform={`translate(${center(level.goal.x)} ${center(level.goal.y)})`}>
        <circle r="15" />
        <path d="M0 -11l3.2 6.9 7.5.9-5.5 5.2 1.4 7.5L0 5.6l-6.6 3.9 1.4-7.5-5.5-5.2 7.5-.9z" />
      </g>

      {bump && (
        <g className="rb-bump" transform={`translate(${center(bump.x)} ${center(bump.y)})`} aria-hidden="true">
          <circle r="11" />
          <path d="M0 -5v5M0 4.5v.5" />
        </g>
      )}

      <g className="rb-robot" style={{ transform: `translate(${center(robot.x)}px, ${center(robot.y)}px)` }}>
        <g className="rb-turn" style={{ transform: `rotate(${angle}deg)` }}>
          <rect className="rb-body" x="-13" y="-13" width="26" height="26" rx="8" />
          <circle className="rb-eye" cx="-5" cy="-6" r="2.6" />
          <circle className="rb-eye" cx="5" cy="-6" r="2.6" />
          <path className="rb-nose" d="M-5 -13l5 -7l5 7z" />
          <path className="rb-mouth" d="M-5 5h10" />
          {hands && (
            <>
              <circle className="rb-hand" cx="-17" cy="2" r="6.5" />
              <circle className="rb-hand" cx="17" cy="2" r="6.5" />
              <text className="rb-hand-t" x="-17" y="2" style={{ transform: `rotate(${-angle}deg)` }}>
                G
              </text>
              <text className="rb-hand-t" x="17" y="2" style={{ transform: `rotate(${-angle}deg)` }}>
                D
              </text>
            </>
          )}
        </g>
      </g>
    </svg>
  );
}

/** L'étape « Tout droit » : une ligne droite de points (aucun quadrillage, aucun numéro) ; l'élève compte les pas jusqu'à l'étoile. */
const STEP_W = 30;
export function RobotLine({ goal, pos, len, label }: { goal: number; pos: number; len: number; label: string }) {
  const W = len * STEP_W + 40;
  const cx = (i: number) => 20 + i * STEP_W;
  return (
    <svg className="rb-line" viewBox={`0 0 ${W} 80`} role="img" aria-label={label} preserveAspectRatio="xMidYMid meet">
      <line className="rb-line-track" x1={cx(0)} y1="40" x2={cx(len)} y2="40" />
      {Array.from({ length: len + 1 }, (_, i) => (
        <circle key={i} className="rb-line-dot" cx={cx(i)} cy="40" r="3.5" />
      ))}
      <g className="rb-goal" transform={`translate(${cx(goal)} 40)`}>
        <circle r="15" />
        <path d="M0 -11l3.2 6.9 7.5.9-5.5 5.2 1.4 7.5L0 5.6l-6.6 3.9 1.4-7.5-5.5-5.2 7.5-.9z" />
      </g>
      <g className="rb-robot" style={{ transform: `translate(${cx(pos)}px, 40px)` }}>
        <g className="rb-turn" style={{ transform: 'rotate(90deg)' }}>
          <rect className="rb-body" x="-13" y="-13" width="26" height="26" rx="8" />
          <circle className="rb-eye" cx="-5" cy="-6" r="2.6" />
          <circle className="rb-eye" cx="5" cy="-6" r="2.6" />
          <path className="rb-nose" d="M-5 -13l5 -7l5 7z" />
          <path className="rb-mouth" d="M-5 5h10" />
        </g>
      </g>
    </svg>
  );
}

// ───────────── Les cartes d'ordres ─────────────

export const ORDER_LABEL: Record<Simple, string> = { F: 'Avancer', L: 'Gauche', R: 'Droite' };
export const ORDER_LONG: Record<Simple, string> = { F: 'avancer d’une case', L: 'tourner à gauche', R: 'tourner à droite' };

/** Le dessin d'un ordre : une flèche droite (avancer) ou une flèche qui tourne. */
export function OrderIcon({ op }: { op: Simple }) {
  const d = op === 'F' ? 'M12 20V5M6 11l6-6 6 6' : op === 'L' ? 'M19 19v-6a5 5 0 0 0-5-5H6M10 3 5 8l5 5' : 'M5 19v-6a5 5 0 0 1 5-5h8M14 3l5 5-5 5';
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={d} />
    </svg>
  );
}

export function LoopIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M17 3l3 3-3 3M4 11V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3M20 13v2a3 3 0 0 1-3 3H4" />
    </svg>
  );
}

interface ProgramViewProps {
  program: Program;
  /** la boucle ouverte : les prochains ordres y entrent */
  open: number | null;
  /** la carte en cours d'exécution */
  now: { i: number; j: number | null } | null;
  /** programme de lecture seule (animation, solution) */
  readOnly?: boolean;
  onRemove?: (i: number, j: number | null) => void;
  onRep?: (i: number, d: 1 | -1) => void;
  onOpen?: (i: number) => void;
}

/** Le programme : une rangée de cartes qui passe à la ligne ; une boucle est un bloc qui contient ses cartes. */
export function ProgramView({ program, open, now, readOnly, onRemove, onRep, onOpen }: ProgramViewProps) {
  if (program.length === 0) return <p className="rb-empty">Touche des cartes pour écrire le programme.</p>;
  return (
    <ol className="rb-prog" aria-label="Programme du robot">
      {program.map((ins, i) => {
        if (!isLoop(ins)) {
          const state = now && now.i === i && now.j === null ? 'now' : undefined;
          return (
            <li key={i} className="rb-li">
              <button type="button" className="rb-card" data-op={ins} data-state={state} disabled={readOnly} aria-label={`${ORDER_LONG[ins]}${readOnly ? '' : ' : retirer cette carte'}`} onClick={() => onRemove?.(i, null)}>
                <OrderIcon op={ins} />
              </button>
            </li>
          );
        }
        const isOpen = open === i;
        return (
          <li key={i} className="rb-li rb-li-loop">
            <div className="rb-loop" data-open={isOpen ? 'true' : undefined} data-state={now && now.i === i ? 'now' : undefined}>
              <div className="rb-loop-head">
                <LoopIcon />
                <span className="rb-loop-name">Répéter</span>
                {!readOnly && (
                  <button type="button" className="rb-mini" aria-label="Une répétition de moins" disabled={ins.rep <= 2} onClick={() => onRep?.(i, -1)}>
                    −
                  </button>
                )}
                <b className="rb-loop-n" aria-label={`${ins.rep} fois`}>
                  {ins.rep}
                </b>
                {!readOnly && (
                  <button type="button" className="rb-mini" aria-label="Une répétition de plus" disabled={ins.rep >= 5} onClick={() => onRep?.(i, 1)}>
                    +
                  </button>
                )}
                <span className="rb-loop-name">fois</span>
                {!readOnly && !isOpen && (
                  <button type="button" className="rb-mini rb-mini-txt" aria-label="Ajouter des cartes dans cette boucle" onClick={() => onOpen?.(i)}>
                    Ajouter
                  </button>
                )}
                {!readOnly && (
                  <button type="button" className="rb-mini" aria-label="Retirer toute la boucle" onClick={() => onRemove?.(i, null)}>
                    ×
                  </button>
                )}
              </div>
              <ol className="rb-loop-body" aria-label="Ordres répétés">
                {ins.body.length === 0 && <li className="rb-loop-empty">Ajoute des cartes ici</li>}
                {ins.body.map((op, j) => (
                  <li key={j} className="rb-li">
                    <button
                      type="button"
                      className="rb-card"
                      data-op={op}
                      data-state={now && now.i === i && now.j === j ? 'now' : undefined}
                      disabled={readOnly}
                      aria-label={`${ORDER_LONG[op]}${readOnly ? '' : ' : retirer cette carte'}`}
                      onClick={() => onRemove?.(i, j)}
                    >
                      <OrderIcon op={op} />
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Les cases du chemin d'une trace, sans les arrêts sur place (virages). */
export function trailOf(states: Array<Pick<State, 'x' | 'y'>>): Pos[] {
  const out: Pos[] = [];
  for (const s of states) if (!out.length || out[out.length - 1].x !== s.x || out[out.length - 1].y !== s.y) out.push({ x: s.x, y: s.y });
  return out;
}

