from people import *

WHITE, SHADE, BLUE, DEEP, BLACK, GOLD, SKY, SKIN = '#e6e5de', '#a39bb0', '#5a88bd', '#3c62a0', '#2b2428', '#c48a5c', '#8cc4dc', '#ecdbc9'
HAIR = ('#efe6c2', '#c4ac78', '#f8f2d6')


def build():
    p = Dressed('lumine', dict(hip=.83, waist_y=1.02, neck=1.235, head=1.30, shoulder=.098, shoulder_y=1.198, waist=.053, chest=.071, hips=.092, bust=.045, bust_y=-.004, neck_r=.027, delt=.034, arm_angle=28, upper=.19, fore=.185, arm=(.027, .0245, .027, .0185), hand=.86, finger=.0068, hip_x=.066, knee_x=.078, ankle_x=.084, knee=.455, ankle=.085, foot=.9, leg=(.066, .054, .039, .041, .024)))
    p.tex['metal.webp'] = metal_map(); p.mats['Body'] = dict(maps=dict(_MTMap='metal.webp'), float=dict(_MTMapBrightness=3), color=dict(_FirstShadowMultColor=[.55, .5, .68], _MTMapDarkColor=[.42, .22, .14], _OutlineColor=[.22, .18, .28]), node='Body'); skin = p.shaded(); p.hair_shade((.82, .72, .52), '#7a5a34')
    eye = dict(w=41, in_y=-5.0, out_y=2.0, tilt=.03, top=[(-.62, 7.6), (-.1, 13.0), (.5, 11.4)], low=[(-.5, -10.8), (.1, -13.2), (.62, -9.6)], shut=[(-1, -5), (-.3, -10.6), (.4, -10.2), (1, -.5)], grin=7, lash=[(-1, 1.6), (-.6, 5.0), (.1, 6.8), (.7, 7.6), (1, 4.0)], wing=(6.4, 4.6), spikes=[(.45, 3.2, .5), (.68, 4.6, .9), (.9, 5.0, 1.2)], under=[(-.1, .98, .9)], low_spikes=[(.42, 2.2, .3), (.62, 2.8, .5), (.82, 2.8, .8)], lash_c='#241412', fold=1.7, fold_c='#b05a48', brow=[(-.95, 20.4), (-.2, 23.4), (.95, 20.6)], brow_t=[(0, 1.1), (.3, 1.5), (1, .3)], brow_c='#a08050', paint=iris('#5a2410', '#c07420', '#ffdc84', '#2c120c', '#1c0a08', r=(11.4, 14.0), at=(0, .2), extra=lambda P, x, y, r: [P.ring(x, y - .3, q, .55, c, a=a) for q, c, a in ((6.2, '#5a2410', .55), (8.6, '#8a4416', .45))], sclera='#f6f0ea', shade='#b8a8b8'))
    p.head_(dict(eye_y=1.381, chin_y=1.293, crown_y=1.522, eye=eye, eye_x=.0415, width=.0775, jaw=.835, chin_w=.012, mouth_w=16, mouth=.034, nose_y=.06, lip_c='#e8a898', mouth_c='#a8584c'))
    def makeup(P, at):
        for x in (-1, 1): cx, cy = at(x * .0415, 1.381); P.fill(f'M{cx - 21} {cy - 2}Q{cx} {cy - 25} {cx + 21} {cy - 6}Q{cx + 27 * x} {cy + 2} {cx + 16 * x} {cy + 8}Q{cx} {cy - 8} {cx - 21} {cy - 2}Z', '#f07050', m=None, glow=None, a=.55, blur=2.6)
    p.face_paint(SKIN, makeup)
    sk = p.colour(SKIN, mat=skin); hidden = lambda v: (v[:, 1] < 1.07) & (np.abs(v[:, 0]) < .115) & (v[:, 1] > .70) | (v[:, 1] < .5) | (np.abs(v[:, 0]) > .125) & (v[:, 1] < 1.08)
    p.neck_shadow(p.skin(sk, hidden, .0085), 1.29, 1.245); m = p.parts.pop(); p.parts.append((m[0], sk, skin, None))
    for side, x in SIDES: p.hand(side, sk, mat=skin)

    # ---------------- hair
    p.hair_setup(); hr = p.hair_paint(*HAIR, tip='#e2cf98', gloss='#fff8d8', ring=.3); p.cap(hr, curve((0, 48), (50, 34), (85, 2), (130, -34), (180, -42))); H = p.h
    full = ((0, .5), (.3, 1), (.65, .92), (.88, .5), (1, .02))
    for pts, w, t in [
        ([(0, 166, 12), (-22, 152, 58), (-60, 104, 82), (-83, 46, 74), (-88, -6, 58)], 54, 12), ([(0, 166, 14), (-6, 152, 66), (-28, 104, 95), (-52, 58, 92), (-60, 22, 84)], 46, 11), ([(0, 166, 14), (6, 150, 72), (4, 104, 100), (-14, 62, 99), (-34, 24, 95)], 42, 11),
        ([(0, 166, 14), (14, 150, 70), (32, 104, 96), (24, 62, 99), (-4, 20, 99)], 44, 11), ([(0, 166, 12), (26, 150, 60), (62, 104, 82), (64, 58, 86), (40, 26, 92)], 48, 12),
        ([(4, 166, 6), (46, 150, 44), (90, 92, 62), (104, 22, 58), (98, -36, 60), (76, -66, 70)], 58, 13), ([(-4, 166, 6), (-46, 150, 44), (-90, 92, 58), (-104, 22, 52), (-98, -34, 54), (-80, -62, 64)], 58, 13),
        ([(0, 168, 0), (70, 134, 16), (106, 62, 20), (110, -8, 16), (116, -38, 10), (142, -52, 6)], 52, 12), ([(0, 168, 0), (-70, 134, 14), (-106, 62, 18), (-110, -8, 14), (-116, -36, 8), (-140, -50, 4)], 52, 12)]: p.lock([H(*q) for q in pts], w, t, hr, taper=full, seg=9)
    for x in (1, -1): p.lock([H(x * 88, 34, 30), H(x * 96, -20, 34), H(x * 95, -78, 40), H(x * 88, -124, 50), H(x * 66, -158, 62)], 30, 13, hr, bones=5, hold=2, taper=((0, .5), (.35, .95), (.7, 1), (.9, .55), (1, .02)), seg=9, v=(.35, 1)); p.lock([H(x * 84, 20, 14), H(x * 86, -40, 16), H(x * 78, -84, 26), H(x * 62, -108, 40)], 22, 9, hr, v=(.35, 1))
    for i, az in enumerate(np.linspace(78, 282, 11)):
        k = math.sin(math.radians(az)); q = i % 2; p.lock([p.sk(az, 86), p.sk(az, 52, 1.02 + .02 * q), p.sk(az, 14, 1.03 + .02 * q), p.sk(az, -22, .99 + .03 * q), p.sk(az, -48, .84), p.sk(az, -60, .70 + .16 * q)], 62, 13, hr, taper=full, seg=9)
    for az, el in ((172, 34), (196, 26)): p.lock([p.sk(az - 6, el + 22, 1.03), p.sk(az, el + 6, 1.10), p.sk(az + 6, el - 8, 1.13), p.sk(az + 16, el - 13, 1.26)], 26, 7, hr, v=(.4, 1))
    for x in (1, -1): p.lock([p.sk(x * 100, 8, 1.03), p.sk(x * 106, -14, 1.08), p.sk(x * 112, -24, 1.18), p.sk(x * 116, -24, 1.36)], 34, 9, hr, v=(.4, 1))
    # the flower over her right temple, and feathers behind the left ear
    petal = lambda l, w: plate(outline((0, 0), (0, l, -w * 1.25, l * .62), (0, 0, w * 1.25, l * .62)), .0025, .004, .5)
    def bloom(at, k, turn, col, tip, nrm):
        ar = p.area(3, 4, lambda P: (P.grad([(0, tip), (.55, col), (1, mixc(col, '#6a5a80', .5))]), P.line([(1.5, .3), (1.5, 4)], .08, '#8a7a9c', a=.8))); f = basis(nrm)
        for i in range(5): p.place(petal(.040, .019), BIP + 'Head', at, ar, f @ rot((0, 0, 1), turn + i * 2 * pi / 5) @ rot((1, 0, 0), .42), k)
        for i in range(5): p.place(tube(path([(0, 0, 0), (0, .008, .008), (0, .014, .012)], 6), .0011, 5), BIP + 'Head', at, '#f4f0e8', f @ rot((0, 0, 1), i * 1.26), k)
    bloom(H(-99, 62, 62), 1.0, .2, '#dcd8dc', '#f2f0ee', (-.75, .1, .66)); bloom(H(-104, 92, 26), 1.05, .9, '#5c5270', '#847a98', (-.9, .3, .3))
    for a, l, c in ((2.4, .05, '#58b8d0'), (3.3, .046, '#a4e8f0'), (1.7, .04, '#4a7fb0')): p.place(petal(l, .015), BIP + 'Head', H(-108, 60, 44), c, basis((-.85, 0, .5)) @ rot((0, 0, 1), a))
    fe = p.area(2, 6, lambda P: (P.grad([(0, '#a8d8ea'), (.6, '#6fa8cc'), (1, '#40608c')]), P.line([(1, 0), (1, 6)], .07, '#2c4468'), [P.line([(1, y), (1 + d * .9, y - .6)], .03, '#48709c', a=.7) for y in np.arange(1, 5.6, .35) for d in (-1, 1)], [P.fill([(1 + d * 1.0, y), (1 + d * .3, y + .15), (1 + d * 1.0, y + .28)], '#2c4468') for y, d in ((2.2, 1), (3.4, -1), (4.3, 1))]))
    fb = p.chain('Bone_FeatherA', BIP + 'Head', [H(98, -4, -8), H(118, -24, -20)]); fb2 = p.chain('Bone_FeatherB', BIP + 'Head', [H(98, -10, -10), H(116, -56, -22)])
    for pts, b in (([H(98, -4, -8), H(118, -22, -20), H(146, -36, -34)], fb), ([H(98, -10, -10), H(114, -52, -22), H(142, -94, -30)], fb2)): m = strand(path(pts, 12), lambda k: .030 * np.sin(np.clip(k * .93 + .07, 0, 1) * pi) ** .7, .002, (.5, .2, -.8), 5); p.hang(m, b); p.add(m, fe)

    # ---------------- bodice and scarf
    bust = lambda a: .16 + .26 * smooth(1.2, 2.2, np.abs(turn_(a))) - .06 * bump(np.abs(turn_(a)), .62, .3) + .34 * np.exp(-(turn_(a) / .2) ** 2)
    def bodice(P):
        w = P.w; P.all(WHITE); P.grad([(0, WHITE), (.55, WHITE), (1, SHADE)]); y = lambda x, o: 1.0 + o
        P.line([(0, 1.15), (w * .3, .95), (w * .42, .95), (w * .5, 2.6), (w * .58, .95), (w * .7, .95), (w, 1.15)], .42, BLUE); P.line([(w * .44, 5.6), (w * .5, 3.6), (w * .56, 5.6)], .16, SHADE); P.fill([(w * .47, 6), (w * .5, 4.2), (w * .53, 6)], BLACK); P.line([(w * .42, 6.2), (w * .49, 3.0), (w * .60, .2)], .12, SHADE)
    ar = p.area(46, 8.4, bodice, 14); m = p.torso_shell(1.205, 1.078, .004, nu=72, nv=20, top=bust); p.add(m, ar); p.trim(m, 'top', .004, .0022, WHITE)
    corset = p.area(40, 9, lambda P: (P.all(BLACK), [P.line([(P.w * k, 0), (P.w * k, 9)], .12, '#4a4048') for k in (.2, .35, .65, .8)], [P.line([(P.w * a, y), (P.w * b, y + 1.9)], .32, '#a79cb8', closed=False) for y in (.6, 2.6, 4.6, 6.4) for a, b in ((.0, .04), (.04, .0), (1, .96), (.96, 1))]), 12); p.add(p.torso_shell(1.09, .995, .0045, nu=60, nv=10), corset)
    choker = shell(p.solid.pick(['neck', 'torso']), [(0, 1.262, -.008), (0, 1.236, -.012), (0, 1.21, -.014)], .003, nu=36, nv=6, rmax=.15); p.fit(choker, p.solid.pick(['neck', 'torso'])); p.add(choker, BLACK)
    for x in (1, -1): q = band(p.lay_on(path([(x * .024, 1.226, .1), (0, 1.196, .1), (-x * .024, 1.172, .1)], 9)), (0, 0, 1), .017, .002, .001); p.fit(q, p.solid.pick(['torso'])); p.add(q, BLACK)
    def scarfp(P):
        P.all(WHITE); w, h = P.w, P.h
        for y in (h * .2, h * .84): P.line([(0, y), (w, y)], .5, BLUE)
        for c in (w * .47, w * .97, w * .03): P.ring(c - 3.2, h * .5, .95, .34, BLUE); P.line([(c - 2.3, h * .45), (c - .5, h * .42)], .34, BLUE); P.line(star2(4, 1.1, .75, turn=0) + [c + .5, h * .45], .3, BLUE, closed=True); P.fill(star2(4, .72, .5) + [c + .5, h * .45], '#ffffff', glow=.5); P.line([(c + 1.4, h * .4), (c + 3.4, h * .3)], .3, BLUE)
    sa = p.area(44, 6.4, scarfp, 14); th = np.linspace(-pi, pi, 61); R = []
    for a in th: c, q = math.cos(a), math.sin(a); mid = A([q * .055, 1.246 - .026 * max(c, 0) + .006 * -min(c, 0) + .010 * q, -.010 + c * (.056 if c > 0 else .046)]); o = unit(A([q, 0, c])); up = A([0, 1, 0]); R.append([mid + o * (.0125 * math.cos(b) - .008 * math.sin(b)) + up * .029 * math.sin(b) for b in np.linspace(1.75, -1.75, 11)])
    m = grid(np.swapaxes(A(R), 0, 1)); m = m if (m.n * (m.v - [0, 1.24, 0]) * [1, 0, 1]).sum() > 0 else Mesh(m.v, m.f[:, ::-1], m.uv); p.rig(m, [BIP + 'Neck', BIP + 'Spine2'], np.tile([.45, .55], (len(m.v), 1))); p.add(m, sa)

    # ---------------- coat and skirts
    def spread(d): return .010 * np.clip(d / .04, 0, 1) + .43 * np.minimum(d, .32) + .20 * np.maximum(d - .32, 0)
    wr = (.058, .047); y0 = 1.02; ang = np.linspace(-pi, pi, 13); pt = lambda a, t: p.flare(A(a), y0 - .02 - .46 * t, wr, spread); C = p.skirt_chains('A', ang[:-1], pt, 3); C = C + C[:1]
    drop = lambda yh: (y0 - yh) / .48
    # under-skirt: short before, long behind, split at the back
    hem2 = lambda a: .715 - .11 * smooth(.3, 1.5, np.abs(a)) - .235 * smooth(1.2, 3.0, np.abs(a))
    def under(P):
        w, h = P.w, P.h; P.all(WHITE); [P.fill([(x, h * .15), (x + .9 + .02 * x, h), (x - .9, h)], SHADE, a=.95, blur=.08) for x in (3.2, 9.5, 16.2, 23.5)]; k = [0, 2.4, 5, 7.6, 11, 14.5, 18.5, 22, 26, 30, w]; z = [(x, h - (2.2 if i % 2 else 5.4) * (1.25 - x / w * .6)) for i, x in enumerate(k[:-1])]; P.fill(z + [(w, h * .70), (w, h), (0, h)], SKY, a=.94); P.fill([(w * .72, h), (w * .86, h * .93), (w, h * .72), (w, h)], BLUE, a=.8); P.line([(0, h - .12), (w, h - .12)], .3, DEEP)
        X = lambda x: w - x; g = '#8a5c40'; P.line([(X(.35), 0), (X(.35), h)], .9, '#1c161c'); r = h * .56; P.line([(X(7.2), r), (X(4.4), r - 1.1), (X(1), r - 6)], .34, g, curved=True); P.line([(X(7.2), r), (X(4.4), r + 1.1), (X(1), r + 7)], .34, g, curved=True); P.line([(X(4.9), r), (X(3.1), r - .8), (X(1), r - 3.4)], .26, g, curved=True); P.line([(X(4.9), r), (X(3.1), r + .8), (X(1), r + 3.6)], .26, g, curved=True); P.circle(X(7.6), r, .62, g); P.ring(X(0), h * .30, 1.5, .5, g); P.ring(X(0), h * .30, 2.9, .45, g)
    ua = p.area(36, 42, under, 11); lin = p.colour('#8a7a9c', shade=.3)
    f2 = lambda a, v: p.flare(a, y0 - .02 + (hem2(a) - y0 + .02) * v, (wr[0] - .006, wr[1] - .006), lambda d: spread(d) + .008 * np.sin(a * 15) * np.clip(d / .3, 0, 1), over=-.01)
    for x in (1, -1): m = p.cloth(f2, (x * .30, x * (pi - .05)), 56, 20, ua, C, ang, lin); m.uv[:, 0] = m.uv[:, 0] if x > 0 else m.uv[:, 0]
    # coat: two front leaves, two sides, two behind
    def leaf(P):
        w, h = P.w, P.h; P.all(WHITE); P.grad([(0, WHITE), (.75, WHITE), (1, '#cfcad0')]); P.line([(0, h - .45), (w, h - .45)], .95, BLUE); P.line([(0, h - .95), (w, h - .95)], .12, DEEP)
    def front(P): leaf(P); w, h = P.w, P.h; P.line([(.45, 0), (.45, h * .33), (1.1, h * .36), (.45, h * .42), (.45, h)], .95, BLUE); P.line([(.95, h * .42), (.95, h)], .1, DEEP)
    la, fa = p.area(17, 38, leaf, 11), p.area(16, 32, front, 11); orn = plate(star2(4, .017, .0052, stretch=(.62, 1), curved=.2), .004, .003, .7); bead = ball(.0034, 8)
    for x in (1, -1):
        open_ = lambda v: .02 + .20 * smooth(.30, .44, v) + .16 * smooth(.44, .8, v) + .42 * smooth(.72, 1.0, v) ** 1.6
        hf = lambda a: .685 - .012 * smooth(.5, 1, np.abs(a)); g = lambda u, v, x=x: p.flare(x * (open_(v) + (1.06 - open_(v)) * u), 1.098 + (hf(open_(v) + (1.06 - open_(v)) * u) - 1.098) * v, (wr[0] + .004, wr[1] + .006), lambda d: spread(d) + .006, y0=y0, over=.009)
        U, V = np.meshgrid(np.linspace(0, 1, 18), np.linspace(0, 1, 30)); P = g(U, V); m = grid(P, uv=np.stack([U, V], -1), uv1=np.stack([U, V], -1)); m.P = P; G = x * (open_(V) + (1.06 - open_(V)) * U); m = m if (m.n * (m.v * [1, 0, 1])).sum() > 0 else flip_(m); p.fan_at(m, C, ang, G.ravel(), np.clip((y0 - .02 - m.v[:, 1]) / .46, 0, 1)); p.add(m, fa, lining=lin); p.trim(m, 'left', .010, .003, BLUE, sel=(.05, 1)); p.trim(m, 'bottom', .010, .003, BLUE); p.pin(orn, m, (.55, .86), GOLD_(p)); p.pin(bead, m, (.58, .795), GOLD_(p))
        for a0, a1, hem, at in ((1.10, 2.02, lambda a: .60 + .05 * np.abs((a - 1.5) / .5) ** 1.6, (.5, .86)), (2.06, 2.98, lambda a: .665 + .11 * smooth(2.45, 3.0, a) + .02 * bump(a, 2.1, .1), (.4, .80))):
            fn = lambda a, v, hem=hem: p.flare(a, y0 + .012 + (hem(np.abs(a)) - y0 - .012) * v, (wr[0] + .003, wr[1] + .003), lambda d: spread(d) + .005, y0=y0, over=.007); m = p.cloth(fn, (x * a0, x * a1), 18, 26, la, C, ang, lin); p.trim(m, 'bottom', .010, .003, BLUE); [p.trim(m, e, .006, .002, DEEP if e == 'left' else BLUE, sel=(.12, 1)) for e in ('left', 'right')]; p.pin(orn, m, at, GOLD_(p)); p.pin(bead, m, (at[0], at[1] - .065), GOLD_(p))
        q = p.flare(A(x * 1.08), A(.935), (wr[0] + .012, wr[1] + .012), spread, y0=y0); p.place(plate(star2(4, .014, .008, stretch=(.8, 1)), .004, .003, .7), BIP + 'Pelvis', q, GOLD_(p), basis((math.sin(1.08) * x, .3, math.cos(1.08))))
    # centre panel, with the star that hangs from it
    def centre(P):
        w, h = P.w, P.h; P.all('#241c20'); g = '#b98058'
        for x in (-1, 1):
            X = lambda q: w / 2 + x * q; [P.ring(X(3.1), y, r, .22, '#6e4c3c') for y in (5, 6.2) for r in (.9, 1.7)]; P.line([(X(4), h * .55), (X(2.6), h * .68), (X(4), h * .82)], .25, '#6e4c3c', curved=True); P.line([(X(4.4), h * .5), (X(1.8), h * .68), (X(4.4), h * .87)], .2, '#6e4c3c', curved=True)
            P.fill([(X(.0), 0), (X(.6), 0), (X(1.5), h * .5), (X(2.6), h), (X(0), h)], WHITE); P.line([(X(.7), 0), (X(1.7), h * .5), (X(2.8), h)], .22, g); P.line([(X(.35), h * .1), (X(.7), h * .55), (X(1.2), h * .82), (X(1.0), h)], .12, '#4a3c40', curved=True)
        P.fill([(w / 2, h * .42), (w / 2 + .5, h * .56), (w / 2 + .16, h * .7), (w / 2 + .8, h), (w / 2 - .8, h), (w / 2 - .16, h * .7), (w / 2 - .5, h * .56)], g, m=METAL)
    m = p.cloth(lambda a, v: p.flare(a * (1 + .9 * v), y0 + .01 - .345 * v, (wr[0] + .001, wr[1] + .002), lambda d: spread(d) * .9 + .001, y0=y0, over=.006), (-.24, .24), 15, 20, p.area(11, 33, centre, 12), C, ang); b = m.v[np.argmin(np.abs(m.v[:, 0]) + (m.v[:, 1] - m.v[:, 1].min()))]; G = GOLD_(p); T = C[6][-1]
    p.place(torus(.021, .0052, 32, 8, (1, 1.05)), T, b + [0, -.004, .008], G); p.place(star(4, .021, .005, .006, (.8, 1)), T, b + [0, -.004, .011], '#dcdcd8', ink=.2); p.place(ball(.017, 14, (1, 1, .3)), T, b + [0, -.004, .004], '#2a2226')
    for x in (1, -1): hook = band(path([(x * .018, .012, 0), (x * .032, .020, 0), (x * .046, .010, 0), (x * .046, -.008, 0), (x * .060, -.016, 0), (x * .066, .004, -.004), (x * .078, .012, -.008)], 26), (0, 0, 1), lambda k: .010 - .004 * k, .004); p.place(hook, T, b + [0, .002, .006], G)
    p.place(plate(outline((0, -.045), (.012, -.028, .003, -.034), (0, -.018), (-.012, -.028, 0, -.02)), .004, .003), T, b + [0, .004, .008], G)
    # belt
    P_, N_ = edge(p.torso_shell(1.062, 1.0, .0075, nu=60, nv=6), 'top'); wv = lambda k: .024 - .004 * np.cos(k * 4 * pi); th = np.linspace(0, 2 * pi, len(P_)); sel = np.abs(np.arctan2(P_[:, 0], P_[:, 2])) > .5
    for o, h in ((0, .017), (-.012, .013)): Q = P_ + np.c_[0 * th, -.034 * smooth(-.2, -.9, np.cos(th)) + o - .004, 0 * th]; q = band(np.vstack([Q[sel & (np.arange(len(Q)) < 30)]]), N_[sel & (np.arange(len(Q)) < 30)], h, .0045, .001); [p.add(p.fit(z, p.solid.pick(['torso'])), G) for z in (q, q.mirror())]
    c = p.lay_on(A([[0, 1.075, .2]]), off=.012)[0]; pl = plate(outline((0, .036), (.022, .018, .012, .022), (.056, .022, .04, .012), (.044, -.004, .054, .004), (.012, -.026, .03, -.018), (0, -.075, .006, -.045), (-.012, -.026, -.006, -.045), (-.044, -.004, -.03, -.018), (-.056, .022, -.054, .004), (-.022, .018, -.04, .012)), .0045, .0035); p.place(bent(pl, 8), BIP + 'Spine1', c + [0, .012, .004], G)
    for x, y, r, k in ((0, .010, .011, .8), (0, -.009, .008, .7), (.015, -.003, .009, .55), (-.015, -.003, .009, .55), (.028, .004, .007, .5), (-.028, .004, .007, .5)): p.place(bent(plate(star2(4, r, r * .55, stretch=(k, 1)), .002, .003), 8, x), BIP + 'Spine1', c + [x, .012 + y, .009], p.colour('#ffffff', glow=.55))
    # black strap ends and a bow of gold at her back
    p.place(plate(outline((0, -.05), (.018, -.02, .004, -.03), (.044, .012, .034, -.016), (.030, .030, .05, .026), (.012, .016, .026, .02), (0, .024, .006, .012), (-.012, .016, -.006, .012), (-.030, .030, -.026, .02), (-.044, .012, -.05, .026), (-.018, -.02, -.034, -.016)), .004, .0035), BIP + 'Spine1', p.lay_on(A([[0, 1.105, -.2]]), -1)[0] + [0, 0, -.003], G, np.diag([-1., 1, -1]))
    p.place(torus(.011, .003, 20, 6, (.8, 1)), BIP + 'Pelvis', (0, .965, -.083), G); p.place(gem(.006, .009, .009), BIP + 'Pelvis', (0, .965, -.084), p.colour('#ffffff', glow=.5))

    # ---------------- arms
    for side, x in SIDES:
        def sleeve(P): P.all(WHITE); w, h = P.w, P.h; P.line([(0, .15), (w, .15)], .32, BLACK); P.fill([(w * .60, h * .3), (w * .74, h * .62), (w * .88, h * .3), (w * .74, h * .12)], SKIN); P.line([(w * .60, h * .3), (w * .74, h * .62), (w * .88, h * .3), (w * .74, h * .12)], .14, '#5a3c34', closed=True)
        m = p.arm_shell(side, .20, .66, .0032, nu=30, nv=22, top=lambda a: 0 * a + .05 * np.sin(a)); p.add(m, p.area(18, 17, sleeve, 11))
        def brace(P):
            w, h = P.w, P.h; P.all('#e9e6dc', GLOSS); ln = '#4a3f4c'
            for k in (0, 1):
                c = w * (.25 + .5 * k); P.line([(c - 3, .6), (c - 2.6, h * .3), (c, h * .5), (c + 2.6, h * .3), (c + 3, .6)], .17, ln, curved=True); P.line([(c - 3.2, h * .42), (c - 1, h * .6), (c, h * .78), (c + 1, h * .6), (c + 3.2, h * .42)], .17, ln, curved=True); [P.line([(c + d * 1.0, h), (c + d * 1.4, h * .8), (c + d * 3, h * .62)], .15, ln, curved=True) for d in (-1, 1)]
            P.line([(0, h - .2), (w, h - .2)], .3, '#ffffff', GLOSS)
        m = p.arm_shell(side, .58, .97, lambda U, V: .0075 + .006 * bump(V, .12, .16), nu=26, nv=20, top=lambda a: .10 * np.abs(np.sin(a / 1.0)) ** 2); p.add(m, p.area(17, 14, brace, 13)); p.trim(m, 'top', .004, .003, '#efece2'); p.trim(m, 'bottom', .008, .004, '#efece2')
        wr_, d_, fr, pal = p.__dict__['handframe' + side]; hs = p.hands[side]; m = shell(hs, [wr_ - d_ * .012, wr_ + d_ * .02, wr_ + d_ * .036], .0022, nu=26, nv=8, rmax=.06); p.fit(m, hs); p.add(m, BLACK)
        cu = p.arm_shell(side, .93, 1.02, lambda U, V: .006 + .012 * V ** 2, nu=24, nv=6, bottom=lambda a: 1 + .16 * np.cos(2 * a)); p.add(cu, '#e9e6dc'); L = p.line_(p.__dict__['armline' + side], .30, .30, 1)[0]; fr2 = basis((x, .1, -.2))
        for a, l in ((.6, .030), (-.6, .030), (2.6, .036), (-2.5, .034)): p.place(petal(l, .013), f'{BIP}{side} UpperArm', L + A([x * .032, 0, -.006]), WHITE, fr2 @ rot((0, 0, 1), a) @ rot((1, 0, 0), .25))
        p.place(ball(.0055, 8), f'{BIP}{side} UpperArm', L + A([x * .035, 0, -.006]), G)

    # ---------------- legs
    for side, x in SIDES:
        def stocking(P):
            w, h = P.w, P.h; P.all(WHITE); P.grad([(0, WHITE), (.55, WHITE), (.84, '#a4cddb'), (.95, '#a4cddb'), (.97, WHITE)]); P.line([(w * .5, 0), (w * .5, h)], .12, '#6a6078'); c = 0
            for X in (0, w): P.line([(X, h * .32), (X, h * .72)], .24, GOLD); P.line([(X - .1, h * .55), (X - .9, h * .78), (X, h * .92)], .14, GOLD); P.line([(X + .1, h * .55), (X + .9, h * .78), (X, h * .92)], .14, GOLD); P.line(star2(4, 1.4, .7, stretch=(.62, 1)) + [X, h * .78], .2, GOLD, closed=True)
        top = lambda a: .035 * smooth(.9, .0, np.abs(((a + pi) % (2 * pi)) - pi)) + .0 * a; m = p.leg_shell(side, .36, .985, .0032, nu=32, nv=40, top=lambda a: top(a) * 2.0); p.add(m, p.area(22, 40, stocking, 11)); p.trim(m, 'top', .004, .002, '#7a4c38')
        g = p.leg_shell(side, .40, .50, .0055, nu=32, nv=6)
        for v0, dip in ((0, .030), (3, .030)):
            Q, N = edge(g, 'top', v0); th = np.linspace(0, 2 * pi, len(Q)); q = band(Q + np.c_[0 * th, -dip * np.exp(-((((th + pi) % (2 * pi)) - pi) / .42) ** 2) + .012 * (v0 == 0), 0 * th], N, .0095, .0045); p.fit(q, p.solid.pick(['leg' + side])); p.add(q, G)
        L = p.line_(p.__dict__['legline' + side], .47, .47, 1)[0]; c = L + A([0, -.012, .0535]); f = np.eye(3) @ rot((1, 0, 0), .06); p.place(bent(plate(outline((0, .046), (.024, .004), (.009, -.030, .010, -.020), (.0065, -.070), (.011, -.086), (0, -.108), (-.011, -.086), (-.0065, -.070), (-.009, -.030), (-.024, .004, -.010, -.020)), .005, .0035, .8), 9), f'{BIP}{side} Calf', c, G, f); p.place(plate(star2(4, .022, .012, stretch=(.6, 1)), .0028, .003), f'{BIP}{side} Calf', c + [0, .006, .0045], p.colour('#ffffff', glow=.45), f)
        def guard(P):
            w, h = P.w, P.h; P.all('#e9e6de'); ln = '#3a3048'
            for c in (w * .25, w * .75): P.fill([(c, h * .16), (c + 1.5, h * .38), (c, h * .6), (c - 1.5, h * .38)], '#a8c6d2'); P.line([(c, h * .14), (c + 1.7, h * .38), (c, h * .62), (c - 1.7, h * .38)], .2, ln, closed=True, curved=True); [P.line([(c, h * .82), (c + d * 1.4, h * .62), (c + d * 3.2, h * .5)], .22, ln, curved=True) for d in (-1, 1)]; [P.fill([(c + d * .3, h * .86), (c + d * 1.8, h * .66), (c + d * 2.9, h * .74), (c + d * 1.6, h * .92)], '#a8c6d2') for d in (-1, 1)]; P.line([(c, h * .66), (c, h)], .18, ln)
            P.line([(0, .1), (w, .1)], .3, ln)
        m = p.leg_shell(side, .80, .965, lambda U, V: .0045 + .006 * V ** 3, nu=30, nv=16, top=lambda a: .55 * (1 - np.abs(np.sin(a)) ** 1.5), bottom=lambda a: 1 + .10 * np.abs(np.sin(a)) ** 3); p.add(m, p.area(15, 13, guard, 14)); p.trim(m, 'top', .004, .003, '#3a3048'); p.trim(m, 'bottom', .006, .003, '#e9e6de')
        shoe(p, side, x, WHITE, G, heel=.030, block=True)

    # ---------------- the two long ribbons from the nape
    def ribbon(P):
        w, h = P.w, P.h; P.grad([(0, '#d4d0dc'), (.4, '#c4c8dc'), (.7, '#7cb4d8'), (1, '#8edcf6')]); [P.line([(X, 0), (X, h * .8)], .16, '#5a3c40') for X in (.5, w - .5)]; c = (w / 2, h * .84); [P.line(star2(4, r, r * .52, stretch=(.6, 1), curved=.25) + c, .3, '#8a5c44', closed=True) for r in (5.2, 3.4)]; P.fill(star2(4, 1.8, 1.0, stretch=(.65, 1)) + c, '#ffffff', glow=.4); [P.circle(c[0], c[1] + d * 5.8, .38, '#8a5c44') for d in (-1, 1)]; [P.line([(c[0], c[1] + d * 6), (c[0], c[1] + d * 9)], .22, '#8a5c44') for d in (-1, 1)]
    ra = p.area(9, 78, ribbon, 9)
    for x in (1, -1):
        pts = path([(x * .012, 1.238, -.070), (x * .070, 1.13, -.100), (x * .155, .95, -.130), (x * .235, .75, -.145), (x * .268, .59, -.15), (x * .262, .47, -.145)], 34); c = p.chain(f'Bone_ScarfRibbon{"L" if x > 0 else "R"}', BIP + 'Spine2', pts[[0, 6, 12, 18, 24, 29]]); m = strand(pts, lambda k: .032 + .085 * smooth(.2, .78, k) - .117 * smooth(.84, 1.0, k), .0012, (x * .35, .1, -1), 7, 1); m.uv = np.c_[np.tile(np.r_[np.linspace(0, 1, 7), .5, 0], 34), np.repeat(np.linspace(0, 1, 34), 9)]; p.hang(m, c); p.add(m, ra, lining=None); e = pts[-1]; p.place(plate(star2(4, .020, .012, stretch=(.75, 1)), .006, .003, .8), c[-1], e + [0, -.014, 0], G)
    p.place(plate(star2(4, .020, .014), .005, .003), BIP + 'Spine2', (0, 1.236, -.076), G, np.diag([-1., 1, -1]))
    p.save()


def GOLD_(p, c=GOLD): return p.colour(c, METAL)
if __name__ == '__main__': build()
