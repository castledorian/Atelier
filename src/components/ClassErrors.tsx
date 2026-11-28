import { useMemo } from 'react';
import { Bar, Card } from './ui';
import { picksText } from '../game/balanceView';
import { GAME_NAMES } from '../game/sessionConfig';
import { errorShare } from '../game/studentView';
import type { ClassItem } from '../server/teacher';

/** Les deux jeux où l'on peut dire « sur 100 erreurs de la classe, combien viennent de chaque type ». */
const SECTIONS: Array<{ game: 'math' | 'spelling'; title: string; empty: string }> = [
  { game: 'math', title: 'Calcul', empty: 'Aucune erreur de calcul enregistrée.' },
  { game: 'spelling', title: 'Orthographe', empty: 'Aucune faute d’orthographe enregistrée.' },
];

/**
 * Erreurs fréquentes de la classe, par type : la part de chaque famille (additions, soustractions, doubles et moitiés…
 * ou règles d'orthographe) dans l'ensemble des erreurs du jeu. 100 % = toutes les erreurs de la classe à ce jeu :
 * l'enseignante voit d'un coup d'œil quelle notion pèse le plus et laquelle reprendre en classe.
 * Rien n'est affiché tant qu'aucune erreur n'a été enregistrée.
 */
export function ClassErrors({ rows }: { rows: readonly ClassItem[] }) {
  const parts = useMemo(
    () =>
      SECTIONS.map((s) => {
        const fam = rows.filter((r) => r.game === s.game && r.kind === 'rule');
        const shares = errorShare(fam);
        return { ...s, shares, wrong: fam.reduce((n, r) => n + r.wrong, 0), shown: fam.reduce((n, r) => n + r.shown, 0) };
      }),
    [rows],
  );
  if (parts.every((p) => p.shares.length === 0)) return null;
  return (
    <Card
      title="Erreurs fréquentes de la classe"
      note="Pour chaque jeu, la part de chaque type d’exercice dans toutes les erreurs de la classe (100 % = toutes les erreurs). Seuls les types posés au moins 10 fois, à au moins 2 élèves, sont comptés. Sous chaque barre : les erreurs sur les questions posées, et la mauvaise réponse la plus souvent choisie."
    >
      <div className="u-cols">
        {parts.map((p) => (
          <section key={p.game} aria-label={`Erreurs en ${p.title.toLowerCase()}`}>
            <h3 className="subhead mb-2">
              {p.title}
              <span className="u-dim"> · {(GAME_NAMES as Record<string, string>)[p.game]}</span>
            </h3>
            {p.shares.length === 0 ? (
              <p className="u-dim">{p.empty}</p>
            ) : (
              <ul className="u-rows">
                {p.shares.map((r) => (
                  <li key={r.item}>
                    <div className="u-row-top">
                      <span>{r.label}</span>
                      <strong>{r.share} %</strong>
                    </div>
                    <Bar pct={r.share} tone="info" label={`Part des erreurs en ${r.label}`} />
                    <span className="u-dim">
                      {r.wrong} erreur{r.wrong > 1 ? 's' : ''} sur {r.shown} question{r.shown > 1 ? 's' : ''}
                      {Object.keys(r.picks).length ? ` · souvent répondu : ${picksText(r.picks, 1)}` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </Card>
  );
}
