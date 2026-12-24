import { HowPic } from '../../components/HowPic';
import { ConfirmButton } from '../../components/ConfirmButton';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { GameMenu, GameSub } from '../../components/GameMenu';
import { GameProgress } from '../../components/GameProgress';
import type { RuleId } from '../../game/encre/rules';
import { boardKey, COURSE_DIFFS } from '../../game/course/questions';
import type { CourseDiff, Level } from '../../game/course/questions';
import { loadTables } from '../../game/course/tables';
import { clearCourseScores, loadCourseScores } from '../../game/course/scores';
import type { CourseScore } from '../../game/course/scores';
import type { Settings } from '../../game/storage';
import type { StudentAccount } from '../../server/types';
import type { MenuView } from './types';
import { fmt, levelLabel } from './helpers';
import { SettingsRow } from '../../components/MenuParts';
import { Board, LocalTable } from './Tables';

const TABLES = [2, 3, 4, 5, 6, 7, 8, 9] as const;

// ───────────────────────── Menu ─────────────────────────

export interface MenuProps {
  view: MenuView;
  setView: (v: MenuView) => void;
  level: Level;
  setLevel: (l: Level) => void;
  diff: CourseDiff;
  setDiff: (d: CourseDiff) => void;
  settings: Settings;
  account: StudentAccount | null;
  onChange: (p: Partial<Settings>) => void;
  onStart: (l: Level) => void;
  onTrain: (rule: RuleId) => void;
  /** entraînement sur une seule table (2 à 9) */
  onTable: (n: number) => void;
  onHome: () => void;
}

export function MenuScreen({ view, setView, level, diff, setDiff, settings, account, onChange, onStart, onTrain, onTable, onHome }: MenuProps) {
  const [scores, setScores] = useState<CourseScore[]>(() => loadCourseScores(boardKey(level, diff)));
  const mastered = view === 'tables' ? loadTables() : [];
  useEffect(() => {
    setScores(loadCourseScores(boardKey(level, diff)));
  }, [level, diff, view]);

  if (view !== 'main') {
    const titles = { howto: 'Comment jouer', scores: 'Scores', progress: 'Mes progrès', settings: 'Réglages', tables: 'Réviser une table' } as const;
    let body: ReactNode = null;
    if (view === 'howto') {
      body = (
        <ul className="howto-list">
          <li className="howto">
            <kbd className="kbd kbd-sym">← →</kbd>
            <span>Place la plume sous la bonne réponse (flèches, 1 2 3, ou touche une colonne).</span>
          </li>
          <li className="howto">
            <kbd className="kbd">↵</kbd>
            <span>Entrée, ↑ ou glisser vers le haut&nbsp;: l’étiquette tombe tout de suite.</span>
          </li>
          <li className="howto">
            <HowPic id="valider" />
            <span>6 pages de plus en plus dures. Une erreur fait monter l’encre : si elle touche la plume, c’est perdu.</span>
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
          <div className="seg mb-2" role="tablist" aria-label="Difficulté">
            {COURSE_DIFFS.map((d) => (
              <button key={d.id} type="button" role="tab" aria-selected={diff === d.id} className="seg-b" onClick={() => setDiff(d.id)}>
                {d.label}
              </button>
            ))}
          </div>
          <LocalTable scores={scores} limit={6} />
          {account && <Board account={account} level={boardKey(level, diff)} refreshKey="menu" />}
          {scores.length > 0 && (
            <ConfirmButton className="btn btn-ghost mt-3" confirm="Sûr ?" onConfirm={() => setScores(clearCourseScores(boardKey(level, diff)))}>
              Effacer les scores
            </ConfirmButton>
          )}
        </>
      );
    } else if (view === 'tables') {
      body = (
        <>
          <p className="at-aide gm-aide">Choisis une table : 12 calculs, dans les deux sens, sans pression. Réussis-les tous du premier coup pour la maîtriser. Ça ne change pas ton record.</p>
          <div className="gm-tables" role="group" aria-label="Tables de multiplication">
            {TABLES.map((n) => {
              const ok = mastered.includes(n);
              return (
                <button key={n} type="button" className="at-btn at-btn--secondaire gm-table" data-ok={ok || undefined} onClick={() => onTable(n)}>
                  <span className="gm-table__n">
                    <span aria-hidden="true">× </span>
                    {n}
                    <span className="sr-only"> : table de {n}</span>
                  </span>
                  {ok && <small className="gm-table__ok">Maîtrisée</small>}
                </button>
              );
            })}
          </div>
          <p className="at-aide gm-aide" aria-live="polite">
            {mastered.length === 0 ? 'Aucune table maîtrisée pour l’instant.' : `${mastered.length} table${mastered.length > 1 ? 's' : ''} maîtrisée${mastered.length > 1 ? 's' : ''} sur ${TABLES.length}.`}
          </p>
        </>
      );
    } else if (view === 'progress') {
      body = <GameProgress game="math" onTrain={onTrain} />;
    } else {
      body = <SettingsRow settings={settings} onChange={onChange} shake askName={!account} />;
    }
    return (
      <GameSub game="math" title={titles[view]} onBack={() => setView('main')}>
        {body}
      </GameSub>
    );
  }

  const best = loadCourseScores(boardKey(level, diff))[0]?.score;
  return (
    <GameMenu
      game="math"
      subject="Calcul mental"
      grade={levelLabel(level)}
      title="Course à l’encre"
      phrase="Choisis la bonne réponse avant qu’elle ne tombe."
      onHome={onHome}
      diff={{ options: COURSE_DIFFS, value: diff, hint: COURSE_DIFFS.find((d) => d.id === diff)?.hint, onChange: setDiff }}
      extra={
        level !== 'cp' && (
          <button type="button" className="at-btn at-btn--secondaire gm-reviser" onClick={() => setView('tables')}>
            Réviser une table
          </button>
        )
      }
      onPlay={() => onStart(level)}
      record={best ? `Record\u00a0: ${fmt(best)}` : undefined}
      player={account ? `${account.student.name} · ${account.class.name}` : undefined}
      onHowto={() => setView('howto')}
      onScores={() => setView('scores')}
      onProgress={() => setView('progress')}
      onSettings={() => setView('settings')}
    />
  );
}
