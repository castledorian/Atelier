#!/usr/bin/env python3
"""
Fabrique les fonds de carte du jeu « Le cartographe » : src/game/carte/geo.ts.

Source : Natural Earth (https://www.naturalearthdata.com), domaine public. Le script n'utilise que Python standard.
Usage :
    git clone --depth 1 --filter=blob:none --sparse https://github.com/nvkelso/natural-earth-vector ne
    (cd ne && git sparse-checkout set --no-cone /geojson/ne_50m_admin_0_countries.geojson \
        /geojson/ne_10m_admin_1_states_provinces.geojson /geojson/ne_50m_geography_marine_polys.geojson \
        /geojson/ne_10m_geography_regions_polys.geojson /geojson/ne_10m_rivers_lake_centerlines.geojson)
    python3 scripts/carte/build-cartes.py ne/geojson

Chaque carte est projetée dans un cadre de 1000 unités de large (coordonnées entières), simplifiée
(Douglas-Peucker), découpée au cadre, puis écrite en chemins SVG compacts (M absolu, puis l relatif).
"""
import json
import math
import os
import sys

SRC = sys.argv[1] if len(sys.argv) > 1 else 'ne/geojson'
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'game', 'carte', 'geo.ts')
W = 1000


def load(name):
    with open(os.path.join(SRC, name), encoding='utf-8') as f:
        return json.load(f)['features']


def polys(geom):
    if geom is None:
        return []
    if geom['type'] == 'Polygon':
        return [geom['coordinates']]
    if geom['type'] == 'MultiPolygon':
        return geom['coordinates']
    return []


def lines(geom):
    if geom['type'] == 'LineString':
        return [geom['coordinates']]
    if geom['type'] == 'MultiLineString':
        return geom['coordinates']
    return []


# ───────────── projections ─────────────
def natural_earth(lon, lat):
    lam, phi = math.radians(lon), math.radians(lat)
    p2 = phi * phi
    p4 = p2 * p2
    x = lam * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4)))
    y = phi * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)))
    return x, -y


def lcc(lat1, lat2, lat0, lon0):
    f1, f2, f0 = (math.radians(v) for v in (lat1, lat2, lat0))
    t = lambda f: math.tan(math.pi / 4 + f / 2)
    n = math.log(math.cos(f1) / math.cos(f2)) / math.log(t(f2) / t(f1))
    F = math.cos(f1) * t(f1) ** n / n
    r0 = F / t(f0) ** n

    def proj(lon, lat):
        r = F / t(math.radians(lat)) ** n
        a = n * math.radians(lon - lon0)
        return r * math.sin(a), -(r0 - r * math.cos(a))

    return proj


class Frame:
    """Cadre d'une carte : boîte lon/lat → 1000 unités de large."""

    def __init__(self, proj, lon_min, lon_max, lat_min, lat_max):
        self.proj = proj
        xs, ys = [], []
        for i in range(41):
            for j in range(41):
                x, y = proj(lon_min + (lon_max - lon_min) * i / 40, lat_min + (lat_max - lat_min) * j / 40)
                xs.append(x)
                ys.append(y)
        self.x0, self.y0 = min(xs), min(ys)
        self.k = W / (max(xs) - self.x0)
        self.h = round((max(ys) - self.y0) * self.k)
        # kilomètres par unité au centre de la carte (pour dire « à 120 km »)
        lon_c, lat_c = (lon_min + lon_max) / 2, (lat_min + lat_max) / 2
        a, b = self.p(lon_c, lat_c), self.p(lon_c + 1, lat_c)
        self.km = 111.32 * math.cos(math.radians(lat_c)) / math.hypot(b[0] - a[0], b[1] - a[1])

    def p(self, lon, lat):
        x, y = self.proj(lon, lat)
        return (x - self.x0) * self.k, (y - self.y0) * self.k


# ───────────── géométrie ─────────────
def dp(pts, tol):
    """Douglas-Peucker itératif."""
    if len(pts) < 3:
        return pts
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        ax, ay = pts[a]
        bx, by = pts[b]
        dx, dy = bx - ax, by - ay
        L = math.hypot(dx, dy)
        best, bi = -1, -1
        for i in range(a + 1, b):
            px, py = pts[i]
            d = abs(dy * px - dx * py + bx * ay - by * ax) / L if L > 0 else math.hypot(px - ax, py - ay)
            if d > best:
                best, bi = d, i
        if best > tol:
            keep[bi] = True
            stack.append((a, bi))
            stack.append((bi, b))
    return [p for p, k in zip(pts, keep) if k]


def clip_ring(ring, x0, y0, x1, y1):
    """Sutherland-Hodgman contre le rectangle du cadre (élargi)."""
    def clip(pts, inside, cut):
        out = []
        if not pts:
            return out
        prev = pts[-1]
        for cur in pts:
            if inside(cur):
                if not inside(prev):
                    out.append(cut(prev, cur))
                out.append(cur)
            elif inside(prev):
                out.append(cut(prev, cur))
            prev = cur
        return out

    def at_x(xv):
        return lambda a, b: (xv, a[1] + (b[1] - a[1]) * (xv - a[0]) / (b[0] - a[0]))

    def at_y(yv):
        return lambda a, b: (a[0] + (b[0] - a[0]) * (yv - a[1]) / (b[1] - a[1]), yv)

    pts = ring
    pts = clip(pts, lambda p: p[0] >= x0, at_x(x0))
    pts = clip(pts, lambda p: p[0] <= x1, at_x(x1))
    pts = clip(pts, lambda p: p[1] >= y0, at_y(y0))
    pts = clip(pts, lambda p: p[1] <= y1, at_y(y1))
    return pts


def area(r):
    s = 0
    for i in range(len(r)):
        x1, y1 = r[i - 1]
        x2, y2 = r[i]
        s += x1 * y2 - x2 * y1
    return abs(s) / 2


def enc_ring(pts, closed):
    q = []
    for x, y in pts:
        p = (round(x), round(y))
        if not q or q[-1] != p:
            q.append(p)
    if closed and len(q) > 1 and q[0] == q[-1]:
        q.pop()
    if len(q) < (3 if closed else 2):
        return ''
    s = f'M{q[0][0]} {q[0][1]}l'
    parts = []
    for (ax, ay), (bx, by) in zip(q, q[1:]):
        parts.append(f'{bx - ax} {by - ay}')
    s += ' '.join(parts).replace(' -', '-')
    return s + ('z' if closed else '')


def densify(ring, step=2.0):
    """
    Ajoute des points sur les longs côtés : un segment droit en longitude/latitude est courbe une fois projeté
    (sans cela, le bord du Pacifique à 180° était tracé en corde et laissait un trou de plusieurs centaines de km).
    """
    out = []
    for (ax, ay), (bx, by) in zip(ring, ring[1:]):
        n = max(1, math.ceil(max(abs(bx - ax), abs(by - ay)) / step))
        out += [(ax + (bx - ax) * i / n, ay + (by - ay) * i / n) for i in range(n)]
    return out + [ring[-1]]


def enc_polys(frame, plist, tol, min_area=1.5, pad=30):
    out = []
    for poly in plist:
        for ring in poly:
            pts = [frame.p(lon, lat) for lon, lat in densify(ring)]
            pts = clip_ring(pts, -pad, -pad, W + pad, frame.h + pad)
            if len(pts) < 3:
                continue
            pts = dp(pts + [pts[0]], tol)[:-1] if len(pts) > 3 else pts
            if len(pts) < 3 or area(pts) < min_area:
                continue
            s = enc_ring(pts, True)
            if s:
                out.append(s)
    return ''.join(out)


def enc_lines(frame, llist, tol, pad=30):
    out = []
    for line in llist:
        pts = [frame.p(lon, lat) for lon, lat in line]
        run = []
        for p in pts + [None]:
            if p is not None and -pad <= p[0] <= W + pad and -pad <= p[1] <= frame.h + pad:
                run.append(p)
                continue
            if len(run) >= 2:
                s = enc_ring(dp(run, tol), False)
                if s:
                    out.append(s)
            run = []
    return ''.join(out)


def bbox_hits(plist, lon_min, lon_max, lat_min, lat_max):
    res = []
    for poly in plist:
        xs = [c[0] for c in poly[0]]
        ys = [c[1] for c in poly[0]]
        if max(xs) >= lon_min and min(xs) <= lon_max and max(ys) >= lat_min and min(ys) <= lat_max:
            res.append(poly)
    return res


def dissolve(plist):
    """Fusionne des polygones voisins (départements → région) : on retire les segments partagés et on rechaîne."""
    key = lambda c: (round(c[0], 5), round(c[1], 5))
    count = {}
    segs = []
    for poly in plist:
        for ring in poly:
            for a, b in zip(ring, ring[1:]):
                ka, kb = key(a), key(b)
                if ka == kb:
                    continue
                e = (ka, kb) if ka < kb else (kb, ka)
                count[e] = count.get(e, 0) + 1
                segs.append((ka, kb))
    nxt = {}
    for ka, kb in segs:
        e = (ka, kb) if ka < kb else (kb, ka)
        if count[e] == 1:
            nxt.setdefault(ka, []).append(kb)
    rings = []
    while nxt:
        start = next(iter(nxt))
        ring = [start]
        cur = start
        while True:
            outs = nxt.get(cur)
            if not outs:
                break
            n = outs.pop()
            if not outs:
                del nxt[cur]
            if n == start:
                break
            ring.append(n)
            cur = n
        if len(ring) >= 3:
            rings.append([list(p) for p in ring] + [list(ring[0])])
    return [[r] for r in rings]


def borders_between(feats, group):
    """Segments partagés par deux départements de régions différentes : les frontières des régions."""
    key = lambda c: (round(c[0], 5), round(c[1], 5))
    owner = {}
    out = []
    for f in feats:
        g = group(f)
        for poly in polys(f['geometry']):
            for ring in poly:
                for a, b in zip(ring, ring[1:]):
                    ka, kb = key(a), key(b)
                    e = (ka, kb) if ka < kb else (kb, ka)
                    if e in owner and owner[e] != g:
                        out.append(e)
                    owner.setdefault(e, g)
    # rechaîner en lignes
    adj = {}
    for a, b in out:
        adj.setdefault(a, []).append(b)
        adj.setdefault(b, []).append(a)
    seen = set()
    res = []
    for a, b in out:
        e = (a, b)
        if e in seen:
            continue
        seen.add(e)
        seen.add((b, a))
        line = [a, b]
        for end in (0, 1):
            while True:
                cur = line[-1] if end else line[0]
                prev = line[-2] if end else line[1]
                nb = [n for n in adj[cur] if n != prev and (cur, n) not in seen]
                if len(adj[cur]) != 2 or not nb:
                    break
                n = nb[0]
                seen.add((cur, n))
                seen.add((n, cur))
                if end:
                    line.append(n)
                else:
                    line.insert(0, n)
        res.append([list(p) for p in line])
    return res


# ───────────── données ─────────────
countries = load('ne_50m_admin_0_countries.geojson')
marine = load('ne_50m_geography_marine_polys.geojson')
regions_polys = load('ne_10m_geography_regions_polys.geojson')
rivers = load('ne_10m_rivers_lake_centerlines.geojson')
adm1 = load('ne_10m_admin_1_states_provinces.geojson')

C = {f['properties']['ADM0_A3']: f for f in countries}


def rendre_la_crimee_a_l_ukraine():
    """
    Natural Earth dessine les frontières « de fait » : la Crimée y est rangée avec la Russie. La France ne reconnaît pas
    son annexion (diplomatie.gouv.fr) : on la rattache à l'Ukraine, comme sur les cartes scolaires françaises.
    """
    def est_crimee(p):
        xs, ys = [c[0] for c in p[0]], [c[1] for c in p[0]]
        return min(xs) > 32 and max(xs) < 37 and min(ys) > 44 and max(ys) < 46.5

    rus, ukr = polys(C['RUS']['geometry']), polys(C['UKR']['geometry'])
    crimee = [p for p in rus if est_crimee(p)]
    if len(crimee) != 1:
        raise SystemExit(f'Crimée introuvable dans Natural Earth ({len(crimee)} formes) : vérifier la source')
    C['RUS']['geometry'] = {'type': 'MultiPolygon', 'coordinates': [p for p in rus if not est_crimee(p)]}
    fusion = dissolve(ukr + crimee)
    C['UKR']['geometry'] = {'type': 'MultiPolygon', 'coordinates': fusion}


rendre_la_crimee_a_l_ukraine()
marine_by = {}
for f in marine:
    marine_by.setdefault(f['properties'].get('name'), []).extend(polys(f['geometry']))
relief_by = {}
for f in regions_polys:
    relief_by.setdefault(f['properties']['NAME'], []).extend(polys(f['geometry']))
river_by = {}
for f in rivers:
    river_by.setdefault(f['properties'].get('name'), []).extend(lines(f['geometry']))


def seas(*names):
    out = []
    for n in names:
        if n not in marine_by:
            raise SystemExit(f'mer inconnue : {n}')
        out += marine_by[n]
    return out


def relief(*names):
    out = []
    for n in names:
        if n not in relief_by:
            raise SystemExit(f'relief inconnu : {n}')
        out += relief_by[n]
    return out


def river(*names):
    out = []
    for n in names:
        if n not in river_by:
            raise SystemExit(f'fleuve inconnu : {n}')
        out += river_by[n]
    return out


def country(a3):
    if a3 not in C:
        raise SystemExit(f'pays inconnu : {a3}')
    return polys(C[a3]['geometry'])


scenes = {}
feats = {}


def put(scene, fid, kind, d=None, p=None):
    if kind != 'p' and not d:
        raise SystemExit(f'géométrie vide : {scene}:{fid}')
    feats[f'{scene}:{fid}'] = {'k': kind, 'd': d} if d else {'k': kind, 'p': p}


# ── Le monde (projection Natural Earth, centrée sur Greenwich) ──
fr = Frame(natural_earth, -180, 180, -85, 85)
all_c = [p for f in countries for p in polys(f['geometry'])]
scenes['monde'] = {
    'w': W, 'h': fr.h, 'km': fr.km,
    'land': enc_polys(fr, all_c, 0.9, 2.5),
    'rivers': enc_lines(fr, river('Nile', 'Amazonas', 'Mississippi', 'Yangtze', 'Chang Jiang', 'Danube', 'Donau', 'Volga', 'Congo'), 0.8),
    'relief': enc_polys(fr, relief('HIMALAYAS', 'ANDES', 'ROCKY MOUNTAINS', 'ALPS'), 0.9, 2),
    'desert': enc_polys(fr, relief('SAHARA'), 1.2, 2),
}
cont = {}
for f in regions_polys:
    p = f['properties']
    if p['FEATURECLA'] == 'Continent':
        cont[p['NAME']] = polys(f['geometry'])
na = cont['NORTH AMERICA'] + relief('CENTRAL AMERICA', 'WEST INDIES')
sa = cont['SOUTH AMERICA']
for fid, pl in {
    'europe': cont['EUROPE'], 'asie': cont['ASIA'], 'afrique': cont['AFRICA'], 'antarctique': cont['ANTARCTICA'],
    'amerique-nord': na, 'amerique-sud': sa,
    'oceanie': cont['AUSTRALIA'] + relief('NEW ZEALAND', 'NEW GUINEA', 'TASMANIA'),
}.items():
    put('monde', fid, 'a', enc_polys(fr, pl, 1.4, 4))
for fid, names in {
    'atlantique': ['North Atlantic Ocean', 'South Atlantic Ocean', 'Caribbean Sea', 'Gulf of Mexico', 'Sargasso Sea', 'Gulf of Guinea', 'Labrador Sea', 'Bay of Biscay', 'North Sea', 'Norwegian Sea', 'Irish Sea', 'English Channel', 'Bay of Fundy', 'Gulf of Maine', 'Gulf of Saint Lawrence', 'Davis Strait'],
    'pacifique': ['North Pacific Ocean', 'South Pacific Ocean', 'Philippine Sea', 'Coral Sea', 'Tasman Sea', 'South China Sea', 'East China Sea', 'Sea of Japan', 'Bering Sea', 'Gulf of Alaska', 'Sea of Okhotsk', 'Solomon Sea', 'Bismarck Sea', 'Golfo de California', 'Celebes Sea', 'Sulu Sea', 'Yellow Sea'],
    'indien': ['INDIAN OCEAN', 'Arabian Sea', 'Bay of Bengal', 'Mozambique Channel', 'Laccadive Sea', 'Andaman Sea', 'Great Australian Bight', 'Gulf of Aden', 'Timor Sea', 'Gulf of Oman'],
    'arctique': ['Arctic Ocean', 'Barents Sea', 'Kara Sea', 'Laptev Sea', 'Beaufort Sea', 'Chukchi Sea', 'Greenland Sea', 'Baffin Bay', 'White Sea'],
    'austral': ['SOUTHERN OCEAN', 'Weddell Sea', 'Ross Sea', 'Amundsen Sea', 'Bellingshausen Sea', 'Scotia Sea', 'Drake Passage'],
}.items():
    put('monde', fid, 'a', enc_polys(fr, seas(*names), 1.6, 4))
for fid, a3 in {
    'france': 'FRA', 'bresil': 'BRA', 'etats-unis': 'USA', 'canada': 'CAN', 'chine': 'CHN', 'inde': 'IND', 'russie': 'RUS',
    'australie': 'AUS', 'egypte': 'EGY', 'algerie': 'DZA', 'maroc': 'MAR', 'mexique': 'MEX', 'argentine': 'ARG',
    'japon': 'JPN', 'afrique-du-sud': 'ZAF', 'royaume-uni': 'GBR', 'arabie-saoudite': 'SAU', 'indonesie': 'IDN',
    'madagascar': 'MDG', 'groenland': 'GRL', 'chili': 'CHL', 'nigeria': 'NGA', 'perou': 'PER', 'kazakhstan': 'KAZ',
}.items():
    put('monde', fid, 'a', enc_polys(fr, country(a3), 0.9, 0.5))
for fid, names in {'himalaya': ['HIMALAYAS'], 'andes': ['ANDES'], 'rocheuses': ['ROCKY MOUNTAINS'], 'alpes': ['ALPS'], 'sahara': ['SAHARA']}.items():
    put('monde', fid, 'a', enc_polys(fr, relief(*names), 0.9, 1))
for fid, names in {'nil': ['Nile'], 'amazone': ['Amazonas'], 'mississippi': ['Mississippi'], 'yangtse': ['Yangtze', 'Chang Jiang']}.items():
    put('monde', fid, 'l', enc_lines(fr, river(*names), 0.8))

# ── La France (conique conforme de Lambert, comme les cartes de l'IGN) ──
FB = (-5.6, 10.2, 41.2, 51.4)
ff = Frame(lcc(44, 49, 46.5, 3), *FB)
fra_dep = [f for f in adm1 if f['properties'].get('admin') == 'France' and -6 < f['properties']['longitude'] < 10 and f['properties']['latitude'] > 41]
near = [p for f in countries if f['properties']['ADM0_A3'] != 'FRA' for p in bbox_hits(polys(f['geometry']), FB[0] - 2, FB[1] + 2, FB[2] - 2, FB[3] + 2)]
fra = bbox_hits(country('FRA'), *FB)
scenes['france'] = {
    'w': W, 'h': ff.h, 'km': ff.km,
    'land': enc_polys(ff, near + fra, 0.8, 1),
    'inner': enc_lines(ff, borders_between(fra_dep, lambda f: f['properties']['region']), 0.8),
    'rivers': enc_lines(ff, river('Seine', 'Loire', 'Rhône', 'Garonne', 'Rhin', 'Rhine', 'Dordogne'), 0.7),
    'relief': enc_polys(ff, relief('ALPS', 'PYRENEES', 'Massif Central', 'Jura', 'Vosges'), 0.8, 2),
}
by_region = {}
for f in fra_dep:
    by_region.setdefault(f['properties']['region'], []).extend(polys(f['geometry']))
REG = {
    'Île-de-France': 'idf', 'Hauts-de-France': 'hdf', 'Normandie': 'normandie', 'Bretagne': 'bretagne', 'Pays de la Loire': 'pdl',
    'Centre-Val de Loire': 'cvl', 'Grand Est': 'grand-est', 'Bourgogne-Franche-Comté': 'bfc', 'Nouvelle-Aquitaine': 'naq',
    'Occitanie': 'occitanie', 'Auvergne-Rhône-Alpes': 'ara', "Provence-Alpes-Côte-d'Azur": 'paca', 'Corse': 'corse',
}
for name, fid in REG.items():
    put('france', fid, 'a', enc_polys(ff, dissolve(by_region[name]), 0.8, 1))
for fid, names in {
    'manche': ['English Channel'], 'mer-du-nord': ['North Sea'],
    'atlantique': ['Bay of Biscay', 'North Atlantic Ocean', 'Irish Sea', 'Bristol Channel'],
    'mediterranee': ['Mediterranean Sea', 'Golfe du Lion', 'Balearic Sea', 'Tyrrhenian Sea'],
}.items():
    put('france', fid, 'a', enc_polys(ff, seas(*names), 1.2, 4))
for fid, a3 in {'belgique': 'BEL', 'luxembourg': 'LUX', 'allemagne': 'DEU', 'suisse': 'CHE', 'italie': 'ITA', 'espagne': 'ESP', 'andorre': 'AND', 'royaume-uni': 'GBR'}.items():
    put('france', fid, 'a', enc_polys(ff, bbox_hits(country(a3), FB[0] - 2, FB[1] + 2, FB[2] - 2, FB[3] + 2), 0.8, 0.5))
for fid, names in {'alpes': ['ALPS'], 'pyrenees': ['PYRENEES'], 'massif-central': ['Massif Central'], 'jura': ['Jura'], 'vosges': ['Vosges']}.items():
    put('france', fid, 'a', enc_polys(ff, relief(*names), 0.8, 1))
for fid, names in {'seine': ['Seine'], 'loire': ['Loire'], 'rhone': ['Rhône'], 'garonne': ['Garonne'], 'rhin': ['Rhin', 'Rhine'], 'dordogne': ['Dordogne']}.items():
    put('france', fid, 'l', enc_lines(ff, river(*names), 0.7))
CITIES_FR = {
    'paris': (2.352, 48.857), 'marseille': (5.370, 43.296), 'lyon': (4.835, 45.764), 'toulouse': (1.444, 43.605),
    'nice': (7.262, 43.710), 'nantes': (-1.554, 47.218), 'strasbourg': (7.752, 48.573), 'montpellier': (3.877, 43.611),
    'bordeaux': (-0.579, 44.838), 'lille': (3.057, 50.629), 'rennes': (-1.678, 48.117), 'brest': (-4.486, 48.390),
    'le-havre': (0.107, 49.494), 'rouen': (1.099, 49.443), 'grenoble': (5.724, 45.188), 'dijon': (5.041, 47.322),
    'clermont': (3.087, 45.778), 'orleans': (1.909, 47.903), 'metz': (6.176, 49.119), 'ajaccio': (8.737, 41.919),
    'limoges': (1.261, 45.834), 'tours': (0.689, 47.394), 'perpignan': (2.895, 42.699), 'reims': (4.032, 49.258),
    'calais': (1.858, 50.951), 'besancon': (6.024, 47.238), 'caen': (-0.370, 49.183), 'la-rochelle': (-1.151, 46.160),
    'toulon': (5.928, 43.124), 'bayonne': (-1.475, 43.493),
}
for fid, (lon, lat) in CITIES_FR.items():
    x, y = ff.p(lon, lat)
    put('france', fid, 'p', p=[round(x), round(y)])

# ── L'Europe (conique conforme) ──
EB = (-25, 45, 34, 71.5)
fe = Frame(lcc(40, 62, 52, 12), *EB)
near_e = [p for f in countries for p in bbox_hits(polys(f['geometry']), EB[0] - 5, EB[1] + 8, EB[2] - 5, EB[3] + 5)]
scenes['europe'] = {
    'w': W, 'h': fe.h, 'km': fe.km,
    'land': enc_polys(fe, near_e, 0.8, 1),
    'rivers': enc_lines(fe, river('Danube', 'Donau', 'Rhin', 'Rhine', 'Rhein', 'Volga', 'Seine', 'Loire', 'Po', 'Elbe'), 0.8),
    'relief': enc_polys(fe, relief('ALPS', 'PYRENEES', 'CARPATHIAN MOUNTAINS', 'URAL MOUNTAINS', 'CAUCASUS MTS.'), 0.8, 2),
}
EU = {
    'france': 'FRA', 'espagne': 'ESP', 'portugal': 'PRT', 'italie': 'ITA', 'allemagne': 'DEU', 'royaume-uni': 'GBR', 'irlande': 'IRL',
    'belgique': 'BEL', 'pays-bas': 'NLD', 'luxembourg': 'LUX', 'suisse': 'CHE', 'autriche': 'AUT', 'pologne': 'POL', 'tchequie': 'CZE',
    'slovaquie': 'SVK', 'hongrie': 'HUN', 'roumanie': 'ROU', 'bulgarie': 'BGR', 'grece': 'GRC', 'danemark': 'DNK', 'suede': 'SWE',
    'norvege': 'NOR', 'finlande': 'FIN', 'islande': 'ISL', 'croatie': 'HRV', 'ukraine': 'UKR', 'russie': 'RUS', 'turquie': 'TUR',
    'estonie': 'EST', 'lettonie': 'LVA', 'lituanie': 'LTU', 'slovenie': 'SVN', 'serbie': 'SRB',
}
for fid, a3 in EU.items():
    put('europe', fid, 'a', enc_polys(fe, bbox_hits(country(a3), EB[0] - 5, EB[1] + 8, EB[2] - 5, EB[3] + 5), 0.8, 0.5))
for fid, names in {
    'mediterranee': ['Mediterranean Sea', 'Golfe du Lion', 'Balearic Sea', 'Tyrrhenian Sea', 'Adriatic Sea', 'Ionian Sea', 'Aegean Sea'],
    'mer-du-nord': ['North Sea'], 'baltique': ['Baltic Sea', 'Gulf of Bothnia', 'Gulf of Finland'], 'mer-noire': ['Black Sea'],
    'atlantique': ['North Atlantic Ocean', 'Bay of Biscay', 'Irish Sea', 'Norwegian Sea'], 'manche': ['English Channel'],
}.items():
    put('europe', fid, 'a', enc_polys(fe, seas(*names), 1.2, 4))
for fid, names in {'alpes': ['ALPS'], 'pyrenees': ['PYRENEES'], 'carpates': ['CARPATHIAN MOUNTAINS'], 'oural': ['URAL MOUNTAINS']}.items():
    put('europe', fid, 'a', enc_polys(fe, relief(*names), 0.8, 1))
for fid, names in {'danube': ['Danube', 'Donau'], 'rhin': ['Rhin', 'Rhine', 'Rhein'], 'volga': ['Volga']}.items():
    put('europe', fid, 'l', enc_lines(fe, river(*names), 0.8))
CAPITALS = {
    'paris': (2.352, 48.857), 'berlin': (13.405, 52.520), 'madrid': (-3.703, 40.417), 'rome': (12.496, 41.903),
    'londres': (-0.128, 51.507), 'bruxelles': (4.352, 50.847), 'lisbonne': (-9.139, 38.722), 'amsterdam': (4.904, 52.367),
    'varsovie': (21.012, 52.230), 'athenes': (23.728, 37.984), 'vienne': (16.373, 48.208), 'berne': (7.447, 46.948),
    'dublin': (-6.260, 53.350), 'stockholm': (18.069, 59.329), 'oslo': (10.752, 59.913), 'copenhague': (12.568, 55.676),
    'helsinki': (24.938, 60.170), 'prague': (14.437, 50.075), 'budapest': (19.040, 47.498), 'bucarest': (26.103, 44.427),
    'luxembourg-ville': (6.130, 49.611), 'moscou': (37.618, 55.756), 'kiev': (30.523, 50.450), 'reykjavik': (-21.940, 64.146),
}
for fid, (lon, lat) in CAPITALS.items():
    x, y = fe.p(lon, lat)
    put('europe', fid, 'p', p=[round(x), round(y)])

# ───────────── écriture ─────────────
def q(s):
    return json.dumps(s, ensure_ascii=False)


lines_out = [
    '/* eslint-disable */',
    '// Fichier fabriqué par scripts/carte/build-cartes.py à partir de Natural Earth (domaine public). Ne pas modifier à la main.',
    '',
    "export type SceneId = 'monde' | 'france' | 'europe';",
    '/** Une carte : cadre de 1000 unités de large ; chemins SVG (M absolu, puis l relatif). */',
    'export interface SceneGeo {',
    '  w: number;',
    '  h: number;',
    '  /** kilomètres par unité, au centre de la carte */',
    '  km: number;',
    '  land: string;',
    '  inner?: string;',
    '  rivers?: string;',
    '  relief?: string;',
    '  desert?: string;',
    '}',
    "/** a : surface · l : ligne (fleuve) · p : point (ville) */",
    "export type FeatGeo = { k: 'a' | 'l'; d: string } | { k: 'p'; p: [number, number] };",
    '',
    'export const SCENES: Record<SceneId, SceneGeo> = {',
]
for sid, s in scenes.items():
    lines_out.append(f'  {sid}: {{')
    lines_out.append(f"    w: {s['w']}, h: {s['h']}, km: {s['km']:.3f},")
    for k in ('land', 'inner', 'rivers', 'relief', 'desert'):
        if s.get(k):
            lines_out.append(f'    {k}: {q(s[k])},')
    lines_out.append('  },')
lines_out.append('};')
lines_out.append('')
lines_out.append('export const FEATS: Record<string, FeatGeo> = {')
for fid, f in feats.items():
    if f['k'] == 'p':
        lines_out.append(f"  {q(fid)}: {{ k: 'p', p: [{f['p'][0]}, {f['p'][1]}] }},")
    else:
        lines_out.append(f"  {q(fid)}: {{ k: '{f['k']}', d: {q(f['d'])} }},")
lines_out.append('};')
lines_out.append('')
with open(OUT, 'w', encoding='utf-8') as f:
    f.write('\n'.join(lines_out))
size = os.path.getsize(OUT)
print('écrit', OUT, f'{size / 1024:.0f} Ko', {k: (v['w'], v['h'], round(v['km'], 2)) for k, v in scenes.items()})
for sid, s in scenes.items():
    print(sid, {k: len(s.get(k) or '') for k in ('land', 'inner', 'rivers', 'relief', 'desert')})
