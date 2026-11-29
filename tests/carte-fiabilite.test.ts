import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FEATS, SCENES } from '../src/game/carte/geo';
import type { SceneId } from '../src/game/carte/geo';
import { allPlaces } from '../src/game/carte/places';
import { inside, nearestOn, placeRings } from '../src/game/carte/rules';

/**
 * Fiabilité des fonds de carte : on vérifie les cartes contre des faits que tout géographe reconnaît
 * (quelle ville est dans quelle région, par quels lieux passe quel fleuve, quelle distance sépare deux villes),
 * sans dépendre des données qui ont servi à les fabriquer.
 */
const rings = (scene: SceneId, fid: string) => placeRings({ scene, feats: [fid] }).rings;
const pt = (scene: SceneId, fid: string): [number, number] => {
  const f = FEATS[`${scene}:${fid}`];
  assert.ok(f && f.k === 'p', `${scene}:${fid}`);
  return f.p;
};
const gap = (scene: SceneId, fid: string, x: number, y: number) => (inside(rings(scene, fid), x, y) ? 0 : nearestOn(rings(scene, fid), x, y).d);
const km = (scene: SceneId, a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]) * SCENES[scene].km;
const near = (actual: number, expected: number, pct: number, what: string) =>
  assert.ok(Math.abs(actual - expected) <= expected * pct, `${what} : ${Math.round(actual)} km au lieu de ${expected} km`);

const REGION_OF: Record<string, string> = {
  paris: 'idf', marseille: 'paca', lyon: 'ara', toulouse: 'occitanie', nice: 'paca', nantes: 'pdl', strasbourg: 'grand-est',
  montpellier: 'occitanie', bordeaux: 'naq', lille: 'hdf', rennes: 'bretagne', brest: 'bretagne', 'le-havre': 'normandie',
  rouen: 'normandie', grenoble: 'ara', dijon: 'bfc', clermont: 'ara', orleans: 'cvl', metz: 'grand-est', ajaccio: 'corse',
  limoges: 'naq', tours: 'cvl', perpignan: 'occitanie', reims: 'grand-est', calais: 'hdf', besancon: 'bfc', caen: 'normandie',
  'la-rochelle': 'naq', toulon: 'paca', bayonne: 'naq',
};

test('France : chaque ville est dans sa région', () => {
  for (const [city, region] of Object.entries(REGION_OF)) {
    const [x, y] = pt('france', city);
    assert.ok(gap('france', region, x, y) < 5, `${city} devrait être en ${region}`);
  }
});

test('France : toutes les villes de la carte sont vérifiées', () => {
  const cities = allPlaces('france').filter((p) => p.kind === 'ville');
  for (const c of cities) assert.ok(REGION_OF[c.feats[0]], `${c.id} n’a pas de région de référence`);
});

const COUNTRY_OF: Record<string, string> = {
  paris: 'france', berlin: 'allemagne', madrid: 'espagne', rome: 'italie', londres: 'royaume-uni', bruxelles: 'belgique',
  lisbonne: 'portugal', amsterdam: 'pays-bas', varsovie: 'pologne', athenes: 'grece', vienne: 'autriche', berne: 'suisse',
  dublin: 'irlande', stockholm: 'suede', oslo: 'norvege', copenhague: 'danemark', helsinki: 'finlande', prague: 'tchequie',
  budapest: 'hongrie', bucarest: 'roumanie', 'luxembourg-ville': 'luxembourg', moscou: 'russie', kiev: 'ukraine', reykjavik: 'islande',
};

test('Europe : chaque capitale est dans son pays', () => {
  for (const [cap, country] of Object.entries(COUNTRY_OF)) {
    const [x, y] = pt('europe', cap);
    assert.ok(gap('europe', country, x, y) < 5, `${cap} devrait être en ${country}`);
  }
  for (const c of allPlaces('europe').filter((p) => p.kind === 'capitale')) assert.ok(COUNTRY_OF[c.feats[0]], `${c.id} n’a pas de pays de référence`);
});

test('Fleuves : ils passent bien par les villes qu’ils arrosent', () => {
  const via: Array<[SceneId, string, string[]]> = [
    ['france', 'seine', ['paris', 'rouen', 'le-havre']],
    ['france', 'loire', ['nantes', 'tours', 'orleans']],
    ['france', 'rhone', ['lyon']],
    ['france', 'garonne', ['toulouse', 'bordeaux']],
    ['france', 'rhin', ['strasbourg']],
  ];
  for (const [scene, river, cities] of via)
    for (const c of cities) {
      const [x, y] = pt(scene, c);
      assert.ok(nearestOn(rings(scene, river), x, y).d < 22, `${river} devrait passer près de ${c}`);
    }
});

test('Fleuves et reliefs du monde : au bon endroit', () => {
  const touch = (river: string, country: string) => {
    const pts = rings('monde', river).flatMap((r) => r.pts);
    let hit = false;
    for (let i = 0; i < pts.length; i += 2) if (inside(rings('monde', country), pts[i], pts[i + 1])) hit = true;
    assert.ok(hit, `${river} devrait traverser ${country}`);
  };
  touch('nil', 'egypte');
  touch('amazone', 'bresil');
  touch('mississippi', 'etats-unis');
  touch('yangtse', 'chine');
  // l'Himalaya sépare l'Inde de la Chine ; les Andes bordent le Chili et le Pérou ; le Sahara couvre l'Algérie
  for (const [relief, country] of [['himalaya', 'inde'], ['himalaya', 'chine'], ['andes', 'chili'], ['andes', 'perou'], ['sahara', 'algerie'], ['sahara', 'egypte']] as const) {
    const pts = rings('monde', relief).flatMap((r) => r.pts);
    let best = Infinity;
    for (let i = 0; i < pts.length; i += 2) best = Math.min(best, gap('monde', country, pts[i], pts[i + 1]));
    assert.ok(best < 6, `${relief} devrait toucher ${country}`);
  }
});

test('Distances : les échelles des cartes sont justes (à 6 % près)', () => {
  const f = (a: string, b: string) => km('france', pt('france', a), pt('france', b));
  near(f('paris', 'marseille'), 661, 0.06, 'Paris–Marseille');
  near(f('paris', 'lyon'), 392, 0.06, 'Paris–Lyon');
  near(f('paris', 'brest'), 505, 0.06, 'Paris–Brest');
  near(f('lille', 'toulouse'), 790, 0.06, 'Lille–Toulouse');
  near(f('strasbourg', 'bordeaux'), 735, 0.06, 'Strasbourg–Bordeaux');
  const e = (a: string, b: string) => km('europe', pt('europe', a), pt('europe', b));
  near(e('paris', 'berlin'), 878, 0.06, 'Paris–Berlin');
  near(e('paris', 'madrid'), 1053, 0.06, 'Paris–Madrid');
  near(e('paris', 'moscou'), 2487, 0.06, 'Paris–Moscou');
  near(e('lisbonne', 'helsinki'), 3350, 0.06, 'Lisbonne–Helsinki');
  near(e('rome', 'stockholm'), 1950, 0.06, 'Rome–Stockholm');
});

test('Orientation : le nord est en haut, l’ouest à gauche', () => {
  const [lilleX, lilleY] = pt('france', 'lille');
  const [marsX, marsY] = pt('france', 'marseille');
  const [brestX] = pt('france', 'brest');
  const [strX] = pt('france', 'strasbourg');
  assert.ok(lilleY < marsY && brestX < strX && marsX > brestX);
  const [reyX, reyY] = pt('europe', 'reykjavik');
  const [athX, athY] = pt('europe', 'athenes');
  assert.ok(reyY < athY && reyX < athX);
});
