"""Retargets CMU motion capture (basketball subjects 06, 102, 124; running and turning: 09, 16, 143) to the game skeleton -> assets/mocap.json

usage: python3 build_mocap.py <path to cmu-mocap/data>
The data used in this project was obtained from mocap.cs.cmu.edu (funded by NSF EIA-0196217).
"""
import sys, json, base64, os
import numpy as np
from bvh import BVH
from scipy.ndimage import gaussian_filter1d
D = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets/mocap.json')
MAP = [('hips', 'Hips', None), ('spine', 'LowerBack', 'hips'), ('spine1', 'Spine', 'spine'), ('chest', 'Spine1', 'spine1'), ('neck', 'Neck1', 'chest'), ('head', 'Head', 'neck')]
for s, S in (('L', 'Left'), ('R', 'Right')):
    MAP += [(s+'clav', S+'Shoulder', 'chest'), (s+'arm', S+'Arm', s+'clav'), (s+'fore', S+'ForeArm', s+'arm'), (s+'hand', S+'Hand', s+'fore'),
            (s+'thigh', S+'UpLeg', 'hips'), (s+'shin', S+'Leg', s+'thigh'), (s+'foot', S+'Foot', s+'shin'), (s+'toe', S+'ToeBase', s+'foot')]
NM = [m[0] for m in MAP]
def norm(v): return v / np.linalg.norm(v)
def rb(a, b):
    a, b = norm(a), norm(b); v = np.cross(a, b); K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + a @ b)
def quat(R):
    w = np.sqrt(np.maximum(0, 1 + R[:, 0, 0] + R[:, 1, 1] + R[:, 2, 2])) / 2; x = np.sqrt(np.maximum(0, 1 + R[:, 0, 0] - R[:, 1, 1] - R[:, 2, 2])) / 2
    y = np.sqrt(np.maximum(0, 1 - R[:, 0, 0] + R[:, 1, 1] - R[:, 2, 2])) / 2; z = np.sqrt(np.maximum(0, 1 - R[:, 0, 0] - R[:, 1, 1] + R[:, 2, 2])) / 2
    q = np.stack([np.copysign(x, R[:, 2, 1] - R[:, 1, 2]), np.copysign(y, R[:, 0, 2] - R[:, 2, 0]), np.copysign(z, R[:, 1, 0] - R[:, 0, 1]), w], 1)
    for i in range(1, len(q)):
        if q[i] @ q[i-1] < 0: q[i] *= -1
    return q
REF = .504 + .537 + .085 - .02 + .02  # wing body: hip joint height, straight legs
def conv(n):
    b = BVH(f'{D}/{int(n.split("_")[0]):03d}/{n}.bvh', step=4); Tp, Tr = b.tpose[0][0], b.tpose[1][0]
    G = {}
    for nm, src, par in MAP:
        i = b.idx[src]; A = np.eye(3); side = nm[0] if nm[0] in 'LR' else ''; k = nm[1:]
        S = {'L': 'Left', 'R': 'Right'}.get(side); X = np.array([1. if side == 'L' else -1, 0, 0]); dn = np.array([0, -1., 0]); tp = lambda q: Tp[b.idx[S+q]]
        if side and k == 'arm': A = rb(X, tp('ForeArm') - tp('Arm'))
        if side and k in ('fore', 'hand'): A = rb(X, tp('Hand') - tp('ForeArm'))
        if side and k == 'thigh': A = rb(dn, tp('Leg') - tp('UpLeg'))
        if side and k == 'shin': A = rb(dn, tp('Foot') - tp('Leg'))
        if side and k in ('foot', 'toe'): t = tp('ToeBase') - tp('Foot'); t[1] = 0; A = rb(np.array([0, 0, 1.]), t)
        G[nm] = b.rot[:, i] @ Tr[i].T @ A
    L = [G['hips'] if p is None else np.einsum('fji,fjk->fik', G[p], G[nm]) for nm, _, p in MAP]
    Q = np.stack([quat(l) for l in L], 1); Q = gaussian_filter1d(Q, .6, axis=0); Q /= np.linalg.norm(Q, axis=-1, keepdims=True)
    leg = sum(np.linalg.norm(b.off[b.idx[x]]) for x in ('LeftLeg', 'LeftFoot')); toe = min(np.percentile(b.j('LeftToeBase')[:, 1], 4), np.percentile(b.j('RightToeBase')[:, 1], 4))
    sc = (.504 + .537) / leg
    # hip joint line height, not the CMU hips origin
    hp = (b.j('LeftUpLeg') + b.j('RightUpLeg')) / 2; hp = hp.copy(); hp[:, 1] -= toe; hp = gaussian_filter1d(hp * sc, .6, axis=0); hp[:, 1] += .045
    foot = {}
    for s, S in (('L', 'Left'), ('R', 'Right')):
        t = b.j(S+'ToeBase') * sc; v = np.linalg.norm(np.gradient(t, axis=0), axis=1) * 30; foot[s] = (v < 1.0) & (t[:, 1] - toe*sc < .07)
    c = foot['L'] * 1 + foot['R'] * 2
    return Q, hp, c, b
if __name__ == '__main__':
    clips = {}
    sel = [f'102_{i:02d}' for i in range(1, 34) if i != 9] + [f'06_{i:02d}' for i in range(1, 16)] + ['16_08'] + [f'16_{i}' for i in list(range(33, 47)) + list(range(48, 58))] + ['09_01', '09_05', '09_12', '143_01', '143_02', '143_03', '143_04'] + ['124_03', '124_05', '124_06', '124_11']
    tot = 0
    for n in sel:
        Q, hp, c, b = conv(n); hp = hp - [hp[0, 0], 0, hp[0, 2]]; tot += len(Q)
        clips[n] = dict(n=len(Q), q=base64.b64encode(np.round(Q * 32767).astype('i2').tobytes()).decode(), h=base64.b64encode(np.round(hp * 1000).astype('i2').tobytes()).decode(), c=''.join(map(str, c)))
        if n.startswith('124'):
            up = lambda w: b.j(w)[:, 1]; print(n); 
            for f in range(0, len(Q), 3): print(f'{f:4d} hip {hp[f,1]:.2f} z {hp[f,2]:.2f} x {hp[f,0]:.2f} RH {up("RightHand")[f]:.2f} LH {up("LeftHand")[f]:.2f} c{c[f]}', end=' |' if f % 9 else '\n')
            print()
    json.dump(dict(bones=NM, fps=30, clips=clips), open(OUT, 'w')); print(tot / 30, 's', os.path.getsize(OUT) / 1e6, 'MB')
