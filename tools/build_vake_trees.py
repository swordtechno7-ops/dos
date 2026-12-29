"""Which trees of Vake stay green in winter, from Sentinel-2 and OpenStreetMap.

usage: python tools/build_vake_trees.py work/ [out.js]
work/ holds ov_land.parquet from tools/fetch_overture.py. Clear winter passes
are compared with late summer: an evergreen keeps its green. The threshold was
set on trees tagged in OpenStreetMap, stricter near buildings where evergreens
are rarer. On tagged trees left out of a first run it was right about 84 % of the time. Trees with a tag of their own use the tag.
Writes one letter per tree, in the order of VakeDetail.canopy:
d broadleaved, p pine, c cedar, y cypress.
Needs numpy, scipy, rasterio, shapely, pyarrow and node.
"""
import os, sys, json, math, subprocess, warnings, numpy as np, concurrent.futures as cf
warnings.filterwarnings('ignore')
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_TIMEOUT='25', GDAL_HTTP_MAX_RETRY='3')
import rasterio, shapely, pyarrow.parquet as pq, scipy.ndimage as ndi
from rasterio.warp import transform
from rasterio.windows import from_bounds
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(HERE, '..', 'src')
KX, KZ = math.cos(math.radians(41.71)) * 111320, 111132
WINTER = ['S2B_38TMM_20261219_0', 'S2C_38TMM_20250130_0', 'S2A_38TMM_20250103_0', 'S2A_38TMM_20250110_0', 'S2A_38TMM_20260107_0',
          'S2C_38TMM_20250212_0', 'S2B_38TMM_20250108_0', 'S2B_38TMM_20250128_0', 'S2C_38TMM_20261221_0', 'S2A_38TMM_20251218_0']
SUMMER = ['S2C_38TMM_20260823_0', 'S2B_38TMM_20260821_0', 'S2A_38TMM_20260914_0']
OPEN, BUILT = .62, .74                                       # winter green as a share of summer green
BOX = (-2300, 2650, -1400, 800)
geo = lambda x, z: (44.76 + np.asarray(x) / KX, 41.71 + np.asarray(z) / KZ)

def read(job):
    s, b = job
    with rasterio.open(f'/vsicurl/https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/38/T/MM/{s[10:14]}/{int(s[14:16])}/{s}_L2A/{b}.tif') as r:
        a, c, d, e = BOX; X, Y = transform('EPSG:4326', r.crs, *map(list, geo([a, c, a, c], [d, d, e, e])))
        w = from_bounds(min(X), min(Y), max(X), max(Y), r.transform).round_offsets().round_lengths()
        return r.read(1, window=w).astype(float), r.window_transform(w), r.crs
with cf.ThreadPoolExecutor(14) as ex: got = list(ex.map(read, [(s, b) for s in WINTER + SUMMER for b in ('B04', 'B08')]))
def green(i):
    R, N = got[2 * i][0], got[2 * i + 1][0]; haze = min(1000, np.percentile(R, .5)); return (N - R) / np.maximum(60, N + R - 2 * haze)
win = np.median([green(i) for i in range(len(WINTER))], 0); summ = np.median([green(len(WINTER) + i) for i in range(len(SUMMER))], 0)
inv, crs = ~got[0][1], got[0][2]
def sample(a, x, z):
    X, Y = transform('EPSG:4326', crs, *map(list, geo(x, z))); u, v = inv * (np.array(X), np.array(Y))
    return ndi.map_coordinates(a, [v - .5, u - .5], order=1, mode='nearest')

js = "const fs=require('fs'),vm=require('vm'),c={VakeMap:{blocks:[]},VakeExtra:{lanes:[],walks:[]}};c.VakeMap.blocks=new Proxy([],{get:(t,k)=>typeof k==='string'&&/^\\d+$/.test(k)?[]:t[k]});vm.createContext(c);vm.runInContext(fs.readFileSync(process.argv[1]+'/vake-detail.js','utf8').split('\\nfor(const')[0].replace(/^(const|let) /gm,'var '),c);const d={};vm.createContext(d);for(const f of ['vake-map','vake-extra'])vm.runInContext(fs.readFileSync(process.argv[1]+'/'+f+'.js','utf8').replace(/^(const|let) /gm,'var '),d);process.stdout.write(JSON.stringify([c.VakeDetail.origin,c.VakeDetail.canopy,[...d.VakeMap.blocks,...d.VakeExtra.blocks]]))"
(X0, Z0), pack, blocks = json.loads(subprocess.run(['node', '-e', js, SRC], capture_output=True, check=True).stdout)
A = {c: i for i, c in enumerate('0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_')}
v = np.array([A[c] for c in pack]).reshape(-1, 7); num = lambda q: q[:, 0] * 4096 + q[:, 1] * 64 + q[:, 2]
x, z, h = X0 + num(v[:, :3]) / 10, Z0 + num(v[:, 3:6]) / 10, v[:, 6] / 2
share = sample(win, x, z) / np.maximum(.1, sample(summ, x, z))
houses = shapely.STRtree([shapely.Polygon(list(zip(b[1::2], b[2::2]))).buffer(0) for b in blocks])
built = np.zeros(len(x), bool); built[houses.query(shapely.points(x, z), predicate='dwithin', distance=22)[0]] = True
KEEP = np.where(built, BUILT, OPEN); ever = share > KEEP
# Neighbours of one kind stand together: settle the doubtful ones by the grove.
from scipy.spatial import cKDTree
tree = cKDTree(np.c_[x, z]); doubt = abs(share - KEEP) < .07
for i in np.flatnonzero(doubt): ever[i] = np.median(share[tree.query_ball_point((x[i], z[i]), 14)]) > KEEP[i]
dice = np.random.RandomState(5).rand(len(x))
kind = np.where(ever, np.where((h > 11) & (dice < .3), 'c', 'p'), 'd').astype('<U1')
pts = shapely.points(x, z); tagged = 0
for r in sorted(pq.read_table(os.path.join(sys.argv[1], 'ov_land.parquet')).to_pylist(), key=lambda r: {'tree': 2, 'tree_row': 1}.get(r['class'], 0)):
    t = dict(r['source_tags'] or []); g = t.get('genus', '') + t.get('species', '') + t.get('taxon', '')
    leaf, cycle = t.get('leaf_type'), t.get('leaf_cycle')
    k = 'c' if 'Cedrus' in g else 'p' if 'Pinus' in g else 'y' if 'Cupressus' in g else 'e' if leaf == 'needleleaved' or cycle == 'evergreen' and leaf != 'broadleaved' else 'd' if leaf == 'broadleaved' or cycle == 'deciduous' else None
    if not k: continue
    s = shapely.transform(shapely.from_wkb(r['geometry']), lambda q: np.c_[(q[:, 0] - 44.76) * KX, (q[:, 1] - 41.71) * KZ])
    m = shapely.dwithin(pts, s, 5 if s.geom_type == 'Point' else 5.5) if s.geom_type in ('Point', 'LineString') else shapely.contains(s, pts)
    tagged += m.sum(); kind[m] = np.where(np.isin(kind[m], ['p', 'c', 'y']), kind[m], 'p') if k == 'e' else k
from collections import Counter; print(len(x), Counter(kind.tolist()), 'from tags', tagged)
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(SRC, 'vake-trees.js')
open(out, 'w').write('\n"use strict";\n// One letter per tree of VakeDetail.canopy: d broadleaved, p pine, c cedar, y cypress.\n// Contains modified Copernicus Sentinel data 2025-2026. Tags (c) OpenStreetMap\n// contributors, ODbL. Built by tools/build_vake_trees.py.\nconst VakeTrees="' + ''.join(kind) + '";\n')
