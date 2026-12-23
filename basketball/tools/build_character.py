"""Bakes the player bodies from the CC0 MakeHuman base mesh into assets/char.json.

usage: python3 build_character.py <path to makehuman/makehuman/data>

Every body is exported in its own bind pose, but with bone inverses that map to one shared
canonical T-pose, so a single set of animations drives all of them.
"""
import sys, json, base64, os
import numpy as np, trimesh
from scipy.spatial import cKDTree
D = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets/char.json')

# ---------- source data ----------
V0, VT, FQ, FT, grp = [], [], [], [], []
g = None
for l in open(f'{D}/3dobjs/base.obj'):
    w = l.split()
    if not w: continue
    if w[0] == 'v': V0.append([float(x) for x in w[1:4]])
    elif w[0] == 'vt': VT.append([float(x) for x in w[1:3]])
    elif w[0] == 'g': g = w[1]
    elif w[0] == 'f':
        c = [x.split('/') for x in w[1:]]
        FQ.append([int(x[0]) - 1 for x in c]); FT.append([int(x[1]) - 1 for x in c]); grp.append(g)
V0 = np.array(V0); VT = np.array(VT); grp = np.array(grp)
body = [i for i in range(len(FQ)) if grp[i] == 'body']
BQ = np.array([FQ[i] for i in body]); BT = np.array([FT[i] for i in body])
eyeV = np.unique(np.array([FQ[i] for i in range(len(FQ)) if grp[i] == 'helper-l-eye']))
skel = json.load(open(f'{D}/rigs/default.mhskel')); WJ = json.load(open(f'{D}/rigs/default_weights.mhw'))['weights']

def target(p, k):
    d = np.zeros_like(V0)
    for l in open(f'{D}/targets/{p}.target'):
        if l[0] == '#' or not l.strip(): continue
        w = l.split(); d[int(w[0])] = [float(x) for x in w[1:4]]
    return d * k

# ---------- our skeleton ----------
F = ['thumb', 'index', 'middle', 'ring', 'pinky']
BONES = [('hips', None), ('spine', 'hips'), ('spine1', 'spine'), ('chest', 'spine1'), ('neck', 'chest'), ('head', 'neck')]
for s in 'LR':
    BONES += [(s+'clav', 'chest'), (s+'arm', s+'clav'), (s+'fore', s+'arm'), (s+'hand', s+'fore')]
    BONES += [(s+'thigh', 'hips'), (s+'shin', s+'thigh'), (s+'foot', s+'shin'), (s+'toe', s+'foot')]
for s in 'LR':
    BONES += [(s+'armT', s+'clav'), (s+'foreT', s+'fore'), (s+'thighT', 'hips')]
    for f in F: BONES += [(s+f+'1', s+'hand'), (s+f+'2', s+f+'1'), (s+f+'3', s+f+'2')]
NAMES = [b[0] for b in BONES]; BI = {n: i for i, n in enumerate(NAMES)}

def mapbone(m):
    side = m[-1] if m[-2] == '.' else ''; b = m[:-2] if side else m
    if b == 'root' or b == 'pelvis': return 'hips'
    if b in ('spine05', 'spine04'): return 'spine'
    if b in ('spine03',): return 'spine1'
    if b in ('spine02', 'spine01', 'breast'): return 'chest'
    if b.startswith('neck'): return 'neck'
    if b in ('clavicle', 'shoulder01'): return side+'clav'
    if b == 'upperarm01': return side+'armT'
    if b == 'upperarm02': return side+'arm'
    if b == 'lowerarm01': return side+'fore'
    if b == 'lowerarm02': return side+'foreT'
    if b == 'wrist' or b.startswith('metacarpal'): return side+'hand'
    if b.startswith('finger'): return side + F[int(b[6])-1] + b[8]
    if b == 'upperleg01': return side+'thighT'
    if b == 'upperleg02': return side+'thigh'
    if b.startswith('lowerleg'): return side+'shin'
    if b == 'foot': return side+'foot'
    if b.startswith('toe'): return side+'toe'
    return 'head'
W = np.zeros((len(V0), len(NAMES)))
for m, lst in WJ.items():
    j = BI[mapbone(m)]
    for i, w in lst: W[int(i), j] += w
W /= np.maximum(W.sum(1, keepdims=True), 1e-6)

def norm(v): return v / np.linalg.norm(v, axis=-1, keepdims=True)
def frame(a, b):
    """orthonormal frame with x=a, y~b"""
    x = norm(a); z = norm(np.cross(x, b)); return np.stack([x, np.cross(z, x), z], 1)
def rot_between(a, b):
    a, b = norm(a), norm(b); v = np.cross(a, b); c = a @ b
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def vnormals(V, tri):
    n = np.zeros_like(V); f = np.cross(V[tri[:, 1]]-V[tri[:, 0]], V[tri[:, 2]]-V[tri[:, 0]])
    for k in range(3): np.add.at(n, tri[:, k], f)
    return norm(n + 1e-12)
def tris(q): return np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
def laplace(V, q, it, lam=0.5, mask=None):
    e = np.unique(np.sort(np.concatenate([q[:, [0, 1]], q[:, [1, 2]], q[:, [2, 3]], q[:, [3, 0]]]), 1), axis=0)
    cnt = np.zeros(len(V)); np.add.at(cnt, e.ravel(), 1); cnt = np.maximum(cnt, 1)[:, None]
    V = V.copy()
    for _ in range(it):
        s = np.zeros_like(V); np.add.at(s, e[:, 0], V[e[:, 1]]); np.add.at(s, e[:, 1], V[e[:, 0]])
        d = (s / cnt - V) * lam
        V += d if mask is None else d * mask[:, None]
    return V
def subdivide(V, A, q):
    """one linear quad subdivision, attributes A follow"""
    es = np.sort(np.concatenate([q[:, [0, 1]], q[:, [1, 2]], q[:, [2, 3]], q[:, [3, 0]]]), 1)
    ue, inv = np.unique(es, axis=0, return_inverse=True); inv = inv.ravel(); n, m, nq = len(V), len(ue), len(q)
    def ext(X): return np.concatenate([X, (X[ue[:, 0]] + X[ue[:, 1]]) / 2, X[q].mean(1)])
    e = [n + inv[k*nq:(k+1)*nq] for k in range(4)]; c = n + m + np.arange(nq)
    Q = np.concatenate([np.stack([q[:, k], e[k], c, e[(k+3) % 4]], 1) for k in range(4)])
    return ext(V), ext(A), Q

def sm(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)

def b64(a, t): return base64.b64encode(np.asarray(a).astype(t).tobytes()).decode()
def pack(V, N, w, tri, extra=None):
    idx = np.argsort(-w, 1)[:, :4]; ww = np.take_along_axis(w, idx, 1); ww /= ww.sum(1, keepdims=True)
    q = np.round(ww * 255).astype(int); q[:, 0] += 255 - q.sum(1)
    o = dict(n=len(V), p=b64(np.round(V * 10000), 'i2'), nm=b64(np.round(N * 127), 'i1'), si=b64(idx, 'u1'), sw=b64(q, 'u1'), ix=b64(tri, 'u2' if len(V) < 65536 else 'u4'))
    for k, (a, t) in (extra or {}).items(): o[k] = b64(a, t)
    return o

def build(name, targets, height):
    V = V0.copy()
    for p, k in targets: V += target(p, k)
    bv = np.unique(BQ); lo, hi = V[bv, 1].min(), V[bv, 1].max(); s = height / (hi - lo)
    V = (V - [0, lo, 0]) * s
    J = lambda b, e='head': V[skel['joints'][f'{b}____{e}']].mean(0)
    jp = {'hips': (J('upperleg01.L')+J('upperleg01.R'))/2 + [0, .02, 0], 'spine': J('spine04'), 'spine1': J('spine03'), 'chest': J('spine02'), 'neck': J('neck01'), 'head': J('head')}
    for sd in 'LR':
        jp.update({sd+'clav': J('clavicle.'+sd), sd+'arm': J('upperarm01.'+sd), sd+'fore': J('lowerarm01.'+sd), sd+'hand': J('wrist.'+sd), sd+'thigh': J('upperleg01.'+sd), sd+'shin': J('lowerleg01.'+sd), sd+'foot': J('foot.'+sd), sd+'toe': J('toe3-1.'+sd)})
        jp[sd+'armT'] = jp[sd+'arm']; jp[sd+'thighT'] = jp[sd+'thigh']; jp[sd+'foreT'] = jp[sd+'fore']
        for i, f in enumerate(F):
            for k in '123': jp[f'{sd}{f}{k}'] = J(f'finger{i+1}-{k}.{sd}')
    P = np.array([jp[n] for n in NAMES])
    # canonical (T-pose) -> bind rotation per bone
    R = {n: np.eye(3) for n in NAMES}
    for sd, sg in (('L', 1), ('R', -1)):
        X = np.array([sg, 0, 0.])
        R[sd+'arm'] = R[sd+'armT'] = rot_between(X, jp[sd+'fore'] - jp[sd+'arm'])
        R[sd+'fore'] = R[sd+'foreT'] = rot_between(X, jp[sd+'hand'] - jp[sd+'fore'])
        fw = jp[sd+'middle1'] - jp[sd+'hand']; ac = jp[sd+'index1'] - jp[sd+'pinky1']  # canonical: index towards +z
        up = np.cross(ac, fw) * sg  # back of the hand, canonical +y
        H = frame(fw, up) @ frame(X, np.array([0, 1., 0])).T; R[sd+'hand'] = H
        for i, f in enumerate(F):
            for k in '123':
                if f == 'thumb': R[sd+f+k] = H; continue
                a = jp[sd+f+k]; b = jp[sd+f+str(int(k)+1)] if k != '3' else J(f'finger{i+1}-3.{sd}', 'tail')
                R[sd+f+k] = rot_between(H @ X, b - a) @ H
        dn = np.array([0, -1., 0]); R[sd+'thigh'] = R[sd+'thighT'] = rot_between(dn, jp[sd+'shin'] - jp[sd+'thigh']); R[sd+'shin'] = rot_between(dn, jp[sd+'foot'] - jp[sd+'shin'])
        t = jp[sd+'toe'] - jp[sd+'foot']; a = np.arctan2(t[0], t[2]); c, q = np.cos(a), np.sin(a)
        R[sd+'foot'] = R[sd+'toe'] = np.array([[c, 0, q], [0, 1, 0], [-q, 0, c]])
    RB = np.array([R[n] for n in NAMES]); par = [BI[p] if p else -1 for _, p in BONES]
    off = np.array([P[i] if par[i] < 0 else RB[par[i]].T @ (P[i] - P[par[i]]) for i in range(len(NAMES))])

    tri = tris(BQ); N = vnormals(V, tri)
    y = V[:, 1]; hipY = jp['Lthigh'][1]; kneeY = jp['Lshin'][1]; neckY = jp['neck'][1]; shY = jp['Larm'][1]
    waistY = hipY + .115; hemY = kneeY + .075; armw = sum(W[:, BI[s+b]] for s in 'LR' for b in ('fore', 'foreT', 'hand')) + W[:, [BI[s+f+k] for s in 'LR' for f in F for k in '123']].sum(1)
    uarm = sum(W[:, BI[s+b]] for s in 'LR' for b in ('arm',)); legw = sum(W[:, BI[s+b]] for s in 'LR' for b in ('thigh', 'thighT'))
    # ---- jersey ----
    keep = (y > waistY - .05) & (y < neckY + .06) & (armw < .01) & (uarm < .5) & (W[:, BI['head']] < .4)
    jq = BQ[keep[BQ].all(1)]; ju = np.unique(jq); rm = -np.ones(len(V), int); rm[ju] = np.arange(len(ju)); jq = rm[jq]
    jv, jw, jq = subdivide(V[ju], W[ju], jq)
    jv = laplace(jv, jq, 14, .5, sm(shY + .06, shY - .10, jv[:, 1]) * .9 + .1); jn = vnormals(jv, tris(jq))
    jy = jv[:, 1]; o = .006 + .015 * sm(shY - .05, shY - .25, jy) + .012 * sm(waistY + .16, waistY + .05, jy) - .024 * sm(waistY + .045, waistY - .02, jy)
    ang = np.arctan2(jv[:, 0], jv[:, 2]); o += sm(shY-.1, shY-.3, jy) * .0045 * (np.sin(ang*9 + jy*13) + .6*np.sin(ang*17 - jy*21)) * sm(waistY, waistY+.05, jy)
    jv = laplace(jv + jn * o[:, None], jq, 2, .4)
    # ---- shorts ----
    keep = (y < waistY + .035) & (y > hemY - .06) & (armw < .01) & (uarm < .01)
    sq = BQ[keep[BQ].all(1)]; su = np.unique(sq); rm[:] = -1; rm[su] = np.arange(len(su)); sq = rm[sq]
    sv, sw, sq = subdivide(V[su], W[su], sq); sv = laplace(sv, sq, 16, .5, sm(waistY + .03, waistY - .03, sv[:, 1])); sn = vnormals(sv, tris(sq))
    sy = sv[:, 1]; low = sm(hipY + .06, hemY, sy)
    side = np.where(sv[:, 0] >= 0, 1, -1); t = np.clip((jp['Lthigh'][1] - sy) / (jp['Lthigh'][1] - kneeY), 0, 1)[:, None]
    ax = jp['Lthigh'] * (1-t) + jp['Lshin'] * t; ax[:, 0] *= side
    rad = sv - ax; rad[:, 1] = 0; rl = np.linalg.norm(rad, axis=1) + 1e-6; rd = rad / rl[:, None]; an = np.arctan2(rd[:, 0], rd[:, 2])
    fold = .009 * np.sin(an * 5 + side + sy * 6) + .005 * np.sin(an * 11 + sy * 14)
    up = sv + sn * (.004 + .012 * sm(waistY + .01, waistY - .05, sy))[:, None]
    dn = ax + rd * np.maximum(rl + .012 + .030*low + fold*low, (.108 + fold)*low)[:, None]; dn[:, 1] = sy
    legm = sm(hipY + .06, hipY - .20, sy)[:, None]; sv = up * (1-legm) + dn * legm
    cr = np.abs(sv[:, 0]) < .006; sv[:, 0] = np.where((legm[:, 0] > .02) & (sv[:, 0]*side < .006), side * .006, sv[:, 0])
    sv = laplace(sv, sq, 9, .5, sm(waistY, waistY - .05, sv[:, 1])*.8)
    sv[:, 0] = np.where((sv[:, 1] < hipY - .10) & (sv[:, 0]*side < .005), side * .005, sv[:, 0])
    # loosen skinning towards the hem so the cloth follows the thigh, not the knee
    for s_ in 'LR':
        k = BI[s_+'shin']; m = sw[:, k].copy(); sw[:, k] = 0; sw[:, BI[s_+'thigh']] += m
    # ---- body minus what the kit hides ----
    hide = (y < waistY + .03) & (y > hemY + .05) & (armw < .01) & (uarm < .01)
    hide |= (y >= waistY + .02) & (y < shY - .17) & (armw + uarm < .005)
    for sd in 'LR': hide |= (W[:, BI[sd+'foot']] + W[:, BI[sd+'toe']] > .6)
    vis = ~hide[BQ].all(1); q, qt = BQ[vis], BT[vis]
    # unweld by uv
    key = np.stack([tris(q).ravel(), tris(qt).ravel()], 1); uk, inv = np.unique(key, axis=0, return_inverse=True); bt = inv.reshape(-1, 3)
    # ambient occlusion with the kit in place
    allv = np.concatenate([V, jv, sv]); allt = np.concatenate([tri, tris(jq) + len(V), tris(sq) + len(V) + len(jv)])
    full = trimesh.Trimesh(allv, allt, process=False); bodym = trimesh.Trimesh(V, tri, process=False)
    rng = np.random.default_rng(1); dirs = norm(rng.normal(size=(72, 3)))
    def ao(pv, nv, mesh, far=.35):
        occ = np.zeros(len(pv)); tot = np.zeros(len(pv))
        for d in dirs:
            c = nv @ d; m = c > .05; o_ = pv[m] + nv[m] * .004
            loc, ir, _ = mesh.ray.intersects_location(o_, np.tile(d, (m.sum(), 1)), multiple_hits=False)
            h = np.zeros(m.sum()); h[ir] = 1 - np.clip(np.linalg.norm(loc - o_[ir], axis=1) / far, 0, 1)
            occ[m] += h * c[m]; tot[m] += c[m]
        return 1 - occ / np.maximum(tot, 1e-6)
    bao = ao(V, N, bodym); jn = vnormals(jv, tris(jq)); sn = vnormals(sv, tris(sq)); jao = ao(jv, jn, full); sao = ao(sv, sn, full); build.ao = bao
    ev = V[eyeV]; c = (ev.max(0) + ev.min(0)) / 2; r = (ev[:, 0].max() - ev[:, 0].min()) / 2
    # headband ring
    hb = []; hc = np.array([0, c[1] + .062, jp['head'][2] + .02]); hm = bodym
    for i in range(64):
        a = i / 64 * 2 * np.pi; row = []
        for k in range(4):
            yy = -.020 + .040 * k / 3 - .010 * np.cos(a) * -1; o_ = hc + [0, yy, 0]; d = np.array([np.sin(a), 0, np.cos(a)])
            loc, _, _ = hm.ray.intersects_location([o_ + d * .4], [-d], multiple_hits=False); row.append(loc[0] + d * (.0045 if k in (1, 2) else .0015))
        hb.append(row)
    hb = np.array(hb).reshape(-1, 3); ht = np.array([[(i*4+k), ((i+1) % 64)*4+k, ((i+1) % 64)*4+k+1, i*4+k+1] for i in range(64) for k in range(3)])
    hw = np.zeros((len(hb), len(NAMES))); hw[:, BI['head']] = 1
    lm = dict(waist=waistY, hem=hemY, neck=neckY, sh=shY, hip=hipY, knee=kneeY, eye=list(c), eyeR=r, ankle=jp['Lfoot'][1], headJ=list(jp['head']), arm=list(jp['Larm']), mouth=list(J('oris05')) if 'oris05____head' in skel['joints'] else 0, top=height,
              toeLen=float(np.linalg.norm(jp['Ltoe'] - jp['Lfoot'])), tip=float(np.linalg.norm((J('toe3-3.L', 'tail') - jp['Lfoot'])[[0, 2]])))
    pick = uk[:, 0]
    print(name, 'verts', len(uk), 'jersey', len(jv), 'shorts', len(sv), 'eye r', round(r, 4), {k: (round(v, 3) if isinstance(v, float) else v) for k, v in lm.items()})
    print('  off', {n: off[BI[n]].round(3).tolist() for n in ('Larm', 'Lfore', 'Lhand', 'Lmiddle1', 'Lthumb1', 'Lthigh', 'Lshin', 'Lfoot', 'Ltoe')})
    return dict(name=name, off=off.round(5).tolist(), bind=[*np.concatenate([RB.reshape(-1, 9), P], 1).round(6).tolist()], lm=lm,
        skin=pack(V[pick], N[pick], W[pick], bt, {'uv': (np.round(VT[uk[:, 1]] * 65535), 'u2'), 'ao': (np.round(bao[pick] * 255), 'u1')}),
        jersey=pack(jv, jn, jw, tris(jq), {'ao': (np.round(jao * 255), 'u1')}), shorts=pack(sv, sn, sw, tris(sq), {'ao': (np.round(sao * 255), 'u1')}),
        band=pack(hb, vnormals(hb, tris(ht)), hw, tris(ht))), V

m = 'macrodetails/'; mm = 'male-young-maxmuscle-'
def base(eth, mus, wt, hgt, prop):
    t = [(m+f'{e}-male-young', k) for e, k in eth.items()]
    for mu, a in (('maxmuscle', mus), ('averagemuscle', 1-mus)):
        for we, b in (('maxweight', max(wt, 0)), ('averageweight', 1-abs(wt)), ('minweight', max(-wt, 0))):
            if a * b < .01: continue
            t += [(m+f'universal-male-young-{mu}-{we}', a*b), (m+f'height/male-young-{mu}-{we}-maxheight', a*b*hgt), (m+f'proportions/male-young-{mu}-{we}-idealproportions', a*b*prop)]
    return t
long_arms = [(f'armslegs/{s}-{p}-scale-vert-incr', k) for s in 'lr' for p, k in (('upperarm', .35), ('lowerarm', .55))]
hands = [(f'armslegs/{s}-hand-scale-incr', .5) for s in 'lr']
slimneck = [('neck/neck-scale-horiz-incr', .1)]
SPECS = [
 ('guard', base({'african': 1}, .72, -.30, .45, .55) + long_arms + hands + [('head/head-oval', .4), ('nose/nose-width3-decr', .3), ('torso/torso-vshape-incr', .3)], 1.93),
 ('wing', base({'african': .85, 'caucasian': .15}, .92, -.12, .6, .6) + long_arms + hands + [('head/head-rectangular', .4), ('chin/chin-width-incr', .3), ('torso/torso-vshape-incr', .5), ('head/head-scale-vert-decr', .15)], 2.01),
 ('big', base({'african': .55, 'caucasian': .45}, 1.0, .18, .7, .4) + long_arms + hands + [('head/head-square', .5), ('chin/chin-prominent-incr', .4), ('torso/torso-vshape-incr', .4), ('nose/nose-width2-incr', .2)], 2.08),
]
res = []
for s in SPECS:
    res.append(build(*s))
    if s[0] == 'wing': WAO = build.ao
json.dump(dict(bones=[[n, BI[p] if p else -1] for n, p in BONES], bodies=[r[0] for r in res]), open(OUT, 'w'))
print(os.path.getsize(OUT) / 1e6, 'MB')

# ---------- skin mask: R lips, G brow+beard, B scalp, baked in uv space from 3d positions ----------
from PIL import Image, ImageFilter
MOUTH_DY = .0
V = res[1][1]; lm = res[1][0]['lm']; S = 1024
pos = np.zeros((S, S, 3)); cov = np.zeros((S, S), bool)
TF, TT = tris(BQ), tris(BT); NV = vnormals(V, TF)
hd = V[TF].mean(1); mc = np.array([0, lm['mouth'][1], lm['mouth'][2]]); near = np.linalg.norm(hd - mc, axis=1) < .075
print('mouth joint', mc, 'eye', lm['eye'])
# hidden mouth cavity shares texture space with the cheeks: only rasterise faces a camera in front / at the side can see
bm = trimesh.Trimesh(V, TF, process=False); fn = np.cross(V[TF[:, 1]] - V[TF[:, 0]], V[TF[:, 2]] - V[TF[:, 0]]); fn = norm(fn + 1e-12); seen = np.zeros(len(TF), bool)
for d in ([0, 0, 1], [.7, 0, .7], [-.7, 0, .7], [1, 0, 0], [-1, 0, 0], [0, .7, .7], [0, -.7, .7], [0, 1, 0], [0, 0, -1], [0, -1, .3], [.7, .3, -.7], [-.7, .3, -.7]):
    d = norm(np.array(d, float)); seen |= (fn @ d > .02) & ~bm.ray.intersects_any(hd + fn * .0005, np.tile(d, (len(hd), 1)))
for f, t, sn_ in zip(TF, TT, seen):
    if V[f, 1].max() < lm['neck'] - .02 or not sn_: continue
    p = VT[t] * [S, -S] + [0, S]; x0, y0 = np.floor(p.min(0)).astype(int) - 1; x1, y1 = np.ceil(p.max(0)).astype(int) + 1
    gx, gy = np.meshgrid(np.arange(max(x0, 0), min(x1, S-1)+1), np.arange(max(y0, 0), min(y1, S-1)+1)); a, b, c = p
    det = (b[1]-c[1])*(a[0]-c[0]) + (c[0]-b[0])*(a[1]-c[1])
    if abs(det) < 1e-9: continue
    u = ((b[1]-c[1])*(gx+.5-c[0]) + (c[0]-b[0])*(gy+.5-c[1])) / det; v = ((c[1]-a[1])*(gx+.5-c[0]) + (a[0]-c[0])*(gy+.5-c[1])) / det; w = 1-u-v
    e = -.08; k = (u > e) & (v > e) & (w > e)
    pos[gy[k], gx[k]] = u[k][:, None]*V[f[0]] + v[k][:, None]*V[f[1]] + w[k][:, None]*V[f[2]]; cov[gy[k], gx[k]] = True

X, Y, Z = np.abs(pos[..., 0]), pos[..., 1] - lm['eye'][1], pos[..., 2]; ez = lm['eye'][2]
f = lambda v, xs, ys: np.interp(v, xs, ys)
# lips: outline around the mouth line, two-lobed on top
my = lm['mouth'][1] - lm['eye'][1] + MOUTH_DY; u = np.clip(X / .0265, 0, 1); front = Z > ez - .012
top = .0115 * np.sqrt(1 - u**2) * (1 - .16*np.exp(-(X/.004)**2)); bot = -.0125 * np.sqrt(1 - u**2) ** 1.0
lip = sm(-.0015, .0015, top - (Y - my)) * sm(-.0015, .0015, (Y - my) - bot) * (X < .0265) * front
inner = (X < .03) & (np.abs(Y - my) < .02) & (Z > ez - .10) & (Z < ez + .018 - 9*X*X)
R_ = lip * .5
# brows
by = f(X, [.008, .02, .036, .05, .058], [.0135, .0165, .0205, .0175, .0125]); th = f(X, [.007, .012, .035, .058], [.0, .0052, .0044, .0008])
B_ = sm(-.002, .003, th - np.abs(Y - by - .002)) * (Z > .06) * (X < .06)
# beard: jaw, chin, moustache; cheek line runs to the sideburns
cheek = f(X, [0, .02, .034, .05, .064, .072, .08], [-.040, -.042, -.060, -.062, -.050, -.020, .0]); jaw = f(Z, [.0, .03, .06, .10, .15, .18], [-.075, -.085, -.100, -.122, -.132, -.134])
G_ = sm(-.004, .010, cheek - Y) * sm(-.010, .012, Y - jaw) * (Z > .02) * sm(.015, .034, Z)
clear = sm(.004, .0, np.abs(X - .0)) * 0; under = (Y < my - .013) & (Y > my - .022) & (X > .007) & (X < .02); G_ = np.where(under, G_ * .35, G_) * (1 - (lip > .05))
G_ *= np.where((Y > my) & (X < .005), .55, 1)
# scalp
hl = f(Z, [-.09, -.05, -.02, .0, .02, .045, .062, .080, .095, .115, .16], [-.080, -.074, -.050, -.030, -.012, -.012, .012, .020, .046, .058, .064])
S_ = sm(-.004, .009, Y - hl); ear = (Z > -.03) & (Z < .055) & (Y < .030) & (X > f(Y, [-.05, .0, .03], [.074, .081, .088])); S_ = S_ * ~ear
def out(a):
    a = np.where(cov, a, 0); im = Image.fromarray((np.clip(a, 0, 1) * 255).astype('u1')); return im.filter(ImageFilter.GaussianBlur(.8))
Rr = np.where(inner & (lip < .01), 0, R_)
Image.merge('RGB', [out(Rr), out(G_), out(B_)]).save(os.path.join(os.path.dirname(OUT), 'skinmask.png'), optimize=True); out(S_).save(os.path.join(os.path.dirname(OUT), 'scalp.png'), optimize=True)
