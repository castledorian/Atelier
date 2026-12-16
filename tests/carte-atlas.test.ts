import { test } from 'node:test';
import assert from 'node:assert/strict';
import { atlasAfter, atlasStat, cleanAtlas, KNOWN_AT } from '../src/game/carte/atlas';
import { placesFor } from '../src/game/carte/places';

test('atlas : un lieu trouvé entre une fois, devient bien connu à la 3e partie, ne redescend jamais', () => {
  const id = placesFor('france', 'ce2')[0].id;
  let r = atlasAfter({}, [id, id]); // deux fois dans la même partie = une seule fois
  assert.deepEqual(r.fresh, [id]);
  assert.equal(r.store[id], 1);
  r = atlasAfter(r.store, [id]);
  assert.deepEqual(r.fresh, []);
  r = atlasAfter(r.store, [id]);
  r = atlasAfter(r.store, [id]);
  assert.equal(r.store[id], KNOWN_AT);
  assert.equal(atlasStat(r.store, 'france', 'ce2').known, 1);
});

test('atlas : les comptes sont bornés aux lieux de la classe, et les données douteuses sont écartées', () => {
  const places = placesFor('france', 'ce2');
  const full = atlasAfter({}, places.map((p) => p.id)).store;
  const s = atlasStat(full, 'france', 'ce2');
  assert.equal(s.seen, places.length);
  assert.equal(s.total, places.length);
  assert.equal(atlasStat(full, 'france', 'cp').total, placesFor('france', 'cp').length);
  assert.deepEqual(cleanAtlas({ 'france:x': 9, bad: 2, 'a:b': -1, 'a:c': 'x' }), { 'france:x': KNOWN_AT });
  assert.deepEqual(cleanAtlas([1, 2]), {});
});
