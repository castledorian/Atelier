/**
 * Courbe de progression visée sur l'année scolaire.
 *
 * L'objectif de réussite (Apprenti 95 %, Standard 85 %, Expert 65 %) est ce que les élèves doivent atteindre EN FIN D'ANNÉE,
 * pas dès la rentrée. Entre les deux, la réussite attendue monte : vite en automne (les élèves découvrent le jeu et les
 * exercices), puis de plus en plus doucement au printemps (plateau). C'est une courbe de type exponentielle saturante,
 * comme les courbes d'apprentissage classiques : f(p) = (1 − e^(−k·p)) / (1 − e^(−k)), p allant de 0 (rentrée) à 1 (fin d'année).
 *
 * Ces fonctions sont pures : la date est toujours passée en paramètre.
 */

/** Rentrée : 1er septembre. Fin d'année : 4 juillet (début des vacances d'été). Mois comptés à partir de 0. */
const START_MONTH = 8;
const END_MONTH = 6;
const END_DAY = 4;
/** Raideur de la montée : plus k est grand, plus la courbe monte vite au début puis se couche. 1,5 = environ la moitié du chemin à la mi-décembre. */
export const CURVE_SHAPE = 1.5;

/** Début de l'année scolaire qui contient cette date (août compte déjà pour la rentrée suivante). */
function schoolYearStart(at: Date): Date {
  const y = at.getMonth() >= START_MONTH - 1 ? at.getFullYear() : at.getFullYear() - 1;
  return new Date(y, START_MONTH, 1);
}

/** Avancement dans l'année scolaire : 0 à la rentrée, 1 au 4 juillet, borné entre les deux (les vacances d'été comptent 1, puis 0 en août). */
export function schoolYearProgress(at: Date): number {
  const start = schoolYearStart(at);
  const end = new Date(start.getFullYear() + 1, END_MONTH, END_DAY);
  const p = (at.getTime() - start.getTime()) / (end.getTime() - start.getTime());
  return Math.min(1, Math.max(0, p));
}

/** Part du chemin déjà parcourue entre le point de départ et l'objectif de fin d'année, de 0 à 1 (courbe saturante). */
export function curveShare(p: number, shape = CURVE_SHAPE): number {
  const x = Math.min(1, Math.max(0, p));
  return (1 - Math.exp(-shape * x)) / (1 - Math.exp(-shape));
}

/**
 * Réussite visée à une date : part du départ, finit à l'objectif de fin d'année. Arrondie au point près
 * (la tolérance est de ± 5 points : un dixième de point ne changerait aucun verdict).
 */
export function rampedTarget(start: number, end: number, at: Date): number {
  return Math.round(start + (end - start) * curveShare(schoolYearProgress(at)));
}

/** Le milieu d'une période de `days` jours qui finit maintenant : la date à laquelle on compare la réussite mesurée sur cette période. */
export function windowMiddle(days: number, now: Date = new Date()): Date {
  return new Date(now.getTime() - (days * 24 * 60 * 60 * 1000) / 2);
}

/**
 * Le milieu de « la rentrée jusqu'à maintenant » : la date de comparaison des statistiques cumulées depuis le début
 * (celles qui n'ont pas de période, comme les exercices un par un).
 */
export function yearToDateMiddle(now: Date = new Date()): Date {
  const start = schoolYearStart(now);
  return new Date(start.getTime() + (Math.max(now.getTime(), start.getTime()) - start.getTime()) / 2);
}

/** Les 1ers de chaque mois de la rentrée à juillet, pour afficher la courbe (septembre → juillet). */
export function schoolMonths(year: number): Date[] {
  const out: Date[] = [];
  for (let m = 0; m < 11; m++) out.push(new Date(m < 4 ? year : year + 1, (START_MONTH + m) % 12, 1));
  out[10] = new Date(year + 1, END_MONTH, END_DAY);
  return out;
}
