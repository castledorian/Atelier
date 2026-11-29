import type { Sfx, SfxName } from '../audio';
import { F_DISP, F_WORD, INK, PAPER, PAPER_HI, RED, RED_HI, TAU, clamp, rand } from '../canvas';
import type { Grade } from '../grade';
import type { Diff } from '../scoring';
import { FEATS, SCENES } from './geo';
import type { SceneId } from './geo';
import { KIND_LABEL, isWater, placesFor } from './places';
import type { Tiered } from './places';
import { C_TUNE, CarteRun, GRADE_TEXT, labelPoint, placeRings } from './rules';
import type { CarteResult, Outcome } from './rules';

/**
 * « Le cartographe » — le dessin et les commandes (canevas, 60 images par seconde).
 * La carte est dessinée une seule fois dans une image cachée (à chaque changement de taille) ; chaque image ne dessine
 * ensuite que ce qui bouge : le viseur, les taches d'encre, les éclaboussures, les textes et le bandeau du haut.
 * Les règles (distance, points, vies) sont dans rules.ts.
 */

export interface CarteCallbacks {
  onOver: (r: CarteResult) => void;
  onAnnounce: (text: string) => void;
}

type Mode = 'demo' | 'play' | 'over';
type State = 'intro' | 'ask' | 'reveal' | 'end';

const GREEN = '#1c5d2e';
const WATER = '#2f5d8a';
const LETTERS = 'ABCDEFGHIJKLMNOP';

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
  private hud = 66;
  private ox = 0;
  private oy = 0;
  private s = 1;
  private mw = 0;
  private mh = 0;
  private cache = document.createElement('canvas');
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
      this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      /* ignoré */
    }
    this.resize();
    if (typeof ResizeObserver !== 'undefined') {
      this.ro = new ResizeObserver(this.resize);
      this.ro.observe(canvas);
    }
    window.addEventListener('resize', this.resize);
    if (document.fonts?.load) {
      void document.fonts.load(`20px ${F_DISP}`).then(() => this.buildCache()).catch(() => {});
      void document.fonts.load(`700 20px ${F_WORD}`).catch(() => {});
    }
    this.startDemo('france', 'cm1');
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  // ───────────────────────── API ─────────────────────────

  start(scene: SceneId, grade: Grade, diff: Diff) {
    this.setScene(scene);
    this.diff = diff;
    this.mode = 'play';
    this.paused = false;
    this.gt = 0;
    this.run = new CarteRun(scene, grade, diff, Math.random, 0);
    this.splats = [];
    this.parts = [];
    this.pops = [];
    this.waves = [];
    this.outcome = null;
    this.drop = null;
    this.keys.clear();
    this.pressing = false;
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
  }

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

  pointerDown(x: number, y: number, touch: boolean) {
    if (this.mode !== 'play' || this.paused) return;
    this.sfx.unlock();
    if (this.state === 'reveal') return this.skip();
    const [mx, my] = this.toMap(x, y);
    this.aimX = mx;
    this.aimY = my;
    this.aimShown = !touch;
    if (this.state !== 'ask' || !this.onMap(x, y)) return;
    if (touch) this.pressing = true;
    else this.answer(mx, my);
  }

  pointerMove(x: number, y: number, touch: boolean) {
    if (this.mode !== 'play' || this.paused) return;
    if (touch && !this.pressing) return;
    const [mx, my] = this.toMap(x, y);
    this.aimX = mx;
    this.aimY = my;
    if (!touch) this.aimShown = this.onMap(x, y);
  }

  pointerUp(x: number, y: number, touch: boolean) {
    if (!touch || !this.pressing) return;
    this.pressing = false;
    if (this.mode !== 'play' || this.paused || this.state !== 'ask') return;
    const [mx, my] = this.toMap(x, y);
    if (!this.onMap(x, y)) return;
    this.answer(mx, my);
  }

  pointerCancel() {
    this.pressing = false;
  }

  // ───────────────────────── Partie ─────────────────────────

  private nextPlace(first = false) {
    const run = this.run;
    if (!run) return;
    const newWave = first || run.pos >= run.queue.length;
    const delay = newWave ? (first ? 750 : 1100) : 120;
    const p = run.next(this.gt + delay);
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
    this.state = 'reveal';
    if (mx !== null && my !== null) this.splash(mx, my, o);
    else {
      this.snd('breach');
      this.shake(7);
    }
    const ok = o.grade !== 'miss';
    this.until = this.gt + (ok ? (o.waveDone ? 1300 : 750) : 1900);
    const [lx, ly] = this.toScreen(o.nx, o.ny);
    if (ok) {
      this.pops.push({ x: lx, y: ly - 18, text: `+${o.points}`, col: GREEN, t: 0, size: 22 });
      if (o.bonus) this.pops.push({ x: this.W / 2, y: this.oy + this.mh / 2, text: `Carte complète ! +${o.bonus}`, col: RED, t: -0.35, size: 30 });
      this.cb.onAnnounce(`${GRADE_TEXT[o.grade]} +${o.points}${o.waveDone ? '. Carte complète.' : ''}`);
    } else {
      this.cb.onAnnounce(o.late ? `Temps écoulé : ${o.place.name} était ici.` : `Pas tout à fait : ${o.place.name} est à ${o.km} km, vers ${o.dir}.`);
    }
    if (o.waveDone && !o.over) {
      this.snd('clear');
      if (!this.reduced) this.confetti();
    }
    if (ok && run.mult > 1 && run.streak % 3 === 0 && o.acc >= 0.8) {
      this.snd('mult');
      this.pops.push({ x: this.ox + 70, y: this.hud + 26, text: `×${run.mult}`, col: RED, t: 0, size: 26 });
    }
  }

  private skip() {
    if (this.state !== 'reveal' || this.gt < this.until - (this.outcome && this.outcome.grade === 'miss' ? 1500 : 450)) return;
    this.until = this.gt;
  }

  private splash(mx: number, my: number, o: Outcome) {
    const [x, y] = this.toScreen(mx, my);
    const ok = o.grade !== 'miss';
    this.drop = { x, y, t: 0 };
    this.splats.push({ x: mx, y: my, r: ok ? 9 : 7, t: 0, blobs: blobShape(), col: INK });
    if (this.splats.length > 14) this.splats.shift();
    const n = this.reduced ? 6 : o.grade === 'hit' ? 22 : 12;
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU);
      const v = rand(60, o.grade === 'hit' ? 280 : 170);
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rand(1.4, o.grade === 'hit' ? 4 : 3), life: 0, max: rand(0.35, 0.7), col: o.grade === 'hit' && i % 3 === 0 ? RED : INK });
    }
    if (this.parts.length > 220) this.parts.splice(0, this.parts.length - 220);
    if (!this.reduced) this.waves.push({ x, y, t: 0, max: 0.5, col: ok ? (o.grade === 'hit' ? RED : INK) : RED });
    if (o.grade === 'hit') {
      this.snd('correct');
      this.snd('ding');
      this.shake(3);
    } else if (ok) {
      this.snd(o.grade === 'close' ? 'correct' : 'chime');
    } else {
      this.snd('error');
      this.shake(9);
    }
  }

  private confetti() {
    for (let i = 0; i < 40; i++) {
      const x = rand(this.ox, this.ox + this.mw);
      this.parts.push({ x, y: this.oy - 10, vx: rand(-40, 40), vy: rand(80, 260), r: rand(2, 4.5), life: 0, max: rand(0.8, 1.4), col: i % 3 ? INK : RED });
    }
  }

  private shake(a: number) {
    if (!this.shakeOn || this.reduced) return;
    this.shakeA = Math.max(this.shakeA, a);
    this.shakeT = 0.32;
  }

  private snd(n: SfxName) {
    if (this.mode === 'demo' && !this.soundInDemo) return;
    this.sfx.play(n);
  }

  // ───────────────────────── Boucle ─────────────────────────

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const ms = now - this.last;
    const dt = Math.min(0.05, Math.max(0, ms / 1000));
    this.last = now;
    this.watchSpeed(ms);
    if (!this.paused) this.update(dt);
    this.render();
  };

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
    this.splats.push({ x, y, r: 7, t: 0, blobs: blobShape(), col: INK });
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
    // bandeau du haut : une ligne (score · consigne · vies) ou deux sur un écran étroit
    this.hud = this.narrow ? 118 : 74;
    const g = SCENES[this.scene];
    const m = this.narrow ? 18 : 24;
    const top = this.hud + (this.narrow ? 4 : 8);
    const availW = W - m * 2;
    const availH = H - top - m;
    const s = Math.max(0.05, Math.min(availW / g.w, availH / g.h));
    this.s = s;
    this.mw = g.w * s;
    this.mh = g.h * s;
    this.ox = Math.round((W - this.mw) / 2);
    this.oy = Math.round(top + (availH - this.mh) / 2 + 4);
    this.buildCache();
  };

  private toScreen(mx: number, my: number): [number, number] {
    return [this.ox + mx * this.s, this.oy + my * this.s];
  }
  private toMap(x: number, y: number): [number, number] {
    return [clamp((x - this.ox) / this.s, 0, SCENES[this.scene].w), clamp((y - this.oy) / this.s, 0, SCENES[this.scene].h)];
  }
  private onMap(x: number, y: number): boolean {
    return x >= this.ox - 6 && x <= this.ox + this.mw + 6 && y >= this.oy - 6 && y <= this.oy + this.mh + 6;
  }
  private cellName(mx: number, my: number): string {
    return `${LETTERS[Math.min(LETTERS.length - 1, Math.floor(mx / 100))]}${Math.floor(my / 100) + 1}`;
  }

  /** L'image de la carte (papier, eau, terres, relief, fleuves, quadrillage) : dessinée une fois par taille. */
  private buildCache() {
    if (!this.paths || !this.W) return;
    const { W, H, dpr, s, ox, oy, mw, mh } = this;
    const g = SCENES[this.scene];
    this.cache.width = Math.round(W * dpr);
    this.cache.height = Math.round(H * dpr);
    const c = this.cache.getContext('2d') as CanvasRenderingContext2D;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = PAPER;
    c.fillRect(0, 0, W, H);
    const specks = Math.min(2600, Math.round((W * H) / 420));
    for (let i = 0; i < specks; i++) {
      c.fillStyle = Math.random() < 0.5 ? 'rgba(90,70,40,.07)' : 'rgba(255,255,255,.22)';
      c.fillRect(rand(0, W), rand(0, H), rand(0.6, 1.6), rand(0.6, 1.6));
    }
    // ombre portée de la feuille de carte
    c.fillStyle = 'rgba(27,25,21,.18)';
    c.fillRect(ox + 4, oy + 4, mw, mh);
    // l'eau
    c.fillStyle = '#e4e4d6';
    c.fillRect(ox, oy, mw, mh);
    c.save();
    c.beginPath();
    c.rect(ox, oy, mw, mh);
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
      c.lineWidth = w / s;
      c.stroke(this.paths.land);
    }
    // quadrillage
    c.strokeStyle = 'rgba(27,25,21,.13)';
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
    // terres
    c.fillStyle = PAPER_HI;
    c.fill(this.paths.land, 'evenodd');
    if (this.paths.desert) {
      c.fillStyle = this.pattern(c, 'dots') ?? 'rgba(176,130,50,.18)';
      c.fill(this.paths.desert);
    }
    if (this.paths.relief) {
      c.fillStyle = this.pattern(c, 'hatch') ?? 'rgba(120,80,40,.22)';
      c.fill(this.paths.relief);
      c.strokeStyle = 'rgba(110,72,36,.35)';
      c.lineWidth = 0.8 / s;
      c.stroke(this.paths.relief);
    }
    if (this.paths.inner) {
      c.strokeStyle = 'rgba(27,25,21,.42)';
      c.lineWidth = 1 / s;
      c.setLineDash([4 / s, 3 / s]);
      c.stroke(this.paths.inner);
      c.setLineDash([]);
    }
    c.strokeStyle = INK;
    c.lineWidth = 1.05 / s;
    c.stroke(this.paths.land);
    if (this.paths.rivers) {
      c.strokeStyle = WATER;
      c.lineWidth = 1.9 / s;
      c.stroke(this.paths.rivers);
    }
    c.restore();
    // cadre double et lettres du quadrillage
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.strokeRect(ox, oy, mw, mh);
    c.lineWidth = 1;
    c.strokeRect(ox - 4, oy - 4, mw + 8, mh + 8);
    const fs = this.narrow ? 10 : 12;
    c.font = `${fs}px ${F_DISP}`;
    c.fillStyle = 'rgba(27,25,21,.62)';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const cols = Math.ceil(g.w / 100);
    const rows = Math.ceil(g.h / 100);
    for (let i = 0; i < cols; i++) {
      const x = ox + Math.min(g.w, i * 100 + 50) * s;
      c.fillText(LETTERS[i], x, oy - 4 - fs * 0.75);
    }
    for (let j = 0; j < rows; j++) {
      const y = oy + Math.min(g.h - 20, j * 100 + 50) * s;
      c.fillText(String(j + 1), ox - 4 - fs * 0.7, y);
    }
    // la rose des vents
    const rx = ox + mw - 22;
    const ry = oy + 24;
    c.fillStyle = PAPER_HI;
    c.beginPath();
    c.arc(rx, ry, 15, 0, TAU);
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 1;
    c.stroke();
    c.fillStyle = RED;
    c.beginPath();
    c.moveTo(rx, ry - 12);
    c.lineTo(rx + 4, ry);
    c.lineTo(rx - 4, ry);
    c.closePath();
    c.fill();
    c.fillStyle = INK;
    c.beginPath();
    c.moveTo(rx, ry + 12);
    c.lineTo(rx + 4, ry);
    c.lineTo(rx - 4, ry);
    c.closePath();
    c.fill();
    c.font = `11px ${F_DISP}`;
    c.fillStyle = INK;
    c.fillText('N', rx, ry - 21 < oy + 2 ? ry + 21 : ry - 21);
  }

  private pattern(c: CanvasRenderingContext2D, kind: 'hatch' | 'dots'): CanvasPattern | null {
    const t = document.createElement('canvas');
    const k = Math.round(7 * this.dpr);
    t.width = t.height = k;
    const pc = t.getContext('2d') as CanvasRenderingContext2D;
    if (kind === 'hatch') {
      pc.strokeStyle = 'rgba(110,72,36,.42)';
      pc.lineWidth = Math.max(1, this.dpr * 0.9);
      pc.beginPath();
      pc.moveTo(0, k);
      pc.lineTo(k, 0);
      pc.moveTo(-k / 2, k / 2);
      pc.lineTo(k / 2, -k / 2);
      pc.moveTo(k / 2, k * 1.5);
      pc.lineTo(k * 1.5, k / 2);
      pc.stroke();
    } else {
      pc.fillStyle = 'rgba(176,130,50,.5)';
      pc.fillRect(k / 4, k / 4, this.dpr, this.dpr);
      pc.fillRect((k * 3) / 4, (k * 3) / 4, this.dpr, this.dpr);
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
    c.drawImage(this.cache, sx, sy, W, H);
    c.save();
    c.translate(sx, sy);
    this.drawMapLayer(c);
    this.drawEffects(c);
    this.drawAim(c);
    c.restore();
    if (this.mode === 'play' || this.mode === 'over') this.drawHud(c);
    if (this.banner) this.drawBanner(c);
  }

  /** Ce qui se dessine sur la carte, en unités de la carte. */
  private inMap(c: CanvasRenderingContext2D, fn: () => void) {
    c.save();
    c.beginPath();
    c.rect(this.ox, this.oy, this.mw, this.mh);
    c.clip();
    c.translate(this.ox, this.oy);
    c.scale(this.s, this.s);
    fn();
    c.restore();
  }

  private drawMapLayer(c: CanvasRenderingContext2D) {
    const s = this.s;
    const run = this.run;
    // Apprenti : les villes sont marquées d'un point
    if (this.dots.length) {
      c.fillStyle = PAPER_HI;
      c.strokeStyle = INK;
      c.lineWidth = 1.4;
      for (const [x, y] of this.dots) {
        const [px, py] = this.toScreen(x, y);
        c.beginPath();
        c.arc(px, py, 4, 0, TAU);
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
      if (kind === 'a') {
        this.inMap(c, () => {
          if (isWater(o.place.kind) && this.paths) c.clip(this.paths.water, 'evenodd');
          c.fillStyle = o.grade === 'miss' ? `rgba(176,42,24,${0.22 * pulse})` : `rgba(28,93,46,${0.2 * pulse})`;
          c.fill(this.featPath(o.place), 'evenodd');
          c.strokeStyle = o.grade === 'miss' ? RED : GREEN;
          c.lineWidth = 2.2 / s;
          c.stroke(this.featPath(o.place));
        });
      } else if (kind === 'l') {
        this.inMap(c, () => {
          c.strokeStyle = o.grade === 'miss' ? RED : GREEN;
          c.globalAlpha = 0.85;
          c.lineWidth = 4.5 / s;
          c.lineCap = 'round';
          c.lineJoin = 'round';
          c.stroke(this.featPath(o.place));
        });
      } else {
        const [px, py] = this.toScreen(o.nx, o.ny);
        c.strokeStyle = o.grade === 'miss' ? RED : GREEN;
        c.lineWidth = 3;
        c.beginPath();
        c.arc(px, py, 9 + 3 * pulse, 0, TAU);
        c.stroke();
        c.fillStyle = o.grade === 'miss' ? RED : GREEN;
        c.beginPath();
        c.arc(px, py, 4, 0, TAU);
        c.fill();
      }
      // le trait pointillé de l'appui jusqu'au lieu, avec la distance
      const last = this.splats[this.splats.length - 1];
      if (o.grade !== 'hit' && last && Number.isFinite(o.d)) {
        const [ax, ay] = this.toScreen(last.x, last.y);
        const [bx, by] = this.toScreen(o.nx, o.ny);
        if (Math.hypot(bx - ax, by - ay) > 14) {
          c.strokeStyle = o.grade === 'miss' ? RED : INK;
          c.lineWidth = 2;
          c.setLineDash([5, 5]);
          c.beginPath();
          c.moveTo(ax, ay);
          c.lineTo(bx, by);
          c.stroke();
          c.setLineDash([]);
          if (o.km > 0) this.tag(c, `${o.km} km`, (ax + bx) / 2, (ay + by) / 2 - 10, 13, o.grade === 'miss' ? RED : INK);
        }
      }
    }
    // noms des lieux trouvés sur cette carte (et celui de la correction)
    const names: Array<{ p: Tiered; col: string; big: boolean }> = [];
    if (run && this.mode !== 'demo') for (const p of run.found) if (!o || p !== o.place) names.push({ p, col: INK, big: false });
    if (o) names.push({ p: o.place, col: o.grade === 'miss' ? RED : GREEN, big: true });
    if (this.mode === 'demo') for (const d of this.demoLabels) names.push({ p: d.p, col: INK, big: false });
    for (const n of names) {
      const [x, y] = labelPoint(n.p);
      const [px, py] = this.toScreen(x, y);
      const isPoint = placeRings(n.p).kind === 'p';
      if (isPoint && !n.big) {
        c.fillStyle = RED;
        c.beginPath();
        c.arc(px, py, 3.2, 0, TAU);
        c.fill();
      }
      this.tag(c, n.p.name, px, isPoint ? py - 13 : py, (n.big ? 15 : 12) * this.wordScale, n.col);
    }
    // Apprenti : un cercle d'aide quand on hésite
    const tune = C_TUNE[this.diff];
    if (run && run.current && this.state === 'ask' && tune.hint !== null && (this.gt - run.shownAt) / 1000 > tune.hint) {
      const [x, y] = labelPoint(run.current);
      const [px, py] = this.toScreen(x, y);
      const r = Math.max(46, 130 * s);
      const k = Math.min(1, ((this.gt - run.shownAt) / 1000 - tune.hint) / 0.4);
      c.strokeStyle = `rgba(176,42,24,${0.75 * k})`;
      c.lineWidth = 2.5;
      c.setLineDash([8, 6]);
      c.lineDashOffset = -this.gt / 40;
      c.beginPath();
      c.arc(px + r * 0.25, py - r * 0.15, r, 0, TAU);
      c.stroke();
      c.setLineDash([]);
    }
  }

  /** Un nom écrit sur la carte, avec un halo de papier pour rester lisible. */
  private tag(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, col: string) {
    c.font = `700 ${Math.round(size)}px ${F_WORD}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const w = c.measureText(text).width;
    const tx = clamp(x, this.ox + w / 2 + 4, this.ox + this.mw - w / 2 - 4);
    const ty = clamp(y, this.oy + size, this.oy + this.mh - size);
    c.lineJoin = 'round';
    c.strokeStyle = 'rgba(250,245,232,.92)';
    c.lineWidth = 4;
    c.strokeText(text, tx, ty);
    c.fillStyle = col;
    c.fillText(text, tx, ty);
  }

  private drawEffects(c: CanvasRenderingContext2D) {
    if (this.drop) {
      // la goutte tombe (elle rétrécit vers la carte), puis s'écrase
      const k = Math.min(1, this.drop.t / 0.1);
      if (k < 1) {
        c.fillStyle = INK;
        c.globalAlpha = 0.8;
        c.beginPath();
        c.arc(this.drop.x, this.drop.y - (1 - k) * 26, 9 * (1.6 - 0.6 * k), 0, TAU);
        c.fill();
        c.globalAlpha = 1;
      }
    }
    for (const w of this.waves) {
      const k = w.t / w.max;
      c.strokeStyle = w.col;
      c.globalAlpha = 1 - k;
      c.lineWidth = 3 * (1 - k) + 1;
      c.beginPath();
      c.arc(w.x, w.y, 8 + k * 46, 0, TAU);
      c.stroke();
    }
    c.globalAlpha = 1;
    for (const p of this.parts) {
      c.globalAlpha = 1 - p.life / p.max;
      c.fillStyle = p.col;
      c.beginPath();
      c.arc(p.x, p.y, p.r, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;
    for (const p of this.pops) {
      if (p.t < 0) continue;
      const k = p.t / 1.1;
      c.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
      const pop = p.t < 0.12 ? 0.7 + (p.t / 0.12) * 0.45 : p.t < 0.22 ? 1.15 - ((p.t - 0.12) / 0.1) * 0.15 : 1;
      c.font = `${Math.round(p.size * pop * this.wordScale)}px ${F_DISP}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const y = p.y - (this.reduced ? 0 : p.t * 34);
      c.lineJoin = 'round';
      c.strokeStyle = PAPER_HI;
      c.lineWidth = 5;
      c.strokeText(p.text, p.x, y);
      c.fillStyle = p.col;
      c.fillText(p.text, p.x, y);
    }
    c.globalAlpha = 1;
  }

  private drawAim(c: CanvasRenderingContext2D) {
    if (this.mode !== 'play' || this.paused || (this.state !== 'ask' && this.state !== 'intro')) return;
    const [x, y] = this.toScreen(this.aimX, this.aimY);
    if (this.pressing) {
      // la loupe, au-dessus du doigt
      const R = 56;
      const lx = clamp(x, R + 4, this.W - R - 4);
      const ly = y - 96 < R + 4 ? y + 96 : y - 96;
      const z = 2.2;
      c.save();
      c.beginPath();
      c.arc(lx, ly, R, 0, TAU);
      c.clip();
      const dpr = this.dpr;
      c.drawImage(this.cache, (x - R / z) * dpr, (y - R / z) * dpr, ((2 * R) / z) * dpr, ((2 * R) / z) * dpr, lx - R, ly - R, 2 * R, 2 * R);
      c.restore();
      c.strokeStyle = INK;
      c.lineWidth = 3;
      c.beginPath();
      c.arc(lx, ly, R, 0, TAU);
      c.stroke();
      this.cross(c, lx, ly, 12);
      return;
    }
    if (!this.aimShown) return;
    this.cross(c, x, y, 13);
  }

  private cross(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
    c.strokeStyle = PAPER_HI;
    c.lineWidth = 5;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.stroke();
    c.strokeStyle = RED;
    c.lineWidth = 2.2;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.moveTo(x - r - 6, y);
    c.lineTo(x - 4, y);
    c.moveTo(x + 4, y);
    c.lineTo(x + r + 6, y);
    c.moveTo(x, y - r - 6);
    c.lineTo(x, y - 4);
    c.moveTo(x, y + 4);
    c.lineTo(x, y + r + 6);
    c.stroke();
  }

  private drawHud(c: CanvasRenderingContext2D) {
    const run = this.run;
    if (!run) return;
    const { W } = this;
    const ws = this.wordScale;
    // score et série, à gauche
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillStyle = INK;
    c.font = `${Math.round(24 * ws)}px ${F_DISP}`;
    const score = String(run.score).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    const sy = this.narrow ? 20 : 26;
    c.fillText(score, 12, sy);
    if (run.mult > 1) {
      const w = c.measureText(score).width;
      c.font = `${Math.round(18 * ws)}px ${F_DISP}`;
      c.fillStyle = RED;
      c.fillText(`×${run.mult}`, 20 + w, sy);
    }
    c.font = `${Math.round((this.narrow ? 12 : 13) * ws)}px ${F_WORD}`;
    c.fillStyle = 'rgba(27,25,21,.7)';
    c.fillText(`Carte ${run.wave} · ${Math.min(run.pos + (this.state === 'reveal' ? 0 : 1), run.queue.length)}/${run.queue.length}`, 12, this.narrow ? 41 : 50);
    // vies, à droite (le bouton pause est tout à droite)
    const lives = C_TUNE[this.diff].lives;
    c.font = `${Math.round(20 * ws)}px ${F_WORD}`;
    c.textAlign = 'right';
    for (let i = 0; i < lives; i++) {
      c.fillStyle = i < run.lives ? RED : 'rgba(27,25,21,.22)';
      c.fillText('♥', W - 62 - (lives - 1 - i) * 21 * ws, 28);
    }
    // la consigne : au centre (deux lignes sur un écran étroit)
    const cw = this.narrow ? W - 20 : Math.min(460, W - 2 * 190);
    const ch = this.narrow ? 52 : 60;
    const cx = W / 2 - cw / 2;
    const cy = this.narrow ? 58 : 7;
    c.fillStyle = INK;
    c.fillRect(cx + 3, cy + 3, cw, ch);
    c.fillStyle = PAPER_HI;
    c.fillRect(cx, cy, cw, ch);
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.strokeRect(cx, cy, cw, ch);
    const o = this.state === 'reveal' || this.state === 'end' ? this.outcome : null;
    const p = o ? o.place : run.current;
    c.textAlign = 'center';
    if (o) {
      const ok = o.grade !== 'miss';
      c.fillStyle = ok ? GREEN : RED;
      c.font = `${Math.round((this.narrow ? 19 : 22) * ws)}px ${F_DISP}`;
      const head = o.late ? 'Temps écoulé' : GRADE_TEXT[o.grade] + (ok ? ` +${o.points}` : '');
      c.fillText(head, W / 2, cy + ch * 0.36);
      c.font = `${Math.round(14 * ws)}px ${F_WORD}`;
      c.fillStyle = INK;
      const line = o.grade === 'hit' ? o.place.name : o.late || !o.dir ? `${o.place.name} était ici.` : `${o.place.name} : ${o.km} km plus vers ${o.dir}`;
      this.fitText(c, line, W / 2, cy + ch * 0.74, cw - 16);
    } else if (p) {
      c.fillStyle = RED;
      c.font = `${Math.round(12 * ws)}px ${F_DISP}`;
      c.fillText(KIND_LABEL[p.kind].toUpperCase(), W / 2, cy + 13);
      c.fillStyle = INK;
      c.font = `${Math.round((this.narrow ? 22 : 26) * ws)}px ${F_DISP}`;
      this.fitText(c, p.name, W / 2, cy + ch * 0.58, cw - 16);
      // le temps qui reste (ou, sans chrono, le bonus de vitesse qui s'éteint)
      const lim = run.limit;
      const el = this.state === 'ask' ? (this.gt - run.shownAt) / 1000 : 0;
      const k = clamp(1 - el / (lim ?? 10), 0, 1);
      c.fillStyle = lim === null ? 'rgba(27,25,21,.25)' : k < 0.3 && Math.floor(this.gt / 160) % 2 ? RED_HI : RED;
      c.fillRect(cx + 2, cy + ch - 7, (cw - 4) * k, 5);
    }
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
    const y = this.oy + this.mh / 2;
    const scale = this.reduced ? 1 : k < 0.15 ? 1.3 - (k / 0.15) * 0.3 : 1;
    c.save();
    c.globalAlpha = a;
    c.translate(this.W / 2, y);
    c.scale(scale, scale);
    c.rotate(-0.04);
    c.font = `${Math.round(44 * this.wordScale)}px ${F_DISP}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const w = c.measureText(b.text).width + 36;
    c.fillStyle = 'rgba(250,245,232,.94)';
    c.fillRect(-w / 2, -34, w, 60);
    c.strokeStyle = RED;
    c.lineWidth = 3;
    c.strokeRect(-w / 2, -34, w, 60);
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

