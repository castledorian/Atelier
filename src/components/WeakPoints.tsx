import { useMemo } from 'react';
import { Bar, Card, Fold } from './ui';
import { picksText } from '../game/balanceView';
import { GAME_NAMES } from '../game/sessionConfig';
import { classWeakPoints } from '../game/studentView';

/** Une famille (rule) ou un exercice précis (item), cumulé sur plusieurs élèves. */
export interface WeakRow {
  /** absent quand tout vient du même jeu (une séance) */
  game?: string;
  kind: 'rule' | 'item';
  item: string;
  label: string;
  players: number;
  shown: number;
  wrong: number;
  /** % d'erreurs */
  err: number;
  picks: Record<string, number>;
}

const gameLabel = (g: string) => (GAME_NAMES as Record<string, string>)[g] ?? g;

/**
 * Ce qu'un groupe d'élèves rate le plus (une classe, ou une séance) : familles et exercices ratés au moins une fois sur quatre,
 * avec les mauvaises réponses les plus choisies. Rien n'est affiché s'il n'y a rien à signaler.
 */
export function WeakPoints({ rows, title, note, fold = false }: { rows: readonly WeakRow[]; title: string; note: string; fold?: boolean }) {
  const { rules, items } = useMemo(() => classWeakPoints(rows), [rows]);
  if (rules.length === 0 && items.length === 0) return null;
  const list = (l: WeakRow[]) => (
    <ul className="u-rows">
      {l.map((r) => (
        <li key={`${r.game ?? ''}-${r.kind}-${r.item}`}>
          <div className="u-row-top">
            <span>
              {r.label}
              {r.game && <span className="u-dim"> · {gameLabel(r.game)}</span>}
            </span>
            <strong>{Math.round(r.err)} % d’erreurs</strong>
          </div>
          <Bar pct={r.err} tone="bad" label={`Erreurs en ${r.label}`} />
          <span className="u-dim">
            {r.players} élève{r.players > 1 ? 's' : ''} · {r.wrong} ratés sur {r.shown}
            {r.kind === 'item' && Object.keys(r.picks).length ? ` · réponse donnée : ${picksText(r.picks, 2)}` : ''}
          </span>
        </li>
      ))}
    </ul>
  );
  const content = (
    <>
      <div className="u-cols">
        {rules.length > 0 && (
          <div>
            <h3 className="subhead mb-2">Familles et règles</h3>
            {list(rules)}
          </div>
        )}
        {items.length > 0 && (
          <div>
            <h3 className="subhead mb-2">Calculs, mots, phrases</h3>
            {list(items)}
          </div>
        )}
      </div>
    </>
  );
  if (fold) {
    const top = items[0] ?? rules[0];
    return (
      <Fold title={title} summary={top ? `${top.label} · ${Math.round(top.err)} % d’erreurs` : undefined}>
        {content}
        <p className="u-dim">{note}</p>
      </Fold>
    );
  }
  return <Card title={title} note={note}>{content}</Card>;
}
