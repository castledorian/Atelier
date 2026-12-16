import { useEffect, useRef } from 'react';
import { motionReduced } from '../game/motion';

/**
 * L'illustration du haut de l'accueil : une feuille réglée, une grande tache d'encre et quelques gouttes.
 * Quand la souris passe, les plans se décalent un peu (parallaxe) et les gouttes proches s'écartent en s'étirant.
 * Rien de tout cela sur écran tactile ni quand la réduction des animations est demandée : l'image reste fixe, complète.
 */

const TAU = Math.PI * 2;

/** Contour d'une tache à pointes (déterministe : le même dessin à chaque affichage). */
function splat(cx: number, cy: number, r: number): string {
  const spikes = [0.3, 0.95, 1.6, 2.2, 2.9, 3.6, 4.2, 4.9, 5.6];
  const pts: string[] = [];
  const n = 200;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    let rr = r * (1 + 0.12 * Math.sin(3 * a + 1) + 0.07 * Math.sin(5 * a + 2) + 0.04 * Math.sin(8 * a));
    spikes.forEach((s, k) => {
      let d = Math.abs(a - s);
      if (d > Math.PI) d = TAU - d;
      rr += r * (0.34 + 0.12 * ((k * 5) % 4)) * Math.exp(-((d / 0.085) ** 2));
    });
    pts.push(`${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`);
  }
  return `M${pts.join('L')}Z`;
}

const SPLAT = splat(262, 176, 62);
const DROP = 'M0-14C0-14-9-2-9 5a9 9 0 0 0 18 0C9-2 0-14 0-14Z';

/** Les gouttes qui réagissent à la souris : position (unités du dessin), taille. */
const DROPS = [
  { x: 120, y: 92, k: 1.5 },
  { x: 410, y: 70, k: 1.15 },
  { x: 438, y: 250, k: 1.7 },
  { x: 150, y: 290, k: 1.05 },
  { x: 330, y: 318, k: 0.8 },
  { x: 74, y: 190, k: 0.7 },
] as const;

export default function InkField() {
  const root = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = root.current;
    if (!svg) return;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const calm = !motionReduced();
    if (!fine || !calm) return;

    const layers = Array.from(svg.querySelectorAll<SVGGElement>('[data-depth]'));
    const drops = Array.from(svg.querySelectorAll<SVGGElement>('[data-drop]'));
    const cur = { px: 0, py: 0 };
    const aim = { px: 0, py: 0 };
    const state = drops.map(() => ({ x: 0, y: 0, s: 0, a: 0, tx: 0, ty: 0, ts: 0, ta: 0 }));
    let raf = 0;
    let mouse: { x: number; y: number } | null = null;

    const aimAt = () => {
      const r = svg.getBoundingClientRect();
      if (!mouse || r.width === 0) {
        aim.px = aim.py = 0;
        state.forEach((d) => (d.tx = d.ty = d.ts = 0));
        return;
      }
      const nx = Math.max(-1.4, Math.min(1.4, ((mouse.x - r.left) / r.width - 0.5) * 2));
      const ny = Math.max(-1.4, Math.min(1.4, ((mouse.y - r.top) / r.height - 0.5) * 2));
      aim.px = nx;
      aim.py = ny;
      const sx = ((mouse.x - r.left) / r.width) * 520;
      const sy = ((mouse.y - r.top) / r.height) * 380;
      drops.forEach((_, i) => {
        const b = DROPS[i];
        const dx = b.x - sx;
        const dy = b.y - sy;
        const dist = Math.hypot(dx, dy) || 1;
        const reach = 150;
        const f = dist < reach ? (1 - dist / reach) ** 2 : 0;
        const d = state[i];
        d.tx = (dx / dist) * 26 * f;
        d.ty = (dy / dist) * 26 * f;
        d.ts = f;
        d.ta = (Math.atan2(dy, dx) * 180) / Math.PI;
      });
    };

    const frame = () => {
      let moving = false;
      cur.px += (aim.px - cur.px) * 0.12;
      cur.py += (aim.py - cur.py) * 0.12;
      if (Math.abs(aim.px - cur.px) > 0.002 || Math.abs(aim.py - cur.py) > 0.002) moving = true;
      layers.forEach((g) => {
        const depth = Number(g.dataset.depth);
        g.style.transform = `translate3d(${(cur.px * depth).toFixed(2)}px, ${(cur.py * depth).toFixed(2)}px, 0)`;
      });
      drops.forEach((g, i) => {
        const d = state[i];
        d.x += (d.tx - d.x) * 0.16;
        d.y += (d.ty - d.y) * 0.16;
        d.s += (d.ts - d.s) * 0.16;
        d.a = d.ta;
        if (Math.abs(d.tx - d.x) > 0.01 || Math.abs(d.ty - d.y) > 0.01 || Math.abs(d.ts - d.s) > 0.002) moving = true;
        // la goutte s'étire dans le sens où elle est repoussée, comme tirée par le curseur
        g.style.transform = `translate(${d.x.toFixed(2)}px, ${d.y.toFixed(2)}px) rotate(${d.a.toFixed(1)}deg) scale(${(1 + 0.55 * d.s).toFixed(3)}, ${(1 - 0.28 * d.s).toFixed(3)}) rotate(${(-d.a).toFixed(1)}deg)`;
      });
      raf = moving ? requestAnimationFrame(frame) : 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      mouse = { x: e.clientX, y: e.clientY };
      aimAt();
      kick();
    };
    const onLeave = () => {
      mouse = null;
      aimAt();
      kick();
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <svg ref={root} className="ac-encre" viewBox="0 0 520 380" aria-hidden="true" focusable="false">
      <defs>
        <pattern id="ac-regle" width="520" height="22" patternUnits="userSpaceOnUse">
          <path d="M0 21.5h520" stroke="#4668be" strokeOpacity=".22" strokeWidth="1" />
        </pattern>
      </defs>
      <g data-depth="3">
        {/* pile de livres, derrière la feuille */}
        <g transform="translate(384 250)">
          <rect x="0" y="52" width="128" height="22" rx="4" fill="#1f3a68" stroke="var(--marine)" strokeWidth="2.5" />
          <rect x="10" y="30" width="112" height="22" rx="4" fill="#2c5aa0" stroke="var(--marine)" strokeWidth="2.5" />
          <rect x="4" y="8" width="104" height="22" rx="4" fill="var(--dore)" stroke="var(--marine)" strokeWidth="2.5" />
          <path d="M16 63h24M26 41h30M18 19h22" stroke="#f7f3ec" strokeWidth="3" strokeLinecap="round" opacity=".75" />
        </g>
        {/* pot à crayons */}
        <g transform="translate(398 36)">
          <path d="M24 8l5 70M40 0l1 78M58 10l-6 68" stroke="var(--marine)" strokeWidth="9" strokeLinecap="round" />
          <path d="M24 8l5 70" stroke="#e0a526" strokeWidth="5" strokeLinecap="round" />
          <path d="M40 0l1 78" stroke="#c4452d" strokeWidth="5" strokeLinecap="round" />
          <path d="M58 10l-6 68" stroke="#4f9bb0" strokeWidth="5" strokeLinecap="round" />
          <path d="M14 66h56l-6 58a6 6 0 0 1-6 5H26a6 6 0 0 1-6-5Z" fill="var(--papier-clair)" stroke="var(--marine)" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M18 88h50" stroke="var(--dore)" strokeWidth="5" />
        </g>
      </g>
      <g data-depth="6">
        <g transform="rotate(-5 260 190)">
          <rect x="96" y="40" width="330" height="300" rx="5" fill="rgba(20,43,80,.14)" transform="translate(8 12)" />
          <rect x="96" y="40" width="330" height="300" rx="5" fill="var(--papier-clair)" stroke="rgba(20,43,80,.18)" />
          <rect x="96" y="40" width="330" height="300" rx="5" fill="url(#ac-regle)" />
          <path d="M138 40v300" stroke="#c43428" strokeOpacity=".5" strokeWidth="1.6" />
        </g>
      </g>
      <g data-depth="12">
        <path d={SPLAT} fill="var(--tache, var(--marine))" />
        <circle cx="236" cy="150" r="6" fill="#fff" opacity=".12" />
      </g>
      <g data-depth="20">
        <g transform="rotate(32 410 300)">
          <rect x="344" y="294" width="132" height="14" rx="2" fill="var(--dore)" stroke="var(--marine)" strokeWidth="2.5" />
          <path d="M344 294l-22 7 22 7Z" fill="var(--papier-clair)" stroke="var(--marine)" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M330 298l-8 3 8 3Z" fill="var(--marine)" />
        </g>
      </g>
      {DROPS.map((d) => (
        <g key={`${d.x}-${d.y}`} transform={`translate(${d.x} ${d.y}) scale(${d.k})`}>
          <g data-drop="" className="ac-goutte-encre">
            <path d={DROP} fill="var(--tache, var(--marine))" />
          </g>
        </g>
      ))}
    </svg>
  );
}
