/** Valeur affichée d'un score qui monte : `p` va de 0 à 1, rapide au début puis posé sur la valeur exacte. */
export function countAt(value: number, p: number): number {
  const t = Math.min(1, Math.max(0, p));
  return Math.round(value * (1 - (1 - t) ** 3));
}
