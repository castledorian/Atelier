import { CannonIcon, InkEnemy } from './InkEnemy';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Sfx } from '../game/audio';
import { Game } from '../game/engine';
import { CourseGame } from '../game/course/engine';
import { MemoryGame } from '../game/memory/engine';
import { LexiqueGame } from '../game/lexique/engine';
import { levelOf } from '../game/grade';
import type { Grade } from '../game/grade';
import { PREVIEWS } from './Preview';
import type { PreviewGame, PreviewStep } from './Preview';
import { useDialog } from './Dialog';
import { Mailbox, PictureView } from './FacteurParts';
import type { MailboxState } from './FacteurParts';
import { WORDS } from '../game/facteur/words';
import { Board, FoldStage } from './PliageParts';
import { ClockFace, JumpsAid } from './HorlogeParts';
import { digitalOf, jumpsOf, wordsOf } from '../game/horloge/time';
import { ProgramView, RobotBoard } from './RobotParts';
import { run as robotRun } from '../game/robot/program';
import type { Level, Program } from '../game/robot/program';
import type { Time } from '../game/horloge/time';
import { CarteGame } from '../game/carte/engine';
import { scenesFor } from '../game/carte/places';
import { blank, foldAll, preimage } from '../game/pliage/fold';
import type { Step } from '../game/pliage/fold';

/**
 * Fenêtre d'extrait : s'ouvre par-dessus l'accueil comme un petit onglet. En haut, le jeu joué tout seul
 * (avec le son, coupable d'un clic) ; en dessous, le texte qui explique, étape par étape, sans jamais le recouvrir.
 * Les étapes ne défilent JAMAIS toutes seules : l'élève passe à la suivante quand il a fini de lire (bouton ou flèches).
 * La zone de texte a toujours la hauteur de l'étape la plus longue : la fenêtre ne change pas de taille d'une étape à l'autre.
 */
export default function PreviewWindow({ game, grade, onClose, onPlay }: { game: PreviewGame; grade: Grade | null; onClose: () => void; onPlay: () => void }) {
  const info = PREVIEWS[game];
  const [step, setStep] = useState(0);
  const [sound, setSound] = useState(true);
  const sfx = useMemo(() => new Sfx(), []);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastRef = useRef(info.steps.length - 1);
  lastRef.current = info.steps.length - 1;

  useEffect(() => {
    sfx.enabled = sound;
  }, [sfx, sound]);

  // Le jeu, joué tout seul dans la fenêtre
  useEffect(() => {
    sfx.unlock(); // le clic sur le « i » est le geste qui autorise le son
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (game === 'typing') {
      const g = new Game(canvas, sfx, { onGameOver: () => {}, onHint: () => {}, onCharge: () => {} });
      g.setBare(true);
      g.setDemoSound(true);
      g.startDemo();
      return () => g.destroy();
    }
    if (game === 'math') {
      const g = new CourseGame(canvas, sfx, { onOver: () => {} });
      g.setBare(true);
      g.startDemo(levelOf(grade), true);
      return () => g.destroy();
    }
    if (game === 'lexique') {
      const g = new LexiqueGame(canvas, sfx, { onOver: () => {} });
      g.setBare(true);
      g.setDemoSound(true);
      g.startDemo();
      return () => g.destroy();
    }
    if (game === 'carte') {
      const g = new CarteGame(canvas, sfx, { onOver: () => {}, onAnnounce: () => {} });
      g.setOptions({ shake: false, demoSound: true });
      g.setBare(true);
      g.startDemo(scenesFor(levelOf(grade))[0], levelOf(grade));
      return () => g.destroy();
    }
    if (game === 'memory') {
      const g = new MemoryGame(canvas, sfx, { onOver: () => {} });
      g.setGrade(levelOf(grade));
      g.setBare(true);
      g.setDemoSound(true);
      g.startDemo();
      return () => g.destroy();
    }
  }, [game, grade, sfx]);

  const last = info.steps.length - 1;
  const goTo = (k: number) => setStep(Math.max(0, Math.min(last, k)));

  // Chaque étape a son petit son (coupé si l'élève a mis le muet)
  useEffect(() => {
    sfx.play(info.steps[step].sound);
  }, [info, step, sfx]);

  // Fenêtre modale : focus piégé, reste de la page inerte, focus rendu au « i » à la fermeture (voir Dialog.tsx)
  useDialog(dialogRef);

  // Clavier : Échap ferme, flèches ← → changent d'étape
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        setStep((k) => Math.max(0, Math.min(lastRef.current, k + (e.key === 'ArrowRight' ? 1 : -1))));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const cur = info.steps[step];
  return (
    <div className="pw-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={dialogRef} className="pw" role="dialog" aria-modal="true" aria-labelledby="pw-title">
        <div className="pw-bar">
                    <span id="pw-title" className="pw-tab">
            Extrait · {info.title}
          </span>
          <button type="button" className="pw-icon" aria-pressed={sound} aria-label={sound ? 'Couper le son' : 'Activer le son'} onClick={() => setSound((v) => !v)}>
            <svg className="pw-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" />
              {sound ? <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /> : <path d="M16 9.5l5 5M21 9.5l-5 5" />}
            </svg>
            <span className="pw-icon-text">{sound ? 'Son' : 'Muet'}</span>
          </button>
          <button type="button" className="pw-icon" aria-label="Fermer l’extrait" onClick={onClose}>
            <svg className="pw-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <div data-game={game} className={`pw-view${game === 'spelling' || game === 'facteur' || game === 'pliage' || game === 'horloge' || game === 'robot' ? ' pw-doc' : ''}`}>
          {game === 'spelling' ? (
            <SpellingScene step={step} />
          ) : game === 'facteur' ? (
            <FacteurScene step={step} />
          ) : game === 'horloge' ? (
            <HorlogeScene step={step} />
          ) : game === 'robot' ? (
            <RobotScene step={step} />
          ) : game === 'pliage' ? (
            <PliageScene step={step} />
          ) : (
            <canvas ref={canvasRef} role="img" aria-label={`Extrait de ${info.title} : ${info.goal}`} />
          )}
        </div>

        <div className="pw-body">
          <p className="pw-goal">{info.goal}</p>
          <div className="pw-steps">
            <div key={step} className="pw-step" role="status" aria-live="polite">
              <StepText n={step + 1} step={cur} />
            </div>
            {/* les autres étapes, invisibles : elles donnent à la zone la hauteur de la plus longue */}
            {info.steps.map((s, k) => (
              <div key={s.title} className="pw-step pw-sizer" aria-hidden="true">
                <StepText n={k + 1} step={s} />
              </div>
            ))}
          </div>
          <div className="pw-dots" role="group" aria-label="Étapes de l’extrait">
            {info.steps.map((s, k) => (
              <button key={s.title} type="button" className={k === step ? 'on' : ''} aria-label={`Étape ${k + 1} : ${s.title}`} aria-current={k === step} onClick={() => goTo(k)} />
            ))}
          </div>
          <div className="pw-foot">
            <div className="pw-nav">
              <button type="button" className="btn btn-ghost" disabled={step === 0} onClick={() => goTo(step - 1)}>
                <span aria-hidden="true">←</span> Précédent
              </button>
              <span className="pw-count" aria-hidden="true">
                {step + 1} / {info.steps.length}
              </span>
              <button type="button" className="btn btn-ghost" disabled={step === last} onClick={() => goTo(step + 1)}>
                Suivant <span aria-hidden="true">→</span>
              </button>
            </div>
            <div className="pw-actions">
              <button ref={closeRef} type="button" className="btn btn-ghost" onClick={onClose}>
                Fermer
              </button>
              <button type="button" className="btn btn-primary" onClick={onPlay}>
                Jouer
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StepText({ n, step }: { n: number; step: PreviewStep }) {
  return (
    <>
      <p className="pw-step-title">
        <span className="pw-step-n">{n}</span> {step.title}
      </p>
      <p className="pw-step-text">{step.text}</p>
      <p className="pw-ex">
        <span className="pw-ex-label">Exemple</span> {step.example}
      </p>
    </>
  );
}

/**
 * Extrait de « Chasse aux fautes » : la créature écrit sa phrase, le mot fautif est entouré, la bonne écriture est choisie,
 * puis le canon tire et la phrase est corrigée. Même dessin que le jeu ; décor seulement, rien n'est cliquable.
 */
function SpellingScene({ step }: { step: number }) {
  const fixed = step >= 3;
  return (
    <div className="hx hx-demo" aria-hidden="true">
      <div className="hx-stage hx-tache" style={{ ['--foe' as string]: '60%' }}>
        <div className="hx-ground" />
        <div className="hx-me">
          <div key={fixed ? 'f' : 'a'} className={`hx-cannon${fixed ? ' fire' : ''}`}>
            <CannonIcon />
            {fixed && <span className="hx-flash" />}
          </div>
          <span className="hx-tag">Toi</span>
        </div>
        <div className="hx-foe">
          <span className="hx-tag hx-foe-tag">Gribouille</span>
          <div className="hx-foe-in" key={step === 0 ? 'in' : 'stay'}>
            <InkEnemy kind={0} mood={fixed ? 'dead' : step === 0 ? 'write' : step === 2 ? 'angry' : 'idle'} name="Gribouille" />
          </div>
        </div>
        {fixed && (
          <span className="hx-ball">
            <i />
          </span>
        )}
      </div>
      <div className="hx-sheet">
        <div className="hx-line">
          <span className="hx-w">Les</span>
          <span className="hx-w">enfants</span>
          {step < 2 && <span className={`hx-w${step === 1 ? ' hx-demo-point' : ''}`}>joue</span>}
          {step === 2 && <span className="hx-w hx-found">joue</span>}
          {fixed && (
            <span className="hx-w hx-fixed on">
              <span className="hx-was">joue</span>
              <span className="hx-right">jouent</span>
            </span>
          )}
          <span className="hx-w">dehors.</span>
        </div>
      </div>
      <div className="hx-choices" data-n="3" style={{ visibility: step === 2 ? 'visible' : 'hidden' }}>
        {['joue', 'jouent', 'joues'].map((c) => (
          <span key={c} className="hx-choice">
            {c}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Mots de l'extrait du « Facteur » : la vache, et deux mots qui commencent pareil. */
const F_DEMO = ['vélo', 'vach(e)', 'vis'].map((m) => WORDS.find((w) => w.mark === m)).filter((w) => w !== undefined);

/** Extrait du « Facteur » : même dessin que le jeu (tapis, colis, boîtes aux lettres) ; décor seulement, rien n'est cliquable. */
function FacteurScene({ step }: { step: number }) {
  const target = F_DEMO[1];
  const state = (k: number): MailboxState => {
    if (step < 2) return 'idle';
    if (step === 2) return k === 0 ? 'no' : 'idle';
    return k === 1 ? 'ok' : k === 0 ? 'off' : 'idle';
  };
  return (
    <div className="fct pw-fct" aria-hidden="true" style={{ ['--ride' as string]: '44s' }}>
      <div className="fct-belt">
        {target && (
          <div key={step === 3 ? 'sent' : 'ride'} className={step === 3 ? 'fct-parcel pw-fct-sent' : 'fct-parcel pw-fct-ride'}>
            <PictureView word={target} />
          </div>
        )}
      </div>
      <div className={`fct-boxes${step === 0 ? ' pw-fct-dim' : ''}`}>
        {F_DEMO.map((w, k) => (
          <Mailbox key={w.mark} i={k} word={w} state={state(k)} />
        ))}
      </div>
    </div>
  );
}

const H_A: Time = { h: 3, m: 30 };
const H_B: Time = { h: 7, m: 15 };
const H_FROM: Time = { h: 8, m: 45 };

/** Extrait de « L'Horloge » : le même cadran que le jeu, une scène par étape ; décor seulement, rien n'est cliquable. */
function HorlogeScene({ step }: { step: number }) {
  const shown: Time = step === 0 || step === 1 ? H_A : step === 2 ? { h: 7, m: 0 } : step === 3 ? { h: 7, m: 30 } : H_FROM;
  return (
    <div className="pw-hl" aria-hidden="true">
      {step === 4 ? (
        <>
          <div className="pw-hl-two">
            <ClockFace small time={H_FROM} face="hours" label="" />
            <ClockFace small time={{ h: 12, m: 30 }} face="hours" label="" />
          </div>
          <JumpsAid jumps={jumpsOf(H_FROM, 225)} reveal />
        </>
      ) : (
        <>
          <ClockFace time={shown} face="all" ghost={step === 3 ? H_B : null} label="" />
          {step === 1 && (
            <p className="pw-hl-line">
              <strong>{digitalOf(H_A)}</strong> · {wordsOf(H_A)}
            </p>
          )}
          {step >= 2 && step <= 3 && (
            <p className="pw-hl-line">
              Place : <strong>{digitalOf(H_B)}</strong> · {wordsOf(H_B)}
            </p>
          )}
        </>
      )}
    </div>
  );
}

const R_LEVEL: Level = { w: 5, h: 5, walls: ['1,1', '3,3', '3,2', '0,2'], start: { x: 1, y: 4, dir: 0 }, goal: { x: 3, y: 1 } };
const R_PROG: Program = ['F', 'F', 'F', 'R', 'F', 'F', 'L'];
const R_LOOP_LEVEL: Level = { w: 5, h: 5, walls: ['1,2', '2,1', '3,0', '0,1', '4,2', '0,3', '4,4', '1,0'], start: { x: 0, y: 4, dir: 0 }, goal: { x: 3, y: 1 } };
const R_LOOP_PROG: Program = [{ rep: 3, body: ['F', 'R', 'F', 'L'] }];

/** Extrait de « Le robot » : le même plateau et les mêmes cartes que le jeu, une scène par étape ; décor seulement, rien n'est cliquable. */
function RobotScene({ step }: { step: number }) {
  const loop = step === 4;
  const level = loop ? R_LOOP_LEVEL : R_LEVEL;
  const prog = loop ? R_LOOP_PROG : step === 0 ? [] : step === 1 ? R_PROG.slice(0, 4) : R_PROG;
  const states = robotRun(level, step === 0 ? [] : prog).states;
  const at = step >= 2 && !loop ? states[states.length - 1] : step === 4 ? states[states.length - 1] : states[0];
  return (
    <div className="pw-rb" aria-hidden="true">
      <RobotBoard level={level} robot={at} hands={step <= 1} trail={step === 3 ? [{ x: 1, y: 4 }, { x: 1, y: 3 }, { x: 1, y: 2 }] : undefined} label="" />
      {step >= 1 && <ProgramView program={prog} open={null} now={null} readOnly />}
    </div>
  );
}

const P_FOLDS: Step[] = [
  { kind: 'fold', dir: 'L' },
  { kind: 'fold', dir: 'T' },
];

/** Extrait de « Pliage » : mêmes pièces que le jeu (feuille qui se plie, plateau) ; décor seulement, rien n'est cliquable. */
function PliageScene({ step }: { step: number }) {
  const folded = useMemo(() => foldAll(4, P_FOLDS), []);
  const answer = useMemo(() => (folded ? preimage(folded, [{ r: 0, c: 0 }]) : []), [folded]);
  const heart = useMemo(() => {
    const ink = blank(4);
    for (const [r, c] of [[0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [1, 3], [2, 1], [2, 2], [3, 1], [3, 2]]) ink[r][c] = true;
    return ink;
  }, []);
  const half = useMemo(() => {
    const ink = blank(4);
    for (const [r, c] of [[0, 0], [1, 0], [1, 1], [2, 1], [3, 0]]) ink[r][c] = true;
    return ink;
  }, []);
  const noop = () => {};
  return (
    <div className="pw-plg" aria-hidden="true">
      {step <= 1 && (
        <FoldStage key={step} n={4} steps={step === 0 ? P_FOLDS.slice(0, 1) : P_FOLDS} stamps={step === 0 ? [] : [{ r: 0, c: 0 }]} last={step === 0 ? { h: 4, w: 2 } : { h: 2, w: 2 }} slow={false} captions={false} onDone={noop} />
      )}
      {step === 2 && <Board kind="tampon" n={4} mode="none" label="" picks={new Set(answer.map((p) => `${p.r},${p.c}`))} creases={[{ x1: 2, y1: 0, x2: 2, y2: 4, step: 1 }, { x1: 0, y1: 2, x2: 4, y2: 2, step: 2 }]} />}
      {step === 3 && <Board key="fold" kind="pli" n={4} mode="none" label="" ink={heart} fold={{ line: { t: 'v', k: 2 }, ok: true, run: 1, slow: true }} />}
      {step === 4 && <Board kind="miroir" n={4} mode="none" label="" ink={half} axis={{ t: 'v', k: 2 }} />}
    </div>
  );
}
