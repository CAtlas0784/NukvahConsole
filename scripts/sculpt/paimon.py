from people import *
from kit import lin as lin_


def lin(c): return '#' + ''.join(f'{round(v * 255):02x}' for v in lin_(c))

K, LIFT = 1.28, .07   # sculpted with a head of the usual size, then enlarged; Paimon never stands on the ground
WHITE, GREY, ORANGE, RUST, NAVY, BLUE, SKIN, HAIR, HAIR_D = (lin(c) for c in ('#dfdfe6', '#474d62', '#d66c46', '#9a3d2c', '#05060f', '#16407a', '#fce3cb', '#e4e1d5', '#a3a99f'))


class Paimon(Dressed):
    def save(s):
        for m, *_ in s.parts: m.v = m.v * K + [0, LIFT, 0]; m.morph = {k: d * K for k, d in m.morph.items()}
        s.pos = [q * K + [0, LIFT, 0] for q in s.pos]; super().save()


def leaf(l, w, rise=.006): return plate(outline((0, -w * .16), (l * .46, -w * .52, l * .20, -w * .50), (l, .0, l * .80, -w * .36), (l * .46, w * .52, l * .80, w * .36), (0, w * .16, l * .20, w * .50)), rise, .0045)


def build():
    p = Paimon('paimon', dict(hip=.300, waist_y=.356, neck=.440, head=.462, shoulder=.046, shoulder_y=.426, waist=.040, chest=.046, hips=.054, bust=0, neck_r=.019, delt=.022, soft=.008, arm_angle=38, upper=.082, fore=.080, arm=(.019, .017, .018, .012), hand=.62, finger=.0074, hip_x=.030, knee_x=.036, ankle_x=.038, knee=.172, ankle=.062, heel=.012, toe=.020, foot=.70, leg=(.042, .037, .028, .026, .017)))
    p.tex['metal.webp'] = metal_map(); p.mats['Body'] = dict(maps=dict(_MTMap='metal.webp'), float=dict(_MTMapBrightness=2.4), color=dict(_FirstShadowMultColor=[.70, .68, .88], _MTMapDarkColor=[.56, .22, .16], _OutlineColor=[.16, .13, .20]), node='Body'); skin = p.shaded(shade=(.94, .62, .50), line='#a0523a'); p.hair_shade((.66, .70, .68), '#4c504e')
    O, R_, wh, gr, nv_, sk = p.colour(ORANGE, GLOSS), p.colour(RUST), p.colour(WHITE), p.colour(GREY), p.colour(NAVY), p.colour(SKIN, mat=skin); HEAD, T2, PEL = BIP + 'Head', BIP + 'Spine2', BIP + 'Pelvis'

    # ---------------- the face: night-sky eyes, set low and wide
    def sky(P, x, y, r):
        for a, b, c, q in ((-3.6, 5.2, '#4a3020', 2.6), (2.4, 5.6, '#4a3020', 2.2)): P.circle(x + a, y + b, q, lin(c), a=.8, blur=.7)
        P.fill(star2(4, 5.0, 3.0) + [x + 1.8, y + 4.2], lin('#23308c'), a=.95, blur=.25); [P.circle(x + a, y + b, .42, lin('#5a6ad8')) for a, b in ((-5.2, -1.5), (4.8, -2.4), (-2.4, 8.6), (6.0, 1.6))]; P.circle(x - 1.0, y - 3.0, 2.5, '#ffffff'); P.circle(x + 5.2, y + 7.6, .9, '#ffffff', a=.8)
    eye = dict(w=36, in_y=-1.4, out_y=3.0, tilt=.03, top=[(-.66, 9.4), (-.05, 14.2), (.6, 12.0)], low=[(-.6, -8.6), (0, -13.4), (.6, -9.4)], shut=[(-1, -3), (-.2, -8), (.4, -7.6), (1, .5)], grin=7.5, lash=[(-1, .9), (-.6, 2.3), (.1, 3.0), (.7, 3.2), (1, 1.8)], wing=(4.4, 1.8), spikes=[], under=[(-.35, .8, .6)], under_c=lin('#6a3428'), low_spikes=[], lash_c=lin('#07080e'), fold=2.8, fold_c=lin('#d98a72'), brow=[(-.72, 25.6), (.10, 28.6), (1.02, 27.0)], brow_t=[(0, .9), (.4, 1.6), (1, .3)], brow_c=lin('#2c3048'), paint=iris(lin('#07080f'), lin('#0a0c18'), lin('#141a3c'), lin('#05060b'), pupil=lin('#030409'), r=(12.4, 14.2), at=(-1.2, .2), sclera='#fdfcfc', shade=lin('#a9a2ac'), spark=None, late=sky))
    p.head_(dict(eye_y=.508, chin_y=.450, crown_y=.632, eye=eye, eye_x=.0345, width=.0730, jaw=.86, chin_w=.013, mouth_w=13, mouth=.026, mouth_curve=1.8, nose_y=.050, nose=.0070, socket=.0022, lip=.5, lip_c=lin('#f0a08c'), mouth_c=lin('#8a3c30'), nose_c=lin('#ec9c84'), blush=lin('#f0805c'), blush_a=.42, line='#a0523a'))
    def ticks(P, at):
        for x in (1, -1): cx, cy = at(x * .0505, .4935); [P.line([(cx + x * d, cy), (cx + x * (d - 1.6), cy + 3.2)], .55, lin('#a03a24')) for d in (0, 2.4)]
    p.face_paint(SKIN, ticks); H = p.h; hid = lambda v: (v[:, 1] < .43) & (np.abs(v[:, 0]) < .052) & (v[:, 1] > .285) | (np.abs(v[:, 0]) > .05) & (v[:, 1] > .34) | (v[:, 1] < .150) & (v[:, 0] > 0) | (v[:, 0] < 0) & (v[:, 1] < .262); m = p.neck_shadow(p.skin(sk, hid, .006), .47, .44) if False else p.skin(sk, hid, .006); q = p.parts.pop(); p.parts.append((q[0], sk, skin, None))

    # ---------------- hair: a full white bob, its ends turned in under the chin
    p.hair_setup(centre=(0, 34, -12), radius=(89, 106, 102)); p.valley = .9; hr = p.hair_paint(HAIR, HAIR_D, '#fbfaf6', tip=lin('#d6d5ca'), gloss='#ffffff', ring=.30, lines=.35, ink=lin('#6c706a')); p.cap(hr, curve((0, 40), (50, 26), (76, -4), (100, -30), (180, -46)))
    full = ((0, .45), (.3, 1), (.7, .98), (.9, .62), (1, .03)); hook = ((0, .4), (.25, .95), (.6, 1), (.85, .66), (1, .02))
    for pts, w, t in (([(6, 126, 32), (4, 108, 72), (-6, 66, 92), (-9, 30, 95), (3, -2, 94)], 34, 9), ([(10, 126, 30), (22, 108, 70), (31, 70, 88), (37, 42, 88), (52, 16, 80)], 34, 9), ([(-2, 126, 30), (-20, 108, 70), (-34, 70, 86), (-42, 40, 86), (-52, 16, 80)], 32, 9), ([(14, 128, 24), (44, 104, 56), (62, 58, 70), (72, 22, 66), (74, -6, 62)], 32, 9), ([(-10, 128, 24), (-44, 104, 56), (-62, 58, 70), (-73, 22, 64), (-74, -4, 60)], 32, 9)): p.lock([H(*q) for q in pts], w, t, hr, taper=full, seg=9)
    for x in (1, -1):
        for pts, w, t, b in (([(x * 12, 130, 18), (x * 52, 108, 40), (x * 80, 54, 48), (x * 88, -4, 46), (x * 78, -44, 58), (x * 46, -66, 78)], 46, 12, 3), ([(x * 12, 130, 10), (x * 56, 108, 22), (x * 88, 50, 22), (x * 96, -10, 18), (x * 88, -56, 30), (x * 58, -84, 58)], 48, 12, 3), ([(x * 10, 130, 0), (x * 56, 106, -2), (x * 90, 46, -8), (x * 98, -14, -14), (x * 88, -62, -6), (x * 60, -92, 22)], 50, 12, 3)): p.lock([H(*q) for q in pts], w, t, hr, bones=b, taper=hook, seg=9)
        p.lock([p.sk(x * 104, 14, 1.0), p.sk(x * 108, -8, 1.12), H(x * 122, -8, -34), H(x * 146, 6, -40)], 34, 9, hr, bones=2, taper=((0, .5), (.35, 1), (.7, .7), (1, .01)), seg=7)
    for lay, (n, e1, kk) in enumerate(((9, -46, 1.05), (8, -30, 1.10), (7, -10, 1.13))):
        for az in np.linspace(118 - 6 * lay, 242 + 6 * lay, n): p.lock([p.sk(180, 84), p.sk(az, 50, 1.02), p.sk(az, 14, kk), p.sk(az, e1 + 14, kk + .02), p.sk(az, e1 - 6, kk - (.02 if lay else .10))], 50 - 3 * lay, 10, hr, taper=((0, .3), (.35, .95), (.7, 1), (.88, .62), (1, .02)), seg=7)
    # the star in it, and a small one
    st = p.colour(lin('#0a0d22'), GLOSS); [p.place(bent(plate(star2(4, r, r * .22, curved=.35, stretch=(.8, 1)), .004, .003), 3), HEAD, H(*at), st, basis(f_) @ rot((0, 0, 1), tw)) for at, f_, r, tw in (((88, 58, 60), (.80, .30, .52), .062, .35),)]

    # ---------------- the crown that floats behind it
    c = H(0, 166, -34); ti = .52; ph = np.linspace(-pi, pi, 81); RR = .094; ring = lambda a, r, z: c + A([math.sin(a) * r, math.cos(a - pi) * r * math.sin(ti) + z * math.cos(ti), math.cos(a) * r * math.cos(ti) + z * math.sin(ti)]); wall = lambda a: .013 + .009 * smooth(1.2, 3.0, abs(a))
    cp = p.area(56, 3, lambda P: (P.grad([(0, lin('#e58860')), (.4, ORANGE), (1, lin('#b04e30'))], m=GLOSS), [P.line([(X, 2.9), (X + 1.9, .5), (X + 3.8, 2.9)], .20, lin('#5e1c12'), curved=True) for X in np.arange(.4, 54, 3.8)], P.line([(0, .15), (56, .15)], .3, lin('#f4a47c'))), 12)
    for r, d in ((RR, 1), (RR - .007, -1)): P_ = A([[ring(a, r, z * wall(a)) for a in ph] for z in np.linspace(1, 0, 4)]); m = grid(P_, uv=np.stack(np.meshgrid(np.linspace(0, 1, 81), np.linspace(0, 1, 4)), -1)); m = m if (m.n * (m.v - c) * d).sum() > 0 else flip_(m); m.uv1 = m.uv.copy(); p.rigid(m, HEAD); p.add(m, cp, lining=cp)
    for z in (0, 1): P_ = A([[ring(a, r, z * wall(a)) for a in ph] for r in (RR, RR - .007)]); m = grid(P_).dot(.5, .5); m = m if (m.n @ A([0, math.cos(ti), math.sin(ti)])).sum() * (2 * z - 1) > 0 else flip_(m); p.rigid(m, HEAD); p.add(m, O)
    b = ring(pi, RR + .001, .010); f = basis((0, .30, .95), (0, 1, -.35)); sp = plate(outline((0, .112), (.004, .092), (.010, .074), (.0045, .072), (.0052, .040), (.010, .020), (.022, .006), (.024, -.004), (.012, -.004), (.007, -.030), (.011, -.044), (0, -.070), (-.011, -.044), (-.007, -.030), (-.012, -.004), (-.024, -.004), (-.022, .006), (-.010, .020), (-.0052, .040), (-.0045, .072), (-.010, .074), (-.004, .092)), .007, .004); p.place(sp, HEAD, b, O, f); q = Mesh(sp.v * [1, 1, -1], sp.f[:, ::-1], sp.uv.copy()); p.place(q, HEAD, b, O, f)
    for x in (1, -1):
        g = plate(outline((x * .004, .052), (x * .020, .070, x * .008, .066), (x * .040, .050, x * .036, .068), (x * .034, .036), (x * .028, .050, x * .034, .044), (x * .018, .050, x * .022, .056), (x * .022, .034, x * .014, .042), (x * .004, .040)), .005, .003); p.place(g, HEAD, b, O, f); p.place(Mesh(g.v * [1, 1, -1], g.f[:, ::-1], g.uv.copy()), HEAD, b, O, f)

    # ---------------- romper
    def top(front):
        def paint(P):
            w, h = P.w, P.h; c = w / 2; Y = lambda y: (.445 - y) * 100; X = lambda a: c + a * 100; P.all(WHITE)
            if not front: P.line([(c, 0), (c, h)], .16, lin('#8d90a4')); return
            P.fill([(X(-.034), 0), (X(.034), 0), (X(.022), Y(.405)), (X(0), Y(.392)), (X(-.022), Y(.405))], GREY); P.fill([(X(-.015), 0), (X(.015), 0), (X(.011), Y(.412)), (X(.004), Y(.404)), (X(-.004), Y(.404)), (X(-.011), Y(.412))], ORANGE, m=GLOSS); [P.fill([(X(d * .008), Y(.386)), (X(d * .024), Y(.366)), (X(d * .012), Y(.352)), (X(d * .014), Y(.366))], ORANGE, m=GLOSS) for d in (1, -1)]; [P.line([(X(d * .030), Y(.43)), (X(d * .026), Y(.38)), (X(d * .032), Y(.33))], .16, lin('#6c7086'), curved=True) for d in (1, -1)]
        return paint
    p.suit(p.area(14, 14, top(True), 18), p.area(14, 14, top(False), 10), (.07, .305, .445), lambda v: (v[:, 1] > .443) | (v[:, 1] < .30) | (np.abs(v[:, 0]) > .054), .006)
    def puff(P):
        w, h = P.w, P.h; P.all(WHITE); P.fill([(0, h * .86), (w, h * .86), (w, h), (0, h)], GREY)
        for X in (w * .25, w * .75):
            P.fill(outline((X - 2.0, h * .16), (X + 1.5, h * .10, X, h * .06), (X + 2.0, h * .30, X + 2.6, h * .18), (X + .4, h * .24, X + 1.2, h * .22), (X - 1.4, h * .26, X - .6, h * .20)), ORANGE, m=GLOSS); P.fill(outline((X - 2.8, h * .34), (X - .6, h * .46, X - 1.4, h * .36), (X + 1.0, h * .34, X + .2, h * .46), (X + 2.6, h * .48, X + 2.4, h * .32), (X + .8, h * .78, X + 2.6, h * .66), (X + .6, h * .56, X - .2, h * .70), (X - 1.4, h * .62, X - .2, h * .52), (X - 2.6, h * .56, X - 2.2, h * .70)), ORANGE, m=GLOSS); P.fill(outline((X - 1.1, h * .50), (X, h * .55, X - .4, h * .48), (X - .8, h * .60, X, h * .62)), WHITE)
        P.fill([(w * .47, 0), (w * .53, 0), (w * .515, h), (w * .485, h)], GREY); P.line([(0, h * .86), (w, h * .86)], .16, lin('#2a2d3c'))
    A_ = np.linspace(-pi, pi, 57); V = np.linspace(0, 1, 16); rad = curve((0, .046), (.18, .060), (.5, .073), (.8, .072), (1, .050)); P_ = A([[(math.sin(a) * rad(v) * 1.02, .366 - .104 * v - .010 * v * math.cos(2 * a), math.cos(a) * rad(v) * .92 - .006 * math.sin(v * pi)) for a in A_] for v in V]); m = grid(P_, uv=np.stack(np.meshgrid(np.linspace(0, 1, 57), V), -1)); m = m if (m.n * (m.v - [0, .31, 0])).sum() > 0 else flip_(m); p.rigid(m, PEL); p.add(m, p.area(50, 11, puff, 13)); q = band(path([(math.sin(a) * .049, .367, math.cos(a) * .045) for a in np.linspace(0, 2 * pi, 30)], 40), unit(A([(math.sin(a), 0, math.cos(a)) for a in np.linspace(0, 2 * pi, 40)])), .010, .003); p.rigid(q, BIP + 'Spine'); p.add(q, gr)
    # collar in night blue, white capelets edged in slate
    nk = p.solid.pick(['neck', 'torso']); m = shell(nk, [(0, .462, .002), (0, .446, -.002), (0, .428, -.004)], lambda U, V: .007 + .008 * V, nu=32, nv=6, rmax=.09); p.fit(m, nk); p.add(m, nv_, lining=nv_)
    cl = p.area(12, 9, lambda P: (P.all(GREY), P.fill(outline((.6, .6), (11.4, .6, 6, -.4), (10.8, 5.2, 11.6, 3), (6, 6.2, 8.4, 6.6), (1.2, 5.2, 3.4, 6.6)), WHITE), P.line([(6, 0), (6, 6.4)], .14, lin('#9094aa'))), 14)
    for side, x in SIDES:
        U, Vv = np.meshgrid(np.linspace(-1, 1, 15), np.linspace(0, 1, 9)); an = U * 1.25; r = .010 + .052 * Vv; P_ = np.stack([x * (.024 + r * np.cos(an) * 1.05), .444 - .010 * Vv - .042 * Vv ** 2.0 - .006 * U ** 2, np.sin(an) * r * 1.0 - .004], -1); m = grid(P_, uv=np.stack([(U + 1) / 2, Vv], -1)); m = m if m.n[:, 1].sum() > 0 else flip_(m); m.uv1 = m.uv.copy(); m.P = P_; k = smooth(.2, 1, Vv.ravel()) * .5; p.rig(m, [T2, f'{BIP}{side} UpperArm'], np.stack([1 - k, k], 1)); p.add(m, cl, lining=gr); p.trim(m, 'bottom', .004, .003, gr)

        # sleeves that open into great petalled cuffs
        F_, U_ = f'{BIP}{side} Forearm', f'{BIP}{side} UpperArm'; Lx = p.__dict__['armline' + side]; L = lambda t: p.line_(Lx, t, t, 1)[0]; dr = unit(Lx[2] - Lx[1])
        def slv(P): w, h = P.w, P.h; P.all(WHITE); [P.line([(w * a, 0), (w * a, h * .55), (w * (a + .03), h * .62), (w * (a + .03), h)], .14, lin('#33374a')) for a in (.22, .28, .72, .78)]; [P.fill([(w * a, h * .2), (w * (a + .10), h * .30), (w * (a + .02), h * .27)], GREY, a=.8) for a in (.4, .05, .6)]
        p.add(p.arm_shell(side, .02, .74, lambda U, V: .005 + .010 * V, nu=26, nv=16), p.area(13, 13, slv, 12)); fr = basis(dr, (0, 0, 1)); cu = L(.80)
        # a cuff is a fat ring, open towards the hand
        th = np.linspace(0, 2 * pi, 37); pr = curve((0, .020), (.18, .034), (.5, .043), (.82, .046), (1, .040)); inn = curve((0, .040), (.4, .033), (1, .020)); tk = np.linspace(0, 1, 9)
        for rr, z0, z1, ar, out in ((pr, -.022, .030, p.area(28, 6, lambda P: (P.all(ORANGE, GLOSS), P.fill([(0, 4.4), (28, 4.4), (28, 6), (0, 6)], RUST), [P.line([(X, 0), (X + .6, 2.6), (X, 4.4)], .16, lin('#7a2a1c'), curved=True) for X in np.arange(2, 28, 5.6)]), 12), 1), (inn, .030, .002, p.area(28, 5, lambda P: (P.all(GREY), P.fill([(0, 0), (28, 0), (28, .7), (0, .7)], RUST), [P.fill(outline((X, 1.2), (X + 2.4, 1.3, X + 1.2, .7), (X + 2.2, 3.2, X + 3.0, 2.4), (X + .2, 3.0, X + 1.2, 3.8)), WHITE) or P.line(outline((X, 1.2), (X + 2.4, 1.3, X + 1.2, .7), (X + 2.2, 3.2, X + 3.0, 2.4), (X + .2, 3.0, X + 1.2, 3.8)), .2, lin('#22242f'), closed=True) for X in np.arange(1.2, 28, 5.6)]), 12), -1)):
            P_ = A([[cu + fr @ A([math.cos(t) * rr(v) * (1 + .05 * math.cos(5 * t)), math.sin(t) * rr(v) * (1 + .05 * math.cos(5 * t)), lerp(z0, z1, v)]) for t in th] for v in tk]); m = grid(P_, uv=np.stack(np.meshgrid(np.linspace(0, 1, 37), tk), -1)); d_ = m.v - cu; d_ = d_ - (d_ @ dr)[:, None] * dr; m = m if (m.n * d_).sum() * out > 0 else flip_(m); p.rigid(m, F_); p.add(m, ar)
        for i, t in enumerate(np.linspace(-1.9, 1.9, 5)):
            o = fr @ A([math.cos(t + pi / 2 * 0), math.sin(t), 0]); sgn = x if fr[0][0] * x > 0 else -x; o = unit(A([x * abs(math.cos(t * .62)), .35 * math.cos(t), math.sin(t * .62) * 1.15])); o = unit(o - dr * (o @ dr)); tip = unit(o + dr * -.15); m3 = np.stack([tip, unit(np.cross(dr, tip)), unit(np.cross(tip, unit(np.cross(dr, tip))))], 1); g = leaf(.048 - .006 * abs(i - 2), .030); z = cu + o * .038 + dr * .004; p.place(g, F_, z, O, m3); p.place(Mesh(g.v * [1, 1, -1], g.f[:, ::-1], g.uv.copy()), F_, z, O, m3)
        p.hands[side].k = .0018; p.hand(side, sk, mat=skin, step=.0021); brc = lambda P: (P.all(WHITE), P.line([(0, .25), (14, .25)], .3, GREY), P.line([(0, 3.7), (14, 3.7)], .3, GREY), [P.fill([(X, .9), (X + 1.0, 2.0), (X, 3.1), (X - 1.0, 2.0)], SKIN) or P.line([(X, .9), (X + 1.0, 2.0), (X, 3.1), (X - 1.0, 2.0)], .26, lin('#c9552f'), closed=True) for X in (3.5, 10.5)]); m = p.arm_shell(side, .80, 1.02, lambda U, V: .0035 + .004 * V, nu=24, nv=6, bottom=lambda a: .78 + .22 * np.cos(2 * a)); p.add(m, p.area(14, 4, brc, 16), lining=gr)

    # ---------------- the cape: a piece of night sky in four tails
    g_ = np.random.default_rng(6); sky_ = [(g_.uniform(0, 12), g_.uniform(0, 40), g_.uniform(.05, .16)) for _ in range(70)]
    ca = p.area(12, 40, lambda P: (P.grad([(0, NAVY), (.35, lin('#070d1e')), (.75, lin('#0e2a54')), (1, lin('#2a66a8'))]), [P.circle(x, y, r, lin('#9ac4ff'), glow=.8) for x, y, r in sky_], P.line(star2(4, 1.3, .35) + [6, 26], .14, lin('#6aa0f0'), closed=True, glow=.7)), 10)
    for i, (x0, x1, yy, z1, w, l) in enumerate(((-.030, -.110, .215, -.215, .072, 0), (-.012, -.045, .120, -.270, .084, 1), (.012, .050, .140, -.265, .084, 1), (.030, .118, .235, -.205, .072, 0))): pts = [(x0, .440, -.022), (x0 * 1.6, .395, -.066), (lerp(x0, x1, .5), lerp(.36, yy, .45), lerp(-.07, z1, .62)), (x1, yy, z1)]; p.ribbon(pts, lambda k, w=w: w * (.45 + .62 * np.sin(np.clip(k * .9 + .1, 0, 1) * pi) ** .7) * (1 - smooth(.80, 1.0, k) * .97), ca, p.chain(f'Bone_Cape{i}', T2, path(pts, 5)[:4]), up=(x0 * 4, .30, -1), seg=7, root=T2)
    P_ = A([[(math.sin(a) * lerp(.022, .056, v), .452 - .050 * v - .010 * v * abs(math.sin(a * 3)), math.cos(a) * lerp(.022, .052, v) - .006 * v) for a in np.linspace(pi - 1.75, pi + 1.75, 31)] for v in np.linspace(0, 1, 8)]); m = grid(P_, uv=np.stack(np.meshgrid(np.linspace(0, 1, 31), np.linspace(0, .3, 8)), -1)); m = m if (m.n * (m.v - [0, .42, 0]) * [1, .4, 1]).sum() > 0 else flip_(m); m.uv1 = m.uv.copy(); p.rigid(m, T2); p.add(m, ca, lining=nv_)
    for x in (1, -1):
        for y, l in ((.436, .060), (.424, .046)): p.place(strand(path([(x * .030, y, -.012), (x * (.030 + l * .6), y - .004, -.022), (x * (.030 + l), y + .008, -.032)], 12), lambda k: .016 * np.sin(np.clip(k * .85 + .15, 0, 1) * pi) ** .7, .004, (0, .5, -1), 5, 2), T2, (0, 0, 0), nv_)

    # ---------------- legs: one stocking, two boots, leaves of gold
    for side, x in SIDES:
        T_, C_, F_ = f'{BIP}{side} Thigh', f'{BIP}{side} Calf', f'{BIP}{side} Foot'; L_ = p.__dict__['legline' + side]; LL = lambda t: p.line_(L_, t, t, 1)[0]
        # ring of leaves at the thigh
        m = p.leg_shell(side, .02, .20, lambda U, V: .008 + .010 * np.sin(V * pi) ** .7, nu=34, nv=7); p.add(m, p.area(18, 5, lambda P: (P.all(ORANGE, GLOSS), P.line([(0, 3.4), (18, 3.4)], .3, RUST), [P.fill(outline((X, 1.0), (X + 1.6, 1.0, X + .8, .5), (X + 1.4, 2.6, X + 2.0, 1.8), (X + .1, 2.4, X + .8, 3.0)), GREY) for X in np.arange(.8, 18, 4.5)]), 12), lining=gr)
        for t in np.linspace(-1.15, 1.15, 4): o = unit(A([x * math.cos(t), -.10, math.sin(t)])); d_ = unit(o * .8 + A([0, -.62, 0])); s_ = unit(np.cross(A([0, 1, 0]), o)); m3 = np.stack([d_, s_, unit(np.cross(d_, s_))], 1); g = leaf(.044, .034); z = LL(.15) + o * .044; p.place(g, T_, z, O, m3); p.place(Mesh(g.v * [1, 1, -1], g.f[:, ::-1], g.uv.copy()), T_, z, O, m3)
        if x < 0:
            def stock(P): w, h = P.w, P.h; P.all(WHITE); P.line([(0, h * .03), (w, h * .03)], .4, ORANGE); [(P.fill(outline((X, .8), (X + .8, 1.7), (X, 2.6), (X - .8, 1.7)), SKIN), P.line(outline((X, .8), (X + .8, 1.7), (X, 2.6), (X - .8, 1.7)), .2, ORANGE, closed=True)) for X in np.arange(1.4, w, 2.7)]; [P.fill(outline((w * .25 + d * 1.1, h * .52), (w * .25 + d * .8, h * .64, w * .25 + d * 1.5, h * .58), (w * .25 + d * 1.1, h * .52, w * .25 + d * .6, h * .58)), GREY) for d in (1, -1)]
            p.add(p.leg_shell(side, .20, .66, .003, nu=30, nv=18), p.area(16, 11, stock, 12))
        else: m = p.leg_shell(side, .23, .27, .0035, nu=28, nv=3); p.add(m, gr)
        # crumpled gold below the knee, its points turned outwards
        m = p.leg_shell(side, .52, .70, lambda U, V: .006 + .014 * np.sin(np.clip(V * 1.05, 0, 1) * pi) ** .7 + .004 * np.sin(U * 2 * pi * 5 + V * 4) * (1 - V), nu=44, nv=8, top=lambda a: .16 * np.cos(4 * a)); p.add(m, p.area(18, 5, lambda P: (P.all(ORANGE, GLOSS), [P.line([(X, 0), (X + 1.6, 2.4), (X + .6, 5)], .5, RUST, curved=True, a=.8) for X in np.arange(.5, 18, 3.6)]), 12), lining=R_)
        for t, l in ((-.2, .040), (1.1, .046), (2.3, .036), (3.6, .034), (4.8, .042)): o = unit(A([math.sin(t), .0, math.cos(t)])); d_ = unit(o + A([0, .55, 0])); s_ = unit(np.cross(A([0, 1, 0]), o)); m3 = np.stack([d_, s_, unit(np.cross(d_, s_))], 1); g = leaf(l, .030, .005); z = LL(.585) + o * .034; p.place(g, C_, z, O, m3); p.place(Mesh(g.v * [1, 1, -1], g.f[:, ::-1], g.uv.copy()), C_, z, O, m3)
        def boot(P): w, h = P.w, P.h; P.all(WHITE); [P.fill(outline((X - 1.9, 0), (X + 1.9, 0), (X + 1.6, h * .20), (X + .5, h * .30, X + 1.4, h * .30), (X, h * .52), (X - .5, h * .30), (X - 1.6, h * .20, X - 1.4, h * .30)), ORANGE, m=GLOSS) for X in (w * .25, w * .75)]; [P.circle(X + d * 1.0, h * .20, .42, WHITE) for X in (w * .25, w * .75) for d in (1, -1)]; [P.line([(w * a, h * .3), (w * a, h)], .12, lin('#7c8096')) for a in (.5, .02)]
        p.add(p.leg_shell(side, .66, 1.0, lambda U, V: .006 - .001 * V, nu=28, nv=14), p.area(14, 9, boot, 12))
        shoe(p, side, x, WHITE, O, heel=.018, toe=ORANGE)
    p.save()


if __name__ == '__main__': build()
