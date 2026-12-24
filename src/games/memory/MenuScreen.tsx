import { HowPic } from '../../components/HowPic';
import { ConfirmButton } from '../../components/ConfirmButton';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { GameMenu, GameSub } from '../../components/GameMenu';
import { GameProgress } from '../../components/GameProgress';
import { MEM_DIFFS, memBoard, MODES, PAGES } from '../../game/memory/rounds';
import type { MemDiff, Mode } from '../../game/memory/rounds';
import { clearMemoryScores, loadMemoryScores, loadProgress } from '../../game/memory/scores';
import type { MemoryScore } from '../../game/memory/scores';
import { gradeLabel } from '../../game/grade';
import type { Grade } from '../../game/grade';
import type { Settings } from '../../game/storage';
import type { StudentAccount } from '../../server/types';
import type { MenuView } from './types';
import { fmt } from './helpers';
import { SettingsRow } from '../../components/MenuParts';
import { Board, LocalTable } from './Tables';

// ───────────────────────── Menu ─────────────────────────

export interface MenuProps {
  view: MenuView;
  setView: (v: MenuView) => void;
  grade: Grade;
  mode: Mode;
  setMode: (m: Mode) => void;
  diff: MemDiff;
  setDiff: (d: MemDiff) => void;
  settings: Settings;
  account: StudentAccount | null;
  onChange: (p: Partial<Settings>) => void;
  onStart: (m: Mode) => void;
  startPage: number;
  setStartPage: (p: number) => void;
  onHome: () => void;
}

export function MenuScreen({ view, setView, grade, mode, setMode, diff, setDiff, settings, account, onChange, onStart, startPage, setStartPage, onHome }: MenuProps) {
  const [sMode, setSMode] = useState<Mode>(mode);
  const [sDiff, setSDiff] = useState<MemDiff>(diff);
  const sBoard = memBoard(sMode, sDiff);
  const [scores, setScores] = useState<MemoryScore[]>(() => loadMemoryScores(sBoard));
  useEffect(() => {
    setScores(loadMemoryScores(sBoard));
  }, [sBoard, view]);
  const board = memBoard(mode, diff);

  if (view !== 'main') {
    const titles = { howto: 'Comment jouer', scores: 'Scores', progress: 'Mes progrès', settings: 'Réglages' } as const;
    let body: ReactNode = null;
    if (view === 'howto') {
      body = (
        <ul className="howto-list">
          <li className="howto">
            <HowPic id="oeil" />
            <span>
              <strong>La Suite</strong>&nbsp;: refais la suite des taches, qui s’allonge d’une tache à chaque réussite. <strong>Les Cases</strong>&nbsp;: retrouve leurs places.
            </span>
          </li>
          <li className="howto">
            <HowPic id="coeur" />
            <span>Une erreur coûte une vie (5 en Apprenti, 3 sinon). Une page sans erreur en rend une&nbsp;!</span>
          </li>
          <li className="howto howto-opt">
            <kbd className="kbd kbd-sym">← ↑ ↓ →</kbd>
            <span>Au clavier&nbsp;: flèches et Entrée (chiffres 1 à 9 pour La Suite).</span>
          </li>
          <li className="howto howto-opt">
            <kbd className="kbd">Échap</kbd>
            <span>Pause (ou bouton en haut à droite).</span>
          </li>
        </ul>
      );
    } else if (view === 'scores') {
      body = (
        <>
          <div className="seg mb-2" role="tablist" aria-label="Mode">
            {MODES.map((m) => (
              <button key={m.id} type="button" role="tab" aria-selected={sMode === m.id} className="seg-b" onClick={() => setSMode(m.id)}>
                {m.label}
              </button>
            ))}
          </div>
          <div className="seg mb-2" role="tablist" aria-label="Difficulté">
            {MEM_DIFFS.map((d) => (
              <button key={d.id} type="button" role="tab" aria-selected={sDiff === d.id} className="seg-b" onClick={() => setSDiff(d.id)}>
                {d.label}
              </button>
            ))}
          </div>
          <LocalTable scores={scores} limit={6} mode={sMode} />
          {account && <Board account={account} board={sBoard} refreshKey="menu" />}
          {scores.length > 0 && (
            <ConfirmButton className="btn btn-ghost mt-3" confirm="Sûr ?" onConfirm={() => setScores(clearMemoryScores(sBoard))}>
              Effacer les scores
            </ConfirmButton>
          )}
        </>
      );
    } else if (view === 'progress') {
      body = (
        <GameProgress
          game="memory"
          extra={
            <section aria-labelledby="prog-pages" className="prog-rules">
              <h3 id="prog-pages" className="subhead">
                Tes pages du cahier ({MEM_DIFFS.find((d) => d.id === diff)?.label})
              </h3>
              <ul className="prog-list">
                {MODES.map((m) => {
                  const pr = loadProgress(memBoard(m.id, diff));
                  return (
                    <li key={m.id} className="prog-rule" data-status={pr.stamps >= PAGES ? 'acquise' : 'progres'}>
                      <div className="prog-rule-head">
                        <strong>{m.label}</strong>
                        <span className="prog-badge" role="img" aria-label={`Tampons : ${pr.stamps} sur ${PAGES}`}>
                          {Array.from({ length: PAGES }, (_, k) => (k < pr.stamps ? '●' : '○')).join(' ')}
                        </span>
                      </div>
                      <p className="prog-parade">
                        {pr.lastSpan > 0 ? `Dernière partie : ${pr.lastSpan} ${m.id === 'suite' ? 'taches de suite' : 'cases retenues'}. ` : 'Pas encore joué. '}
                        <em>{pr.stamps >= PAGES ? 'Cahier complet : essaie un niveau plus dur !' : 'Chaque page sans erreur te donne un tampon.'}</em>
                      </p>
                    </li>
                  );
                })}
              </ul>
            </section>
          }
        />
      );
    } else {
      body = <SettingsRow settings={settings} onChange={onChange} shake askName={!account} />;
    }
    return (
      <GameSub game="memory" title={titles[view]} onBack={() => setView('main')}>
        {body}
      </GameSub>
    );
  }

  const stampsNow = loadProgress(board).stamps;
  return (
    <GameMenu
      game="memory"
      subject="Mémoire"
      grade={gradeLabel(grade)}
      title="Mémoire d’encre"
      phrase="Retiens ce que l’encre te montre, puis refais-le."
      onHome={onHome}
      diff={{ options: MEM_DIFFS, value: diff, hint: MEM_DIFFS.find((d) => d.id === diff)?.hint, onChange: setDiff }}
      variant={{
        legend: 'Jeu',
        value: mode,
        onChange: setMode,
        options: MODES.map((m) => {
          const b = loadMemoryScores(memBoard(m.id, diff))[0]?.score;
          const st = loadProgress(memBoard(m.id, diff)).stamps;
          const bits = [b ? `Record ${fmt(b)}` : '', st > 0 ? `${st}/${PAGES} tampons` : ''].filter(Boolean);
          return { id: m.id, label: m.label, hint: m.hint, record: bits.length ? bits.join(' · ') : undefined };
        }),
      }}
      extra={
        stampsNow > 0 ? (
          <>
            <h2 className="gm-legende" id="gm-depart">
              Départ
            </h2>
            <div className="at-seg gm-seg" role="radiogroup" aria-labelledby="gm-depart">
              {Array.from({ length: Math.min(PAGES, stampsNow + 1) }, (_, k) => (
                <button key={k} type="button" role="radio" aria-checked={Math.min(startPage, stampsNow) === k} onClick={() => setStartPage(k)}>
                  <span>{k === 0 ? 'Début' : `Page ${k + 1}`}</span>
                </button>
              ))}
            </div>
          </>
        ) : undefined
      }
      onPlay={() => onStart(mode)}
      player={account ? `${account.student.name} · ${account.class.name}` : undefined}
      onHowto={() => setView('howto')}
      onScores={() => setView('scores')}
      onProgress={() => setView('progress')}
      onSettings={() => setView('settings')}
    />
  );
}
