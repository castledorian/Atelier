import { AMP_END, T, ampAtTime, clamp01, coverRadius, easeOutCubic, lagAt, makeDrips, makeDroplets, makeSeed, makeStreaks, radiusAtTime, revealY, shouldAnimate, wobble } from './inkGeometry';
import type { Drip, Droplet, Seed, Streak } from './inkGeometry';
import { playUi, setTransitionSound } from './sound/ui';

/**
 * Transition d'encre, signature du site : au clic, une goutte tombe sous le curseur, s'écrase, l'encre s'étale sur tout
 * l'écran en coulant depuis les bords ; l'écran suivant se prépare dessous, puis l'encre remonte en laissant pendre des coulures.
 *
 * `inkRun(changement)` : lance la transition et exécute `changement` (le passage à l'autre écran) quand tout est couvert.
 * Sans animation (réduction des animations demandée, onglet masqué, transition déjà en cours), le changement est immédiat.
 *
 * Un seul canevas plein écran, créé au premier usage. Le déroulé ne dépend jamais de requestAnimationFrame pour avancer :
 * des minuteries garantissent que l'écran change et que le canevas se retire, même si le navigateur suspend le dessin.
 */

const INK = '#142b50';
const INK_LIGHT = '#21447a';
const STEP = 8;

type Phase = 'idle' | 'cover' | 'hold' | 'reveal';

let canvas: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D | null = null;
let phase: Phase = 'idle';
let raf = 0;
let t0 = 0;
let width = 0;
let height = 0;
let ox = 0;
let oy = 0;
let endR = 0;
let impactR = 70;
let seed: Seed = [];
let spikes: Seed = [];
let drips: Drip[] = [];
let dripStart: number[] = [];
let droplets: Droplet[] = [];
let streaks: Streak[] = [];
let lagPhase = 0;
let timers: number[] = [];

/** Dernier point touché ou cliqué : c'est là que tombe la goutte. */
const last = { x: 0, y: 0, at: 0 };
let listening = false;

const slow = (): number => {
  const v = (window as unknown as { __inkSlow?: number }).__inkSlow;
  return typeof v === 'number' && v > 0 ? v : 1;
};

function listen(): void {
  if (listening) return;
  listening = true;
  window.addEventListener(
    'click',
    (e) => {
      // un clic au clavier (Entrée, Espace) n'a pas de position : on part du centre de l'élément activé
      if (e.detail === 0 && e.clientX === 0 && e.clientY === 0) {
        const el = e.target instanceof Element ? e.target : document.activeElement;
        const r = el?.getBoundingClientRect();
        if (r) {
          last.x = r.left + r.width / 2;
          last.y = r.top + r.height / 2;
        }
      } else {
        last.x = e.clientX;
        last.y = e.clientY;
      }
      last.at = performance.now();
    },
    true,
  );
}

// l'écouteur est posé dès le chargement : le tout premier clic compte aussi
if (typeof window !== 'undefined') listen();

function reduced(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function ensureCanvas(): HTMLCanvasElement {
  if (canvas) return canvas;
  const c = document.createElement('canvas');
  c.setAttribute('aria-hidden', 'true');
  c.dataset.ink = 'rideau';
  Object.assign(c.style, { position: 'fixed', inset: '0', width: '100vw', height: '100dvh', zIndex: '2147483000', pointerEvents: 'none', display: 'none' });
  document.body.appendChild(c);
  canvas = c;
  ctx = c.getContext('2d');
  return c;
}

function rand(): number {
  return Math.random();
}

function clearTimers(): void {
  for (const id of timers) window.clearTimeout(id);
  timers = [];
}

function later(fn: () => void, ms: number): void {
  timers.push(window.setTimeout(fn, ms));
}

function size(): void {
  const c = ensureCanvas();
  width = window.innerWidth;
  height = window.innerHeight;
  // au-delà de 1600 px de large, on dessine plus petit : l'encre n'a pas de bord net, et le dessin reste léger
  const k = Math.min(1, 1600 / width);
  c.width = Math.round(width * k);
  c.height = Math.round(height * k);
  ctx?.setTransform(k, 0, 0, k, 0, 0);
}

function blobPath(g: CanvasRenderingContext2D, r: number, amp: number, spike: number, drift: number): void {
  const n = 120;
  g.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (1 + amp * wobble(a, seed, drift) + spike * wobble(a, spikes, drift * 2));
    const x = ox + Math.cos(a) * rr;
    const y = oy + Math.sin(a) * rr;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
}

function drawCover(g: CanvasRenderingContext2D, t: number): void {
  g.clearRect(0, 0, width, height);
  if (t >= T.cover) {
    g.fillStyle = INK;
    g.fillRect(0, 0, width, height);
    return;
  }
  // 1. la goutte qui tombe
  if (t < T.drop) {
    const v = t / T.drop;
    const fall = v * v;
    const y = oy - (1 - fall) * Math.min(160, oy + 30);
    const stretch = 1 + 0.9 * v;
    g.fillStyle = INK;
    g.beginPath();
    g.ellipse(ox, y, 6.5 / Math.sqrt(stretch), 6.5 * stretch, 0, 0, Math.PI * 2);
    g.fill();
    return;
  }
  const r = radiusAtTime(t, impactR, endR);
  const amp = ampAtTime(t);
  // les pointes de l'impact s'adoucissent pendant l'étalement
  const spike = 0.38 * (1 - clamp01((t - T.drop) / (T.splat - T.drop + 260)));
  const drift = t / 1000;

  // 2. coulures venues des bords : elles partent quand la tache touche le bord
  g.fillStyle = INK;
  for (let i = 0; i < drips.length; i++) {
    const d = drips[i];
    const px = d.edge === 'top' ? d.pos : d.edge === 'left' ? 0 : width;
    const py = d.edge === 'top' ? 0 : d.pos;
    if (dripStart[i] < 0 && r * (1 - amp) >= Math.hypot(px - ox, py - oy)) dripStart[i] = t;
    if (dripStart[i] < 0) continue;
    const len = d.len * easeOutCubic((t - dripStart[i]) / d.dur);
    const rad = d.w / 2;
    g.beginPath();
    if (d.edge === 'top') {
      g.rect(px - rad * 0.55, -2, rad * 1.1, len);
      g.arc(px, len, rad, 0, Math.PI * 2);
    } else {
      const sx = d.edge === 'left' ? rad * 0.4 : width - rad * 0.4;
      g.rect(sx - rad * 0.55, py, rad * 1.1, len);
      g.arc(sx, py + len, rad, 0, Math.PI * 2);
    }
    g.fill();
  }

  // 3. la tache, avec un reflet plus clair à l'endroit de l'impact
  const grad = g.createRadialGradient(ox, oy, 0, ox, oy, Math.max(1, r * 1.15));
  grad.addColorStop(0, INK_LIGHT);
  grad.addColorStop(0.55, INK);
  grad.addColorStop(1, INK);
  g.fillStyle = grad;
  blobPath(g, r, amp, spike, drift);
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.10)';
  g.lineWidth = 2;
  g.stroke();

  // 4. les gouttelettes projetées par l'impact
  if (t < T.splat + 380) {
    const v = easeOutCubic((t - T.drop) / 360);
    g.fillStyle = INK;
    for (const d of droplets) {
      const dist = impactR * d.dist * v;
      const s = d.size * (1 - 0.35 * v);
      g.beginPath();
      g.arc(ox + Math.cos(d.angle) * dist, oy + Math.sin(d.angle) * dist, s, 0, Math.PI * 2);
      g.fill();
    }
  }
}

function drawReveal(g: CanvasRenderingContext2D, p: number): void {
  g.clearRect(0, 0, width, height);
  // la nappe d'encre remonte vers le haut de l'écran ; son bord inférieur est irrégulier et des coulures arrondies
  // y restent pendues, là où le retard de la colonne est plus grand
  const edge = (x: number): number => height + 80 - revealY(p, lagAt(x, streaks, lagPhase), height);
  g.fillStyle = INK;
  g.beginPath();
  g.moveTo(0, -20);
  let px = 0;
  let py = edge(0);
  g.lineTo(0, py);
  for (let x = STEP; x <= width + STEP; x += STEP) {
    const y = edge(x);
    g.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
    px = x;
    py = y;
  }
  g.lineTo(width + STEP, -20);
  g.closePath();
  g.fill();
}

function loop(now: number): void {
  if (!ctx || phase === 'idle') return;
  const slowK = slow();
  if (phase === 'cover') drawCover(ctx, (now - t0) / slowK);
  else if (phase === 'reveal') drawReveal(ctx, clamp01((now - t0) / (T.reveal * slowK)));
  raf = window.requestAnimationFrame(loop);
}

function finish(): void {
  clearTimers();
  window.cancelAnimationFrame(raf);
  phase = 'idle';
  setTransitionSound(false);
  if (canvas) {
    canvas.style.display = 'none';
    canvas.style.pointerEvents = 'none';
  }
}

function startReveal(): void {
  phase = 'reveal';
  playUi('inkdrain');
  t0 = performance.now();
  lagPhase = rand() * 6;
  streaks = makeStreaks(rand, width);
  later(finish, T.reveal * slow() + 60);
}

/**
 * Lance la transition ; `change` est appelé une fois l'écran entièrement couvert.
 * Sans animation, `change` est appelé tout de suite.
 */
export function inkRun(change: () => void): void {
  if (typeof document === 'undefined' || phase !== 'idle' || !shouldAnimate(reduced(), document.hidden)) {
    change();
    return;
  }
  const c = ensureCanvas();
  if (!ctx) {
    change();
    return;
  }
  size();
  const recent = performance.now() - last.at < 1500;
  ox = recent ? last.x : width / 2;
  oy = recent ? last.y : height / 2;
  impactR = Math.min(90, Math.max(48, Math.min(width, height) * 0.09));
  endR = coverRadius(width, height, ox, oy, AMP_END);
  seed = makeSeed(rand);
  spikes = makeSeed(rand, [6, 9, 13]);
  drips = makeDrips(rand, width, height);
  dripStart = drips.map(() => -1);
  droplets = makeDroplets(rand);
  c.style.display = 'block';
  c.style.pointerEvents = 'auto';
  phase = 'cover';
  t0 = performance.now();
  // les sons suivent l'animation : goutte, étalement, deux coulures (le retrait a le sien, voir startReveal)
  setTransitionSound(true);
  const k0 = slow();
  playUi('inkdrop');
  playUi('inkspread', T.splat * k0);
  playUi('inkdrip', 760 * k0);
  playUi('inkdrip', 900 * k0);
  window.cancelAnimationFrame(raf);
  raf = window.requestAnimationFrame(loop);
  const k = slow();
  later(() => {
    // tout est couvert : on change d'écran dessous, puis l'encre se retire
    phase = 'hold';
    if (ctx) drawCover(ctx, T.cover);
    change();
    later(startReveal, T.hold * k);
  }, T.cover * k);
  // filet de sécurité : quoi qu'il arrive, le rideau ne reste jamais à l'écran
  later(finish, (T.cover + T.hold + T.reveal) * k + 3000);
}

/** Pour les tests de navigateur : la transition est-elle en cours ? */
export const inkBusy = (): boolean => phase !== 'idle';
