import { useMemo } from 'react';
import { Card } from './ui';
import { picksText } from '../game/balanceView';
import { topError } from '../game/classAdvice';
import type { ErrRow, TopError } from '../game/classAdvice';

const TITLE = { math: 'Calcul', spelling: 'Orthographe' } as const;
const GAME = { math: 'Course à l’encre', spelling: 'Chasse aux fautes' } as const;

function One({ t, classSize }: { t: TopError; classSize?: number }) {
  const who = classSize && classSize >= t.players ? `${t.players} élève${t.players > 1 ? 's' : ''} sur ${classSize}` : `${t.players} élève${t.players > 1 ? 's' : ''}`;
  return (
    <section aria-label={`Erreur la plus fréquente en ${TITLE[t.game].toLowerCase()}`} className="rounded border-2 border-ink bg-paper px-3 py-3">
      <h3 className="subhead">
        {TITLE[t.game]} <span className="u-dim">· {GAME[t.game]}</span>
      </h3>
      <p className="font-display text-[22px] leading-tight mt-1">{t.label}</p>
      <p className="mt-1 text-[16px]">
        <strong>{t.share} %</strong> des erreurs de la classe · <strong>{who}</strong> · {Math.round(t.err)} % d’erreurs sur ce type ({t.wrong} sur {t.shown})
      </p>
      {Object.keys(t.picks).length > 0 && (
        <p className="mt-1 text-[16px]">
          Ce qu’ils répondent : <strong>{picksText(t.picks, 3)}</strong>
        </p>
      )}
      {t.example && (
        <p className="mt-1 text-[16px]">
          Exemple le plus raté : <strong>{t.example.label}</strong> ({t.example.wrong} fois{Object.keys(t.example.picks).length ? `, réponse choisie : ${picksText(t.example.picks, 2)}` : ''})
        </p>
      )}
      <p className="mt-2 text-[16px]">
        <strong>Pourquoi : </strong>
        {t.help.why}
      </p>
      <h4 className="subhead mt-2">Pour les aider</h4>
      <ol className="mt-1 list-decimal pl-5 grid gap-1 text-[16px]">
        {t.help.steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
    </section>
  );
}

/**
 * « Erreur n°1 de la classe » : pour le calcul et l'orthographe, la famille qui pèse le plus dans les erreurs,
 * ce que les élèves répondent à la place, un exemple précis et trois gestes pour les aider. Rien n'est affiché
 * tant qu'il n'y a pas assez d'erreurs pour conclure.
 */
export function TopErrors({ rows, classSize }: { rows: readonly ErrRow[]; classSize?: number }) {
  const tops = useMemo(() => (['math', 'spelling'] as const).map((g) => topError(g, rows)).filter((t): t is TopError => t !== null), [rows]);
  if (tops.length === 0) return null;
  return (
    <Card title="Erreur n°1 de la classe : comment aider" note="Pour le calcul et l’orthographe, le type d’exercice qui cause le plus d’erreurs, ce que les élèves répondent, et des gestes à faire en classe. Il faut au moins 5 erreurs pour désigner une erreur n°1. Les conseils sont rédigés d’après la recherche sur l’apprentissage : ils sont une piste, pas une règle.">
      <div className="u-cols">
        {tops.map((t) => (
          <One key={t.game} t={t} classSize={classSize} />
        ))}
      </div>
    </Card>
  );
}
