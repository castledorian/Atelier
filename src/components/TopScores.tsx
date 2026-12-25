import { useEffect, useRef, useState } from 'react';
import { inkBurstOn, popEl } from '../game/fx';
import { loadLog } from '../game/progress';
import type { ProgressGame } from '../game/progress';
import { topRuns } from '../game/topRuns';
import { fmt } from '../game/format';

const day = (t: number) => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

/** Fin de partie : l'écart avec le record, puis les cinq meilleures parties du niveau sur cet appareil. */
export default function TopScores({ game, board }: { game: ProgressGame; board: string }) {
  // lu une fois, après l'enregistrement de la partie (fait avant l'affichage de l'écran de fin)
  const [view, setView] = useState(() => topRuns(loadLog(game), board));
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => setView(topRuns(loadLog(game), board)), [game, board]);
  useEffect(() => {
    if (!view.record) return;
    const id = window.setTimeout(() => {
      const host = ref.current;
      const line = ref.current?.querySelector('[data-current]') ?? null;
      popEl(line, 'top-pop', 900);
      if (host && line) inkBurstOn(host, line, { n: 22 });
    }, 450);
    return () => window.clearTimeout(id);
  }, [view]);
  if (view.rows.length === 0) return null;
  return (
    <div className="top-scores" ref={ref}>
      {view.record && <p className="top-msg top-msg--record">Tu viens de battre ton record&nbsp;!</p>}
      {view.toBeat > 0 && (
        <p className="top-msg">
          Encore <strong>{fmt(view.toBeat)}</strong> point{view.toBeat > 1 ? 's' : ''} pour battre ton record.
        </p>
      )}
      <table>
        <caption>Tes meilleures parties à ce niveau</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Rang</th>
            <th scope="col">Date</th>
            <th scope="col">Score</th>
          </tr>
        </thead>
        <tbody>
          {view.rows.map((r) => (
            <tr key={r.t} data-current={r.current || undefined}>
              <td>{r.rank}.</td>
              <td>{r.current ? 'Cette partie' : day(r.t)}</td>
              <td className="top-num">{fmt(r.score)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
