/**
 * Outils communs aux jeux dessinés sur canevas (Frappe !, Course à l'encre, Mémoire d'encre, Lexique) :
 * la palette du site (papier, encre, ruban rouge), les deux polices, quelques fonctions de calcul et le rectangle arrondi.
 * Une seule définition : changer une couleur ici la change dans tous les jeux.
 */

export const TAU = Math.PI * 2;

/** Palette « cahier » : papier, encre, ruban rouge. */
export const INK = '#1b1915';
export const PAPER = '#efe6d2';
export const PAPER_HI = '#faf5e8';
export const HEAD = '#e4d9bf';
export const RED = '#b02a18';
export const RED_HI = '#f2603f';

/** Polices : titres de machine à écrire, mots du jeu. */
export const F_DISP = '"Special Elite", "Courier New", monospace';
export const F_WORD = '"Courier Prime", "Courier New", monospace';

/** Police du texte (système de design v2) : consignes et messages des jeux. Les scores gardent F_WORD (Courier Prime). */
export const F_TEXT = 'Andika, "Segoe UI", system-ui, sans-serif';

/**
 * Couleurs d'un jeu sur canevas, lues dans les jetons du système de design (styles/v2/tokens.css) : une seule source de valeurs.
 * Les valeurs de repli ne servent que hors navigateur (tests) ou si la feuille n'est pas encore chargée.
 */
export interface Theme {
  /** couleur du cahier du jeu (bandes, remplissages) */
  jeu: string;
  /** même teinte, assez foncée pour du texte sur papier */
  jeuEncre: string;
  jeuVoile: string;
  encre: string;
  encreDouce: string;
  papierClair: string;
  papierVoile: string;
  trait: string;
  /** erreur bienveillante (jamais le rouge du ruban) */
  attention: string;
  /** récompense */
  or: string;
  orEncre: string;
  ruban: string;
  marge: string;
}

const FALLBACK: Record<string, string> = {
  'jeu-frappe': '#2b3f63',
  'jeu-frappe-encre': '#2b3f63',
  'jeu-frappe-voile': '#e6e4e0',
  encre: INK,
  'encre-douce': '#5d564a',
  'papier-clair': '#fffbf1',
  'papier-voile': '#efe5cf',
  trait: '#d9cfba',
  attention: '#9a4a12',
  or: '#c8961e',
  'or-encre': '#7a5a10',
  ruban: RED,
  marge: '#c43428a6',
};

function token(css: CSSStyleDeclaration | null, name: string): string {
  const v = css?.getPropertyValue(`--${name}`).trim();
  return v || FALLBACK[name] || INK;
}

/** `jeu` : identifiant du thème (frappe, course, chasse, orbite, memoire, pliage, carte, facteur). */
export function readTheme(jeu: string): Theme {
  const css = typeof document !== 'undefined' && typeof getComputedStyle === 'function' ? getComputedStyle(document.documentElement) : null;
  return {
    jeu: token(css, `jeu-${jeu}`),
    jeuEncre: token(css, `jeu-${jeu}-encre`),
    jeuVoile: token(css, `jeu-${jeu}-voile`),
    encre: token(css, 'encre'),
    encreDouce: token(css, 'encre-douce'),
    papierClair: token(css, 'papier-clair'),
    papierVoile: token(css, 'papier-voile'),
    trait: token(css, 'trait'),
    attention: token(css, 'attention'),
    or: token(css, 'or'),
    orEncre: token(css, 'or-encre'),
    ruban: token(css, 'ruban'),
    marge: token(css, 'marge'),
  };
}

/** Une couleur #rrggbb avec une transparence (0 à 1), pour les dégradés et les éclairs. */
export function alpha(hex: string, a: number): string {
  const m = /^#([0-9a-f]{6})/i.exec(hex.trim());
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a.toFixed(3)})`;
}

export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

/** Trace (sans remplir) un rectangle aux coins arrondis ; une largeur négative est ramenée à 0. */
export function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  if (w < 0) w = 0;
  r = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
