"""Tools for sculpting the opening's characters: solids, cloth, hair, ornaments, paint, bones, GLB export.

Everything is in metres, feet at y = 0, facing +z, the character's own left at +x.
"""
import io, json, math, os, struct
import numpy as np
import skia
from scipy.spatial import Delaunay, cKDTree
from shapely.geometry import Polygon, MultiPolygon, Point, LineString
from shapely import contains_xy, distance as sdistance, points as spoints

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'public', 'cast')
RAW = os.path.join(HERE, '..', '..', '.cache', 'sculpt', 'raw')  # pack.mjs makes the published file from this
A = np.array
pi = math.pi


def lerp(a, b, k): return a + (b - a) * k
def smooth(a, b, x): k = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return k * k * (3 - 2 * k)
def unit(v): v = np.asarray(v, float); return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def turn_(a): return (np.asarray(a, float) + pi) % (2 * pi) - pi  # an angle brought to -pi..pi, 0 in front
def bump(x, c, w): return np.exp(-((np.asarray(x, float) - c) / w) ** 2)
def curve(*pts):
    """Smooth function through (x, y) points, without overshoot."""
    from scipy.interpolate import PchipInterpolator
    p = A(pts, float); f = PchipInterpolator(p[:, 0], p[:, 1], axis=0)
    return lambda x: f(np.clip(x, p[0, 0], p[-1, 0]))
def path(pts, n=24, closed=False):
    """n points along a smooth curve through pts, evenly spaced."""
    p = A(pts, float)
    if len(p) == 2: return p[0] + (p[1] - p[0]) * np.linspace(0, 1, n)[:, None]
    from scipy.interpolate import CubicSpline
    if closed: p = np.vstack([p, p[:1]])
    t = np.concatenate([[0], np.cumsum(np.sqrt(np.linalg.norm(np.diff(p, axis=0), axis=1) + 1e-9))])
    f = CubicSpline(t, p, bc_type='periodic' if closed else 'natural'); d = f(np.linspace(0, t[-1], max(200, n * 8)))
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(d, axis=0), axis=1))]); q = np.linspace(0, s[-1], n + 1 if closed else n)
    out = np.stack([np.interp(q, s, d[:, i]) for i in range(p.shape[1])], 1)
    return out[:-1] if closed else out
def rot(axis, a):
    x, y, z = unit(axis); c, s = math.cos(a), math.sin(a); C = 1 - c
    return A([[c + x*x*C, x*y*C - z*s, x*z*C + y*s], [y*x*C + z*s, c + y*y*C, y*z*C - x*s], [z*x*C - y*s, z*y*C + x*s, c + z*z*C]])
def basis(fwd, up=(0, 1, 0)):
    """Columns right, up, forward."""
    f = unit(fwd); r = np.cross(up, f)
    if np.linalg.norm(r) < 1e-4: r = np.cross((0, 0, 1), f)
    r = unit(r); return np.stack([r, np.cross(f, r), f], 1)
def hexc(c):
    if isinstance(c, str): c = c.lstrip('#'); return tuple(int(c[i:i + 2], 16) / 255 for i in (0, 2, 4))
    return tuple(c)
def mixc(a, b, k): a, b = hexc(a), hexc(b); return tuple(x + (y - x) * k for x, y in zip(a, b))


# ---------------------------------------------------------------- meshes
class Mesh:
    def __init__(s, v, f, uv=None, n=None, uv1=None, tint=None, hard=False):
        s.v = A(v, float); s.f = A(f, int).reshape(-1, 3); s.uv = A(uv, float) if uv is not None else np.zeros((len(s.v), 2))
        s.uv1 = uv1; s.tint = tint if tint is not None else np.ones(len(s.v)); s.J = s.W = None; s.morph = {}; s.ink = np.ones(len(s.v)) * .5
        if hard:  # every facet gets its own corners
            i = s.f.ravel(); s.v = s.v[i]; s.uv = s.uv[i]; s.tint = s.tint[i]; s.uv1 = s.uv1[i] if s.uv1 is not None else None; s.f = np.arange(len(i)).reshape(-1, 3); s.ink = s.ink[i]
        s.n = A(n, float) if n is not None else s.normals(not hard)
    def normals(s, weld=True):
        a, b, c = (s.v[s.f[:, i]] for i in range(3)); fn = np.cross(b - a, c - a); n = np.zeros_like(s.v)
        for i in range(3): np.add.at(n, s.f[:, i], fn)
        if weld: n = welded(s.v, n)
        return unit(n)
    def at(s, m=None, t=(0, 0, 0), k=1.0):
        """A moved copy."""
        import copy; o = copy.deepcopy(s); m = np.eye(3) if m is None else A(m); o.v = (s.v * k) @ m.T + A(t); o.n = unit((s.n / k) @ m.T)
        if np.linalg.det(m * k) < 0: o.f = o.f[:, ::-1]
        return o
    def mirror(s): return s.at(np.diag([-1., 1, 1]))
    def tile(s, u0, v0, u1, v1): s.uv = s.uv * [u1 - u0, v1 - v0] + [u0, v0]; return s
    def dot(s, u, v): s.uv = np.zeros((len(s.v), 2)) + [u, v]; return s

def welded(v, n):
    """Sums `n` over corners that share a place."""
    key = np.round(v * 20000).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel(); t = np.zeros((inv.max() + 1, 3)); np.add.at(t, inv, n); return t[inv]
def join(ms):
    ms = [m for m in ms if m is not None and len(m.f)]; o = Mesh.__new__(Mesh); base = np.cumsum([0] + [len(m.v) for m in ms]); o.v = np.concatenate([m.v for m in ms]); o.n = np.concatenate([m.n for m in ms]); o.uv = np.concatenate([m.uv for m in ms]); o.tint = np.concatenate([m.tint for m in ms]); o.ink = np.concatenate([m.ink for m in ms]); o.hull = np.concatenate([m.hull if getattr(m, 'hull', None) is not None else m.n for m in ms])
    o.f = np.concatenate([m.f + b for m, b in zip(ms, base)]); o.uv1 = np.concatenate([m.uv1 if m.uv1 is not None else m.uv for m in ms]) if any(m.uv1 is not None for m in ms) else None
    o.J = np.concatenate([m.J for m in ms]) if all(m.J is not None for m in ms) else None; o.W = np.concatenate([m.W for m in ms]) if o.J is not None else None; o.morph = {}
    for k in {k for m in ms for k in m.morph}: o.morph[k] = np.concatenate([m.morph.get(k, np.zeros_like(m.v)) for m in ms])
    return o

def grid(P, closed_u=False, uv=None, flip=False, uv1=None, tint=None, caps=False):
    """Mesh from points P[v, u]. u runs across, v down. With `closed_u` the last column repeats the first."""
    P = A(P, float)
    if closed_u: P = np.concatenate([P, P[:, :1]], 1)
    nv, nu = P.shape[:2]; i = np.arange(nv * nu).reshape(nv, nu); a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel()
    f = np.concatenate([np.stack([a, d, c], 1), np.stack([a, c, b], 1)])
    if flip: f = f[:, ::-1]
    if uv is None: U, V = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv)); uv = np.stack([U, V], -1)
    m = Mesh(P.reshape(-1, 3), f, A(uv).reshape(-1, 2), uv1=None if uv1 is None else A(uv1).reshape(-1, 2), tint=None if tint is None else np.broadcast_to(tint, (nv, nu)).ravel().copy())
    area = np.linalg.norm(np.cross(m.v[m.f[:, 1]] - m.v[m.f[:, 0]], m.v[m.f[:, 2]] - m.v[m.f[:, 0]]), axis=1); m.f = m.f[area > 1e-10]
    return m

def frames(P, up=None):
    """Tangent, side and normal along a path; `up` gives the outward direction, per point or one for all."""
    T = unit(np.gradient(P, axis=0))
    if up is None:
        n = np.cross(T[0], (0, 0, 1)); n = np.cross((1, 0, 0), T[0]) if np.linalg.norm(n) < .1 else n; N = [unit(n)]
        for i in range(1, len(P)): N.append(unit(N[-1] - T[i] * (N[-1] @ T[i])))
        N = A(N)
    else: N = np.broadcast_to(A(up, float), P.shape); N = unit(N - T * (N * T).sum(1)[:, None])
    return T, np.cross(T, N), N
def tube(P, r, seg=10, up=None, flat=1.0, cap=True):
    """Round (or flattened) rod along a path; r may vary along it."""
    P = A(P, float); T, S, N = frames(P, up); n = len(P); r = np.broadcast_to(r(np.linspace(0, 1, n)) if callable(r) else r, (n,)); a = np.linspace(0, 2 * pi, seg, endpoint=False)
    R = P[:, None] + r[:, None, None] * (np.cos(a)[None, :, None] * S[:, None] + flat * np.sin(a)[None, :, None] * N[:, None])
    if cap: R = np.concatenate([np.repeat(P[:1, None], seg, 1), R, np.repeat(P[-1:, None], seg, 1)])
    return grid(R, True)
def band(P, up, w, h, lift=0.0, ridge=True, w2=None):
    """A bevelled strip laid along a path: `w` wide, standing `h` proud along `up`."""
    P = A(P, float); T, S, N = frames(P, up); n = len(P); k = np.linspace(0, 1, n); w = np.broadcast_to(w(k) if callable(w) else w, (n,)) / 2; h = np.broadcast_to(h(k) if callable(h) else h, (n,))
    prof = [(-1, 0), (-1, .55), (-.55, 1), (0, 1.15 if ridge else 1), (.55, 1), (1, .55), (1, 0)]
    R = np.stack([P + S * (w * x)[:, None] + N * (lift + h * y)[:, None] for x, y in prof], 1); return grid(R, flip=True)
def strand(P, w, t, up, seg=7, back=3, hollow=0.0, u=(0, 1), sharp=0.0, valley=0.0):
    """A lock of hair: a tapering blade, domed outside and flatter inside."""
    P = A(P, float); T, S, N = frames(P, up); n = len(P); k = np.linspace(0, 1, n); w = np.broadcast_to(w(k) if callable(w) else w, (n,)) / 2; t = t(k) if callable(t) else t * np.clip(w / (.4 * w.max()), 0, 1) ** .7; t = np.broadcast_to(t, (n,))
    x = np.linspace(-1, 1, seg); y = (1 - np.abs(x) ** 2.2) ** .8 * (1 - sharp) + (1 - np.abs(x)) * sharp; xb = np.linspace(1, -1, back + 2)[1:-1]; yb = -(1 - xb ** 2) * .35 + hollow * (1 - xb ** 2)
    X = np.concatenate([x, xb]); Y = np.concatenate([y, yb]); R = P[:, None] + S[:, None] * (w[:, None] * X)[..., None] + N[:, None] * (t[:, None] * Y)[..., None]
    U = np.concatenate([np.linspace(0, 1, seg), np.linspace(1, 0, back + 2)[1:-1], [0]]); U = u[0] + (u[1] - u[0]) * U; V = np.broadcast_to(k[:, None], (n, len(U))); m = grid(R, True, uv=np.stack([np.broadcast_to(U, V.shape), V], -1), flip=True); m.tint = np.broadcast_to(np.r_[1 - valley, np.ones(seg - 2), 1 - valley, np.full(back, 1 - valley * .6), 1 - valley], V.shape).ravel().copy(); return m

def inside_points(poly, step):
    x0, y0, x1, y1 = poly.bounds; X, Y = np.meshgrid(np.arange(x0, x1 + step, step), np.arange(y0, y1 + step * .866, step * .866)); X = X + (np.arange(len(X)) % 2)[:, None] * step / 2
    p = np.stack([X.ravel(), Y.ravel()], 1); p = p[contains_xy(poly, p[:, 0], p[:, 1])]
    if len(p): p = p[sdistance(poly.boundary, spoints(p)) > step * .45]
    return p
def triangulate(poly, step):
    """Points and triangles filling a polygon, the outline kept."""
    if isinstance(poly, MultiPolygon):
        P, F, b = [], [], 0
        for g in poly.geoms: p, f = triangulate(g, step); P.append(p); F.append(f + b); b += len(p)
        return np.concatenate(P), np.concatenate(F)
    ring = [A(r.segmentize(step).coords)[:-1] for r in [poly.exterior, *poly.interiors]]; p = np.concatenate(ring + [inside_points(poly, step).reshape(-1, 2)]); d = Delaunay(p, qhull_options='QJ'); c = p[d.simplices].mean(1); f = d.simplices[contains_xy(poly.buffer(-step * 1e-3), c[:, 0], c[:, 1])]
    e1, e2 = p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]; cr = e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]; f = np.where((cr < 0)[:, None], f[:, ::-1], f); return p, f[np.abs(cr) > 1e-12]
def plate(outline, rise, step=.004, slope=.6, back=None, holes=()):
    """An ornament cut from sheet metal: flat outline in x, y; its face swells towards the middle by up to `rise`."""
    poly = outline if hasattr(outline, 'geom_type') else Polygon(A(outline)[:, :2]);  poly = poly.buffer(0)
    for h in holes: poly = poly.difference(h if hasattr(h, 'geom_type') else Polygon(A(h)[:, :2]))
    p, f = triangulate(poly, step); d = sdistance(poly.boundary, spoints(p)); z = np.minimum(d * slope, rise) + 0.0; z = z * (1 - .15 * np.clip(d * slope / rise - 1, 0, 1)); x0, y0, x1, y1 = poly.bounds; uv = np.stack([(p[:, 0] - x0) / (x1 - x0), 1 - (p[:, 1] - y0) / (y1 - y0)], 1)
    front = Mesh(np.c_[p, z], f, uv); bz = -z * .6 if back is None else np.full(len(z), -back); rear = Mesh(np.c_[p, bz], f[:, ::-1], uv); return join([front, rear])
def outline(*segs, n=10):
    """Closed outline from corner points; a 4-tuple (x, y, cx, cy) curves to x, y by way of cx, cy."""
    out = []
    for s in segs:
        if len(s) == 2 or not out: out.append(s[:2])
        else:
            a = A(out[-1], float); b, c = A(s[:2], float), A(s[2:4], float); k = np.linspace(0, 1, n + 1)[1:, None]; out += [tuple(q) for q in (1 - k) ** 2 * a + 2 * k * (1 - k) * c + k * k * b]
    return A(out, float)
def star2(points, r, inner, turn=0.0, stretch=(1, 1), curved=0.0):
    """Outline of a star. `curved` hollows its sides."""
    n = points; a = turn + np.arange(2 * n) * pi / n; rr = np.where(np.arange(2 * n) % 2 == 0, r, inner); p = np.stack([np.sin(a) * rr * stretch[0], np.cos(a) * rr * stretch[1]], 1)
    if curved:
        q = []
        for i in range(2 * n):
            u, w = p[i], p[(i + 1) % (2 * n)]; m = (u + w) / 2 * (1 - curved); k = np.linspace(0, 1, 7)[:-1, None]; q.append((1 - k) ** 2 * u + 2 * k * (1 - k) * m + k * k * w)
        p = np.concatenate(q)
    return p
def star(points, r, inner, depth, stretch=(1, 1), turn=0.0, lengths=None):
    """A cut star of crystal: ridges run from the raised middle to every tip."""
    a = turn + np.arange(2 * points) * pi / points; rr = np.where(np.arange(2 * points) % 2 == 0, r, inner).astype(float)
    if lengths is not None: rr[::2] = r * A(lengths)
    ring = np.stack([np.sin(a) * rr * stretch[0], np.cos(a) * rr * stretch[1], 0 * a], 1); v = np.vstack([ring, [0, 0, depth], [0, 0, -depth]]); m = 2 * points; f = [(i, m, (i + 1) % m) for i in range(m)] + [((i + 1) % m, m + 1, i) for i in range(m)]
    uv = np.c_[v[:, 0] / (2 * r) + .5, .5 - v[:, 1] / (2 * r)]; return Mesh(v, f, uv, hard=True)
def gem(rx, up, down, sides=4, rz=None, belt=0.0):
    """A faceted drop: a point above, a point below."""
    rz = rz or rx; a = np.arange(sides) * 2 * pi / sides; ring = np.stack([np.sin(a) * rx, 0 * a + belt, np.cos(a) * rz], 1); v = np.vstack([ring, [0, up, 0], [0, -down, 0]]); f = [(i, (i + 1) % sides, sides) for i in range(sides)] + [((i + 1) % sides, i, sides + 1) for i in range(sides)]
    uv = np.c_[(v[:, 0] / rx + 1) / 2, (up - v[:, 1]) / (up + down)]; return Mesh(v, f, uv, hard=True)
def ball(r, seg=14, scale=(1, 1, 1)):
    t, a = np.linspace(0, pi, seg // 2 + 2), np.linspace(0, 2 * pi, seg, endpoint=False); return grid(np.stack([np.sin(t)[:, None] * np.sin(a) * r * scale[0], np.cos(t)[:, None] * np.ones(seg) * r * scale[1], np.sin(t)[:, None] * np.cos(a) * r * scale[2]], -1), True)
def torus(R, r, seg=40, ring=10, scale=(1, 1)):
    a = np.linspace(0, 2 * pi, seg, endpoint=False); P = np.stack([np.cos(a) * R * scale[0], np.sin(a) * R * scale[1], 0 * a], 1); b = np.linspace(0, 2 * pi, ring, endpoint=False); out = unit(P); Q = P[:, None] + r * (np.cos(b)[None, :, None] * out[:, None] + np.sin(b)[None, :, None] * A([0, 0, 1.])); Q = np.concatenate([Q, Q[:1]]); return grid(Q, True)


# ---------------------------------------------------------------- solids
class Solid:
    """A body as a smooth union of round cones and ellipsoids, each belonging to a bone."""
    def __init__(s, k=.012): s.prims, s.k = [], k
    def cone(s, bone, a, b, ra, rb, k=None, tag='', flat=(1, 1, 1)): s.prims.append(('c', bone, A(a, float), A(b, float), ra, rb, tag, A(flat, float))); return s
    def ball(s, bone, c, r, tag='', turn=None): s.prims.append(('e', bone, A(c, float), A(np.broadcast_to(r, 3), float), None, None, tag, turn)); return s
    def limb(s, pts, radii, joints, tag='', flat=(1, 1, 1)):
        """One limb with a smooth thickness: `radii` are (share, radius) along it, `joints` (share, bone from there on)."""
        P = A(pts, float); c = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); s.prims.append(('l', joints, P, c / c[-1], curve(*radii), c[-1], tag, A(flat, float))); return s
    def along(s, p, x):
        P, c = p[2], p[3]; best = np.full(x.shape[:-1], 1e9); t = np.zeros(x.shape[:-1])
        for i in range(len(P) - 1):
            ab = (P[i + 1] - P[i]) / p[7]; y = (x - P[i]) / p[7]; h = np.clip(y @ ab / (ab @ ab), 0, 1); d = np.linalg.norm(y - h[..., None] * ab, axis=-1); near = d < best; best = np.where(near, d, best); t = np.where(near, c[i] + (c[i + 1] - c[i]) * h, t)
        return best, t
    def pick(s, tags): o = Solid(s.k); o.prims = [p for p in s.prims if p[6] in tags]; return o
    def each(s, x):
        x = A(x, float); D = np.empty((len(s.prims),) + x.shape[:-1])
        for i, p in enumerate(s.prims):
            if p[0] == 'l': d, t = s.along(p, x); D[i] = d - p[4](t)
            elif p[0] == 'c':
                _, _, a, b, ra, rb, _, fl = p; y = (x - a) / fl; ba = (b - a) / fl; L = ba @ ba; h = np.clip((y @ ba) / L, 0, 1); D[i] = (np.linalg.norm(y - h[..., None] * ba, axis=-1) - (ra + (rb - ra) * h)) * fl.min() ** .5
            else:
                y = x - p[2]; y = y if p[7] is None else y @ p[7]; r = p[3]; k0 = np.linalg.norm(y / r, axis=-1); k1 = np.linalg.norm(y / r ** 2, axis=-1); D[i] = k0 * (k0 - 1) / np.maximum(k1, 1e-9); D[i] = np.where(k0 < 1e-3, -r.min(), D[i])
        return D
    def __call__(s, x): D = s.each(x); m = D.min(0); return m - s.k * np.log(np.exp(-(D - m) / s.k).sum(0))
    def bones(s): return list(dict.fromkeys(b for p in s.prims for b in ([j[1] for j in p[1]] if p[0] == 'l' else [p[1]])))
    def weights(s, x, soft=1.0):
        D = s.each(x); m = D.min(0); e = np.exp(-np.clip((D - m) / (s.k * soft), 0, 60)); names = s.bones(); W = np.zeros((x.shape[0], len(names)))
        for i, p in enumerate(s.prims):
            if p[0] != 'l': W[:, names.index(p[1])] += e[i]; continue
            t = s.along(p, x)[1]; L = p[5]; k = [np.ones(len(x))] + [smooth(-.035, .035, (t - q) * L) for q, _ in p[1][1:]] + [np.zeros(len(x))]
            for j, (_, b) in enumerate(p[1]): W[:, names.index(b)] += e[i] * np.clip(k[j] - k[j + 1], 0, 1)
        return names, W / W.sum(1, keepdims=True)
    def mesh(s, lo, hi, step, cut=None):
        from skimage.measure import marching_cubes
        ax = [np.arange(l, h + step, step) for l, h in zip(lo, hi)]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1); d = np.concatenate([s(g) for g in G]).reshape(G.shape[:3]); v, f, _, _ = marching_cubes(d, 0, spacing=(step,) * 3); v = v + A(lo)
        n = s.grad(v); v = v - n * s(v)[:, None]; m = Mesh(v, f[:, ::-1], n=n); a, b, c = (m.v[m.f[:, i]] for i in range(3))
        if ((np.cross(b - a, c - a) * n[m.f[:, 0]]).sum() < 0): m.f = m.f[:, ::-1]
        if cut is not None: keep = ~cut(m.v); f = m.f[keep[m.f].any(1)]; used = np.unique(f); re = np.full(len(m.v), -1); re[used] = np.arange(len(used)); m = Mesh(m.v[used], re[f], n=m.n[used])
        return m
    def grad(s, x, e=1e-3): return unit(np.stack([s(x + A(o) * e) - s(x - A(o) * e) for o in np.eye(3)], -1))

def shell(solid, axis, off=.004, a=(0, 2 * pi), nu=40, nv=24, rmax=.4, top=None, bottom=None, right=(1, 0, 0), wave=None):
    """Cloth fitted to a solid: rays leave the axis and stop `off` above the skin. Angle 0 is the front, +90° the left.
    `top` and `bottom` give the share of the axis where the cloth starts and ends, by angle."""
    axis = A(axis, float); full = abs(a[1] - a[0]) > 2 * pi - 1e-6; ang = np.linspace(a[0], a[1], nu + (1 if full else 0)); V, U = np.meshgrid(np.linspace(0, 1, nv), np.linspace(0, 1, len(ang)), indexing='ij'); t0 = 0 if top is None else top(ang); t1 = 1 if bottom is None else bottom(ang); T = t0 + (t1 - t0) * V
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(axis, axis=0), axis=1))]); s /= s[-1]; dense = np.stack([np.interp(T, s, axis[:, i]) for i in range(3)], -1); tan = unit(np.stack([np.interp(T, s, g) for g in np.gradient(axis, axis=0).T], -1)); r = unit(A(right) - tan * (tan @ A(right, float))[..., None]); fw = np.cross(r, -tan); fw = np.where((fw @ A([0, 0, 1.]))[..., None] < -.3, -fw, fw) if abs(A(right)[0]) > .5 else fw
    d = np.sin(ang)[None, :, None] * r + np.cos(ang)[None, :, None] * fw; o = off(U, V) if callable(off) else off; R = np.linspace(0, rmax, 60); val = np.stack([solid(dense + d * q) for q in R]) - o; hit = (val > 0); i = np.clip(np.argmax(hit, 0), 1, 59); v0 = np.take_along_axis(val, i[None] - 1, 0)[0]; v1 = np.take_along_axis(val, i[None], 0)[0]; q = R[i - 1] + (R[i] - R[i - 1]) * np.clip(-v0 / np.maximum(v1 - v0, 1e-9), 0, 1)
    if wave is not None: q = q + wave(U, V, ang)
    P = dense + d * q[..., None]
    if full: P[:, -1] = P[:, 0]
    m = grid(P, uv=np.stack([U, V], -1), flip=False); m.P = P; c = (m.v[m.f].mean(1) - np.repeat(dense.reshape(-1, 3)[None], 1, 0)[0][m.f[:, 0]]); nn = np.cross(m.v[m.f[:, 1]] - m.v[m.f[:, 0]], m.v[m.f[:, 2]] - m.v[m.f[:, 0]])
    if (nn * c).sum() < 0: m.f = m.f[:, ::-1]; m.n = -m.n
    return m
def edge(m, side, inset=0):
    """Points and normals along one side of a shell: 'top', 'bottom', 'left' or 'right'."""
    P = m.P; N = m.n.reshape(P.shape); s = {'top': (inset, slice(None)), 'bottom': (-1 - inset, slice(None)), 'left': (slice(None), inset), 'right': (slice(None), -1 - inset)}[side]; return P[s], N[s]
def on(m, uv):
    """Places and normals on a grid mesh at the given (u, v)."""
    from scipy.ndimage import map_coordinates; P = m.P; N = m.n.reshape(P.shape); one = np.ndim(uv) == 1; uv = np.atleast_2d(A(uv, float)); c = [uv[..., 1] * (P.shape[0] - 1), uv[..., 0] * (P.shape[1] - 1)]; g = lambda M: np.stack([map_coordinates(M[..., i], c, order=1, mode='nearest') for i in range(3)], -1); return (g(P)[0], unit(g(N))[0]) if one else (g(P), unit(g(N)))
def sheet(fn, nu, nv, u=(0, 1), v=(0, 1), **k):
    U, V = np.meshgrid(np.linspace(*u, nu), np.linspace(*v, nv)); P = fn(U, V); P = np.stack([np.broadcast_to(p, U.shape) for p in P], -1) if isinstance(P, tuple) else P; m = grid(P, **k); m.P = P; return m


# ---------------------------------------------------------------- paint
def svg(d):
    """The subset of SVG path data used here: M L H V Q C A Z, absolute or relative."""
    import re; q = skia.Path(); x = y = sx = sy = 0.0
    for c, body in re.findall(r'([MLHVQCAZmlhvqcaz])([^MLHVQCAZmlhvqcaz]*)', d):
        n = [float(t) for t in re.findall(r'[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?', body)]; C = c.upper(); k = dict(M=2, L=2, H=1, V=1, Q=4, C=6, A=7, Z=0)[C]
        if C == 'Z': q.close(); x, y = sx, sy; continue
        for i in range(0, len(n), k):
            a = n[i:i + k]; ox, oy = (x, y) if c.islower() else (0, 0)
            if C == 'H': x = a[0] + ox; q.lineTo(x, y); continue
            if C == 'V': y = a[0] + oy; q.lineTo(x, y); continue
            if C == 'A': x, y = a[5] + ox, a[6] + oy; q.arcTo(a[0], a[1], a[2], skia.Path.kLarge_ArcSize if a[3] else skia.Path.kSmall_ArcSize, skia.PathDirection.kCW if a[4] else skia.PathDirection.kCCW, x, y); continue
            p = [v + (ox if j % 2 == 0 else oy) for j, v in enumerate(a)]; x, y = p[-2:]
            if C == 'M' and i == 0: q.moveTo(x, y); sx, sy = x, y
            elif C in 'ML': q.lineTo(x, y)
            elif C == 'Q': q.quadTo(*p)
            else: q.cubicTo(*p)
    return q
def lin(c): return tuple(12.92 * v if v <= .0031308 else 1.055 * v ** (1 / 2.4) - .055 for v in hexc(c))  # the paint that comes out as colour `c` in the (linear) scene
METAL, GLOSS, CLOTH = 'metal', 'gloss', 'cloth'
class Paint:
    """One patch of a character's texture. Units are centimetres on the finished piece; y runs down."""
    def __init__(s, w, h, ppc): s.w, s.h, s.ppc = w, h, ppc; s.W, s.H = max(4, int(round(w * ppc))), max(4, int(round(h * ppc))); s.s = [skia.Surface(s.W, s.H) for _ in range(3)]; s.c = [x.getCanvas() for x in s.s]; [c.scale(s.W / w, s.H / h) for c in s.c]; s.c[1].clear(skia.Color4f(0, .5, 0, 1)); s.c[2].clear(skia.ColorBLACK)
    def lm(s, m, shade): r, b = {METAL: (1, .75), GLOSS: (.62, .22), CLOTH: (0, 0)}.get(m, (0, 0)) if isinstance(m, str) else m; return skia.Color4f(r, shade, b, 1)
    def _draw(s, f, col, m, shade, glow, a, blur, shader=None, stroke=None, clip=None):
        for i, c in enumerate(s.c):
            if (i == 1 and m is None) or (i == 2 and glow is None): continue
            p = skia.Paint(AntiAlias=True); r, g, b = hexc(col); p.setColor4f(skia.Color4f(r, g, b, a) if i == 0 else s.lm(m, shade) if i == 1 else skia.Color4f(glow, glow, glow, 1))
            if i and a < 1: p.setAlphaf(a)
            if i == 0 and shader is not None: p.setShader(shader); p.setAlphaf(a)
            if stroke: p.setStyle(skia.Paint.kStroke_Style); p.setStrokeWidth(stroke); p.setStrokeJoin(skia.Paint.kMiter_Join); p.setStrokeCap(skia.Paint.kRound_Cap)
            if blur: p.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, blur))
            c.save()
            if clip is not None: c.clipPath(s.path(clip), True)
            f(c, p); c.restore()
    def path(s, d):
        if isinstance(d, skia.Path): return d
        if isinstance(d, str): return svg(d)
        q = skia.Path(); g = d.geoms if hasattr(d, 'geoms') else [d] if hasattr(d, 'exterior') else None
        if g is not None:
            for k in g:
                for r in [k.exterior, *k.interiors]: q.addPoly([skia.Point(float(x), float(y)) for x, y in r.coords], True)
            q.setFillType(skia.PathFillType.kEvenOdd); return q
        q.addPoly([skia.Point(float(x), float(y)) for x, y in d], True); return q
    def all(s, col, m=CLOTH, shade=.5, glow=0): s._draw(lambda c, p: c.drawPaint(p), col, m, shade, glow, 1, 0)
    def fill(s, d, col, m=CLOTH, shade=.5, glow=0, a=1, blur=0, clip=None): q = s.path(d); s._draw(lambda c, p: c.drawPath(q, p), col, m, shade, glow, a, blur, clip=clip)
    def line(s, d, w, col, m=CLOTH, shade=.5, glow=0, a=1, blur=0, closed=False, clip=None, curved=False):
        if curved: d = path(d, max(20, len(d) * 10), closed)
        q = s.path(d) if isinstance(d, (str, skia.Path)) else skia.Path().addPoly([skia.Point(float(x), float(y)) for x, y in d], closed); s._draw(lambda c, p: c.drawPath(q, p), col, m, shade, glow, a, blur, stroke=w, clip=clip)
    def grad(s, stops, d=None, p0=(0, 0), p1=None, m=None, shade=.5, glow=None, a=1, clip=None, radial=None, blur=0):
        p1 = p1 or (0, s.h); cs = [skia.Color4f(*hexc(c)[:3], hexc(c)[3] if len(hexc(c)) > 3 else 1).toColor() for _, c in stops]; ps = [float(k) for k, _ in stops]; sh = skia.GradientShader.MakeRadial(skia.Point(*map(float, p0)), radial, cs, ps) if radial else skia.GradientShader.MakeLinear([skia.Point(*map(float, p0)), skia.Point(*map(float, p1))], cs, ps); q = None if d is None else s.path(d)
        s._draw(lambda c, p: c.drawPaint(p) if q is None else c.drawPath(q, p), '#ffffff', m, shade, glow, a, blur, sh, clip=clip)
    def circle(s, x, y, r, col, **k): q = skia.Path(); q.addCircle(x, y, r); s.fill(q, col, **k)
    def ring(s, x, y, r, w, col, **k): q = skia.Path(); q.addCircle(x, y, r); s.line(q, w, col, **k)
    def diamond(s, x, y, w, h, col, line=None, lw=.1, hollow=False, curved=0.25, **k):
        d = star2(4, 1, .5 if not curved else .42, stretch=(w / 2, h / 2), curved=curved) + [x, y]
        if not hollow: s.fill(d, col, **k)
        if line or hollow: s.line(d, lw, line or col, closed=True, **k)
    def folds(s, xs, col, w=.5, a=.35, y0=0, y1=None, blur=.25):
        """Soft vertical creases."""
        for x in xs: s.fill([(x, y0), (x + w * .5, s.h if y1 is None else y1), (x - w * .5, s.h if y1 is None else y1)], col, m=None, glow=None, a=a, blur=blur)
    def streaks(s, col, n, rng, w=(.02, .1), a=(.1, .4), y=(0, 1), bend=.3):
        for _ in range(n):
            x = rng.uniform(0, s.w); y0, y1 = sorted(rng.uniform(*y, 2) * s.h); W = rng.uniform(*w); d = rng.uniform(-bend, bend); m = (y0 + y1) / 2; s.fill(f'M{x} {y0}Q{x + d + W} {m} {x} {y1}Q{x + d - W} {m} {x} {y0}Z', col, m=None, glow=None, a=rng.uniform(*a))
    def pixels(s): return [np.array(x.makeImageSnapshot().convert(alphaType=skia.kUnpremul_AlphaType, colorType=skia.kRGBA_8888_ColorType)) for x in s.s]


# ---------------------------------------------------------------- the character
class Figure:
    def __init__(s, name, size=2048): s.name, s.size = name, size; s.bone_names, s.parent, s.pos = [], [], []; s.parts, s.areas, s.mats, s.tex = [], [], {}, {}; s.rng = np.random.default_rng(sum(map(ord, name))); s.mat('Body')
    # bones
    def bone(s, name, parent, at): s.bone_names.append(name); s.parent.append(s.bone_names.index(parent) if parent else -1); s.pos.append(A(at, float)); return name
    def where(s, name): return s.pos[s.bone_names.index(name)]
    def chain(s, prefix, parent, pts, hold=0):
        """Bones along `pts`. The first `hold` of them stay with the body: the springs leave every bone named Root alone."""
        names = []
        for i, p in enumerate(pts): parent = s.bone(f'{prefix}{"Root" if i < hold else ""}_{i + 1:02d}', parent, p); names.append(parent)
        return names
    # materials
    def mat(s, name, maps=None, **extra): s.mats[name] = dict(maps=maps, float=extra.pop('num', {}), color=extra.pop('col', {}), node=extra.pop('node', name))
    # skinning
    def rig(s, m, names, W):
        W = A(W, float); idx = np.argsort(-W, 1)[:, :4]
        if idx.shape[1] < 4: idx = np.pad(idx, ((0, 0), (0, 4 - idx.shape[1])))
        w = np.take_along_axis(W, idx, 1); w[:, W.shape[1]:] = 0; m.J = A([s.bone_names.index(n) for n in names])[idx]; m.W = w / w.sum(1, keepdims=True); return m
    def rigid(s, m, bone): return s.rig(m, [bone], np.ones((len(m.v), 1)))
    def hang(s, m, names, t=None, blend=1.0, root=None):
        """Along a chain: `t` runs 0 at the first bone to 1 at the last joint's end. Without it the nearest point counts."""
        P = A([s.where(n) for n in names]); n = len(names)
        if t is None:
            Q = np.vstack([P, P[-1] + (P[-1] - P[-2] if n > 1 else A([0, -.08, 0]))]); best = np.full(len(m.v), 1e9); t = np.zeros(len(m.v))
            for i in range(n):
                ab = Q[i + 1] - Q[i]; h = np.clip((m.v - Q[i]) @ ab / (ab @ ab), 0, 1); d = np.linalg.norm(m.v - Q[i] - h[:, None] * ab, axis=1); c = d < best; best[c] = d[c]; t[c] = (i + h[c]) / n
        x = np.clip(np.broadcast_to(t, len(m.v)), 0, 1) * n; W = np.zeros((len(m.v), n)); i = np.clip(np.floor(x - .5).astype(int), -1, n - 1); k = np.clip((x - .5 - i - .5) / blend + .5, 0, 1); r = np.arange(len(x)); np.add.at(W, (r, np.clip(i, 0, n - 1)), 1 - k); np.add.at(W, (r, np.clip(i + 1, 0, n - 1)), k)
        if root: k = smooth(.0, .9, x)[:, None]; return s.rig(m, [root] + names, np.hstack([1 - k, W * k]))
        return s.rig(m, names, W)
    def fit(s, m, solid, soft=1.6): n, W = solid.weights(m.v, soft); return s.rig(m, n, W)
    def fan(s, m, chains, u, t, root=None, wrap=False):
        """Between neighbouring chains: `u` runs across them (0..1), `t` down."""
        k = len(chains); x = np.broadcast_to(u, len(m.v)) * (k if wrap else k - 1); a = np.floor(x).astype(int); f = x - a; f = f * f * (3 - 2 * f); tot = None
        names = [root] if root else []; W = np.zeros((len(m.v), len(names) + sum(map(len, chains)))); base = len(names); off = []
        for c in chains: off.append(base); base += len(c); names = names + c
        for side, w in ((a, 1 - f), (a + 1, f)):
            side = side % k if wrap else np.clip(side, 0, k - 1)
            for j, c in enumerate(chains):
                sel = side == j
                if not sel.any(): continue
                n = len(c); y = np.clip(np.broadcast_to(t, len(m.v))[sel], 0, 1) * n; i = np.floor(y - .5).astype(int); q = y - .5 - i; r = np.where(sel)[0]; g = smooth(0, .8, y) if root else 1.0; np.add.at(W, (r, off[j] + np.clip(i, 0, n - 1)), w[sel] * (1 - q) * g); np.add.at(W, (r, off[j] + np.clip(i + 1, 0, n - 1)), w[sel] * q * g)
                if root: np.add.at(W, (r, 0), w[sel] * (1 - g))
        return s.rig(m, names, W)
    # paint
    def area(s, w, h, paint, ppc=None, mat='Body'):
        p = Paint(w, h, ppc or 12); paint(p); s.areas.append(dict(p=p, mat=mat)); return len(s.areas) - 1
    def colour(s, c, m=CLOTH, shade=.5, glow=0, mat='Body'):
        key = ('flat', hexc(c), m, shade, glow, mat); s.flat = getattr(s, 'flat', {})
        if key not in s.flat: s.flat[key] = s.area(1, 1, lambda p: p.all(c, m, shade, glow), 10, mat)
        return s.flat[key]
    def add(s, m, area, mat='Body', lining=None, ink=None):
        """Puts a rigged mesh in the figure, wearing painted area `area` (or a plain colour)."""
        if isinstance(area, str): area = s.colour(area, mat=mat)
        assert m.J is not None, 'unrigged'
        if ink is not None: m.ink = np.full(len(m.v), ink)
        s.parts.append((m, area, mat, lining)); return m
    def pack(s, mat):
        ids = [i for i, a in enumerate(s.areas) if a['mat'] == mat]
        if not ids: return None
        ids.sort(key=lambda i: -s.areas[i]['p'].H); need = sum((s.areas[i]['p'].W + 8) * (s.areas[i]['p'].H + 8) for i in ids); S = 256
        while True:
            x = y = row = 0; at = {}; ok = True
            for i in ids:
                w, h = s.areas[i]['p'].W + 8, s.areas[i]['p'].H + 8
                if x + w > S: x, y, row = 0, y + row, 0
                if x + w > S or y + h > S: ok = False; break
                at[i] = (x + 4, y + 4); x += w; row = max(row, h)
            if ok: break
            S = S * 2 if S < 1024 else S + 512
        maps = [np.zeros((S, S, 4), np.uint8) for _ in range(3)]
        for i in ids:
            p = s.areas[i]['p']; X, Y = at[i]
            for M, px in zip(maps, p.pixels()): M[Y - 4:Y + p.H + 4, X - 4:X + p.W + 4] = np.pad(px, ((4, 4), (4, 4), (0, 0)), 'edge')
            s.areas[i]['rect'] = (X + .5, Y + .5, p.W - 1, p.H - 1, S)
        return maps, need / S / S, S
    def save(s, quality=88):
        from PIL import Image; d = os.path.join(OUT, s.name); os.makedirs(d, exist_ok=True); total = 0
        def put(img, file, q=quality, exact=False): nonlocal total; img.save(os.path.join(d, file), 'WEBP', quality=q, method=6, exact=exact); total += os.path.getsize(os.path.join(d, file))
        mats = {}
        for name, m in s.mats.items():
            tex = dict(m['maps'] or {}); r = s.pack(name)
            if r:
                (c, l, g), full, S = r; glow = g[..., 0].max() > 0; img = np.dstack([c[..., :3], g[..., 0]]) if glow else c[..., :3]; put(Image.fromarray(img), f'{name}_c.webp', exact=glow); tex['_MainTex'] = f'{name}_c.webp'; print(f'  {name}: {S}px, {full:.0%} full')
                if l[..., 0].max() > 0 or (l[..., 1] != l[0, 0, 1]).any(): put(Image.fromarray(l[..., :3]).resize((S // 2, S // 2), Image.BOX), f'{name}_l.webp', 80); tex['_LightMapTex'] = f'{name}_l.webp'
                if glow: m['float']['_MainTexAlphaUse'] = 2
            mats[name] = tex
        for file, img in s.tex.items(): put(img, file, 90)
        groups = {}
        for m, area, mat, lining in s.parts:
            r = s.areas[area]['rect'] if area is not None else (0, 0, 1, 1, 1); m.uv = (np.clip(m.uv, 0, 1) * [r[2], r[3]] + [r[0], r[1]]) / r[4]
            if lining is not None: r = s.areas[lining]['rect']; m.uv1 = (np.clip(m.uv1 if m.uv1 is not None else m.uv0 if hasattr(m, 'uv0') else 0 * m.uv + .5, 0, 1) * [r[2], r[3]] + [r[0], r[1]]) / r[4]
            elif not getattr(m, 'keep1', False): m.uv1 = None
            groups.setdefault((mat, m.uv1 is not None), []).append(m)
        size, tris = s.write([(join(ms), mat, two) for (mat, two), ms in groups.items()], mats); print(f'{s.name}: {tris} triangles, glb {size / 1024:.0f} kB, textures {total / 1024:.0f} kB')
    def write(s, meshes, mats):
        blob = bytearray(); views, acc = [], []
        def push(a, kind, comp, target=None, norm=False, lim=False):
            while len(blob) % 4: blob.append(0)
            v = dict(buffer=0, byteOffset=len(blob), byteLength=a.nbytes)
            if target: v['target'] = target
            stride = a.itemsize * (a.shape[1] if a.ndim > 1 else 1)
            if target == 34962 and stride % 4: raise ValueError('alignment')
            views.append(v); blob.extend(a.tobytes()); c = dict(bufferView=len(views) - 1, componentType=comp, count=len(a), type=kind)
            if norm: c['normalized'] = True
            if lim: c['min'] = a.min(0).tolist(); c['max'] = a.max(0).tolist()
            acc.append(c); return len(acc) - 1
        i8 = lambda n: np.c_[np.round(np.clip(n, -1, 1) * 127), np.zeros(len(n))].astype(np.int8)
        nodes, skin = [], []; kids = {}
        for i, p in enumerate(s.parent): kids.setdefault(p, []).append(i)
        for i, n in enumerate(s.bone_names):
            t = s.pos[i] - (s.pos[s.parent[i]] if s.parent[i] >= 0 else 0); o = dict(name=n, translation=[round(float(x), 6) for x in t])
            if i in kids: o['children'] = kids[i]
            nodes.append(o)
        ibm = np.zeros((len(s.pos), 16), np.float32); ibm[:] = np.eye(4).ravel(); ibm[:, 12:15] = -A(s.pos); tris = 0; gm, gmats, names = [], [], list(mats); ib = push(ibm, 'MAT4', 5126)
        for m, mat, two in meshes:
            n = len(m.v); tris += len(m.f); w = np.round(m.W * 255).astype(int); w[:, 0] += 255 - w.sum(1); hu = welded(m.v, m.hull); out = unit(hu); bad = np.linalg.norm(hu, axis=1) < 1e-3; out[bad] = m.hull[bad]
            at = dict(POSITION=push(m.v.astype(np.float32), 'VEC3', 5126, 34962, lim=True), NORMAL=push(m.n.astype(np.float32), 'VEC3', 5126, 34962), TEXCOORD_0=push(np.round(np.clip(m.uv, 0, 1) * 65535).astype(np.uint16), 'VEC2', 5123, 34962, True), JOINTS_0=push(m.J.astype(np.uint8 if len(s.pos) < 256 else np.uint16), 'VEC4', 5121 if len(s.pos) < 256 else 5123, 34962), WEIGHTS_0=push(w.astype(np.uint8), 'VEC4', 5121, 34962, True), _TINT=push(np.c_[np.clip(m.tint, 0, 1) * 255, np.full(n, 255), np.full(n, 255), np.clip(m.ink, 0, 1) * 255].astype(np.uint8), 'VEC4', 5121, 34962, True), _OUTLINE=push(out.astype(np.float32), 'VEC3', 5126, 34962))
            if two: at['TEXCOORD_1'] = push(np.round(np.clip(m.uv1, 0, 1) * 65535).astype(np.uint16), 'VEC2', 5123, 34962, True)
            idx = m.f.ravel(); p = dict(attributes=at, indices=push(idx.astype(np.uint16 if n < 65535 else np.uint32), 'SCALAR', 5123 if n < 65535 else 5125, 34963), material=names.index(mat)); g = dict(name=s.mats[mat]['node'] + ('_lined' if two else ''), primitives=[p])
            if m.morph: ks = list(m.morph); p['targets'] = [dict(POSITION=push(m.morph[k].astype(np.float32), 'VEC3', 5126, 34962, lim=True)) for k in ks]; g['extras'] = dict(targetNames=ks); g['weights'] = [0] * len(ks)
            gm.append(g); nodes.append(dict(name=g['name'], mesh=len(gm) - 1, skin=0))
        for n in names: m = s.mats[n]; gmats.append(dict(name=n, extras=dict(tex={k: dict(file=f, scale=[1, 1], offset=[0, 0]) for k, f in mats[n].items()}, float=m['float'], color=m['color'])))
        root = [i for i, p in enumerate(s.parent) if p < 0] + list(range(len(s.pos), len(nodes))); g = dict(asset=dict(version='2.0', generator='Nukvah sculpt'), scene=0, scenes=[dict(nodes=root)], nodes=nodes, meshes=gm, materials=gmats, skins=[dict(joints=list(range(len(s.pos))), inverseBindMatrices=ib)], accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(blob))])
        while len(blob) % 4: blob.append(0)
        g['buffers'][0]['byteLength'] = len(blob); js = json.dumps(g, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); data = struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(blob)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(blob), 0x004E4942) + bytes(blob)
        os.makedirs(RAW, exist_ok=True); open(os.path.join(RAW, s.name + '.glb'), 'wb').write(data); return len(data), tris
