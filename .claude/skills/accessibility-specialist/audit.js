#!/usr/bin/env node
/**
 * audit.js : audit d'accessibilité automatisé d'Atelier (lecture seule).
 *
 * Ce script ne modifie aucun fichier du site et n'ajoute aucune dépendance au projet.
 * Il pilote un navigateur sans interface avec Playwright, installé hors du dépôt
 * (par exemple `npm i -g playwright`), puis signale les problèmes détectables
 * automatiquement. Cela représente environ 30 % des problèmes d'accessibilité :
 * le reste (lecteur d'écran, zoom 200 %, daltonisme, parcours élève réel) se teste à la main.
 *
 * Usage :
 *   node .claude/skills/accessibility-specialist/audit.js [cible] [options]
 *
 *   cible               URL (http://localhost:4173/) ou fichier HTML (défaut : dist/index.html)
 *   --widths 320,768,1280   largeurs de fenêtre à tester (défaut : 320,768,1280)
 *   --wait 1500             délai d'attente après chargement, en ms
 *   --tabs 40               nombre de tabulations pour contrôler le focus visible
 *   --axe [chemin]          injecte axe-core s'il est installé (ou depuis ce chemin)
 *   --chrome chemin         exécutable Chrome/Chromium à utiliser
 *   --json                  sortie JSON au lieu du texte
 *   --strict                code de sortie 1 s'il reste une erreur (sinon 0)
 *
 * Seul l'écran affiché au chargement est audité. Pour un autre écran (menu d'un jeu,
 * espace enseignant), lancer le site et passer son URL, ou utiliser un test Playwright dédié.
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';

// ---------- arguments ----------
const argv = process.argv.slice(2);
const flag = (name) => argv.includes(name);
const value = (name, def) => {
  const i = argv.indexOf(name);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : def;
};
const flagsWithValue = new Set(['--widths', '--wait', '--tabs', '--chrome', '--axe']);
const positional = argv.filter((a, i) => !a.startsWith('--') && !flagsWithValue.has(argv[i - 1]));
const target = positional[0] ?? 'dist/index.html';
const widths = value('--widths', '320,768,1280').split(',').map(Number).filter(Boolean);
const waitMs = Number(value('--wait', 1500));
const tabCount = Number(value('--tabs', 40));
const asJson = flag('--json');
const strict = flag('--strict');

if (flag('--help') || flag('-h')) {
  console.log(readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0].replace(/^#!.*\n/, ''));
  process.exit(0);
}

// ---------- Playwright (installé hors du projet) ----------
async function loadPlaywright() {
  for (const name of ['playwright', 'playwright-core']) {
    try {
      return await import(name);
    } catch {
      /* essai suivant */
    }
  }
  try {
    const root = execSync('npm root -g', { encoding: 'utf8' }).trim();
    const req = createRequire(join(root, 'noop.js'));
    for (const name of ['playwright', 'playwright-core']) {
      try {
        return req(name);
      } catch {
        /* essai suivant */
      }
    }
  } catch {
    /* npm absent */
  }
  return null;
}

const pw = await loadPlaywright();
if (!pw) {
  console.error(
    'Playwright est introuvable. Installez-le hors du projet (npm i -g playwright && npx playwright install chromium), ' +
      "puis relancez. Rien n'a été modifié.",
  );
  process.exit(2);
}
const chromium = (pw.chromium ?? pw.default?.chromium);

let url = target;
if (!/^https?:\/\//.test(target)) {
  const file = resolve(target);
  if (!existsSync(file)) {
    console.error(`Fichier introuvable : ${file}\nConstruisez le site (npm run build) ou passez une URL.`);
    process.exit(2);
  }
  url = pathToFileURL(file).href;
}
const origin = new URL(url).origin; // « null » pour file:// : on compare alors le protocole

// ---------- axe-core facultatif ----------
let axeSource = null;
if (flag('--axe')) {
  const given = value('--axe', null);
  const candidates = [];
  if (given) candidates.push(resolve(given));
  try {
    candidates.push(createRequire(import.meta.url).resolve('axe-core/axe.min.js'));
  } catch {
    /* non installé localement */
  }
  try {
    const root = execSync('npm root -g', { encoding: 'utf8' }).trim();
    candidates.push(join(root, 'axe-core', 'axe.min.js'));
  } catch {
    /* npm absent */
  }
  const found = candidates.find((p) => existsSync(p));
  if (found) axeSource = readFileSync(found, 'utf8');
  else console.error('axe-core introuvable : contrôles axe ignorés (npm i -g axe-core pour les activer).');
}

// ---------- contrôles exécutés dans la page ----------
function inPageChecks() {
  const out = [];
  const add = (rule, level, el, detail) => out.push({ rule, level, where: describe(el), detail });

  function describe(el) {
    if (!el || !el.tagName) return '(page)';
    if (el === document.documentElement || el === document.body || el === document.head) return el.tagName.toLowerCase();
    let s = el.tagName.toLowerCase();
    if (el.id) s += `#${el.id}`;
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
    if (cls) s += `.${cls}`;
    const txt = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 30);
    return txt ? `${s} « ${txt} »` : s;
  }
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0;
  };
  const parse = (c) => {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    return { r, g, b, a };
  };
  const over = (top, bottom) => {
    const a = top.a + bottom.a * (1 - top.a);
    if (a === 0) return { r: 0, g: 0, b: 0, a: 0 };
    const mix = (t, b2) => (t * top.a + b2 * bottom.a * (1 - top.a)) / a;
    return { r: mix(top.r, bottom.r), g: mix(top.g, bottom.g), b: mix(top.b, bottom.b), a };
  };
  const lum = ({ r, g, b }) => {
    const f = (v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const ratio = (a, b) => {
    const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (l1 + 0.05) / (l2 + 0.05);
  };
  // Fond effectif : on empile les fonds des ancêtres ; image de fond = non calculable.
  function backdrop(el) {
    const chain = [];
    for (let n = el; n; n = n.parentElement) chain.push(n);
    let base = { r: 255, g: 255, b: 255, a: 1 };
    let unknown = false;
    for (const n of chain.reverse()) {
      const cs = getComputedStyle(n);
      if (cs.backgroundImage && cs.backgroundImage !== 'none') unknown = true;
      const bg = parse(cs.backgroundColor);
      if (bg && bg.a > 0) base = over(bg, base);
    }
    return { base, unknown };
  }
  const accessibleName = (el) => {
    const lab = el.getAttribute('aria-label');
    if (lab && lab.trim()) return lab.trim();
    const by = el.getAttribute('aria-labelledby');
    if (by) {
      const t = by.split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? '').join(' ').trim();
      if (t) return t;
    }
    const txt = (el.textContent || '').trim();
    if (txt) return txt;
    const img = el.querySelector('img[alt]:not([alt=""]), svg[aria-label], svg title');
    if (img) return 'image';
    if (el.getAttribute('title')) return el.getAttribute('title');
    return '';
  };

  // Structure de la page
  if (!document.documentElement.lang) add('lang', 'erreur', document.documentElement, "attribut lang absent sur <html>");
  if (!document.title.trim()) add('title', 'erreur', document.head, 'titre de page vide');
  if (!document.querySelector('main, [role="main"]')) add('repère-main', 'avertissement', document.body, 'aucun repère <main>');
  const h1s = document.querySelectorAll('h1');
  if (h1s.length === 0) add('h1', 'avertissement', document.body, 'aucun titre <h1>');
  if (h1s.length > 1) add('h1', 'avertissement', h1s[1], `${h1s.length} titres <h1> sur la page`);
  let prev = 0;
  document.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach((h) => {
    if (!visible(h)) return;
    const n = Number(h.tagName[1]);
    if (prev && n > prev + 1) add('niveaux-titres', 'avertissement', h, `saut de niveau h${prev} vers h${n}`);
    prev = n;
  });
  const vp = document.querySelector('meta[name="viewport"]')?.content ?? '';
  if (/user-scalable\s*=\s*(no|0)/i.test(vp) || /maximum-scale\s*=\s*1(\.0)?\b/i.test(vp)) {
    add('zoom-bloqué', 'erreur', document.head, `le zoom est désactivé (${vp})`);
  }

  // Débordement horizontal
  const doc = document.documentElement;
  if (doc.scrollWidth > window.innerWidth + 1) {
    add('défilement-horizontal', 'erreur', doc, `contenu de ${doc.scrollWidth}px dans une fenêtre de ${window.innerWidth}px`);
  }

  // Images, boutons, liens, champs
  document.querySelectorAll('img').forEach((el) => {
    if (visible(el) && !el.hasAttribute('alt')) add('image-sans-alt', 'erreur', el, 'attribut alt absent');
  });
  document.querySelectorAll('button, [role="button"], a[href], [role="link"]').forEach((el) => {
    if (visible(el) && !accessibleName(el)) add('nom-accessible', 'erreur', el, 'aucun nom accessible (texte, aria-label ou alt)');
  });
  document.querySelectorAll('input:not([type="hidden"]), select, textarea').forEach((el) => {
    if (!visible(el)) return;
    const labelled =
      el.getAttribute('aria-label') ||
      el.getAttribute('aria-labelledby') ||
      (el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`)) ||
      el.closest('label');
    if (!labelled) add('champ-sans-libellé', 'erreur', el, 'aucun libellé associé');
  });
  document.querySelectorAll('[tabindex]').forEach((el) => {
    if (Number(el.getAttribute('tabindex')) > 0) add('tabindex-positif', 'avertissement', el, 'tabindex positif : ordre de tabulation artificiel');
  });

  // Cibles tactiles (objectif du projet : 44 × 44 px)
  document.querySelectorAll('button, [role="button"], a[href], input:not([type="hidden"]), select, summary, [tabindex="0"]').forEach((el) => {
    if (!visible(el)) return;
    const r = el.getBoundingClientRect();
    if (r.width < 44 || r.height < 44) {
      const inlineLink = el.tagName === 'A' && getComputedStyle(el).display === 'inline';
      add('cible-tactile', inlineLink ? 'info' : 'avertissement', el, `${Math.round(r.width)} × ${Math.round(r.height)} px (minimum visé : 44 × 44)`);
    }
  });

  // Texte : taille et contraste (calculés, pas estimés)
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    if (!t.nodeValue.trim()) continue;
    const el = t.parentElement;
    if (!el || seen.has(el) || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(el.tagName) || !visible(el)) continue;
    seen.add(el);
    const cs = getComputedStyle(el);
    const px = parseFloat(cs.fontSize);
    if (px < 14) add('texte-trop-petit', 'avertissement', el, `${px.toFixed(1)} px (minimum visé : 14 px pour tout texte porteur de sens)`);
    const fg = parse(cs.color);
    if (!fg) continue;
    const { base, unknown } = backdrop(el);
    if (unknown) {
      add('contraste-non-calculé', 'info', el, 'fond en image ou dégradé : à vérifier à la main');
      continue;
    }
    const text = over({ ...fg, a: fg.a * Number(cs.opacity) }, base);
    const r = ratio(text, base);
    const large = px >= 24 || (px >= 18.66 && Number(cs.fontWeight) >= 700);
    const need = large ? 3 : 4.5;
    if (r < need) add('contraste', 'erreur', el, `rapport ${r.toFixed(2)}:1 (minimum ${need}:1, ${px.toFixed(0)} px)`);
  }
  return out;
}

// ---------- exécution ----------
const launchOptions = { headless: true };
const chromePath = value('--chrome', null);
if (chromePath) launchOptions.executablePath = chromePath;
let browser;
try {
  browser = await chromium.launch(launchOptions);
} catch (e) {
  console.error(`Impossible de lancer le navigateur : ${e.message.split('\n')[0]}\nEssayez --chrome /chemin/vers/chrome.`);
  process.exit(2);
}

const report = { cible: url, largeurs: {}, global: [] };
const thirdParty = new Set();
const consoleErrors = new Set();

for (const width of widths) {
  const ctx = await browser.newContext({
    viewport: { width, height: width < 600 ? 800 : 900 },
    hasTouch: width < 900,
    serviceWorkers: 'block',
  });
  const page = await ctx.newPage();
  page.on('request', (req) => {
    const u = new URL(req.url());
    if (u.protocol === 'data:' || u.protocol === 'blob:') return;
    const same = origin === 'null' ? u.protocol === 'file:' : u.origin === origin;
    if (!same) thirdParty.add(u.origin);
  });
  page.on('console', (m) => m.type() === 'error' && consoleErrors.add(m.text().slice(0, 160)));
  page.on('pageerror', (e) => consoleErrors.add(String(e.message).slice(0, 160)));

  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(waitMs);

  const findings = await page.evaluate(inPageChecks);

  // axe-core (facultatif)
  if (axeSource) {
    await page.evaluate(axeSource);
    const res = await page.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }));
    for (const v of res.violations) {
      for (const n of v.nodes.slice(0, 3)) {
        findings.push({ rule: `axe:${v.id}`, level: v.impact === 'minor' ? 'info' : 'erreur', where: n.target.join(' '), detail: v.help });
      }
    }
  }

  // Focus clavier visible
  const focusIssues = [];
  for (let i = 0; i < tabCount; i++) {
    await page.keyboard.press('Tab');
    const info = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const cs = getComputedStyle(el);
      const outline = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0;
      const shadow = cs.boxShadow && cs.boxShadow !== 'none';
      const tag = el.tagName.toLowerCase() + (el.id ? `#${el.id}` : '');
      const txt = (el.textContent || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 30);
      return { ok: outline || shadow, where: txt ? `${tag} « ${txt} »` : tag, key: tag + txt };
    });
    if (info && !info.ok && !focusIssues.some((f) => f.key === info.key)) focusIssues.push(info);
  }
  for (const f of focusIssues) findings.push({ rule: 'focus-invisible', level: 'erreur', where: f.where, detail: 'aucun contour ni ombre au focus clavier' });

  // Mouvement réduit : animations infinies encore actives ?
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForTimeout(300);
  const motion = await page.evaluate(() =>
    document
      .getAnimations()
      .filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity)
      .map((a) => (a.effect?.target?.tagName || '?').toLowerCase() + (a.effect?.target?.className && typeof a.effect.target.className === 'string' ? '.' + a.effect.target.className.split(/\s+/)[0] : '')),
  );
  for (const m of [...new Set(motion)].slice(0, 8)) {
    findings.push({ rule: 'mouvement-réduit', level: 'avertissement', where: m, detail: 'animation infinie encore active avec prefers-reduced-motion: reduce' });
  }

  // Regroupement par règle pour limiter le bruit
  const groups = {};
  for (const f of findings) (groups[`${f.level}|${f.rule}`] ??= []).push(f);
  report.largeurs[width] = Object.entries(groups).map(([k, list]) => {
    const [level, rule] = k.split('|');
    return { level, rule, total: list.length, exemples: list.slice(0, 4).map((f) => `${f.where} : ${f.detail}`) };
  });
  await ctx.close();
}
await browser.close();

if (thirdParty.size) report.global.push({ level: 'erreur', rule: 'requêtes-tierces', detail: `domaines externes contactés : ${[...thirdParty].join(', ')}` });
if (consoleErrors.size) report.global.push({ level: 'avertissement', rule: 'erreurs-console', detail: [...consoleErrors].slice(0, 5).join(' | ') });

const order = { erreur: 0, avertissement: 1, info: 2 };
const nonTeste = [
  'lecteur d\'écran (VoiceOver, NVDA)',
  'zoom 200 % et texte agrandi',
  'daltonisme et lisibilité réelle des couleurs',
  'contenu interne des jeux sur canvas',
  'écrans derrière une connexion ou un clic (menus de jeu, espace enseignant, fiche élève)',
  'durée et rythme des consignes, compréhension par un enfant',
];

if (asJson) {
  console.log(JSON.stringify({ ...report, nonTeste }, null, 2));
} else {
  console.log(`Audit d'accessibilité Atelier : ${url}`);
  console.log(`Largeurs testées : ${widths.join(', ')} px | focus clavier : ${tabCount} tabulations${axeSource ? ' | axe-core actif' : ''}\n`);
  for (const [w, list] of Object.entries(report.largeurs)) {
    console.log(`=== ${w} px ===`);
    if (!list.length) console.log('  Aucun problème détecté automatiquement.');
    for (const g of list.sort((a, b) => order[a.level] - order[b.level] || b.total - a.total)) {
      console.log(`  [${g.level}] ${g.rule} (${g.total})`);
      for (const ex of g.exemples) console.log(`      - ${ex}`);
    }
    console.log('');
  }
  if (report.global.length) {
    console.log('=== Global ===');
    for (const g of report.global) console.log(`  [${g.level}] ${g.rule} : ${g.detail}`);
    console.log('');
  }
  console.log('Non testé par ce script (à vérifier à la main) :');
  for (const n of nonTeste) console.log(`  - ${n}`);
}

const errors =
  Object.values(report.largeurs).flat().filter((g) => g.level === 'erreur').length + report.global.filter((g) => g.level === 'erreur').length;
process.exit(strict && errors ? 1 : 0);
