import type { Item } from '../../game/spelling/engine';
import { afterGame, cleanState, dayOf, dueIds } from '../../game/spelling/review';
import type { ReviewState } from '../../game/spelling/review';

const SEEN_KEY = 'atelier.spelling.seen.v2';
export const loadSeen = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
};
/** On retient les dernières phrases jouées : la partie suivante en propose d'autres. */
export const rememberSeen = (ids: string[]) => {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify([...loadSeen(), ...ids].slice(-30)));
  } catch {
    /* ignoré */
  }
};

export const RETRY_KEY = 'atelier.spelling.retry.v2';
export const CONSOL_KEY = 'atelier.spelling.consol.v1';
const readState = (): ReviewState => {
  let retry: unknown = [];
  let consol: unknown = [];
  try {
    retry = JSON.parse(localStorage.getItem(RETRY_KEY) ?? '[]');
    consol = JSON.parse(localStorage.getItem(CONSOL_KEY) ?? '[]');
  } catch {
    /* ignoré : on repart de zéro */
  }
  return cleanState({ retry, consol });
};
/** Les phrases à reproposer : les ratées, puis les révisions dont le jour est venu. */
export const loadRetry = (): string[] => dueIds(readState(), dayOf(new Date()));
/** Après une partie : les phrases ratées reviendront la prochaine fois ; celles revues et réussies reviennent une dernière fois dans quelques jours. */
export const saveRetry = (used: ReadonlySet<string>, missed: readonly Item[]) => {
  try {
    const next = afterGame(readState(), used, missed.map((m) => m.id), dayOf(new Date()));
    localStorage.setItem(RETRY_KEY, JSON.stringify(next.retry));
    localStorage.setItem(CONSOL_KEY, JSON.stringify(next.consol));
  } catch {
    /* ignoré */
  }
};
export const TUTO_KEY = 'atelier.spelling.tuto.v1';
export const tutoSeen = (): boolean => {
  try {
    const seen = localStorage.getItem(TUTO_KEY) === '1';
    localStorage.setItem(TUTO_KEY, '1');
    return seen;
  } catch {
    return true;
  }
};
