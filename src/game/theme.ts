/**
 * Thème de l'affichage : clair, sombre, ou automatique (comme l'appareil).
 * Le réglage est gardé sur l'appareil (champ `theme` des réglages) ; la page reçoit `data-theme="light|dark"`,
 * et les feuilles de style (styles/v2/sombre.css) changent les jetons de couleur.
 */

export type ThemePref = 'auto' | 'light' | 'dark';
export type Theme = 'light' | 'dark';

const SETTINGS_KEY = 'frappe.settings.v1';
const QUERY = '(prefers-color-scheme: dark)';

export const isThemePref = (v: unknown): v is ThemePref => v === 'auto' || v === 'light' || v === 'dark';

export const THEME_LABEL: Record<ThemePref, string> = { auto: 'Automatique', light: 'Clair', dark: 'Sombre' };
export const NEXT_THEME: Record<ThemePref, ThemePref> = { auto: 'light', light: 'dark', dark: 'auto' };

/** L'appareil préfère-t-il le sombre ? */
export function systemDark(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(QUERY).matches;
  } catch {
    return false;
  }
}

/** Thème choisi par la personne (clair par défaut tant qu'elle n'a rien choisi ; « auto » suit l'appareil). */
export function savedTheme(): ThemePref {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    const v = raw ? (JSON.parse(raw) as { theme?: unknown }).theme : undefined;
    return isThemePref(v) ? v : 'light';
  } catch {
    return 'light';
  }
}

/** Thème réellement affiché. */
export const resolveTheme = (pref: ThemePref = savedTheme()): Theme => (pref === 'auto' ? (systemDark() ? 'dark' : 'light') : pref);

const META_COLOR: Record<Theme, string> = { light: '#142b50', dark: '#0b1830' };

/** Pose le thème sur la page, la barre du navigateur et les contrôles natifs. */
export function applyTheme(pref: ThemePref = savedTheme()): void {
  if (typeof document === 'undefined') return;
  const t = resolveTheme(pref);
  const root = document.documentElement;
  root.dataset.theme = t;
  root.style.colorScheme = t;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', META_COLOR[t]);
  for (const fn of listeners) fn(t);
}

const listeners = new Set<(t: Theme) => void>();
/** Pour les jeux dessinés sur canevas : être prévenu d'un changement de thème. */
export function onThemeChange(fn: (t: Theme) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** À appeler une fois au démarrage : applique le thème et suit l'appareil quand le réglage est « automatique ». */
export function startTheme(): void {
  applyTheme();
  try {
    window.matchMedia(QUERY).addEventListener('change', () => {
      if (savedTheme() === 'auto') applyTheme('auto');
    });
  } catch {
    /* anciens navigateurs : le thème s'applique au prochain chargement */
  }
}
