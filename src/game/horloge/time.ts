/**
 * « L'Horloge » — l'heure : calculs et mots.
 * Tout est pur (pas d'écran, pas d'horloge du poste) pour être testé. Les heures vont de 1 à 12 (cadran), les minutes de 0 à 59.
 */

export interface Time {
  /** 1 à 12 */
  h: number;
  /** 0 à 59 */
  m: number;
}

const HOURS = ['', 'une heure', 'deux heures', 'trois heures', 'quatre heures', 'cinq heures', 'six heures', 'sept heures', 'huit heures', 'neuf heures', 'dix heures', 'onze heures', 'midi'];
const NUM: Record<number, string> = { 1: 'une', 2: 'deux', 3: 'trois', 4: 'quatre', 5: 'cinq', 10: 'dix', 20: 'vingt', 25: 'vingt-cinq' };

/** Minutes écoulées depuis 12 h sur le cadran (0 à 719) : deux heures sont les mêmes si ce nombre est le même. */
export const minutesOf = (t: Time): number => (t.h % 12) * 60 + t.m;

export const sameTime = (a: Time, b: Time): boolean => minutesOf(a) === minutesOf(b);

/** L'heure obtenue en ajoutant `d` minutes (sur 12 heures). */
export function addMinutes(t: Time, d: number): Time {
  const total = (((minutesOf(t) + d) % 720) + 720) % 720;
  const hh = Math.floor(total / 60);
  return { h: hh === 0 ? 12 : hh, m: total % 60 };
}

/** Écriture chiffrée : « 3 h », « 3 h 30 ». */
export const digitalOf = (t: Time): string => (t.m === 0 ? `${t.h} h` : `${t.h} h ${String(t.m).padStart(2, '0')}`);

const hourName = (h: number): string => HOURS[h];
const numName = (n: number): string => NUM[n] ?? String(n);

/** Écriture en lettres, comme on la dit : « trois heures et demie », « quatre heures moins vingt », « midi et quart ». */
export function wordsOf(t: Time): string {
  const { h, m } = t;
  const next = (h % 12) + 1;
  if (m === 0) return hourName(h);
  if (m === 15) return `${hourName(h)} et quart`;
  if (m === 30) return h === 12 ? 'midi et demi' : `${hourName(h)} et demie`;
  if (m === 45) return `${hourName(next)} moins le quart`;
  if (m < 30) return `${hourName(h)} ${numName(m)}`;
  return `${hourName(next)} moins ${numName(60 - m)}`;
}

/** Durée écrite : « 45 min », « 2 h », « 1 h 45 min ». */
export function durationOf(min: number): string {
  const h = Math.floor(min / 60);
  const r = min % 60;
  if (h === 0) return `${r} min`;
  return r === 0 ? `${h} h` : `${h} h ${r} min`;
}

/** Durée en toutes lettres pour les lecteurs d'écran : « 1 heure 45 minutes ». */
export function durationWords(min: number): string {
  const h = Math.floor(min / 60);
  const r = min % 60;
  const hs = h > 0 ? `${h} heure${h > 1 ? 's' : ''}` : '';
  const rs = r > 0 ? `${r} minute${r > 1 ? 's' : ''}` : '';
  return [hs, rs].filter(Boolean).join(' ');
}

/** Angles des aiguilles en degrés (0 = vers le 12, dans le sens des aiguilles d'une montre). La petite aiguille avance avec les minutes, comme sur une vraie horloge. */
export const minuteAngle = (t: Time): number => t.m * 6;
export const hourAngle = (t: Time): number => ((t.h % 12) + t.m / 60) * 30;

/** Première lettre en majuscule. */
export const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** Où sont les aiguilles, dit avec les chiffres du cadran (pour les lecteurs d'écran : on décrit ce qu'on voit, on ne donne pas l'heure). */
export function handsText(t: Time): string {
  const mn = t.m / 5;
  const minute = Number.isInteger(mn) ? `sur le ${mn === 0 ? 12 : mn}` : `entre le ${Math.floor(mn)} et le ${Math.floor(mn) + 1}`;
  const hour = t.m === 0 ? `sur le ${t.h}` : `entre le ${t.h} et le ${(t.h % 12) + 1}`;
  return `La petite aiguille est ${hour}. La grande aiguille est ${minute}.`;
}

export interface Jump {
  from: Time;
  to: Time;
  min: number;
}

/** Le calcul d'une durée en sauts : jusqu'à l'heure pile, puis les heures entières, puis les minutes restantes (8 h 45 + 3 h 45 : 15 min, 3 h, 30 min). */
export function jumpsOf(start: Time, minutes: number): Jump[] {
  const jumps: Jump[] = [];
  let cur = start;
  let left = minutes;
  const push = (d: number) => {
    const to = addMinutes(cur, d);
    jumps.push({ from: cur, to, min: d });
    cur = to;
    left -= d;
  };
  if (cur.m !== 0 && left >= 60 - cur.m) push(60 - cur.m);
  const hours = Math.floor(left / 60) * 60;
  if (hours > 0) push(hours);
  if (left > 0) push(left);
  return jumps;
}
