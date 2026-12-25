import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import TopScores from '../components/TopScores';
import type { ReactNode } from 'react';
import { BackButton } from '../components/BackButton';
import { ConfirmButton } from '../components/ConfirmButton';
import { GameProgress } from '../components/GameProgress';
import { GameMenu, GameSub } from '../components/GameMenu';
import { ClockFace, JumpsAid, Plus } from '../components/HorlogeParts';
import { SettingsRow } from '../components/MenuParts';
import { PauseDialog, useAutoPause } from '../components/PauseDialog';
import { Check, StarRow } from '../components/StarRow';
import { Sfx } from '../game/audio';
import { feedBoss } from '../game/boss/state';
import { inkBurstOn, shakeEl, popEl } from '../game/fx';
import { juiceFor } from '../game/feedback';
import { motionReduced } from '../game/motion';
import { say as speak, stopSaying } from '../game/facteur/voice';
import { effectiveGrade, gradeLabel, levelOf } from '../game/grade';
import { newRunId } from '../game/history';
import { FACE, FAULT_TEXT, HorlogeGame, H_DIFFS, H_STEPS, LIVES, MIN_STEP, ROUNDS, defaultStep, hBoard, stepsFor } from '../game/horloge/rounds';
import type { HResult, HStep, Outcome } from '../game/horloge/rounds';
import { clearHScores, loadHBest, loadHPrefs, saveHPrefs, saveHResult } from '../game/horloge/scores';
import { addMinutes, digitalOf, durationOf, durationWords, handsText, jumpsOf, wordsOf } from '../game/horloge/time';
import type { Time } from '../game/horloge/time';
import { addLog } from '../game/progress';
import type { Diff } from '../game/scoring';
import { loadSettings, saveSettings } from '../game/storage';
import type { Settings } from '../game/storage';
import { dropCave } from '../server/student';
import type { SessionInfo, StudentAccount } from '../server/types';

/**
 * « L'Horloge » — lire l'heure, placer les aiguilles, calculer une durée (voir src/game/horloge/rounds.ts).
 * Les règles, les étapes et le barème sont dans le moteur (testé) ; cet écran affiche et transmet les touches.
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
type Step = 'answer' | 'verdict';

const stars = (n: number) => `${n} étoile${n > 1 ? 's' : ''}`;
const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const NEXT_DIFF: Record<Diff, Diff | null> = { apprenti: 'standard', standard: 'expert', expert: null };
const START: Time = { h: 12, m: 0 };

function Ico({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={d} />
    </svg>
  );
}
const ICO_EYE = 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z';
const ICO_HAND = 'M12 12V4M12 12l6 4M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z';
const ICO_SPAN = 'M4 12h16M4 8v8M20 8v8';

export default function Horloge({ account, onHome }: Props) {
  const [phase, setPhase] = useState<Phase>('menu');
  const [view, setView] = useState<MenuView>('main');
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const grade = levelOf(effectiveGrade(account?.student.id ?? null));
  const steps = stepsFor(grade);
  const prefs = useMemo(loadHPrefs, []);
  const [etape, setEtape] = useState<HStep>(prefs.step && steps.includes(prefs.step) ? prefs.step : (steps.includes(defaultStep(grade)) ? defaultStep(grade) : steps[0]));
  const [diff, setDiff] = useState<Diff>(prefs.diff);
  const [sfx] = useState(() => new Sfx());
  const gameRef = useRef<HorlogeGame | null>(null);
  const timer = useRef(0);
  const [tick, setTick] = useState(0);
  /** Les durées : la progression (0 à 1) de l'aiguille du départ qui rejoint l'arrivée, après la réponse */
  const [sweepP, setSweepP] = useState(0);
  const sweep = useRef({ key: '', raf: 0 });

  const [step, setStep] = useState<Step>('answer');
  const [paused, setPaused] = useState(false);
  const pausedAt = useRef(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const [placed, setPlaced] = useState<Time>(START);
  const [wrong, setWrong] = useState<ReadonlySet<number>>(new Set());
  const [said, setSaid] = useState<{ text: string; ok: boolean | null }>({ text: '', ok: null });
  const [result, setResult] = useState<{ r: HResult; record: boolean } | null>(null);
  const live = useRef({ phase, step, paused, settings, overAt: 0, placed });
  live.current = { ...live.current, phase, step, paused, settings, placed };

  useEffect(() => {
    document.documentElement.dataset.text = settings.textSize;
    document.documentElement.dataset.comfort = settings.comfort ? 'on' : 'off';
    sfx.enabled = settings.sound;
  }, [settings, sfx]);
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      stopSaying();
    },
    [],
  );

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

  const startRound = (g: HorlogeGame) => {
    window.clearTimeout(timer.current);
    setWrong(new Set());
    setSaid({ text: '', ok: null });
    setPlaced(START);
    setStep('answer');
    g.begin(performance.now());
    setTick((t) => t + 1);
  };

  const begin = (e: HStep, d: Diff) => {
    sfx.unlock();
    setPaused(false);
    saveHPrefs(e, d);
    setEtape(e);
    setDiff(d);
    const g = new HorlogeGame(e, d);
    gameRef.current = g;
    setResult(null);
    setPhase('play');
    startRound(g);
    sfx.play('start');
  };

  const toMenu = useCallback(() => {
    window.clearTimeout(timer.current);
    stopSaying();
    gameRef.current = null;
    setPaused(false);
    setPhase('menu');
    setView('main');
  }, []);

  const pause = useCallback(() => {
    if (live.current.phase !== 'play' || live.current.paused) return;
    pausedAt.current = performance.now();
    live.current.paused = true;
    setPaused(true);
  }, []);
  const resume = () => {
    gameRef.current?.resume(pausedAt.current, performance.now());
    live.current.paused = false;
    setPaused(false);
  };
  useAutoPause(phase === 'play' && !paused, pause);

  const finish = (g: HorlogeGame) => {
    const r = g.result;
    const saved = saveHResult(r);
    setResult({ r, record: saved.record && r.score > 0 });
    live.current.overAt = performance.now();
    setPhase('over');
    sfx.play('victory');
    if (r.rounds > 0) {
      addLog('horloge', { t: Date.now(), ok: r.correct, err: r.wrong, score: r.score, board: hBoard(r.step, r.diff) });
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

  // après la réponse à une durée, l'horloge de départ tourne jusqu'à l'arrivée : on voit le temps qui passe
  useEffect(() => {
    const g = gameRef.current;
    if (!g || phase !== 'play') return;
    if (step === 'answer') {
      window.cancelAnimationFrame(sweep.current.raf);
      sweep.current.key = '';
      setSweepP(0);
      return;
    }
    const r = g.round;
    const key = String(g.index);
    if (r.kind !== 'duree' || sweep.current.key === key) return;
    sweep.current.key = key;
    if (motionReduced()) {
      setSweepP(1);
      return;
    }
    const D = Math.min(2300, 1000 + r.minutes * 9);
    const t0 = performance.now();
    const loop = (now: number) => {
      const p = Math.min(1, (now - t0) / D);
      setSweepP(1 - (1 - p) * (1 - p));
      if (p < 1) sweep.current.raf = window.requestAnimationFrame(loop);
    };
    sweep.current.raf = window.requestAnimationFrame(loop);
  }, [step, tick, phase]);
  useEffect(() => () => window.cancelAnimationFrame(sweep.current.raf), []);

  /** Le résultat d'une réponse : bravo (et on enchaîne), nouvel essai (Apprenti), ou correction. */
  const settle = (o: Outcome, picked?: number) => {
    const g = gameRef.current;
    if (!g) return;
    const r = g.round;
    if (o.kind === 'ok') {
      sfx.play('correct', juiceFor(g.mult).pitch);
      inkBurstOn(stageRef.current, stageRef.current?.querySelector('.hl-clocks') ?? null, { red: o.first, mult: g.mult });
      shakeEl(stageRef.current, false, g.mult);
      popEl(stageRef.current?.querySelector('.hl-clocks, .hl-two') ?? null, 'fx-clockwin', 900);
      setSaid({ text: o.first ? `Bravo ! +${fmt(o.points)}` : `Réussi ! +${fmt(o.points)}`, ok: true });
      setStep('verdict');
      if (r.kind !== 'duree' && live.current.settings.sound) later(250, () => speak(wordsOf(r.time)));
      later(r.kind === 'duree' ? Math.min(2300, 1000 + r.minutes * 9) + 1100 : 1500, advance);
    } else {
      sfx.play('error');
      shakeEl(stageRef.current);
      const base = FAULT_TEXT[o.fault];
      if (o.retry) {
        setSaid({ text: `${base} Essaie encore.`, ok: false });
        if (picked !== undefined) setWrong((w) => new Set(w).add(picked));
      } else {
        setSaid({ text: base, ok: false });
        setStep('verdict');
      }
    }
    setTick((t) => t + 1);
  };

  const choose = (i: number) => {
    const g = gameRef.current;
    if (!g || live.current.step !== 'answer' || live.current.paused || g.round.kind === 'placer') return;
    sfx.unlock();
    settle(g.submitChoice(i, performance.now()), i);
  };

  const validate = () => {
    const g = gameRef.current;
    if (!g || live.current.step !== 'answer' || live.current.paused || g.round.kind !== 'placer') return;
    sfx.unlock();
    settle(g.submitTime(live.current.placed, performance.now()));
  };

  const moveHour = (d: 1 | -1) => {
    sfx.play('select');
    setPlaced((t) => ({ ...t, h: ((t.h - 1 + d + 12) % 12) + 1 }));
  };
  const moveMin = (d: 1 | -1) => {
    const g = gameRef.current;
    const inc = g ? MIN_STEP[g.step] : 0;
    if (!inc) return;
    sfx.play('select');
    setPlaced((t) => ({ ...t, m: (t.m + d * inc + 60) % 60 }));
  };

  // clavier : Échap ou P = pause ; 1 à 3 = un choix ; flèches = aiguilles ; Entrée = valider ou « Suite » ; en fin de partie, R = rejouer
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
      const g = gameRef.current;
      if (live.current.paused || !g) return;
      const onButton = (e.target as HTMLElement | null)?.closest('button') !== null;
      if (live.current.step === 'verdict') {
        if (e.key === 'Enter' && !onButton && said.ok === false) {
          e.preventDefault();
          advance();
        }
        return;
      }
      if (g.round.kind === 'placer') {
        if (e.key === 'ArrowUp') (e.preventDefault(), moveHour(1));
        else if (e.key === 'ArrowDown') (e.preventDefault(), moveHour(-1));
        else if (e.key === 'ArrowRight') (e.preventDefault(), moveMin(1));
        else if (e.key === 'ArrowLeft') (e.preventDefault(), moveMin(-1));
        else if (e.key === 'Enter' && !onButton) (e.preventDefault(), validate());
      } else if (e.key >= '1' && e.key <= '3') {
        e.preventDefault();
        choose(Number(e.key) - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, said.ok, result]);

  // ───────────── Partie ─────────────
  const g = gameRef.current;
  if (phase === 'play' && g && !g.over) {
    const r = g.round;
    const lives = LIVES[diff];
    const face = FACE[diff];
    const canAnswer = step === 'answer' && !paused;
    const showFix = step === 'verdict' && said.ok === false;
    const inc = MIN_STEP[g.step];

    let ask: ReactNode;
    let clocks: ReactNode;
    let controls: ReactNode;

    if (r.kind === 'lire') {
      ask = <>Quelle heure est-il ?</>;
      clocks = <ClockFace time={r.time} face={face} label={`Horloge. ${handsText(r.time)}`} />;
      controls = (
        <div className="hl-choices" role="group" aria-label="Les heures proposées">
          {r.choices.map((c, i) => (
            <button
              key={`${i}-${digitalOf(c)}`}
              type="button"
              className="hl-choice"
              data-state={showFix && i === r.answer ? 'good' : wrong.has(i) ? 'bad' : undefined}
              disabled={!canAnswer || wrong.has(i)}
              onClick={() => choose(i)}
            >
              <kbd className="hl-key" aria-hidden="true">
                {i + 1}
              </kbd>
              <span className="hl-choice-main">{digitalOf(c)}</span>
              <span className="hl-choice-words">{wordsOf(c)}</span>
            </button>
          ))}
        </div>
      );
    } else if (r.kind === 'placer') {
      ask = (
        <>
          Place les aiguilles pour : <strong>{digitalOf(r.time)}</strong>
          <span className="hl-ask-words"> ({wordsOf(r.time)})</span>
        </>
      );
      clocks = <ClockFace time={placed} face={face} ghost={showFix ? r.time : null} label={`Horloge à régler. ${handsText(placed)}`} />;
      controls = (
        <div className="hl-place">
          <div className="hl-pair" role="group" aria-label="Petite aiguille, celle des heures">
            <span className="hl-pair-name">Petite aiguille</span>
            <div className="hl-pair-btns">
              <button type="button" className="hl-step" aria-label="Petite aiguille : une heure de moins" disabled={!canAnswer} onClick={() => moveHour(-1)}>
                <Plus minus />
              </button>
              <span className="hl-pair-val">heures</span>
              <button type="button" className="hl-step" aria-label="Petite aiguille : une heure de plus" disabled={!canAnswer} onClick={() => moveHour(1)}>
                <Plus />
              </button>
            </div>
          </div>
          {inc > 0 && (
            <div className="hl-pair" role="group" aria-label="Grande aiguille, celle des minutes">
              <span className="hl-pair-name">Grande aiguille</span>
              <div className="hl-pair-btns">
                <button type="button" className="hl-step" aria-label={`Grande aiguille : ${inc} minutes de moins`} disabled={!canAnswer} onClick={() => moveMin(-1)}>
                  <Plus minus />
                </button>
                <span className="hl-pair-val">minutes</span>
                <button type="button" className="hl-step" aria-label={`Grande aiguille : ${inc} minutes de plus`} disabled={!canAnswer} onClick={() => moveMin(1)}>
                  <Plus />
                </button>
              </div>
            </div>
          )}
          {step === 'answer' && (
            <button type="button" className="btn btn-primary hl-valid" disabled={paused} onClick={validate}>
              Valider <Check />
            </button>
          )}
        </div>
      );
    } else {
      const sweeping = step === 'verdict';
      ask = <>Combien de temps s’est écoulé ?</>;
      clocks = (
        <div className="hl-two">
          <figure className="hl-fig">
            <ClockFace small time={sweeping ? addMinutes(r.start, Math.round(sweepP * r.minutes)) : r.start} face={face === 'all' ? 'hours' : face} label={`Départ. ${handsText(r.start)}`} />
            <figcaption>
              {sweeping ? (
                <>
                  Écoulé : <strong>{durationOf(Math.round(sweepP * r.minutes))}</strong>
                </>
              ) : (
                <>
                  Départ : <strong>{digitalOf(r.start)}</strong>
                </>
              )}
            </figcaption>
          </figure>
          <figure className="hl-fig" data-arrived={sweeping && sweepP >= 1 ? '' : undefined}>
            <ClockFace small time={r.end} face={face === 'all' ? 'hours' : face} label={`Arrivée. ${handsText(r.end)}`} />
            <figcaption>Arrivée : <strong>{digitalOf(r.end)}</strong></figcaption>
          </figure>
        </div>
      );
      controls = (
        <>
          {diff === 'apprenti' && <JumpsAid jumps={jumpsOf(r.start, r.minutes)} reveal={step === 'verdict'} />}
          <div className="hl-choices" role="group" aria-label="Les durées proposées">
            {r.choices.map((c, i) => (
              <button
                key={`${i}-${c}`}
                type="button"
                className="hl-choice"
                data-state={showFix && i === r.answer ? 'good' : wrong.has(i) ? 'bad' : undefined}
                disabled={!canAnswer || wrong.has(i)}
                aria-label={`${durationWords(c)}`}
                onClick={() => choose(i)}
              >
                <kbd className="hl-key" aria-hidden="true">
                  {i + 1}
                </kbd>
                <span className="hl-choice-main">{durationOf(c)}</span>
              </button>
            ))}
          </div>
        </>
      );
    }

    return (
      <div className="desk" data-jeu="horloge">
        <main className="sheet">
          <div ref={stageRef} className="stage hl" data-kind={r.kind}>
            <div className="hl-top">
              <BackButton label="Menu" onClick={pause} />
              <div className="hl-prog" role="progressbar" aria-label="Questions" aria-valuemin={0} aria-valuemax={ROUNDS} aria-valuenow={Math.min(g.index, ROUNDS)}>
                <span style={{ width: `${Math.round((Math.min(g.index, ROUNDS) / ROUNDS) * 100)}%` }} />
              </div>
              <span className="hl-count">
                {Math.min(g.index + 1, ROUNDS)} / {ROUNDS}
              </span>
              {lives !== null && (
                <span className="hl-lives" role="img" aria-label={`${g.lives} vie${(g.lives ?? 0) > 1 ? 's' : ''} sur ${lives}`}>
                  {Array.from({ length: lives }, (_, k) => (
                    <svg key={k} className={k < (g.lives ?? 0) ? 'hl-life' : 'hl-life is-lost'} viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
                      <path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z" />
                    </svg>
                  ))}
                </span>
              )}
              <div className="hl-score" aria-label={`Score ${g.points}`}>
                {g.mult > 1 && <b className="hl-mult">×{g.mult}</b>} {fmt(g.points)}
              </div>
            </div>
            <p className="hl-ask">{ask}</p>
            <div className="hl-zone">
              <div className="hl-clocks">{clocks}</div>
            </div>
            <div className="hl-ctl">{controls}</div>
            <div className="hl-foot">
              <p className="hl-say" data-ok={said.ok === null ? undefined : String(said.ok)} role="status" aria-live="polite">
                {said.text}
              </p>
              {showFix && (
                <button type="button" className="btn btn-primary" autoFocus onClick={advance}>
                  Suite
                  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
                    <path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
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
    const nextDiff = r.stars >= 2 && !r.noLives ? NEXT_DIFF[r.diff] : null;
    return (
      <div className="desk" data-jeu="horloge">
        <main className="sheet">
          <div className="stage">
            <div className="overlay">
              <section className="card card-game w-full max-w-[560px]" aria-labelledby="hl-over">
                <div className="card-top">
                  <BackButton label="Menu" onClick={toMenu} />
                </div>
                <h2 id="hl-over" className="title-sm">
                  {r.noLives ? 'Plus de vies, mais bien essayé !' : r.stars === 3 ? 'Bravo, tu lis l’heure comme un pro !' : r.stars === 2 ? 'Très bien !' : 'Bien joué !'}
                </h2>
                <StarRow n={r.stars} />
                <div className="rule" aria-hidden="true" />
                <p className="text-[18px] leading-snug">
                  Du premier coup : <strong>{r.firstTry}</strong> question{r.firstTry > 1 ? 's' : ''} sur {r.rounds}.
                </p>
                <p className="mt-1 text-[16px]">
                  Score : <strong>{fmt(r.score)}</strong>
                  {record && <span className="text-ribbon"> · nouveau record !</span>}
                </p>
                <p className="mt-1 text-[14px] text-ink/75">
                  Plus longue série : {r.bestStreak} · Temps moyen : {r.avgSeconds.toFixed(1).replace('.', ',')} s
                </p>
                <TopScores game="horloge" board={hBoard(r.step, r.diff)} />
                {r.missed.length > 0 && (
                  <div className="hl-review">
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
                      Essayer {H_DIFFS.find((d) => d.id === nextDiff)?.label} →
                    </button>
                  )}
                  <button type="button" data-rejouer className={nextDiff ? 'btn btn-ghost' : 'btn btn-primary'} autoFocus={!nextDiff} onClick={() => begin(r.step, r.diff)}>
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
            <span className="howto-pic">
              <Ico d={ICO_EYE} />
            </span>
            <span>
              <strong>Lis l’heure</strong>&nbsp;: la petite aiguille montre l’heure, la grande montre les minutes. Chaque chiffre du cadran vaut 5 minutes. Touche l’heure juste parmi trois.
            </span>
          </li>
          <li className="howto">
            <span className="howto-pic">
              <Ico d={ICO_HAND} />
            </span>
            <span>
              <strong>Place les aiguilles</strong>&nbsp;: une heure est donnée. Avance les aiguilles avec les boutons + et −, puis valide.
            </span>
          </li>
          <li className="howto">
            <span className="howto-pic">
              <Ico d={ICO_SPAN} />
            </span>
            <span>
              <strong>Les durées</strong> (dernière étape)&nbsp;: combien de temps s’est écoulé entre deux heures ? Compte jusqu’à l’heure pile, puis les heures, puis les minutes.
            </span>
          </li>
          <li className="howto howto-opt">
            <kbd className="kbd">1 2 3</kbd>
            <span>Au clavier&nbsp;: 1, 2 ou 3 pour choisir ; les flèches règlent les aiguilles ; Entrée valide.</span>
          </li>
        </ul>
      ) : view === 'scores' ? (
        <>
          <table className="hl-table">
            <caption className="sr-only">Meilleurs scores</caption>
            <thead>
              <tr>
                <th scope="col">Étape</th>
                {H_DIFFS.map((d) => (
                  <th key={d.id} scope="col">
                    {d.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {steps.map((s) => (
                <tr key={s}>
                  <th scope="row">{H_STEPS.find((x) => x.id === s)?.label}</th>
                  {H_DIFFS.map((d) => {
                    const b = loadHBest(s, d.id);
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
              clearHScores();
              setTick((t) => t + 1);
            }}
          >
            Effacer les scores
          </ConfirmButton>
        </>
      ) : view === 'progress' ? (
        <GameProgress game="horloge" />
      ) : (
        <SettingsRow settings={settings} onChange={change} />
      );
    return (
      <div className="desk" data-jeu="horloge">
        <main className="sheet">
          <div className="stage">
            <GameSub game="horloge" title={view === 'howto' ? 'Comment jouer' : view === 'scores' ? 'Scores' : view === 'progress' ? 'Mes progrès' : 'Réglages'} onBack={() => setView('main')}>
              {body}
            </GameSub>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="desk" data-jeu="horloge">
      <main className="sheet">
        <div className="stage">
          <GameMenu
            game="horloge"
            subject="Grandeurs et mesures"
            grade={gradeLabel(grade)}
            title="L’Horloge"
            beta
            phrase="Lis l’heure, place les aiguilles, calcule des durées."
            onHome={onHome}
            diff={{ options: H_DIFFS, value: diff, hint: H_DIFFS.find((d) => d.id === diff)?.hint, onChange: setDiff }}
            variant={{
              legend: 'Étape',
              value: String(etape),
              onChange: (v) => setEtape(Number(v) as HStep),
              options: steps.map((s) => {
                const b = loadHBest(s, diff);
                const h = H_STEPS.find((x) => x.id === s);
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
