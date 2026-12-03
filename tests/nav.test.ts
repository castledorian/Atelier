import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAME_VIEWS, HOME_TITLE, VIEW_TITLE, allowedView, historyStep, isGameView, readNavState, viewTitle } from '../src/nav';
import type { View, Who } from '../src/nav';

const views = Object.keys(VIEW_TITLE) as View[];
const nobody: Who = { teacher: false, student: false, admin: false };

test('Navigation : chaque écran a un titre d\'onglet, distinct des autres et terminé par le nom du site', () => {
  assert.equal(viewTitle('home'), HOME_TITLE);
  const titles = views.map(viewTitle);
  assert.equal(new Set(titles).size, titles.length, 'deux écrans ont le même titre');
  for (const v of views) {
    assert.ok(VIEW_TITLE[v].trim().length > 0, v);
    if (v !== 'home') assert.ok(VIEW_TITLE[v].endsWith('— Atelier'), `${v} : « ${VIEW_TITLE[v]} »`);
  }
});

test('Navigation : les huit jeux sont reconnus comme jeux, et eux seuls', () => {
  assert.equal(GAME_VIEWS.length, 8);
  for (const g of GAME_VIEWS) assert.ok(isGameView(g) && g in VIEW_TITLE, g);
  for (const v of views.filter((x) => !GAME_VIEWS.includes(x as never))) assert.equal(isGameView(v), false, v);
});

test('Navigation : une entrée d\'historique n\'est lue que si elle est de nous et valide', () => {
  assert.equal(readNavState({ atelier: true, view: 'typing' }), 'typing');
  assert.equal(readNavState({ atelier: true, view: 'a11y' }), 'a11y');
  assert.equal(readNavState(null), null);
  assert.equal(readNavState(undefined), null);
  assert.equal(readNavState('home'), null);
  assert.equal(readNavState({}), null);
  assert.equal(readNavState({ view: 'home' }), null);
  assert.equal(readNavState({ atelier: 'oui', view: 'home' }), null);
  assert.equal(readNavState({ atelier: true, view: 'inconnu' }), null);
  assert.equal(readNavState({ atelier: true, view: 'toString' }), null, 'les propriétés héritées ne sont pas des écrans');
  assert.equal(readNavState({ atelier: true, view: 42 }), null);
});

test('Navigation : historique — marquer l\'entrée de départ sans en ajouter, puis une entrée par écran', () => {
  // premier affichage : on marque l'entrée existante, quelle qu'elle soit
  assert.equal(historyStep(true, null, 'home'), 'replace');
  assert.equal(historyStep(true, { atelier: true, view: 'typing' }, 'typing'), 'replace');
  // changement d'écran : nouvelle entrée
  assert.equal(historyStep(false, { atelier: true, view: 'home' }, 'typing'), 'push');
  assert.equal(historyStep(false, null, 'home'), 'push');
  // arrivée par « Retour » ou « Avancer » : l'entrée note déjà l'écran, on n'empile rien
  assert.equal(historyStep(false, { atelier: true, view: 'home' }, 'home'), 'none');
});

test('Navigation : « Retour » ne ramène pas dans l\'espace d\'un compte déconnecté', () => {
  assert.equal(allowedView('dashboard', nobody), 'home');
  assert.equal(allowedView('dashboard', { ...nobody, teacher: true }), 'dashboard');
  assert.equal(allowedView('admin', { ...nobody, teacher: true }), 'home', 'enseignant sans droits d\'administrateur');
  assert.equal(allowedView('admin', { teacher: true, student: false, admin: true }), 'admin');
  assert.equal(allowedView('sessions', nobody), 'home');
  assert.equal(allowedView('sessions', { ...nobody, student: true }), 'sessions');
  assert.equal(allowedView('goutte', { ...nobody, student: true }), 'goutte');
  assert.equal(allowedView('goutte', { teacher: true, student: true, admin: false }), 'home', 'la goutte est réservée aux élèves');
  assert.equal(allowedView('cave', nobody), 'home');
  assert.equal(allowedView('cave', { ...nobody, teacher: true }), 'cave');
  assert.equal(allowedView('cave', { ...nobody, student: true }), 'cave');
});

test('Navigation : les écrans publics et les jeux restent permis sans compte', () => {
  for (const v of views.filter((x) => !['dashboard', 'admin', 'sessions', 'goutte', 'cave'].includes(x))) {
    assert.equal(allowedView(v, nobody), v, v);
  }
});
