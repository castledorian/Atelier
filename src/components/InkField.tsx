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
      <g data-depth="6">
        <g transform="rotate(-5 260 190)">
          <rect x="96" y="40" width="330" height="300" rx="5" fill="rgba(20,43,80,.14)" transform="translate(8 12)" />
          <rect x="96" y="40" width="330" height="300" rx="5" fill="var(--dore)" transform="rotate(8 260 190)" />
          <rect x="96" y="40" width="330" height="300" rx="5" fill="var(--papier-clair)" stroke="rgba(20,43,80,.18)" />
          <rect x="96" y="40" width="330" height="300" rx="5" fill="url(#ac-regle)" />
          <path d="M138 40v300" stroke="#c43428" strokeOpacity=".5" strokeWidth="1.6" />
          {[78, 126, 174, 222, 270, 318].map(y => (
            <g key={y} transform={`translate(112 ${y})`}>
              <circle r="6" fill="var(--marine)" />
              <path d="M0 0C0 -15 -30 -13 -25 4" stroke="var(--encre-douce)" strokeWidth="5" fill="none" strokeLinecap="round" />
            </g>
          ))}
          <path d="M215 24l103 4 -4 35 -106 -5Z" fill="var(--dore)" opacity=".72" />
          <path d="M163 298q52 -20 98 -9t49 -5" fill="none" stroke="var(--encre-bleue)" strokeWidth="3" strokeLinecap="round" />
        </g>
      </g>
      <g data-depth="12">
        <path d={SPLAT} fill="var(--tache, var(--marine))" />
        <g transform="rotate(-6 260 178)">
          {[238, 277].map(x => (
            <g key={x}>
              <ellipse cx={x} cy="163" rx="12" ry="17" fill="white" />
              <circle cx={x-3} cy="166" r="7" fill="#142b50" />
              <circle cx={x} cy="163" r="2" fill="white" />
            </g>
          ))}
          <path d="M241 191q15 18 33 -2" stroke="white" strokeWidth="4" strokeLinecap="round" fill="none" />
        </g>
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
