"""Real roof colours for every mapped building, from Sentinel-2 pictures.

usage: python tools/build_vake_roofs.py [out.js]
Reads the public Sentinel-2 L2A archive (Copernicus, 10 m per pixel), takes the
median of the clear passes of summer 2026 and stores one letter per building:
the roof material in the order of VakeMap.blocks followed by VakeExtra.blocks.
Needs numpy, rasterio, shapely and node.
"""
import os, sys, json, math, subprocess, numpy as np, concurrent.futures as cf
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_TIMEOUT='25', GDAL_HTTP_MAX_RETRY='3')
import rasterio
from rasterio.warp import transform
from rasterio.windows import from_bounds
from shapely.geometry import Polygon
from shapely import contains_xy
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(HERE, '..', 'src')
KX, KZ = math.cos(math.radians(41.71)) * 111320, 111132
ROOT = '/vsicurl/https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/38/T/MM/2026/%d/%s_L2A/%s.tif'
PASSES = [(8, 'S2C_38TMM_20260823_0'), (8, 'S2B_38TMM_20260821_0'), (9, 'S2A_38TMM_20260914_0'), (9, 'S2A_38TMM_20260924_0'), (8, 'S2B_38TMM_20260818_0')]
BANDS = ['B02', 'B03', 'B04', 'B08']
js = "const fs=require('fs'),vm=require('vm'),c={};vm.createContext(c);for(const f of ['vake-map','vake-extra'])vm.runInContext(fs.readFileSync(process.argv[1]+'/'+f+'.js','utf8').replace(/^(const|let) /gm,'var '),c);process.stdout.write(JSON.stringify([...c.VakeMap.blocks,...c.VakeExtra.blocks]))"
blocks = json.loads(subprocess.run(['node', '-e', js, SRC], capture_output=True, check=True).stdout)
pts = np.concatenate([np.array(b[1:], float).reshape(-1, 2) for b in blocks])
lo, hi = pts.min(0) - 60, pts.max(0) + 60
geo = lambda x, z: (44.76 + np.asarray(x) / KX, 41.71 + np.asarray(z) / KZ)

def read(job):
    month, scene, band = job
    try:
        with rasterio.open(ROOT % (month, scene, band)) as r:
            lon, lat = geo([lo[0], hi[0], lo[0], hi[0]], [lo[1], lo[1], hi[1], hi[1]])
            x, y = transform('EPSG:4326', r.crs, list(lon), list(lat))
            w = from_bounds(min(x), min(y), max(x), max(y), r.transform).round_offsets().round_lengths()
            return r.read(1, window=w).astype(float), r.window_transform(w), r.crs
    except Exception as e:
        print(scene, band, repr(e)[:90]); return None

with cf.ThreadPoolExecutor(12) as ex:
    got = list(ex.map(read, [(m, s, b) for m, s in PASSES for b in BANDS]))
cube = [np.stack([g[0] for g in got[i:i + 4]]) for i in range(0, len(got), 4) if all(g is not None for g in got[i:i + 4])]
ok = [q for q in cube if np.median(q[0][q[0] > 0]) < 1900 and (q[0] > 0).mean() > .97]
print('passes', len(cube), 'clear', len(ok), [round(float(np.median(q[0]))) for q in cube])
B, G, R, N = np.median(np.stack(ok), 0); _, T, crs = next(g for g in got if g)
base = [np.percentile(q, .5) for q in (B, G, R)]          # haze and the 1000 offset
B, G, R = B - base[0], G - base[1], R - base[2]; N = N - base[2]
inv = ~T; stats = []
for b in blocks:
    P = np.array(b[1:], float).reshape(-1, 2); poly = Polygon(P)
    if not poly.is_valid: poly = poly.buffer(0)
    a, c, d, e = poly.bounds
    gx, gz = np.meshgrid(np.arange(a + .75, d, 1.5), np.arange(c + .75, e, 1.5)); gx, gz = gx.ravel(), gz.ravel()
    inside = contains_xy(poly.buffer(-2.5) if poly.area > 220 else poly, gx, gz) if gx.size else np.zeros(0, bool)
    if inside.any(): gx, gz = gx[inside], gz[inside]
    else: gx, gz = np.array([poly.centroid.x if not poly.is_empty else P[0, 0]]), np.array([poly.centroid.y if not poly.is_empty else P[0, 1]])
    lon, lat = geo(gx, gz); X, Y = transform('EPSG:4326', crs, list(lon), list(lat))
    u, v = inv * (np.array(X), np.array(Y)); i, j = np.clip(v.astype(int), 0, B.shape[0] - 1), np.clip(u.astype(int), 0, B.shape[1] - 1)
    ndvi = (N[i, j] - R[i, j]) / np.maximum(1, N[i, j] + R[i, j]); keep = ndvi <= np.quantile(ndvi, .5)
    stats.append([np.mean(q[i, j][keep]) for q in (R, G, B)] + [float(np.mean(ndvi[keep])), poly.area])
s = np.array(stats); r, g, b, nd, area = s.T; lum = (r + g + b) / 3; red = r / np.maximum(1, b); blue = b / np.maximum(1, r); green = g / np.maximum(1, (r + b) / 2)
print('lum', np.percentile(lum, [5, 25, 50, 75, 95]).round(), 'red', np.percentile(red, [5, 25, 50, 75, 90, 97]).round(2), 'blue', np.percentile(blue, [50, 90, 98]).round(2), 'green', np.percentile(green, [50, 90, 98]).round(2))
if len(sys.argv) > 2: np.save(sys.argv[2], s)
# t red tile, o dark red metal, s dark grey, c light grey, m bright metal, b blue, g green, n tan
def kind(r, g, b, nd, lum, red, blue, green):
    if nd > .42: return '-'                                 # hidden under trees: keep the guess
    if blue > 1.12: return 'b'
    if red > 1.62: return 't' if lum > 900 else 'o'
    if green > 1.17 and nd < .2: return 'g'
    if lum > 1750: return 'm'
    if red > 1.44: return 'n' if lum > 1150 else 'o'
    return 'c' if lum > 1050 else 's'
out = ''.join(kind(*q) for q in zip(r, g, b, nd, lum, red, blue, green))
from collections import Counter; print(Counter(out))
if len(sys.argv) > 1 and sys.argv[1] != '-':
    open(sys.argv[1], 'w').write('\n"use strict";\n// Roof material per building, in the order of VakeMap.blocks and VakeExtra.blocks.\n// Contains modified Copernicus Sentinel data 2026. Built by tools/build_vake_roofs.py.\nconst VakeRoofs="' + out + '";\n')
