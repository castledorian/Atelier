import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Monster } from './Monster';
import { GoutteArt } from './GoutteArt';
import type { Fighter } from './CaveParts';
import { defaultLook, stageOf } from '../game/goutte/rules';
import { sizeOf } from '../game/boss/forms';
import { ringLayout } from '../game/boss/ring';
import { Sfx } from '../game/audio';
import { buildFight, stateAt } from '../game/boss/fight';

/**
 * Le grand combat de fin d'année : la classe attaque la créature d'encre. Avec un compte, chaque élève combat avec sa goutte
 * guerrière (`fighters`) ; sinon, avec les prénoms saisis sur l'appareil.
 * Mise en scène : la créature au centre, sans cadre, la classe en cercle autour d'elle ; le prénom de chacun est écrit au-dessus de son personnage.
 * Celui qui frappe s'avance, un trait d'encre file vers la créature, qui encaisse (voir `game/boss/ring.ts` pour la disposition).
 * La scène suit le scénario écrit dans `src/game/boss/fight.ts` ; elle ne fait que l'afficher.
 * Accessibilité : le récit est annoncé (aria-live), un bouton « Passer » saute à la fin,
 * et tout fonctionne sans animation si l'appareil demande à les réduire.
 */
export default function BossFight({
  names,
  fighters = [],
  form,
  grow = 0,
  power,
  sound,
  onDone,
}: {
  names: string[];
  fighters?: Fighter[];
  /** forme du monstre (0 à 9) */
  form: number;
  grow?: number;
  power: number;
  sound: boolean;
  onDone: () => void;
}) {
  /** la classe sur scène : chacun avec sa goutte (celle de son compte, ou une goutte simple quand on joue avec des prénoms saisis) */
  const crew = useMemo<Fighter[]>(
    () => (fighters.length ? fighters : (names.length ? names : ['La classe']).map((name, i) => ({ name, look: defaultLook(i), level: 3, me: false }))),
    [fighters, names],
  );
  const roster = useMemo(() => crew.map((f) => f.name), [crew]);
  const fight = useMemo(() => buildFight(roster, form, power), [roster, form, power]);
  const [ms, setMs] = useState(0);
  const [hit, setHit] = useState<number | null>(null);
  const [tick, setTick] = useState(0);
  const [all, setAll] = useState(false);
  const [shake, setShake] = useState(false);
  const [done, setDone] = useState(false);
  const [shots, setShots] = useState<Array<{ id: number; from: number }>>([]);
  const played = useRef(-1);
  const shotId = useRef(0);
  const sfx = useMemo(() => new Sfx(), []);
  const stage = useRef<HTMLDivElement>(null);
  const crewRef = useRef<HTMLUListElement>(null);
  const [box, setBox] = useState({ w: 900, h: 520 });

  // La scène se mesure : la disposition suit sa taille (téléphone, tablette, tableau)
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => setBox({ w: Math.max(200, el.clientWidth), h: Math.max(240, el.clientHeight) });
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    sfx.enabled = sound;
    if (sound) sfx.unlock();
  }, [sfx, sound]);

  // Horloge du combat : un seul fil, l'écran lit le scénario à l'instant voulu
  useEffect(() => {
    if (done) return;
    let raf = 0;
    const t0 = performance.now();
    const loop = (now: number) => {
      const at = now - t0;
      setMs(at);
      if (at >= fight.total) {
        setDone(true);
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [fight, done]);

  const view = stateAt(fight, done ? fight.total : ms);

  const launch = (from: number[]) => {
    const fresh = from.map((f) => ({ id: ++shotId.current, from: f }));
    setShots((s) => [...s.slice(-60), ...fresh]);
    window.setTimeout(() => setShots((s) => s.filter((x) => !fresh.some((f) => f.id === x.id))), 700);
  };

  // Sons, frappes et secousses : joués une seule fois, au passage de chaque temps fort
  useEffect(() => {
    if (view.index <= played.current) return;
    for (let i = played.current + 1; i <= view.index; i++) {
      const b = fight.beats[i];
      if (b.sound) sfx.play(b.sound);
      setHit(b.strike ?? null);
      if (b.strike !== undefined) {
        setTick((t) => t + 1);
        launch([b.strike]);
      }
      if (b.all) {
        setAll(true);
        setTick((t) => t + 1);
        launch(crew.map((_, k) => k));
      }
      if (b.shake) {
        setShake(true);
        window.setTimeout(() => setShake(false), 420);
      }
    }
    played.current = view.index;
  }, [view.index, fight, sfx, crew]);

  const skip = () => {
    played.current = fight.beats.length - 1;
    setAll(true);
    setHit(null);
    setDone(true);
  };

  const over = done || view.hp <= 0;
  const low = view.classHp <= 20;
  // la créature : sa boîte est carrée ; ce qu'on voit en est une part (selon sa forme). La classe se place autour de ce qu'on voit.
  const sc = sizeOf(form, grow);
  const visible = Math.max(96, Math.min(box.w * 0.46, box.h * 0.72) * sc);
  const ring = useMemo(() => ringLayout(box.w, box.h, crew.length, Math.max(...roster.map((n) => n.length)), visible), [box, crew.length, roster, visible]);
  const bossSize = visible / sc;
  useLayoutEffect(() => {
    crewRef.current?.querySelectorAll<HTMLElement>('.bf-fighter').forEach((li) => {
      const svg = li.querySelector('svg');
      const body = svg?.querySelector('.gt-bob');
      if (!svg || !body) return;
      const a = svg.getBoundingClientRect();
      const b = body.getBoundingClientRect();
      if (a.height > 0) li.style.setProperty('--head', `${Math.max(0, Math.min(90, ((b.top - a.top) / a.height) * 100)).toFixed(1)}%`);
    });
  }, [crew, ring.spots.length]);

  const bossTop = ring.bossY + visible * 0.5 - bossSize * 0.98;

  return (
    <div className={`bf${shake ? ' bf-shake' : ''}`} data-low={low ? 'yes' : 'no'}>
      <div className="bf-stage" ref={stage} data-low={low ? 'yes' : 'no'}>
        <span className="bf-sol" aria-hidden="true" style={{ left: ring.cx, top: ring.bossY + visible * 0.42, width: visible * 1.9, height: visible * 0.62 }} />
        <div
          className="bf-boss"
          data-dead={over ? 'yes' : 'no'}
          data-hit={tick % 2}
          style={{ left: ring.cx, top: bossTop, width: bossSize, zIndex: Math.round(ring.bossY * 10 + visible * 1.2) }}
        >
          <Monster form={form} grow={grow} mood={view.mood} />
        </div>
        {tick > 0 && !over && <i key={tick} className="bf-impact" aria-hidden="true" style={{ left: ring.cx, top: ring.bossY, width: visible * 0.5 }} />}
        <ul className="bf-crew" ref={crewRef} aria-hidden="true" style={{ ['--bf-font' as string]: `${ring.font}px` }}>
          {crew.map((f, i) => {
            const p = ring.spots[i];
            if (!p) return null;
            const strikes = hit === i && !over;
            // celui qui frappe s'avance d'un tiers du chemin vers la créature
            const x = strikes ? p.x + (ring.cx - p.x) * 0.3 : p.x;
            const y = strikes ? p.y + (ring.bossY + visible * 0.2 - p.y) * 0.3 : p.y;
            return (
              <li
                key={`${f.name}-${i}`}
                className={`bf-fighter${f.me ? ' is-me' : ''}${strikes ? ' bf-hit' : ''}${all && !over ? ' bf-all' : ''}${over ? ' bf-win' : ''}`}
                style={{ left: x, top: y, width: p.size, zIndex: strikes ? 99999 : p.z, ['--i' as string]: i }}
              >
                <span className="bf-who">{f.name}</span>
                <GoutteArt look={f.look} stage={stageOf(f.level)} mood={strikes || all || over ? 'cheer' : 'happy'} />
              </li>
            );
          })}
        </ul>
        {shots.map((sh) => {
          const p = ring.spots[sh.from];
          if (!p) return null;
          return (
            <i
              key={sh.id}
              className="bf-shot"
              aria-hidden="true"
              style={{
                ['--sx' as string]: `${p.x}px`,
                ['--sy' as string]: `${p.y - p.size * 0.55}px`,
                ['--ex' as string]: `${ring.cx}px`,
                ['--ey' as string]: `${ring.bossY}px`,
              }}
            />
          );
        })}
      </div>

      <div className="bf-bars">
        <p className="bf-bar" data-kind="ink">
          <span className="bf-bar-label">{fight.name}</span>
          <span className="bf-bar-track">
            <i style={{ width: `${Math.max(0, view.hp)}%` }} />
          </span>
          <span className="bf-bar-val">{Math.max(0, Math.round(view.hp))}&nbsp;%</span>
        </p>
        <p className="bf-bar" data-kind="class" data-low={low ? 'yes' : 'no'}>
          <span className="bf-bar-label">La classe</span>
          <span className="bf-bar-track">
            <i style={{ width: `${Math.max(0, view.classHp)}%` }} />
          </span>
          <span className="bf-bar-val">{Math.max(0, Math.round(view.classHp))}&nbsp;%</span>
        </p>
      </div>

      <p className="bf-text" role="status" aria-live="polite">
        {view.text}
      </p>

      <div className="bf-foot">
        {done ? (
          <button type="button" className="btn btn-primary" autoFocus onClick={onDone}>
            Continuer
          </button>
        ) : (
          <button type="button" className="btn btn-ghost" onClick={skip}>
            Passer l’animation
          </button>
        )}
      </div>
    </div>
  );
}
