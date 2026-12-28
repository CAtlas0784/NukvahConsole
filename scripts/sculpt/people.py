"""Bodies, hands, heads and faces, sculpted from a short description of each person."""
from kit import *

SIDES = (('L', 1), ('R', -1))
BIP = 'Bip001 '


class Person(Figure):
    """`d` holds heights and half-widths in metres; see `WOMAN` for every entry."""
    def __init__(s, name, d, **k):
        super().__init__(name, **k); s.d = d = {**WOMAN, **d}; B = s.bone; z = d['lean']
        B('Bip001', None, (0, d['hip'], 0)); B(BIP + 'Pelvis', 'Bip001', (0, d['hip'], 0)); span = d['neck'] - d['hip']
        for n, p, k in (('Spine', 'Pelvis', .12), ('Spine1', 'Spine', .38), ('Spine2', 'Spine1', .62)): B(BIP + n, BIP + p, (0, d['hip'] + span * k, z * k))
        B(BIP + 'Neck', BIP + 'Spine2', (0, d['neck'], -.012)); B(BIP + 'Head', BIP + 'Neck', (0, d['head'], .0))
        s.solid = Solid(d['soft']); s.torso_(); s.hands = {}
        for side, x in SIDES: s.leg_(side, x); s.arm_(side, x)
    def torso_(s):
        d, S = s.d, s.solid; hip, neck = d['hip'], d['neck']; w, c, h = d['waist'], d['chest'], d['hips']; wy = d['waist_y']; cy = wy + (neck - wy) * .55
        S.ball(BIP + 'Pelvis', (0, hip + .005, -.012), (h, .1, h * .74), 'torso'); S.cone(BIP + 'Spine', (0, hip + .06, 0), (0, wy, .004), h * .84, w, tag='torso', flat=(1, 1, .74)); S.cone(BIP + 'Spine1', (0, wy, .004), (0, cy, 0), w, c, tag='torso', flat=(1, 1, .74)); S.ball(BIP + 'Spine2', (0, cy + .015, -.004), (c, .105, c * .76), 'torso')
        S.cone(BIP + 'Neck', (0, neck - .03, -.014), (0, d['head'] + .03, .006), d['neck_r'] * 1.12, d['neck_r'], tag='neck')
        for side, x in SIDES:
            sh = d['shoulder']; S.cone(BIP + 'Spine2', (0, neck - .012, -.018), (x * (sh - .02), d['shoulder_y'] + .004, -.012), d['neck_r'] * .82, d['delt'] * .78, tag='torso')
            if d['bust']: b = d['bust']; S.ball(BIP + 'Spine2', (x * b * .92, cy + d.get('bust_y', -.012), c * .74 + b * .22), (b, b * .98, b * .95), 'torso')
            S.ball(BIP + 'Pelvis', (x * h * .46, hip - .035, -h * .5), (h * .5, .075, h * .42), 'torso')
    def arm_(s, side, x):
        d, B, S = s.d, s.bone, s.solid; sh = A([x * d['shoulder'], d['shoulder_y'], -.01]); a = math.radians(d['arm_angle']); dr = A([x * math.sin(a), -math.cos(a), .0]); a2 = a * .8; dr2 = A([x * math.sin(a2), -math.cos(a2), .12]); dr2 = unit(dr2); el = sh + dr * d['upper']; wr = el + dr2 * d['fore']; r = d['arm']
        B(f'{BIP}{side} Clavicle', BIP + 'Neck', (x * .02, d['shoulder_y'] + .012, -.005)); up = B(f'{BIP}{side} UpperArm', f'{BIP}{side} Clavicle', sh); fo = B(f'{BIP}{side} Forearm', up, el); ha = B(f'{BIP}{side} Hand', fo, wr)
        L = d['upper'] + d['fore']; m = d['upper'] / L; S.limb([sh, el, wr], [(0, d['delt']), (m * .22, d['delt'] * .93), (m * .55, r[0]), (m, r[1]), (m + .3 * (1 - m), r[2]), (.94, r[3]), (1, r[3])], [(0, up), (m, fo)], 'arm' + side)
        # the hand: palm towards the thigh, thumb forward
        k = d['hand']; palm = unit(A([-x, 0, 0]) - dr2 * (dr2 @ A([-x, 0, 0]))); fr = unit(np.cross(palm, dr2)) ; fr = fr if fr[2] > 0 else -fr; H = Solid(.0042); at = lambda along, out, th: wr + dr2 * along * k + fr * out * k + palm * th * k; R = d['finger']
        H.cone(fo, wr - dr2 * .035, wr, r[3] * 1.03, r[3], tag='wrist', flat=(1, 1, 1)); H.cone(ha, at(.012, .006, 0), at(.06, .022, 0), .0165 * k, .0145 * k); H.cone(ha, at(.012, -.004, 0), at(.06, 0, 0), .0165 * k, .014 * k); H.cone(ha, at(.012, -.008, .002), at(.056, -.02, 0), .015 * k, .012 * k)
        fans = [(1, .072, .025, (.034, .022, .018), .10), (2, .077, .0085, (.038, .025, .02), .02), (3, .073, -.0075, (.035, .023, .019), -.06), (4, .065, -.022, (.027, .018, .016), -.16)]
        for i, al, ou, ls, sp in fans:
            p = at(al, ou, .0); q = at(al - .02, ou * .9, 0); n = ha; bend = .10
            H.cone(ha, q, p, R * k * 1.12, R * k * 1.05)
            for j, l in enumerate(ls):
                n = B(f'{BIP}{side} Finger{i}{j or ""}', n, p); g = unit(dr2 * math.cos(bend) + palm * math.sin(bend) + fr * sp); e = p + g * l * k; H.cone(n, p, e, R * k * (1.05 - .1 * j), R * k * (.97 - .13 * j)); p, bend = e, bend + .16
            B(f'{BIP}{side} Finger{i}Nub', n, p)
        p = at(.016, .02, .006); n = ha; g = unit(dr2 * .62 + fr * .78 + palm * .22)
        for j, l in enumerate((.036, .028, .024)):
            n = B(f'{BIP}{side} Finger0{j or ""}', n, p); e = p + g * l * k; H.cone(n, p, e, R * k * (1.5 - .28 * j), R * k * (1.2 - .22 * j)); p = e; g = unit(g + dr2 * .28)
        B(f'{BIP}{side} Finger0Nub', n, p); s.hands[side] = H; s.__dict__['armline' + side] = A([sh, el, wr]); s.__dict__['handframe' + side] = (wr, dr2, fr, palm)
    def leg_(s, side, x):
        d, B, S = s.d, s.bone, s.solid; h = A([x * d['hip_x'], d['hip'] - .03, 0]); kn = A([x * d['knee_x'], d['knee'], .012]); an = A([x * d['ankle_x'], d['ankle'], -.022]); r = d['leg']
        th = B(f'{BIP}{side} Thigh', BIP + 'Pelvis', h); ca = B(f'{BIP}{side} Calf', th, kn); fo = B(f'{BIP}{side} Foot', ca, an); to = A([x * (d['ankle_x'] + .012), d['toe'], .085 * d['foot']]); t = B(f'{BIP}{side} Toe0', fo, to); B(f'{BIP}{side} Toe0Nub', t, to + A([x * .006, 0, .05]))
        l1, l2 = np.linalg.norm(kn - h), np.linalg.norm(an - kn); m = l1 / (l1 + l2); cf = lerp(kn, an, .32) + A([x * .002, 0, -.011]); S.limb([h, kn, cf, an], [(0, r[0]), (m * .45, r[1]), (m * .93, r[2]), (m + .02, r[2] * .98), (m + .32 * (1 - m), r[3]), (.92, r[4]), (1, r[4])], [(0, th), (m, ca)], 'leg' + side)
        s.__dict__['legline' + side] = A([h, kn, lerp(kn, an, .3) + A([0, 0, -.006]), an]); f = d['foot']; heel = A([x * d['ankle_x'], d['heel'] + .02, -.045 * f]); S.cone(fo, an, heel, r[4] * .95, .02 * f, tag='foot' + side); S.cone(fo, an + A([0, -.01, .01]), to + A([0, .012, 0]), r[4] * .95, .023 * f, tag='foot' + side, flat=(1.1, 1, 1)); S.cone(t, to + A([0, .008, 0]), to + A([x * .003, .002, .05 * f]), .022 * f, .013 * f, tag='foot' + side, flat=(1.35, 1, 1))
    # skin
    def skin(s, area, cut=None, step=.008, tags=None):
        d = s.d; S = s.solid if tags is None else s.solid.pick(tags); reach = abs(s.armlineL[2][0]) + .05; m = S.mesh((-reach, -.03, -.2), (reach, d['head'] + .05, .22), step, cut); m.dot(.5, .5); m.tint = 1 - .0 * m.v[:, 1]; s.fit(m, S); return s.add(m, area)
    def suit(s, front, back, box, cut, step=.008, mat='Body', drop=0.0):
        """The body itself as a garment, painted as seen from the front and from behind. `box` is (half width, bottom, top) in metres."""
        d = s.d; reach = abs(s.armlineL[2][0]) + .05; m = s.solid.mesh((-reach, box[1] - .02, -.2), (reach, box[2] + .02, .22), step, cut); fz = m.n[m.f].mean(1)[:, 2]
        for sel, ar, x in ((fz >= 0, front, 1), (fz < 0, back, -1)):
            if not sel.any(): continue
            f = m.f[sel]; u = np.unique(f); re = np.full(len(m.v), -1); re[u] = np.arange(len(u)); q = Mesh(m.v[u], re[f], np.c_[.5 + x * m.v[u][:, 0] / (2 * box[0]), (box[2] - m.v[u][:, 1]) / (box[2] - box[1])], n=m.n[u]); s.fit(q, s.solid); q.v = q.v + q.n * .0014; s.add(q, ar, mat)
    def hand(s, side, area, step=.0036, mat='Body'):
        H = s.hands[side]; c = A([(p[2] if p[0] == 'e' else (p[2] + p[3]) / 2) for p in H.prims]); lo, hi = c.min(0) - .045, c.max(0) + .045; m = H.mesh(lo, hi, step); m.dot(.5, .5); s.fit(m, H, 1.2); return s.add(m, area, mat, ink=.35)
    def arm_shell(s, side, t0, t1, off=.004, **k):
        """A sleeve from share `t0` to share `t1` of the arm (0 shoulder, 1 wrist)."""
        L = s.__dict__['armline' + side]; P = s.line_(L, t0, t1); m = shell(s.solid.pick(['arm' + side]), P, off, right=(0, 0, 1) if False else (1, 0, 0), rmax=.16, **k); s.fit(m, s.solid.pick(['arm' + side])); return m
    def leg_shell(s, side, t0, t1, off=.004, **k):
        L = s.__dict__['legline' + side]; P = s.line_(L, t0, t1); S = s.solid.pick(['leg' + side]); m = shell(S, P, off, rmax=.2, **k); s.fit(m, S); return m
    def line_(s, L, a, b, n=24):
        k = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]); k /= k[-1]; t = np.linspace(a, b, n); P = np.stack([np.interp(t, k, L[:, i]) for i in range(3)], 1)
        for i in np.where(t > 1)[0]: P[i] = L[-1] + unit(L[-1] - L[-2]) * (t[i] - 1) * .4
        return P
    def torso_shell(s, y0, y1, off=.005, tags=('torso', 'neck'), rmax=.3, **k):
        P = np.stack([np.zeros(24), np.linspace(y0, y1, 24), np.zeros(24) - .004], 1); S = s.solid.pick(tags); m = shell(S, P, off, rmax=rmax, **k); s.fit(m, S); return m

    # ------------------------------------------------------------ the head
    def head_(s, f):
        """Skull and face. Everything on the face lies on `s.face_z(x, y)`."""
        s.f = f = {**FACE, **f}; E, C, T = f['eye_y'], f['chin_y'], f['crown_y']; k = (E - C) / .09; W = f['width']; Z = f['z']; up = T - E
        s.fw = curve((C - .001, .004), (C + .004 * k, f['chin_w']), (C + .0125 * k, W * (f['jaw'] - .39)), (C + .027 * k, W * (f['jaw'] - .19)), (C + .045 * k, W * f['jaw']), (C + .064 * k, W * .935), (E + .003, W), (E + .4 * up, W * .985), (E + .72 * up, W * .78), (E + .92 * up, W * .4), (T, .0005))
        s.ff = curve((C - .001, .062), (C + .004 * k, .069), (C + .012 * k, .0745), (C + .034 * k, .0775), (C + .058 * k, .081), (E, .0805), (E + .02, .0855), (E + .45 * up, .082), (E + .75 * up, .06), (E + .93 * up, .03), (T, .0005))
        s.fj = curve((C - .001, .054), (C + .012 * k, .042), (C + .034 * k, .014), (C + .055 * k, -.004), (T, -.004)); s.fb = curve((C - .001, .004), (C + .034 * k, .012), (C + .05 * k, .03), (E - .02, .074), (E + .02, .1), (E + .45 * up, .1), (E + .75 * up, .078), (E + .93 * up, .042), (T, .0005))
        nose = f['nose']; M = s.mouth_y = C + f['mouth'] * k; N = s.nose_y = C + f['nose_y'] * k; ex = f['eye_x']
        ridge = curve((N - .009, 0), (N - .004, .55), (N, 1), (N + .006, .72), (N + .018, .34), (E + .004, .16), (E + .02, 0)); wide = curve((N - .008, .0055), (N, .0058), (N + .012, .0062), (E, .008))
        s.bumps = lambda x, y: nose * ridge(y) * np.exp(-(x / wide(y)) ** 2) + .0012 * bump(x, 0, .012) * (bump(y, M + .003, .0028) + 1.25 * bump(y, M - .0055, .0036)) - .0014 * bump(x, 0, .014) * bump(y, M - .0004, .0015) - f['socket'] * (bump(x, ex, .019) + bump(x, -ex, .019)) * bump(y, E + .001, .013) + .0016 * (bump(x, ex * .95, .017) + bump(x, -ex * .95, .017)) * bump(y, E - .032, .014)
        y = np.concatenate([C + (E - C) * np.linspace(0, 1, 44) ** 1.15 - .001 * (np.linspace(0, 1, 44) == 0), E + up * np.sin(np.linspace(0, pi / 2, 26))[1:]]); a = np.concatenate([np.linspace(-pi / 2, pi / 2, 61), np.linspace(pi / 2, 1.5 * pi, 21)[1:-1]]); Y, G = np.meshgrid(y, a, indexing='ij'); w, F, j, b = s.fw(Y), s.ff(Y), s.fj(Y), s.fb(Y); front = np.abs(G) <= pi / 2 + 1e-9; X = np.where(front, np.sin(G) * w, np.sin(G) * w)
        Zz = np.where(front, s.base_z(X, Y) + s.bumps(X, Y), j + b * np.cos(G)); m = grid(np.stack([X, Y, Zz + Z], -1), True, flip=True); m.uv = s.face_uv(m.v); s.rigid(m, BIP + 'Head'); m.f = m.f[:, ::-1] if (m.n[:, 2] * (m.v[:, 2] - Z)).sum() < 0 else m.f; m.n = m.normals(); m.ink[:] = .35; s.parts.append((m, None, 'Face', None)); s.eyes_(); [s.bone(f'+EyeBone {q} A01', BIP + 'Head', (x_ * ex, E, float(s.face_z(A(x_ * ex), A(E))))) for q, x_ in SIDES]
    def base_z(s, x, y): w, F, j = s.fw(y), s.ff(y), s.fj(y); p = s.f['flat']; return j + (F - j) * np.maximum(1 - np.minimum(np.abs(x / np.maximum(w, 1e-5)), 1) ** p, 0) ** (1 / p)
    def face_z(s, x, y): return s.base_z(x, y) + s.bumps(x, y) + s.f['z']
    def face_uv(s, v): return np.stack([v[:, 0] / .17 + .5, .5 - (v[:, 1] - (s.f['eye_y'] - .012)) / .17], 1)
    def lay(s, p, up=.001, n=None):
        """Lays flat face-plane points (x, y) on the face."""
        p = A(p); e = 1e-3; g = s.face_z; zz = g(p[:, 0], p[:, 1]); nn = unit(np.stack([-(g(p[:, 0] + e, p[:, 1]) - g(p[:, 0] - e, p[:, 1])) / (2 * e), -(g(p[:, 0], p[:, 1] + e) - g(p[:, 0], p[:, 1] - e)) / (2 * e), np.ones(len(p))], 1)); return np.c_[p, zz] + A([0, 0, 1]) * np.broadcast_to(up, (len(p),))[:, None], nn
    def eyes_(s):
        f = s.f; E, ex, q = f['eye_y'], f['eye_x'], f['eye']; mm = .001; hx = q['w'] / 2
        # lids in the eye's own millimetres, +x outwards
        hi = curve((-hx, q['in_y']), *[(px * hx, py) for px, py in q['top']], (hx, q['out_y'])); lo = curve((-hx, q['in_y']), *[(px * hx, py) for px, py in q['low']], (hx, q['out_y'])); X = np.linspace(-hx, hx, 41); s.lids = (hi, lo)
        line = curve(*[(px * hx, py) for px, py in q['shut']]) if 'shut' in q else (lambda x: lo(x) + .4); grin = lambda x: lo(x) * .25 + q['grin'] * (1 - (x / hx) ** 2) - 1.0
        bw, bh = q['w'] + 6, 34
        for side, x in SIDES:
            tilt = q.get('tilt', 0); put = lambda P: np.stack([x * (ex + (P[:, 0]) * mm), E + (P[:, 1] + tilt * P[:, 0]) * mm], 1); a = s.area(bw, bh, lambda p, x=x: q['paint'](p, x, hi, lo, hx), 16, 'Eye'); poly = Polygon(np.r_[np.c_[X, hi(X) + .5], np.c_[X, lo(X) - .2][::-1]]).buffer(0); P, F = triangulate(poly, 1.5); V, N = s.lay(put(P), .0007); m = Mesh(V, F if x > 0 else F[:, ::-1], np.c_[x * P[:, 0] / bw + .5, .5 - P[:, 1] / bh], n=N); s.rigid(m, BIP + 'Head'); m.ink[:] = 0; s.add(m, a, 'Eye')
            # upper lash: a crescent on the lid, thick outside, with points
            th = curve(*[(u * hx, t) for u, t in q['lash']]); w0 = q.get('wing', (2.5, 1.2)); top = np.r_[np.c_[X, hi(X) + th(X)], [[hx + w0[0], q['out_y'] + w0[1]]]]; bot = np.r_[np.c_[X, hi(X) - .25], [[hx + w0[0] * .3, q['out_y'] - .6]]]; pl = Polygon(np.r_[top, bot[::-1]]).buffer(0)
            for u, l, d in q.get('spikes', []): c = u * hx; r = .9; b0 = hi(c) + th(c) * .5; pl = pl.union(Polygon([(c - r, b0), (c + d * l, b0 + l), (c + r, b0 - .2)]))
            P, F = triangulate(pl, 1.1); s.lash(P, F, put, x, hi, lo, line, grin, hx, q['lash_c'], .0019)
            for u0, u1, t in q.get('under', []): K = np.linspace(u0 * hx, u1 * hx, 14); g = np.sin(np.linspace(0, pi, 14)) * t; P, F = triangulate(Polygon(np.r_[np.c_[K, lo(K) + .1], np.c_[K, lo(K) - g - .05][::-1]]).buffer(.02), 1.0); s.lash(P, F, put, x, hi, lo, None, None, hx, q.get('under_c', q['lash_c']), .0012)
            for u, l, d in q.get('low_spikes', []): c = u * hx; P, F = triangulate(Polygon([(c - .5, lo(c) + .2), (c + .5, lo(c) + .2), (c + d * l, lo(c) - l)]), .8); s.lash(P, F, put, x, hi, lo, None, None, hx, q['lash_c'], .0012)
            K = np.linspace(-.8 * hx, .97 * hx, 24); g = .15 + .22 * np.sin(np.linspace(.2, pi - .2, 24)); cr = hi(K) + th(K) + q.get('fold', 2.0); P, F = triangulate(Polygon(np.r_[np.c_[K, cr + g], np.c_[K, cr - g][::-1]]), 1.0); s.lash(P, F, put, x, hi, lo, line, grin, hx, q['fold_c'], .0009, .35)
            # the lid is folded away under the lash; closing draws it down over the eye
            U, V_ = np.meshgrid(X, np.linspace(0, 1, 9)); r = hi(U) + 1.8 * (1 - V_); P = np.c_[U.ravel(), r.ravel()]; i = np.arange(9 * 41).reshape(9, 41); F = np.concatenate([np.stack([i[:-1, :-1].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel()], 1), np.stack([i[:-1, :-1].ravel(), i[1:, 1:].ravel(), i[:-1, 1:].ravel()], 1)]); V0, N = s.lay(put(P), .0004); m = Mesh(V0, F if x > 0 else F[:, ::-1], s.face_uv(V0) , n=N); s.rigid(m, BIP + 'Head'); m.ink[:] = 0
            for nm, ln in (('A', lo(U) - .3), ('B', lo(U) - .3)): V1, _ = s.lay(put(np.c_[U.ravel(), (r + (ln - r) * V_).ravel()]), .0014); m.morph[f'Eye_Wink{nm}_{side}'] = V1 - V0
            s.parts.append((m, None, 'Face', None)); bx = q['brow']; c = path([(u * hx, y) for u, y in bx], 24); t = curve(*q['brow_t'])(np.linspace(0, 1, 24)); nn = np.stack([-np.gradient(c[:, 1]), np.gradient(c[:, 0])], 1); nn = unit(nn); P, F = triangulate(Polygon(np.r_[c + nn * t[:, None] / 2, (c - nn * t[:, None] / 2)[::-1]]).buffer(0), 1.0); V0, N = s.lay(put(P), .0016); m = Mesh(V0, F if x > 0 else F[:, ::-1], n=N).dot(.5, .5); s.rigid(m, BIP + 'Head'); m.ink[:] = 0; inner = np.clip(.5 - P[:, 0] / (2 * hx), 0, 1)
            for nm, dy in (('Brow_Angry', -4.2 * inner ** 1.3 + 1.4 * (1 - inner)), ('Brow_Trouble', 4.0 * inner ** 1.4 - 1.0 * (1 - inner))): V1, _ = s.lay(put(P + np.c_[0 * dy, dy]), .0016); m.morph[f'{nm}_{side}'] = V1 - V0
            s.add(m, q['brow_c'], 'Eye')
        s.lips_()
    def lash(s, P, F, put, x, hi, lo, line, grin, hx, col, up, follow=1.0):
        side = 'L' if x > 0 else 'R'; out = np.clip(P[:, 1] - hi(P[:, 0]), 0, 6) * .00055 if line else 0; V0, N = s.lay(put(P), up + out); m = Mesh(V0, F if x > 0 else F[:, ::-1], n=N).dot(.5, .5); s.rigid(m, BIP + 'Head'); m.ink[:] = 0
        if line:
            u = np.clip(P[:, 0], -hx, hx)
            for nm, ln in (('A', line), ('B', grin)): dy = (ln(u) - hi(u)) * follow; V1, _ = s.lay(put(P + np.c_[0 * dy, dy]), up + out * .7); m.morph[f'Eye_Wink{nm}_{side}'] = V1 - V0
            for nm, dy in (('Eye_Wail', -1.6 * smooth(-.2, 1, u / hx) * follow), ('Eye_Hostility', -2.2 * smooth(.3, -1, u / hx) * follow)): V1, _ = s.lay(put(P + np.c_[0 * dy, dy]), up + out); m.morph[nm] = V1 - V0
        s.add(m, col, 'Eye')
    def lips_(s):
        f = s.f; M, w = s.mouth_y, f['mouth_w'] / 2; X = np.linspace(-1, 1, 25); K = f.get('mouth_curve', .5); base = lambda u: M * 1000 + K * (u * u - .35) - .35 * np.exp(-(u / .16) ** 2); t = .32 * (1 - .75 * X ** 2) + .06; mk = lambda c, t0, t1: np.r_[np.c_[X * w, c(X) + t0], np.c_[X * w, c(X) - t1][::-1]]
        def add(P0, col, up, **morphs):
            to = lambda P: np.c_[P[:, 0], P[:, 1]] * .001; n = 25; i = np.arange(n - 1); F = np.concatenate([np.stack([i, 2 * n - 1 - i, 2 * n - 2 - i], 1), np.stack([i, 2 * n - 2 - i, i + 1], 1)]); V0, N = s.lay(to(P0), up); m = Mesh(V0, F, n=N).dot(.5, .5); s.rigid(m, BIP + 'Head'); m.ink[:] = 0
            for k, P in morphs.items(): V1, _ = s.lay(to(P), up); m.morph[k] = V1 - V0
            s.add(m, col, 'Eye')
        smile = lambda u: base(u) + 1.7 * np.abs(u) ** 2.2 - .2; angry = lambda u: base(u) - 1.2 * np.abs(u) ** 2 + .4; o = (1 - X ** 2) ** .6
        opened = np.r_[np.c_[X * w * .8, base(X) + 1.0 * o], np.c_[X * w * .8, base(X) - 4.2 * o][::-1]]; bared = np.r_[np.c_[X * w * 1.05, angry(X) + 1.2 * o], np.c_[X * w * 1.05, angry(X) - 1.6 * o][::-1]]
        add(mk(base, 0 * t, 0 * t), f['mouth_in'], .0008, Mouth_Open01=opened, Mouth_Angry01=bared, Mouth_Smile01=mk(smile, 0 * t, 0 * t)); op_up = lambda u: base(u) + 1.0 * (1 - u ** 2) ** .6
        add(mk(base, t, t * .6), f['mouth_c'], .0012, Mouth_Smile01=mk(smile, t, t * .6), Mouth_Angry01=np.r_[np.c_[X * w * 1.05, angry(X) + 1.2 * o + t], np.c_[X * w * 1.05, angry(X) + 1.2 * o - t * .6][::-1]], Mouth_Open01=np.r_[np.c_[X * w * .8, op_up(X) + t], np.c_[X * w * .8, op_up(X) - t * .6][::-1]])
    def face_paint(s, skin, paint=None, size=1024):
        """Skin colours, and how far round the light must come before each point is lit."""
        from PIL import Image; from scipy.ndimage import gaussian_filter; f = s.f; k = size / .17; X = (np.arange(size) + .5) / k - .085; Y = f['eye_y'] - .012 + .085 - (np.arange(size) + .5) / k; P = Paint(170, 170, size / 170); P.all(skin); E, C, M, N, ex = f['eye_y'], f['chin_y'], s.mouth_y, s.nose_y, f['eye_x']; at = lambda x, y: (85 + x * 1000, 85 - (y - (E - .012)) * 1000); blush = f['blush']
        for x in (-1, 1): cx, cy = at(x * ex * 1.12, E - .021); P.fill(f'M{cx - 15} {cy}a15 8 0 1 0 30 0a15 8 0 1 0 -30 0Z', blush, m=None, glow=None, a=f['blush_a'], blur=6)
        cx, cy = at(0, N); P.fill(f'M{cx - 1.6} {cy - 4.6}L{cx + .5} {cy + 1.2}Q{cx - 1.6} {cy + 2.8} {cx - 3.4} {cy + 1.2}Z', f['nose_c'], m=None, glow=None, a=.85, blur=.3); P.fill(f'M{cx - 3} {cy - 1}a3 2.4 0 1 0 6 0a3 2.4 0 1 0 -6 0Z', blush, m=None, glow=None, a=.28, blur=1.6); w = f['mouth_w'] / 2; cx, cy = at(0, M)
        P.fill(f'M{cx - w * .75} {cy + .3}Q{cx} {cy + 5.6 * f["lip"]} {cx + w * .75} {cy + .3}Z', f['lip_c'], m=None, glow=None, a=.8, blur=.5); P.fill(f'M{cx - w * .7} {cy}Q{cx - w * .3} {cy - 2.6 * f["lip"]} {cx} {cy - 1.4 * f["lip"]}Q{cx + w * .3} {cy - 2.6 * f["lip"]} {cx + w * .7} {cy}Z', f['lip_c'], m=None, glow=None, a=.7, blur=.45); P.fill(f'M{cx - 2} {cy + 2.4}a2 .6 0 1 0 4 0a2 .6 0 1 0 -4 0Z', '#ffffff', m=None, glow=None, a=.35, blur=.4)
        if paint: paint(P, at)
        c = P.pixels()[0][..., :3]; s.tex['Face_c.webp'] = Image.fromarray(c); XX, YY = np.meshgrid(X, Y); w = s.fw(YY); z = s.base_z(np.clip(XX, -w * .995, w * .995), YY) + .7 * s.bumps(XX, YY); z = gaussian_filter(z, 9); gy, gx = np.gradient(z, 1 / k); nx, nz = -gx, np.ones_like(gx); far = np.arctan2(nz, -nx)  # the light goes to the figure's left (+x): lit until it is behind the normal
        th = np.clip(far, 0, pi); field = .5 - .5 * np.cos(th); field = np.clip(gaussian_filter(field, 3), .006, 1); s.tex['Face_s.webp'] = Image.fromarray(np.repeat((field * 255).astype(np.uint8)[..., None], 3, 2)); s.mat('Face', dict(_MainTex='Face_c.webp', _FaceMapTex='Face_s.webp'), col=dict(_OutlineColor=list(hexc(f['line'])))); s.mat('Eye', node='Pupil')


WOMAN = dict(hip=.94, waist_y=1.12, neck=1.41, head=1.5, lean=.0, waist=.078, chest=.105, hips=.118, bust=.058, neck_r=.034, soft=.011, shoulder=.128, shoulder_y=1.385, delt=.042, arm_angle=27, upper=.245, fore=.225, arm=(.033, .029, .031, .021), hand=.95, finger=.0074, hip_x=.068, knee_x=.075, ankle_x=.08, knee=.52, ankle=.095, heel=.0, toe=.03, foot=1.0, leg=(.076, .064, .046, .046, .027))
FACE = dict(eye_y=1.59, chin_y=1.5, crown_y=1.712, width=.0665, chin_w=.0125, jaw=.815, z=.012, nose=.0112, nose_y=.063, mouth=.036, mouth_w=17, eye_x=.0335, socket=.0028, flat=2.35, lip=1.0, blush='#ff9c94', blush_a=.2, nose_c='#e08f86', lip_c='#f0a59c', mouth_c='#b8625c', mouth_in='#8a3a40', line='#a0604c')


def iris(col_top, col_mid, col_low, rim, pupil='#141826', r=(6.6, 8.6), at=(0, .3), sclera='#f7f8ff', shade='#aab0d0', spark='#ffffff', slit=None, extra=None, late=None):
    """Painter for one eye: white, iris in layers, pupil, lights, and the lash's shadow."""
    def paint(p, x, hi, lo, hx):
        cx, cy = p.w / 2 + x * at[0], p.h / 2 - at[1]; X = np.linspace(-hx - 2, hx + 2, 40); p.all(sclera); el = lambda k, dx=0, dy=0: f'M{cx - r[0] * k + dx} {cy + dy}a{r[0] * k} {r[1] * k} 0 1 0 {2 * r[0] * k} 0a{r[0] * k} {r[1] * k} 0 1 0 {-2 * r[0] * k} 0Z'
        p.fill(el(1.0), rim); p.grad([(0, col_top), (.45, col_mid), (1, col_low)], el(.9), (0, cy - r[1]), (0, cy + r[1])); p.fill(el(.62, 0, .3), mixc(col_top, col_mid, .45), a=.75, blur=.5); p.fill(el(.40, 0, -.2) if slit is None else el(slit), pupil, blur=.12)
        g = skia.Path(); g.addPath(p.path(el(.84))); p.fill(f'M{cx - r[0]} {cy + r[1] * .25}Q{cx} {cy + r[1] * 1.25} {cx + r[0]} {cy + r[1] * .25}L{cx + r[0]} {cy + r[1]}L{cx - r[0]} {cy + r[1]}Z', col_low, a=.85, blur=.8, clip=el(.86)); p.fill(f'M{cx - r[0] * .45} {cy + r[1] * .55}a{r[0] * .45} {r[1] * .2} 0 1 0 {r[0] * .9} 0a{r[0] * .45} {r[1] * .2} 0 1 0 {-r[0] * .9} 0Z', mixc(col_low, '#ffffff', .55), a=.8, blur=.5, clip=el(.9))
        if extra: extra(p, cx, cy, r)
        up = lambda k: np.c_[np.r_[X, X[::-1]] * x + p.w / 2, p.h / 2 - np.r_[hi(X) - k, hi(X[::-1]) + 8]]; p.fill(up(2.4), shade, a=.75, blur=.35); p.fill(up(3.4), rim, a=.45, blur=.7, clip=el(.99))
        if spark: p.fill(f'M{cx - 4.1} {cy - 3.4}a1.75 2.2 0 1 0 3.5 0a1.75 2.2 0 1 0 -3.5 0Z', spark); p.circle(cx + 2.7, cy + 3.3, .85, spark)
        if late: late(p, cx, cy, r)
    return paint
def ear(k=1.0, elf=0.0):
    """An ear standing on the side of the head (left side); `elf` metres of point."""
    if elf: o = outline((0, -.012), (.012, -.020, .003, -.022), (elf, .018 * k, elf * .55, -.012), (.03, .024 * k, elf * .45, .026 * k), (0, .016, .012, .03 * k)); m = plate(o, .0035, .003, .9); m.v[:, 2] -= .35 * m.v[:, 0]; return m
    o = outline((0, -.018), (.012, -.022, .003, -.026), (.016, .012, .022, -.006), (.004, .026, .02, .03), (-.004, .012, -.004, .024)) * k; return plate(o, .004, .003, .9)


class Dressed(Person):
    """Hair and clothes: the parts most people here share."""
    def h(s, x, y, z): return A([x * .001, s.f['eye_y'] + y * .001, s.f['z'] + z * .001])
    def hair_setup(s, centre=(0, 35, -14), radius=(92, 128, 118)): s.hc = s.h(*centre); s.hr = A(radius) * .001; s.locks = 0
    def sk(s, az, el, k=1.0): a, e = math.radians(az), math.radians(el); return s.hc + s.hr * k * A([math.sin(a) * math.cos(e), math.sin(e), math.cos(a) * math.cos(e)])
    def sw(s, l, phi, k=1.0):
        """A place on hair combed straight back: `l` runs -1..1 across the head, `phi` from the brow (0) over the crown (90) to the nape (180 and on)."""
        q = math.sqrt(max(0, 1 - l * l)); f = math.radians(phi); return s.hc + s.hr * k * A([l, q * math.sin(f), q * math.cos(f)])
    def cap(s, area, low, k=.93):
        """The hair lying on the skull; `low(azimuth)` is the elevation of the hairline."""
        a = np.linspace(-180, 180, 49); v = np.linspace(0, 1, 20); P = A([[s.sk(q, 90 + (low(abs(q)) - 90) * t, k) for q in a] for t in v]); m = grid(P, flip=True); m.uv = np.stack([np.tile(np.abs((a + 180) / 45 % 2 - 1) * .2 + .025, 20), np.repeat(v, 49) * .6], 1); s.rigid(m, BIP + 'Head'); return s.add(m, area, s.hair_mat)
    hair_mat = 'Hair'; valley = .75
    def hair_shade(s, shade, line): s.mat('Hair', col=dict(_FirstShadowMultColor=list(shade), _OutlineColor=list(hexc(line))))
    def lock(s, pts, w, t, area, bones=None, n=None, taper=((0, .55), (.25, 1), (.65, .85), (1, .02)), root='head', up=None, v=(0, 1), seg=7, sharp=.0, twist=0.0, hold=0):
        """One lock of hair through `pts`, `w` wide and `t` thick (mm). `bones` gives it a swinging chain of that many bones, the first `hold` of them fast to the head."""
        P = path(pts, n or max(10, int(np.linalg.norm(np.diff(A(pts), axis=0), axis=1).sum() / .013))); N = unit((P - s.hc) * [1, .35, 1]) if up is None else up(P) if callable(up) else np.broadcast_to(up, P.shape)
        if twist: T = unit(np.gradient(P, axis=0)); N = A([rot(T[i], twist * i / len(P)) @ N[i] for i in range(len(P))])
        f = curve(*taper); r = s.rng.integers(0, 4) * .25; m = strand(P, lambda k: f(k) * w * .001, lambda k: np.maximum(f(k), .05) ** .8 * t * .001, N, seg=seg, u=(r + .004, r + .246), sharp=sharp, valley=s.valley); m.uv[:, 1] = v[0] + (v[1] - v[0]) * m.uv[:, 1]; s.locks += 1
        if isinstance(bones, int): q = path(pts, bones * 4)[::4][:bones]; c = s.chain(f'Bone_HairSide{s.locks:02d}', BIP + 'Head' if root == 'head' else root, q[:hold]); c = c + s.chain(f'Bone_Hair{s.locks:02d}', c[-1] if c else BIP + 'Head' if root == 'head' else root, q[hold:]); s.hang(m, c)
        elif bones: s.hang(m, bones)
        else: s.rigid(m, BIP + 'Head' if root == 'head' else root)
        s.soften(m); return s.add(m, area, s.hair_mat, ink=.45)
    def soften(s, m, k=.7):
        """Lights hair as one mass: normals lean towards the head's own roundness. The ink keeps the true ones."""
        o = m.v - s.hc; o[:, 1] = np.maximum(o[:, 1], -.02) * .8; m.hull = m.n.copy(); k = (k * smooth(.42, .20, np.linalg.norm(m.v - s.hc, axis=1)))[:, None]; m.n = unit(m.n * (1 - k) + unit(o) * k)
    def hair_paint(s, base, dark, light, tip=None, gloss=None, ring=.3, h=30, n=70, seed=5, tip_at=.6, tip_end=1.0, w=12, ink=None, lines=1.0):
        """Four drawn locks side by side: dark in the grooves, strand lines rising from the tips, light on the crown."""
        r = np.random.default_rng(seed); shade = .84; ink = ink or mixc(dark, '#000000', .25); tip = tip or mixc(base, dark, .15)
        def paint(p):
            p.all(base, CLOTH, shade); p.grad([(0, mixc(base, dark, .35)), (.13, base), (tip_at, base), (tip_end, tip), (1, tip)]); W = p.w / 4; under = lambda y: mixc(dark, tip, .55 * float(smooth(tip_at, tip_end, y / h)))
            for k in range(4):
                x0 = k * W; box = [(x0, 0), (x0 + W, 0), (x0 + W, h), (x0, h)]
                for _ in range(5): x = x0 + r.uniform(.12, .88) * W; q = r.uniform(.08, .22) * W; a, b = sorted(r.uniform(0, 1.1, 2) * h); p.fill([(x, a), (x + q, (a + b) / 2), (x, b), (x - q, (a + b) / 2)], light if _ % 2 else dark, m=None, glow=None, a=r.uniform(.10, .24), blur=.12, clip=box)
                for d in (0, 1): X = x0 + d * W; p.fill([(X - .30, 0), (X + .30, 0), (X + .22, h * .6), (X + .34, h), (X - .34, h), (X - .22, h * .6)], dark, m=None, glow=None, a=.75, blur=.12, clip=box); p.line([(X, 0), (X, h)], .10, ink, m=None, glow=None, a=.55 * lines, clip=box)
                for u in np.linspace(.2, .8, 4) + r.uniform(-.07, .07, 4):  # a strand line: fine at its top, open at the tip
                    x = x0 + u * W; y0 = r.uniform(.30, .72) * h; q = r.uniform(.05, .11); dx = r.uniform(-.2, .2); p.fill(f'M{x + dx} {y0}Q{x + dx * .3 + q * .5} {(y0 + h) / 2} {x + q} {h}L{x - q} {h}Q{x + dx * .3 - q * .2} {(y0 + h) / 2} {x + dx} {y0}Z', under(h * .9), m=None, glow=None, a=.8 * lines, clip=box); p.fill([(x + .10, y0 + 1), (x + .34, (y0 + h) / 2), (x + .12, h)], light, m=None, glow=None, a=.35, blur=.04, clip=box)
                for u in r.uniform(.1, .9, 2): x = x0 + u * W; y1 = r.uniform(.12, .30) * h; p.fill([(x - .05, 0), (x + .05, 0), (x, y1)], dark, m=None, glow=None, a=.7 * lines, clip=box)
                if gloss:
                    y = ring * h; m_ = 7; e = [r.uniform(.5, 2.0) if i % 2 else r.uniform(-.1, .3) for i in range(m_ * 2 + 1)]; f = [r.uniform(.5, 1.7) if i % 2 else r.uniform(.05, .3) for i in range(m_ * 2 + 1)]; X = x0 + W * np.linspace(.10, .90, m_ * 2 + 1); arch = .5 * np.sin(np.linspace(0, pi, m_ * 2 + 1)); p.fill([(a, y - b - c) for a, b, c in zip(X, e, arch)] + [(a, y + b * .6 - c) for a, b, c in zip(X[::-1], f[::-1], arch)], gloss, a=.85)
                    p.fill([(x0, y - 1.2), (x0 + W, y - 1.2), (x0 + W, y + 1.4), (x0, y + 1.4)], gloss, m=None, glow=None, a=.22, blur=.7, clip=box)
        return s.area(w, h, paint, 18, s.hair_mat)
    def smiling(s):
        """Leaves the eyes shut in a smile, for someone who never opens them here."""
        for m, *_ in s.parts:
            for q in 'LR':
                if f'Eye_WinkB_{q}' in m.morph: m.v = m.v + m.morph[f'Eye_WinkB_{q}']
            for k in m.morph:
                if k.startswith('Eye_'): m.morph[k] = np.zeros_like(m.v)
    # skirts
    def flare(s, ang, y, waist, spread, cz=0.0, y0=None, over=.004):
        """Point on a skirt: `waist` half-widths at height y0, widening by `spread(drop)` metres."""
        y0 = y0 if y0 is not None else s.d['waist_y']; ang, y = np.broadcast_arrays(np.asarray(ang, float), np.asarray(y, float)); e = spread(np.maximum(y0 - y, 0)); sa, ca = np.sin(ang), np.cos(ang); R = np.hypot(sa * (waist[0] + e), ca * (waist[1] + e)); B = s.round_(ang, y) + over; k = .006; R = np.where(y > y0 - .12, np.logaddexp(R / k, B / k) * k, np.maximum(R, B)); return np.stack([sa * R, y, cz + ca * R], -1)
    def round_(s, ang, y):
        """How far the body reaches from its axis, by angle and height."""
        if not hasattr(s, 'rtab'):
            from scipy.interpolate import RegularGridInterpolator; S = s.solid.pick(['torso']); a = np.linspace(-pi, pi, 73); h = np.linspace(s.d['hip'] - .09, s.d['shoulder_y'], 60); H_, A_, R_ = np.meshgrid(h, a, np.linspace(0, .3, 61), indexing='ij'); v = S(np.stack([np.sin(A_) * R_, H_, np.cos(A_) * R_], -1)); i = np.clip(np.argmax(v > 0, 2), 1, 60); g = lambda j: np.take_along_axis(v, j[..., None], 2)[..., 0]; q = .005 * (i - 1 + np.clip(-g(i - 1) / (g(i) - g(i - 1)), 0, 1)); q[h < s.d['hip'] - .06] = 0; s.rtab = RegularGridInterpolator((h, a), q, bounds_error=False, fill_value=0.0)
        y, a_ = np.broadcast_arrays(np.asarray(y, float), (np.asarray(ang, float) + pi) % (2 * pi) - pi); return s.rtab(np.stack([y.ravel(), a_.ravel()], -1)).reshape(y.shape)
    def skirt_chains(s, prefix, angles, point, n=3, parent=BIP + 'Pelvis'): return [s.chain(f'Bone_Skirt{prefix}{i:02d}', parent, [point(a, (j + .15) / n) for j in range(n)]) for i, a in enumerate(angles)]
    def fan_at(s, m, chains, angles, ang, t, root=BIP + 'Pelvis'): return s.fan(m, chains, np.interp(ang, angles, np.linspace(0, 1, len(angles))), t, root)
    def cloth(s, fn, a, nu, nv, area, chains=None, angles=None, lining=None, root=BIP + 'Pelvis', thick=0, t=(0, 1), **k):
        """A panel of skirt: fn(angle, v) gives its points."""
        U, V = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv)); G = a[0] + (a[1] - a[0]) * U; P = fn(G, V); m = grid(P, uv=np.stack([U, V], -1), uv1=np.stack([U, V], -1)); m.P = P
        if (m.n * (m.v * [1, 0, 1])).sum() < 0: m.f = m.f[:, ::-1]; m.n = -m.n
        if chains: s.fan_at(m, chains, angles, G.ravel(), t[0] + (t[1] - t[0]) * V.ravel(), root)
        else: s.rigid(m, root)
        return s.add(m, area, lining=area if lining is None else lining, **k)
    def fit_top(s, m, k):
        """Hands the upper part of a coat (where k is 0) to the trunk, so it moves with the shoulders."""
        n, W = s.solid.pick(['torso']).weights(m.v, 1.6); J = np.zeros((len(m.v), len(s.bone_names))); np.add.at(J, (np.arange(len(m.v))[:, None], m.J), m.W * np.asarray(k)[:, None])
        for i, b in enumerate(n): J[:, s.bone_names.index(b)] += W[:, i] * (1 - np.asarray(k))
        i = np.argsort(-J, 1)[:, :4]; w = np.take_along_axis(J, i, 1); m.J, m.W = i, w / w.sum(1, keepdims=True); return m
    def trim(s, m, side, w, h, area, inset=0, lift=0.0, mat='Body', ridge=True, sel=None):
        """Edging sewn along one side of a cloth, moving with it."""
        P, N = edge(m, side, inset); i = np.arange(m.P.shape[0] * m.P.shape[1]).reshape(m.P.shape[:2]); ix = {'top': i[inset], 'bottom': i[-1 - inset], 'left': i[:, inset], 'right': i[:, -1 - inset]}[side]
        if sel: a, b = int(sel[0] * len(P)), int(np.ceil(sel[1] * len(P))); P, N, ix = P[a:b], N[a:b], ix[a:b]
        t = band(P, N, w, h, lift, ridge); near = cKDTree(P).query(t.v)[1]; t.J, t.W = m.J[ix[near]], m.W[ix[near]]; return s.add(t, area, mat, ink=.4)
    def pin(s, orn, m, uv, area, up=(0, 1, 0), lift=.002, k=1.0, mat='Body', turn=0.0):
        """Fixes an ornament (made facing +z) to a place on a cloth, upright along `up`."""
        p, n = on(m, uv); f = basis(n, up) @ rot((0, 0, 1), turn); i = cKDTree(m.v).query(p)[1]; o = orn.at(f, p + n * lift, k); o.J = np.repeat(m.J[i:i + 1], len(o.v), 0); o.W = np.repeat(m.W[i:i + 1], len(o.v), 0); return s.add(o, area, mat, ink=.4)
    def place(s, orn, bone, at, area, m=None, k=1.0, mat='Body', ink=.4): o = orn.at(m, at, k); s.rigid(o, bone); return s.add(o, area, mat, ink=ink)
    def shaded(s, area_mat='Skin', shade=(.83, .5, .455), line='#8a4a38'): s.mat(area_mat, col=dict(_FirstShadowMultColor=list(shade), _OutlineColor=list(hexc(line)))); return area_mat
    def neck_shadow(s, m, top, low): m.tint = 1 - smooth(low, top, m.v[:, 1]) * (np.abs(m.v[:, 0]) < .06); return m

    # panels, crystals, braids, fur
    def panel(s, a0, a1, top, hem, spread, area, chains=None, ang=None, nu=18, nv=24, waist=(.07, .055), y0=None, lift=0.0, reach=(1.0, 0.0), lining=None, root=BIP + 'Pelvis', mat='Body', bend=None, **k):
        """Free-hanging cloth between the angles a0(v) and a1(v), from `top(u)` down to `hem(u)`; spread(drop, angle) opens it."""
        F = lambda f, x: f(x) if callable(f) else np.full_like(x, f); U, V = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv)); G = F(a0, V) + (F(a1, V) - F(a0, V)) * U; T = F(top, U); Y = T + (F(hem, U) - T) * V
        P = s.flare(G, Y, waist, lambda d: spread(d, G) + lift, y0=y0, over=lift + .003); P = P if bend is None else bend(P, U, V); m = grid(P, uv=np.stack([U, V], -1), uv1=np.stack([U, V], -1)); m.P = P
        if (m.n * (m.v * [1, 0, 1])).sum() < 0: m.f = m.f[:, ::-1]; m.n = -m.n
        if chains: s.fan_at(m, chains, ang, G.ravel(), np.clip((reach[0] - m.v[:, 1]) / (reach[0] - reach[1]), 0, 1), root)
        else: s.rigid(m, root)
        return s.add(m, area, mat, lining=area if lining is None else lining, **k)
    def hug(s, a0, a1, top, hem, area, mat='Body', lift=.004, nu=16, nv=24, **k):
        """Cloth lying close to the trunk between two seams that may wander."""
        F = lambda f, x: f(x) if callable(f) else np.full_like(x, f); U, V = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv)); G = F(a0, V) + (F(a1, V) - F(a0, V)) * U; T = F(top, U); Y = T + (F(hem, U) - T) * V; R = s.round_(G, Y) + lift; P = np.stack([np.sin(G) * R, Y, np.cos(G) * R], -1); uv = np.stack([U, V], -1); m = grid(P, uv=uv, uv1=uv); m.P = P
        if (m.n * (m.v * [1, 0, 1])).sum() < 0: m = flip_(m)
        s.fit(m, s.solid.pick(['torso'])); return s.add(m, area, mat, **k)
    def drape(s, name, top, low, area, lining=None, sag=(0, 0, 0), nu=12, nv=22, root=BIP + 'Spine2', ends=(0, 1), links=5, way=1.0, mat='Body', folds=None, **k):
        """A cape leaf between a line at the shoulders and a line at the hem (each a list of points), swinging from chains at both edges."""
        a, b = path(top, nu), path(low, nu); V = np.linspace(0, 1, nv)[:, None, None]; W = V ** way; P = a[None] * (1 - W) + b[None] * W + A(sag) * np.sin(np.clip(V, 0, 1) * pi); P = P if folds is None else P + folds(np.linspace(0, 1, nu)[None, :], V[..., 0])[..., None] * unit(np.cross(b[-1] - b[0], b[0] - a[0])); uv = np.stack(np.meshgrid(np.linspace(0, 1, nu), V[:, 0, 0]), -1); m = grid(P, uv=uv, uv1=uv); m.P = P; out = unit(P.reshape(-1, 3) * [1, 0, 1])
        if (m.n * out).sum() < 0: m = flip_(m)
        ch = [s.chain(f'Bone_{name}{"ABC"[i]}', root, P[np.linspace(0, nv - 1, links * 2 + 1).astype(int)[1::2], int(e * (nu - 1))]) for i, e in enumerate(ends)]; s.fan(m, ch, np.tile(np.linspace(0, 1, nu), nv), np.repeat(V[:, 0, 0], nu), root); s.add(m, area, mat, lining=lining, **k); return m, ch
    def sheet2(s, poly, z, step, area, rig, mat='Body', back=None, back_mat='Body', gap=.006, holes=()):
        """A shaped cloth drawn as a flat outline (x, y) and bent in depth by z(x, y); `back` paints its other side."""
        g = Polygon(A(poly)[:, :2]).buffer(0)
        for h_ in holes: g = g.difference(Polygon(A(h_)[:, :2]))
        q, f = triangulate(g, step); x0, y0, x1, y1 = g.bounds; uv = np.c_[(q[:, 0] - x0) / (x1 - x0), (y1 - q[:, 1]) / (y1 - y0)]; v = np.c_[q, z(q[:, 0], q[:, 1])]; m = Mesh(v, f, uv); m = m if m.n[:, 2].sum() > 0 else flip_(m); m.uv1 = uv.copy(); m.keep1 = True; rig(m); s.add(m, area, mat, ink=.35)
        if back is not None: b = Mesh(v - m.n * gap, m.f[:, ::-1], uv.copy()); b.n = -m.n; rig(b); s.add(b, back, back_mat, ink=.35)
        return m, (x0, y0, x1, y1), g
    def facet(s, poly, apex=(0, 0), depth=.006, tip='#d4f2ff', root='#5a78f0', line='#f4fdff', lw=None, spine=None, mat='Crystal', glow=.55, ppc=None, back=1.0):
        """A cut stone of any outline: ridges run to the raised apex (or spine), edges catch the light. Returns mesh and area."""
        q = A(poly, float); area2 = (q[:, 0] * np.roll(q[:, 1], -1) - np.roll(q[:, 0], -1) * q[:, 1]).sum(); q = q if area2 > 0 else q[::-1]; n = len(q); lo, hi = q.min(0), q.max(0); sp = A([apex] if spine is None else spine, float); near = np.argmin(np.linalg.norm(q[:, None] - sp[None], axis=2), 1); v = np.vstack([np.c_[q, 0 * q[:, 0]], np.c_[sp, np.full(len(sp), depth)], np.c_[sp, np.full(len(sp), -depth * back)]]); K = len(sp); f = []
        for i in range(n):
            j = (i + 1) % n; a, b = n + near[i], n + near[j]; f += [(i, j, b), (j, i, b + K)]
            if a != b: f += [(i, b, a), (i, a + K, b + K)]
        uv = np.c_[(v[:, 0] - lo[0]) / (hi[0] - lo[0]), (hi[1] - v[:, 1]) / (hi[1] - lo[1])]; m = Mesh(v, f, uv, hard=True); W, H = (hi - lo) * 100; res = ppc or min(48, max(9, 150 / max(W, H))); at = lambda p_: ((p_[0] - lo[0]) * 100, (hi[1] - p_[1]) * 100); lw = lw or .036 * math.sqrt(abs(area2) / 2) * 100; far = max(np.linalg.norm(q[i] - sp[near[i]]) for i in range(n))
        def paint(P):
            P.all(mixc(tip, root, .4), GLOSS, glow=.34)
            for i in range(n):
                j = (i + 1) % n; e = unit(q[j] - q[i]); t = float(e[1] * -.45 + -e[0] * .85); a, b = sp[near[i]], sp[near[j]]; o = q[i] if np.linalg.norm(q[i] - a) > np.linalg.norm(q[j] - b) else q[j]; w = np.linalg.norm(o - b) / far; d = lambda c: mixc(c, '#ffffff', .30 * t) if t > 0 else mixc(c, root, -.38 * t); P.grad([(0, d(root)), (1, d(mixc(root, tip, w)))], [at(q[i]), at(q[j]), at(b), at(a)], at(b), at(o), m=GLOSS, glow=.34)
            for i in range(n): P.line([at(q[i]), at(sp[near[i]])], lw * .4, line, a=.65, glow=glow * .5)
            P.line([at(z) for z in q], lw * 1.5, line, closed=True, glow=glow)
        key = (tuple(map(tuple, np.round(q, 5))), tip, root, line, mat, lw); s.cuts = getattr(s, 'cuts', {})
        if key not in s.cuts: s.cuts[key] = s.area(W, H, paint, res, mat)
        return m, s.cuts[key]
    def cut(s, poly, bone, at, m=None, k=1.0, **o):
        """Makes a stone and fixes it to a bone."""
        mat = o.get('mat', 'Crystal'); g, a = s.facet(poly, **o); return s.place(g, bone, at, a, m, k, mat, ink=.25)
    def braid(s, pts, w, t, n, area, bone=None, bones=None, up=None, twist=0.0, taper=None):
        """Three strands crossing: plump lobes laid alternately along a path."""
        P = path(pts, n * 4 + 5); N = unit((P - s.hc) * [1, .5, 1]) if up is None else np.broadcast_to(A(up, float), P.shape); T, S, N = frames(P, N); f = taper or (lambda k: 1.0)
        for i in range(n * 2):
            sd = 1 if i % 2 else -1; c = i * 2; k = c / (len(P) - 1); W, D = w * .001 * f(k), t * .001 * f(k); g = lambda j, a, b: P[min(c + j, len(P) - 1)] + S[min(c + j, len(P) - 1)] * sd * W * a + N[min(c + j, len(P) - 1)] * D * b
            q = path([g(0, .34, .05), g(1, .52, .35), g(2, .34, .62), g(4, .0, .45), g(5, -.16, .0)], 9); m = strand(q, lambda z: W * .62 * np.sin(np.clip(z * .9 + .07, 0, 1) * pi) ** .55, lambda z: D * .55 * np.sin(np.clip(z * .9 + .07, 0, 1) * pi) ** .5, N[min(c + 2, len(P) - 1)], 7, 2, u=(.25 * (i % 4) + .004, .25 * (i % 4) + .246), valley=s.valley); m.uv[:, 1] = .3 + .25 * m.uv[:, 1]
            if bones: s.hang(m, bones)
            else: s.rigid(m, bone or BIP + 'Head')
            s.soften(m, .5); s.add(m, area(i / (n * 2 - 1)) if callable(area) else area, s.hair_mat, ink=.4)
    def fur(s, col='#f6f8ff', dark='#c4cfee', n=1, length=None):
        """The material for fur: a coat drawn in layers over any mesh added with mat='Fur'."""
        from PIL import Image; r = np.random.default_rng(3); N = 128; h = np.zeros((N, N))
        for _ in range(1500): x, y = r.integers(0, N, 2); q = r.uniform(.45, 1); [h.__setitem__(((y + j) % N, (x + i) % N), max(h[(y + j) % N, (x + i) % N], q * (1 - .28 * math.hypot(i, j)))) for i in (-1, 0, 1) for j in (-1, 0, 1)]
        s.tex['fur.webp'] = Image.fromarray((h * 255).astype(np.uint8)).convert('RGB'); s.tex['full.webp'] = Image.new('RGB', (8, 8), 'white'); s.mat('Fur', dict(_ShellHeight='fur.webp', _ShellMask='full.webp'), node='Fur'); g = np.random.default_rng(8)
        return s.area(20, 20, lambda P: (P.all(col), [P.fill([(x, y), (x + .5, y + .2), (x + .1, y + 2.2)], dark, a=.5, blur=.2) for x, y in g.uniform(0, 20, (90, 2))]), 6, 'Fur')
    def ribbon(s, pts, w, area, chain=None, bone=None, up=(0, 0, -1), seg=5, n=30, t=.0012, mat='Body', lining=None, root=None):
        """A flat band along a path; `w` may vary along it. Its drawing runs from the first point to the last."""
        P = path(pts, n); T, S, N = frames(P, up if np.ndim(up) == 2 else np.broadcast_to(A(up, float), P.shape)); k = np.linspace(0, 1, n); W = np.broadcast_to(w(k) if callable(w) else w, (n,)) / 2; X = np.linspace(-1, 1, seg); R = P[:, None] + S[:, None] * (W[:, None] * X)[..., None]; uv = np.stack([np.broadcast_to((X + 1) / 2, (n, seg)), np.broadcast_to(k[:, None], (n, seg))], -1); m = grid(R, uv=uv, uv1=uv); m.P = R
        if (m.n * np.repeat(N, seg, 0)).sum() < 0: m.f = m.f[:, ::-1]; m.n = -m.n
        if chain: s.hang(m, chain, root=root)
        else: s.rigid(m, bone)
        return s.add(m, area, mat, lining=area if lining is None else lining, ink=.4)
    def bow(s, bone, at, area, k=1.0, m=None, loop=(.055, .032), knot=None, tails=True, chain=None, waist=.32, puff=.32, rise=.16):
        """Two hollow loops that open outwards from the knot, and two tails, facing +z."""
        W, H = loop; f = np.eye(3) if m is None else m; parts = []; U, V = np.meshgrid(np.linspace(0, 1, 12), np.linspace(-1, 1, 11)); hh = H * (waist + (1 - waist) * U ** .8) * (1 - .10 * smooth(.85, 1, U)); fold = .05 * H * np.sin(V * 7) * (1 - U)
        for x in (1, -1):
            for z in (1, -1): g = grid(np.stack([x * W * U * (1 - .10 * V ** 2), hh * V + H * rise * U ** 1.4, z * (H * puff * np.sin(np.clip(U * .96 + .04, 0, 1) * pi) ** .7 * (1 - .55 * V ** 2)) + fold], -1), uv=np.stack([(V + 1) / 2, U * .9], -1)); parts.append(g if (g.n[:, 2] * z).sum() > 0 else flip_(g))
            if tails: parts.append(strand(path([(0, 0, 0), (x * W * .35, -H * .8, .006), (x * W * .55, -H * 2.0, .003)], 10), lambda z: H * (.35 + .55 * z), .002, (0, .1, 1), 5, 1))
        parts.append(ball(H * .3, 10, (.8, 1.1, .7)).at(t=(0, 0, H * .18)))
        for i, q in enumerate(parts): q.uv = q.uv * [1, .9] + [0, .05]; s.place(q, bone, at, (knot or area) if i == len(parts) - 1 else area, f, k)


def flip_(m): m.f = m.f[:, ::-1]; m.n = -m.n; return m
def bent(m, k, x0=0.0): m.v[:, 2] -= k * (m.v[:, 0] + x0) ** 2; m.n = m.normals(); return m
def lathe(profile, seg=4, hard=True):
    """Turned (or, with few sides, cut) from a profile of (height, radius)."""
    m = grid(A([[(math.sin(a) * r, y, math.cos(a) * r) for a in np.arange(seg) * 2 * pi / seg] for y, r in profile]), True); m = m if (m.n * (m.v - m.v.mean(0)) * [1, .1, 1]).sum() > 0 else flip_(m); return Mesh(m.v, m.f, m.uv, hard=True) if hard else m
def lay_on(s, P, side=1, off=.004):
    S = s.solid.pick(['torso', 'neck']); z = np.linspace(.2, 0, 80) * side; out = P.copy()
    for i, p_ in enumerate(P): d = S(np.c_[np.full(80, p_[0]), np.full(80, p_[1]), z]) - off; j = np.argmax(d < 0); k = d[j - 1] / (d[j - 1] - d[j]) if j else 0; out[i, 2] = z[j - 1] + (z[j] - z[j - 1]) * k if j else 0
    return out
def shoe(p, side, x, upper, sole, heel=.03, block=True, toe=None, tall=.0):
    """A shoe built round the foot: vamp, toecap, sole and heel."""
    an, to = p.where(f'{BIP}{side} Foot'), p.where(f'{BIP}{side} Toe0'); f = p.d['foot']; tip = to + A([x * .004, -.012, .062 * f]); back = A([an[0], an[1] - .035, -.052 * f]); n = 26; k = np.linspace(0, 1, n); mid = np.stack([np.interp(k, [0, .6, 1], [back[0], to[0], tip[0]]), 0 * k, np.interp(k, [0, .6, 1], [back[2], to[2], tip[2]])], 1); y_s = curve((0, heel), (.18, heel), (.55, .010), (.7, .006), (1, .009))(k); top = curve((0, .085), (.12, .098), (.28, .09), (.42, .064), (.6, .047), (.82, .034), (1, .012))(k) * f + tall * 0; w = curve((0, .010), (.08, .024), (.25, .027), (.45, .029), (.68, .036), (.86, .028), (.96, .015), (1, .004))(k) * f; R = []
    for i in range(n): b = np.linspace(-pi / 2, 1.5 * pi, 19); c, q = np.cos(b), np.sin(b); h = top[i] - y_s[i]; R.append(np.stack([mid[i, 0] + w[i] * np.sign(c) * np.abs(c) ** .75, y_s[i] + h * np.clip(.5 + .5 * q, 0, 1) ** .9, mid[i, 2] + 0 * c], 1))
    m = grid(A(R)); m = m if (m.n * (m.v - m.v.mean(0))).sum() > 0 else flip_(m); names = [f'{BIP}{side} Foot', f'{BIP}{side} Toe0']; t = smooth(to[2] - .02, to[2] + .015, m.v[:, 2]); p.rig(m, names, np.stack([1 - t, t], 1))
    def paint(P): W, H = P.w, P.h; P.all(upper); P.fill([(0, H * .80), (W * .30, H * .78), (W * .5, H * .58), (W * .70, H * .78), (W, H * .80), (W, H), (0, H)], toe or '#c48a5c', m=METAL); P.line([(0, H * .80), (W * .30, H * .78), (W * .5, H * .58), (W * .70, H * .78), (W, H * .80)], .12, '#4a2c24')
    p.add(m, p.area(16, 20, paint, 9))
    S = np.stack([np.c_[mid[:, 0] - w - .002, y_s, mid[:, 2]], np.c_[mid[:, 0] - w - .002, y_s - .007, mid[:, 2]], np.c_[mid[:, 0] + w + .002, y_s - .007, mid[:, 2]], np.c_[mid[:, 0] + w + .002, y_s, mid[:, 2]]], 1); q = grid(S); q = q if (q.n[:, 1] * (q.v[:, 1] - S[:, :, 1].mean())).sum() > -1e9 and q.n[len(q.v) // 2 * 1][1] < 0 else flip_(q); t = smooth(to[2] - .02, to[2] + .015, q.v[:, 2]); p.rig(q, names, np.stack([1 - t, t], 1)); p.add(q, sole)
    r0, r1 = (.021, .018) if block else (.017, .006); hy = np.linspace(0, 1, 5); hc = A([back[0], 0, back[2] + .024 * f]); H = [[hc + [math.cos(b) * lerp(r0, r1, t_), heel * (1 - t_) - .006 * t_, math.sin(b) * lerp(r0, r1, t_) * 1.1 - (.0 if block else -.008 * t_)] for b in np.linspace(0, 2 * pi, 14, endpoint=False)] for t_ in hy]; H.append([hc + [0, -.006, 0]] * 14); h_ = grid(A(H), True); h_ = h_ if (h_.n * (h_.v - h_.v.mean(0))).sum() > 0 else flip_(h_); p.rigid(h_, names[0]); p.add(h_, sole)
def heel(p, side, x, upper, sole, high=None):
    """A court shoe on a tall, thin heel."""
    an, to = p.where(f'{BIP}{side} Foot'), p.where(f'{BIP}{side} Toe0'); f = p.d['foot']; hh = high or (p.d['ankle'] - .070); names = [f'{BIP}{side} Foot', f'{BIP}{side} Toe0']; n = 30; k = np.linspace(0, 1, n); tip = to + A([x * .004, 0, .066 * f]); back = A([an[0], 0, an[2] - .034 * f]); cx = np.interp(k, [0, .62, 1], [back[0], to[0], tip[0]]); cz = np.interp(k, [0, .62, 1], [back[2], to[2], tip[2]]); ys = curve((0, hh), (.14, hh * .97), (.40, hh * .45), (.60, .010), (.75, .007), (1, .010))(k); top = curve((0, hh + .062), (.10, hh + .080), (.26, hh + .066), (.44, hh * .55 + .052), (.62, .046), (.82, .032), (1, .013))(k); w = curve((0, .008), (.06, .020), (.2, .0245), (.4, .025), (.64, .033), (.84, .025), (.95, .012), (1, .003))(k) * f; b = np.linspace(-pi / 2, 1.5 * pi, 19); c, q = np.cos(b), np.sin(b)
    m = grid([np.stack([cx[i] + w[i] * np.sign(c) * np.abs(c) ** .75, ys[i] + (top[i] - ys[i]) * np.clip(.5 + .5 * q, 0, 1) ** .9, cz[i] + 0 * c], 1) for i in range(n)]); m = m if (m.n * (m.v - m.v.mean(0))).sum() > 0 else flip_(m); rg = lambda g: p.rig(g, names, np.stack([1 - smooth(to[2] - .02, to[2] + .015, g.v[:, 2]), smooth(to[2] - .02, to[2] + .015, g.v[:, 2])], 1)); rg(m); p.add(m, upper)
    S = np.stack([np.c_[cx + d * (w + .0015), ys + e, cz] for d, e in ((-1, .002), (-1, -.006), (1, -.006), (1, .002))], 1); g = grid(S); g = g if g.n[2 + 4 * (n // 2)][1] < 0 else flip_(g); rg(g); p.add(g, sole); hc = A([back[0], 0, back[2] + .020 * f]); y = np.linspace(0, 1, 7); R = [[hc + [math.cos(t) * r, hh * (1 - v) + .004 * (1 - v), math.sin(t) * r * 1.15 - .006 * v] for t in np.linspace(0, 2 * pi, 12, endpoint=False)] for v, r in zip(y, curve((0, .019), (.25, .011), (1, .0045))(y))]; R.append([hc + [0, 0, -.006]] * 12); g = grid(A(R), True); g = g if (g.n * (g.v - g.v.mean(0))).sum() > 0 else flip_(g); p.rigid(g, names[0]); p.add(g, sole)
Dressed.lay_on = lay_on
def bib(p, w, y0, y1, area, mat='Body', off=.004, nu=15, nv=18, **k):
    """A piece laid on the breast and throat, `w(v)` half as wide, from height y0 down to y1."""
    U, V = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); q = p.lay_on(np.stack([U * w(V), lerp(y0, y1, V), 0 * U + .3], -1).reshape(-1, 3), off=off).reshape(nv, nu, 3); m = grid(q, uv=np.stack([(U + 1) / 2, V], -1)); m = m if m.n[:, 2].sum() > 0 else flip_(m); m.uv1 = m.uv.copy(); m.P = q; p.fit(m, p.solid.pick(['torso', 'neck'])); p.add(m, area, mat, **k); return m
def welt(p, pts, w, area, h=.005, off=.010, n=30, **k):
    """A raised band of metal following the breast through the points (x, y)."""
    q = p.lay_on(path([(x, y, .3) for x, y in pts], n), off=off); m = band(q, unit(np.c_[q[:, 0] * 7, 0 * q[:, 0] + .1, np.ones(n)]), w, h); p.fit(m, p.solid.pick(['torso', 'neck'])); return p.add(m, area, ink=.4, **k)
Dressed.bib, Dressed.welt = bib, welt

def metal_map():
    """What polished metal reflects: a dark ground, a bright sky, a hard horizon."""
    from PIL import Image; from scipy.ndimage import gaussian_filter; Y, X = np.mgrid[1:-1:128j, -1:1:128j]; r = np.hypot(X, Y); v = .15 + .11 * smooth(-.3, 1, Y) + .30 * bump(Y - .25 * X, .42, .16) + .16 * bump(Y + .3 * X, -.45, .14) + .05 * smooth(.6, 1, r); return Image.fromarray((np.clip(gaussian_filter(v, 1.5), 0, 1) * 255).astype(np.uint8)).convert('RGB')
def crystal_map(deep='#1a3fb8', mid='#5fa8f0', pale='#e8fbff', pink='#c9a8ff'):
    from PIL import Image; from scipy.ndimage import gaussian_filter; Y, X = np.mgrid[1:-1:128j, -1:1:128j]; a = np.arctan2(Y, X); f = .5 + .5 * np.sin(a * 5 + 2 * np.hypot(X, Y)); f = np.round(f * 4) / 4; g = np.clip(.5 + .5 * Y, 0, 1); d, m, p, q = (A(hexc(c)) for c in (deep, mid, pale, pink)); c = d + (m - d) * g[..., None]; c = c + (p - c) * (f ** 3 * .8)[..., None]; c = c + (q - c) * (bump(a, 2.2, .4) * .5)[..., None]; return Image.fromarray((np.clip(gaussian_filter(c, (1.2, 1.2, 0)), 0, 1) * 255).astype(np.uint8))
