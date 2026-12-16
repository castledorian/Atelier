/**
 * Collection « tables maîtrisées » (Course à l'encre, « Réviser une table »).
 * Une table est maîtrisée quand les 12 calculs d'un entraînement sont tous justes du premier coup.
 * Rien ne se perd : une table maîtrisée le reste. Gardé sur l'appareil seulement, sans identifiant.
 */

const KEY = 'atelier.course.tables.v1';
export const TABLE_NUMS = [2, 3, 4, 5, 6, 7, 8, 9] as const;

/** Liste propre : tables de 2 à 9, sans doublon, dans l'ordre. */
export function cleanTables(v: unknown): number[] {
  if (!Array.isArray(v)) return [];
  return TABLE_NUMS.filter((n) => v.includes(n));
}

/** Un entraînement sur la table `n` la fait-elle entrer dans la collection ? */
export function masteredNow(table: number | null, cleared: boolean, wrong: number): boolean {
  return table !== null && (TABLE_NUMS as readonly number[]).includes(table) && cleared && wrong === 0;
}

export function loadTables(): number[] {
  try {
    return cleanTables(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return [];
  }
}

/** Ajoute la table ; renvoie vrai si elle est nouvelle dans la collection. */
export function addTable(n: number): boolean {
  const all = loadTables();
  if (all.includes(n)) return false;
  try {
    localStorage.setItem(KEY, JSON.stringify(cleanTables([...all, n])));
  } catch {
    /* stockage plein ou refusé : tant pis, la partie continue */
  }
  return true;
}
