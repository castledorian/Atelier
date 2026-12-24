import { HowPic } from '../../components/HowPic';
import { ConfirmButton } from "../../components/ConfirmButton";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { GameMenu, GameSub } from "../../components/GameMenu";
import { GameProgress } from "../../components/GameProgress";
import { gradeLabel } from "../../game/grade";
import type { Grade } from "../../game/grade";
import { LEX_DIFFS, LEX_RELS, lexBoard } from "../../game/lexique/rounds";
import type { LexDiff, LexLevel, Rel } from "../../game/lexique/rounds";
import {
  clearFamilies,
  clearLexScores,
  clearMissed,
  loadFamilies,
  loadLexScores,
  loadMissed,
} from "../../game/lexique/scores";
import type { LexScore, Missed } from "../../game/lexique/scores";
import { FAMILLES, morphText } from "../../game/lexique/data";
import type { Settings } from "../../game/storage";
import type { StudentAccount } from "../../server/types";
import type { MenuView } from "./types";
import { fmt, levelWord } from "./helpers";
import { SettingsRow } from "../../components/MenuParts";
import { Board, LocalTable } from "./Tables";

// ───────────────────────── Menu ─────────────────────────

export interface MenuProps {
  view: MenuView;
  setView: (v: MenuView) => void;
  grade: Grade;
  level: LexLevel;
  rel: Rel;
  setRel: (r: Rel) => void;
  diff: LexDiff;
  setDiff: (d: LexDiff) => void;
  settings: Settings;
  account: StudentAccount | null;
  onChange: (p: Partial<Settings>) => void;
  onStart: (r: Rel) => void;
  onHome: () => void;
}

export function MissedList({
  list,
  onClear,
}: {
  list: Missed[];
  onClear: () => void;
}) {
  if (list.length === 0)
    return (
      <p className="text-[15px] leading-snug text-ink/75">
        Aucun mot à revoir pour l’instant : bravo, ou à toi de jouer&nbsp;!
      </p>
    );
  return (
    <>
      <ul className="prog-list">
        {list.slice(0, 8).map((m) => (
          <li
            key={`${m.prompt}-${m.center}-${m.answer}`}
            className="prog-rule"
            data-status="a-revoir"
          >
            <div className="prog-rule-head">
              <strong>{m.center}</strong>
              <span className="prog-badge">
                {m.n > 1 ? `ratée ${m.n} fois` : "à revoir"}
              </span>
            </div>
            <p className="prog-parade">
              {m.prompt.toLowerCase()} « {m.center} » :{" "}
              <strong>{m.answer}</strong>
              {m.morph ? <em> ({morphText(m.morph)})</em> : null}
            </p>
          </li>
        ))}
      </ul>
      <button type="button" className="btn btn-ghost mt-2" onClick={onClear}>
        Vider la liste
      </button>
    </>
  );
}

/** La collection : les familles de mots dont l'élève a déjà trouvé un membre, avec le mot-racine et ses cousins. */
export function FamilyCollection({
  found,
  onClear,
}: {
  found: string[];
  onClear: () => void;
}) {
  if (found.length === 0)
    return (
      <p className="text-[15px] leading-snug text-ink/75">
        Pas encore de famille : joue la consigne « même famille » pour commencer
        ta collection.
      </p>
    );
  return (
    <>
      <p className="text-[15px] leading-snug text-ink/75">
        {found.length} famille{found.length > 1 ? "s" : ""} sur{" "}
        {FAMILLES.length}.
      </p>
      <ul className="prog-list">
        {found
          .slice()
          .reverse()
          .slice(0, 5)
          .map((w) => {
            const e = FAMILLES.find((f) => f.w === w);
            return (
              <li key={w} className="prog-rule" data-status="acquise">
                <div className="prog-rule-head">
                  <strong>{w}</strong>
                </div>
                {e && (
                  <p className="prog-parade">
                    {e.r.slice(0, 4).map(morphText).join(" · ")}
                  </p>
                )}
              </li>
            );
          })}
      </ul>
      <button type="button" className="btn btn-ghost mt-2" onClick={onClear}>
        Vider la collection
      </button>
    </>
  );
}

export function MenuScreen({
  view,
  setView,
  grade,
  level,
  rel,
  setRel,
  diff,
  setDiff,
  settings,
  account,
  onChange,
  onStart,
  onHome,
}: MenuProps) {
  const [sRel, setSRel] = useState<Rel>(rel);
  const [sDiff, setSDiff] = useState<LexDiff>(diff);
  const sBoard = lexBoard(sRel, sDiff);
  const [scores, setScores] = useState<LexScore[]>(() => loadLexScores(sBoard));
  const [missed, setMissed] = useState<Missed[]>(loadMissed);
  const [fams, setFams] = useState<string[]>(loadFamilies);
  useEffect(() => {
    setScores(loadLexScores(sBoard));
    setMissed(loadMissed());
    setFams(loadFamilies());
  }, [sBoard, view]);

  if (view !== "main") {
    const titles = {
      howto: "Comment jouer",
      scores: "Scores",
      progress: "Mes progrès",
      settings: "Réglages",
    } as const;
    let body: ReactNode = null;
    if (view === "howto") {
      body = (
        <ul className="howto-list">
          <li className="howto">
            <HowPic id="cible" />
            <span>
              Un <strong>mot</strong> au centre, une <strong>consigne</strong>{" "}
              (même sens, contraire, même famille).{" "}
              <strong>Touche le bon mot</strong> parmi ceux qui arrivent.
            </span>
          </li>
          <li className="howto">
            <HowPic id="onde" />
            <span>
              Bonne réponse&nbsp;: une onde détruit les mots, le mot central
              change et le rythme monte. On voit comment le mot est construit.
            </span>
          </li>
          <li className="howto">
            <HowPic id="coeur" />
            <span>
              Un mauvais mot, ou la bonne réponse laissée arriver au centre,
              coûte une vie (5 en Apprenti, 3 sinon).
            </span>
          </li>
          <li className="howto howto-opt">
            <kbd className="kbd">Tab</kbd>
            <span>Au clavier&nbsp;: Tab ou flèches, puis Entrée.</span>
          </li>
          <li className="howto howto-opt">
            <kbd className="kbd">Échap</kbd>
            <span>Pause (ou bouton en haut à droite).</span>
          </li>
        </ul>
      );
    } else if (view === "scores") {
      body = (
        <>
          <div className="seg mb-2" role="tablist" aria-label="Consigne">
            {LEX_RELS.map((r) => (
              <button
                key={r.id}
                type="button"
                role="tab"
                aria-selected={sRel === r.id}
                className="seg-b"
                onClick={() => setSRel(r.id)}
              >
                {r.label}
              </button>
            ))}
          </div>
          <div className="seg mb-2" role="tablist" aria-label="Difficulté">
            {LEX_DIFFS.map((d) => (
              <button
                key={d.id}
                type="button"
                role="tab"
                aria-selected={sDiff === d.id}
                className="seg-b"
                onClick={() => setSDiff(d.id)}
              >
                {d.label}
              </button>
            ))}
          </div>
          <LocalTable scores={scores} limit={6} />
          {account && (
            <Board account={account} board={sBoard} refreshKey="menu" />
          )}
          {scores.length > 0 && (
            <ConfirmButton
              className="btn btn-ghost mt-3"
              confirm="Sûr ?"
              onConfirm={() => setScores(clearLexScores(sBoard))}
            >
              Effacer les scores
            </ConfirmButton>
          )}
        </>
      );
    } else if (view === "progress") {
      body = (
        <GameProgress
          game="lexique"
          extra={
            <>
              <section aria-labelledby="prog-miss" className="prog-rules">
                <h3 id="prog-miss" className="subhead">
                  Mots à revoir
                </h3>
                <MissedList
                  list={missed}
                  onClear={() => setMissed(clearMissed())}
                />
              </section>
              <section aria-labelledby="prog-fam" className="prog-rules">
                <h3 id="prog-fam" className="subhead">
                  Ma collection de familles
                </h3>
                <FamilyCollection
                  found={fams}
                  onClear={() => setFams(clearFamilies())}
                />
              </section>
            </>
          }
        />
      );
    } else {
      body = (
        <SettingsRow
          settings={settings}
          onChange={onChange}
          shake
          askName={!account}
        />
      );
    }
    return (
      <GameSub
        game="lexique"
        title={titles[view]}
        onBack={() => setView("main")}
      >
        {body}
      </GameSub>
    );
  }

  const best = (r: Rel) => loadLexScores(lexBoard(r, diff))[0]?.score;
  return (
    <GameMenu
      game="lexique"
      subject="Vocabulaire"
      grade={gradeLabel(grade)}
      title="Mots en orbite"
      phrase="Relie le mot du centre au bon mot autour."
      onHome={onHome}
      diff={{
        options: LEX_DIFFS,
        value: diff,
        hint: LEX_DIFFS.find((d) => d.id === diff)?.hint,
        onChange: setDiff,
      }}
      variant={{
        legend: "Consigne",
        value: rel,
        onChange: setRel,
        options: LEX_RELS.map((r) => {
          const b = best(r.id);
          return {
            id: r.id,
            label: r.label,
            hint: r.hint,
            record: b ? `Record ${fmt(b)}` : undefined,
          };
        }),
      }}
      onPlay={() => onStart(rel)}
      player={
        account
          ? `${account.student.name} · ${account.class.name} · mots ${levelWord(level)}`
          : undefined
      }
      onHowto={() => setView("howto")}
      onScores={() => setView("scores")}
      onProgress={() => setView("progress")}
      onSettings={() => setView("settings")}
    />
  );
}
