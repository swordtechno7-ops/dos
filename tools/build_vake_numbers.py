"""House number plates of Vake from Overture Maps places and streets.

usage: python tools/build_vake_numbers.py work/ [out.js]
work/ holds ov_place.parquet and ov_segment.parquet from tools/fetch_overture.py.
A shop or office gives its address and its position. The number most of the
places in one building agree on is hung on the wall that faces that street.
Needs shapely, pyarrow and node.
"""
import os, sys, json, math, re, subprocess, collections
import shapely, pyarrow.parquet as pq
from shapely.geometry import Polygon, Point
from shapely.strtree import STRtree
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(HERE, '..', 'src'); W = sys.argv[1]
KX, KZ = math.cos(math.radians(41.71)) * 111320, 111132
js = "const fs=require('fs'),vm=require('vm'),c={};vm.createContext(c);for(const f of ['vake-map','vake-extra','vake-detail'])vm.runInContext(fs.readFileSync(process.argv[1]+'/'+f+'.js','utf8').replace(/^(const|let) /gm,'var '),c);process.stdout.write(JSON.stringify([...c.VakeMap.blocks,...c.VakeExtra.blocks]))"
blocks = json.loads(subprocess.run(['node', '-e', js, SRC], capture_output=True, check=True).stdout)
KA = dict(zip('აბგდევზთიკლმნოპჟრსტუფქღყშჩცძწჭხჯჰ', 'a b g d e v z t i k l m n o p zh r s t u p k gh q sh ch ts dz ts ch kh j h'.split()))
def plain(t):
    t = ''.join(KA.get(c, c) for c in t.lower())
    for a, b in (('dz', 'z'), ('gh', 'g'), ('kh', 'x'), ('ts', 'c'), ('tch', 'c'), ('ch', 'c'), ('sh', 's'), ('ph', 'p'), ('f', 'p'), ('q', 'k'), ('y', 'i')): t = t.replace(a, b)
    return re.sub(r'(.)\1+', r'\1', t)
world = lambda g: shapely.transform(g, lambda q: (q - [44.76, 41.71]) * [KX, KZ])
# Streets with a Georgian and an English name, keyed by the surname.
streets = collections.defaultdict(list); names = {}
SKIP = {'street', 'avenue', 'lane', 'dead', 'turn', 'highway', 'highwai', 'kuca', 'gamziri', 'cixi', 'sesaxvevi', 'road', 'square', 'second', 'first', 'third'}
for r in pq.read_table(f'{W}/ov_segment.parquet').to_pylist():
    n = r.get('names') or {}; ka = n.get('primary') or ''; en = dict(n.get('common') or []).get('en', '')
    if not re.search('[ა-ჰ]', ka): continue
    if re.search('ჩიხ|შესახვევ|გასასვლელ|აღმართ', ka): continue
    base = re.split(r'\s+(?:ქუჩა|გამზირი|გზატკეცილი|მოედანი)', ka)[0]
    word = plain(base.split()[-1]) if base.split() else ''
    if len(word) < 5 or word in SKIP: continue
    key = re.sub('[aeious]+$', '', word)[:9]
    streets[key].append(world(shapely.from_wkb(r['geometry'])))
    short = re.sub(r'\b(ქუჩა)\b', 'ქ.', re.sub(r'\b(გამზირი)\b', 'გამზ.', ka)); names.setdefault(key, collections.Counter())[(short, re.sub(r'\bStreet\b', 'St', re.sub(r'\bAvenue\b', 'Ave', en)))] += 1
print('streets', len(streets))
poly = [Polygon(list(zip(b[1::2], b[2::2]))).buffer(0) for b in blocks]; tree = STRtree(poly)
votes = collections.defaultdict(collections.Counter); used = 0
for q in pq.read_table(f'{W}/ov_place.parquet').to_pylist():
    a = (q.get('addresses') or [{}])[0].get('freeform')
    if not a: continue
    t = plain(a); keys = [k for k in streets if k in t]
    if not keys: continue
    k = max(keys, key=len); i = t.index(k)
    # The number nearest to the name; not a floor, an office or a post code.
    t2 = re.sub(r'\d+\s*(?:st|nd|rd|th)?\s*(?:sartuli|plor|loor|sart|oor)|(?:opisi|opice|oice|bina|room|apt|aptiaki)\W*n?\W*\d+|\b0?1\d{2,3}\b|\d{3,}', lambda m: ' ' * len(m[0]), t)
    N = [(abs(m.start() - i), m[1], (m[2] or '')) for m in re.finditer(r'(?<![\d/])(\d{1,3}(?:/\d{1,3})?)\s?([ab](?![a-z]))?', t2)]
    N = [n for n in N if n[0] < 32]
    if not N: continue
    _, num, let = min(N); p = world(shapely.from_wkb(q['geometry']))
    if min(s.distance(p) for s in streets[k]) > 75: continue
    j = [int(j) for j in tree.query(p.buffer(7)) if poly[j].distance(p) < 7]
    if not j: continue
    votes[min(j, key=lambda j: poly[j].distance(p))][(k, num + {'a': 'ა', 'b': 'ბ'}.get(let, ''))] += 1; used += 1
print('addresses', used, 'buildings', len(votes))
# Even and odd numbers run along the street: drop a number out of line.
best = {}
for j, c in votes.items():
    (key, n) = c.most_common(1)[0]; best[j] = (key, n[0] if isinstance(n, tuple) else n) if False else (key[0], key[1], n)
val = lambda s: int(re.match(r'\d+', s)[0])
drop = set()
for j, (k, n, w) in best.items():
    c = poly[j].centroid; near = sorted((poly[i].centroid.distance(c), val(m)) for i, (q, m, v) in best.items() if q == k and i != j)[:6]
    near = [v for d, v in near if d < 190]
    if len(near) >= 3 and w < 3:
        m = sorted(near)[len(near) // 2]
        if abs(val(n) - m) > 14: drop.add(j)
    twin = [i for i, (q, m, v) in best.items() if i != j and q == k and m == n and (v > w or v == w and i < j)]
    if twin and min(poly[i].distance(poly[j]) for i in twin) > 25 or twin and w == 1: drop.add(j)
print('dropped', len(drop))
order = []; plates = []
for j, (k, n, w) in sorted(best.items()):
    if j in drop: continue
    road = shapely.union_all(streets[k]); P = list(poly[j].exterior.coords) if poly[j].geom_type == 'Polygon' else []
    ccw = poly[j].exterior.is_ccw if P else True; pick = None
    for (x, z), (X, Z) in zip(P, P[1:]):
        l = math.hypot(X - x, Z - z)
        if l < 3: continue
        nx, nz = (Z - z) / l, -(X - x) / l
        if not ccw: nx, nz = -nx, -nz
        m = Point((x + X) / 2 + nx, (z + Z) / 2 + nz); d = road.distance(m); q = shapely.shortest_line(m, road).coords; tx, tz = q[1][0] - q[0][0], q[1][1] - q[0][1]
        s = d + 14 * (1 - (tx * nx + tz * nz) / max(.1, d)) - min(6, l * .15)
        if pick is None or s < pick[0]: pick = (s, x, z, X, Z, nx, nz, l, d)
    if not pick or pick[8] > 70: continue
    _, x, z, X, Z, nx, nz, l, d = pick; t = min(1.05, l / 2) / l; x, z = x + (X - x) * t + nx * .24, z + (Z - z) * t + nz * .24
    if any(i != j and poly[i].contains(Point(x + nx * .3, z + nz * .3)) for i in tree.query(Point(x, z).buffer(1))): continue
    label = list(names[k].most_common(1)[0][0])
    if label not in order: order.append(label)
    plates.append([round(x, 1), round(z, 1), round(math.atan2(nx, nz), 2), order.index(label), n])
print('plates', len(plates), 'names', len(order)); print(collections.Counter(order[p[3]][1] for p in plates).most_common(14)); print([p[4] for p in plates if 'Chavch' in order[p[3]][1]])
J = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(SRC, 'vake-numbers.js')
open(out, 'w', encoding='utf8').write('\n"use strict";\n// House numbers: x, z, facing, street, number. Built by tools/build_vake_numbers.py from\n// Overture Maps places (CDLA Permissive 2.0) and streets (c) OpenStreetMap contributors, ODbL.\nconst VakeNumbers={names:' + J(order) + ',\nplates:[\n' + ',\n'.join(J(p) for p in plates) + '\n]};\n')
