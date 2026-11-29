import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent, ReactElement } from 'react';
import { keyOf, lineName, lineSeg, nearestLine, paperBoxes, stepShape } from '../game/pliage/fold';
import type { Box, Cell, Ink, Line, Seg, Shape, Step } from '../game/pliage/fold';

/**
 * Pièces visuelles de « Pliage » : la feuille qui se plie (jeu « Plie, tamponne, déplie ») et le plateau quadrillé
 * (les trois jeux). Tout est en pourcentages de la feuille : rien à mesurer, tout suit la taille de l'écran.
 * Les animations sont du CSS (transform) : légères pour les vieux postes ; l'animation s'arrête si le système demande de réduire les mouvements.
 */

// ───────────── Découpes (clip-path) ─────────────

const ALL = 'polygon(0 0,100% 0,100% 100%,0 100%)';
const HALF = {
  left: 'polygon(0 0,50% 0,50% 100%,0 100%)',
  right: 'polygon(50% 0,100% 0,100% 100%,50% 100%)',
  top: 'polygon(0 0,100% 0,100% 50%,0 50%)',
  bottom: 'polygon(0 50%,100% 50%,100% 100%,0 100%)',
};
/** La feuille après un ou deux plis en diagonale (triangle) */
const TRI = {
  D1: 'polygon(0 0,0 100%,100% 100%)',
  D2: 'polygon(100% 0,100% 100%,0 100%)',
  D12: 'polygon(0 100%,100% 100%,50% 50%)',
};

interface Parts {
  /** la partie qui reste en place */
  still: string;
  /** la partie qui se rabat */
  moving: string;
  /** autour de quoi elle tourne */
  origin: string;
  /** transformations au début et à la fin du pli */
  from: string;
  to: string;
}

const flat = (axis: 'X' | 'Y') => ({ from: `scale${axis}(1)`, to: `scale${axis}(-1)` });
const slope = (deg: number) => ({ from: `rotate(${deg}deg) scaleY(1) rotate(${-deg}deg)`, to: `rotate(${deg}deg) scaleY(-1) rotate(${-deg}deg)` });

/** Découpes d'un pli sur la feuille pliée `before` (le pli est toujours en deux moitiés égales). */
function foldParts(step: Extract<Step, { kind: 'fold' }>, before: Box): Parts {
  switch (step.dir) {
    case 'L':
      return { still: HALF.right, moving: HALF.left, origin: '50% 50%', ...flat('X') };
    case 'R':
      return { still: HALF.left, moving: HALF.right, origin: '50% 50%', ...flat('X') };
    case 'T':
      return { still: HALF.bottom, moving: HALF.top, origin: '50% 50%', ...flat('Y') };
    case 'B':
      return { still: HALF.top, moving: HALF.bottom, origin: '50% 50%', ...flat('Y') };
    case 'D1':
      return { still: TRI.D1, moving: 'polygon(0 0,100% 0,100% 100%)', origin: '0 0', ...slope(45) };
    case 'D2':
      return before.diag === 'D1'
        ? { still: TRI.D12, moving: 'polygon(0 0,0 100%,50% 50%)', origin: '100% 0', ...slope(135) }
        : { still: TRI.D2, moving: 'polygon(0 0,100% 0,0 100%)', origin: '100% 0', ...slope(135) };
  }
}

/** Découpes d'un pli sur une figure quadrillée : c'est toujours le plus petit côté qui se rabat. */
function lineParts(l: Line, n: number): Parts {
  const p = `${(l.k / n) * 100}%`;
  if (l.t === 'v') {
    const leftMoves = l.k <= n / 2;
    return {
      still: leftMoves ? `polygon(${p} 0,100% 0,100% 100%,${p} 100%)` : `polygon(0 0,${p} 0,${p} 100%,0 100%)`,
      moving: leftMoves ? `polygon(0 0,${p} 0,${p} 100%,0 100%)` : `polygon(${p} 0,100% 0,100% 100%,${p} 100%)`,
      origin: `${p} 50%`,
      ...flat('X'),
    };
  }
  if (l.t === 'h') {
    const topMoves = l.k <= n / 2;
    return {
      still: topMoves ? `polygon(0 ${p},100% ${p},100% 100%,0 100%)` : `polygon(0 0,100% 0,100% ${p},0 ${p})`,
      moving: topMoves ? `polygon(0 0,100% 0,100% ${p},0 ${p})` : `polygon(0 ${p},100% ${p},100% 100%,0 100%)`,
      origin: `50% ${p}`,
      ...flat('Y'),
    };
  }
  if (l.t === 'd1') return { still: TRI.D1, moving: 'polygon(0 0,100% 0,100% 100%)', origin: '0 0', ...slope(45) };
  return { still: TRI.D2, moving: 'polygon(0 0,100% 0,0 100%)', origin: '100% 0', ...slope(135) };
}

// ───────────── Le plateau quadrillé ─────────────

export interface BoardProps {
  n: number;
  /** la figure dessinée (taches d'encre déjà là) */
  ink?: Ink;
  /** les cases touchées par l'élève */
  picks?: ReadonlySet<string>;
  /** la correction, une fois la réponse donnée */
  reveal?: readonly Cell[] | null;
  /** cases qui ne se recouvrent pas (en rouge) */
  bad?: readonly Cell[];
  /** les plis, tracés sur la feuille dépliée (jeu 1) */
  creases?: ReadonlyArray<Seg & { step: number }>;
  numbered?: boolean;
  /** l'axe de symétrie (jeu 3) */
  axis?: Line | null;
  /** la ligne visée en ce moment (jeu 2) */
  aim?: Line | null;
  /** pli en cours d'animation sur la figure (jeu 2, et confirmation du jeu 3) */
  fold?: { line: Line; ok: boolean; run: number; slow: boolean } | null;
  mode: 'cells' | 'lines' | 'none';
  onCell?: (c: Cell) => void;
  onLine?: (l: Line) => void;
  onAim?: (l: Line | null) => void;
  onFoldEnd?: () => void;
  /** lignes que l'on peut viser (traits de la grille) */
  lines?: readonly Line[];
  disabled?: boolean;
  label: string;
  /** nature des taches posées : « tampon » (taches rondes) ou « miroir » (cases rouges) */
  kind: 'tampon' | 'miroir' | 'pli';
}

/** Au clavier : les flèches passent d'une case à l'autre (en sautant les cases déjà dessinées). */
function arrowFocus(e: ReactKeyboardEvent<HTMLDivElement>, n: number) {
  const dir = e.key === 'ArrowLeft' ? [0, -1] : e.key === 'ArrowRight' ? [0, 1] : e.key === 'ArrowUp' ? [-1, 0] : e.key === 'ArrowDown' ? [1, 0] : null;
  if (!dir) return;
  const btns = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('button'));
  const at = btns.indexOf(document.activeElement as HTMLButtonElement);
  if (at < 0) return;
  e.preventDefault();
  let r = Math.floor(at / n) + dir[0];
  let c = (at % n) + dir[1];
  while (r >= 0 && r < n && c >= 0 && c < n) {
    const b = btns[r * n + c];
    if (b && !b.disabled) {
      b.focus();
      return;
    }
    r += dir[0];
    c += dir[1];
  }
}

function Face({ p, moving }: { p: BoardProps; moving: boolean }) {
  const { n } = p;
  const badSet = useMemo(() => new Set((p.bad ?? []).map(keyOf)), [p.bad]);
  const want = useMemo(() => (p.reveal ? new Set(p.reveal.map(keyOf)) : null), [p.reveal]);
  const cells: ReactElement[] = [];
  let order = 0;
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) {
      const k = keyOf({ r, c });
      const given = p.ink?.[r]?.[c] === true;
      const picked = p.picks?.has(k) === true;
      const state = want ? (picked && want.has(k) ? 'ok' : picked ? 'no' : want.has(k) ? 'miss' : undefined) : undefined;
      const props = {
        className: 'plg-cell',
        'data-ink': given ? '' : undefined,
        'data-pick': picked ? '' : undefined,
        'data-state': state,
        'data-bad': badSet.has(k) ? '' : undefined,
        style: { ['--i' as string]: state === 'miss' || state === 'ok' ? order++ : 0 } as CSSProperties,
      };
      const name = `Ligne ${r + 1}, colonne ${c + 1}${given ? ', encre' : ''}${picked ? ', tache posée' : ''}${state === 'miss' ? ', il fallait une tache ici' : state === 'no' ? ', pas ici' : ''}`;
      if (p.mode === 'cells' && !moving) {
        cells.push(
          <button key={k} type="button" {...props} disabled={p.disabled || given} aria-pressed={given ? undefined : picked} aria-label={name} onClick={() => p.onCell?.({ r, c })}>
            <span aria-hidden="true" className="plg-dot" />
          </button>,
        );
      } else {
        cells.push(
          <span key={k} {...props} aria-hidden="true">
            <span aria-hidden="true" className="plg-dot" />
          </span>,
        );
      }
    }
  return (
    <div className="plg-grid" data-kind={p.kind} aria-hidden={moving || undefined} style={{ ['--n' as string]: n } as CSSProperties} onKeyDown={moving || p.mode !== 'cells' ? undefined : (e) => arrowFocus(e, n)}>
      {cells}
    </div>
  );
}

export function Board(p: BoardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const geo = p.fold ? lineParts(p.fold.line, p.n) : null;
  const lineAt = (e: ReactPointerEvent): Line | null => {
    const r = ref.current?.getBoundingClientRect();
    if (!r || r.width === 0) return null;
    return nearestLine(((e.clientX - r.left) / r.width) * p.n, ((e.clientY - r.top) / r.height) * p.n, p.lines ?? []);
  };
  const aiming = p.mode === 'lines' && !p.disabled;
  const seg = (l: Line) => lineSeg(p.n, l);
  return (
    <div
      ref={ref}
      className="plg-board"
      data-mode={p.mode}
      role="group"
      aria-label={p.label}
      style={{ ['--n' as string]: p.n } as CSSProperties}
      onPointerDown={(e) => {
        if (!aiming) return;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          /* pas de capture : le suivi du doigt reste correct dans le plateau */
        }
        p.onAim?.(lineAt(e));
      }}
      onPointerMove={(e) => {
        if (aiming && (e.buttons > 0 || e.pointerType === 'mouse')) p.onAim?.(lineAt(e));
      }}
      onPointerUp={(e) => {
        if (!aiming) return;
        const l = lineAt(e);
        p.onAim?.(null);
        if (l) p.onLine?.(l);
      }}
      onPointerCancel={() => p.onAim?.(null)}
      onPointerLeave={() => aiming && p.onAim?.(null)}
    >
      <div className="plg-layer" style={geo ? { clipPath: geo.still } : undefined}>
        <Face p={p} moving={false} />
      </div>
      {p.fold && geo && (
        <div
          key={p.fold.run}
          className="plg-layer plg-moving"
          data-ok={p.fold.ok}
          style={{ clipPath: geo.moving, transformOrigin: geo.origin, ['--t0' as string]: geo.from, ['--t1' as string]: geo.to, ['--dur' as string]: p.fold.slow ? '1.1s' : '0.8s' } as CSSProperties}
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget) p.onFoldEnd?.();
          }}
        >
          <Face p={p} moving />
        </div>
      )}
      <svg className="plg-over" viewBox={`0 0 ${p.n} ${p.n}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
        {p.creases?.map((s, i) => (
          <line key={i} className="plg-crease" x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} />
        ))}
        {p.axis && <line className="plg-axis" x1={seg(p.axis).x1} y1={seg(p.axis).y1} x2={seg(p.axis).x2} y2={seg(p.axis).y2} />}
        {p.aim && <line className="plg-aim" x1={seg(p.aim).x1} y1={seg(p.aim).y1} x2={seg(p.aim).x2} y2={seg(p.aim).y2} />}
      </svg>
      {p.numbered &&
        p.creases &&
        numberBadges(p.creases).map((b) => (
          <span key={`${b.step}-${b.x}-${b.y}`} className="plg-num" aria-hidden="true" style={{ left: `${(b.x / p.n) * 100}%`, top: `${(b.y / p.n) * 100}%` }}>
            {b.step}
          </span>
        ))}
      {/* au clavier : chaque trait de la grille est un bouton (invisible tant qu'il n'a pas le focus) */}
      {p.mode === 'lines' &&
        (p.lines ?? []).map((l) => (
          <button
            key={`${l.t}${l.k}`}
            type="button"
            className="plg-lbtn"
            data-t={l.t}
            style={l.t === 'v' ? { left: `${(l.k / p.n) * 100}%` } : { top: `${(l.k / p.n) * 100}%` }}
            disabled={p.disabled}
            aria-label={`Plier sur ${lineName(p.n, l)}`}
            onFocus={() => p.onAim?.(l)}
            onBlur={() => p.onAim?.(null)}
            onClick={(e) => {
              // un clic de souris est déjà géré par le plateau ; ici seulement Entrée ou Espace
              if (e.detail === 0) p.onLine?.(l);
            }}
          />
        ))}
    </div>
  );
}

/** Un numéro par pli, posé au milieu de son premier trait. */
function numberBadges(creases: ReadonlyArray<Seg & { step: number }>): Array<{ step: number; x: number; y: number }> {
  const seen = new Set<number>();
  const out: Array<{ step: number; x: number; y: number }> = [];
  for (const s of creases) {
    if (seen.has(s.step)) continue;
    seen.add(s.step);
    out.push({ step: s.step, x: (s.x1 + s.x2) / 2, y: (s.y1 + s.y2) / 2 });
  }
  return out;
}

// ───────────── La feuille qui se plie ─────────────

export const STEP_TEXT = (st: Step): string => {
  if (st.kind === 'turn') return st.cw ? 'Un quart de tour vers la droite' : 'Un quart de tour vers la gauche';
  if (st.kind === 'flip') return 'On retourne la feuille';
  switch (st.dir) {
    case 'L':
      return 'On rabat la gauche sur la droite';
    case 'R':
      return 'On rabat la droite sur la gauche';
    case 'T':
      return 'On rabat le haut sur le bas';
    case 'B':
      return 'On rabat le bas sur le haut';
    case 'D1':
      return 'On plie en diagonale : le coin en haut à droite vient en bas à gauche';
    case 'D2':
      return 'On plie sur l’autre diagonale : le coin en haut à gauche vient en bas à droite';
  }
};

const reduced = (): boolean => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const layersOf = (steps: readonly Step[], upTo: number): number => {
  let l = 1;
  for (let i = 0; i < upTo; i++) {
    const st = steps[i];
    if (st.kind === 'fold') l *= 2;
  }
  return l;
};

export interface FoldStageProps {
  n: number;
  steps: readonly Step[];
  /** où tombent les taches sur la feuille pliée */
  stamps: readonly Cell[];
  /** forme de la feuille après le dernier geste */
  last: Shape;
  /** animation plus lente (Apprenti) */
  slow: boolean;
  /** montrer la phrase de chaque geste (sinon seulement pour les lecteurs d'écran) */
  captions: boolean;
  /** appelé une fois, quand le pliage est fini et que les taches sont tombées */
  onDone: () => void;
  /** chaque fois que ce nombre augmente, l'animation saute à la fin (le bouton « Passer » est dans la rangée d'actions du jeu) */
  skip?: number;
}

/** La feuille se plie sous les yeux de l'élève, puis l'encre tombe. Un bouton permet de passer l'animation. */
export function FoldStage({ n, steps, stamps, last, slow, captions, onDone, skip = 0 }: FoldStageProps) {
  const boxes = useMemo(() => paperBoxes(n, steps), [n, steps]);
  const calm = useMemo(reduced, []);
  const [i, setI] = useState(calm ? steps.length : 0);
  const [dropped, setDropped] = useState(false);
  const doneRef = useRef(false);
  const cb = useRef(onDone);
  cb.current = onDone;
  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setI(steps.length);
    setDropped(true);
    cb.current();
  };
  const skip0 = useRef(skip);
  useEffect(() => {
    if (skip > skip0.current) finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skip]);
  // sans animation : tout est déjà en place
  useEffect(() => {
    if (!calm) return;
    const t = window.setTimeout(finish, 60);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // un pli qui n'a pas d'animation (écran en veille, onglet caché…) ne bloque jamais la partie
  useEffect(() => {
    if (calm || i >= steps.length) return;
    const t = window.setTimeout(() => setI((k) => (k === i ? k + 1 : k)), (slow ? 2200 : 1700) + 400);
    return () => window.clearTimeout(t);
  }, [i, steps.length, slow, calm]);

  // les taches qui tombent ne bloquent jamais la partie non plus
  useEffect(() => {
    if (calm || i < steps.length) return;
    const t = window.setTimeout(finish, 2600);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, steps.length, calm]);

  const running = i < steps.length;
  const box = boxes[Math.min(i, boxes.length - 1)];
  const st = running ? steps[i] : null;
  const dur = `${slow ? 1.1 : 0.8}s`;
  const pct = (v: number) => `${(v / n) * 100}%`;
  const boxStyle: CSSProperties = { left: pct(box.left), top: pct(box.top), width: pct(box.w), height: pct(box.h), ['--cw' as string]: box.w, ['--ch' as string]: box.h } as CSSProperties;
  const shapeClip = box.diag ? TRI[box.diag] : ALL;
  const next = (k: number) => () => setI((cur) => (cur === k ? k + 1 : cur));

  let paper: ReactElement;
  if (st && st.kind === 'fold') {
    const parts = foldParts(st, box);
    paper = (
      <div className="plg-paper" key={`s${i}`} data-layers={layersOf(steps, i)} style={boxStyle} data-run>
        <span className="plg-sheet" style={{ clipPath: parts.still }} />
        <span
          className="plg-sheet plg-flap"
          style={{ clipPath: parts.moving, transformOrigin: parts.origin, ['--t0' as string]: parts.from, ['--t1' as string]: parts.to, ['--dur' as string]: dur } as CSSProperties}
          onAnimationEnd={next(i)}
        />
      </div>
    );
  } else if (st) {
    // la feuille tourne sur elle-même et glisse vers sa nouvelle place (celle d'une rotation autour du centre du cadre) :
    // elle ne balaie plus un grand cercle qui sortirait du cadre et passerait sur le texte
    const angle = st.kind === 'turn' ? (st.cw ? 90 : -90) : 0;
    const cx = box.left + box.w / 2;
    const cy = box.top + box.h / 2;
    const to = st.kind === 'flip' ? { x: n - cx, y: cy } : st.kind === 'turn' && st.cw ? { x: n - cy, y: cx } : { x: cy, y: n - cx };
    const dip = Math.min(1, (n * 0.98 * Math.SQRT2) / (box.w + box.h));
    paper = (
      <div
        className="plg-paper plg-turn"
        key={`s${i}`}
        data-kind={st.kind}
        data-layers={layersOf(steps, i)}
        style={
          {
            ...boxStyle,
            transformOrigin: '50% 50%',
            ['--a' as string]: `${angle}deg`,
            ['--a2' as string]: `${angle / 2}deg`,
            ['--dx' as string]: `${((to.x - cx) / box.w) * 100}%`,
            ['--dy' as string]: `${((to.y - cy) / box.h) * 100}%`,
            ['--dx2' as string]: `${((to.x - cx) / box.w) * 50}%`,
            ['--dy2' as string]: `${((to.y - cy) / box.h) * 50}%`,
            ['--sm' as string]: dip,
            ['--dur' as string]: dur,
          } as CSSProperties
        }
        onAnimationEnd={next(i)}
      >
        <span className="plg-sheet" style={{ clipPath: shapeClip }} />
      </div>
    );
  } else {
    // à la fin, on regarde la feuille de près : elle vient au centre et grossit (sinon 8 épaisseurs seraient minuscules sur un téléphone)
    const zs = Math.min((n * 0.84) / box.w, (n * 0.84) / box.h, 2);
    const zoom = zs >= 1.15;
    const zoomStyle = zoom
      ? ({
          transformOrigin: `${((n / 2 - box.left) / box.w) * 100}% ${((n / 2 - box.top) / box.h) * 100}%`,
          ['--zs' as string]: zs,
          ['--zx' as string]: `${(zs * (n / 2 - (box.left + box.w / 2))) / box.w * 100}%`,
          ['--zy' as string]: `${(zs * (n / 2 - (box.top + box.h / 2))) / box.h * 100}%`,
        } as CSSProperties)
      : null;
    paper = (
      <div className={zoom ? 'plg-paper plg-zoom' : 'plg-paper'} key="end" data-layers={layersOf(steps, steps.length)} style={{ ...boxStyle, ...zoomStyle }}>
        <span className="plg-sheet" style={{ clipPath: shapeClip }} />
        {stamps.map((s, k) => (
          <span
            key={keyOf(s)}
            className={dropped || calm ? 'plg-blot is-set' : 'plg-blot'}
            style={{ left: `${((s.c + 0.5) / last.w) * 100}%`, top: `${((s.r + 0.5) / last.h) * 100}%`, ['--d' as string]: `${k * 0.18}s` } as CSSProperties}
            onAnimationEnd={k === stamps.length - 1 ? () => finish() : undefined}
          />
        ))}
      </div>
    );
  }

  const caption = st ? STEP_TEXT(st) : stamps.length > 1 ? 'Les taches d’encre traversent toutes les épaisseurs.' : 'La tache d’encre traverse toutes les épaisseurs.';
  return (
    <div className="plg-stage">
      <div className="plg-foot" aria-hidden="true">
        {paper}
      </div>
      <p className={captions ? 'plg-caption' : 'sr-only'} role="status" aria-live="polite">
        {caption}
      </p>
    </div>
  );
}

/** Le dernier cadre d'une feuille (sert à placer les taches). */
export function lastShape(n: number, steps: readonly Step[]): Shape {
  let s: Shape = { h: n, w: n };
  for (const st of steps) s = stepShape(s, st) ?? s;
  return s;
}
