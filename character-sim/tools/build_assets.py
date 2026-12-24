#!/usr/bin/env python3
"""Baut public/assets aus den CC0-Daten von MakeHuman/MPFB2.

  python3 tools/build_assets.py --mpfb <anny/data> --mh <makehuman/data> --out public/assets

--mpfb  Ordner `anny/data` aus dem PyPI-Paket `anny` (Basemesh, Targets, Rig, ARKit-Units)
--mh    Ordner `usr/share/makehuman/data` aus dem Ubuntu-Paket `makehuman-data` 1.1.1
        (2K-Haut, Haare, Kleidung, Augen)

Bewusst NICHT exportiert: Baby-/Kinder-Targets, Genital-Geometrie und -Targets.
Entsprechende Details werden außerdem aus den Hauttexturen entfernt.
"""
import argparse, gzip, json, re
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from scipy.spatial import cKDTree

ap = argparse.ArgumentParser()
ap.add_argument('--mpfb', required=True); ap.add_argument('--mh', required=True); ap.add_argument('--out', required=True)
ap.add_argument('--no-textures', action='store_true')
A = ap.parse_args()
SRC, MH, OUT = Path(A.mpfb), Path(A.mh), Path(A.out)
MP = SRC / 'mpfb2'
(OUT / 'tex').mkdir(parents=True, exist_ok=True)
NV = 19158

# ---------------------------------------------------------------- binary pack
blob = bytearray(); manifest = {'arrays': {}, 'targets': {}, 'bones': [], 'proxies': {}}
def put(name, arr):
    while len(blob) % 4: blob.append(0)
    manifest['arrays'][name] = [str(arr.dtype), len(blob), int(arr.size)]
    blob.extend(arr.tobytes())

# ------------------------------------------------------------------- basemesh
V, VT, faces, cur = [], [], {}, None
for l in open(MP / '3dobjs/base.obj'):
    p = l.split()
    if not p: continue
    if p[0] == 'v': V.append([float(x) for x in p[1:4]])
    elif p[0] == 'vt': VT.append([float(x) for x in p[1:3]])
    elif p[0] == 'g': cur = p[1]
    elif p[0] == 'f': faces.setdefault(cur, []).append([[int(i) - 1 for i in c.split('/')[:2]] for c in p[1:5]])
V = np.array(V, np.float32); VT = np.array(VT, np.float32)
F = {k: np.array(v) for k, v in faces.items()}          # (n,4,2)

def split_uv(quads_v, quads_t, uv):
    """(v,vt)-Paare zu Render-Vertices zusammenfassen; gibt remap, uv, tris zurück."""
    key = quads_v.astype(np.int64) * 1000000 + quads_t
    u, inv = np.unique(key.ravel(), return_inverse=True)
    q = inv.reshape(quads_v.shape)
    tris = []
    for a, b, c, d in q:
        tris.append((a, b, c))
        if d != a and d != c: tris.append((a, c, d))
    return (u // 1000000).astype(np.uint16), uv[(u % 1000000).astype(int)].astype(np.float32), np.array(tris, np.uint16)

bodyF = F['body']

# ------------------------------------------------------------------------ rig
rig = json.load(open(MP / 'rigs/standard/rig.game_engine_with_breast.json'))
W = json.load(open(MP / 'rigs/standard/weights.game_engine_with_breast.json'))['weights']
groups = json.load(open(MP / 'mesh_metadata/basemesh_vertex_groups.json'))
def cube(n):
    ids = []
    for a, b in groups[n]: ids += range(a, b + 1)
    return ids
order, seen = [], set()
def visit(b):
    if b in seen: return
    if rig[b]['parent']: visit(rig[b]['parent'])
    seen.add(b); order.append(b)
for b in rig: visit(b)

def read_target(path):
    op = gzip.open if str(path).endswith('.gz') else open
    d = np.zeros((NV, 3), np.float32)
    with op(path, 'rt') as f:
        for l in f:
            if l[0] == '#' or not l.strip(): continue
            p = l.split(); i = int(p[0])
            if i < NV: d[i] = [float(x) for x in p[1:4]]
    return d
T = MP / 'targets'
# Brustwarzen aus der Geometrie entfernen: Region wird glatt aus ihrem Rand interpoliert. Der Operator ist linear
# und wird auf Basemesh UND alle Targets angewandt, damit das für jede Körperform gilt.
_e = np.concatenate([bodyF[:, [a, b], 0] for a, b in ((0, 1), (1, 2), (2, 3), (3, 0))]); _e = np.unique(np.sort(_e, 1), axis=0)
_nb = [[] for _ in range(13380)]
for a, b in _e: _nb[a].append(b); _nb[b].append(a)
_m = sum(np.abs(read_target(T / f'breast/nipple-{n}.target.gz')).max(1) for n in ('size-incr', 'point-incr'))[:13380]
_core = set(np.nonzero(_m > 1e-4)[0].tolist())
for _ in range(4): _core |= {j for i in list(_core) for j in _nb[i]}
_R = np.array(sorted(_core)); _ri = {v: i for i, v in enumerate(_R)}; _cols = np.array(sorted({j for i in _R for j in _nb[i]} | {k for i in _R for j in _nb[i] for k in _nb[j]} | _core))
_in = np.array([c in _ri for c in _cols]); _ctl = _cols[~_in]
def _tps(P, C, reg=1e-3):                                                                   # Dünnplatten-Spline als Matrix
    k = lambda a, b: (lambda r: np.where(r > 0, r ** 2 * np.log(np.maximum(r, 1e-9)), 0))(np.linalg.norm(a[:, None] - b[None], axis=2))
    n = len(C); K = np.zeros((n + 3, n + 3)); K[:n, :n] = k(C, C) + reg * np.eye(n); K[:n, n] = K[n, :n] = 1; K[:n, n + 1:] = C; K[n + 1:, :n] = C.T
    return (np.hstack([k(P, C), np.ones((len(P), 1)), P]) @ np.linalg.inv(K))[:, :n]
_OP = np.zeros((len(_R), len(_ctl)))
for _s in (1, -1):                                                                          # links/rechts getrennt
    r_, c_ = V[_R, 0] * _s > 0, V[_ctl, 0] * _s > 0; _OP[np.ix_(r_, c_)] = _tps(V[_R[r_]][:, :2], V[_ctl[c_]][:, :2])
def clean(d): d = d.copy(); d[_R] = _OP @ d[_ctl]; return d
print('geglättete Region', len(_R), 'Vertices')
V = clean(V).astype(np.float32); put('base', V)

# zusätzliche Weichkörper-Bones für Sekundärbewegung
def soft(delta, cond, peak):
    m = np.linalg.norm(delta, axis=1) * cond
    m = np.clip(m / np.percentile(m[m > 0], 92), 0, 1)
    return m ** 1.5 * peak
belly = soft(read_target(T / 'stomach/stomach-pregnant-incr.target.gz'), (V[:, 2] > 0.1), .75)
glute = read_target(T / 'buttocks/buttocks-volume-incr.target.gz')
gl = soft(glute, (V[:, 0] > 0) & (V[:, 2] < 0.3), .6); gr = soft(glute, (V[:, 0] <= 0) & (V[:, 2] < 0.3), .6)
ix = {b: i for i, b in enumerate(order)}
wm = np.zeros((NV, len(order) + 3), np.float32)
for b, lst in W.items():
    for i, w in lst: wm[i, ix[b]] = w
for k, extra in enumerate([belly, gl, gr]):
    extra = extra * (1 - np.clip(wm[:, len(order):].sum(1), 0, 1))
    wm[:, :len(order)] *= (1 - extra)[:, None]; wm[:, len(order) + k] = extra
wm /= np.maximum(wm.sum(1, keepdims=True), 1e-6)

def bone(name, parent, verts): manifest['bones'].append({'name': name, 'parent': parent, 'verts': verts})
for b in order:
    h = rig[b]['head']
    if b.startswith('breast'):
        # Pivot in die Brustwand legen statt in die Wirbelsäule
        ws = wm[:, ix[b]]; ids = np.argsort(-ws)[:40]
        bone(b, rig[b]['parent'], [int(i) for i in ids]); continue
    bone(b, rig[b]['parent'] or None, h['vertex_indices'] if h['strategy'] == 'MEAN' else cube(h['cube_name']))
bone('belly', 'spine_01', [int(i) for i in np.argsort(-belly)[:40]])
bone('glute_l', 'pelvis', [int(i) for i in np.argsort(-gl)[:40]])
bone('glute_r', 'pelvis', [int(i) for i in np.argsort(-gr)[:40]])

def top4(w):
    idx = np.argsort(-w, axis=1)[:, :4]
    val = np.take_along_axis(w, idx, 1); val /= np.maximum(val.sum(1, keepdims=True), 1e-6)
    return idx.astype(np.uint8), val.astype(np.float32)
si, sw = top4(wm); put('skinIndex', si); put('skinWeight', sw)

# ---------------------------------------------------------------------- body
rm, uv, tri = split_uv(bodyF[:, :, 0], bodyF[:, :, 1], VT)
put('body.map', rm); put('body.uv', uv); put('body.tri', tri)
# geschlossene Dreiecksliste auf Original-Vertices: Normalen + Volumenberechnung
q = bodyF[:, :, 0]; put('body.rawTri', np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]).astype(np.uint16))

# ------------------------------------------------------------------- targets
def add_target(name, d):
    d = clean(d)
    m = np.abs(d).max(1) > 4e-4
    if not m.any(): return
    ids = np.nonzero(m)[0].astype(np.uint16); v = d[m]
    s = float(np.abs(v).max()) / 32767
    put('t.i.' + name, ids); put('t.d.' + name, np.round(v / s).astype(np.int16))
    manifest['targets'][name] = s

for f in sorted((T / 'macrodetails').glob('*female*.gz')):
    n = f.name[:-10]
    if 'baby' in n or 'child' in n: continue
    add_target('macro/' + n, read_target(f))
for f in sorted((T / 'macrodetails/height').glob('female-young-averagemuscle-averageweight-*.gz')):
    add_target('macro/' + f.name[:-10].split('-')[-1], read_target(f))
for f in sorted((T / 'macrodetails/proportions').glob('female-young-averagemuscle-averageweight-*.gz')):
    add_target('macro/' + f.name[:-10].split('-')[-1], read_target(f))
for age in ('young', 'old'):
    for f in sorted((T / 'breast').glob(f'female-{age}-averagemuscle-averageweight-*.gz')):
        n = f.name[:-10].split('-'); add_target(f'breast/{age}-{n[-2]}-{n[-1]}', read_target(f))
for cat in 'arms breast buttocks cheek chin ears eyebrows eyes feet forehead hands head hip legs mouth neck nose pelvis stomach torso'.split():
    names = {f.name[:-10] for f in (T / cat).glob('*.gz')}
    for n in sorted(names):
        if n.startswith(('r-', 'female', 'nipple')) or 'bulge' in n: continue
        if cat in ('torso', 'head', 'hip', 'neck', 'feet', 'hands') and '-trans-' in n: continue
        d = read_target(T / cat / f'{n}.target.gz')
        if n.startswith('l-'): d += read_target(T / cat / f'r-{n[2:]}.target.gz'); n = n[2:]
        add_target(f'{cat}/{n}', d)
for f in sorted((SRC / 'faceunits01/targets/faceunits').glob('*.target')):
    add_target('face/' + f.name[:-7], read_target(f))

# --- eigene Fett-Morphs: geglättete Normalen × Zonenmasken. Wachsen linear und bleiben auch bei Extremgewicht rund.
import scipy.sparse as sp
NB = 13380; bq = bodyF[:, :, 0]
e = np.concatenate([bq[:, [0, 1]], bq[:, [1, 2]], bq[:, [2, 3]], bq[:, [3, 0]]]); e = np.concatenate([e, e[:, ::-1]])
Adj = sp.csr_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (NB, NB)); Adj.data[:] = 1
Lap = sp.diags(1 / np.maximum(np.asarray(Adj.sum(1)).ravel(), 1)) @ Adj
def smooth(a, n):
    for _ in range(n): a = .4 * a + .6 * (Lap @ a)
    return a
B = V[:NB]; nrm = np.zeros((NB, 3))
for tri_ in (bq[:, [0, 1, 2]], bq[:, [0, 2, 3]]):
    cr = np.cross(B[tri_[:, 1]] - B[tri_[:, 0]], B[tri_[:, 2]] - B[tri_[:, 0]])
    for k in range(3): np.add.at(nrm, tri_[:, k], cr)
nrm /= np.maximum(np.linalg.norm(nrm, axis=1, keepdims=True), 1e-9); nrm = smooth(nrm, 60); nrm /= np.maximum(np.linalg.norm(nrm, axis=1, keepdims=True), 1e-9)
jv = lambda n: V[cube(n)].mean(0)
hY, kY, aY, nY, S_, E_, H_ = jv('joint-l-upper-leg')[1], jv('joint-l-knee')[1], jv('joint-l-ankle')[1], jv('joint-neck')[1], jv('joint-l-shoulder'), jv('joint-l-elbow'), jv('joint-l-hand')
bx, by, bz = np.abs(B[:, 0]), B[:, 1], B[:, 2]; bm = np.stack([bx, by, bz], 1)
AW = sum(wm[:NB, i] for b, i in ix.items() if re.match('upperarm|lowerarm|hand|index|middle|ring|pinky|thumb', b)); HW = 1 - (AW > .5)
hand_ = np.clip(1 - sum(wm[:NB, i] for b, i in ix.items() if re.match('hand|index|middle|ring|pinky|thumb', b)), 0, 1)
g_ = lambda y, c, up, dn: np.exp(-((y - c) / np.where(y > c, up, dn)) ** 2)
fr = np.clip(bz / 1.1, -1, 1); st = lambda a, b, v: np.clip((v - a) / (b - a), 0, 1)
ua_ = ((bm - S_) @ (E_ - S_)) / ((E_ - S_) @ (E_ - S_)); la_ = ((bm - E_) @ (H_ - E_)) / ((H_ - E_) @ (H_ - E_))
masks = {
    'belly': HW * g_(by, hY + 1.25, 1.9, 1.35) * (.62 + .5 * fr),
    'torso': HW * g_(by, hY + 3.4, 1.7, 2.0) * (.75 - .15 * fr),
    'hips': HW * g_(by, hY + .1, 1.5, 1.7) * np.clip(.35 + .4 * st(.5, 1.6, bx) - .25 * fr, 0, 1),
    'butt': HW * g_(by, hY - .25, 1.1, 1.25) * st(.05, .7, -bz) * st(-.1, .5, bx),
    'legs': HW * np.where(by > kY, .28 + .5 * st(kY, hY - .6, by), .28 * st(aY + .2, aY + 2.2, by) + .02) * st(hY + .9, hY - .8, by),
    'arms': AW * hand_ * np.where(la_ > 0, .34 * (1 - st(.25, 1., la_)) + .03, .34 + .3 * g_(np.clip(ua_, 0, 1), .45, .4, .5)),
    'neck': g_(by, nY + .35, .55, .7) * .45 * (bx < 1.4),
}
near_b, kk = cKDTree(B).query(V[NB:], k=4)
for n_, m_ in masks.items():
    m_ = smooth(np.clip(m_, 0, None), 14)[:, None]; dv = nrm.copy(); dv[:, 1] *= .35
    if n_ == 'belly': dv[:, 1] -= .3 * np.clip(fr, 0, 1)                                 # Schwerkraft
    if n_ == 'legs': dv[:, 0] *= np.where(np.sign(dv[:, 0]) == np.sign(B[:, 0]), 1.15, .35)  # innen wenig, außen mehr
    d = np.zeros((NV, 3), np.float32); d[:NB] = smooth(dv * m_, 6)
    w4 = 1 / np.maximum(near_b, .02) ** 2; w4 /= w4.sum(1, keepdims=True); fol = (d[:NB][kk] * w4[..., None]).sum(1)
    fol[(V[NB:, 1] > nY + .8)] = 0                                                       # Augen, Zähne, Haaransatz unverändert
    d[NB:] = fol; add_target('fat/' + n_, d)
print(len(manifest['targets']), 'targets,', len(blob) // 1024, 'KB')

# ------------------------------------------------------------------- proxies
def parse_mhclo(p):
    scale, ref, wt, off, dele, mode = [None] * 3, [], [], [], [], None
    for l in open(p):
        s = l.split()
        if not s or l[0] == '#': continue
        if s[0] in ('x_scale', 'y_scale', 'z_scale'): scale['xyz'.index(s[0][0])] = [int(s[1]), int(s[2]), float(s[3])]; continue
        if s[0] == 'verts': mode = 'v'; continue
        if s[0] == 'delete_verts': mode = 'd'; continue
        if not re.match(r'^-?[\d.]+$', s[0]) and s[0] != '-': continue
        if mode == 'v':
            if len(s) == 1: i = int(s[0]); ref.append([i, i, i]); wt.append([1, 0, 0]); off.append([0, 0, 0])
            else: ref.append([int(x) for x in s[:3]]); wt.append([float(x) for x in s[3:6]]); off.append([float(x) for x in s[6:9]])
        elif mode == 'd':
            t = ' '.join(s).replace(' - ', '-').split()
            for r in t:
                a = r.split('-'); dele += range(int(a[0]), int(a[-1]) + 1)
    return scale, np.array(ref), np.array(wt, np.float32), np.array(off, np.float32), dele

def add_proxy(name, scale, ref, wt, off, quads, tq, uvs, dele, **meta):
    rm, uv, tri = split_uv(quads, tq, uvs)
    raw = np.concatenate([quads[:, [0, 1, 2]], quads[:, [0, 2, 3]]])
    raw = raw[(raw[:, 0] != raw[:, 1]) & (raw[:, 1] != raw[:, 2]) & (raw[:, 0] != raw[:, 2])]
    w = sum(wm[ref[:, k]] * wt[:, k:k + 1] for k in range(3)); w = np.clip(w, 0, None)
    pi, pw = top4(w)
    P = f'p.{name}.'
    put(P + 'ref', ref.astype(np.uint16)); put(P + 'wt', wt); put(P + 'off', off)
    put(P + 'si', pi); put(P + 'sw', pw)
    put(P + 'map', rm); put(P + 'uv', uv); put(P + 'tri', tri); put(P + 'rawTri', raw.astype(np.uint16))
    if len(dele): put(P + 'del', np.array(sorted(set(dele)), np.uint16))
    manifest['proxies'][name] = {'scale': scale, 'hides': bool(len(dele)), **meta}

def mh_proxy(name, folder, **meta):
    clo = next(folder.glob('*.mhclo')); z = np.load(next(folder.glob('*.npz')))
    s, r, w, o, d = parse_mhclo(clo)
    fv, ft = z['fvert'].astype(int), z['fuvs'].astype(int)
    assert len(r) == len(z['coord']), (name, len(r), len(z['coord']))
    add_proxy(name, s, r, w, o, fv, ft, z['texco'], d, **meta)

for n in ['female_casualsuit01', 'female_casualsuit02', 'female_elegantsuit01', 'female_sportsuit01', 'shoes02', 'shoes03', 'shoes05', 'shoes06']:
    mh_proxy(n, MH / 'clothes' / n, kind='cloth')
HAIR = 'afro01 bob01 bob02 braid01 long01 ponytail01 short01 short02 short03 short04'.split()
for n in HAIR: mh_proxy(n, MH / 'hair' / n, kind='hair')
BROWS = [f'eyebrow{i:03d}' for i in range(1, 13)]
for n in BROWS: mh_proxy(n, MH / 'eyebrows' / n, kind='brow')
for n in ('eyelashes01', 'eyelashes02', 'eyelashes03', 'eyelashes04'): mh_proxy(n, MH / 'eyelashes' / n, kind='lash')
mh_proxy('eyes', MH / 'eyes/high-poly', kind='eye'); mh_proxy('teeth', MH / 'teeth/teeth_base', kind='teeth'); mh_proxy('tongue', MH / 'tongue/tongue01', kind='tongue')

# --- eigene Kleidung aus den Hilfsgeometrien (liegt per Konstruktion auf JEDER Körperform)
tights, skirt = F['helper-tights'], F['helper-skirt']
bi = {b['name']: i for i, b in enumerate(manifest['bones'])}
arm = sum(wm[:, bi[b + s]] for b in ('upperarm', 'lowerarm', 'hand') for s in ('_l', '_r'))
J = lambda n: V[cube(n)].mean(0)
waist, knee, ankle, neck = J('joint-spine-3')[1], J('joint-l-knee')[1], J('joint-l-ankle')[1], J('joint-neck')
sh, el, ha = J('joint-l-shoulder'), J('joint-l-elbow'), J('joint-l-hand')
ax = np.abs(V[:, 0]); mir = np.stack([ax, V[:, 1], V[:, 2]], 1)
def along(a, b): d = b - a; return ((mir - a) @ d) / (d @ d)
hipY = J('joint-l-upper-leg')[1]
arm_t = np.where(along(sh, el) < 1, along(sh, el), 1 + np.maximum(0, along(el, ha)))       # 0 Schulter, 1 Ellbogen, 2 Handgelenk
x, y, z = ax, V[:, 1], V[:, 2]
def fields(quads, neck=False, sleeve=None, top=None, bottom=None):
    """Schnittfelder pro Vertex: im Shader wird bei <0 pixelgenau abgeschnitten (saubere Säume)."""
    f = np.full((NV, 3), 1., np.float32)
    if neck:
        yc = J('joint-neck')[1] + .15; ry = .8 + ((1.1 if neck is True else neck) - .8) * np.clip((z + .1) / .7, 0, 1)
        f[:, 0] = np.hypot(x / .92, np.minimum(y - yc, 0) / ry) - 1
    if sleeve is not None: w_ = arm_soft; f[:, 1] = np.clip(sleeve - (arm_t * w_ - (1 - w_) * .8), -3, 1)
    hem = np.full(NV, 9., np.float32)
    if top is not None: hem = np.minimum(hem, top - y)
    if bottom is not None: hem = np.minimum(hem, y - bottom)
    f[:, 2] = np.clip(hem, -3, 3)
    if top is not None and sleeve is None: f[arm > .3, 1] = -1                             # Hosen: keine Arme
    return f
arm_all = sum(wm[:, i] for b_, i in ix.items() if re.match('upperarm|lowerarm|hand|index|middle|ring|pinky|thumb', b_))
def covered(f, margin=(.45, .4, .9)):
    return np.nonzero((f[:13380] > np.array(margin)).all(1))[0].tolist()
def garment(name, quads, inflate, f, relax, dele, **meta):
    keep = np.array([(f[qq] > 0).any(0).all() for qq in quads[:, :, 0]]); quads = quads[keep]
    used = np.unique(quads[:, :, 0]); re_ = np.full(NV, -1); re_[used] = np.arange(len(used))
    ref = np.repeat(used[:, None], 3, 1); wt = np.tile([1., 0, 0], (len(used), 1)).astype(np.float32)
    add_proxy(name, [None] * 3, ref, wt, np.zeros((len(used), 3), np.float32), re_[quads[:, :, 0]], quads[:, :, 1], VT, dele, kind='cloth', proc=True, inflate=inflate, relax=relax, **meta)
    put(f'p.{name}.cut', f[used].astype(np.float32)); put(f'p.{name}.base', V[used].astype(np.float32))
arm = arm_all; arm_soft = arm.copy(); arm_soft[:13380] = np.clip(smooth(arm[:13380, None], 6)[:, 0] * 1.1, 0, 1); W_ = hipY + 1.1
def cloth(name, infl, relax, **k):
    f = fields(bodyF, **k); n_ = k.get('neck')
    garment(name, bodyF, infl, f, relax, covered(f), neck=[.92, 1.1 if n_ is True else n_, float(neck[1]) + .15] if n_ else None)
cloth('leggings', .13, 4, top=W_, bottom=ankle + .35)
cloth('shorts', .13, 12, top=W_, bottom=hipY - 1.9)
cloth('tshirt', .23, 40, neck=True, sleeve=.62, bottom=hipY - .2)
cloth('longsleeve', .22, 36, neck=.95, sleeve=1.9, bottom=hipY - .2)
cloth('tanktop', .21, 40, neck=1.5, sleeve=-.12, bottom=hipY - .2)
for nm, ymin in (('skirt', knee + .2), ('longskirt', ankle + 1.0)):
    garment(nm, skirt, .1, fields(skirt, bottom=ymin), 0, covered(fields(bodyF, top=W_, bottom=max(ymin + .8, knee))))
for n in ('leggings', 'shorts', 'tshirt', 'longsleeve', 'tanktop', 'skirt', 'longskirt'): print(n, manifest['arrays'][f'p.{n}.tri'][2] // 3, 'tris; verdeckt', manifest['arrays'][f'p.{n}.del'][2])

(OUT / 'human.bin').write_bytes(blob); json.dump(manifest, open(OUT / 'human.json', 'w'), separators=(',', ':'))
print('human.bin', len(blob) // 1024, 'KB')

# ------------------------------------------------------------------ texturen
if not A.no_textures:
    X = OUT / 'tex'
    def save(im, name, size, q=88): im.resize((size, size), Image.LANCZOS).save(X / f'{name}.webp', quality=q, method=6)
    mk = lambda n: np.asarray(Image.open(MP / f'textures/mpfb_{n}.jpg').convert('L').resize((2048, 2048)), np.float32) / 255
    private = ndi.binary_dilation((mk('aureolae') > .02) | (mk('genitals') > .02) | (mk('crotch') > .25), iterations=14)
    soft_m = ndi.gaussian_filter(private.astype(np.float32), 6)[..., None]
    def inpaint(a):
        v = (~private).astype(np.float32); s = 40
        den = ndi.gaussian_filter(v, s) + 1e-4
        fill = np.stack([ndi.gaussian_filter(a[..., k] * v, s) / den for k in range(3)], -1)
        return a * (1 - np.clip(soft_m * 1.6, 0, 1)) + fill * np.clip(soft_m * 1.6, 0, 1)
    def normal_from_height(h, k):
        gx, gy = np.gradient(h, axis=1) * k, np.gradient(h, axis=0) * k
        n = np.stack([-gx, gy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
        return Image.fromarray(((n * .5 + .5) * 255).astype(np.uint8))
    for tag, fn in {'light_young': 'young_lightskinned_female_diffuse', 'light_mid': 'middleage_lightskinned_female_diffuse', 'light_old': 'old_lightskinned_female_diffuse2',
                    'dark_young': 'young_darkskinned_female_diffuse', 'dark_mid': 'middleage_darkskinned_female_diffuse', 'dark_old': 'old_darkskinned_female_diffuse'}.items():
        a = inpaint(np.asarray(Image.open(MH / f'skins/textures/{fn}.png').convert('RGB'), np.float32))
        # fleckige Rötungen an Rumpf und Beinen beruhigen (Gesicht, Hände, Füße bleiben)
        lm = a @ np.array([.3, .59, .11], np.float32) + 1; chroma = a / lm[..., None]; yy, xx = np.mgrid[0:2048, 0:2048] / 2048
        zone = ndi.gaussian_filter(((xx < .63) & (yy < .84) & (xx + yy * .0 > .0) & ~((xx < .16) & (yy > .34) & (yy < .47))).astype(np.float32), 12)[..., None]
        avg = np.stack([ndi.gaussian_filter(chroma[..., k], 150) for k in range(3)], -1); a = lm[..., None] * (chroma * (1 - .75 * zone) + avg * .75 * zone)
        save(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), 'skin_' + tag, 2048, 90)
        if tag.startswith('light') and 'mid' not in tag:
            lum = a @ np.array([.3, .59, .11], np.float32)
            h = np.clip(lum - ndi.gaussian_filter(lum, 9), -22, 22)
            save(normal_from_height(ndi.gaussian_filter(h, .7), .085), 'skin_normal_' + tag[6:], 2048, 86)
    # Make-up-/Zonenmasken: R Lippen, G Augenlider, B Nägel, (A) Gesicht
    m = np.stack([ndi.gaussian_filter(mk('lips'), 1.5), ndi.gaussian_filter(mk('eyelids'), 5), np.maximum(mk('fingernails'), mk('toenails'))], -1)
    save(Image.fromarray((np.clip(m, 0, 1) * 255).astype(np.uint8)), 'mask_makeup', 2048, 92)
    for n in HAIR:
        im = Image.open(MH / f'hair/{n}/{ {"afro01": "afro"}.get(n, n)}_diffuse.png').convert('RGBA'); a = np.asarray(im, np.float32)
        al = a[..., 3]; l = a[..., :3] @ np.array([.3, .59, .11], np.float32); sel = l[al > 128]
        lo, hi = np.percentile(sel, 3), np.percentile(sel, 97)
        l = np.clip((l - lo) / max(hi - lo, 1), 0, 1.2) / 1.2                 # neutrale Strähnenhelligkeit, wird im Shader gefärbt
        v = al > 40; w_ = ndi.gaussian_filter(v.astype(np.float32), 6) + 1e-3 # Farbe in transparente Bereiche ausbluten
        l2 = np.where(v, l, ndi.gaussian_filter(l * v, 6) / w_)
        o = np.stack([l2 * 255] * 3 + [al], -1)
        Image.fromarray(np.clip(o, 0, 255).astype(np.uint8), 'RGBA').resize((1024, 1024), Image.LANCZOS).save(X / f'hair_{n}.webp', quality=88, method=6, exact=True)
    for n in BROWS + ['eyelashes01', 'eyelashes02', 'eyelashes03', 'eyelashes04']:
        d = 'eyebrows' if n in BROWS else 'eyelashes'
        im = Image.open(MH / d / n / f'{n}.png').convert('RGBA'); Image.fromarray(np.asarray(im)[..., 3]).save(X / f'{n}.webp', quality=88)
    save(Image.open(MH / 'eyes/materials/grey_eye.png').convert('RGBA'), 'eye', 1024, 92)
    save(Image.open(MH / 'teeth/materials/teeth.png').convert('RGB'), 'teeth', 1024); save(Image.open(MH / 'tongue/tongue01/tongue01_diffuse.png').convert('RGB'), 'tongue', 512)
    for n in ['female_casualsuit01', 'female_casualsuit02', 'female_elegantsuit01', 'female_sportsuit01', 'shoes02', 'shoes03', 'shoes05', 'shoes06']:
        d = MH / 'clothes' / n; im = np.asarray(Image.open(d / f'{n}_diffuse.png').convert('RGB').resize((1024, 1024), Image.LANCZOS), np.float32)
        ao = d / f'{n}_ao.png'
        if ao.exists(): im = im * (.35 + .65 * np.asarray(Image.open(ao).convert('L').resize((1024, 1024)), np.float32)[..., None] / 255)
        save(Image.fromarray(im.astype(np.uint8)), n, 1024)
        if (d / f'{n}_normal.png').exists(): save(Image.open(d / f'{n}_normal.png').convert('RGB'), n + '_n', 1024, 86)
