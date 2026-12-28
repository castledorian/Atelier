import test from 'node:test';
import assert from 'node:assert/strict';
import { FEATS } from '../src/game/carte/geo';
import type { SceneId } from '../src/game/carte/geo';
import { allPlaces } from '../src/game/carte/places';
import { FACTS } from '../src/game/carte/facts';
import { greatCircleKm, heading, toLonLat, toMapXY } from '../src/game/carte/geodesy';
import type { LonLat } from '../src/game/carte/geodesy';
import { distanceTo, inside, placeRings, realGap } from '../src/game/carte/rules';

/*
 * Contrôles géographiques avec des coordonnées saisies à la main (WGS 84), indépendantes des données du jeu :
 * si un fond de carte est régénéré de travers, c'est ici que cela se voit.
 */
const SCENES_ALL: SceneId[] = ['france', 'europe', 'monde'];
const place = (id: string) => {
  const p = allPlaces(id.split(':')[0] as SceneId).find((q) => q.id === id);
  assert.ok(p, id);
  return p;
};
/** distance (unités de carte) entre un point réel et un lieu ; 0 = dedans */
const gapTo = (id: string, [lon, lat]: LonLat) => {
  const p = place(id);
  return distanceTo(p, ...toMapXY(p.scene, lon, lat)).d;
};

const PARIS: LonLat = [2.3522, 48.8566];
const LYON: LonLat = [4.8357, 45.764];
const MARSEILLE: LonLat = [5.3698, 43.2965];
const TOKYO: LonLat = [139.69, 35.69];
const SAN_FRANCISCO: LonLat = [-122.42, 37.77];

test('les projections du jeu sont celles des fonds de carte (les villes tombent sur leur point)', () => {
  const cases: Array<[string, LonLat]> = [
    ['france:paris', PARIS],
    ['france:lyon', LYON],
    ['france:marseille', MARSEILLE],
    ['europe:madrid', [-3.7038, 40.4168]],
    ['europe:lisbonne', [-9.1393, 38.7223]],
    ['europe:berlin', [13.405, 52.52]],
    ['europe:rome', [12.4964, 41.9028]],
  ];
  for (const [id, ll] of cases) {
    const f = FEATS[id];
    assert.ok(f.k === 'p', id);
    const [x, y] = toMapXY(place(id).scene, ...ll);
    assert.ok(Math.hypot(f.p[0] - x, f.p[1] - y) < 1.5, id);
  }
});

test('projection inverse : on retrouve la longitude et la latitude', () => {
  for (const s of SCENES_ALL) {
    for (const ll of [PARIS, [-9, 38], [30, 60]] as LonLat[]) {
      const back = toLonLat(s, ...toMapXY(s, ...ll));
      assert.ok(Math.abs(back[0] - ll[0]) < 1e-6 && Math.abs(back[1] - ll[1]) < 1e-6, `${s} ${ll.join()}`);
    }
  }
});

test('villes dans leur région, leur pays, sur leur fleuve', () => {
  const cases: Array<[string, LonLat]> = [
    ['france:idf', PARIS],
    ['france:ara', LYON],
    ['france:paca', MARSEILLE],
    ['france:corse', [8.737, 41.919]],
    ['france:seine', PARIS],
    ['france:loire', [-1.554, 47.218]],
    ['france:garonne', [1.444, 43.605]],
    ['france:rhone', LYON],
    ['france:pyrenees', [0.657, 42.631]],
    ['europe:espagne', [-3.7038, 40.4168]],
    ['europe:portugal', [-9.1393, 38.7223]],
    ['europe:allemagne', [13.405, 52.52]],
    ['europe:italie', [12.4964, 41.9028]],
    ['europe:danube', [19.045, 47.5]],
    ['monde:sahara', [5.52, 22.79]],
    ['monde:nil', [31.23, 30.05]],
  ];
  for (const [id, ll] of cases) assert.ok(gapTo(id, ll) <= 3, `${id} ${gapTo(id, ll).toFixed(1)}`);
});

test('contre-exemples : une ville lointaine n’est pas dans le lieu', () => {
  const cases: Array<[string, LonLat]> = [
    ['france:idf', LYON],
    ['france:bretagne', MARSEILLE],
    ['europe:portugal', [13.405, 52.52]],
    ['europe:espagne', [12.4964, 41.9028]],
    ['france:loire', MARSEILLE],
  ];
  for (const [id, ll] of cases) assert.ok(gapTo(id, ll) > 30, id);
});

test('la Crimée est ukrainienne (la France ne reconnaît pas son annexion)', () => {
  for (const ll of [[34.1, 44.95], [33.52, 44.6]] as LonLat[]) {
    const xy = toMapXY('europe', ...ll);
    assert.ok(inside(placeRings(place('europe:ukraine')).rings, ...xy));
    assert.ok(!inside(placeRings(place('europe:russie')).rings, ...xy));
  }
});

test('le Pacifique n’a pas de trou près du méridien 180°', () => {
  for (const lat of [-30, 0, 20, 40, 50]) {
    for (const lon of [179, -179]) assert.ok(gapTo('monde:pacifique', [lon, lat]) <= 3, `${lon} ${lat}`);
  }
});

test('distances réelles : Paris-Lyon, Paris-Tokyo, et Tokyo-San Francisco par-dessus le Pacifique', () => {
  assert.ok(Math.abs(greatCircleKm(PARIS, LYON) - 392) < 5);
  assert.ok(Math.abs(greatCircleKm(PARIS, TOKYO) - 9712) < 30);
  assert.ok(Math.abs(greatCircleKm(TOKYO, SAN_FRANCISCO) - 8270) < 40);
  assert.deepEqual(heading(TOKYO, SAN_FRANCISCO), { text: 'l’est', wraps: true });
  assert.deepEqual(heading(PARIS, LYON), { text: 'le sud-est', wraps: false });
});

test('la distance annoncée est celle du terrain, pas la règle posée sur le planisphère', () => {
  // un appui en plein Groenland pour chercher le Canada : la règle sur la carte exagérait du simple au double
  const p = place('monde:canada');
  const [x, y] = toMapXY('monde', -40, 75);
  const near = distanceTo(p, x, y);
  const g = realGap(p, x, y, near);
  assert.ok(g.km > 200 && g.km < 1200, String(g.km));
});

test('chaque lieu a un repère court, et aucun repère n’est orphelin', () => {
  const ids = SCENES_ALL.flatMap((s) => allPlaces(s).map((p) => p.id));
  for (const id of ids) {
    assert.ok(FACTS[id], `repère manquant : ${id}`);
    assert.ok(FACTS[id].length <= 80, `repère trop long : ${id}`);
  }
  for (const id of Object.keys(FACTS)) assert.ok(ids.includes(id), `repère sans lieu : ${id}`);
});

test('les repères de position sont vrais sur la carte', () => {
  const centre = (id: string): LonLat => {
    const { rings } = placeRings(place(id));
    const big = rings.reduce((a, b) => (b.pts.length > a.pts.length ? b : a));
    let x = 0;
    let y = 0;
    for (let i = 0; i < big.pts.length; i += 2) {
      x += big.pts[i];
      y += big.pts[i + 1];
    }
    return toLonLat(place(id).scene, x / (big.pts.length / 2), y / (big.pts.length / 2));
  };
  assert.ok(centre('europe:portugal')[0] < centre('europe:espagne')[0], 'Portugal à l’ouest de l’Espagne');
  assert.ok(centre('europe:pays-bas')[1] > centre('europe:belgique')[1], 'Pays-Bas au nord de la Belgique');
  assert.ok(centre('europe:estonie')[1] > centre('europe:lettonie')[1] && centre('europe:lettonie')[1] > centre('europe:lituanie')[1], 'ordre des pays baltes');
  assert.ok(centre('france:hdf')[1] > centre('france:idf')[1], 'les Hauts-de-France au nord');
  assert.ok(gapTo('france:cvl', [1.909, 47.903]) === 0 && gapTo('france:loire', [1.909, 47.903]) <= 3, 'la Loire traverse le Centre-Val de Loire');
  assert.ok(gapTo('europe:ukraine', [34.1, 44.95]) === 0, 'la Crimée fait partie de l’Ukraine');
});
