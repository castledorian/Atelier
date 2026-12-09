import { useMemo } from 'react';
import { Fold } from './ui';
import { picksText } from '../game/balanceView';
import { topError } from '../game/classAdvice';
import type { ErrRow, TopError } from '../game/classAdvice';

const TITLE = { math: 'Calcul', spelling: 'Orthographe' } as const;
const GAME = { math: 'Course à l’encre', spelling: 'Chasse aux fautes' } as const;
const MISSES = { math: 'Calculs les plus ratés', spelling: 'Phrases les plus ratées' } as const;

const plural = (n: number, w: string) => `${n} ${w}${n > 1 ? 's' : ''}`;

function One({ t, classSize }: { t: TopError; classSize?: number }) {
  const who = classSize && classSize >= t.players ? `${plural(t.players, 'élève')} sur ${classSize}` : plural(t.players, 'élève');
  const [first, ...more] = t.help.steps;
  return (
    <section aria-label={`Erreur la plus fréquente en ${TITLE[t.game].toLowerCase()}`} className="rounded border-2 border-ink bg-paper px-3 py-3 grid gap-2">
      <h3 className="subhead">
        {TITLE[t.game]} <span className="u-dim">· {GAME[t.game]}</span>
      </h3>
      <p className="font-display text-[22px] leading-tight">{t.label}</p>
      <p className="text-[16px]">
        <strong>{t.share} %</strong> des erreurs · <strong>{who}</strong> · {Math.round(t.err)} % ratés
      </p>
      {t.misses.length > 0 ? (
        <div>
          <h4 className="subhead">{MISSES[t.game]}</h4>
          <ul className="u-miss mt-1 text-[16px]">
            {t.misses.map((m) => (
              <li key={m.label}>
                <span className="u-miss-q">{m.label}</span>
                {Object.keys(m.picks).length > 0 && <span>→ réponse donnée : {picksText(m.picks, 2)}</span>}
                <span className="u-dim">{plural(m.wrong, 'erreur')}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        t.game === 'spelling' &&
        Object.keys(t.picks).length > 0 && <p className="text-[16px]">Souvent écrit : <strong>{picksText(t.picks, 3)}</strong></p>
      )}
      <p className="text-[16px]">
        <strong>Pourquoi : </strong>
        {t.help.why}
      </p>
      <div>
        <h4 className="subhead">Pour les aider</h4>
        <p className="mt-1 text-[16px]">{first}</p>
        {more.length > 0 && (
          <details className="mt-1">
            <summary className="link cursor-pointer text-[15px]">{more.length} autre{more.length > 1 ? 's' : ''} geste{more.length > 1 ? 's' : ''}</summary>
            <ol className="mt-1 list-decimal pl-5 grid gap-1 text-[16px]">
              {more.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </details>
        )}
      </div>
    </section>
  );
}

/**
 * « Erreur n°1 de la classe » : pour le calcul et l'orthographe, la famille qui pèse le plus dans les erreurs,
 * les exercices précis ratés avec la réponse donnée, et des gestes pour aider. Replié : le résumé d'une ligne suffit
 * pour savoir de quoi il s'agit. Rien n'est affiché tant qu'il n'y a pas assez d'erreurs (5) pour conclure.
 */
export function TopErrors({ rows, classSize }: { rows: readonly ErrRow[]; classSize?: number }) {
  const tops = useMemo(() => (['math', 'spelling'] as const).map((g) => topError(g, rows)).filter((t): t is TopError => t !== null), [rows]);
  if (tops.length === 0) return null;
  return (
    <Fold title="Erreur n°1 de la classe" summary={tops.map((t) => `${TITLE[t.game]} : ${t.label} (${t.share} %)`).join(' · ')}>
      <div className="u-cols">
        {tops.map((t) => (
          <One key={t.game} t={t} classSize={classSize} />
        ))}
      </div>
      <p className="u-dim">Pistes tirées de la recherche sur l’apprentissage, pas des règles.</p>
    </Fold>
  );
}
