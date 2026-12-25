/**
 * Fin de partie : la touche R relance tout de suite (bouton marqué `data-rejouer`).
 * Frappe ! n'est pas concerné (R y est une lettre que l'on est en train de taper) ; le Cartographe gère déjà R lui-même.
 */
export function startReplayKey(): () => void {
  const onKey = (e: KeyboardEvent) => {
    if (e.key.toLowerCase() !== 'r' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    if ((e.target as HTMLElement | null)?.closest('input, textarea, select, [contenteditable="true"]')) return;
    const btn = document.querySelector<HTMLButtonElement>('[data-rejouer]');
    if (!btn || btn.disabled) return;
    e.preventDefault();
    btn.click();
  };
  window.addEventListener('keydown', onKey);
  return () => window.removeEventListener('keydown', onKey);
}
