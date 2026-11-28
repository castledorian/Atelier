import { wilson } from './reliability';

/**
 * Fiche d'un élève (espace enseignant) : de simples calculs sur ses parties et ses compteurs d'exercices.
 * Aucune note, aucun classement : on montre où l'élève progresse et où il bute, pour l'aider.
 */

export interface StudentRun {
  at: number;
  game: string;
  mode: string;
  kind: 'game' | 'drill';
  session: boolean;
  score: number;
  wave: number;
  wpm: number;
  acc: number;
  correct: number;
  duration: number;
}

export interface StudentItem {
  game: string;
  level: string;
  k: 'rule' | 'item';
  item: string;
  label: string;
  shown: number;
  wrong: number;
  picks: Record<string, number>;
}

export interface StudentDetail {
  student: { id: string; name: string; class_id: string; class_name: string; grade: string | null };
  runs: StudentRun[];
  items: StudentItem[];
}

const DAY = 86_400_000;

export interface GameSummary {
  game: string;
  runs: number;
  best: number;
  /** réussite moyenne des parties (% ), null s'il n'y en a pas */
  acc: number | null;
  seconds: number;
  last: number;
}

/** Une ligne par jeu joué, du plus joué au moins joué. Les entraînements ne comptent pas comme des parties. */
export function gameSummaries(runs: readonly StudentRun[]): GameSummary[] {
  const m = new Map<string, { n: number; best: number; acc: number; sec: number; last: number }>();
  for (const r of runs) {
    if (r.kind !== 'game') continue;
    const c = m.get(r.game) ?? { n: 0, best: 0, acc: 0, sec: 0, last: 0 };
    c.n++;
    c.best = Math.max(c.best, r.score);
    c.acc += r.acc;
    c.sec += r.duration;
    c.last = Math.max(c.last, r.at);
    m.set(r.game, c);
  }
  return [...m.entries()].map(([game, c]) => ({ game, runs: c.n, best: c.best, acc: c.n ? Math.round((10 * c.acc) / c.n) / 10 : null, seconds: c.sec, last: c.last })).sort((a, b) => b.runs - a.runs);
}

export interface SeriesPoint {
  at: number;
  /** réussite de la partie, en % */
  acc: number;
  /** moyenne des 3 dernières parties (lisse les hauts et les bas) */
  smooth: number;
  score: number;
  mode: string;
}

/** Courbe de réussite d'un jeu, de la plus ancienne partie à la plus récente (60 dernières parties au plus). */
export function progressSeries(runs: readonly StudentRun[], game: string): SeriesPoint[] {
  const own = runs.filter((r) => r.game === game && r.kind === 'game').sort((a, b) => a.at - b.at).slice(-60);
  return own.map((r, i) => {
    const w = own.slice(Math.max(0, i - 2), i + 1);
    return { at: r.at, acc: r.acc, smooth: Math.round((10 * w.reduce((s, x) => s + x.acc, 0)) / w.length) / 10, score: r.score, mode: r.mode };
  });
}

export type Trend = { kind: 'few' } | { kind: 'up' | 'down' | 'flat'; delta: number };

/** Tendance : moyenne des 5 dernières parties contre les 5 précédentes (au moins 6 parties). Écart de 5 points ou plus = tendance. */
export function trendOf(series: readonly SeriesPoint[]): Trend {
  if (series.length < 6) return { kind: 'few' };
  const last = series.slice(-5);
  const before = series.slice(-10, -5);
  const avg = (l: readonly SeriesPoint[]) => l.reduce((s, p) => s + p.acc, 0) / l.length;
  const delta = Math.round(avg(last) - avg(before));
  return { kind: delta >= 5 ? 'up' : delta <= -5 ? 'down' : 'flat', delta };
}

export interface RuleStat {
  game: string;
  level: string;
  label: string;
  shown: number;
  wrong: number;
  /** pourcentage d'erreurs */
  err: number;
  /** pourcentage d'erreurs possible au plus bas (prudence : peu de données = estimation floue) */
  errLo: number;
  picks: Record<string, number>;
}

const toStat = (i: StudentItem): RuleStat => {
  const w = wilson(i.wrong, i.shown);
  return { game: i.game, level: i.level, label: i.label, shown: i.shown, wrong: i.wrong, err: Math.round((1000 * i.wrong) / i.shown) / 10, errLo: w ? w.lo : 0, picks: i.picks };
};

/** Cumule les compteurs d'un même exercice rencontré à plusieurs niveaux ou en plusieurs fois. */
function mergeItems(list: readonly StudentItem[]): StudentItem[] {
  const m = new Map<string, StudentItem>();
  for (const i of list) {
    const key = `${i.game}|${i.k}|${i.item}`;
    const c = m.get(key);
    if (!c) m.set(key, { ...i, picks: { ...i.picks } });
    else {
      c.shown += i.shown;
      c.wrong += i.wrong;
      for (const [p, n] of Object.entries(i.picks)) c.picks[p] = (c.picks[p] ?? 0) + n;
    }
  }
  return [...m.values()];
}

/** Au moins ce nombre de manches avant de dire d'un point qu'il est faible ou fort. */
export const MIN_SHOWN = 8;

/** Familles de calculs ou règles : celles à retravailler (au plus d'erreurs) et celles bien maîtrisées. */
export function strengthsAndWeaknesses(items: readonly StudentItem[]): { weak: RuleStat[]; strong: RuleStat[] } {
  const rules = mergeItems(items.filter((i) => i.k === 'rule' && i.shown >= MIN_SHOWN)).map(toStat);
  const weak = rules.filter((r) => r.err >= 30 && r.errLo >= 15).sort((a, b) => b.err - a.err || b.shown - a.shown).slice(0, 5);
  const strong = rules.filter((r) => r.err <= 10 && r.shown >= 15).sort((a, b) => b.shown - a.shown).slice(0, 5);
  return { weak, strong };
}

/** Exercices précis les plus ratés (un calcul, un mot, une phrase), avec ce que l'élève a répondu à la place. */
export function missedItems(items: readonly StudentItem[], max = 8): RuleStat[] {
  return mergeItems(items.filter((i) => i.k === 'item' && i.wrong >= 2))
    .map(toStat)
    .sort((a, b) => b.wrong - a.wrong || b.err - a.err)
    .slice(0, max);
}

/** Parties par semaine sur les 8 dernières semaines (de la plus ancienne à la plus récente). */
export function weeklyActivity(runs: readonly StudentRun[], now: number, weeks = 8): { start: number; runs: number }[] {
  const out = Array.from({ length: weeks }, (_, i) => ({ start: now - (weeks - i) * 7 * DAY, runs: 0 }));
  for (const r of runs) {
    if (r.kind !== 'game') continue;
    const idx = weeks - 1 - Math.floor((now - r.at) / (7 * DAY));
    if (idx >= 0 && idx < weeks) out[idx].runs++;
  }
  return out;
}

export type Flag = 'never' | 'inactive' | 'struggling' | 'rising' | 'steady';

export interface FlagInfo {
  flag: Flag;
  label: string;
  /** jeu concerné (réussite basse ou progrès), sinon null */
  game: string | null;
}

/**
 * Jeux dont la valeur « acc » est un taux de bonnes réponses. Frappe ! en est exclu : sa valeur est une précision de frappe
 * (souvent au-dessus de 90 %), qu'on ne peut ni comparer ni moyenner avec un taux de bonnes réponses.
 */
export const SUCCESS_GAMES = ['math', 'spelling', 'facteur', 'lexique', 'memory'];

/** Ce que mesure « acc » pour un jeu. */
export const metricOf = (game: string) => (game === 'typing' ? 'précision' : 'réussite');

/** Réussite récente d'un élève à UN jeu : ses 5 dernières parties (n), et les 5 d'avant (n_prev). */
export interface GameRecent {
  game: string;
  n: number;
  n_prev: number;
  acc_recent: number | null;
  acc_prev: number | null;
}

/** Au moins ce nombre de parties récentes à un jeu avant d'en tirer un repère. */
export const MIN_RECENT = 3;

const rated = (games: readonly GameRecent[] | undefined) =>
  (games ?? []).filter((g) => SUCCESS_GAMES.includes(g.game) && g.n >= MIN_RECENT && g.acc_recent !== null);

/** Le jeu où l'élève réussit le moins en ce moment (celui qui mérite l'attention), ou null. */
export function focusGame(games: readonly GameRecent[] | undefined): GameRecent | null {
  const list = rated(games);
  if (list.length === 0) return null;
  return list.reduce((a, b) => ((b.acc_recent as number) < (a.acc_recent as number) ? b : a));
}

/** Écart entre les 5 dernières parties et les 5 d'avant, pour un jeu (null s'il n'y a pas assez de parties anciennes). */
export const deltaOf = (g: GameRecent | null): number | null =>
  g && g.acc_recent !== null && g.acc_prev !== null && g.n_prev >= MIN_RECENT ? Math.round(g.acc_recent - g.acc_prev) : null;

/**
 * Un seul repère par élève, pour repérer d'un coup d'œil qui a besoin d'attention. Jamais une note.
 * Tout est calculé JEU PAR JEU : un élève n'est jamais jugé sur un mélange de jeux différents.
 */
/**
 * La classe joue-t-elle en ce moment ? Si personne n'a joué depuis une semaine (vacances, sortie, période sans ordinateurs),
 * un élève absent du site n'a rien d'inquiétant : on ne le signale pas.
 */
export const classIsActive = (lastPlayed: readonly (number | null)[], now: number) => lastPlayed.some((t) => t !== null && now - t <= 7 * DAY);

export function flagOf(
  recent: { last_played: number | null; games?: readonly GameRecent[] },
  now: number,
  name: (g: string) => string = (g) => g,
  /** faux pendant les vacances de la classe (voir classIsActive) ; absent = on ne sait pas, on signale */
  classActive = true,
): FlagInfo {
  if (recent.last_played === null) return { flag: 'never', label: 'N’a pas encore joué', game: null };
  if (now - recent.last_played > 14 * DAY) {
    if (classActive) return { flag: 'inactive', label: 'N’a pas joué depuis 2 semaines', game: null };
    return { flag: 'steady', label: 'Pas de partie récente (classe en pause)', game: null };
  }
  const low = focusGame(recent.games);
  if (low && (low.acc_recent as number) < 60) return { flag: 'struggling', label: `À revoir · ${name(low.game)}`, game: low.game };
  const up = rated(recent.games)
    .map((g) => ({ g, d: deltaOf(g) }))
    .filter((x): x is { g: GameRecent; d: number } => x.d !== null && x.d >= 8)
    .sort((a, b) => b.d - a.d)[0];
  if (up) return { flag: 'rising', label: `En progrès · ${name(up.g.game)}`, game: up.g.game };
  return { flag: 'steady', label: 'Régulier', game: null };
}

/** Phrase d'accompagnement générée à partir des chiffres (aucune supposition au-delà des données). */
export function summarySentence(name: string, runs: readonly StudentRun[], weak: readonly RuleStat[], strong: readonly RuleStat[], trend: Trend, game?: { label: string; metric: string }): string {
  const what = game ? `sa ${game.metric} à ${game.label}` : 'sa réussite';
  const games = runs.filter((r) => r.kind === 'game').length;
  if (games === 0) return `${name} n’a pas encore joué.`;
  const parts: string[] = [];
  if (trend.kind === 'up') parts.push(`${what} progresse (+${trend.delta} points sur ses dernières parties)`);
  else if (trend.kind === 'down') parts.push(`${what} baisse (${trend.delta} points sur ses dernières parties)`);
  if (weak.length) parts.push(`à retravailler : ${weak.slice(0, 2).map((w) => w.label.toLowerCase()).join(' et ')}`);
  if (strong.length) parts.push(`bien maîtrisé : ${strong.slice(0, 2).map((w) => w.label.toLowerCase()).join(' et ')}`);
  return parts.length ? `${name} — ${parts.join(' ; ')}.` : `${name} a joué ${games} partie${games > 1 ? 's' : ''} ; pas encore assez de données pour une tendance.`;
}

/** À partir de quel taux d'erreurs un point de la classe mérite d'être montré. */
export const CLASS_ERR_MIN = 25;

/**
 * Ce que la classe rate le plus : les familles (ou règles) et les exercices précis au-dessus de CLASS_ERR_MIN % d'erreurs,
 * les plus ratés d'abord ; à égalité, celui qui touche le plus d'élèves.
 */
export function classWeakPoints<T extends { kind: 'rule' | 'item'; err: number; players: number }>(rows: readonly T[], max = 5): { rules: T[]; items: T[] } {
  const pick = (k: 'rule' | 'item') =>
    rows
      .filter((r) => r.kind === k && r.err >= CLASS_ERR_MIN)
      .sort((a, b) => b.err - a.err || b.players - a.players)
      .slice(0, max);
  return { rules: pick('rule'), items: pick('item') };
}

// ───────────────────────── Tableau des élèves : « à revoir » ou « réussite », sans note ─────────────────────────

/** Situation d'un élève, en un mot. Jamais un score : seulement s'il faut s'en occuper ou non. */
export type Status = 'review' | 'ok' | 'pause' | 'few' | 'never';

export interface StatusInfo {
  status: Status;
  /** mot affiché dans la pastille */
  label: string;
  /** précision discrète sous la pastille (ex. « en progrès »), sinon null */
  note: string | null;
}

/** Ordre de tri : ceux qui ont besoin d'aide d'abord. */
export const STATUS_ORDER: Record<Status, number> = { review: 0, pause: 1, never: 2, few: 3, ok: 4 };

/**
 * « À revoir » : la réussite récente à un jeu est basse. « Réussite » : les jeux assez joués se passent bien.
 * Quand il n'y a pas assez de parties pour en juger, on le dit (« Pas assez de parties ») plutôt que de féliciter à tort.
 */
export function statusOf(flag: FlagInfo, lastPlayed: number | null, games: readonly GameRecent[] | undefined, now: number): StatusInfo {
  if (flag.flag === 'never') return { status: 'never', label: 'Pas encore joué', note: null };
  if (flag.flag === 'inactive') return { status: 'pause', label: 'Sans partie récente', note: null };
  if (flag.flag === 'struggling') return { status: 'review', label: 'À revoir', note: null };
  if (lastPlayed !== null && now - lastPlayed > 14 * DAY) return { status: 'pause', label: 'Classe en pause', note: null };
  if (rated(games).length === 0) return { status: 'few', label: 'Pas assez de parties', note: null };
  return { status: 'ok', label: 'Réussite', note: flag.flag === 'rising' ? 'en progrès' : null };
}

/**
 * Où l'élève rencontre le plus de difficultés : le jeu où il réussit le moins (assez joué), et la famille d'exercices la plus
 * ratée (celle que le serveur calcule sur ses erreurs). Aucun chiffre : c'est une piste de travail, pas une note.
 */
export function hardestOf(games: readonly GameRecent[] | undefined, weak: { game: string; label: string } | null | undefined): { game: string | null; exercise: string | null; exerciseGame: string | null } {
  const g = focusGame(games);
  return { game: g ? g.game : weak ? weak.game : null, exercise: weak ? weak.label : null, exerciseGame: weak ? weak.game : null };
}

// ───────────────────────── Erreurs fréquentes de la classe : répartition en % ─────────────────────────

/**
 * Part de chaque famille dans l'ensemble des erreurs d'un jeu (la somme fait toujours 100 %, arrondis répartis au plus fort reste).
 * Les familles sans erreur sont omises ; les plus fréquentes d'abord.
 */
export function errorShare<T extends { wrong: number }>(rows: readonly T[]): Array<T & { share: number }> {
  const list = rows.filter((r) => r.wrong > 0);
  const total = list.reduce((n, r) => n + r.wrong, 0);
  if (total === 0) return [];
  const raw = list.map((r) => (100 * r.wrong) / total);
  const share = raw.map(Math.floor);
  let rest = 100 - share.reduce((a, b) => a + b, 0);
  raw
    .map((v, i) => ({ i, frac: v - Math.floor(v) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i)
    .forEach(({ i }) => {
      if (rest > 0) {
        share[i] += 1;
        rest -= 1;
      }
    });
  return list.map((r, i) => ({ ...r, share: share[i] })).sort((a, b) => b.share - a.share || b.wrong - a.wrong);
}
