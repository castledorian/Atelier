import type { GameLog } from './progress';

export interface TopRow {
  rank: number;
  score: number;
  t: number;
  /** la partie qui vient de finir */
  current: boolean;
}

export interface TopView {
  rows: TopRow[];
  /** la partie qui vient de finir dépasse toutes les précédentes du même niveau */
  record: boolean;
  /** points qui manquaient pour dépasser le meilleur score (0 si record ou première partie) */
  toBeat: number;
}

/**
 * Meilleures parties d'un niveau, à partir de l'historique déjà gardé sur l'appareil (« Mes progrès », 30 dernières parties) :
 * aucune donnée nouvelle n'est enregistrée et aucun prénom n'est demandé (tablettes partagées).
 */
export function topRuns(log: ReadonlyArray<GameLog>, board: string, limit = 5): TopView {
  const mine = log.filter((e) => e.board === board);
  const last = mine.reduce<GameLog | null>((a, e) => (!a || e.t >= a.t ? e : a), null);
  const best = mine.reduce((m, e) => (e !== last && e.score > m ? e.score : m), 0);
  // à égalité, la partie la plus ancienne garde sa place
  const all: TopRow[] = mine
    .filter((e) => e.score > 0)
    .sort((a, b) => b.score - a.score || a.t - b.t)
    .map((e, i) => ({ rank: i + 1, score: e.score, t: e.t, current: e === last }));
  const rows = all.slice(0, limit);
  const current = all.find((r) => r.current);
  if (current && current.rank > limit) rows[limit - 1] = current;
  const record = !!last && best > 0 && last.score > best;
  const toBeat = !last || best === 0 || record ? 0 : best - last.score + 1;
  return { rows, record, toBeat };
}
