import type { GameId } from './goutte/rules';
import type { LastGame } from './goutte/store';
import type { SessionInfo } from '../server/types';

/**
 * Le bouton « Reprendre » de l'accueil : une seule proposition, toujours tirée de données réelles.
 *  1. une séance de classe ouverte, avec des essais restants (l'enseignant l'a demandée : elle passe en premier) ;
 *  2. sinon le dernier jeu vraiment joué sur cet appareil par cet élève, s'il existe au niveau choisi ;
 *  3. sinon rien.
 */
export type Resume =
  | { kind: 'session'; game: GameId; title: string; left: number; count: number }
  | { kind: 'last'; game: GameId; at: number };

export function pickResume(sessions: readonly SessionInfo[] | null, last: LastGame | null, available: (g: GameId) => boolean): Resume | null {
  const open = (sessions ?? []).filter((s) => s.active && s.attempts_used < s.max_attempts);
  if (open.length > 0) {
    const s = open[0];
    return { kind: 'session', game: s.game, title: s.title, left: s.max_attempts - s.attempts_used, count: open.length };
  }
  if (last && available(last.game)) return { kind: 'last', game: last.game, at: last.at };
  return null;
}

const parisDay = (t: number) => new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });

/** « aujourd'hui », « hier », « il y a 4 jours », puis la date (« le 2 novembre »), à l'heure de Paris. */
export function whenLabel(at: number, now: number = Date.now()): string {
  const days = Math.round((Date.parse(parisDay(now)) - Date.parse(parisDay(at))) / 86_400_000);
  if (days <= 0) return 'aujourd’hui';
  if (days === 1) return 'hier';
  if (days < 7) return `il y a ${days} jours`;
  return `le ${new Date(at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })}`;
}
