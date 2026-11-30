import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { BackButton } from '../components/BackButton';
import { ConfirmButton } from '../components/ConfirmButton';
import { GameProgress } from '../components/GameProgress';
import { PauseDialog, useAutoPause } from '../components/PauseDialog';
import { SettingsRow, StampTitle } from '../components/MenuParts';
import { Board, FoldStage, lastShape } from '../components/PliageParts';
import { Sfx } from '../game/audio';
import { feedBoss } from '../game/boss/state';
import { inkBurstOn, shakeEl } from '../game/fx';
import { effectiveGrade, gradeLabel, levelOf } from '../game/grade';
import { newRunId } from '../game/history';
import { addLog } from '../game/progress';
import { allLines, keyOf } from '../game/pliage/fold';
import type { Cell, Ink, Line } from '../game/pliage/fold';
import { LIVES, PLI_TIERS, P_DIFFS, P_MODES, PliageGame, ROUNDS, pBoard } from '../game/pliage/rounds';
import type { Outcome, PMode, PResult } from '../game/pliage/rounds';
import { clearPScores, loadPBest, loadPPrefs, savePPrefs, savePResult } from '../game/pliage/scores';
import type { Diff } from '../game/scoring';
import { loadSettings, saveSettings } from '../game/storage';
import type { Settings } from '../game/storage';
import { dropCave } from '../server/student';
import type { SessionInfo, StudentAccount } from '../server/types';

/**
 * « Pliage » — la géométrie du pli et de la symétrie, en trois jeux (voir src/game/pliage/rounds.ts) :
 * Plie, tamponne, déplie · Le bon pli · Le miroir.
 * Les règles, les niveaux et le barème sont dans le moteur (testé) ; cet écran ne fait qu'afficher et transmettre les touches.
 * Les scores et « Mes progrès » restent sur l'appareil (aucun envoi au serveur pour l'instant).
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
/** prep : la feuille se plie · answer : à toi · fold : le pli se fait · verdict : bravo ou correction */
type Step = 'prep' | 'answer' | 'fold' | 'verdict';

const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n);
const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const parse = (k: string): Cell => {
  const [r, c] = k.split(',').map(Number);
  return { r, c };
};
const NEXT_DIFF: Record<Diff, Diff | null> = { apprenti: 'standard', standard: 'expert', expert: null };
const DIAGS: Line[] = [
  { t: 'd1', k: 0 },
  { t: 'd2', k: 0 },
];

/** La figure, décrite en mots pour les lecteurs d'écran. */
function figureText(ink: Ink): string {
  return ink
    .map((row, r) => {
      const cols = row.flatMap((v, c) => (v ? [c + 1] : []));
      return `Ligne ${r + 1} : ${cols.length ? `encre en colonne ${cols.join(', ')}` : 'rien'}.`;
    })
    .join(' ');
}

export default function Pliage({ account, onHome }: Props) {
  const [phase, setPhase] = useState<Phase>('menu');
  const [view, setView] = useState<MenuView>('main');
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const prefs = useMemo(loadPPrefs, []);
  const [mode, setMode] = useState<PMode>(prefs.mode);
  const [diff, setDiff] = useState<Diff>(prefs.diff);
  const grade = levelOf(effectiveGrade(account?.student.id ?? null));
  const [sfx] = useState(() => new Sfx());
  const gameRef = useRef<PliageGame | null>(null);
  const timer = useRef(0);
  const runs = useRef(0);
  const pending = useRef<Outcome | null>(null);
  const guard = useRef(0);
  const [, setTick] = useState(0);

  const [step, setStep] = useState<Step>('prep');
  const [paused, setPaused] = useState(false);
  const pausedAt = useRef(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const [skip, setSkip] = useState(0);
  const [picks, setPicks] = useState<ReadonlySet<string>>(new Set());
  const [reveal, setReveal] = useState(false);
  const [aim, setAim] = useState<Line | null>(null);
  const [fold, setFold] = useState<{ line: Line; ok: boolean; run: number; slow: boolean } | null>(null);
  const [bad, setBad] = useState<Cell[]>([]);
  const [say, setSay] = useState<{ text: string; ok: boolean | null }>({ text: '', ok: null });
  const [replay, setReplay] = useState(0);
  const [result, setResult] = useState<{ r: PResult; record: boolean; prev: number } | null>(null);
  const live = useRef({ phase, step, settings, paused, overAt: 0 });
  live.current = { ...live.current, phase, step, settings, paused };

  useEffect(() => {
    document.documentElement.dataset.text = settings.textSize;
    document.documentElement.dataset.comfort = settings.comfort ? 'on' : 'off';
    sfx.enabled = settings.sound;
  }, [settings, sfx]);
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      window.clearTimeout(guard.current);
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

  /** Nouvelle feuille : tout remis à zéro ; le chronomètre démarre quand la feuille est prête. */
  const startRound = (g: PliageGame) => {
    window.clearTimeout(timer.current);
    window.clearTimeout(guard.current);
    pending.current = null;
    setPicks(new Set());
    setReveal(false);
    setAim(null);
    setFold(null);
    setBad([]);
    setSay({ text: '', ok: null });
    setReplay((k) => k + 1);
    if (g.round.mode === 'tampon') setStep('prep');
    else {
      g.begin(performance.now());
      setStep('answer');
    }
    setTick((t) => t + 1);
  };

  const begin = (m: PMode, d: Diff) => {
    sfx.unlock();
    setPaused(false);
    savePPrefs(m, d);
    setMode(m);
    setDiff(d);
    const g = new PliageGame(m, grade, d);
    gameRef.current = g;
    setResult(null);
    setPhase('play');
    startRound(g);
    sfx.play('start');
  };

  const toMenu = useCallback(() => {
    window.clearTimeout(timer.current);
    window.clearTimeout(guard.current);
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

  const finish = (g: PliageGame) => {
    const r = g.result;
    const prev = loadPBest(r.mode, r.grade, r.diff)?.score ?? 0;
    const saved = savePResult(r);
    setResult({ r, record: saved.record && prev > 0, prev });
    live.current.overAt = performance.now();
    setPhase('over');
    sfx.play('victory');
    if (r.rounds > 0) {
      addLog('pliage', { t: Date.now(), ok: r.correct, err: r.wrong, score: r.score, board: pBoard(r.mode, r.grade, r.diff) });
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

  // ───── Plie, tamponne, déplie et Le miroir : les cases touchées ─────
  const settleCells = (set: ReadonlySet<string>) => {
    const g = gameRef.current;
    if (!g) return;
    const r = g.round;
    const o = g.submitCells([...set].map(parse), performance.now());
    setReveal(true);
    setStep('verdict');
    if (o.kind === 'ok') {
      sfx.play('correct');
      inkBurstOn(stageRef.current, stageRef.current?.querySelector('.plg-board') ?? null, { red: o.first });
      shakeEl(stageRef.current, false);
      setSay({ text: o.first ? `Bravo ! +${fmt(o.points)}` : `Réussi ! +${fmt(o.points)}`, ok: true });
      if (r.mode === 'miroir') {
        // la preuve : on plie la figure sur son axe, les deux moitiés se recouvrent
        pending.current = o;
        setFold({ line: r.axis, ok: true, run: ++runs.current, slow: false });
        setStep('fold');
        guardFold(false);
      } else later(1500, advance);
    } else {
      sfx.play('error');
      shakeEl(stageRef.current);
      setSay({ text: r.mode === 'tampon' ? 'Pas tout à fait : les cases en pointillé étaient à tacher.' : 'Pas tout à fait : les cases en pointillé étaient à dessiner.', ok: false });
    }
    setTick((t) => t + 1);
  };

  const tapCell = (c: Cell) => {
    const g = gameRef.current;
    if (!g || live.current.step !== 'answer') return;
    const r = g.round;
    if (r.mode === 'pli') return;
    sfx.unlock();
    const k = keyOf(c);
    const next = new Set(picks);
    if (next.has(k)) next.delete(k);
    else next.add(k);
    setPicks(next);
    sfx.play('select');
    // sauf en Apprenti (bouton « Déplier »), la réponse part dès qu'on a posé le bon nombre de cases
    if (diff !== 'apprenti' && next.size === r.answer.length) settleCells(next);
  };

  // ───── Le bon pli : une ligne, ou « aucun pli ne marche » ─────
  const settleLine = (o: Outcome) => {
    const g = gameRef.current;
    if (!g || g.round.mode !== 'pli') return;
    const r = g.round;
    setFold(null);
    if (o.kind === 'ok') {
      sfx.play('correct');
      inkBurstOn(stageRef.current, stageRef.current?.querySelector('.plg-board') ?? null, { red: true });
      shakeEl(stageRef.current, false);
      setSay({ text: r.none ? `Bien vu : aucun pli ne marche ! +${fmt(o.points)}` : o.first ? `Les deux moitiés se recouvrent ! +${fmt(o.points)}` : `Voilà ! +${fmt(o.points)}`, ok: true });
      setStep('verdict');
      later(1400, advance);
    } else if (o.retry) {
      sfx.play('error');
      shakeEl(stageRef.current);
      setSay({ text: 'Les deux moitiés ne se recouvrent pas : regarde les cases rouges, et essaie une autre ligne.', ok: false });
      setStep('answer');
    } else {
      sfx.play('error');
      shakeEl(stageRef.current);
      setSay({ text: r.none ? 'Cette figure n’a aucun axe de symétrie.' : 'Les deux moitiés ne se recouvrent pas. Regarde un pli qui marche.', ok: false });
      setBad([]);
      const good = r.valid[0];
      if (good) setFold({ line: good, ok: true, run: ++runs.current, slow: true });
      setStep('verdict');
    }
    setTick((t) => t + 1);
  };

  const pickLine = (l: Line | 'none') => {
    const g = gameRef.current;
    if (!g || live.current.step !== 'answer' || g.round.mode !== 'pli') return;
    sfx.unlock();
    const o = g.submitLine(l, performance.now());
    pending.current = o;
    setBad(o.kind === 'no' ? o.bad : []);
    if (l === 'none') {
      settleLine(o);
      return;
    }
    setAim(null);
    setFold({ line: l, ok: o.kind === 'ok', run: ++runs.current, slow: diff === 'apprenti' });
    setStep('fold');
    guardFold(diff === 'apprenti');
    sfx.play('page');
  };

  /** Si l'animation d'un pli ne se termine jamais (onglet en veille, poste très lent), la partie continue quand même. */
  const guardFold = (slow: boolean) => {
    window.clearTimeout(guard.current);
    guard.current = window.setTimeout(() => onFoldEnd(), slow ? 3800 : 2900);
  };

  const onFoldEnd = () => {
    window.clearTimeout(guard.current);
    const g = gameRef.current;
    const o = pending.current;
    if (!g || !o) return;
    pending.current = null;
    if (g.round.mode === 'miroir') later(700, advance);
    else settleLine(o);
  };

  // clavier : Échap ou P = pause ; Entrée = « Suite » quand la correction est affichée ; en fin de partie, R = rejouer
  useEffect(() => {
    if (phase !== 'play' && phase !== 'over') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (phase === 'over') {
        if ((e.key === 'r' || e.key === 'R') && result && performance.now() - live.current.overAt > 550) {
          e.preventDefault();
          begin(result.r.mode, result.r.diff);
        }
        return;
      }
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (live.current.paused) return;
        e.preventDefault();
        pause();
      } else if (live.current.paused) return;
      else if (e.key === 'Enter' && live.current.step === 'verdict' && gameRef.current && say.ok === false) {
        e.preventDefault();
        advance();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, toMenu, say.ok, result]);

  // ───────────── Partie ─────────────
  const g = gameRef.current;
  if (phase === 'play' && g && !g.over) {
    const r = g.round;
    const need = r.mode === 'pli' ? 0 : r.answer.length;
    const apprenti = diff === 'apprenti';
    const canTap = step === 'answer' && !paused;
    const lives = LIVES[diff];
    const shownCreases = r.mode === 'tampon' && (diff !== 'expert' || step === 'verdict') ? r.creases : undefined;
    const whole: Ink | undefined =
      r.mode === 'miroir' && fold
        ? r.given.map((row, y) => row.map((v, x) => v || r.answer.some((p) => p.r === y && p.c === x)))
        : undefined;
    const board =
      r.mode === 'tampon' ? (
        <Board
          kind="tampon"
          n={r.n}
          mode="cells"
          label={`Feuille dépliée de ${r.n} sur ${r.n} cases. Touche les cases où l’encre apparaîtra.`}
          picks={picks}
          reveal={reveal ? r.answer : null}
          creases={shownCreases}
          numbered={apprenti}
          disabled={!canTap}
          onCell={tapCell}
        />
      ) : r.mode === 'miroir' ? (
        <Board
          kind="miroir"
          n={r.n}
          mode="cells"
          label={`Figure de ${r.n} sur ${r.n} cases : dessine l’autre moitié.`}
          ink={whole ?? r.given}
          picks={whole ? undefined : picks}
          reveal={reveal && !whole ? r.answer : null}
          axis={r.axis}
          fold={fold}
          disabled={!canTap}
          onCell={tapCell}
          onFoldEnd={onFoldEnd}
        />
      ) : (
        <Board
          kind="pli"
          n={r.n}
          mode="lines"
          label="Figure sur papier quadrillé. Choisis la ligne de pliage."
          ink={r.ink}
          lines={allLines(r.n).filter((l) => l.t === 'v' || l.t === 'h')}
          aim={step === 'answer' ? aim : null}
          fold={fold}
          bad={bad}
          disabled={!canTap}
          onAim={setAim}
          onLine={pickLine}
          onFoldEnd={onFoldEnd}
        />
      );
    const asked =
      r.mode === 'tampon' ? (
        <>
          Où sera l’encre une fois la feuille dépliée ? Touche <strong>{need}</strong> case{need > 1 ? 's' : ''}.
        </>
      ) : r.mode === 'miroir' ? (
        <>
          Dessine l’autre moitié, comme dans un miroir : touche <strong>{need}</strong> cases.
        </>
      ) : (
        <>Sur quelle ligne plier pour que les deux moitiés se recouvrent ?{r.canNone ? ' Parfois, aucun pli ne marche.' : ''}</>
      );
    const diagOk = r.mode === 'pli' && PLI_TIERS[grade][r.tier].axes.includes('diag');
    return (
      <div className="desk">
        <main className="sheet">
          <div ref={stageRef} className="stage plg" data-mode={mode}>
            <div className="plg-top">
              <BackButton label="Menu" onClick={pause} />
              <div className="plg-prog" role="progressbar" aria-label="Feuilles" aria-valuemin={0} aria-valuemax={ROUNDS} aria-valuenow={Math.min(g.index, ROUNDS)}>
                <span style={{ width: `${Math.round((Math.min(g.index, ROUNDS) / ROUNDS) * 100)}%` }} />
              </div>
              {lives !== null && (
                <span className="plg-lives" role="img" aria-label={`${g.lives} vie${(g.lives ?? 0) > 1 ? 's' : ''} sur ${lives}`}>
                  {Array.from({ length: lives }, (_, k) => (
                    <span key={k} className={k < (g.lives ?? 0) ? '' : 'is-lost'}>
                      ♥
                    </span>
                  ))}
                </span>
              )}
              <div className="plg-score" aria-label={`Score ${g.points}`}>
                {g.mult > 1 && <b className="plg-mult">×{g.mult}</b>} {fmt(g.points)}
              </div>
            </div>
            <p className="plg-ask">{asked}</p>
            {r.mode === 'pli' && <p className="sr-only">{figureText(r.ink)}</p>}
            {r.mode === 'miroir' && <p className="sr-only">{figureText(r.given)}</p>}
            <div className="plg-zone" data-two={r.mode === 'tampon' ? '' : undefined}>
              <div className="plg-in">
              {r.mode === 'tampon' && (
                <FoldStage
                  key={`${g.index}-${replay}`}
                  n={r.n}
                  steps={r.steps}
                  stamps={r.stamps}
                  last={lastShape(r.n, r.steps)}
                  slow={apprenti}
                  captions={diff !== 'expert'}
                  skip={skip}
                  onDone={() => {
                    if (live.current.step === 'prep' && gameRef.current) {
                      gameRef.current.begin(performance.now());
                      setStep('answer');
                    }
                  }}
                />
              )}
              {board}
              </div>
            </div>
            <div className="plg-actions">
              {step === 'prep' && r.mode === 'tampon' && (
                <button type="button" className="btn btn-ghost" onClick={() => setSkip((k) => k + 1)}>
                  Passer ▸
                </button>
              )}
              {step === 'answer' && r.mode !== 'pli' && (
                <>
                  <span className="plg-count" aria-live="polite">
                    Cases : <strong>{picks.size}</strong> / {need}
                  </span>
                  {r.mode === 'tampon' && (
                    <button type="button" className="btn btn-ghost" onClick={() => setReplay((k) => k + 1)}>
                      <span aria-hidden="true">⟲</span> Revoir le pliage
                    </button>
                  )}
                  <button type="button" className="btn btn-ghost" disabled={picks.size === 0} onClick={() => setPicks(new Set())}>
                    Effacer
                  </button>
                  {apprenti && (
                    <button type="button" className="btn btn-primary" disabled={picks.size !== need} onClick={() => settleCells(picks)}>
                      {r.mode === 'tampon' ? 'Déplier ✓' : 'Valider ✓'}
                    </button>
                  )}
                </>
              )}
              {step === 'answer' && r.mode === 'pli' && (
                <>
                  {diagOk &&
                    DIAGS.map((l) => (
                      <button key={l.t} type="button" className="btn btn-ghost plg-diag" onFocus={() => setAim(l)} onBlur={() => setAim(null)} onPointerEnter={() => setAim(l)} onPointerLeave={() => setAim(null)} onClick={() => pickLine(l)}>
                        {l.t === 'd1' ? '↘ Diagonale' : '↗ Diagonale'}
                      </button>
                    ))}
                  {r.canNone && (
                    <button type="button" className="btn btn-ghost" onClick={() => pickLine('none')}>
                      Aucun pli ne marche
                    </button>
                  )}
                </>
              )}
              {step === 'verdict' && say.ok === false && r.mode === 'tampon' && (
                <button type="button" className="btn btn-ghost" onClick={() => setReplay((k) => k + 1)}>
                  <span aria-hidden="true">⟲</span> Revoir le pliage
                </button>
              )}
              {step === 'verdict' && say.ok === false && (
                <button type="button" className="btn btn-primary" autoFocus onClick={advance}>
                  Suite →
                </button>
              )}
            </div>
            <p className="plg-say" data-ok={say.ok === null ? undefined : String(say.ok)} role="status" aria-live="polite">
              {say.text}
            </p>
          </div>
          {paused && (
            <PauseDialog
              settings={settings}
              onChange={change}
              onResume={resume}
              onRestart={() => begin(mode, diff)}
              onMenu={toMenu}
              onHome={onHome}
            />
          )}
        </main>
      </div>
    );
  }

  // ───────────── Fin ─────────────
  if (phase === 'over' && result) {
    const { r, record } = result;
    const nextDiff = r.stars >= 2 && !r.noLives ? NEXT_DIFF[r.diff] : null;
    return (
      <div className="desk">
        <main className="sheet">
          <div className="stage">
            <div className="overlay">
              <section className="card card-game w-full max-w-[560px]" aria-labelledby="plg-over">
                <div className="card-top">
                  <BackButton label="Menu" onClick={toMenu} />
                </div>
                <h2 id="plg-over" className="title-sm">
                  {r.noLives ? 'Plus de vies, mais bien essayé !' : r.stars === 3 ? 'Bravo, quel plieur !' : r.stars === 2 ? 'Très bien !' : 'Bien joué !'}
                </h2>
                <p className="plg-stars" aria-label={`${r.stars} étoile${r.stars > 1 ? 's' : ''} sur 3`}>
                  {stars(r.stars)}
                </p>
                <div className="rule" aria-hidden="true" />
                <p className="text-[18px] leading-snug">
                  Du premier coup : <strong>{r.firstTry}</strong> feuille{r.firstTry > 1 ? 's' : ''} sur {r.rounds}.
                </p>
                <p className="mt-1 text-[16px]">
                  Score : <strong>{fmt(r.score)}</strong>
                  {record && <span className="text-ribbon"> · nouveau record !</span>}
                </p>
                <p className="mt-1 text-[14px] text-ink/75">
                  Plus longue série : {r.bestStreak} · Temps moyen : {r.avgSeconds.toFixed(1).replace('.', ',')} s
                </p>
                <div className="mt-[var(--sp)] grid gap-3">
                  {nextDiff && (
                    <button type="button" className="btn btn-primary" autoFocus onClick={() => begin(r.mode, nextDiff)}>
                      Essayer {P_DIFFS.find((d) => d.id === nextDiff)?.label} →
                    </button>
                  )}
                  <button type="button" className={nextDiff ? 'btn btn-ghost' : 'btn btn-primary'} autoFocus={!nextDiff} onClick={() => begin(r.mode, r.diff)}>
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
            <kbd className="kbd">▤</kbd>
            <span>
              <strong>Plie, tamponne, déplie</strong>&nbsp;: la feuille se plie et une tache d’encre la traverse. Touche les cases où l’encre sera une fois la feuille dépliée.
            </span>
          </li>
          <li className="howto">
            <kbd className="kbd">⌇</kbd>
            <span>
              <strong>Le bon pli</strong>&nbsp;: trouve la ligne qui plie la figure en deux moitiés qui se recouvrent. Appuie sur un trait, glisse si besoin, puis lâche.
            </span>
          </li>
          <li className="howto">
            <kbd className="kbd">◧</kbd>
            <span>
              <strong>Le miroir</strong>&nbsp;: la moitié d’une figure est dessinée. Dessine l’autre, comme dans un miroir.
            </span>
          </li>
          <li className="howto">
            <kbd className="kbd">⚡</kbd>
            <span>Pas de devinette : chaque feuille se résout en réfléchissant. Plus tu es rapide et juste, plus tu gagnes de points.</span>
          </li>
          <li className="howto howto-opt">
            <kbd className="kbd">Tab</kbd>
            <span>Au clavier&nbsp;: Tab pour changer de case, Entrée ou Espace pour la toucher.</span>
          </li>
        </ul>
      ) : view === 'scores' ? (
        <>
          <table className="plg-table">
            <caption className="sr-only">Meilleurs scores, {gradeLabel(grade)}</caption>
            <thead>
              <tr>
                <th scope="col">Jeu ({gradeLabel(grade)})</th>
                {P_DIFFS.map((d) => (
                  <th key={d.id} scope="col">
                    {d.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {P_MODES.map((m) => (
                <tr key={m.id}>
                  <th scope="row">{m.label}</th>
                  {P_DIFFS.map((d) => {
                    const b = loadPBest(m.id, grade, d.id);
                    return <td key={d.id}>{b ? `${stars(b.stars)} ${fmt(b.score)}` : '–'}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <ConfirmButton className="btn btn-ghost mt-3" confirm="Sûr ?" onConfirm={() => { clearPScores(); setTick((t) => t + 1); }}>
            Effacer les scores
          </ConfirmButton>
        </>
      ) : view === 'progress' ? (
        <GameProgress game="pliage" />
      ) : (
        <SettingsRow settings={settings} onChange={change} />
      );
    return (
      <div className="desk">
        <main className="sheet">
          <div className="stage">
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
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="desk">
      <main className="sheet">
        <div className="stage">
          <div className="overlay">
            <section className="card card-game card-menu card-compact w-full max-w-[600px]" aria-labelledby="game-title">
              <div className="menu-a">
                <div className="card-top">
                  <BackButton onClick={onHome} />
                </div>
                <p className="eyebrow">Géométrie · {gradeLabel(grade)}</p>
                <StampTitle id="game-title" beta label="Pliage" lines={[{ text: 'PLIAGE' }]} />
                <div className="rule" aria-hidden="true" />
                <p className="tagline menu-opt">Plie, tamponne, déplie : où sera l’encre&nbsp;?</p>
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
                  {P_DIFFS.map((d) => (
                    <button key={d.id} type="button" role="radio" aria-checked={diff === d.id} className="seg-b" onClick={() => setDiff(d.id)}>
                      {d.label}
                    </button>
                  ))}
                </div>
                <p className="menu-hint mt-1 text-[14px] leading-snug text-ink/75">{P_DIFFS.find((d) => d.id === diff)?.hint}</p>
                <h2 className="subhead mt-[var(--sp)]">Choisis ton jeu</h2>
                <div className="games games-levels" data-n="3">
                  {P_MODES.map((m) => {
                    const b = loadPBest(m.id, grade, diff);
                    return (
                      <button key={m.id} type="button" className="gcard" autoFocus={m.id === mode} onFocus={() => setMode(m.id)} onClick={() => begin(m.id, diff)}>
                        <span className="gcard-name">{m.label}</span>
                        <span className="gcard-text">{m.hint}</span>
                        <span className="gcard-go">{b ? `${stars(b.stars)} · ${fmt(b.score)}` : 'Jouer →'}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
