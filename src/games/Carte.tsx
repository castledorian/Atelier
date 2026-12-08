import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { BackButton, useFitRows } from '../components/BackButton';
import { ConfirmButton } from '../components/ConfirmButton';
import { Dialog } from '../components/Dialog';
import { GameProgress } from '../components/GameProgress';
import { SettingsRow, StampTitle } from '../components/MenuParts';
import { Sfx } from '../game/audio';
import { feedBoss } from '../game/boss/state';
import { CarteGame } from '../game/carte/engine';
import { SCENES } from '../game/carte/geo';
import type { SceneId } from '../game/carte/geo';
import { KIND_LABEL, SCENE_INFO, scenesFor } from '../game/carte/places';
import { C_DIFFS, cBoard } from '../game/carte/rules';
import type { CarteResult } from '../game/carte/rules';
import { noteCarteReview } from '../game/carte/review';
import { addCScore, bestC, clearCScores, loadCPrefs, loadCScores, saveCPrefs } from '../game/carte/scores';
import type { CScore } from '../game/carte/scores';
import { effectiveGrade, gradeLabel, levelOf } from '../game/grade';
import { newRunId } from '../game/history';
import { addLog } from '../game/progress';
import type { Diff } from '../game/scoring';
import { loadSettings, saveSettings } from '../game/storage';
import type { Settings } from '../game/storage';
import { dropCave } from '../server/student';
import type { SessionInfo, StudentAccount } from '../server/types';

/**
 * « Le cartographe » — jeu de géographie : un lieu est demandé, on pose une goutte d'encre sur la carte muette.
 * Plus on est près et rapide, plus on gagne ; un raté coûte une vie et montre le bon endroit (distance et direction).
 * Le dessin et les commandes sont dans src/game/carte/engine.ts, les règles dans rules.ts (testées).
 * Les scores et « Mes progrès » restent sur l'appareil (aucun envoi au serveur pour l'instant).
 */

interface Props {
  account: StudentAccount | null;
  onHome: () => void;
  onSessionLost?: () => void;
  session?: SessionInfo | null;
  onSessions?: () => void;
}

type Phase = 'menu' | 'play' | 'pause' | 'over';
type MenuView = 'main' | 'howto' | 'scores' | 'progress' | 'settings';
interface Run {
  r: CarteResult;
  id: string;
  rank: number;
  record: boolean;
}

const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const NEXT_DIFF: Record<Diff, Diff | null> = { apprenti: 'standard', standard: 'expert', expert: null };

function ScoreTable({ scores, limit, highlightId }: { scores: CScore[]; limit: number; highlightId?: string }) {
  if (scores.length === 0) return <p className="text-[15px] leading-snug text-ink/75">Aucun score pour l’instant : la première ligne est à toi.</p>;
  const rows = scores.map((s, i) => ({ s, rank: i + 1 }));
  const mine = highlightId ? rows.findIndex((r) => r.s.id === highlightId) : -1;
  const shown = mine >= limit ? [...rows.slice(0, limit - 1), rows[mine]] : rows.slice(0, limit);
  return (
    <table className="scores">
      <caption className="sr-only">Meilleurs scores sur cet appareil</caption>
      <thead>
        <tr>
          <th scope="col">#</th>
          <th scope="col">Prénom</th>
          <th scope="col" className="num">
            Score
          </th>
          <th scope="col" className="num">
            Cartes
          </th>
        </tr>
      </thead>
      <tbody>
        {shown.map(({ s, rank }) => (
          <tr key={s.id} className={s.id === highlightId ? 'me' : undefined}>
            <td>{rank}.</td>
            <td>{s.name}</td>
            <td className="num font-bold">{fmt(s.score)}</td>
            <td className="num">{s.waves}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function Carte({ account, onHome }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<CarteGame | null>(null);
  const [sfx] = useState(() => new Sfx());
  const [phase, setPhase] = useState<Phase>('menu');
  const [view, setView] = useState<MenuView>('main');
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const grade = levelOf(effectiveGrade(account?.student.id ?? null));
  const scenes = scenesFor(grade);
  const [prefs] = useState(loadCPrefs);
  const [scene, setScene] = useState<SceneId>(() => (scenes.includes(prefs.scene) ? prefs.scene : scenes[0]));
  const [diff, setDiff] = useState<Diff>(prefs.diff);
  const [run, setRun] = useState<Run | null>(null);
  const [say, setSay] = useState('');
  const [tab, setTab] = useState<'bilan' | 'classement'>('bilan');
  const [, setTick] = useState(0);
  const rows = useFitRows(430, 30, 3, 8);
  // un clavier est probablement là si l'écran a une souris (sinon, inutile d'afficher les raccourcis)
  const [keyboard] = useState(() => {
    try {
      return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    } catch {
      return true;
    }
  });
  const live = useRef({ phase, scene, diff, settings, overAt: 0 });
  live.current.phase = phase;
  live.current.scene = scene;
  live.current.diff = diff;
  live.current.settings = settings;
  const accountRef = useRef(account);
  accountRef.current = account;

  // ───────────── Fin de partie ─────────────
  const onOver = useRef<(r: CarteResult) => void>(() => {});
  onOver.current = (r) => {
    const acct = accountRef.current;
    const name = (acct ? acct.student.name.slice(0, 12).toUpperCase() : live.current.settings.name) || 'ANONYME';
    const id = newRunId();
    const board = cBoard(r.scene, r.grade, r.diff);
    const before = loadCScores(board);
    const record = r.score > 0 && (before.length === 0 || r.score > before[0].score);
    const rank = r.score > 0 ? addCScore(board, { id, name, score: r.score, waves: r.waves, date: Date.now() }).rank : -1;
    noteCarteReview(r.missedIds, r.foundIds);
    if (r.correct + r.wrong > 0) {
      addLog('carte', { t: Date.now(), ok: r.correct, err: r.wrong, score: r.score, board });
      feedBoss(r.correct, r.wrong);
      if (acct) void dropCave(acct.student.id, acct.token, id, r.wrong, r.correct);
    }
    live.current.overAt = performance.now();
    setTab('bilan');
    setRun({ r, id, rank, record });
    setPhase('over');
  };

  // ───────────── Moteur ─────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = new CarteGame(canvas, sfx, { onOver: (r) => onOver.current(r), onAnnounce: setSay });
    gameRef.current = game;
    game.startDemo(live.current.scene, grade);
    try {
      if (localStorage.getItem('atelier.debug')) (window as unknown as { __carte?: CarteGame }).__carte = game;
    } catch {
      /* ignoré */
    }
    return () => {
      game.destroy();
      gameRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sfx]);

  useEffect(() => {
    saveSettings(settings);
    sfx.enabled = settings.sound;
    gameRef.current?.setOptions({ shake: settings.shake, wordScale: settings.textSize === 'xlarge' ? 1.3 : settings.textSize === 'large' ? 1.15 : 1 });
    document.documentElement.dataset.text = settings.textSize;
    document.documentElement.dataset.comfort = settings.comfort ? 'on' : 'off';
  }, [settings, sfx]);

  const change = useCallback(
    (patch: Partial<Settings>) => {
      if (patch.sound) sfx.unlock();
      setSettings((s) => ({ ...s, ...patch }));
    },
    [sfx],
  );

  const pickScene = (s: SceneId) => {
    setScene(s);
    if (live.current.phase === 'menu') gameRef.current?.startDemo(s, grade);
  };

  const begin = useCallback(
    (s: SceneId, d: Diff) => {
      sfx.unlock();
      (document.activeElement as HTMLElement | null)?.blur?.();
      saveCPrefs(s, d);
      setScene(s);
      setDiff(d);
      gameRef.current?.start(s, grade, d);
      setRun(null);
      setSay('');
      setPhase('play');
    },
    [sfx, grade],
  );

  const pause = useCallback(() => {
    if (live.current.phase !== 'play') return;
    gameRef.current?.setPaused(true);
    setPhase('pause');
  }, []);

  const resume = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    gameRef.current?.setPaused(false);
    setPhase('play');
  }, []);

  const toMenu = useCallback(() => {
    gameRef.current?.setPaused(false);
    gameRef.current?.startDemo(live.current.scene, grade);
    setView('main');
    setPhase('menu');
  }, [grade]);

  // Clavier : flèches = viseur (Maj pour viser finement), Entrée ou Espace = poser l'encre, Échap ou P = pause,
  // en fin de partie Entrée, Espace ou R = rejouer tout de suite.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const game = gameRef.current;
      if (!game || e.ctrlKey || e.metaKey || e.altKey) return;
      const p = live.current.phase;
      const target = e.target as HTMLElement | null;
      const interactive = !!target?.closest?.('button, input, a, select, textarea');
      if (p === 'play') {
        if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
          e.preventDefault();
          pause();
        } else if (!e.repeat || e.key.startsWith('Arrow')) {
          if (game.keyDown(e.key, e.shiftKey)) e.preventDefault();
        }
      } else if (p === 'pause') {
        if (e.key === 'Escape' || e.key === 'p' || e.key === 'P' || (e.key === 'Enter' && !interactive)) {
          e.preventDefault();
          resume();
        }
      } else if (p === 'menu') {
        if (e.key === 'Enter' && !interactive) {
          e.preventDefault();
          begin(live.current.scene, live.current.diff);
        }
      } else if (p === 'over') {
        const again = e.key === 'r' || e.key === 'R' || ((e.key === 'Enter' || e.key === ' ') && !interactive);
        if (again && performance.now() - live.current.overAt > 550) {
          e.preventDefault();
          begin(live.current.scene, live.current.diff);
        }
      }
    };
    const onUp = (e: KeyboardEvent) => gameRef.current?.keyUp(e.key);
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onUp);
    };
  }, [pause, resume, begin]);

  // Pause automatique quand la fenêtre perd le focus
  useEffect(() => {
    const onHide = () => {
      if (document.hidden) pause();
    };
    window.addEventListener('blur', pause);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.removeEventListener('blur', pause);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [pause]);

  const pos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };
  const touchy = (e: React.PointerEvent) => e.pointerType !== 'mouse';
  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (live.current.phase !== 'play') return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* ignoré */
    }
    const [x, y] = pos(e);
    gameRef.current?.pointerDown(x, y, touchy(e), e.pointerId, e.button);
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pos(e);
    gameRef.current?.pointerMove(x, y, touchy(e), e.pointerId);
  };
  const onUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pos(e);
    gameRef.current?.pointerUp(x, y, touchy(e), e.pointerId);
  };

  const status = phase === 'pause' ? 'Jeu en pause' : phase === 'over' && run ? `Partie terminée. Score ${run.r.score}.` : phase === 'play' ? say : '';

  // ───────────── Menu ─────────────
  let menu: ReactNode = null;
  if (phase === 'menu' && view !== 'main') {
    const body: ReactNode =
      view === 'howto' ? (
        <ul className="howto-list">
          <li className="howto">
            <kbd className="kbd">◎</kbd>
            <span>Un lieu s’affiche en haut. Touche la carte à cet endroit : une goutte d’encre tombe.</span>
          </li>
          <li className="howto">
            <kbd className="kbd">⚡</kbd>
            <span>Plus tu es près et rapide, plus tu gagnes. Trois bonnes réponses d’affilée font monter la série (×2, ×3…).</span>
          </li>
          <li className="howto">
            <kbd className="kbd">♥</kbd>
            <span>Trop loin, ou le temps est écoulé : tu perds une vie, et la carte te montre où était le lieu. Il reviendra plus tard.</span>
          </li>
          <li className="howto">
            <kbd className="kbd">▦</kbd>
            <span>Chaque carte complète sans erreur rapporte un bonus. La suivante va plus vite et demande des lieux nouveaux.</span>
          </li>
          <li className="howto howto-opt">
            <kbd className="kbd">← →</kbd>
            <span>Au clavier&nbsp;: les flèches déplacent le viseur (Maj pour viser finement), Entrée ou Espace pose l’encre, + et − agrandissent la carte, Échap met en pause.</span>
          </li>
          <li className="howto howto-opt">
            <kbd className="kbd">☝</kbd>
            <span>À la souris&nbsp;: la molette agrandit, le clic droit déplace la carte. Sur tablette&nbsp;: garde le doigt appuyé, une loupe apparaît ; lâche pour poser l’encre. Pince avec deux doigts (ou touche +) pour agrandir la carte.</span>
          </li>
        </ul>
      ) : view === 'scores' ? (
        <>
          <p className="subhead">
            {SCENE_INFO[scene].label} · {gradeLabel(grade)} · {C_DIFFS.find((d) => d.id === diff)?.label}
          </p>
          <div className="seg mt-1" role="radiogroup" aria-label="Carte">
            {scenes.map((s) => (
              <button key={s} type="button" role="radio" aria-checked={scene === s} className="seg-b" onClick={() => pickScene(s)}>
                {SCENE_INFO[s].label}
              </button>
            ))}
          </div>
          <div className="mt-2">
            <ScoreTable scores={loadCScores(cBoard(scene, grade, diff))} limit={8} />
          </div>
          <ConfirmButton
            className="btn btn-ghost mt-3"
            confirm="Sûr ?"
            onConfirm={() => {
              clearCScores();
              setTick((t) => t + 1);
            }}
          >
            Effacer les scores
          </ConfirmButton>
        </>
      ) : view === 'progress' ? (
        <GameProgress game="carte" />
      ) : (
        <SettingsRow settings={settings} onChange={change} shake />
      );
    menu = (
      <div className="overlay">
        <section className="card card-game w-full max-w-[600px]" aria-labelledby="sub-title">
          <div className="card-top">
            <BackButton label="Retour" onClick={() => setView('main')} autoFocus />
          </div>
          <h2 id="sub-title" className="title-sm">
            {view === 'howto' ? 'Comment jouer' : view === 'scores' ? 'Scores' : view === 'progress' ? 'Mes progrès' : 'Réglages'}
          </h2>
          <div className="rule" aria-hidden="true" />
          <div className="sub-body">{body}</div>
        </section>
      </div>
    );
  } else if (phase === 'menu') {
    menu = (
      <div className="overlay">
        <section className="card card-game card-menu card-compact w-full max-w-[600px]" aria-labelledby="game-title">
          <div className="menu-a">
            <div className="card-top">
              <BackButton onClick={onHome} />
            </div>
            <p className="eyebrow">Géographie · {gradeLabel(grade)}</p>
            <StampTitle id="game-title" beta label="Le cartographe" lines={[{ text: 'CARTOGRAPHE' }]} />
            <div className="rule" aria-hidden="true" />
            <p className="tagline menu-opt">Une goutte d’encre, un lieu&nbsp;: vise juste, et vite&nbsp;!</p>
            <div className="tools" data-n="4" role="group" aria-label="Plus d’options">
              <button type="button" className="tool" onClick={() => setView('howto')}>
                <span aria-hidden="true">?</span> Comment jouer
              </button>
              <button type="button" className="tool" onClick={() => setView('scores')}>
                <span aria-hidden="true">★</span> Scores
              </button>
              <button type="button" className="tool" onClick={() => setView('progress')}>
                <span aria-hidden="true">↗</span> Mes progrès
              </button>
              <button type="button" className="tool" onClick={() => setView('settings')}>
                <span aria-hidden="true">⚙</span> Réglages
              </button>
            </div>
          </div>
          <div className="menu-b">
            <h2 className="subhead mt-[var(--sp)]">Ta difficulté</h2>
            <div className="seg mt-1" role="radiogroup" aria-label="Difficulté">
              {C_DIFFS.map((d) => (
                <button key={d.id} type="button" role="radio" aria-checked={diff === d.id} className="seg-b" onClick={() => setDiff(d.id)}>
                  {d.label}
                </button>
              ))}
            </div>
            <p className="menu-hint mt-1 text-[14px] leading-snug text-ink/75">{C_DIFFS.find((d) => d.id === diff)?.hint}</p>
            <h2 className="subhead mt-[var(--sp)]">Choisis ta carte</h2>
            <div className="games games-levels" data-n={scenes.length}>
              {scenes.map((s) => {
                const b = bestC(s, grade, diff);
                return (
                  <button key={s} type="button" className="gcard" autoFocus={s === scene} onFocus={() => pickScene(s)} onPointerEnter={() => pickScene(s)} onClick={() => begin(s, diff)}>
                    <span className="gcard-name">{SCENE_INFO[s].label}</span>
                    <span className="gcard-text">{SCENE_INFO[s].hint}</span>
                    <span className="gcard-go">{b ? `★ ${fmt(b)}` : 'Jouer →'}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    );
  }

  // ───────────── Fin ─────────────
  let over: ReactNode = null;
  if (phase === 'over' && run) {
    const r = run.r;
    const nextDiff = r.waves >= 2 ? NEXT_DIFF[r.diff] : null;
    const total = r.correct + r.wrong;
    over = (
      <div className="overlay">
        <Dialog className="card card-game card-cover w-full max-w-[600px]" labelledBy="over-title">
          <div className="card-top">
            <BackButton onClick={onHome} />
            <span className="subhead">
              {SCENE_INFO[r.scene].label} · {C_DIFFS.find((d) => d.id === r.diff)?.label}
            </span>
          </div>
          <h2 id="over-title" className="title-sm">
            {run.record ? 'Nouveau record\u00a0!' : r.waves >= 3 ? 'Quel cartographe\u00a0!' : 'Plus de vies, bien joué\u00a0!'}
          </h2>
          <div className="rule" aria-hidden="true" />
          <div className="seg mt-2" role="tablist" aria-label="Affichage">
            <button type="button" role="tab" aria-selected={tab === 'bilan'} className="seg-b" onClick={() => setTab('bilan')}>
              Bilan
            </button>
            <button type="button" role="tab" aria-selected={tab === 'classement'} className="seg-b" onClick={() => setTab('classement')}>
              Classement
            </button>
          </div>
          {tab === 'bilan' ? (
            <>
              <div className="mt-2 flex items-end gap-3">
                <div className="score-big" aria-label={`Score : ${r.score}`}>
                  {fmt(r.score)}
                </div>
                <div className="pb-2 text-[14px] uppercase tracking-[0.12em] text-ink/65">points{run.rank > 0 ? ` · n° ${run.rank}` : ''}</div>
              </div>
              <dl className="mt-2 grid grid-cols-3 border-2 border-ink">
                {[
                  ['Lieux trouvés', `${r.correct}${total ? ` / ${total}` : ''}`],
                  ['Dans le mille', String(r.bullseye)],
                  ['Cartes', String(r.waves)],
                ].map(([k, v], i) => (
                  <div key={k} className={`px-2 py-2 text-center ${i > 0 ? 'border-l-2 border-ink' : ''}`}>
                    <dt className="text-[14px] uppercase tracking-[0.08em] text-ink/65">{k}</dt>
                    <dd className="font-display text-[20px] leading-tight">{v}</dd>
                  </div>
                ))}
              </dl>
              {r.missed.length > 0 && (
                <div className="mt-2">
                  <h3 className="subhead">À revoir</h3>
                  <ul className="mt-1 grid gap-1 text-[15px] leading-snug">
                    {r.missed.slice(0, 4).map((m) => (
                      <li key={m.name}>
                        <strong>{m.name}</strong> <span className="text-ink/70">({KIND_LABEL[m.kind]}{m.km ? `, ton encre était à ${m.km} km` : ''})</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <p className="mt-1 text-[14px] text-ink/75">
                Meilleure série : {r.bestStreak} · Temps moyen : {r.avgSeconds.toFixed(1).replace('.', ',')} s
              </p>
            </>
          ) : (
            <div className="mt-2">
              <ScoreTable scores={loadCScores(cBoard(r.scene, r.grade, r.diff))} limit={rows} highlightId={run.id} />
            </div>
          )}
          <div className="mt-[var(--sp)] flex flex-wrap gap-3">
            <button type="button" className="btn btn-primary" autoFocus onClick={() => begin(r.scene, r.diff)}>
              Rejouer{keyboard && <span className="text-[13px] opacity-70"> (R)</span>}
            </button>
            {nextDiff && (
              <button type="button" className="btn btn-ghost" onClick={() => begin(r.scene, nextDiff)}>
                Essayer {C_DIFFS.find((d) => d.id === nextDiff)?.label} →
              </button>
            )}
            <button type="button" className="btn btn-ghost" onClick={toMenu}>
              Menu du jeu
            </button>
          </div>
        </Dialog>
      </div>
    );
  }

  return (
    <div className="desk">
      <main className="sheet sheet-map">
        <div className="stage">
          <canvas
            ref={canvasRef}
            className="absolute inset-0 block h-full w-full"
            style={{ touchAction: 'none' }}
            role="img"
            aria-label={`Carte muette. Touche l’endroit demandé. Au clavier : les flèches déplacent le viseur, Entrée pose l’encre. La carte est quadrillée : colonnes A à J, lignes 1 à ${Math.ceil(SCENES[scene].h / 100)}.`}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={() => gameRef.current?.pointerCancel()}
            onContextMenu={(e) => e.preventDefault()}
          />
          {phase === 'play' && (
            <>
              <button type="button" className="pause-btn" tabIndex={-1} aria-label="Pause" onClick={pause}>
                <span />
                <span />
              </button>
              <div className="zoom-btns" role="group" aria-label="Zoom de la carte">
                <button type="button" className="zoom-btn" tabIndex={-1} aria-label="Agrandir la carte (touche +)" onClick={() => gameRef.current?.zoomBy(1.6)}>
                  +
                </button>
                <button type="button" className="zoom-btn" tabIndex={-1} aria-label="Réduire la carte (touche −)" onClick={() => gameRef.current?.zoomBy(1 / 1.6)}>
                  −
                </button>
              </div>
            </>
          )}
        </div>
        {menu}
        {phase === 'pause' && (
          <div className="overlay">
            <Dialog className="card card-game w-full max-w-[440px]" labelledBy="pause-title">
              <div className="card-top">
                <BackButton onClick={onHome} />
              </div>
              <h2 id="pause-title" className="title-sm">
                Pause
              </h2>
              <div className="rule" aria-hidden="true" />
              <div className="mt-[var(--sp)] grid gap-3">
                <button type="button" className="btn btn-primary" autoFocus onClick={resume}>
                  Reprendre
                </button>
                <div className="grid grid-cols-2 gap-3">
                  <button type="button" className="btn btn-ghost" onClick={() => begin(scene, diff)}>
                    Recommencer
                  </button>
                  <button type="button" className="btn btn-ghost" onClick={toMenu}>
                    Menu du jeu
                  </button>
                </div>
              </div>
              <div className="mt-[var(--sp)] border-t-2 border-dashed border-ink/25 pt-2">
                <SettingsRow settings={settings} onChange={change} shake />
              </div>
            </Dialog>
          </div>
        )}
        {over}
        <p className="sr-only" role="status" aria-live="polite">
          {status}
        </p>
      </main>
    </div>
  );
}
