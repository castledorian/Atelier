import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { BackButton } from '../components/BackButton';
import { ConfirmButton } from '../components/ConfirmButton';
import { GameProgress } from '../components/GameProgress';
import { GameMenu, GameSub } from '../components/GameMenu';
import { SettingsRow } from '../components/MenuParts';
import { PauseDialog, useAutoPause } from '../components/PauseDialog';
import { LoopIcon, OrderIcon, RobotBoard, RobotLine, ProgramView, trailOf } from '../components/RobotParts';
import { Check, StarRow } from '../components/StarRow';
import { Sfx } from '../game/audio';
import { feedBoss } from '../game/boss/state';
import { inkBurstOn, shakeEl } from '../game/fx';
import { juiceFor } from '../game/feedback';
import { effectiveGrade, gradeLabel, levelOf } from '../game/grade';
import { newRunId } from '../game/history';
import { motionReduced } from '../game/motion';
import { addLog } from '../game/progress';
import { LOOP_BODY_MAX, cardCount, isLoop, run } from '../game/robot/program';
import type { Pos, Program, State } from '../game/robot/program';
import { FAULT_TEXT, R_DIFFS, R_STEPS, HANDS, ROUNDS, RobotGame, TRIES, defaultStep, goalOf, hBoard, isLoopStep, levelText, LINE_LEN, limitOf, stepsFor } from '../game/robot/rounds';
import type { Outcome, RResult, RStep } from '../game/robot/rounds';
import { clearRScores, loadRBest, loadRPrefs, saveRPrefs, saveRResult } from '../game/robot/scores';
import type { Diff } from '../game/scoring';
import { loadSettings, saveSettings } from '../game/storage';
import type { Settings } from '../game/storage';
import { dropCave } from '../server/student';
import type { SessionInfo, StudentAccount } from '../server/types';

/**
 * « Le robot » — écrire le programme qui mène un robot à l'arrivée (voir src/game/robot/rounds.ts).
 * Les règles, les labyrinthes et le barème sont dans le moteur (testé) ; cet écran compose le programme, rejoue la trace et transmet les touches.
 * Les scores et « Mes progrès » restent sur l'appareil.
 */

interface Props {
  account: StudentAccount | null;
  onHome: () => void;
  onSessionLost?: () => void;
  session?: SessionInfo | null;
  onSessions?: () => void;
}

type Phase = 'menu' | 'play' | 'over';
type MenuView = 'main' | 'howto' | 'scores' | 'progress' | 'settings';
type Step = 'edit' | 'run' | 'verdict';

interface Editor {
  p: Program;
  /** la boucle ouverte : les ordres suivants y entrent */
  o: number | null;
}
interface Anim {
  states: State[];
  i: number;
  kind: 'run' | 'solution';
  outcome: Outcome | null;
  settled: boolean;
}

const stars = (n: number) => `${n} étoile${n > 1 ? 's' : ''}`;
const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const NEXT_DIFF: Record<Diff, Diff | null> = { apprenti: 'standard', standard: 'expert', expert: null };
const EMPTY: Editor = { p: [], o: null };

function Ico({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={d} />
    </svg>
  );
}
const ICO_GOAL = 'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z';
const ICO_CARDS = 'M4 6h16M4 12h16M4 18h10';
const ICO_PLAY = 'M7 4l13 8-13 8z';

export default function Robot({ account, onHome }: Props) {
  const [phase, setPhase] = useState<Phase>('menu');
  const [view, setView] = useState<MenuView>('main');
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const grade = levelOf(effectiveGrade(account?.student.id ?? null));
  const steps = stepsFor(grade);
  const prefs = useMemo(loadRPrefs, []);
  const [etape, setEtape] = useState<RStep>(prefs.step && steps.includes(prefs.step) ? prefs.step : steps.includes(defaultStep(grade)) ? defaultStep(grade) : steps[0]);
  const [diff, setDiff] = useState<Diff>(prefs.diff);
  const [sfx] = useState(() => new Sfx());
  const gameRef = useRef<RobotGame | null>(null);
  const timer = useRef(0);
  const [, setTick] = useState(0);

  const [step, setStep] = useState<Step>('edit');
  const [paused, setPaused] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const [ed, setEd] = useState<Editor>(EMPTY);
  /** étape « Tout droit » : le nombre de pas écrit par l'élève */
  const [count, setCount] = useState(0);
  const [anim, setAnim] = useState<Anim | null>(null);
  const [trail, setTrail] = useState<Pos[] | null>(null);
  const [said, setSaid] = useState<{ text: string; ok: boolean | null }>({ text: '', ok: null });
  const [result, setResult] = useState<{ r: RResult; record: boolean } | null>(null);
  const live = useRef({ phase, step, paused, settings, overAt: 0, ed, anim, count });
  live.current = { ...live.current, phase, step, paused, settings, ed, anim, count };

  useEffect(() => {
    document.documentElement.dataset.text = settings.textSize;
    document.documentElement.dataset.comfort = settings.comfort ? 'on' : 'off';
    sfx.enabled = settings.sound;
  }, [settings, sfx]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const change = (p: Partial<Settings>) =>
    setSettings((s) => {
      const n = { ...s, ...p };
      saveSettings(n);
      return n;
    });

  const later = (ms: number, fn: () => void) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(fn, ms);
  };

  const startRound = (g: RobotGame) => {
    window.clearTimeout(timer.current);
    setEd(EMPTY);
    setCount(0);
    setAnim(null);
    setTrail(null);
    setSaid({ text: '', ok: null });
    setStep('edit');
    setTick((t) => t + 1);
    void g;
  };

  const begin = (e: RStep, d: Diff) => {
    sfx.unlock();
    setPaused(false);
    saveRPrefs(e, d);
    setEtape(e);
    setDiff(d);
    const g = new RobotGame(e, d);
    gameRef.current = g;
    setResult(null);
    setPhase('play');
    startRound(g);
    sfx.play('start');
  };

  const toMenu = useCallback(() => {
    window.clearTimeout(timer.current);
    gameRef.current = null;
    setPaused(false);
    setPhase('menu');
    setView('main');
  }, []);

  const pause = useCallback(() => {
    if (live.current.phase !== 'play' || live.current.paused) return;
    live.current.paused = true;
    setPaused(true);
  }, []);
  const resume = () => {
    live.current.paused = false;
    setPaused(false);
  };
  useAutoPause(phase === 'play' && !paused, pause);

  const finish = (g: RobotGame) => {
    const r = g.result;
    const saved = saveRResult(r);
    setResult({ r, record: saved.record && r.score > 0 });
    live.current.overAt = performance.now();
    setPhase('over');
    sfx.play('victory');
    if (r.rounds > 0) {
      addLog('robot', { t: Date.now(), ok: r.correct, err: r.wrong, score: r.score, board: hBoard(r.step, r.diff) });
      feedBoss(r.correct, r.wrong);
      if (account) void dropCave(account.student.id, account.token, newRunId(), r.wrong, r.correct);
    }
  };

  const advance = () => {
    window.clearTimeout(timer.current);
    const g = gameRef.current;
    if (!g) return;
    g.next();
    if (g.over) finish(g);
    else startRound(g);
  };

  // ───────────── Écrire le programme ─────────────
  const canEdit = () => live.current.phase === 'play' && live.current.step === 'edit' && !live.current.paused;
  const limit = () => (gameRef.current ? limitOf(gameRef.current.round) : 0);
  const full = () => cardCount(live.current.ed.p) >= limit();
  const refuse = () => {
    sfx.play('error');
    setSaid({ text: `Tu as posé le maximum de cartes (${limit()}). Retire-en une pour continuer.`, ok: false });
  };

  const stepCount = (d: 1 | -1) => {
    if (!canEdit()) return;
    sfx.unlock();
    sfx.play('select');
    setSaid({ text: '', ok: null });
    setCount((c) => Math.max(0, Math.min(LINE_LEN, c + d)));
  };

  const addOrder = (op: 'F' | 'L' | 'R') => {
    if (!canEdit()) return;
    sfx.unlock();
    if (full()) return refuse();
    const { p, o } = live.current.ed;
    sfx.play('select');
    setSaid({ text: '', ok: null });
    if (o !== null && p[o] && isLoop(p[o])) {
      const loop = p[o];
      if (isLoop(loop) && loop.body.length < LOOP_BODY_MAX) {
        const next = p.map((x, i) => (i === o && isLoop(x) ? { ...x, body: [...x.body, op] } : x));
        setEd({ p: next, o: loop.body.length + 1 >= LOOP_BODY_MAX ? null : o });
        return;
      }
    }
    setEd({ p: [...p, op], o: null });
  };

  const addLoop = () => {
    if (!canEdit() || !isLoopStep(gameRef.current?.step ?? 1)) return;
    sfx.unlock();
    const { p, o } = live.current.ed;
    if (o !== null) return;
    if (cardCount(p) + 1 >= limit()) return refuse();
    sfx.play('select');
    setSaid({ text: '', ok: null });
    setEd({ p: [...p, { rep: 3, body: [] }], o: p.length });
  };

  const closeLoop = () => {
    if (!canEdit()) return;
    sfx.play('select');
    setEd((e) => ({ ...e, o: null }));
  };

  const removeAt = (i: number, j: number | null) => {
    if (!canEdit()) return;
    sfx.play('select');
    setSaid({ text: '', ok: null });
    const { p, o } = live.current.ed;
    if (j === null) {
      setEd({ p: p.filter((_, k) => k !== i), o: o === null ? null : o === i ? null : o > i ? o - 1 : o });
    } else {
      setEd({ p: p.map((x, k) => (k === i && isLoop(x) ? { ...x, body: x.body.filter((_, m) => m !== j) } : x)), o });
    }
  };

  const undo = () => {
    if (!canEdit()) return;
    const { p, o } = live.current.ed;
    if (p.length === 0) return;
    const last = p[p.length - 1];
    if (isLoop(last) && last.body.length > 0) {
      sfx.play('select');
      setEd({ p: p.map((x, k) => (k === p.length - 1 && isLoop(x) ? { ...x, body: x.body.slice(0, -1) } : x)), o });
    } else removeAt(p.length - 1, null);
  };

  const clearAll = () => {
    if (!canEdit()) return;
    sfx.play('select');
    setSaid({ text: '', ok: null });
    setEd(EMPTY);
  };

  const setRep = (i: number, d: 1 | -1) => {
    if (!canEdit()) return;
    sfx.play('select');
    setEd((e) => ({ ...e, p: e.p.map((x, k) => (k === i && isLoop(x) ? { ...x, rep: Math.max(2, Math.min(5, x.rep + d)) } : x)) }));
  };

  const openLoop = (i: number) => {
    if (!canEdit()) return;
    sfx.play('select');
    setEd((e) => ({ ...e, o: i }));
  };

  const valid = (p: Program) => p.length > 0 && p.every((x) => !isLoop(x) || x.body.length > 0);

  const launch = () => {
    const g = gameRef.current;
    if (!g || !canEdit()) return;
    const p: Program = g.step === 1 ? Array.from({ length: live.current.count }, () => 'F' as const) : live.current.ed.p;
    if (g.step === 1 ? p.length === 0 : !valid(p)) {
      sfx.play('error');
      setSaid({ text: p.length === 0 ? (g.step === 1 ? 'Écris le nombre de pas.' : 'Pose au moins une carte.') : 'Une boucle est vide : ajoute-lui des cartes ou retire-la.', ok: false });
      return;
    }
    sfx.unlock();
    const o = g.submit(p);
    setEd((e) => ({ ...e, o: null }));
    setTrail(null);
    setSaid({ text: '', ok: null });
    setStep('run');
    setAnim({ states: o.run.states, i: 0, kind: 'run', outcome: o, settled: false });
    sfx.play('start');
  };

  /** La fin de l'animation : bravo, ou un nouvel essai, ou le chemin possible. */
  const settle = (a: Anim) => {
    const g = gameRef.current;
    if (!g) return;
    const o = a.outcome;
    if (!o) return;
    if (o.kind === 'ok') {
      sfx.play('correct', juiceFor(g.mult).pitch);
      inkBurstOn(stageRef.current, stageRef.current?.querySelector('.rb-goal') ?? null, { red: o.first, mult: g.mult });
      shakeEl(stageRef.current, false, g.mult);
      setSaid({ text: `${o.first ? 'Bravo !' : 'Réussi !'} +${fmt(o.points)}${o.short ? ' Programme le plus court !' : ''}`, ok: true });
      setStep('verdict');
      later(o.short ? 2100 : 1800, advance);
    } else {
      sfx.play('error');
      shakeEl(stageRef.current);
      setTrail(trailOf(o.run.states));
      const why = g.step === 1 ? (o.fault === 'ailleurs' ? 'Le robot s’est arrêté avant l’étoile. Recompte les pas.' : 'Le robot a dépassé l’étoile. Recompte les pas.') : FAULT_TEXT[o.fault];
      if (o.retry) {
        setSaid({ text: `${why} Essai ${g.tries + 1} sur ${TRIES[g.diff]}.`, ok: false });
        setAnim(null);
        setStep('edit');
      } else {
        setSaid({ text: `${why} Regarde un chemin possible.`, ok: false });
        setStep('verdict');
        setAnim({ states: run(g.round.level, g.round.solution).states, i: 0, kind: 'solution', outcome: null, settled: true });
      }
    }
    setTick((t) => t + 1);
  };

  // le robot joue son programme : une carte à la fois
  useEffect(() => {
    if (!anim || paused) return;
    const last = anim.states.length - 1;
    if (anim.i < last) {
      const t = window.setTimeout(() => {
        const s = anim.states[anim.i + 1];
        if (s.bump) sfx.play('error');
        else sfx.play('select');
        setAnim((x) => (x ? { ...x, i: x.i + 1 } : x));
      }, motionReduced() ? 260 : 460);
      return () => window.clearTimeout(t);
    }
    if (!anim.settled) {
      const t = window.setTimeout(() => {
        setAnim((x) => (x ? { ...x, settled: true } : x));
        settle(anim);
      }, 420);
      return () => window.clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anim, paused]);

  const skip = () => setAnim((x) => (x ? { ...x, i: x.states.length - 1 } : x));

  // clavier : Échap ou P = pause ; ↑ avancer, ← gauche, → droite, R répéter, Retour arrière = annuler, Entrée = lancer ; en fin de partie, R = rejouer
  useEffect(() => {
    if (phase !== 'play' && phase !== 'over') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (phase === 'over') {
        if ((e.key === 'r' || e.key === 'R') && result && performance.now() - live.current.overAt > 550) {
          e.preventDefault();
          begin(result.r.step, result.r.diff);
        }
        return;
      }
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (live.current.paused) return;
        e.preventDefault();
        pause();
        return;
      }
      if (live.current.paused) return;
      const onButton = (e.target as HTMLElement | null)?.closest('button') !== null;
      if (live.current.step === 'verdict') {
        if (e.key === 'Enter' && !onButton && live.current.anim?.kind === 'solution') {
          e.preventDefault();
          advance();
        }
        return;
      }
      if (live.current.step !== 'edit') return;
      if (gameRef.current?.step === 1) {
        if (e.key === 'ArrowUp' || e.key === 'ArrowRight' || e.key === '+') (e.preventDefault(), stepCount(1));
        else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === '-' || e.key === 'Backspace') (e.preventDefault(), stepCount(-1));
        else if (/^[0-9]$/.test(e.key) && !onButton) (e.preventDefault(), setCount(Math.min(LINE_LEN, Number(e.key))));
        else if (e.key === 'Enter' && !onButton) (e.preventDefault(), launch());
        return;
      }
      if (e.key === 'ArrowUp') (e.preventDefault(), addOrder('F'));
      else if (e.key === 'ArrowLeft') (e.preventDefault(), addOrder('L'));
      else if (e.key === 'ArrowRight') (e.preventDefault(), addOrder('R'));
      else if (e.key === 'r' || e.key === 'R') (e.preventDefault(), addLoop());
      else if (e.key === 'Backspace') (e.preventDefault(), undo());
      else if (e.key === 'Enter' && !onButton) (e.preventDefault(), launch());
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, result]);

  // ───────────── Partie ─────────────
  const g = gameRef.current;
  if (phase === 'play' && g && !g.over) {
    const r = g.round;
    const solution = anim?.kind === 'solution';
    const n = cardCount(solution ? r.solution : ed.p);
    const pose: State = anim ? anim.states[anim.i] : { ...r.level.start, at: null };
    const shown = solution ? r.solution : ed.p;
    const editing = step === 'edit' && !paused;
    const showLoop = isLoopStep(g.step);
    const goal = goalOf(r);
    const line = g.step === 1;
    const hasLoop = ed.p.some((i) => isLoop(i));
    const over = goal !== null && n > goal;
    const running = step === 'run' && anim !== null && anim.i < anim.states.length - 1;

    return (
      <div className="desk" data-jeu="robot">
        <main className="sheet">
          <div ref={stageRef} className="stage rb">
            <div className="rb-top">
              <BackButton label="Menu" onClick={pause} />
              <div className="rb-prog-bar" role="progressbar" aria-label="Labyrinthes" aria-valuemin={0} aria-valuemax={ROUNDS} aria-valuenow={Math.min(g.index, ROUNDS)}>
                <span style={{ width: `${Math.round((Math.min(g.index, ROUNDS) / ROUNDS) * 100)}%` }} />
              </div>
              <span className="rb-count">
                {Math.min(g.index + 1, ROUNDS)} / {ROUNDS}
              </span>
              <div className="rb-score" aria-label={`Score ${g.points}`}>
                {g.mult > 1 && <b className="rb-mult">×{g.mult}</b>} {fmt(g.points)}
              </div>
            </div>
            <p className="rb-ask">
              Mène le robot jusqu’à l’<strong>étoile</strong>.<span className="rb-tries"> Essai {Math.min(g.tries + 1, TRIES[diff])} sur {TRIES[diff]}</span>
            </p>
            <div className="rb-zone">
              {line ? (
                <RobotLine goal={r.level.goal.x} pos={pose.x} len={LINE_LEN} label={levelText(r.level, pose)} />
              ) : (
                <RobotBoard level={r.level} robot={pose} hands={HANDS[diff]} trail={trail ?? undefined} label={levelText(r.level, pose)} />
              )}
            </div>
            <div className="rb-ctl">
              {line ? (
                <>
                  <div className="rb-stepper" data-solution={solution ? 'true' : undefined}>
                    <button type="button" className="rb-step-btn" aria-label="Un pas de moins" disabled={!editing || count <= 0} onClick={() => stepCount(-1)}>
                      −
                    </button>
                    <output className="rb-step-n" aria-live="polite">
                      {solution ? r.best : count}
                    </output>
                    <button type="button" className="rb-step-btn" aria-label="Un pas de plus" disabled={!editing || count >= LINE_LEN} onClick={() => stepCount(1)}>
                      +
                    </button>
                  </div>
                  <p className="rb-meta">{solution ? 'Voilà le bon nombre de pas.' : 'Combien de pas jusqu’à l’étoile ? Compte, puis écris le nombre.'}</p>
                </>
              ) : (
                <>
                  <div className="rb-progwrap" data-solution={solution ? 'true' : undefined}>
                    {solution && <p className="rb-solution">Un chemin possible</p>}
                    <ProgramView program={shown} open={solution ? null : ed.o} now={anim && anim.i > 0 ? anim.states[anim.i].at : null} readOnly={!editing} onRemove={removeAt} onRep={setRep} onOpen={openLoop} />
                  </div>
                  <p className="rb-meta" aria-live="polite">
                    <span className={over ? 'rb-meta-full' : undefined}>{goal !== null ? `Cartes : ${n} · objectif ${goal}` : `${n} carte${n > 1 ? 's' : ''}`}</span>
                    <span className="rb-meta-note">
                      {over && isLoopStep(g.step) && !hasLoop
                        ? ' · Les mêmes ordres reviennent ? Essaie « Répéter ».'
                        : over
                          ? ' · Tu peux continuer, mais tu gagneras moins de points.'
                          : ' · tourner compte aussi'}
                    </span>
                    {ed.o !== null && editing && (
                      <>
                        {' · '}
                        <span>Les cartes entrent dans la boucle.</span>{' '}
                        <button type="button" className="rb-link" onClick={closeLoop}>
                          Fermer la boucle
                        </button>
                      </>
                    )}
                  </p>
                  <div className="rb-palette" role="group" aria-label="Cartes d’ordres">
                    {(['F', 'L', 'R'] as const).map((op) => (
                      <button key={op} type="button" className="rb-op" data-op={op} disabled={!editing} onClick={() => addOrder(op)}>
                        <OrderIcon op={op} />
                        <span>{op === 'F' ? 'Avancer' : op === 'L' ? 'À gauche' : 'À droite'}</span>
                        <kbd className="rb-key" aria-hidden="true">
                          {op === 'F' ? '↑' : op === 'L' ? '←' : '→'}
                        </kbd>
                      </button>
                    ))}
                    {showLoop && (
                      <button type="button" className="rb-op rb-op-loop" disabled={!editing || ed.o !== null} onClick={addLoop}>
                        <LoopIcon />
                        <span>Répéter</span>
                        <kbd className="rb-key" aria-hidden="true">
                          R
                        </kbd>
                      </button>
                    )}
                  </div>
                  <div className="rb-tools">
                    <button type="button" className="rb-tool" disabled={!editing || ed.p.length === 0} onClick={undo}>
                      Retirer la dernière
                    </button>
                    <button type="button" className="rb-tool" disabled={!editing || ed.p.length === 0} onClick={clearAll}>
                      Tout effacer
                    </button>
                  </div>
                </>
              )}
            </div>
            <div className="rb-foot">
              <p className="rb-say" data-ok={said.ok === null ? undefined : String(said.ok)} role="status" aria-live="polite">
                {said.text}
              </p>
              {step === 'edit' && (
                <button type="button" className="btn btn-primary rb-go" disabled={paused || (line ? count === 0 : ed.p.length === 0)} onClick={launch}>
                  Lancer le robot <Ico d={ICO_PLAY} />
                </button>
              )}
              {running && (
                <button type="button" className="btn btn-ghost rb-go" onClick={skip}>
                  Passer l’animation
                </button>
              )}
              {step === 'verdict' && solution && (
                <button type="button" className="btn btn-primary rb-go" autoFocus disabled={anim !== null && anim.i < anim.states.length - 1} onClick={advance}>
                  Suite <Check />
                </button>
              )}
            </div>
          </div>
          {paused && <PauseDialog settings={settings} onChange={change} onResume={resume} onRestart={() => begin(etape, diff)} onMenu={toMenu} onHome={onHome} />}
        </main>
      </div>
    );
  }

  // ───────────── Fin ─────────────
  if (phase === 'over' && result) {
    const { r, record } = result;
    const nextDiff = r.stars >= 2 ? NEXT_DIFF[r.diff] : null;
    return (
      <div className="desk" data-jeu="robot">
        <main className="sheet">
          <div className="stage">
            <div className="overlay">
              <section className="card card-game w-full max-w-[560px]" aria-labelledby="rb-over">
                <div className="card-top">
                  <BackButton label="Menu" onClick={toMenu} />
                </div>
                <h2 id="rb-over" className="title-sm">
                  {r.stars === 3 ? 'Bravo, tu sais programmer le robot !' : r.stars === 2 ? 'Très bien !' : 'Bien joué !'}
                </h2>
                <StarRow n={r.stars} />
                <div className="rule" aria-hidden="true" />
                <p className="text-[18px] leading-snug">
                  Du premier coup : <strong>{r.firstTry}</strong> labyrinthe{r.firstTry > 1 ? 's' : ''} sur {r.rounds}.
                </p>
                <p className="mt-1 text-[16px]">
                  Score : <strong>{fmt(r.score)}</strong>
                  {record && <span className="text-ribbon"> · nouveau record !</span>}
                </p>
                <p className="mt-1 text-[14px] text-ink/75">
                  Plus longue série : {r.bestStreak} · Programmes les plus courts : {r.shortest}
                </p>
                {r.missed.length > 0 && (
                  <div className="rb-review">
                    <h3>À relire</h3>
                    <ul>
                      {r.missed.map((m) => (
                        <li key={m}>{m}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="mt-[var(--sp)] grid gap-3">
                  {nextDiff && (
                    <button type="button" className="btn btn-primary" autoFocus onClick={() => begin(r.step, nextDiff)}>
                      Essayer {R_DIFFS.find((d) => d.id === nextDiff)?.label} →
                    </button>
                  )}
                  <button type="button" className={nextDiff ? 'btn btn-ghost' : 'btn btn-primary'} autoFocus={!nextDiff} onClick={() => begin(r.step, r.diff)}>
                    Rejouer
                  </button>
                  <button type="button" className="btn btn-ghost" onClick={toMenu}>
                    Menu
                  </button>
                </div>
              </section>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ───────────── Menu ─────────────
  if (view !== 'main') {
    const body: ReactNode =
      view === 'howto' ? (
        <ul className="howto-list">
          <li className="howto">
            <span className="rb-howto-ico">
              <Ico d={ICO_GOAL} />
            </span>
            <span>
              <strong>Le but</strong>&nbsp;: amener le robot sur l’étoile sans toucher un mur (les cases d’encre) ni sortir du carreau.
            </span>
          </li>
          <li className="howto">
            <span className="rb-howto-ico">
              <Ico d={ICO_CARDS} />
            </span>
            <span>
              <strong>Les cartes</strong>&nbsp;: avancer d’une case, tourner à gauche, tourner à droite. <em>Gauche</em> et <em>droite</em> sont celles du robot, pas celles de l’écran. Touche une carte posée pour la retirer.
            </span>
          </li>
          <li className="howto">
            <span className="rb-howto-ico">
              <Ico d={ICO_PLAY} />
            </span>
            <span>
              <strong>Lance le robot</strong>&nbsp;: il joue les cartes une par une. Raté ? On voit où il s’est arrêté : corrige et relance. Après tous les essais, un chemin possible est joué.
            </span>
          </li>
          <li className="howto">
            <span className="rb-howto-ico">
              <LoopIcon />
            </span>
            <span>
              <strong>Répéter</strong> (à partir de l’étape « Répéter »)&nbsp;: une boucle refait plusieurs fois les mêmes cartes. Pose-la, règle le nombre de fois avec + et −, puis ajoute les cartes dedans.
            </span>
          </li>
          <li className="howto howto-opt">
            <kbd className="kbd">↑ ← →</kbd>
            <span>Au clavier&nbsp;: ↑ avancer, ← à gauche, → à droite, R répéter, Retour arrière retire la dernière carte, Entrée lance le robot.</span>
          </li>
        </ul>
      ) : view === 'scores' ? (
        <>
          <table className="rb-table">
            <caption className="sr-only">Meilleurs scores</caption>
            <thead>
              <tr>
                <th scope="col">Étape</th>
                {R_DIFFS.map((d) => (
                  <th key={d.id} scope="col">
                    {d.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {steps.map((s) => (
                <tr key={s}>
                  <th scope="row">{R_STEPS.find((x) => x.id === s)?.label}</th>
                  {R_DIFFS.map((d) => {
                    const b = loadRBest(s, d.id);
                    return <td key={d.id}>{b ? `${stars(b.stars)} ${fmt(b.score)}` : '–'}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <ConfirmButton
            className="btn btn-ghost mt-3"
            confirm="Sûr ?"
            onConfirm={() => {
              clearRScores();
              setTick((t) => t + 1);
            }}
          >
            Effacer les scores
          </ConfirmButton>
        </>
      ) : view === 'progress' ? (
        <GameProgress game="robot" />
      ) : (
        <SettingsRow settings={settings} onChange={change} />
      );
    return (
      <div className="desk" data-jeu="robot">
        <main className="sheet">
          <div className="stage">
            <GameSub game="robot" title={view === 'howto' ? 'Comment jouer' : view === 'scores' ? 'Scores' : view === 'progress' ? 'Mes progrès' : 'Réglages'} onBack={() => setView('main')}>
              {body}
            </GameSub>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="desk" data-jeu="robot">
      <main className="sheet">
        <div className="stage">
          <GameMenu
            game="robot"
            subject="Espace et programmation"
            grade={gradeLabel(grade)}
            title="Le robot"
            beta
            phrase="Écris le programme qui mène le robot jusqu’à l’étoile."
            onHome={onHome}
            diff={{ options: R_DIFFS, value: diff, hint: R_DIFFS.find((d) => d.id === diff)?.hint, onChange: setDiff }}
            variant={{
              legend: 'Étape',
              value: String(etape),
              onChange: (v) => setEtape(Number(v) as RStep),
              options: steps.map((s) => {
                const b = loadRBest(s, diff);
                const h = R_STEPS.find((x) => x.id === s);
                return { id: String(s), label: h?.label ?? '', hint: h?.hint, record: b ? `${stars(b.stars)} · ${fmt(b.score)}` : undefined };
              }),
            }}
            onPlay={() => begin(etape, diff)}
            onHowto={() => setView('howto')}
            onScores={() => setView('scores')}
            onProgress={() => setView('progress')}
            onSettings={() => setView('settings')}
          />
        </div>
      </main>
    </div>
  );
}

