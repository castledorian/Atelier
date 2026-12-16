import { RETRY_MAX } from './engine';

/**
 * Révision espacée de « Chasse aux fautes » (tout reste sur l'appareil).
 *  1. Une phrase ratée revient à la partie suivante (liste `retry`).
 *  2. Si elle est réussie à ce retour, elle n'est pas oubliée : elle revient UNE dernière fois quelques jours plus tard
 *     (liste `consol`), pour vérifier qu'elle est vraiment retenue. Réussie encore, elle sort pour de bon.
 *  3. Ratée à n'importe quel retour, elle repart à l'étape 1.
 * Les phrases à reproposer d'une partie sont donc : les ratées, puis celles de la liste `consol` dont la date est arrivée.
 */

export const CONSOL_DAYS = 3;
export const CONSOL_MAX = 12;

export interface ConsolEntry {
  id: string;
  /** jour (AAAA-MM-JJ) à partir duquel la phrase peut revenir */
  due: string;
}
export interface ReviewState {
  retry: string[];
  consol: ConsolEntry[];
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
export const dayOf = (t: Date): string => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  return dayOf(new Date(y, m - 1, d + n));
}

/** Nettoie un état lu sur l'appareil (jamais d'exception, jamais de valeur étrangère). */
export function cleanState(v: unknown): ReviewState {
  const o = (v && typeof v === 'object' ? v : {}) as { retry?: unknown; consol?: unknown };
  const retry = Array.isArray(o.retry) ? [...new Set(o.retry.filter((x): x is string => typeof x === 'string'))].slice(0, RETRY_MAX) : [];
  const consol = Array.isArray(o.consol)
    ? (o.consol as unknown[])
        .filter((e): e is ConsolEntry => !!e && typeof (e as ConsolEntry).id === 'string' && DAY.test(String((e as ConsolEntry).due)))
        .filter((e, i, a) => a.findIndex((x) => x.id === e.id) === i)
        .slice(0, CONSOL_MAX)
    : [];
  return { retry, consol };
}

/** Les phrases à proposer dans la prochaine partie : les ratées d'abord, puis les révisions dont le jour est venu. */
export function dueIds(st: ReviewState, today: string): string[] {
  const due = st.consol.filter((e) => e.due <= today).map((e) => e.id);
  return [...new Set([...st.retry, ...due])].slice(0, RETRY_MAX);
}

/** L'état après une partie : `used` = phrases jouées, `missedIds` = phrases ratées pendant la partie. */
export function afterGame(st: ReviewState, used: ReadonlySet<string>, missedIds: readonly string[], today: string): ReviewState {
  const missed = new Set(missedIds);
  const stillRetry = st.retry.filter((id) => !used.has(id));
  const passedRetry = st.retry.filter((id) => used.has(id) && !missed.has(id));
  const retry = [...new Set([...missedIds, ...stillRetry])].slice(0, RETRY_MAX);
  const consol: ConsolEntry[] = [];
  for (const e of st.consol) {
    if (missed.has(e.id)) continue; // ratée : elle repart dans `retry`
    if (e.due <= today && used.has(e.id)) continue; // revue et réussie : retenue pour de bon
    consol.push(e);
  }
  for (const id of passedRetry) if (!consol.some((e) => e.id === id) && !retry.includes(id)) consol.push({ id, due: addDays(today, CONSOL_DAYS) });
  return { retry, consol: consol.slice(-CONSOL_MAX) };
}
