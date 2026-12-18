/**
 * Outils communs aux jeux dessinés sur canevas (Frappe !, Course à l'encre, Mémoire d'encre, Lexique) :
 * la palette du site (papier, encre, ruban rouge), les deux polices, quelques fonctions de calcul et le rectangle arrondi.
 * Une seule définition : changer une couleur ici la change dans tous les jeux.
 */

import { onThemeChange, resolveTheme } from './theme';
import type { Theme as Theme_ } from './theme';

export const TAU = Math.PI * 2;

/** Palette « cahier » : papier, encre, ruban rouge. */
export let INK = '#142b50';
export let PAPER = '#f7f3ec';
export let PAPER_HI = '#fffdf8';
export let HEAD = '#ece6d8';
export let RED = '#b02a18';
export let RED_HI = '#f2603f';
/** Encre qui monte (Course à l'encre) : liquide et ses reflets. Plus clair que le papier en thème sombre, pour rester visible. */
export let INK_LIQ = '#142b50';
export let INK_LIQ_HI = '#2d2a24';
/** Étiquettes de Course : bas du dégradé, bonne réponse, erreur, vert lisible. */
export let CARD_LO = '#efe5cc';
export let CARD_OK = '#dff0e4';
export let CARD_BAD = '#f7d9d2';
export let GREEN_UI = '#1f6b3f';
/** Cartographe : mer, pays voisins, quadrillage. */
export let INK_RGB = '27,25,21';
/** Encre du moment (sombre sur papier clair, ivoire sur papier sombre) avec transparence. */
export const inkA = (a: number | string): string => `rgba(${INK_RGB},${a})`;
export let MAP_SEA = '#e1e3d3';
export let MAP_NEIGH = '#e9e0c7';
export let MAP_GRID = 'rgba(27,25,21,.2)';

/** Palette du thème sombre : papier bleu nuit, encre ivoire. Les moteurs relisent ces valeurs à chaque dessin. */
const LIGHT = { INK: '#142b50', PAPER: '#f7f3ec', PAPER_HI: '#fffdf8', HEAD: '#ece6d8', RED: '#b02a18', RED_HI: '#f2603f', INK_LIQ: '#142b50', INK_LIQ_HI: '#2d2a24', CARD_LO: '#efe5cc', CARD_OK: '#dff0e4', CARD_BAD: '#f7d9d2', GREEN_UI: '#1f6b3f', MAP_SEA: '#e1e3d3', MAP_NEIGH: '#e9e0c7', MAP_GRID: 'rgba(27,25,21,.2)', INK_RGB: '27,25,21' };
const DARK = { INK: '#f3eee2', PAPER: '#1d2f52', PAPER_HI: '#243864', HEAD: '#172746', RED: '#e8664f', RED_HI: '#ff8a6d', INK_LIQ: '#2c4a8c', INK_LIQ_HI: '#3d62ac', CARD_LO: '#1b2c4d', CARD_OK: '#244a39', CARD_BAD: '#53303a', GREEN_UI: '#86d0a2', MAP_SEA: '#13213c', MAP_NEIGH: '#22385f', MAP_GRID: 'rgba(243,238,226,.16)', INK_RGB: '243,238,226' };

function setPalette(t: Theme_) {
  const p = t === 'dark' ? DARK : LIGHT;
  INK = p.INK;
  PAPER = p.PAPER;
  PAPER_HI = p.PAPER_HI;
  HEAD = p.HEAD;
  RED = p.RED;
  RED_HI = p.RED_HI;
  INK_LIQ = p.INK_LIQ;
  INK_LIQ_HI = p.INK_LIQ_HI;
  CARD_LO = p.CARD_LO;
  CARD_OK = p.CARD_OK;
  CARD_BAD = p.CARD_BAD;
  GREEN_UI = p.GREEN_UI;
  MAP_SEA = p.MAP_SEA;
  MAP_NEIGH = p.MAP_NEIGH;
  MAP_GRID = p.MAP_GRID;
  INK_RGB = p.INK_RGB;
}

/** Polices : titres de machine à écrire, mots du jeu. */
export const F_DISP = 'Andika, "Segoe UI", system-ui, sans-serif';
export const F_WORD = 'Andika, "Segoe UI", system-ui, sans-serif';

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
  'encre-douce': '#44506a',
  'papier-clair': '#fffdf8',
  'papier-voile': '#efeadf',
  trait: '#ddd6c6',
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

/** `jeu` : identifiant du thème (frappe, course, chasse, orbite, memoire, pliage, carte, facteur, horloge, robot). */
const cache = new Map<string, Theme>();

export function readTheme(jeu: string): Theme {
  const hit = cache.get(jeu);
  if (hit) return hit;
  const css = typeof document !== 'undefined' && typeof getComputedStyle === 'function' ? getComputedStyle(document.documentElement) : null;
  const t: Theme = {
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
  if (css && css.getPropertyValue('--jeu-frappe').trim()) cache.set(jeu, t); // on ne garde que des valeurs lues dans la feuille chargée
  return t;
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

// Palette selon le thème au chargement, puis à chaque changement : les moteurs reconstruisent leur fond sur l'évènement « resize ».
if (typeof window !== 'undefined') {
  setPalette(resolveTheme());
  onThemeChange((t) => {
    setPalette(t);
    cache.clear();
    window.dispatchEvent(new Event('resize'));
  });
}

/** Retour dans les marges, sans voile sur le texte. Les pointillés distinguent
 * une erreur même lorsque les deux couleurs se ressemblent. */
export function drawMarginCue(c: CanvasRenderingContext2D, width: number, height: number, color: string, strength: number, error: boolean) {
  c.save();
  c.globalAlpha = Math.min(1, strength * 2);
  c.strokeStyle = color;
  c.lineWidth = 5;
  c.setLineDash(error ? [12, 7] : []);
  c.strokeRect(2.5, 2.5, width - 5, height - 5);
  c.restore();
}

/** Étiquette de cahier sous les annonces, dessinée avant les cibles interactives
 * ou pendant l'interlude. Le texte garde son propre rythme d'apparition. */
export function drawPaperLabel(c: CanvasRenderingContext2D, width: number, y: number, size: number, accent: string) {
  const w = Math.min(width - 16, Math.max(260, size * 9));
  const x = (width - w) / 2;
  const h = Math.max(68, size * 2.25);
  const top = y - h / 2;
  c.save();
  c.fillStyle = PAPER_HI;
  c.strokeStyle = accent;
  c.lineWidth = 2;
  rr(c, x, top, w, h, 9);
  c.fill();
  c.stroke();
  c.setLineDash([4, 4]);
  c.lineWidth = 1;
  rr(c, x + 5, top + 5, w - 10, h - 10, 5);
  c.stroke();
  c.translate(width / 2, top);
  c.rotate(-0.06);
  c.globalAlpha *= 0.8;
  c.fillStyle = '#f5b536';
  c.fillRect(-w * 0.1, -6, w * 0.2, 12);
  c.restore();
}
