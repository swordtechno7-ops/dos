"""Real trees, bus stops, gates and street furniture for src/vake-detail.js.

  python tools/build_vake_detail.py work/ src/
work/ holds the Overture parquet files. The canopy height map is read straight from the
public Meta / World Resources Institute bucket (needs rasterio and scipy).
Run it after build_vake_data.py: it reads the finished buildings, lanes and paths.
"""
import collections, json, math, os, subprocess, sys
import numpy as np, pyarrow.parquet as pq, shapely
from scipy import ndimage as nd
from shapely import wkb
from shapely.geometry import LineString, Point, Polygon, box
from shapely.strtree import STRtree
work, out = sys.argv[1:3]
KX, KZ = math.cos(math.radians(41.71)) * 111320, 111132
X0, Z0, X1, Z1 = -2160, -1300, 2480, 600
LIMIT = box(X0, Z0, X1, Z1)
tf = lambda g: shapely.transform(g, lambda a: np.column_stack([(a[:, 0] - 44.76) * KX, (a[:, 1] - 41.71) * KZ]))
load = lambda n: [(tf(wkb.loads(r['geometry'])), r) for r in pq.read_table(f'{work}/ov_{n}.parquet').to_pylist()]
R = lambda v: round(float(v), 1)
G = json.loads(subprocess.run(['node', '-e', '''
const f=require("fs"),d=process.argv[1];const r=new Function(f.readFileSync(d+"/vake-map.js","utf8")+f.readFileSync(d+"/vake-extra.js","utf8")+";return {M:VakeMap,X:VakeExtra}")();
process.stdout.write(JSON.stringify(r))''', out], capture_output=True, text=True, check=True).stdout)
M, X = G['M'], G['X']
line = lambda p: LineString(list(zip(p[::2], p[1::2])))
infra = load('infrastructure')

# --- buildings that share ground: the smaller one gives way ----------------------------------
poly = [Polygon(list(zip(b[1::2], b[2::2]))).buffer(0) for b in M['blocks']]
BT = STRtree(poly)
trims, skipped = {}, 0
first = lambda k: (M['blocks'][k][1], M['blocks'][k][2])
for i, p in enumerate(poly):
    for j in BT.query(p):
        if j <= i: continue
        a = poly[i].intersection(poly[j]).area
        if a < .3: continue
        k = next((k for k in sorted((i, int(j)), key=lambda k: poly[k].area) if str(k) not in M['buildingDetails']), None)
        if k is None: skipped += 1; continue
        cut = poly[k].difference(poly[j if k == i else i].buffer(.06, join_style='mitre'))
        if cut.geom_type != 'Polygon': cut = max(cut.geoms, key=lambda q: q.area) if not cut.is_empty else cut
        if cut.is_empty or cut.area < .5 * poly[k].area or min(math.dist(c, first(k)) for c in cut.exterior.coords) > .25: skipped += 1; continue
        poly[k] = Polygon(cut.exterior); trims[k] = 1
def outline(k):
    """Keep the first corner first: the game picks finishes by it."""
    c = [(round(x, 2), round(y, 2)) for x, y in list(poly[k].exterior.coords)[:-1]]
    s = min(range(len(c)), key=lambda i: math.dist(c[i], first(k))); return [v for p in c[s:] + c[:s] for v in p]
trims = {k: outline(k) for k in trims}
print('trimmed outlines', len(trims), 'left', skipped)

# --- streets the first survey left out -----------------------------------------------------------------
known = shapely.unary_union([LineString([(q[0], q[1]), (q[2], q[3])]).buffer(q[4] + 5) for q in M['roads']] + [line(q[2:]).buffer(q[0] / 2 + 2) for q in X['lanes']])
WIDE = {'primary': 12, 'secondary': 9.5, 'tertiary': 8, 'residential': 6, 'unclassified': 5.6}
streets, names = [], collections.Counter()
solid = [p.buffer(.3) for p in poly]; ST = STRtree(solid)
for g, r in load('segment'):
    if r['class'] not in WIDE or not LIMIT.intersects(g) or any((q['value'] or 0) < 0 for q in r['level_rules'] or []): continue
    w = WIDE[r['class']]; g = g.intersection(LIMIT).difference(known)
    for i in ST.query(g): g = g.difference(solid[i])
    for part in getattr(g, 'geoms', [g]):
        if part.geom_type != 'LineString' or part.length < 12: continue
        room = min((poly[i].distance(part) for i in BT.query(part.buffer(w / 2))), default=9)
        streets.append([R(max(3.6, min(w, 2 * room))), 0] + [R(v) for p in part.simplify(.3).coords for v in p]); names[(r['names'] or {}).get('primary')] += round(part.length)
print('streets added', len(streets), sum(names.values()), 'm', names.most_common(12))
X['lanes'] += streets

# --- bus stops: mapped position, moved only as far as the kerb needs ---------------------------------
ways_ = [(LineString([(q[0], q[1]), (q[2], q[3])]), q[4]) for q in M['roads']] + [(LineString([q[i:i + 2], q[i + 2:i + 4]]), q[0] / 2) for q in X['lanes'] if q[0] > 5 for i in range(2, len(q) - 3, 2)]
edge = [q[0] for q in ways_]; ET = STRtree(edge)
kerb = [e.buffer(w + .35) for e, w in ways_]; KT = STRtree(kerb)
# The two long shelters on the avenue are modelled by hand.
hand_shelter = [box(-692, 199, -644, 213), box(-312, 137, -280, 151)]
def rect(x, z, a, w, d):
    s, c = math.sin(a), math.cos(a); return Polygon([(x + u * c + v * s, z - u * s + v * c) for u, v in ((-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2))])
spots = []
def fits(g, pad=0): return not any(kerb[i].intersects(g) for i in KT.query(g)) and not any(poly[i].intersects(g) for i in BT.query(g)) and not any(s.intersects(g) for s in spots)
def place(x, z, wide):
    near = [int(i) for i in ET.query(Point(x, z).buffer(40))]
    if not near: return None
    i = min(near, key=lambda i: edge[i].distance(Point(x, z)) - ways_[i][1]); e, hw = edge[i], ways_[i][1]
    (ax, az), (bx, bz) = e.coords; L = e.length or 1; ux, uz = (bx - ax) / L, (bz - az) / L
    t0 = e.project(Point(x, z)); px, pz = ax + ux * t0, az + uz * t0; dx, dz = x - px, z - pz; d0 = math.hypot(dx, dz)
    side = 1 if dx * uz - dz * ux >= 0 else -1; nx, nz = side * uz, -side * ux
    best = None
    for shift in (0, 2, -2, 4, -4, 7, -7, 10, -10, 13, -13, 17, -17, 22, -22):
        for more in (0, .6, 1.2, 2, 3, 4.5):
            d = max(hw + (1.45 if wide else .85), d0 if d0 < hw + 9 else 0) + more
            X, Z = px + ux * shift + nx * d, pz + uz * shift + nz * d; a = math.atan2(nx, nz)
            cost = math.hypot(X - x, Z - z)
            if (best is None or cost < best[0]) and fits(rect(X, Z, a, 5.8 if wide else .5, 1.9 if wide else .5)): best = (cost, X, Z, a)
    if best and best[0] < 24: return best
    a = math.atan2(nx, nz)
    return (0, x, z, a) if not wide and d0 > hw + .2 and not any(poly[i].contains(Point(x, z)) for i in BT.query(Point(x, z))) else None
stops, moved = [], []
for g, r in infra:
    if r['class'] != 'bus_stop' or not LIMIT.contains(g): continue
    q = dict(r['source_tags'] or []); g = g.centroid; wide = q.get('shelter') == 'yes' and not any(h.contains(g) for h in hand_shelter)
    p = place(g.x, g.y, wide)
    if not p and wide: wide = False; p = place(g.x, g.y, False)
    if not p: print('no room', (r['names'] or {}).get('primary'), R(g.x), R(g.y)); continue
    spots.append(rect(p[1], p[2], p[3], 6.4 if wide else 1, 2.2 if wide else 1)); moved.append(p[0])
    stops.append([R(p[1]), R(p[2]), round(p[3], 3), (r['names'] or {}).get('primary') or '', q.get('ref', ''), int(wide), int(q.get('departures_board') == 'realtime')])
print('bus stops', len(stops), 'with shelter', sum(s[5] for s in stops), 'median move', round(float(np.median(moved)), 1), 'max', round(max(moved), 1))

# --- trees from the 1 m canopy height map ------------------------------------------------------
cache = f'{work}/canopy.npy'; RES, ER = 1.1943285669558747, 6378137
merc = lambda lon, lat: (ER * math.radians(lon), ER * math.asinh(math.tan(math.radians(lat))))
l, b = merc(44.76 + (X0 - 140) / KX, 41.71 + (Z0 - 150) / KZ); r, t = merc(44.76 + (X1 + 120) / KX, 41.71 + (Z1 + 160) / KZ)
if not os.path.exists(cache):
    import rasterio
    from rasterio.windows import from_bounds
    with rasterio.open('/vsicurl/https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm/120333331.tif') as d:
        np.save(cache, d.read(1, window=from_bounds(l, b, r, t, d.transform)))
canopy = np.load(cache).astype(float)
STEP = .8
gx, gz = np.meshgrid(np.arange(X0, X1, STEP), np.arange(Z0, Z1, STEP))
mx = ER * np.radians(44.76 + gx / KX); my = ER * np.arcsinh(np.tan(np.radians(41.71 + gz / KZ)))
H = nd.map_coordinates(canopy, [(t - my) / RES - .5, (mx - l) / RES - .5], order=1)
from PIL import Image, ImageDraw
mask = Image.new('L', H.shape[::-1], 0); near = Image.new('L', H.shape[::-1], 0)
D, N = ImageDraw.Draw(mask), ImageDraw.Draw(near)
def paint(g, d=D):
    if g.is_empty: return
    for q in getattr(g, 'geoms', [g]): d.polygon([((x - X0) / STEP, (z - Z0) / STEP) for x, z in q.exterior.coords], fill=255)
for p in poly: paint(p.buffer(1.1))
for q in M['roads']: g = LineString([(q[0], q[1]), (q[2], q[3])]); paint(g.buffer(q[4] + 1.25)); paint(g.buffer(q[4] + 28), N)
for q in X['lanes']: paint(line(q[2:]).buffer(q[0] / 2 + .9)); paint(line(q[2:]).buffer(17), N)
for q in X['walks']: paint(line(q[1:]).buffer(1.75)); paint(line(q[1:]).buffer(11), N)
for q in M['paths']:
    if len(q) > 1: paint(LineString(q).buffer(1.6)); paint(LineString(q).buffer(11), N)
for k in ('lots', 'plays', 'sites'):
    for q in X[k]: paint(Polygon(list(zip(q[::2], q[1::2]))).buffer(.6 if k != 'plays' else -1))
for k, x, z, w, ln, a, n in X['courts']:
    s, c = math.sin(a), math.cos(a)
    paint(Polygon([(x + u * c + v * s, z - u * s + v * c) for u, v in ((-w / 2 - 1, -ln / 2 - 1), (w / 2 + 1, -ln / 2 - 1), (w / 2 + 1, ln / 2 + 1), (-w / 2 - 1, ln / 2 + 1))]))
for q in X['bays'] + M['bays']: paint(Point(q[0], q[1]).buffer(2.4))
for q in spots: paint(q.buffer(1.4))
lake = Polygon(M['lake']) if len(M['lake']) > 2 else Point(0, 0); paint(lake.buffer(1))
blocked, close = np.asarray(mask) > 0, np.asarray(near) > 0
taken = np.zeros_like(blocked); trees = []
def add(x, z, h, room):
    i, j = int((z - Z0) / STEP), int((x - X0) / STEP); k = int(room / STEP) + 1
    a, c, e, f = max(0, i - k), i + k + 1, max(0, j - k), j + k + 1
    yy, xx = np.ogrid[a - i:min(c, H.shape[0]) - i, e - j:min(f, H.shape[1]) - j]
    taken[a:c, e:f] |= xx * xx + yy * yy < (room / STEP) ** 2
    trees.append((x, z, h))
peak = nd.maximum_filter(H, 7)
for x, z in X['trees']:
    i, j = int((z - Z0) / STEP), int((x - X0) / STEP)
    if 0 <= i < H.shape[0] and 0 <= j < H.shape[1] and not blocked[i, j]: add(x, z, max(5, peak[i, j]), 3.6)
mapped = len(trees)
smooth = nd.gaussian_filter(H, 1.2); rng = np.random.default_rng(7)
order = np.argsort(-(smooth + rng.random(H.shape) * 1.1), axis=None)
order = order[(H.ravel()[order] >= 3.6) & ~blocked.ravel()[order]]
W = H.shape[1]; flat, fclose, HR = taken.ravel(), close.ravel(), H.ravel()
for q in order:
    if taken.flat[q]: continue
    h = HR[q]; add(X0 + (q % W) * STEP, Z0 + (q // W) * STEP, h, (3.6 + .22 * h) if fclose[q] else (7.4 + .4 * h))
print('trees', len(trees), 'mapped by hand', mapped, 'tallest', max(q[2] for q in trees))
A = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_'
enc = lambda v, n: ''.join(A[(int(v) >> 6 * k) & 63] for k in range(n - 1, -1, -1))
packed = ''.join(enc((x - X0) * 10, 3) + enc((z - Z0) * 10, 3) + enc(min(63, h * 2), 1) for x, z, h in sorted(trees, key=lambda q: (q[0] // 112, q[1] // 112)))

# --- gates and small furniture -----------------------------------------------------------------------
barriers = [line(w[2:]) for w in X['walls'] if w[0] < 3] + [LineString(g.exterior.coords) if g.geom_type == 'Polygon' else g for g, r in infra if r['class'] in ('fence', 'wall') and g.geom_type in ('LineString', 'Polygon')]
ways = [(line(q[2:]), q[0]) for q in X['lanes']] + [(line(q[1:]), 2.1) for q in X['walks']] + [(LineString(q), 1.9) for q in M['paths'] if len(q) > 1]
FT, WT = STRtree(barriers), STRtree([w[0] for w in ways])
def bearing(g, p):
    d = g.project(p); a, b = g.interpolate(max(0, d - .8)), g.interpolate(min(g.length, d + .8)); return math.atan2(b.x - a.x, b.y - a.y)
KINDS = {'gate': 0, 'swing_gate': 1, 'lift_gate': 1, 'bollard': 2, 'block': 2, 'drinking_water': 3, 'waste_basket': 4, 'bicycle_parking': 5, 'information': 6, 'full-height_turnstile': 7, 'recycling': 8, 'waste_disposal': 8, 'fire_hydrant': 9}
roads = [LineString([(q[0], q[1]), (q[2], q[3])]).buffer(q[4] + .3) for q in M['roads']]; RT = STRtree(roads)
props = []
for g, r in infra:
    k = KINDS.get(r['class'])
    if k is None or g.geom_type != 'Point' or not LIMIT.contains(g): continue
    if any(poly[i].contains(g) for i in BT.query(g)): continue
    if k not in (1,) and any(roads[i].contains(g) for i in RT.query(g)): continue
    on = min((ways[i][0].distance(g), int(i)) for i in WT.query_nearest(g)); f = min((barriers[i].distance(g), int(i)) for i in FT.query_nearest(g))
    a, w = 0, 2.4
    if on[0] < 3.2: w = max(2.4, ways[on[1]][1] + .5); a = bearing(ways[on[1]][0], g)
    if k == 0 and f[0] < 2.5 and not on[0] < 1.6: a = bearing(barriers[f[1]], g) + math.pi / 2
    props.append([k, R(g.x), R(g.y), round(a, 2), R(w)])
print('furniture', collections.Counter(p[0] for p in props))

# --- cycle track and paved squares -------------------------------------------------------------------
cycle, squares = [], []
for g, r in load('segment'):
    if r['class'] == 'cycleway' and LIMIT.contains(g) and g.length > 12: cycle.append([R(v) for p in g.simplify(.25).coords for v in p])
hand = [box(-760, -330, -640, 262), box(-815, 130, -560, 262)]
for g, r in load('land_use'):
    if r['class'] in ('pedestrian', 'plaza') and g.geom_type == 'Polygon' and LIMIT.contains(g) and 15 < g.area < 6000 and not any(h.intersects(g) for h in hand):
        for i in RT.query(g): g = g.difference(roads[i])
        if g.geom_type == 'Polygon' and g.area > 12: squares.append([R(v) for p in list(g.exterior.simplify(.3).coords)[:-1] for v in p])
print('cycle tracks', len(cycle), 'squares', len(squares))

J = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
row = lambda a: '[\n' + ',\n'.join(J(v) for v in a) + ']'
with open(f'{out}/vake-detail.js', 'w', encoding='utf8') as f:
    f.write(f'''"use strict";
// Generated by tools/build_vake_detail.py. Do not edit by hand.
// Bus stops, gates and furniture (c) OpenStreetMap contributors, ODbL 1.0.
// Trees: positions and heights from the 1 m Global Canopy Height Map,
// (c) Meta and World Resources Institute, CC BY 4.0.
// canopy packs each tree as x (3), z (3), height (1) in base 64.
const VakeDetail={{
"origin":[{X0},{Z0}],
"streets":{row(streets)},
"stops":{row(stops)},
"props":{row(props)},
"cycle":{row(cycle)},
"squares":{row(squares)},
"trims":{J(trims)},
"canopy":"{packed}"
}};
for(const [i,p] of Object.entries(VakeDetail.trims))VakeMap.blocks[i].splice(1,1e4,...p);
VakeExtra.lanes.push(...VakeDetail.streets);
VakeMap.stops=VakeDetail.stops.map(s=>[s[0],s[1]]);
''')
print(os.path.getsize(f'{out}/vake-detail.js'))
