import type { AdminOverview } from '../../server/admin';
import { fmtN as fmt, game, when } from './format';

/** Vue d'ensemble : chiffres clés, parties par jour, liste des écoles (recherche comprise). */
export function OverviewPanel({ ov, query, onQuery, onOpenSchool }: { ov: AdminOverview; query: string; onQuery: (q: string) => void; onOpenSchool: (id: string) => void }) {
  const max = Math.max(1, ...ov.daily.map((d) => d.runs));
  const t = query.trim().toLowerCase();
  const schools = ov.schools.filter((s) => !t || s.name.toLowerCase().includes(t) || s.teachers.some((e) => e.toLowerCase().includes(t)));
  return (
    <>
      <section className="ad-groupes" aria-label="Chiffres clés">
        {(
          [
            ['Le site', [['Écoles', ov.totals.schools], ['Enseignants', ov.totals.teachers], ['Classes', ov.totals.classes], ['Élèves', ov.totals.students]]],
            ['Activité', [['Parties (total)', ov.totals.runs], ['Parties (7 jours)', ov.totals.runs_7d], ['Élèves actifs (7 jours)', ov.totals.active_students_7d], ['Inscriptions (7 jours)', ov.totals.signups_7d]]],
            ['À surveiller', [['Parties refusées (7 jours)', ov.totals.flags_7d]]],
          ] as [string, [string, number][]][]
        ).map(([titre, items]) => (
          <div key={titre} className="ad-groupe" data-alerte={titre === 'À surveiller' && ov.totals.flags_7d > 0 ? '' : undefined}>
            <h2 className="ad-groupe__t">{titre}</h2>
            <ul className="ad-kpis">
              {items.map(([k, v]) => (
                <li key={k}>
                  <strong>{fmt(v)}</strong>
                  <span>{k}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="ad-carte">
        <h2 className="ad-carte__t">Parties par jour <small>14 derniers jours</small></h2>
        <div className="adm-bars" role="img" aria-label={`Parties par jour : ${ov.daily.map((d) => `${d.day} ${d.runs}`).join(', ')}`}>
          {ov.daily.map((d) => (
            <div key={d.day} className="adm-bar" title={`${d.day} : ${d.runs}`}>
              <i style={{ height: `${Math.max(2, (d.runs / max) * 100)}%` }} />
              <span>{d.day.slice(8)}</span>
            </div>
          ))}
        </div>
        {ov.games.length === 0 ? (
          <p className="adm-games">Aucune partie enregistrée.</p>
        ) : (
          <ul className="ad-jeux" aria-label="Parties par jeu">
            {ov.games.map((g) => (
              <li key={g.game}>
                {game(g.game)} <b>{fmt(g.runs)}</b>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="ad-carte">
        <div className="ad-carte__tete">
          <h2 className="ad-carte__t">Écoles <small>{schools.length}</small></h2>
          <label className="sr-only" htmlFor="adm-q">
            Chercher une école ou un enseignant
          </label>
          <input id="adm-q" className="adm-search" type="search" placeholder="Chercher une école ou un e-mail…" value={query} onChange={(e) => onQuery(e.target.value)} />
        </div>
      <div className="adm-wrap" tabIndex={0} role="group" aria-label="Tableau">
        <table className="adm-table">
          <thead>
            <tr>
              <th>École</th>
              <th>Enseignants</th>
              <th>Classes</th>
              <th>Élèves</th>
              <th>Parties</th>
              <th>Dernière partie</th>
              <th>Créée le</th>
            </tr>
          </thead>
          <tbody>
            {schools.map((s) => (
              <tr key={s.id}>
                <td>
                  <button type="button" className="link" onClick={() => onOpenSchool(s.id)}>
                    {s.name}
                  </button>
                </td>
                <td>{s.teachers.join(', ') || '—'}</td>
                <td>{s.classes}</td>
                <td>{s.students}</td>
                <td>{fmt(s.runs)}</td>
                <td>{when(s.last_run)}</td>
                <td>{when(s.created)}</td>
              </tr>
            ))}
            {schools.length === 0 && (
              <tr>
                <td colSpan={7}>Aucune école.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      </section>
    </>
  );
}
