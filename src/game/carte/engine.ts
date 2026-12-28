import type { Sfx, SfxName } from '../audio';
import { inkA, F_DISP, F_WORD, INK, MAP_GRID, MAP_NEIGH, MAP_SEA, PAPER, PAPER_HI, RED, RED_HI, TAU, clamp, rand, rr } from '../canvas';
import type { Grade } from '../grade';
import type { Diff } from '../scoring';
import { juiceFor, scaledCount } from '../feedback';
import { FEATS, SCENES } from './geo';
import type { SceneId } from './geo';
import { KIND_LABEL, isWater, placesFor } from './places';
import type { Tiered } from './places';
import { reviewIds } from './review';
import { toMapXY } from './geodesy';
import { glowRadius, startZoom } from './layout';
import { C_TUNE, CarteRun, GRADE_TEXT, labelPoint, placeRings } from './rules';
import type { CarteResult, Outcome } from './rules';
import { motionReduced } from '../motion';

/**
 * « Le cartographe » — le dessin et les commandes (canevas, 60 images par seconde).
 * La carte est dessinée une seule fois dans une image cachée (à chaque changement de taille) ; chaque image ne dessine
 * ensuite que ce qui bouge : le viseur, les taches d'encre, les éclaboussures, les textes et le bandeau du haut.
 * Les règles (distance, points, vies) sont dans rules.ts.
 */

export interface CarteCallbacks {
  onOver: (r: CarteResult) => void;
  onAnnounce: (text: string) => void;
  /** la correction s'affiche (le lieu et la note), ou disparaît (null) */
  onReveal?: (r: { id: string; ok: boolean; top: boolean } | null) => void;
}

type Mode = 'demo' | 'play' | 'over';
type State = 'intro' | 'ask' | 'reveal' | 'end';

const GREEN = '#1c5d2e';
const WATER = '#2f5d8a';
const LETTERS = 'ABCDEFGHIJKLMNOP';
const FR_REGIONS = ['idf', 'hdf', 'normandie', 'bretagne', 'pdl', 'cvl', 'grand-est', 'bfc', 'naq', 'occitanie', 'ara', 'paca', 'corse'];

interface Splat {
  x: number;
  y: number;
  r: number;
  t: number;
  blobs: number[];
  col: string;
}
interface Part {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  max: number;
  col: string;
}
interface Pop {
  x: number;
  y: number;
  text: string;
  col: string;
  t: number;
  size: number;
}
interface Wave {
  x: number;
  y: number;
  t: number;
  max: number;
  col: string;
}

/** Une forme de tache : des lobes autour d'un cercle (tirés une fois). */
function blobShape(n = 9): number[] {
  const b: number[] = [];
  for (let i = 0; i < n; i++) b.push(rand(0.72, 1.18));
  return b;
}
function drawBlob(c: CanvasRenderingContext2D, x: number, y: number, r: number, blobs: number[]) {
  const n = blobs.length;
  c.beginPath();
  for (let i = 0; i <= n; i++) {
    const a0 = ((i - 0.5) / n) * TAU;
    const a = (i / n) * TAU;
    const rr = r * blobs[i % n];
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i === 0) c.moveTo(px, py);
    else c.quadraticCurveTo(x + Math.cos(a0) * r * 1.05, y + Math.sin(a0) * r * 1.05, px, py);
  }
  c.closePath();
}

export class CarteGame {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private sfx: Sfx;
  private cb: CarteCallbacks;
  private raf = 0;
  private ro: ResizeObserver | null = null;
  private last = 0;
  private reduced = false;

  // taille et mise en page (pixels CSS)
  private W = 0;
  private H = 0;
  private dpr = 1;
  private quality = 2;
  private slowAvg = 16.7;
  private slowFrames = 0;
  private narrow = false;
  /** écran large mais bas (téléphone en paysage) : bandeau du haut compact pour laisser la place à la carte */
  private short = false;
  private hud = 66;
  /** échelle d'interface : les textes et les repères grandissent avec l'écran (jamais sous 1) */
  private ui = 1;
  /** même échelle, plafonnée pour les repères posés sur la carte */
  private uh = 1;
  private tiles = new Map<string, HTMLCanvasElement>();
  /** zone où vit la carte (ses lettres et ses chiffres sont dans la marge) */
  private vx = 0;
  private vy = 0;
  private vw = 0;
  private vh = 0;
  /** la carte à l'écran : origine, échelle (pixels par unité), taille */
  private ox = 0;
  private oy = 0;
  private s = 1;
  private mw = 0;
  /** la partie visible de la carte (cadre) */
  private fx = 0;
  private fy = 0;
  private fw = 0;
  private fh = 0;
  /** la caméra : zoom, centre (en unités de la carte) et leurs cibles (déplacement doux) */
  private fitS = 1;
  private zoom = 1;
  private tZoom = 1;
  private camX = 0;
  private camY = 0;
  private tCamX = 0;
  private tCamY = 0;
  private zoomMax = 4;
  /** zoom au début d'une partie : plus grand que 1 sur un écran en hauteur, pour employer toute la place */
  private homeZoom = 1;
  /** instant (horloge de jeu) où la correction a commencé : sert à l'animation de la bonne réponse */
  private revealAt = 0;
  private saved: { z: number; x: number; y: number } | null = null;
  private ptrs = new Map<number, { x: number; y: number }>();
  private gesture: { d0: number; z0: number; ax: number; ay: number } | null = null;
  private gestureUsed = false;
  private ptrTouch = false;
  private drag: { x: number; y: number } | null = null;
  private ptrX = 0;
  private ptrY = 0;
  private edgeT = 0;
  private hintT = 0;
  private bg = document.createElement('canvas');
  private cache = document.createElement('canvas');
  private base = document.createElement('canvas');
  private baseCam: { s: number; ox: number; oy: number } | null = null;
  private cacheCam = { s: 1, ox: 0, oy: 0 };
  private lastBuild = 0;
  private paths: { land: Path2D; water: Path2D; inner?: Path2D; rivers?: Path2D; relief?: Path2D; desert?: Path2D } | null = null;
  private featPaths = new Map<string, Path2D>();

  // options
  private shakeOn = true;
  private wordScale = 1;
  private soundInDemo = false;

  // partie
  private mode: Mode = 'demo';
  private state: State = 'intro';
  private paused = false;
  private scene: SceneId = 'france';
  private diff: Diff = 'standard';
  private run: CarteRun | null = null;
  private gt = 0;
  private until = 0;
  private outcome: Outcome | null = null;
  private lastTick = -1;
  private banner: { text: string; sub: string; t: number; max: number } | null = null;
  private dots: Array<[number, number]> = [];
  private demoNext = 0;
  private demoPool: Tiered[] = [];
  private demoLabels: Array<{ p: Tiered; t: number }> = [];

  // effets
  private splats: Splat[] = [];
  private parts: Part[] = [];
  private pops: Pop[] = [];
  private waves: Wave[] = [];
  private shakeT = 0;
  private shakeA = 0;
  private drop: { x: number; y: number; t: number } | null = null;

  // viseur
  private aimX = 500;
  private aimY = 400;
  private aimShown = false;
  private pressing = false;
  private keys = new Set<string>();
  private keyHeld = 0;
  private fine = false;

  constructor(canvas: HTMLCanvasElement, sfx: Sfx, cb: CarteCallbacks) {
    this.canvas = canvas;
    this.sfx = sfx;
    this.cb = cb;
    this.ctx = canvas.getContext('2d', { alpha: false }) as CanvasRenderingContext2D;
    try {
      this.reduced = motionReduced();
      this.ptrTouch = window.matchMedia('(pointer: coarse)').matches;
    } catch {
      /* ignoré */
    }
    this.resize();
    if (typeof ResizeObserver !== 'undefined') {
      this.ro = new ResizeObserver(this.resize);
      this.ro.observe(canvas);
    }
    window.addEventListener('resize', this.resize);
    canvas.addEventListener('wheel', this.onWheel, { passive: false });
    if (document.fonts?.load) {
      void document.fonts.load(`20px ${F_DISP}`).then(() => this.buildCache()).catch(() => {});
      void document.fonts.load(`700 20px ${F_WORD}`).catch(() => {});
    }
    this.startDemo('france', 'cm1');
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  // ───────────────────────── API ─────────────────────────

  start(scene: SceneId, grade: Grade, diff: Diff, owner: string | null = null) {
    this.setScene(scene);
    this.diff = diff;
    this.mode = 'play';
    this.paused = false;
    this.gt = 0;
    this.run = new CarteRun(scene, grade, diff, Math.random, 0, reviewIds(scene, owner));
    this.splats = [];
    this.parts = [];
    this.pops = [];
    this.waves = [];
    this.outcome = null;
    this.drop = null;
    this.keys.clear();
    this.pressing = false;
    this.ptrs.clear();
    this.gesture = null;
    this.gestureUsed = false;
    this.zoom = this.tZoom = this.homeZoom;
    this.camX = this.tCamX = SCENES[scene].w / 2;
    this.camY = this.tCamY = SCENES[scene].h / 2;
    this.saved = null;
    this.hintT = 0;
    this.place();
    this.aimX = SCENES[scene].w / 2;
    this.aimY = SCENES[scene].h / 2;
    this.dots =
      diff === 'apprenti'
        ? this.run.pool.flatMap((p) => {
            const g = FEATS[`${scene}:${p.feats[0]}`];
            return g && g.k === 'p' ? [[g.p[0], g.p[1]] as [number, number]] : [];
          })
        : [];
    this.snd('start');
    this.nextPlace(true);
  }

  startDemo(scene: SceneId, grade: Grade) {
    this.cb.onReveal?.(null);
    this.mode = 'demo';
    this.run = null;
    this.setScene(scene);
    this.demoPool = placesFor(scene, grade).filter((p) => p.kind !== 'ocean' && p.kind !== 'mer');
    this.demoLabels = [];
    this.splats = [];
    this.parts = [];
    this.pops = [];
    this.waves = [];
    this.banner = null;
    this.dots = [];
    this.aimShown = false;
    this.demoNext = 600;
    this.gt = 0;
  }

  setPaused(p: boolean) {
    this.paused = p;
    this.keys.clear();
    this.pressing = false;
    this.last = performance.now();
  }

  setOptions(o: { shake: boolean; wordScale?: number; demoSound?: boolean }) {
    this.shakeOn = o.shake;
    if (o.demoSound !== undefined) this.soundInDemo = o.demoSound;
    if (o.wordScale !== undefined && o.wordScale !== this.wordScale) {
      this.wordScale = o.wordScale;
      this.resize(true);
    }
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.ro?.disconnect();
    window.removeEventListener('resize', this.resize);
    this.canvas.removeEventListener('wheel', this.onWheel);
  }

  private onWheel = (e: WheelEvent) => {
    if (this.mode !== 'play' || this.paused || this.zoomMax <= 1) return;
    e.preventDefault();
    const r = this.canvas.getBoundingClientRect();
    this.wheel(e.clientX - r.left, e.clientY - r.top, e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY);
  };

  /** Pour les essais automatiques : le lieu demandé et la conversion carte → écran. */
  debug() {
    return { run: this.run, state: this.state, ox: this.ox, oy: this.oy, s: this.s, mode: this.mode };
  }

  // ───────────────────────── Commandes ─────────────────────────

  keyDown(key: string, shift: boolean): boolean {
    if (this.mode !== 'play' || this.paused) return false;
    if (key === 'ArrowLeft' || key === 'ArrowRight' || key === 'ArrowUp' || key === 'ArrowDown') {
      if (!this.aimShown) this.aimShown = true;
      if (!this.keys.has(key)) this.keyHeld = 0;
      this.keys.add(key);
      this.fine = shift;
      return true;
    }
    if (key === 'Enter' || key === ' ') {
      this.confirm();
      return true;
    }
    if (key === '+' || key === '=' || key === 'Add') {
      this.zoomBy(1.5);
      return true;
    }
    if (key === '-' || key === '_' || key === 'Subtract') {
      this.zoomBy(1 / 1.5);
      return true;
    }
    if (key === '0') {
      this.zoomReset();
      return true;
    }
    return false;
  }

  keyUp(key: string) {
    if (!this.keys.delete(key)) return;
    if (this.keys.size === 0 && this.mode === 'play') this.cb.onAnnounce(`Viseur en ${this.cellName(this.aimX, this.aimY)}`);
  }

  /** Entrée ou Espace : poser l'encre au viseur, ou passer la correction. */
  confirm() {
    if (this.mode !== 'play' || this.paused) return;
    if (this.state === 'reveal') return this.skip();
    if (this.state !== 'ask') return;
    if (!this.aimShown) {
      this.aimShown = true;
      return;
    }
    this.answer(this.aimX, this.aimY);
  }

  /** Agrandir ou réduire la carte autour d'un point de l'écran (par défaut : le centre de la zone). */
  zoomBy(f: number, x = this.vx + this.vw / 2, y = this.vy + this.vh / 2) {
    if (this.mode !== 'play') return;
    const z = clamp(this.tZoom * f, 1, this.zoomMax);
    if (z === this.tZoom) return;
    const [ax, ay] = this.rawMap(x, y);
    this.tZoom = z;
    const s = this.fitS * z;
    this.tCamX = ax - (x - (this.vx + this.vw / 2)) / s;
    this.tCamY = ay - (y - (this.vy + this.vh / 2)) / s;
    this.saved = null;
    this.cb.onAnnounce(z === 1 ? 'Vue d’ensemble' : `Zoom ×${z.toFixed(1).replace('.', ',')}`);
  }

  zoomReset() {
    if (this.tZoom === 1) return;
    this.tZoom = 1;
    this.tCamX = SCENES[this.scene].w / 2;
    this.tCamY = SCENES[this.scene].h / 2;
    this.saved = null;
    this.cb.onAnnounce('Vue d’ensemble');
  }

  /** Molette de la souris : zoom autour du pointeur. */
  wheel(x: number, y: number, dy: number) {
    this.zoomBy(Math.exp(-clamp(dy, -240, 240) * 0.0022), x, y);
  }

  pointerDown(x: number, y: number, touch: boolean, id = 0, button = 0) {
    if (this.mode !== 'play' || this.paused) return;
    this.sfx.unlock();
    if (!touch && button !== 0) {
      // bouton droit ou du milieu : on fait glisser la carte
      this.drag = { x, y };
      return;
    }
    this.ptrX = x;
    this.ptrY = y;
    this.ptrTouch = touch;
    if (touch) {
      this.ptrs.set(id, { x, y });
      if (this.ptrs.size >= 2) return this.startGesture();
    }
    if (this.state === 'reveal') return this.skip();
    const [mx, my] = this.toMap(x, y);
    this.aimX = mx;
    this.aimY = my;
    this.aimShown = !touch;
    if (this.state !== 'ask' || !this.onMap(x, y)) return;
    if (touch) this.pressing = true;
    else this.answer(mx, my);
  }

  pointerMove(x: number, y: number, touch: boolean, id = 0) {
    if (this.mode !== 'play' || this.paused) return;
    this.ptrX = x;
    this.ptrY = y;
    this.ptrTouch = touch;
    if (this.drag) {
      this.camX = this.tCamX = this.camX - (x - this.drag.x) / this.s;
      this.camY = this.tCamY = this.camY - (y - this.drag.y) / this.s;
      this.drag = { x, y };
      this.saved = null;
      this.place();
      return;
    }
    if (touch && this.ptrs.has(id)) this.ptrs.set(id, { x, y });
    if (this.gesture) return this.moveGesture();
    if (this.gestureUsed) return;
    if (touch && !this.pressing) return;
    const [mx, my] = this.toMap(x, y);
    this.aimX = mx;
    this.aimY = my;
    if (!touch) this.aimShown = this.onMap(x, y);
  }

  pointerUp(x: number, y: number, touch: boolean, id = 0) {
    if (this.drag) {
      this.drag = null;
      return;
    }
    if (touch) {
      this.ptrs.delete(id);
      if (this.gesture || this.gestureUsed) {
        if (this.ptrs.size < 2) this.gesture = null;
        if (this.ptrs.size === 0) this.gestureUsed = false;
        return;
      }
    }
    if (!touch || !this.pressing) return;
    this.pressing = false;
    if (this.mode !== 'play' || this.paused || this.state !== 'ask') return;
    const [mx, my] = this.toMap(x, y);
    if (!this.onMap(x, y)) return;
    this.answer(mx, my);
  }

  pointerCancel() {
    this.pressing = false;
    this.drag = null;
    this.ptrs.clear();
    this.gesture = null;
    this.gestureUsed = false;
  }

  /** Deux doigts : pincer pour zoomer, glisser pour déplacer la carte. Aucune encre n'est posée pendant le geste. */
  private startGesture() {
    const [a, b] = [...this.ptrs.values()];
    this.pressing = false;
    this.aimShown = false;
    this.gestureUsed = true;
    this.saved = null;
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const [ax, ay] = this.rawMap(mx, my);
    this.gesture = { d0: Math.max(24, Math.hypot(a.x - b.x, a.y - b.y)), z0: this.zoom, ax, ay };
  }

  private moveGesture() {
    const g = this.gesture;
    if (!g || this.ptrs.size < 2) return;
    const [a, b] = [...this.ptrs.values()];
    const z = clamp((g.z0 * Math.hypot(a.x - b.x, a.y - b.y)) / g.d0, 1, this.zoomMax);
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const s = this.fitS * z;
    this.zoom = this.tZoom = z;
    this.camX = this.tCamX = g.ax - (mx - (this.vx + this.vw / 2)) / s;
    this.camY = this.tCamY = g.ay - (my - (this.vy + this.vh / 2)) / s;
    this.place();
  }

  // ───────────────────────── Partie ─────────────────────────

  private nextPlace(first = false) {
    const run = this.run;
    if (!run) return;
    const newWave = first || run.pos >= run.queue.length;
    const delay = newWave ? (first ? 750 : 1100) : 120;
    const p = run.next(this.gt + delay);
    this.restoreView();
    this.cb.onReveal?.(null);
    this.state = 'intro';
    this.until = this.gt + delay;
    this.lastTick = -1;
    if (newWave) {
      this.banner = { text: `Carte ${run.wave}`, sub: run.wave === 1 ? 'Place chaque lieu sur la carte' : 'Plus vite, plus juste !', t: 0, max: delay / 1000 };
      if (!first) this.snd('wave');
    }
    this.cb.onAnnounce(`${KIND_LABEL[p.kind]} : ${p.name}`);
  }

  private answer(mx: number | null, my: number | null) {
    const run = this.run;
    if (!run || this.state !== 'ask') return;
    const o = mx === null || my === null ? run.answer(null, null, this.gt) : run.answer(mx, my, this.gt, 1 / this.s);
    this.outcome = o;
    this.revealAt = this.gt;
    this.state = 'reveal';
    if (mx !== null && my !== null) this.splash(mx, my, o, run.mult);
    else {
      this.snd('breach');
      this.shake(7);
    }
    const ok = o.grade !== 'miss';
    // une erreur laisse le temps de regarder la carte et de lire le repère (un appui passe à la suite)
    this.until = this.gt + (ok ? (o.waveDone ? 1300 : 750) : 4200);
    if (!ok) this.frameReveal(o, mx, my);
    const [lx, ly] = this.toScreen(o.nx, o.ny);
    // la fiche du repère se met à l'opposé du lieu, pour ne pas le cacher
    const [, py] = this.toScreen(...labelPoint(o.place));
    if (!ok) this.cb.onReveal?.({ id: o.place.id, ok, top: py > this.H * 0.55 });
    if (ok) {
      this.pops.push({ x: lx, y: ly - 18, text: `+${o.points}`, col: GREEN, t: 0, size: 22 });
      if (o.bonus) this.pops.push({ x: this.W / 2, y: this.fy + this.fh / 2, text: `Carte complète ! +${o.bonus}`, col: RED, t: -0.35, size: 30 });
      this.cb.onAnnounce(`${GRADE_TEXT[o.grade]} +${o.points}${o.waveDone ? '. Carte complète.' : ''}`);
    } else {
      this.cb.onAnnounce(o.late ? `Temps écoulé : ${o.place.name} était ici.` : `Pas tout à fait : ${o.place.name} est à environ ${o.km} km, vers ${o.dir}${o.wraps ? ', en passant par le bord de la carte' : ''}.`);
    }
    if (o.waveDone && !o.over) {
      this.snd('clear');
      if (!this.reduced) this.confetti();
    }
    if (ok && run.mult > 1 && run.streak % 3 === 0 && o.acc >= 0.8) {
      this.snd('mult');
      this.pops.push({ x: this.vx + 70, y: this.hud + 26, text: `×${run.mult}`, col: RED, t: 0, size: 26 });
    }
  }

  private skip() {
    if (this.state !== 'reveal' || (this.outcome?.grade === 'miss' ? this.gt < this.revealAt + 500 : this.gt < this.until - 450)) return;
    this.until = this.gt;
  }

  private splash(mx: number, my: number, o: Outcome, mult = 1) {
    const [x, y] = this.toScreen(mx, my);
    const ok = o.grade !== 'miss';
    this.drop = { x, y, t: 0 };
    this.splats.push({ x: mx, y: my, r: (ok ? 9 : 7) * Math.min(this.ui, 1.4), t: 0, blobs: blobShape(), col: INK });
    if (this.splats.length > 14) this.splats.shift();
    // la série n'agrandit que l'éclaboussure d'un tir en plein dans le mille ; un tir proche garde la sienne
    const juice = juiceFor(o.grade === 'hit' ? mult : 1);
    const n = this.reduced ? 6 : o.grade === 'hit' ? scaledCount(22, mult) : 12;
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU);
      const v = rand(60, o.grade === 'hit' ? 280 : 170);
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rand(1.4, o.grade === 'hit' ? 4 : 3), life: 0, max: rand(0.35, 0.7), col: o.grade === 'hit' && i % 3 === 0 ? RED : INK });
    }
    if (this.parts.length > 220) this.parts.splice(0, this.parts.length - 220);
    if (!this.reduced) this.waves.push({ x, y, t: 0, max: 0.5, col: ok ? (o.grade === 'hit' ? RED : INK) : RED });
    if (o.grade === 'hit') {
      this.snd('correct');
      this.snd('ding', juice.pitch);
      this.shake(juice.shake);
    } else if (ok) {
      this.snd(o.grade === 'close' ? 'correct' : 'chime');
    } else {
      this.snd('error');
      this.shake(9);
    }
  }

  private confetti() {
    for (let i = 0; i < 40; i++) {
      const x = rand(this.fx, this.fx + this.fw);
      this.parts.push({ x, y: this.oy - 10, vx: rand(-40, 40), vy: rand(80, 260), r: rand(2, 4.5), life: 0, max: rand(0.8, 1.4), col: i % 3 ? INK : RED });
    }
  }

  private shake(a: number) {
    if (!this.shakeOn || this.reduced) return;
    this.shakeA = Math.max(this.shakeA, a);
    this.shakeT = 0.32;
  }

  private snd(n: SfxName, rate = 1) {
    if (this.mode === 'demo' && !this.soundInDemo) return;
    this.sfx.play(n, rate);
  }

  // ───────────────────────── Boucle ─────────────────────────

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const ms = now - this.last;
    const dt = Math.min(0.05, Math.max(0, ms / 1000));
    this.last = now;
    this.watchSpeed(ms);
    if (!this.paused) this.update(dt);
    const cc = this.cacheCam;
    if (Math.abs(cc.s - this.s) > 1e-6 || cc.ox !== this.ox || cc.oy !== this.oy) {
      if (now - this.lastBuild > 70) this.buildCache();
    }
    if (this.needsDraw(now)) {
      this.lastDraw = now;
      this.render();
    }
  };

  /**
   * Redessine seulement si quelque chose a changé : la carte et son fond font tout l'écran, les recomposer à chaque image
   * coûte cher sur un vieux poste alors que, pendant la réflexion de l'élève, rien ne bouge. Au pire, une image tous les 250 ms.
   */
  private lastDraw = 0;
  private lastSig = '';
  private needsDraw(now: number): boolean {
    const cc = this.cacheCam;
    const moving = Math.abs(cc.s - this.s) > 1e-6 || cc.ox !== this.ox || cc.oy !== this.oy;
    const growing = this.splats.length > 0 && this.splats[this.splats.length - 1].t < 0.2;
    if (moving || growing || this.mode === 'demo' || this.parts.length || this.pops.length || this.waves.length || this.drop || this.banner || this.shakeT > 0) {
      this.lastSig = '';
      return true;
    }
    // correction affichée : seule la pulsation du contour bouge, 30 images par seconde suffisent (le contour est le plus coûteux à tracer)
    if (this.state === 'reveal' || this.state === 'end') {
      this.lastSig = '';
      return now - this.lastDraw >= 30;
    }
    const left = this.run?.limit != null && this.state === 'ask' ? Math.ceil(((this.run.limit - (this.gt - this.run.shownAt) / 1000) * 10)) : 0;
    const sig = `${this.mode}|${this.state}|${this.aimX.toFixed(1)}|${this.aimY.toFixed(1)}|${this.pressing}|${this.paused}|${left}|${Math.floor(this.hintT * 5)}|${this.W}|${this.H}|${this.dpr}|${this.keys.size}`;
    if (sig !== this.lastSig || now - this.lastDraw > 250) {
      this.lastSig = sig;
      return true;
    }
    return false;
  }

  /** Trop lent pendant ~1 s : on dessine en résolution plus basse (jamais remontée pendant la session). */
  private watchSpeed(ms: number) {
    if (ms <= 0 || ms > 200 || this.paused) return;
    this.slowAvg += (ms - this.slowAvg) * 0.05;
    if (this.slowAvg > 21) this.slowFrames++;
    else this.slowFrames = Math.max(0, this.slowFrames - 2);
    if (this.slowFrames < 60 || this.quality <= 1) return;
    this.quality = 1;
    this.slowFrames = 0;
    this.slowAvg = 16.7;
    this.resize(true);
  }

  private update(dt: number) {
    this.gt += dt * 1000;
    this.stepCam(dt);
    // viseur au clavier : accélère quand on garde la touche, Maj pour viser finement
    if (this.keys.size) {
      this.keyHeld += dt;
      const sp = ((this.fine ? 0.11 : 0.22 + Math.min(0.38, this.keyHeld * 0.6)) * SCENES[this.scene].w) * dt;
      if (this.keys.has('ArrowLeft')) this.aimX -= sp;
      if (this.keys.has('ArrowRight')) this.aimX += sp;
      if (this.keys.has('ArrowUp')) this.aimY -= sp;
      if (this.keys.has('ArrowDown')) this.aimY += sp;
      this.aimX = clamp(this.aimX, 0, SCENES[this.scene].w);
      this.aimY = clamp(this.aimY, 0, SCENES[this.scene].h);
    }
    // effets
    for (const p of this.parts) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - 4 * dt;
      p.vy *= 1 - 4 * dt;
    }
    this.parts = this.parts.filter((p) => p.life < p.max);
    for (const p of this.pops) p.t += dt;
    this.pops = this.pops.filter((p) => p.t < 1.1);
    for (const w of this.waves) w.t += dt;
    this.waves = this.waves.filter((w) => w.t < w.max);
    for (const s of this.splats) s.t += dt;
    if (this.drop) {
      this.drop.t += dt;
      if (this.drop.t > 0.4) this.drop = null;
    }
    if (this.banner) {
      this.banner.t += dt;
      if (this.banner.t > this.banner.max) this.banner = null;
    }
    if (this.shakeT > 0) this.shakeT = Math.max(0, this.shakeT - dt);

    if (this.mode === 'demo') return this.updateDemo();
    if (this.mode !== 'play' || !this.run) return;
    if (this.state === 'intro' && this.gt >= this.until) this.state = 'ask';
    if (this.state === 'ask' && this.run.wave === 1) this.hintT += dt;
    if (this.state === 'ask') {
      const lim = this.run.limit;
      if (lim !== null) {
        const left = lim - (this.gt - this.run.shownAt) / 1000;
        const sec = Math.ceil(left);
        if (left <= 3 && sec !== this.lastTick && sec > 0) {
          this.lastTick = sec;
          this.snd('key');
        }
        if (left <= 0) {
          this.pressing = false;
          this.answer(null, null);
        }
      }
    } else if (this.state === 'reveal' && this.gt >= this.until) {
      const o = this.outcome;
      if (o?.waveDone) this.splats = [];
      if (o?.over) {
        this.state = 'end';
        this.until = this.gt + 500;
        this.snd('over');
      } else this.nextPlace();
    } else if (this.state === 'end' && this.gt >= this.until) {
      this.mode = 'over';
      this.cb.onOver(this.run.result(this.gt));
    }
  }

  private updateDemo() {
    if (this.gt < this.demoNext || this.demoPool.length === 0) return;
    this.demoNext = this.gt + 1700;
    const p = this.demoPool[Math.floor(Math.random() * this.demoPool.length)];
    const [x, y] = labelPoint(p);
    const [sx, sy] = this.toScreen(x, y);
    this.splats.push({ x, y, r: 7 * Math.min(this.ui, 1.4), t: 0, blobs: blobShape(), col: INK });
    if (this.splats.length > 6) this.splats.shift();
    if (!this.reduced) this.waves.push({ x: sx, y: sy, t: 0, max: 0.5, col: RED });
    this.demoLabels.push({ p, t: this.gt });
    if (this.demoLabels.length > 5) this.demoLabels.shift();
  }

  // ───────────────────────── Mise en page ─────────────────────────

  private setScene(scene: SceneId) {
    if (scene === this.scene && this.paths) return;
    this.scene = scene;
    const g = SCENES[scene];
    const land = new Path2D(g.land);
    // l'eau : le cadre moins les terres (règle pair-impair), pour que la surbrillance d'une mer ne déborde pas sur les côtes
    const water = new Path2D();
    water.rect(-60, -60, g.w + 120, g.h + 120);
    water.addPath(land);
    this.paths = {
      land,
      water,
      inner: g.inner ? new Path2D(g.inner) : undefined,
      rivers: g.rivers ? new Path2D(g.rivers) : undefined,
      relief: g.relief ? new Path2D(g.relief) : undefined,
      desert: g.desert ? new Path2D(g.desert) : undefined,
    };
    this.featPaths.clear();
    this.zoom = this.tZoom = 1;
    this.camX = this.tCamX = g.w / 2;
    this.camY = this.tCamY = g.h / 2;
    this.saved = null;
    this.resize(true);
  }

  private featPath(p: Tiered): Path2D {
    let path = this.featPaths.get(p.id);
    if (!path) {
      path = new Path2D();
      for (const f of p.feats) {
        const g = FEATS[`${p.scene}:${f}`];
        if (g && g.k !== 'p') path.addPath(new Path2D(g.d));
      }
      this.featPaths.set(p.id, path);
    }
    return path;
  }

  private gridFont(): number {
    return this.narrow || this.short ? 12 : Math.max(13, Math.round(13 * Math.min(this.ui, 1.35)));
  }

  private bare = false;
  /** Extrait des fenêtres « i » : pas de bandeau du haut (il est vide en démo), la carte est centrée dans tout le cadre. */
  setBare(on: boolean) {
    this.bare = on;
    this.resize(true);
  }

  private resize = (force?: unknown) => {
    const rect = this.canvas.getBoundingClientRect();
    const W = Math.max(260, Math.round(rect.width));
    const H = Math.max(220, Math.round(rect.height));
    const dpr = Math.min(2, this.quality, window.devicePixelRatio || 1);
    if (force !== true && W === this.W && H === this.H && dpr === this.dpr) return;
    this.W = W;
    this.H = H;
    this.dpr = dpr;
    this.canvas.width = Math.round(W * dpr);
    this.canvas.height = Math.round(H * dpr);
    this.narrow = W < 640;
    this.short = !this.narrow && H < 470;
    // l'échelle d'interface : un tableau interactif ou un grand écran ont besoin de textes et de repères plus gros
    this.ui = clamp(Math.min(W / 760, H / 520), 1, 1.7);
    const uh = (this.uh = Math.min(this.ui, 1.35));
    // bandeau du haut : une ligne (score · consigne · vies) ou deux sur un écran étroit
    this.hud = this.bare ? 0 : this.narrow ? 118 : this.short ? 56 : Math.round(74 * uh);
    const fs = this.gridFont();
    const mR = this.narrow ? 10 : 20;
    this.vx = (this.narrow ? 8 : 20) + Math.round(fs * 1.35);
    this.vy = this.hud + Math.round(fs * 1.7);
    this.vw = Math.max(120, W - this.vx - mR);
    this.vh = Math.max(120, H - this.vy - mR);
    const g = SCENES[this.scene];
    this.fitS = Math.max(0.05, Math.min(this.vw / g.w, this.vh / g.h));
    this.zoomMax = clamp(Math.round(((3.2 * this.ui) / this.fitS) * 2) / 2, 3, 8);
    this.homeZoom = startZoom(this.vw, this.vh, g.w, g.h, this.zoomMax);
    this.zoom = clamp(this.zoom, 1, this.zoomMax);
    this.tZoom = clamp(this.tZoom, 1, this.zoomMax);
    this.place();
    this.buildCache();
  };

  /** Place la carte à l'écran d'après la caméra : origine, échelle, et partie visible (le cadre). */
  private place() {
    const g = SCENES[this.scene];
    const s = this.fitS * this.zoom;
    const mw = g.w * s;
    const mh = g.h * s;
    const hx = this.vw / 2 / s;
    const hy = this.vh / 2 / s;
    this.camX = mw <= this.vw ? g.w / 2 : clamp(this.camX, hx, g.w - hx);
    this.camY = mh <= this.vh ? g.h / 2 : clamp(this.camY, hy, g.h - hy);
    this.s = s;
    this.mw = mw;
    this.ox = Math.round(this.vx + this.vw / 2 - this.camX * s);
    this.oy = Math.round(this.vy + this.vh / 2 - this.camY * s);
    this.fx = Math.max(this.vx, this.ox);
    this.fy = Math.max(this.vy, this.oy);
    this.fw = Math.min(this.vx + this.vw, this.ox + mw) - this.fx;
    this.fh = Math.min(this.vy + this.vh, this.oy + mh) - this.fy;
  }

  private toScreen(mx: number, my: number): [number, number] {
    return [this.ox + mx * this.s, this.oy + my * this.s];
  }
  private rawMap(x: number, y: number): [number, number] {
    return [(x - this.ox) / this.s, (y - this.oy) / this.s];
  }
  private toMap(x: number, y: number): [number, number] {
    return [clamp((x - this.ox) / this.s, 0, SCENES[this.scene].w), clamp((y - this.oy) / this.s, 0, SCENES[this.scene].h)];
  }
  private onMap(x: number, y: number): boolean {
    return x >= this.fx - 6 && x <= this.fx + this.fw + 6 && y >= this.fy - 6 && y <= this.fy + this.fh + 6;
  }
  private cellName(mx: number, my: number): string {
    return `${LETTERS[Math.min(LETTERS.length - 1, Math.floor(mx / 100))]}${Math.floor(my / 100) + 1}`;
  }

  /** La caméra glisse vers sa cible ; près des bords, la carte se déplace d'elle-même pendant la visée. */
  private stepCam(dt: number) {
    const play = this.mode === 'play' && this.state === 'ask' && !this.gesture;
    if (play && this.zoom > 1.001) this.edgePan(dt);
    else this.edgeT = 0;
    const dz = this.tZoom - this.zoom;
    const dx = this.tCamX - this.camX;
    const dy = this.tCamY - this.camY;
    if (Math.abs(dz) > 0.001 || Math.abs(dx * this.s) > 0.3 || Math.abs(dy * this.s) > 0.3) {
      const k = this.reduced ? 1 : 1 - Math.exp(-dt * 12);
      this.zoom += dz * k;
      this.camX += dx * k;
      this.camY += dy * k;
      this.place();
    }
    // le viseur suit le pointeur quand la carte bouge sous lui
    if (play && !this.keys.size && (this.pressing || (this.aimShown && !this.ptrTouch))) {
      const [mx, my] = this.toMap(this.ptrX, this.ptrY);
      this.aimX = mx;
      this.aimY = my;
    }
  }

  private edgePan(dt: number) {
    let dirX = 0;
    let dirY = 0;
    if (this.keys.size) {
      // viseur au clavier : la carte le suit
      const [px, py] = this.toScreen(this.aimX, this.aimY);
      const mg = Math.min(80 * this.ui, this.vw / 4, this.vh / 4);
      const ex = px < this.vx + mg ? px - (this.vx + mg) : px > this.vx + this.vw - mg ? px - (this.vx + this.vw - mg) : 0;
      const ey = py < this.vy + mg ? py - (this.vy + mg) : py > this.vy + this.vh - mg ? py - (this.vy + this.vh - mg) : 0;
      if (ex || ey) {
        this.camX += ex / this.s;
        this.camY += ey / this.s;
        this.tCamX = this.camX;
        this.tCamY = this.camY;
        this.place();
      }
      return;
    }
    const live = !this.drag && (this.pressing || (this.aimShown && !this.ptrTouch));
    if (!live) {
      this.edgeT = 0;
      return;
    }
    const band = (this.pressing ? 54 : 38) * this.ui;
    const { ptrX: px, ptrY: py } = this;
    dirX = Math.max(0, (px - (this.vx + this.vw - band)) / band) - Math.max(0, (this.vx + band - px) / band);
    dirY = Math.max(0, (py - (this.vy + this.vh - band)) / band) - Math.max(0, (this.vy + band - py) / band);
    dirX = clamp(dirX, -1, 1);
    dirY = clamp(dirY, -1, 1);
    if (!dirX && !dirY) {
      this.edgeT = 0;
      return;
    }
    // à la souris, on attend un instant (pour ne pas bouger en passant vers un bouton) ; au doigt, tout de suite
    this.edgeT += dt;
    if (!this.pressing && this.edgeT < 0.7) return;
    const sp = (560 * this.ui * dt) / this.s;
    this.camX += dirX * Math.abs(dirX) * sp;
    this.camY += dirY * Math.abs(dirY) * sp;
    this.tCamX = this.camX;
    this.tCamY = this.camY;
    this.place();
  }

  /** À la correction : cadrer l'appui et le bon endroit ; la vue d'avant revient à la question suivante. */
  private frameReveal(o: Outcome, mx: number | null, my: number | null) {
    if (this.zoom <= 1.001 && this.tZoom <= 1.001) return;
    const pts: Array<[number, number]> = [[o.nx, o.ny]];
    if (mx !== null && my !== null) pts.push([mx, my]);
    if (placeRings(o.place).kind !== 'p') pts.push(labelPoint(o.place));
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const bw = Math.max(maxX - minX, 30);
    const bh = Math.max(maxY - minY, 30);
    const fit = Math.min((this.vw * 0.78) / (bw * this.fitS), (this.vh * 0.78) / (bh * this.fitS));
    const z = clamp(Math.min(this.tZoom, fit), 1, this.zoomMax);
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    // déjà bien visible : on ne bouge pas
    const [sx, sy] = this.toScreen(minX, minY);
    const [ex, ey] = this.toScreen(maxX, maxY);
    const pad = 70 * this.ui;
    if (z >= this.tZoom - 0.01 && sx > this.vx + pad && sy > this.vy + pad && ex < this.vx + this.vw - pad && ey < this.vy + this.vh - pad) return;
    this.saved = { z: this.tZoom, x: this.tCamX, y: this.tCamY };
    this.tZoom = z;
    this.tCamX = cx;
    this.tCamY = cy;
  }

  private restoreView() {
    if (!this.saved) return;
    this.tZoom = this.saved.z;
    this.tCamX = this.saved.x;
    this.tCamY = this.saved.y;
    this.saved = null;
  }

  /** Le papier (grain compris) : dessiné à chaque changement de taille seulement, toujours au même endroit. */
  private buildBg() {
    const { W, H, dpr } = this;
    this.bg.width = Math.round(W * dpr);
    this.bg.height = Math.round(H * dpr);
    const c = this.bg.getContext('2d') as CanvasRenderingContext2D;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = PAPER;
    c.fillRect(0, 0, W, H);
    let seed = 20240611;
    const r = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const specks = Math.min(2600, Math.round((W * H) / 420));
    for (let i = 0; i < specks; i++) {
      c.fillStyle = r() < 0.5 ? 'rgba(20,43,80,.07)' : 'rgba(255,255,255,.22)';
      c.fillRect(r() * W, r() * H, 0.6 + r(), 0.6 + r());
    }
  }

  /** L'image de la carte (eau, terres, relief, fleuves, quadrillage, cadre) : redessinée quand la taille ou la caméra change. */
  private buildCache() {
    if (!this.paths || !this.W) return;
    if (this.bg.width !== Math.round(this.W * this.dpr) || this.bg.height !== Math.round(this.H * this.dpr)) this.buildBg();
    const { W, H, dpr, s, ox, oy, fx, fy, fw, fh } = this;
    const g = SCENES[this.scene];
    const uh = Math.min(this.ui, 1.35);
    // la taille n'est réaffectée que si elle change : réaffecter vide le canevas et réalloue sa mémoire à chaque reconstruction
    if (this.cache.width !== Math.round(W * dpr) || this.cache.height !== Math.round(H * dpr)) {
      this.cache.width = Math.round(W * dpr);
      this.cache.height = Math.round(H * dpr);
    }
    this.cacheCam = { s, ox, oy };
    this.lastBuild = performance.now();
    const c = this.cache.getContext('2d') as CanvasRenderingContext2D;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);
    this.baseCam = null;
    // ombre portée de la feuille de carte
    c.fillStyle = 'rgba(27,25,21,.18)';
    c.fillRect(fx + 4, fy + 4, fw, fh);
    // l'eau
    c.fillStyle = MAP_SEA;
    c.fillRect(fx, fy, fw, fh);
    c.save();
    c.beginPath();
    c.rect(fx, fy, fw, fh);
    c.clip();
    c.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    // les lignes d'eau le long des côtes, comme sur les vieilles cartes gravées
    for (const [w, a] of [
      [15, 0.07],
      [9, 0.1],
      [4.5, 0.15],
    ] as const) {
      c.strokeStyle = `rgba(47,93,138,${a})`;
      c.lineWidth = Math.max(w / s, (w * 0.6) / s);
      c.stroke(this.paths.land);
    }
    // des vaguelettes d'encre, semées sur la mer (la terre est peinte par-dessus)
    c.strokeStyle = 'rgba(47,93,138,.3)';
    c.lineWidth = 1.2 / s;
    c.beginPath();
    const step = 74 / s;
    for (let j = 0, y = step / 2; y < g.h; j++, y += step * 0.72) {
      for (let x = ((j % 2) * step) / 2 + step / 4; x < g.w; x += step) {
        const u = 4 / s;
        const wx = x + Math.sin(x * 12.9898 + y * 78.233) * step * 0.2;
        c.moveTo(wx - u * 2, y);
        c.quadraticCurveTo(wx - u, y - u, wx, y);
        c.quadraticCurveTo(wx + u, y - u, wx + u * 2, y);
      }
    }
    c.stroke();
    // quadrillage
    c.strokeStyle = MAP_GRID;
    c.lineWidth = 1 / s;
    c.setLineDash([3 / s, 4 / s]);
    c.beginPath();
    for (let x = 100; x < g.w; x += 100) {
      c.moveTo(x, 0);
      c.lineTo(x, g.h);
    }
    for (let y = 100; y < g.h; y += 100) {
      c.moveTo(0, y);
      c.lineTo(g.w, y);
    }
    c.stroke();
    c.setLineDash([]);
    // terres (en France, les pays voisins sont un peu plus gris : la France ressort)
    if (this.scene === 'france') {
      c.fillStyle = MAP_NEIGH;
      c.fill(this.paths.land, 'evenodd');
      c.fillStyle = PAPER_HI;
      for (const id of FR_REGIONS) {
        const f = FEATS[`france:${id}`];
        if (f && f.k === 'a') c.fill(new Path2D(f.d), 'evenodd');
      }
    } else {
      c.fillStyle = PAPER_HI;
      c.fill(this.paths.land, 'evenodd');
    }
    if (this.paths.desert) {
      c.fillStyle = this.pattern(c, 'dots') ?? 'rgba(176,130,50,.18)';
      c.fill(this.paths.desert);
    }
    if (this.paths.relief) {
      // un lavis brun très léger et de petits sommets au crayon : pas de contour, les limites d'un massif sont floues
      c.fillStyle = 'rgba(150,108,62,.12)';
      c.fill(this.paths.relief);
      c.fillStyle = this.pattern(c, 'peaks') ?? 'rgba(120,80,40,.22)';
      c.fill(this.paths.relief);
    }
    if (this.paths.inner) {
      c.strokeStyle = 'rgba(27,25,21,.5)';
      c.lineWidth = 1.2 / s;
      c.setLineDash([4 / s, 3 / s]);
      c.stroke(this.paths.inner);
      c.setLineDash([]);
    }
    c.strokeStyle = INK;
    c.lineWidth = 1.25 / s;
    c.stroke(this.paths.land);
    if (this.paths.rivers) {
      c.strokeStyle = WATER;
      c.lineWidth = 2.3 / s;
      c.stroke(this.paths.rivers);
    }
    // l'équateur, sur le planisphère : un repère scolaire qui partage le monde en deux hémisphères
    if (this.scene === 'monde') {
      const [, eq] = toMapXY('monde', 0, 0);
      c.strokeStyle = 'rgba(176,42,24,.6)';
      c.lineWidth = 1.4 / s;
      c.setLineDash([9 / s, 6 / s]);
      c.beginPath();
      c.moveTo(0, eq);
      c.lineTo(g.w, eq);
      c.stroke();
      c.setLineDash([]);
    }
    c.restore();
    // cadre double et lettres du quadrillage
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.strokeRect(fx, fy, fw, fh);
    c.lineWidth = 1;
    c.strokeRect(fx - 4, fy - 4, fw + 8, fh + 8);
    const fs = this.gridFont();
    c.font = `${fs}px ${F_DISP}`;
    c.fillStyle = inkA(.82);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const cols = Math.ceil(g.w / 100);
    const rows = Math.ceil(g.h / 100);
    for (let i = 0; i < cols; i++) {
      const x = ox + Math.min(g.w, i * 100 + 50) * s;
      if (x > fx + 6 && x < fx + fw - 6) c.fillText(LETTERS[i], x, fy - 4 - fs * 0.8);
    }
    for (let j = 0; j < rows; j++) {
      const y = oy + Math.min(g.h - 20, j * 100 + 50) * s;
      if (y > fy + 6 && y < fy + fh - 6) c.fillText(String(j + 1), fx - 4 - fs * 0.75, y);
    }
    // la rose des vents
    const R = Math.round(16 * uh);
    const rx = fx + fw - R - 8;
    const ry = fy + R + 8;
    c.fillStyle = PAPER_HI;
    c.beginPath();
    c.arc(rx, ry, R, 0, TAU);
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 1.2;
    c.stroke();
    c.fillStyle = RED;
    c.beginPath();
    c.moveTo(rx, ry - R * 0.8);
    c.lineTo(rx + R * 0.27, ry);
    c.lineTo(rx - R * 0.27, ry);
    c.closePath();
    c.fill();
    c.fillStyle = INK;
    c.beginPath();
    c.moveTo(rx, ry + R * 0.8);
    c.lineTo(rx + R * 0.27, ry);
    c.lineTo(rx - R * 0.27, ry);
    c.closePath();
    c.fill();
    c.font = `${Math.round(12 * uh)}px ${F_DISP}`;
    c.fillStyle = INK;
    c.fillText('N', rx, ry + R + 10 * uh > fy + fh ? ry - R - 8 * uh : ry + R + 9 * uh);
    // l'échelle : une barre dont la longueur en kilomètres est ronde (pas sur le planisphère, où elle varie trop)
    if (this.scene === 'monde') {
      const [, eq] = toMapXY('monde', 0, 0);
      c.textAlign = 'left';
      c.font = `${Math.round(12 * uh)}px ${F_WORD}`;
      c.fillStyle = RED;
      c.fillText('équateur', fx + 8, oy + eq * s - 8 * uh);
      this.composeBase();
      return;
    }
    const kmPerPx = g.km / s;
    const want = 110 * uh * kmPerPx;
    const pow = Math.pow(10, Math.floor(Math.log10(want)));
    const nice = [1, 2, 5, 10].map((m) => m * pow).filter((v) => v <= want * 1.2).pop() ?? pow;
    const bw = nice / kmPerPx;
    const bx = fx + 12;
    const by = fy + fh - 14 - Math.round(4 * uh);
    c.fillStyle = PAPER_HI;
    c.fillRect(bx - 6, by - 17 * uh, bw + 12, 28 * uh);
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(bx, by - 5);
    c.lineTo(bx, by + 2);
    c.lineTo(bx + bw, by + 2);
    c.lineTo(bx + bw, by - 5);
    c.stroke();
    c.font = `${Math.round(12 * uh)}px ${F_WORD}`;
    c.fillStyle = INK;
    c.textAlign = 'left';
    c.fillText(`${nice.toLocaleString('fr-FR')} km`, bx + 2, by - 9 * uh);
    // les fonds de carte scolaires montrent les outre-mer : ici, on dit clairement qu'ils ne sont pas dessinés
    if (this.scene === 'france') {
      const t = 'France métropolitaine';
      const tw = c.measureText(t).width;
      const ty = by - 30 * uh;
      c.fillStyle = PAPER_HI;
      c.fillRect(bx - 6, ty - 9 * uh, tw + 12, 18 * uh);
      c.fillStyle = INK;
      c.fillText(t, bx, ty);
    }
    this.composeBase();
  }

  /** Fond + carte réunis en une seule image : une seule recopie plein écran par image quand la caméra ne bouge pas. */
  private composeBase() {
    const w = this.cache.width;
    const h = this.cache.height;
    if (this.base.width !== w || this.base.height !== h) {
      this.base.width = w;
      this.base.height = h;
    }
    const b = this.base.getContext('2d') as CanvasRenderingContext2D;
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.drawImage(this.bg, 0, 0);
    b.drawImage(this.cache, 0, 0);
    this.baseCam = { ...this.cacheCam };
  }

  private pattern(c: CanvasRenderingContext2D, kind: 'peaks' | 'dots'): CanvasPattern | null {
    const key = `${kind}${this.dpr}`;
    let t = this.tiles.get(key);
    const k = Math.round((kind === 'peaks' ? 13 : 7) * this.dpr);
    if (!t) {
      t = document.createElement('canvas');
      this.tiles.set(key, t);
      this.drawTile(t, kind, k);
    }
    const p = c.createPattern(t, 'repeat');
    if (!p) return null;
    try {
      // le motif garde la même taille à l'écran, quelle que soit l'échelle de la carte
      p.setTransform(new DOMMatrix([1 / (this.s * this.dpr), 0, 0, 1 / (this.s * this.dpr), 0, 0]));
    } catch {
      /* navigateur ancien : motif à l'échelle de la carte */
    }
    return p;
  }

  private drawTile(t: HTMLCanvasElement, kind: 'peaks' | 'dots', k: number) {
    t.width = t.height = k;
    const pc = t.getContext('2d') as CanvasRenderingContext2D;
    if (kind === 'peaks') {
      pc.strokeStyle = 'rgba(110,72,36,.62)';
      pc.lineWidth = Math.max(1, this.dpr);
      pc.lineJoin = 'round';
      pc.beginPath();
      pc.moveTo(k * 0.12, k * 0.7);
      pc.lineTo(k * 0.42, k * 0.28);
      pc.lineTo(k * 0.72, k * 0.7);
      pc.moveTo(k * 0.42, k * 0.28);
      pc.lineTo(k * 0.45, k * 0.55);
      pc.stroke();
    } else {
      pc.fillStyle = 'rgba(176,130,50,.5)';
      pc.fillRect(k / 4, k / 4, this.dpr, this.dpr);
      pc.fillRect((k * 3) / 4, (k * 3) / 4, this.dpr, this.dpr);
    }
  }

  // ───────────────────────── Dessin ─────────────────────────

  private render() {
    const c = this.ctx;
    const { W, H, dpr } = this;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    let sx = 0;
    let sy = 0;
    if (this.shakeT > 0) {
      const k = (this.shakeT / 0.32) * this.shakeA;
      sx = rand(-k, k);
      sy = rand(-k, k);
    } else this.shakeA = 0;
    if (sx || sy) {
      c.fillStyle = PAPER;
      c.fillRect(0, 0, W, H);
    }
    const cc = this.cacheCam;
    const k = this.s / cc.s;
    const still = Math.abs(k - 1) < 1e-4 && cc.ox === this.ox && cc.oy === this.oy;
    const bc = this.baseCam;
    if (still && bc && bc.s === cc.s && bc.ox === cc.ox && bc.oy === cc.oy) c.drawImage(this.base, sx, sy, W, H);
    else if (still) {
      c.drawImage(this.bg, sx, sy, W, H);
      c.drawImage(this.cache, sx, sy, W, H);
    } else {
      c.drawImage(this.bg, sx, sy, W, H);
      // la carte change de taille ou de place : l'image est étirée en attendant d'être redessinée
      c.save();
      c.translate(sx + this.ox - cc.ox * k, sy + this.oy - cc.oy * k);
      c.scale(k, k);
      c.drawImage(this.cache, 0, 0, W, H);
      c.restore();
    }
    c.save();
    c.translate(sx, sy);
    this.drawMapLayer(c);
    this.drawEffects(c);
    this.drawAim(c);
    c.restore();
    if (this.mode === 'play' || this.mode === 'over') this.drawHud(c);
    this.drawHint(c);
    if (this.banner) this.drawBanner(c);
  }

  /** Ce qui se dessine sur la carte, en unités de la carte. */
  private inMap(c: CanvasRenderingContext2D, fn: () => void) {
    c.save();
    c.beginPath();
    c.rect(this.fx, this.fy, this.fw, this.fh);
    c.clip();
    c.translate(this.ox, this.oy);
    c.scale(this.s, this.s);
    fn();
    c.restore();
  }

  private drawMapLayer(c: CanvasRenderingContext2D) {
    const s = this.s;
    const run = this.run;
    const uh = this.uh;
    c.save();
    c.beginPath();
    c.rect(this.fx - 2, this.fy - 2, this.fw + 4, this.fh + 4);
    c.clip();
    const seen = (px: number, py: number, m = 12) => px > this.fx - m && px < this.fx + this.fw + m && py > this.fy - m && py < this.fy + this.fh + m;
    // Apprenti : les villes sont marquées d'un point
    if (this.dots.length) {
      c.fillStyle = PAPER_HI;
      c.strokeStyle = INK;
      c.lineWidth = 1.6;
      for (const [x, y] of this.dots) {
        const [px, py] = this.toScreen(x, y);
        if (!seen(px, py)) continue;
        c.beginPath();
        c.arc(px, py, 4.6 * uh, 0, TAU);
        c.fill();
        c.stroke();
      }
    }
    // taches posées sur cette carte
    for (const sp of this.splats) {
      const [px, py] = this.toScreen(sp.x, sp.y);
      const grow = Math.min(1, sp.t / 0.12);
      c.globalAlpha = sp === this.splats[this.splats.length - 1] ? 0.9 : 0.42;
      c.fillStyle = sp.col;
      drawBlob(c, px, py, sp.r * (0.4 + 0.6 * grow), sp.blobs);
      c.fill();
    }
    c.globalAlpha = 1;
    // la correction : le lieu demandé, en rouge
    const o = this.state === 'reveal' || this.state === 'end' ? this.outcome : null;
    if (o) {
      const pulse = 0.65 + 0.35 * Math.sin(this.gt / 120);
      const { kind } = placeRings(o.place);
      const col = o.grade === 'miss' ? RED : GREEN;
      // Bonne réponse : seule une tache autour de l'appui est surlignée, elle s'étale puis s'estompe (rien ne traverse la carte).
      // Mauvaise réponse : le lieu est montré en entier, en rouge, pour qu'on voie où il se trouve.
      const ok = o.grade !== 'miss';
      const reach = glowRadius(this.reduced ? 1 : (this.gt - this.revealAt) / 340, uh) / s;
      const soft = (rgb: string, a: number): CanvasGradient | string => {
        if (!ok) return `rgba(${rgb},${a})`;
        const g = c.createRadialGradient(o.nx, o.ny, 0, o.nx, o.ny, Math.max(reach, 0.001));
        g.addColorStop(0, `rgba(${rgb},${a})`);
        g.addColorStop(0.55, `rgba(${rgb},${a})`);
        g.addColorStop(1, `rgba(${rgb},0)`);
        return g;
      };
      const rgb = ok ? '28,93,46' : '176,42,24';
      if (kind === 'a') {
        this.inMap(c, () => {
          if (isWater(o.place.kind) && this.paths) c.clip(this.paths.water, 'evenodd');
          const water = isWater(o.place.kind);
          c.fillStyle = soft(rgb, (ok ? 0.26 : water ? 0.34 : 0.24) * pulse);
          c.fill(this.featPath(o.place), 'evenodd');
          // une mer est faite de plusieurs bassins accolés : les cerner tracerait de fausses frontières en pleine eau
          if (water) return;
          c.strokeStyle = soft(rgb, 1);
          c.lineWidth = (2.6 * uh) / s;
          c.stroke(this.featPath(o.place));
        });
      } else if (kind === 'l') {
        this.inMap(c, () => {
          c.strokeStyle = soft(rgb, 0.9);
          c.lineWidth = (5 * uh) / s;
          c.lineCap = 'round';
          c.lineJoin = 'round';
          c.stroke(this.featPath(o.place));
        });
      } else {
        const [px, py] = this.toScreen(o.nx, o.ny);
        c.strokeStyle = col;
        c.lineWidth = 3.5;
        c.beginPath();
        c.arc(px, py, (10 + 3 * pulse) * uh, 0, TAU);
        c.stroke();
        c.fillStyle = col;
        c.beginPath();
        c.arc(px, py, 5 * uh, 0, TAU);
        c.fill();
      }
      // le trait pointillé de l'appui jusqu'au lieu, avec la distance
      const last = this.splats[this.splats.length - 1];
      if (o.grade !== 'hit' && last && Number.isFinite(o.d)) {
        const [ax, ay] = this.toScreen(last.x, last.y);
        const [bx, by] = this.toScreen(o.nx, o.ny);
        if (Math.hypot(bx - ax, by - ay) > 14) {
          c.strokeStyle = o.grade === 'miss' ? RED : INK;
          c.lineWidth = 2.5;
          c.setLineDash([6, 5]);
          c.beginPath();
          c.moveTo(ax, ay);
          c.lineTo(bx, by);
          c.stroke();
          c.setLineDash([]);
          if (o.km > 0) this.tag(c, `≈ ${o.km} km`, (ax + bx) / 2, (ay + by) / 2 - 12 * uh, 16 * uh, o.grade === 'miss' ? RED : INK);
        }
      }
    }
    // noms des lieux trouvés sur cette carte (et celui de la correction)
    const names: Array<{ p: Tiered; col: string; big: boolean }> = [];
    if (run && this.mode !== 'demo') for (const p of run.found) if (!o || p !== o.place) names.push({ p, col: INK, big: false });
    if (o) names.push({ p: o.place, col: o.grade === 'miss' ? RED : GREEN, big: true });
    if (this.mode === 'demo') for (const d of this.demoLabels) names.push({ p: d.p, col: INK, big: false });
    for (const n of names) {
      // bonne réponse sur une surface ou un fleuve : le nom s'écrit près de l'appui, pas au milieu de la carte
      const near = o !== null && n.p === o.place && o.grade !== 'miss' && placeRings(n.p).kind !== 'p';
      const [x, y] = near && o ? [o.nx, o.ny] : labelPoint(n.p);
      const [px0, py0] = this.toScreen(x, y);
      const px = px0;
      const py = near ? py0 + 30 * uh : py0;
      if (!n.big && !seen(px, py, 30)) continue;
      const isPoint = placeRings(n.p).kind === 'p';
      if (isPoint && !n.big) {
        c.fillStyle = RED;
        c.beginPath();
        c.arc(px, py, 3.8 * uh, 0, TAU);
        c.fill();
      }
      this.tag(c, n.p.name, px, isPoint ? py - 15 * uh : py, (n.big ? 19 : 14) * uh * this.wordScale, n.col);
    }
    // Apprenti : un cercle d'aide quand on hésite
    const tune = C_TUNE[this.diff];
    if (run && run.current && this.state === 'ask' && tune.hint !== null && (this.gt - run.shownAt) / 1000 > tune.hint) {
      const [x, y] = labelPoint(run.current);
      const [px, py] = this.toScreen(x, y);
      const r = Math.max(52 * uh, 130 * s);
      const k = Math.min(1, ((this.gt - run.shownAt) / 1000 - tune.hint) / 0.4);
      c.strokeStyle = `rgba(176,42,24,${0.75 * k})`;
      c.lineWidth = 3;
      c.setLineDash([9, 7]);
      c.lineDashOffset = -this.gt / 40;
      c.beginPath();
      c.arc(px + r * 0.25, py - r * 0.15, r, 0, TAU);
      c.stroke();
      c.setLineDash([]);
    }
    c.restore();
  }

  /** Un nom écrit sur la carte, avec un halo de papier pour rester lisible. */
  private tag(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, col: string) {
    c.font = `700 ${Math.round(size)}px ${F_WORD}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const w = c.measureText(text).width;
    const tx = clamp(x, this.fx + w / 2 + 4, Math.max(this.fx + w / 2 + 4, this.fx + this.fw - w / 2 - 4));
    const ty = clamp(y, this.fy + size, Math.max(this.fy + size, this.fy + this.fh - size));
    c.lineJoin = 'round';
    c.strokeStyle = PAPER_HI;
    c.lineWidth = Math.max(4, size * 0.32);
    c.strokeText(text, tx, ty);
    c.fillStyle = col;
    c.fillText(text, tx, ty);
  }

  private drawEffects(c: CanvasRenderingContext2D) {
    const uh = this.uh;
    if (this.drop) {
      // la goutte tombe (elle rétrécit vers la carte), puis s'écrase
      const k = Math.min(1, this.drop.t / 0.1);
      if (k < 1) {
        c.fillStyle = INK;
        c.globalAlpha = 0.8;
        c.beginPath();
        c.arc(this.drop.x, this.drop.y - (1 - k) * 26 * uh, 10 * uh * (1.6 - 0.6 * k), 0, TAU);
        c.fill();
        c.globalAlpha = 1;
      }
    }
    for (const w of this.waves) {
      const k = w.t / w.max;
      c.strokeStyle = w.col;
      c.globalAlpha = 1 - k;
      c.lineWidth = 3.5 * (1 - k) + 1;
      c.beginPath();
      c.arc(w.x, w.y, (8 + k * 50) * uh, 0, TAU);
      c.stroke();
    }
    c.globalAlpha = 1;
    for (const p of this.parts) {
      c.globalAlpha = 1 - p.life / p.max;
      c.fillStyle = p.col;
      c.beginPath();
      c.arc(p.x, p.y, p.r * Math.min(uh, 1.25), 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;
    for (const p of this.pops) {
      if (p.t < 0) continue;
      const k = p.t / 1.1;
      c.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
      const pop = p.t < 0.12 ? 0.7 + (p.t / 0.12) * 0.45 : p.t < 0.22 ? 1.15 - ((p.t - 0.12) / 0.1) * 0.15 : 1;
      const size = Math.min(p.size * uh * this.wordScale, this.W / 12);
      c.font = `${Math.round(size * pop)}px ${F_DISP}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const y = p.y - (this.reduced ? 0 : p.t * 34);
      c.lineJoin = 'round';
      c.strokeStyle = PAPER_HI;
      c.lineWidth = 6;
      c.strokeText(p.text, p.x, y);
      c.fillStyle = p.col;
      c.fillText(p.text, p.x, y);
    }
    c.globalAlpha = 1;
  }

  private drawAim(c: CanvasRenderingContext2D) {
    if (this.mode !== 'play' || this.paused || (this.state !== 'ask' && this.state !== 'intro')) return;
    const uh = this.uh;
    const [x, y] = this.toScreen(this.aimX, this.aimY);
    if (this.pressing) {
      // la loupe, au-dessus du doigt (un peu plus loin sur un grand écran)
      const R = Math.round(62 * uh);
      const off = Math.round(104 * uh);
      const lx = clamp(x, R + 4, this.W - R - 4);
      const ly = y - off < R + 4 ? y + off : y - off;
      const z = 2.4;
      const cc = this.cacheCam;
      const k = this.s / cc.s;
      const sx = cc.ox + (x - this.ox) / k;
      const sy = cc.oy + (y - this.oy) / k;
      const half = R / z / k;
      c.save();
      c.beginPath();
      c.arc(lx, ly, R, 0, TAU);
      c.clip();
      const dpr = this.dpr;
      c.fillStyle = PAPER;
      c.fillRect(lx - R, ly - R, 2 * R, 2 * R);
      c.drawImage(this.cache, (sx - half) * dpr, (sy - half) * dpr, 2 * half * dpr, 2 * half * dpr, lx - R, ly - R, 2 * R, 2 * R);
      c.restore();
      c.strokeStyle = PAPER_HI;
      c.lineWidth = 6;
      c.beginPath();
      c.arc(lx, ly, R, 0, TAU);
      c.stroke();
      c.strokeStyle = INK;
      c.lineWidth = 3;
      c.beginPath();
      c.arc(lx, ly, R, 0, TAU);
      c.stroke();
      this.cross(c, lx, ly, 13 * uh);
      return;
    }
    if (!this.aimShown) return;
    this.cross(c, x, y, 14 * uh);
  }

  private cross(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
    const t = Math.max(6, r * 0.5);
    c.strokeStyle = PAPER_HI;
    c.lineWidth = 5.5;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.stroke();
    c.strokeStyle = RED;
    c.lineWidth = 2.6;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.moveTo(x - r - t, y);
    c.lineTo(x - 4, y);
    c.moveTo(x + 4, y);
    c.lineTo(x + r + t, y);
    c.moveTo(x, y - r - t);
    c.lineTo(x, y - 4);
    c.moveTo(x, y + 4);
    c.lineTo(x, y + r + t);
    c.stroke();
  }

  private drawHud(c: CanvasRenderingContext2D) {
    const run = this.run;
    if (!run) return;
    const { W } = this;
    const ws = this.wordScale;
    const uh = this.uh;
    const nar = this.narrow;
    const sm = this.short;
    // score et série, à gauche
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillStyle = INK;
    c.font = `${Math.round((nar ? 28 : sm ? 24 : 26 * uh) * ws)}px ${F_DISP}`;
    const score = String(run.score).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    const sy = nar ? 22 : sm ? 19 : Math.round(26 * uh);
    c.fillText(score, 12, sy);
    if (run.mult > 1) {
      const w = c.measureText(score).width;
      c.font = `${Math.round((nar ? 20 : 19 * uh) * ws)}px ${F_DISP}`;
      c.fillStyle = RED;
      c.fillText(`×${run.mult}`, 20 + w, sy);
    }
    c.font = `${Math.round((nar ? 14 : sm ? 13 : 14 * uh) * ws)}px ${F_WORD}`;
    c.fillStyle = inkA(.86);
    c.fillText(`Carte ${run.wave} · ${Math.min(run.pos + (this.state === 'reveal' ? 0 : 1), run.queue.length)}/${run.queue.length}`, 12, nar ? 44 : sm ? 40 : Math.round(52 * uh));
    // vies, à droite (le bouton pause est tout à droite)
    const lives = C_TUNE[this.diff].lives;
    const hs = Math.round((nar ? 22 : sm ? 20 : 22 * uh) * ws);
    c.font = `${hs}px ${F_WORD}`;
    c.textAlign = 'right';
    for (let i = 0; i < lives; i++) {
      c.fillStyle = i < run.lives ? RED : inkA(.25);
      c.fillText('♥', W - 64 - (lives - 1 - i) * hs * 1.05, nar ? 28 : sm ? 25 : Math.round(30 * uh));
    }
    // la consigne : au centre (deux lignes sur un écran étroit)
    const cw = nar ? W - 20 : Math.min(Math.round(520 * uh), W - 2 * Math.round(200 * uh));
    const ch = nar ? 54 : sm ? 44 : Math.round(62 * uh);
    const cx = W / 2 - cw / 2;
    const cy = nar ? 60 : sm ? 5 : 7;
    c.fillStyle = 'rgba(8,18,38,.16)';
    rr(c, cx, cy + 4, cw, ch, 12);
    c.fill();
    c.fillStyle = PAPER_HI;
    c.strokeStyle = inkA(.35);
    c.lineWidth = 1.5;
    rr(c, cx, cy, cw, ch, 12);
    c.fill();
    c.stroke();
    const o = this.state === 'reveal' || this.state === 'end' ? this.outcome : null;
    const p = o ? o.place : run.current;
    c.textAlign = 'center';
    if (o) {
      const ok = o.grade !== 'miss';
      c.fillStyle = ok ? GREEN : RED;
      c.font = `${Math.round((nar ? 21 : sm ? 19 : 23 * uh) * ws)}px ${F_DISP}`;
      const head = o.late ? 'Temps écoulé' : GRADE_TEXT[o.grade] + (ok ? ` +${o.points}` : '');
      c.fillText(head, W / 2, cy + ch * 0.36);
      c.font = `${Math.round((nar ? 15 : sm ? 13 : 15 * uh) * ws)}px ${F_WORD}`;
      c.fillStyle = INK;
      const line = o.grade === 'hit' ? o.place.name : o.late || !o.dir ? `${o.place.name} était ici.` : `${o.place.name} : environ ${o.km} km vers ${o.dir}`;
      this.fitText(c, line, W / 2, cy + ch * 0.75, cw - 16);
    } else if (p) {
      c.fillStyle = RED;
      c.font = `${Math.round((nar ? 13 : sm ? 11 : 13 * uh) * ws)}px ${F_DISP}`;
      c.fillText(KIND_LABEL[p.kind].toUpperCase(), W / 2, cy + (sm ? 10 : Math.round(14 * (nar ? 1 : uh))));
      c.fillStyle = INK;
      c.font = `${Math.round((nar ? 24 : sm ? 21 : 28 * uh) * ws)}px ${F_DISP}`;
      this.fitText(c, p.name, W / 2, cy + ch * (sm ? 0.63 : 0.6), cw - 16);
      // le temps qui reste (ou, sans chrono, le bonus de vitesse qui s'éteint)
      const lim = run.limit;
      const el = this.state === 'ask' ? (this.gt - run.shownAt) / 1000 : 0;
      const k = clamp(1 - el / (lim ?? 10), 0, 1);
      c.fillStyle = lim === null ? inkA(.25) : k < 0.3 && Math.floor(this.gt / 160) % 2 ? RED_HI : RED;
      rr(c, cx + 12, cy + ch - 9, Math.max(5, (cw - 24) * k), 5, 2.5);
      c.fill();
    }
  }

  /** Un conseil tant que la carte est petite : on peut l'agrandir. Dessiné sous la carte, jamais dessus. */
  private drawHint(c: CanvasRenderingContext2D) {
    // départ agrandi sur un écran en hauteur : on rappelle comment revenir à la vue d'ensemble
    if (this.mode === 'play' && this.state === 'ask' && this.homeZoom > 1.01 && this.zoom > 1.01 && this.hintT <= 6) {
      const text = 'Touche − pour tout voir';
      c.font = `700 14px ${F_WORD}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const w = Math.min(this.W - 140, c.measureText(text).width + 28);
      const cx = (this.W - 116) / 2;
      const y = this.H - 34;
      c.globalAlpha = this.hintT > 5 ? Math.max(0, 6 - this.hintT) : 1;
      c.fillStyle = PAPER_HI;
      c.strokeStyle = inkA(.35);
      c.lineWidth = 1.5;
      rr(c, cx - w / 2, y - 16, w, 32, 10);
      c.fill();
      c.stroke();
      c.fillStyle = INK;
      c.fillText(text, cx, y + 1);
      c.globalAlpha = 1;
      return;
    }
    // planisphère sur un téléphone tenu droit : la carte est deux fois plus large que haute
    if (this.mode === 'play' && this.state === 'ask' && this.scene === 'monde' && this.narrow && this.H > this.W * 1.3 && this.hintT <= 6) {
      const text = 'Astuce : tourne l’écran pour voir le monde en grand';
      c.font = `700 14px ${F_WORD}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = inkA(.8);
      this.fitText(c, text, this.W / 2, Math.min(this.H - 70, this.fy + this.fh + 28), this.W - 24);
    }
    if (this.mode !== 'play' || this.state !== 'ask' || this.zoom > 1.01 || this.hintT > 7 || this.mw > 560 || this.zoomMax <= 1) return;
    const below = this.H - (this.fy + this.fh);
    if (below < 40) return;
    const text = this.ptrTouch ? 'Pince l’écran ou touche ＋ pour agrandir' : 'Molette ou touche + pour agrandir, clic droit pour déplacer';
    c.font = `700 14px ${F_WORD}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const w = Math.min(this.W - 16, c.measureText(text).width + 28);
    const y = this.fy + this.fh + Math.min(46, below / 2);
    c.globalAlpha = this.hintT > 6 ? Math.max(0, 7 - this.hintT) : 1;
    c.fillStyle = PAPER_HI;
    c.strokeStyle = inkA(.35);
    c.lineWidth = 1.5;
    rr(c, this.W / 2 - w / 2, y - 16, w, 32, 10);
    c.fill();
    c.stroke();
    c.fillStyle = INK;
    c.fillText(text, this.W / 2, y + 1);
    c.globalAlpha = 1;
  }

  private fitText(c: CanvasRenderingContext2D, text: string, x: number, y: number, max: number) {
    const w = c.measureText(text).width;
    if (w > max) {
      const m = c.font.match(/(\d+)px/);
      if (m) c.font = c.font.replace(`${m[1]}px`, `${Math.max(10, Math.floor((Number(m[1]) * max) / w))}px`);
    }
    c.fillText(text, x, y);
  }

  private drawBanner(c: CanvasRenderingContext2D) {
    const b = this.banner;
    if (!b || this.mode !== 'play') return;
    const k = b.t / b.max;
    const a = k < 0.15 ? k / 0.15 : k > 0.75 ? Math.max(0, 1 - (k - 0.75) / 0.25) : 1;
    const y = this.fy + this.fh / 2;
    const scale = this.reduced ? 1 : k < 0.15 ? 1.3 - (k / 0.15) * 0.3 : 1;
    c.save();
    c.globalAlpha = a;
    c.translate(this.W / 2, y);
    c.scale(scale, scale);
    c.rotate(-0.04);
    c.font = `${Math.round(Math.min(44 * this.uh, this.W / 9) * this.wordScale)}px ${F_DISP}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const w = c.measureText(b.text).width + 36;
    c.fillStyle = PAPER_HI;
    c.strokeStyle = RED;
    c.lineWidth = 3;
    rr(c, -w / 2, -34, w, 60, 14);
    c.fill();
    c.stroke();
    c.fillStyle = RED;
    c.fillText(b.text, 0, -2);
    c.font = `${Math.round(15 * this.wordScale)}px ${F_WORD}`;
    c.fillStyle = INK;
    c.lineJoin = 'round';
    c.strokeStyle = PAPER_HI;
    c.lineWidth = 5;
    c.strokeText(b.sub, 0, 46);
    c.fillText(b.sub, 0, 46);
    c.restore();
  }
}

