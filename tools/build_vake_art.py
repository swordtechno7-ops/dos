"""Statues, busts, murals and fountains of Vake as mapped in OpenStreetMap.

usage: python tools/build_vake_art.py work/ [out.js]
Kinds: 0 statue, 1 sculpture, 2 bust, 3 mural or mosaic on the nearest wall, 4 fountain.
Needs shapely, pyarrow and node.
"""
import os, sys, json, math, subprocess, shapely, pyarrow.parquet as pq
from shapely.geometry import Polygon, Point, LineString
from shapely.strtree import STRtree
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(HERE, '..', 'src')
KX, KZ = math.cos(math.radians(41.71)) * 111320, 111132
js = "const fs=require('fs'),vm=require('vm'),c={};vm.createContext(c);for(const f of ['vake-map','vake-extra','vake-detail'])vm.runInContext(fs.readFileSync(process.argv[1]+'/'+f+'.js','utf8').replace(/^(const|let) /gm,'var '),c);process.stdout.write(JSON.stringify([[...c.VakeMap.blocks,...c.VakeExtra.blocks],c.VakeMap.roads,c.VakeExtra.lanes,c.VakeExtra.walks,c.VakeMap.paths]))"
blocks, roads, lanes, walks, paths = json.loads(subprocess.run(['node', '-e', js, SRC], capture_output=True, check=True).stdout)
pair = lambda a: list(zip(a[::2], a[1::2]))
ways = [LineString([q[:2], q[2:4]]) for q in roads] + [LineString(pair(q[2:])) for q in lanes if len(q) > 5] + [LineString(pair(q[1:])) for q in walks if len(q) > 4] + [LineString(q) for q in paths if len(q) > 1]
wt = STRtree(ways); poly = [Polygon(pair(b[1:])).buffer(0) for b in blocks]; bt = STRtree(poly)
MOTIF = [('Horse', 0), ('Zebra', 1), ('Pomegranate', 2), ('cat', 3), ('ჩარკვიანი', 4), ('ცერცვაძე', 4), ('გოგონა', 4), ('ჩანჩქერი', 5), ('ლოკოკინა', 6)]
KIND = {'statue': 0, 'sculpture': 1, 'installation': 1, 'bust': 2, 'mural': 3, 'mosaic': 3, 'relief': 3, 'street_art': 3, 'graffiti': 3}
out = []
for r in pq.read_table(os.path.join(sys.argv[1], 'ov_infrastructure.parquet')).to_pylist():
    t = dict(r['source_tags'] or []); name = (r['names'] or {}).get('primary') or ''
    k = KIND.get(t.get('artwork_type', '')) if t.get('tourism') == 'artwork' else 4 if r['class'] == 'fountain' else None
    if k is None: continue
    g = shapely.from_wkb(r['geometry']).centroid; x, z = (g.x - 44.76) * KX, (g.y - 41.71) * KZ
    if not (-2100 < x < 2000 and -1000 < z < 620): continue
    if abs(x + 703) < 9 and -140 < z < 240 or math.hypot(x - 1244, z + 300) < 14: continue          # drawn by hand already
    p = Point(x, z)
    if k == 3:
        near = [i for i in bt.query(p.buffer(14)) if poly[i].distance(p) < 14 and poly[i].geom_type == 'Polygon']
        if not near: print('no wall', name, int(x), int(z)); continue
        q = poly[min(near, key=lambda i: poly[i].exterior.distance(p))]; best = None; c = list(q.exterior.coords)
        for (a, b), (A, B) in zip(c, c[1:]):
            l = math.hypot(A - a, B - b)
            if l < 2.6: continue
            nx, nz = (B - b) / l, -(A - a) / l
            if not q.exterior.is_ccw: nx, nz = -nx, -nz
            w = min(6.4, l - .4); d = LineString([(a, b), (A, B)]).distance(p) - min(5, l * .5)
            u = min(l - w / 2 - .2, max(w / 2 + .2, (x - a) * (A - a) / l + (z - b) * (B - b) / l)); m = (a + (A - a) * u / l + nx * .27, b + (B - b) * u / l + nz * .27)
            if any(poly[i].contains(Point(m[0] + nx, m[1] + nz)) for i in bt.query(Point(m).buffer(2))): continue
            if best is None or d < best[0]: best = (d, m[0], m[1], math.atan2(nx, nz), w)
        if not best: print('hidden', name); continue
        _, x, z, a, w = best; motif = next((v for s, v in MOTIF if s.lower() in name.lower()), 7)
        out.append([3, round(x, 1), round(z, 1), round(a, 2), round(w, 1), motif]); continue
    if any(poly[i].distance(p) < .8 for i in bt.query(p.buffer(1))): print('inside', name, int(x), int(z)); continue
    way = ways[wt.nearest(p)]; s = shapely.shortest_line(p, way).coords; d = way.distance(p)
    a = math.atan2(s[1][0] - x, s[1][1] - z) if d > .3 else 0
    if d < 1.8 and k < 3: x -= math.sin(a) * (1.8 - d); z -= math.cos(a) * (1.8 - d)
    out.append([k, round(x, 1), round(z, 1), round(a, 2)])
from collections import Counter; print(Counter(o[0] for o in out))
f = sys.argv[2] if len(sys.argv) > 2 else os.path.join(SRC, 'vake-art.js')
open(f, 'w', encoding='utf8').write('\n"use strict";\n// Public art: kind, x, z, facing (and width, motif for a mural). (c) OpenStreetMap\n// contributors, ODbL. Built by tools/build_vake_art.py.\nconst VakeArt=[\n' + ',\n'.join(json.dumps(o, separators=(',', ':')) for o in out) + '\n];\n')
