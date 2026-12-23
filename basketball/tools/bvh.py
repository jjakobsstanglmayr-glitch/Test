"""Minimal BVH reader for the CMU motion-capture library (cgspeed BVH release)."""
import numpy as np
SCALE = 2.54 / 100 / 0.45  # CMU units -> metres

def axis_rot(ax, a):
    c, s = np.cos(a), np.sin(a); o, z = np.ones_like(a), np.zeros_like(a)
    m = {'X': [o,z,z, z,c,-s, z,s,c], 'Y': [c,z,s, z,o,z, -s,z,c], 'Z': [c,-s,z, s,c,z, z,z,o]}[ax]
    return np.stack(m, -1).reshape(a.shape + (3, 3))

class BVH:
    def __init__(s, path, step=2):
        tok = open(path, errors='ignore').read().split('MOTION')
        s.names, s.parent, s.off, s.chan, s.end = [], [], [], [], {}
        stack, cur, pend = [], -1, None
        for ln in tok[0].splitlines():
            w = ln.split()
            if not w: continue
            if w[0] in ('ROOT', 'JOINT'):
                s.names.append(w[1]); s.parent.append(stack[-1] if stack else -1); s.off.append(None); s.chan.append([]); pend = len(s.names) - 1
            elif w[0] == 'End': pend = 'end'
            elif w[0] == '{': stack.append(stack[-1] if pend == 'end' else pend); isend = pend == 'end'; endflag = isend
            elif w[0] == '}': stack.pop()
            elif w[0] == 'OFFSET':
                v = np.array(list(map(float, w[1:4]))) * SCALE
                if pend == 'end': s.end[s.names[stack[-1]]] = v; pend = None
                else: s.off[stack[-1]] = v
            elif w[0] == 'CHANNELS': s.chan[stack[-1]] = w[2:]
        rows = [l for l in tok[1].splitlines() if l.strip() and l.strip()[0] in '-0123456789.']
        d = np.array([list(map(float, r.split())) for r in rows])
        s.tpose = s._fk(d[:1])
        s.fps = 120 / step
        s.pos, s.rot = s._fk(d[1::step])
        s.idx = {n: i for i, n in enumerate(s.names)}
        s.n = len(s.pos)
    def _fk(s, d):
        c = 0; F = len(d); P = np.zeros((F, len(s.names), 3)); R = np.zeros((F, len(s.names), 3, 3))
        for j in range(len(s.names)):
            t = np.tile(s.off[j], (F, 1)); m = np.tile(np.eye(3), (F, 1, 1))
            for ch in s.chan[j]:
                v = d[:, c]; c += 1
                if ch.endswith('position'): t[:, 'XYZ'.index(ch[0])] += v * SCALE
                else: m = m @ axis_rot(ch[0], np.radians(v))
            p = s.parent[j]
            if p < 0: P[:, j], R[:, j] = t, m
            else: P[:, j] = P[:, p] + np.einsum('fij,fj->fi', R[:, p], t); R[:, j] = R[:, p] @ m
        return P, R
    def j(s, n): return s.pos[:, s.idx[n]]
