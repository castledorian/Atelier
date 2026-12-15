import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOOK_RATIO, TIMING, centerBox, loadAnimEnabled, openMode, planOf, wasSeen, zoomFor } from '../src/game/notebook';

test('Ouverture du cahier : jamais pour qui demande moins de mouvement, ni si l\'animation est coupée', () => {
  assert.equal(openMode({ reduced: true, enabled: true, seen: false }), 'none');
  assert.equal(openMode({ reduced: true, enabled: true, seen: true }), 'none');
  assert.equal(openMode({ reduced: false, enabled: false, seen: false }), 'none');
});

test('Ouverture du cahier : complète la première fois de la séance, rapide ensuite', () => {
  assert.equal(openMode({ reduced: false, enabled: true, seen: false }), 'full');
  assert.equal(openMode({ reduced: false, enabled: true, seen: true }), 'fast');
});

test('Ouverture du cahier : l\'enchaînement est dans l\'ordre et reste court', () => {
  for (const mode of ['full', 'fast'] as const) {
    const p = planOf(mode);
    assert.equal(p.leafStarts.length, TIMING[mode].leaves);
    assert.ok(p.coverStart < p.coverEnd);
    assert.ok(p.leafStarts[0] >= p.coverStart, 'les pages se tournent une fois la couverture partie');
    for (let i = 1; i < p.leafStarts.length; i++) assert.ok(p.leafStarts[i] > p.leafStarts[i - 1]);
    assert.ok(p.zoomStart >= p.coverEnd, 'on entre dans la page quand la couverture est ouverte');
    assert.ok(p.zoomStart < p.leafEnd, 'l\'entrée dans la page commence avant la fin de la dernière page');
    assert.ok(p.total > p.zoomStart);
  }
  assert.ok(planOf('full').total <= 1300, 'la version complète ne dépasse pas 1,3 s');
  assert.ok(planOf('fast').total <= 450, 'la version rapide ne dépasse pas 0,45 s');
  assert.ok(planOf('fast').total < planOf('full').total);
});

test('Ouverture du cahier : sur téléphone le cahier reste à gauche du centre (une page), sur ordinateur le double page est centré', () => {
  const phone = centerBox(390, 844);
  assert.equal(phone.shift, 0, 'deux pages ne tiennent pas sur 390 px');
  assert.ok(phone.w <= 390 * 0.8 + 0.5);
  const pc = centerBox(1440, 900);
  assert.equal(pc.shift, pc.w / 2);
  assert.ok(pc.h <= 900 * 0.6 + 0.5);
  assert.ok(Math.abs(pc.w / pc.h - BOOK_RATIO) < 1e-9);
});

test('Ouverture du cahier : la page finale remplit tout l\'écran, sur tous les formats', () => {
  for (const [vw, vh] of [[1920, 1080], [1366, 768], [820, 1180], [390, 844], [844, 390], [320, 480]]) {
    const w = 160;
    const h = w / BOOK_RATIO;
    const z = zoomFor(vw, vh, w, h);
    assert.ok(w * z >= vw && h * z >= vh, `${vw}×${vh}`);
    const b = centerBox(vw, vh);
    assert.ok(b.w > 0 && b.h > 0 && b.h <= vh);
  }
});

test('Ouverture du cahier : sans stockage du navigateur, l\'animation est permise et la séance « neuve »', () => {
  // dans Node, localStorage et sessionStorage n'existent pas : les réglages ne doivent pas planter
  assert.equal(loadAnimEnabled(), true);
  assert.equal(wasSeen(), false);
});
