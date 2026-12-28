"""Turn a side, front and rear photo of a car into the skin and outline used by
src/photo-cars.js.

  python tools/photo_cars.py cars.json photos/ src/photo-data.js

Each photo needs <name>.jpg and a foreground mask <name>_m.png in photos/.
cars.json holds, per car style: real sizes in metres, wheel hub pixels in the
side photo, the four corners of the front and rear faces, and window marks.
"""
import base64, io, json, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

SIDE = (1024, 344)
FACE = (512, 400)


def solve(dst, src):
    """Homography taking dst points to src points."""
    a = []
    for (x, y), (u, v) in zip(dst, src):
        a += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
    return np.linalg.solve(np.array(a, float), np.array(src, float).ravel())


def warp(im, size, dst, src, resample=Image.BICUBIC):
    return im.transform(size, Image.PERSPECTIVE, solve(dst, src), resample)


def paint_mask(rgb, ref, spread):
    """How much each pixel looks like the car's own enamel, 0..1."""
    a = rgb.astype(float) + 1
    lum = a.mean(-1, keepdims=True)
    r = np.array(ref, float) + 1
    d = np.linalg.norm(a / lum - r / r.mean(), axis=-1)
    m = np.clip(1.6 - d / spread, 0, 1) * np.clip((lum[..., 0] / r.mean() - .22) / .2, 0, 1)
    return ndimage.gaussian_filter(ndimage.median_filter(m, 5), .8)


def load(folder, name, flip=False):
    im = Image.open(f'{folder}/{name}.jpg').convert('RGB')
    m = Image.open(f'{folder}/{name}_m.png').convert('L')
    if flip:
        im, m = (i.transpose(Image.FLIP_LEFT_RIGHT) for i in (im, m))
    return im, m


def bleed(rgb, solid):
    """Fill everything outside the car with the nearest car colour."""
    i = ndimage.distance_transform_edt(~solid, return_distances=False, return_indices=True)
    return rgb[i[0], i[1]]


def car(q, folder):
    s = q['side']
    im, mask = load(folder, s['photo'], s.get('flip', False))
    (rx, ry), (fx, fy) = s['hubs']  # rear, front; the front points right
    wb = q['wheelbase']
    centre = 2.235  # middle of the wheelbase in the game's car space
    zr, zf = centre - wb / 2, centre + wb / 2
    ppm = (fx - rx) / wb
    # Straighten so both contact points sit on the road line.
    r = q['r']
    height = q['H'] + .06
    solid = np.asarray(mask) > 128
    lab, n = ndimage.label(solid)
    solid = lab == 1 + np.argmax(ndimage.sum(solid, lab, range(1, n + 1)))
    cols = np.where(solid[:int(min(ry, fy) + r * ppm)].any(0))[0]
    z0, z1 = zr - (rx - cols.min()) / ppm, zf + (cols.max() - fx) / ppm
    view = (z0 - .02, z1 + .02)
    W, Hp = SIDE
    ux = lambda z: (z - view[0]) / (view[1] - view[0]) * W
    uy = lambda y: Hp * (1 - y / height)
    vs = s.get('stretch', 1) * ppm
    dst = [(ux(zr), uy(r)), (ux(zf), uy(r)), (ux(zf), uy(r + 1)), (ux(zr), uy(r + 1))]
    src = [(rx, ry), (fx, fy), (fx + (fy - ry) / (fx - rx) * vs, fy - vs), (rx + (fy - ry) / (fx - rx) * vs, ry - vs)]
    flat = np.asarray(warp(im, SIDE, dst, src)).copy()
    m = np.asarray(warp(Image.fromarray(solid.astype('uint8') * 255), SIDE, dst, src, Image.BILINEAR)) > 128
    # Drop aerials and mirrors that stick out of the outline.
    m = ndimage.binary_opening(m, np.ones((9, 13)))
    top, bot = [], []
    zs = np.linspace(z0, z1, 97)
    for z in zs:
        c = int(np.clip(ux(z), 3, W - 4))
        ys = np.where(m[:, c - 2:c + 3].any(1))[0]
        if len(ys) < 3:
            top.append(np.nan); bot.append(np.nan); continue
        top.append((1 - ys.min() / Hp) * height); bot.append((1 - ys.max() / Hp) * height)
    for a in (top, bot):
        a[:] = np.interp(zs, zs[~np.isnan(a)], np.array(a)[~np.isnan(a)])
    top = ndimage.gaussian_filter1d(ndimage.median_filter(top, 3), .7)
    bot = ndimage.median_filter(bot, 7)
    bot = np.clip(bot, q.get('sill', .17), None)
    for z in (zr, zf):  # the sill carries on past the wheels
        bot[abs(zs - z) < q['arch'] + .06] = q.get('sill', .17)
    lo, hi = q.get('trim', [0, 0])
    ref = np.median(np.asarray(im)[tuple(slice(p - 6, p + 7) for p in reversed(s['paint']))].reshape(-1, 3), 0)
    spread = q.get('spread', .16)
    atlas = np.zeros((1024, 1024, 3), 'uint8'); enamel = np.zeros((1024, 1024))
    side = bleed(flat, ndimage.binary_erosion(m, iterations=3))
    atlas[:Hp] = side; enamel[:Hp] = paint_mask(side, ref, spread)
    faces = {}
    for name, x in (('front', 0), ('rear', 512)):
        f = q[name]
        im2, _ = load(folder, f['photo'])
        w, h = FACE
        y0, y1 = f['span']
        # corners: top left, top right, bottom right, bottom left, at body heights f['at']
        a, b = f['at']; k = f.get('inset', 1)
        px = lambda t: (.5 + t * .5 * k) * w
        py = lambda y: h * (1 - (y - y0) / (y1 - y0))
        d = [(px(-1), py(b)), (px(1), py(b)), (px(1), py(a)), (px(-1), py(a))]
        out = np.asarray(warp(im2, FACE, d, f['quad']))
        ref2 = np.median(np.asarray(im2)[tuple(slice(p - 5, p + 6) for p in reversed(f['paint']))].reshape(-1, 3), 0)
        # Match this photo's exposure to the side photo.
        gain = np.clip(ref / np.maximum(ref2, 1), .5, 2)
        e = paint_mask(out, ref2, spread)
        out = np.clip(out * (1 + (gain - 1) * np.maximum(e, .5)[..., None]), 0, 255)
        atlas[Hp + 8:Hp + 8 + h, x:x + w] = out; enamel[Hp + 8:Hp + 8 + h, x:x + w] = e
        faces[name] = [y0, y1, q['W'] / 2]
    # Wheel face and a plain paint swatch.
    wx, wy = s['hubs'][1]; rr = int(r * ppm * .76)
    wh = im.crop((int(wx) - rr, int(wy) - rr, int(wx) + rr, int(wy) + rr)).resize((224, 224), Image.LANCZOS)
    atlas[780:1004, 0:224] = np.asarray(wh)
    atlas[780:1004, 260:484] = ref; enamel[780:1004, 260:484] = 1
    alpha = (255 * (1 - .5 * enamel)).round().astype('uint8')
    out = Image.fromarray(np.dstack([atlas, alpha]), 'RGBA')
    b = io.BytesIO(); out.save(b, 'WEBP', quality=82, method=6, exact=True)
    n = lambda *v: [round(i / 1024, 5) for i in v]
    lin = ((ref / 255) ** 2.2) @ [.2126, .7152, .0722]
    return {
        'z0': round(z0, 3), 'z1': round(z1, 3), 'W': q['W'] / 2, 'r': r, 'arch': q['arch'], 'hubs': [round(zr, 3), round(zf, 3)],
        'belt': q['belt'], 'lean': q['lean'], 'bow': q['bow'], 'mid': round((z0 + z1) / 2, 3), 'view': [round(view[0], 3), round(view[1], 3), height],
        'top': [round(v * 1000) for v in top], 'bottom': [round(v * 1000) for v in bot],
        'rearTop': q['rear']['until'], 'frontTop': q['front']['until'], 'glass': q['glass'], **faces, 'headBand': q['front']['lamps'], 'tone': float(max(lin, .02)),
        'uv': {'side': n(0, 0, W, Hp), 'front': n(0, Hp + 8, 512, FACE[1]), 'rear': n(512, Hp + 8, 512, FACE[1]), 'wheel': n(0, 780, 224, 224), 'swatch': n(372, 892)},
        'skin': 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()}, out


if __name__ == '__main__':
    spec, folder, target = sys.argv[1:4]
    done = {}
    for style, q in json.load(open(spec)).items():
        done[style], im = car(q, folder)
        im.convert('RGB').save(f'{folder}/skin_{style}.png')
        print(style, q['name'], len(done[style]['skin']) // 1024, 'KB', 'length', round(done[style]['z1'] - done[style]['z0'], 2), 'height', max(done[style]['top']))
    open(target, 'w').write('\n"use strict";\n// Written by tools/photo_cars.py. Photo credits are in CREDITS.md.\nconst photoCars=' + json.dumps(done, separators=(',', ':')) + ';\n')
