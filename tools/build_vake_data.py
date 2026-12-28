"""Turn Overture Maps / OSM extracts and terrain tiles into src/vake-extra.js.

  python tools/build_vake_data.py work/ src/
work/ holds the parquet files from fetch_overture.py and vakemap.json (tools/dump-map.mjs).
Local x,z are metres east and north of 44.76 E, 41.71 N, exactly as in vake-map.js.
"""
import collections, io, json, math, os, statistics, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np, pyarrow.parquet as pq, shapely
from PIL import Image
from shapely import wkb
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
from shapely.strtree import STRtree
work, out = sys.argv[1:3]
KX, KZ = math.cos(math.radians(41.71)) * 111320, 111132
tf = lambda g: shapely.transform(g, lambda a: np.column_stack([(a[:, 0] - 44.76) * KX, (a[:, 1] - 41.71) * KZ]))
load = lambda n: [(tf(wkb.loads(r['geometry'])), r) for r in pq.read_table(f'{work}/ov_{n}.parquet').to_pylist()]
M = json.load(open(f'{work}/vakemap.json'))['VakeMap']
LIMIT = box(-2160, -1300, 2480, 600)
R = lambda v: round(float(v), 1)

# --- playable carriageways (the game widens some streets) ---------------------------------
roads = [LineString([(r[0], r[1]), (r[2], r[3])]).buffer(r[4] + .75, cap_style='round') for r in M['roads']]
RT = STRtree(roads)
def clear_of_roads(g, pad=0):
    return not any(roads[i].distance(g) <= pad for i in RT.query(g.buffer(pad + .1)))

# --- buildings ----------------------------------------------------------------------------
old = []
for b in M['blocks']:
    g = Polygon(list(zip(b[1::2], b[2::2]))).buffer(0)
    old.append(g if not g.is_empty else Point(b[1], b[2]))
OT = STRtree(old)
# Hand-built landmarks and open squares already modelled in the game.
STADIUM = max((g for g, r in load('building') if r['class'] == 'stadium' and g.centroid.x < -1000), key=lambda g: g.area)
TRAINING = next(g for g, r in load('land_use') if r['class'] == 'pitch' and g.centroid.distance(Point(-1014, 19)) < 4)
gates = box(-1122, 128, -1048, 153)
# The stand beside the training pitch and the roof over the small court are drawn by src/stadium.js.
keep_out = unary_union([Polygon(STADIUM.exterior).buffer(2), TRAINING.buffer(1), gates, box(-1086, -46, -1046, 62), Point(-1260, -66).buffer(14), Point(2144, -285).buffer(42), Point(2094, -258).buffer(34),
    Point(1530, -15).buffer(78), box(872, -150, 942, -96), box(-815, 130, -560, 262), Point(733, -32).buffer(30), Point(1727, 217).buffer(28),
    Point(1723, -211).buffer(30), Point(-1237, -650).buffer(45), Point(-542, -975).buffer(30), box(386, 278, 580, 392), Point(1242, -301).buffer(27),
    box(-1561, -33, -1507, 11), box(-364, 208, -328, 258), Point(-1377, 211).buffer(35), Polygon(M['lake']).buffer(6), box(-420, 90, -200, 262)])
B = load('building')
centres, floors = [], []
for g, r in B:
    if r['num_floors'] and g.area > 60: centres.append((g.centroid.x, g.centroid.y)); floors.append((r['num_floors'], g.area))
centres = np.array(centres)
def guess(g):
    """Neighbouring buildings of a similar footprint set the storeys when the map has none."""
    a = g.area
    if a < 45: return 1
    d = np.hypot(centres[:, 0] - g.centroid.x, centres[:, 1] - g.centroid.y)
    near = [floors[i][0] for i in np.argsort(d)[:60] if .45 < floors[i][1] / a < 2.2 and d[i] < 320][:7]
    v = int(statistics.median(near)) if near else (2 if a < 190 else 5)
    return max(1, min(v, 2 if a < 95 else 3 if a < 160 else 16))
blocks, levels = [], {}
def storeys(r, g):
    if r['num_floors']: return int(r['num_floors'])
    if r['height']: return max(1, round(r['height'] / 3.19))
    return guess(g)
stats = collections.Counter()
for g, r in B:
    g = g.buffer(0)
    if g.is_empty or not LIMIT.contains(g.centroid): continue
    if g.geom_type != 'Polygon': g = max(g.geoms, key=lambda p: p.area)
    hits = [int(i) for i in OT.query(g) if old[i].intersection(g).area > .12 * min(g.area, max(old[i].area, 1e-3))]
    if hits:
        for i in hits:
            if not M['blocks'][i][0] and str(i) not in M['buildingDetails']: levels.setdefault(i, storeys(r, g))
        continue
    if r['is_underground'] or r['class'] == 'roof' or g.area < 14 or keep_out.intersects(g): stats['skipped'] += 1; continue
    whole = g.area
    for i in RT.query(g): g = g.difference(roads[i])
    if g.is_empty: continue
    if g.geom_type != 'Polygon': g = max(g.geoms, key=lambda p: p.area)
    if g.area < .55 * whole or g.area < 14: stats['on road'] += 1; continue
    g = Polygon(g.exterior).simplify(.4)
    pts = [(R(x), R(z)) for x, z in list(g.exterior.coords)[:-1]]
    if len(pts) < 3: continue
    blocks.append([storeys(r, g)] + [v for p in pts for v in p]); stats['with floors' if r['num_floors'] else 'estimated'] += 1
for i, b in enumerate(M['blocks']):
    if not b[0] and i not in levels and str(i) not in M['buildingDetails']: levels[i] = guess(old[i])
print('buildings', len(blocks), dict(stats), 'levels filled', len(levels))
allb = old + [Polygon(list(zip(b[1::2], b[2::2]))) for b in blocks]
AT = STRtree(allb)
free = lambda g: not any(allb[i].intersects(g) for i in AT.query(g))

# --- trees, tree rows, fences ---------------------------------------------------------------
trees = []
def tree(x, z):
    p = Point(x, z)
    if LIMIT.contains(p) and clear_of_roads(p, .55) and free(p.buffer(.5)) and not keep_out.contains(p): trees.append((R(x), R(z)))
for g, r in load('land'):
    if r['class'] == 'tree': tree(g.x, g.y)
    elif r['class'] == 'tree_row' and g.geom_type in ('LineString', 'Polygon'):
        if g.geom_type == 'Polygon': g = LineString(g.exterior.coords)
        n = max(1, round(g.length / 7.5))
        for k in range(n + 1):
            p = g.interpolate(k / n, normalized=True); tree(p.x, p.y)
trees = sorted(set(trees))
walls, benches = [], []
KIND = {'fence': 0, 'wall': 1, 'retaining_wall': 2, 'hedge': 3}
for g, r in load('infrastructure'):
    if not LIMIT.contains(g.centroid): continue
    if r['class'] == 'bench' and g.geom_type == 'Point':
        if clear_of_roads(g, .8) and free(g) and not keep_out.contains(g): benches.append((R(g.x), R(g.y)))
    if r['class'] not in KIND: continue
    if g.geom_type == 'Polygon': g = LineString(g.exterior.coords)
    if keep_out.intersects(g): g = g.difference(keep_out)
    for i in RT.query(g): g = g.difference(roads[i].buffer(1.2))
    for part in getattr(g, 'geoms', [g]):
        if part.is_empty or part.geom_type != 'LineString' or part.length < 2.5: continue
        part = part.simplify(.5)
        h = r['height'] or [1.7, 1.9, 1.5, 1.1][KIND[r['class']]]
        walls.append([KIND[r['class']], R(min(h, 5))] + [R(v) for p in part.coords for v in p])
print('trees', len(trees), 'barriers', len(walls), 'benches', len(benches))

# --- lanes, car parks, courts, playgrounds, building sites and missing footpaths ------------------
WIDTH = {'service': 4.8, 'track': 3.2, 'living_street': 5, 'unknown': 3.6, 'pedestrian': 5}
mapped = STRtree([LineString(p) for p in M['paths'] if len(p) > 1])
solid = unary_union([Polygon(STADIUM.exterior).buffer(1.2), TRAINING.buffer(.6)])
lanes, walks = [], []
for g, r in load('segment'):
    if r['subtype'] != 'road' or not LIMIT.intersects(g): continue
    c = r['class']
    if any((q['value'] or 0) < 0 for q in r['level_rules'] or []): continue
    if c in WIDTH:
        w = 3.4 if r['subclass'] in ('driveway', 'alley') else WIDTH[c]
        loose = int(c == 'track' or any(q['value'] == 'unpaved' for q in r['road_surface'] or []))
        g = g.intersection(LIMIT).difference(solid).difference(unary_union([allb[i].buffer(.4) for i in AT.query(g) if allb[i].intersects(g)]))
        for i in RT.query(g): g = g.difference(roads[i].buffer(-.9))
        for part in getattr(g, 'geoms', [g]):
            if part.geom_type == 'LineString' and part.length > 3: lanes.append([w, loose] + [R(v) for p in part.simplify(.35).coords for v in p])
    elif c in ('footway', 'path', 'steps', 'cycleway') and r['subclass'] != 'crosswalk':
        near = [mapped.geometries[i] for i in mapped.query(g.buffer(2))]
        g = g.intersection(LIMIT).difference(solid)
        if near: g = g.difference(unary_union(near).buffer(2.2))
        for i in RT.query(g): g = g.difference(roads[i])
        for part in getattr(g, 'geoms', [g]):
            if part.geom_type == 'LineString' and part.length > 4: walks.append([int(c == 'steps')] + [R(v) for p in part.simplify(.4).coords for v in p])
LT = STRtree([LineString(list(zip(l[2::2], l[3::2]))).buffer(l[0] / 2 + .4) for l in lanes])
def frame(g):
    q = list(g.minimum_rotated_rectangle.exterior.coords); a, b = math.dist(q[0], q[1]), math.dist(q[1], q[2])
    u, v = (q[0], q[1]) if a >= b else (q[1], q[2])
    return g.centroid.x, g.centroid.y, min(a, b), max(a, b), math.atan2(v[0] - u[0], v[1] - u[1])
flat = lambda g: [R(v) for p in list(g.exterior.simplify(.5).coords)[:-1] for v in p]
lots, bays = [], []
bay_at = [Point(b[0], b[1]) for b in M['bays']]
for g, r in load('infrastructure'):
    if r['class'] != 'parking' or g.geom_type != 'Polygon' or not LIMIT.contains(g.centroid): continue
    for i in RT.query(g): g = g.difference(roads[i])
    if g.geom_type != 'Polygon' or g.area < 40: continue
    lots.append(flat(g))
    if any(g.buffer(2).contains(p) for p in bay_at): continue
    x, z, w, l, a = frame(g); s, c = math.sin(a), math.cos(a)
    for side in ([-1, 1] if w > 13 else [1]):
        d = side * (w / 2 - 2.9)
        for k in range(int((l - 1) / 2.9)):
            t = -l / 2 + 1.9 + k * 2.9; p = Point(x + s * t + c * d, z + c * t - s * d); q = p.buffer(1.5)
            if g.contains(q) and free(q) and clear_of_roads(p, 2.4) and not any(LT.geometries[i].intersects(p.buffer(1.1)) for i in LT.query(q)):
                bays.append([R(p.x), R(p.y), round(a + side * math.pi / 2, 3)])
courts, plays, sites = [], [], []
SPORT = [('tennis', 1), ('padel', 1), ('table_tennis', 9), ('chess', 9), ('skateboard', 3), ('soccer', 0), ('basketball', 2)]
for g, r in load('land_use'):
    if g.geom_type != 'Polygon' or not LIMIT.contains(g.centroid): continue
    c = r['class']; tags = dict(r['source_tags'] or [])
    if c == 'pitch':
        if g.distance(STADIUM.centroid) < 60 or g.distance(TRAINING.centroid) < 5 or box(388, 320, 520, 392).intersects(g): continue
        x, z, w, l, a = frame(g); sp = tags.get('sport', '')
        kind = next((k for n, k in SPORT if n in sp), 2 if w < 22 else 0)
        if 'basketball' in sp and w < 22: kind = 2
        if kind == 9 or w < 6 or w > 90: continue
        n = max(1, round(w / 17)) if kind == 1 and w > 24 else 1
        courts.append([kind, R(x), R(z), R(w), R(l), round(a, 3), n])
    elif c == 'playground': plays.append(flat(g))
    elif c == 'construction' and g.area > 500:
        for i in RT.query(g): g = g.difference(roads[i].buffer(1.6))
        if g.geom_type != 'Polygon': g = max(g.geoms, key=lambda p: p.area)
        if g.area > 400: sites.append(flat(g))
print('lanes', len(lanes), 'walks', len(walks), 'lots', len(lots), 'new bays', len(bays), 'courts', collections.Counter(c[0] for c in courts), 'playgrounds', len(plays), 'sites', len(sites))

# --- shop signs -------------------------------------------------------------------------------
KINDS = [('pharmacy', ['pharmacy', 'drugstore']), ('bank', ['bank', 'atm', 'credit_union']), ('food', ['restaurant', 'cafe', 'coffee', 'bakery', 'bar', 'pizza', 'food', 'burger', 'ice_cream', 'dessert', 'pub', 'sushi', 'tea']),
    ('market', ['supermarket', 'grocery', 'convenience', 'market', 'liquor', 'wine']), ('beauty', ['beauty', 'hair', 'barber', 'nail', 'spa', 'cosmetic']),
    ('shop', ['store', 'shop', 'clothing', 'boutique', 'florist', 'jewelry', 'furniture', 'books', 'optician', 'pet']), ('stay', ['hotel', 'hostel']), ('gym', ['gym', 'fitness'])]
taken = [(p[1], p[2]) for p in M['premises'].values()]
signs, used, names = [], [], collections.Counter()
P = sorted(load('place'), key=lambda t: -(t[1]['confidence'] or 0))
for g, r in P:
    name = (r['names'] or {}).get('primary') or ''
    cat = (r['basic_category'] or '') + ' ' + ' '.join((r['taxonomy'] or {}).get('hierarchy') or [])
    if (r['confidence'] or 0) < .72 or r['operating_status'] not in (None, 'open') or not 2 <= len(name) <= 24: continue
    kind = next((i for i, (_, ks) in enumerate(KINDS) if any(k in (r['basic_category'] or '') for k in ks)), None)
    if kind is None or not LIMIT.contains(g) or keep_out.contains(g): continue
    if any(math.hypot(g.x - a, g.y - b) < 9 for a, b in taken): continue
    # Nearest street wall that looks at a carriageway.
    best = None
    for i in AT.query(g.buffer(16)):
        ring = list(allb[i].exterior.coords) if allb[i].geom_type == 'Polygon' else []
        if allb[i].area < 40: continue
        s = 1 if allb[i].exterior.is_ccw else -1
        for a, b in zip(ring, ring[1:]):
            L = math.dist(a, b)
            if L < 4.2: continue
            seg = LineString([a, b]); d = seg.distance(g)
            if d > 16: continue
            nx, nz = s * (b[1] - a[1]) / L, -s * (b[0] - a[0]) / L
            t = min(max(seg.project(g), 2.0), L - 2.0); x, z = a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L
            ray = LineString([(x + nx * .4, z + nz * .4), (x + nx * 15, z + nz * 15)])
            if any(allb[j].intersects(ray) and j != i for j in AT.query(ray)): continue
            hit = [roads[j].distance(Point(x, z)) for j in RT.query(ray) if roads[j].intersects(ray)]
            if hit and (best is None or d + .3 * min(hit) < best[0]): best = (d + .3 * min(hit), x, z, math.atan2(nx, nz), min(L - .6, 5.4))
    if not best: continue
    _, x, z, a, w = best
    if any(math.hypot(x - u, z - v) < 5.8 for u, v in used) or names[name] > 6: continue
    used.append((x, z)); names[name] += 1; signs.append([name, kind, R(x), R(z), round(a, 3), R(w)])
    if len(signs) >= 512: break
print('signs', len(signs), names.most_common(12))

# --- the true skyline -----------------------------------------------------------------------------
def tiles(z, lon, lat, n):
    X = (lon + 180) / 360 * 2 ** z; Y = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * 2 ** z
    x0, y0 = int(X) - n, int(Y) - n; jobs = [(i, j) for i in range(2 * n + 1) for j in range(2 * n + 1)]
    def get(q):
        p = f'{work}/t_{z}_{x0+q[0]}_{y0+q[1]}.png'
        if not os.path.exists(p):
            open(p, 'wb').write(urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x0+q[0]}/{y0+q[1]}.png', timeout=40).read())
        a = np.asarray(Image.open(p).convert('RGB')).astype(float); return q, a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    G = np.zeros((256 * (2 * n + 1),) * 2)
    with ThreadPoolExecutor(12) as ex:
        for (i, j), a in ex.map(get, jobs): G[j * 256:j * 256 + 256, i * 256:i * 256 + 256] = a
    def at(lo, la):
        px = ((lo + 180) / 360 * 2 ** z - x0) * 256; py = ((1 - np.arcsinh(np.tan(np.radians(la))) / math.pi) / 2 * 2 ** z - y0) * 256
        ok = (px >= 0) & (py >= 0) & (px < G.shape[1] - 1) & (py < G.shape[0] - 1); px, py = np.clip(px, 0, G.shape[1] - 1.01), np.clip(py, 0, G.shape[0] - 1.01)
        i, j = px.astype(int), py.astype(int); u, v = px - i, py - j
        return np.where(ok, (G[j, i] * (1 - u) + G[j, i + 1] * u) * (1 - v) + (G[j + 1, i] * (1 - u) + G[j + 1, i + 1] * u) * v, np.nan)
    return at
ox, oz = -420, 120; lon0, lat0 = 44.76 + ox / KX, 41.71 + oz / KZ
near, far = tiles(13, lon0, lat0, 2), tiles(9, lon0, lat0, 2)
eye = float(near(np.array(lon0), np.array(lat0))) + 14
az = np.arange(720) * math.pi / 360
LAYERS = [(900, 2600), (2600, 7000), (7000, 22000), (22000, 130000)]
sky = []
for lo, hi in LAYERS:
    top = np.full(720, -.2)
    for d in np.geomspace(lo, hi, 160):
        f = near if d < 7000 else far
        h = f(lon0 + d * np.sin(az) / KX, lat0 + d * np.cos(az) / KZ) - d * d / (2 * 6371000) * .87
        top = np.fmax(top, np.arctan2(h - eye, d))
    sky.append([round(float(v) * 1000) for v in top])
tx, tz = 2072 - ox, -1582 - oz; dist = math.hypot(tx, tz)
base = float(near(np.array(44.76 + 2072 / KX), np.array(41.71 - 1582 / KZ)))
tower = [round(math.atan2(tx, tz) % (2 * math.pi), 4), round(math.atan2(base - eye, dist), 4), round(math.atan2(base + 274.5 - eye, dist), 4)]
print('eye', round(eye), 'tower', tower, 'max angle per layer', [max(s) for s in sky])

J = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
row = lambda a: '[\n' + ',\n'.join(J(v) for v in a) + ']'
with open(f'{out}/vake-extra.js', 'w', encoding='utf8') as f:
    f.write('''"use strict";
// Generated by tools/build_vake_data.py. Do not edit by hand.
// Second survey of Vake: every remaining building outline, tree, tree row, wall, hedge, bench and
// street-facing business, plus the true 360 degree horizon seen from the avenue.
// Buildings, trees, barriers (c) OpenStreetMap contributors, Microsoft; places (c) Overture Maps Foundation. ODbL 1.0 / CDLA-Permissive-2.0.
// Storeys come from the map where it has them. The rest are estimated from neighbouring buildings.
const VakeExtra={
''' + f'"levels":{J(levels)},\n"blocks":{row(blocks)},\n"trees":{J(trees)},\n"walls":{row(walls)},\n"benches":{J(benches)},\n"lanes":{row(lanes)},\n"walks":{row(walks)},\n"lots":{row(lots)},\n"bays":{J(bays)},\n"courts":{row(courts)},\n"plays":{row(plays)},\n"sites":{row(sites)},\n"signs":{row(signs)},\n"skyline":{row(sky)},\n"tower":{J(tower)}' + '''};
for(const [i,n] of Object.entries(VakeExtra.levels))VakeMap.blocks[i][0]=n;
const surveyBlocks=new Set(VakeExtra.blocks);
for(const block of VakeExtra.blocks)VakeMap.blocks.push(block);
VakeMap.bays.push(...VakeExtra.bays);
''')
print(os.path.getsize(f'{out}/vake-extra.js'))
