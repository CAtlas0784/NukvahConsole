from people import *

WHITE, LILAC, SKY, BLUE, ROYAL, NAVY, SKIN, SILVER, GOLD = '#f3f5fc', '#c3cfee', '#a9ccfb', '#6d92ea', '#3f5cc4', '#2a3a86', '#faf1f5', '#e4e2f2', '#e8c274'
HAIR = ('#aab3ca', '#5f6b8c', '#ccd5e8')
PURP = '#8f8cf0'


def build():
    p = Dressed('anastasya', dict(hip=.945, waist_y=1.185, neck=1.425, head=1.492, shoulder=.118, shoulder_y=1.40, waist=.060, chest=.084, hips=.105, bust=.056, bust_y=-.010, neck_r=.029, delt=.037, arm_angle=25, upper=.235, fore=.225, arm=(.031, .027, .029, .019), hand=.94, finger=.0070, hip_x=.070, knee_x=.080, ankle_x=.085, knee=.52, ankle=.125, heel=.055, toe=.03, foot=.92, leg=(.076, .062, .043, .044, .025)))
    p.tex['metal.webp'] = metal_map(); p.tex['crystal.webp'] = crystal_map('#3350c8', '#8fc4ff', '#ffffff', '#d8b8ff'); p.mats['Body'] = dict(maps=dict(_MTMap='metal.webp'), float=dict(_MTMapBrightness=3), color=dict(_FirstShadowMultColor=[.80, .84, .98], _MTMapDarkColor=[.50, .46, .62], _OutlineColor=[.24, .29, .56]), node='Body')
    p.mat('Crystal', dict(_MatCap='crystal.webp'), num=dict(_OutlineWidth=0)); p.mat('Veil', num=dict(_OutlineWidth=0)); skin = p.shaded(shade=(.90, .57, .50), line='#a8646c'); p.hair_shade((.72, .74, .88), '#3f4866'); fur = p.fur()
    star = lambda q, cx, cy, r, c, w=.18: q.fill(star2(4, r, r * w, stretch=(1, 1.25), curved=.3) + [cx, cy], c)
    def spark(P, x, y, r): star(P, x, y - .2, 5.6, '#f4fbff', .16); [star(P, x + dx, y + dy, 2.6, '#cfe6f6', .3) for dx, dy in ((-4.2, -3.8), (4.2, -3.8), (-4.6, 3.6), (4.6, 3.6))]; P.circle(x, y - .2, 1.0, '#ffffff')
    eye = dict(w=37, in_y=-3.6, out_y=.5, tilt=.05, top=[(-.62, 3.5), (-.1, 4.6), (.5, 4.2)], low=[(-.5, -8.6), (.1, -10.4), (.62, -7.8)], shut=[(-1, -4), (-.3, -8.6), (.4, -8.4), (1, -.8)], grin=6, lash=[(-1, 1.0), (-.5, 3.2), (.2, 4.3), (.75, 5.0), (1, 2.8)], wing=(5.0, 1.6), spikes=[(.30, 2.6, .5), (.55, 3.8, .9), (.80, 4.4, 1.3), (.97, 3.6, 1.8)], under=[(-.2, .98, .7)], low_spikes=[(.5, 1.9, .5), (.75, 2.2, .8)], lash_c='#1a2142', fold=2.0, fold_c='#6a6fae', brow=[(-.95, 17.0), (-.2, 19.6), (.95, 17.4)], brow_t=[(0, 1.1), (.3, 1.4), (1, .3)], brow_c='#79839e', paint=iris('#1a2240', '#4d6c98', '#b9d8f2', '#1b2446', '#0f1530', r=(11.8, 12.8), at=(0, -2.0), sclera='#fafbff', shade='#a9b0dc', spark=None, late=spark))
    p.head_(dict(eye_y=1.588, chin_y=1.508, crown_y=1.712, eye=eye, eye_x=.0350, width=.0655, jaw=.755, chin_w=.0098, mouth_w=23, mouth=.031, nose_y=.060, nose=.0118, lip_c='#eea9ac', mouth_c='#c07a80', blush='#ffb0b8', nose_c='#c98f9c'))
    def makeup(P, at):
        for x in (-1, 1):
            cx, cy = at(x * .0350, 1.588); q = lambda d: f'M{cx - 19 * x} {cy + 1}Q{cx} {cy - 17 - d} {cx + 19 * x} {cy - 6 - d}Q{cx + 25 * x} {cy - 3} {cx + 17 * x} {cy + 4}Q{cx} {cy - 8} {cx - 19 * x} {cy + 1}Z'; P.fill(q(2), '#8088e2', m=None, glow=None, a=.75, blur=1.8); P.fill(q(-3), '#6d76d2', m=None, glow=None, a=.75, blur=.7); [P.line([(cx + x * u, cy - 9.5 + abs(u) * .1), (cx + x * (u * 1.22 + 2.4), cy - 14.5 + abs(u) * .12)], .55, '#a9c4f4', m=None, glow=None, a=.95) for u in (4, 8, 12, 15.5)]
            P.line([(cx - x * 4, cy + 11.5), (cx + x * 9, cy + 11.2), (cx + x * 17, cy + 5)], .8, '#c3b4e6', m=None, glow=None, a=.8, blur=.5, curved=True)
    p.face_paint(SKIN, makeup)
    sk = p.colour(SKIN, mat=skin); hide = lambda v: (v[:, 1] < 1.30) & (np.abs(v[:, 0]) < .13) & (v[:, 1] > .93) | (v[:, 1] < .74) | (np.abs(v[:, 0]) > .185); p.skin(sk, hide, .0085); m = p.parts.pop(); p.neck_shadow(m[0], 1.49, 1.44); p.parts.append((m[0], sk, skin, None)); G, S = p.colour(GOLD, METAL), p.colour(SILVER, METAL); pearl = p.colour('#f2ecf4', GLOSS); HEAD = BIP + 'Head'; bead = ball(.0042, 10)
    for x in (1, -1): p.place(ear(1.0, .094) if x > 0 else ear(1.0, .094).mirror(), HEAD, p.h(x * 60, 6, 0), sk, mat=skin); o = outline((.010, -.013), (.080, .016, .048, -.005), (.014, .013, .036, .019)); p.place(plate(o * [x, 1], .0012, .004, .4), HEAD, p.h(x * 60, 6, 3.6), p.colour('#f0a898', mat=skin), basis((x * .12, 0, 1)), mat=skin)

    # ---------------- hair: a parted curtain in front, braided up behind
    p.hair_setup(); hr = p.hair_paint(*HAIR, tip='#8d97b4', gloss='#dfe7f6', ring=.26); wt = p.hair_paint(*HAIR, tip='#fbfcff', gloss='#dfe7f6', ring=.10, tip_at=.45, tip_end=.86, seed=9, h=46); pale = p.hair_paint('#bfc8da', '#7c87a4', '#e2e8f4', tip='#d5dcea', gloss='#eef3fb', ring=.22, seed=4); p.cap(hr, curve((0, 54), (45, 40), (80, 4), (130, -36), (180, -44))); H = p.h; full = ((0, .5), (.3, 1), (.65, .92), (.88, .5), (1, .02))
    thin = ((0, .6), (.35, 1), (.7, .8), (.9, .4), (1, .02))
    for x0, y1, w, z in ((-33, 12, 17, 82), (-24, 0, 16, 85), (-14, 4, 15, 87), (-5, -8, 15, 88.5), (4, -4, 14, 88.5), (13, 3, 14, 87), (22, -2, 15, 85), (31, 14, 15, 82)): p.lock([H(x0 * .10, 165, 12), H(x0 * .5, 150, 52), H(x0 * .95, 108, 80), H(x0 * 1.02, 55, z), H(x0 * .92 + 2, y1, z)], w, 5, pale, taper=thin, seg=7)
    for x in (1, -1):
        for pts, w, t in [([(4, 166, 10), (24, 152, 50), (48, 110, 74), (63, 50, 68), (68, -10, 56), (60, -52, 58), (45, -78, 64)], 20, 8), ([(3, 166, 12), (18, 152, 56), (38, 112, 80), (52, 56, 78), (58, 20, 68)], 24, 7), ([(5, 166, 6), (32, 151, 40), (62, 108, 58), (74, 44, 50), (77, -20, 44), (73, -84, 52), (62, -118, 62)], 24, 9)]: p.lock([H(x * a, b, c) for a, b, c in pts], w, t, hr, taper=full, seg=9)
        for i, (dx, dz, w, ph, end) in enumerate(((0, 0, 26, 0, 0), (8, -12, 26, .7, -34), (-8, 8, 20, 1.5, 34), (3, 12, 15, 2.6, -70), (13, -4, 14, 3.6, -10), (-3, -6, 18, 4.4, 58))):
            e = 1.0 if x > 0 else .86; wv = lambda q: 9 * math.sin(q * 5.2 + ph); fp = [H(x * 8, 164, 0), H(x * (56 + dx * .4), 130, 26 + dz), H(x * (78 + dx * .5), 60, 30 + dz), H(x * (77 + dx * .7), -20, 30 + dz), H(x * (77 + dx), -100, 40 + dz), H(x * (78 + dx * 1.2), -165, 66 + dz * .8), H(x * (84 + dx + wv(.2)), -222, 92 + dz * .5), H(x * (104 + dx + wv(.5)), -270 * e, 104), H(x * (108 + dx + 1.6 * wv(.8)), -318 * e, 104), H(x * (116 + dx + 2.4 * wv(1.15)), -362 * e, 100), H(x * (120 + dx + 2.8 * wv(1.5)), -(412 + end) * e, 98)]; q = path(fp, 28)[::4][:7]
            # they hang in two bunches a side, held to the temple and loose from the jaw down
            if i < 2: side_ch = (side_ch if i else []) + [p.chain(f'Bone_HairSideF{x + 1}{i}', HEAD, q[:3])]; side_ch[i] = side_ch[i] + p.chain(f'Bone_HairF{x + 1}{i}', side_ch[i][-1], q[3:])
            p.lock(fp, w, 10, wt, bones=side_ch[i % 2], taper=((0, .4), (.12, .9), (.5, 1), (.76, .86), (.92, .48), (1, .02)), seg=9, twist=.5 * x)
    for i, az in enumerate(np.linspace(66, 294, 17)): b = 180 - az; p.lock([p.sk(az, 84, .99), p.sk(az, 58, 1.0), p.sk(az, 24, 1.0), p.sk(az + b * .12, -10, 1.03), p.sk(az + b * .30, -34, 1.08), p.sk(az + b * .55, -58, 1.10)], 44, 8, hr, taper=((0, .5), (.3, 1), (.8, 1), (1, .5)), seg=9)
    bunc = H(0, -40, -64)
    q = ball(.05, 18, (1.36, .90, 1.0)).at(t=bunc); q.uv = q.uv * [.4, .5] + [.3, .3]; p.rigid(q, HEAD); p.add(q, hr, 'Hair')
    for x in (1, -1): p.braid([p.sk(x * 62, 34, 1.0), p.sk(x * 92, 26, 1.03), p.sk(x * 124, 16, 1.04), p.sk(x * 152, 14, 1.04), p.sk(x * 178, 20, 1.04)], 34, 20, 9, hr); p.braid([p.sk(x * 70, 12, 1.0), p.sk(x * 100, 8, 1.04), p.sk(x * 132, 4, 1.06), p.sk(x * 160, 8, 1.07)], 22, 14, 8, hr)
    for i, el in enumerate((44, 32, 21, 10, -1)): p.place(bead, HEAD, p.sk(180, el, 1.10 + .05 * (i > 2)), pearl, k=1.25)

    # ---------------- things worn in the hair
    ps = star2(4, .021, .0056, stretch=(.70, 1), curved=.12)
    for x in (1, -1): p.cut(ps, HEAD, H(x * 57, 71, 85), basis((x * .62, .25, .8)), tip='#9fe4fb', root='#6f9cf4', depth=.005); p.cut(ps, HEAD, H(x * 75, 74, 70), basis((x * .8, .25, .6)), k=.5, tip='#9fe4fb', root='#6f9cf4', depth=.005); [p.place(bead, HEAD, H(x * a, b, c), pearl, k=.72) for a, b, c in ((31, 68, 91), (16, 64, 95))]
    p.place(bent(plate(outline((0, .016), (.009, -.008, .0085, .006), (0, -.017, .008, -.014), (-.009, -.008, -.008, -.014), (0, .016, -.0085, .006)), .003, .002, holes=[outline((0, .007), (.0045, -.007), (0, -.011), (-.0045, -.007))]), 8), HEAD, H(-1, 56, 97), S); p.cut([(0, .012), (.0045, .003), (0, -.024), (-.0045, .003)], HEAD, H(-1, 34, 98), depth=.003, tip='#b7a8ee', root='#7fb8ee')
    for x in (1, -1):
        e = H(x * 103, 2, 10); c = p.chain(f'Bone_Earrings{"L" if x > 0 else "R"}', HEAD, [e, e + [0, -.035, 0]]); p.cut([(0, .012), (.0055, 0), (0, -.012), (-.0055, 0)], c[0], e + [0, -.004, .004], tip='#8fd2f6', root='#4b86ea', depth=.004); p.place(bead, c[0], e + [0, -.022, .004], pearl)
        for a in (0, pi / 2): p.cut(star2(4, .0125, .0032, stretch=(1, .9)), c[1], e + [0, -.052, .004], basis((math.sin(a), 0, math.cos(a))), tip='#8fd2f6', root='#4b6ee6', depth=.004)
        p.cut([(0, .014), (.004, .002), (0, -.046), (-.004, .002)], c[1], e + [0, -.066, .004], tip='#7fc0f4', root='#3f68de', depth=.004)
    # diadem: a stained-glass halo in a silver tracery
    th = np.linspace(-1.92, 1.92, 57); C0 = H(0, 74, 34); ring = lambda k, t, z=0: C0 + A([math.sin(t) * .088 * k, math.cos(t) * .096 * k, .030 * math.cos(t) - .012 + z]); n = 9; seg = 3.84 / n; tips = [-1.92 + seg * (i + .5) for i in range(n)]
    def out(t): i = min(n - 1, int((t + 1.92) / seg)); u = abs((t - tips[i]) / (seg / 2)); return 1.13 + .17 * (1 - u) ** .8 if u <= 1 else 1.13
    def glass(P):
        w, h = P.w, P.h; P.all('#5a4a72', GLOSS)
        for i in range(n): x = w * (i + .5) / n; c = '#b9dcf8' if 2 <= i <= 6 else '#6b5a86'; P.grad([(0, '#ffffff'), (1, c)], [(x - w / n / 2, h), (x - w / n / 2, h * .5), (x, 0), (x + w / n / 2, h * .5), (x + w / n / 2, h)], (0, 0), (0, h)); [P.line([(x, h), (x + d, 0)], .05, '#8f86b8') for d in (-1, 0, 1)]
    m = grid([[ring(.93, t) for t in th], [ring(1.06, t) for t in th], [ring(out(t), t) for t in th]], flip=True); m.uv1 = m.uv.copy(); p.rigid(m, HEAD); g = p.area(30, 5, glass, 12); p.add(m, g, lining=g); wire = lambda c, r=.0016: p.place(tube(path(c, max(10, len(c) * 3)), r, 6), HEAD, (0, 0, 0), S, ink=.3); wire([ring(.95, t, .001) for t in th]); wire([ring(1.05, t, .001) for t in th], .0013)
    for i, t in enumerate(tips):
        for d in (-1, 1): wire([ring(1.05, t + d * seg / 2), ring(1.20, t + d * seg * .46), ring(1.27, t + d * seg * .22), ring(1.36, t)]); wire([ring(1.05, t + d * seg * .1), ring(1.14, t + d * seg * .30), ring(1.25, t)], .0011)
        f = basis((math.sin(t) * .3, .1, 1), ring(2, t) - ring(1, t)); p.place(plate(star2(4, .0125 if i % 2 == 0 else .009, .0032, stretch=(.8, 1.1)), .003, .003), HEAD, ring(1.42, t), S, f); p.place(plate(star2(4, .005, .002), .002, .002), HEAD, ring(1.15, t, .003), S, f)
    # the floating crown of ice
    O = A([0, 1.846, .118]); T_, R_ = '#a9e2ff', '#4f6af0'; kite = lambda up, w, dn: [(0, up), (w, 0), (0, -dn), (-w, 0)]; two = lambda *q: p.cut(*q[:1], HEAD, *q[1:3], **q[3])
    p.cut(kite(.125, .0205, .040), HEAD, O + [0, .052, 0], tip='#b4ecff', root='#7fb0fb', depth=.012); p.cut(kite(.012, .013, .115), HEAD, O + [0, -.058, 0], tip='#8fd6fb', root='#78a4fa', depth=.009)
    for x in (1, -1):
        p.cut(kite(.060, .017, .036), HEAD, O + [x * .040, 0, 0], basis((0, 0, 1)) @ rot((0, 0, 1), -x * pi / 2), tip='#a4ccff', root='#6f8cf8', depth=.010); p.cut(kite(.028, .009, .014), HEAD, O + [x * .034, .040, 0], rot((0, 0, 1), -x * .62), tip='#a8d4ff', root='#7a98fa', depth=.006)
        p.cut(outline((0, -.030), (x * .054, -.026, x * .022, -.044), (x * .030, -.052, x * .046, -.046), (0, -.060, x * .012, -.056), (0, -.030, x * .001, -.044)), HEAD, O, tip='#9cc2ff', root='#6a86f8', depth=.007, apex=(x * .020, -.046))
        p.cut([(0, .092), (.0085, .010), (.033, 0), (.0085, -.010), (0, -.112), (-.0085, -.010), (-.033, 0), (-.0085, .010)], HEAD, O + [x * .139, -.006, -.036], basis((x * .55, 0, 1)), tip='#9fe8fc', root='#7fbcfb', depth=.010)
        horn = path([(x * .050, 1.742, -.150), (x * .105, 1.764, -.128), (x * .155, 1.786, -.070), (x * .178, 1.796, -.004), (x * .176, 1.812, .052), (x * .170, 1.862, .066), (x * .174, 1.905, .058), (x * .168, 1.948, .056)], 27); w = curve((0, .040), (.12, .040), (.40, .027), (.60, .030), (.76, .025), (1, .002)); nn = unit(horn * [1, 0, 1] - [0, 0, -.02])
        def ice(P):
            w_, h_ = P.w, P.h; P.grad([(0, '#8aa2fa'), (.5, '#a4ccff'), (1, '#d4f4ff')]); P.all('#a4ccff', glow=.3) if False else None
            for y in np.arange(0, h_, 3.0): P.fill([(0, y), (w_, y + 1.5), (0, y + 3.0)], '#dcecff', a=.4); P.line([(0, y), (w_, y + 1.5), (0, y + 3.0)], .10, '#eefaff', glow=.4)
            for X in (0, w_): P.line([(X, 0), (X, h_)], .55, '#f2fcff', glow=.6)
        A_ = p.area(3.6, 40, ice, 14, 'Crystal') if x > 0 else A_; T3, S3, N3 = frames(horn, nn); k = np.linspace(0, 1, 27); rows = [horn + S3 * (w(k) * s_ / 2)[:, None] + N3 * z for s_, z in ((-1, 0), (0, .004), (1, 0), (0, -.004), (-1, 0))]; m = grid(np.stack(rows, 1)); m.uv = np.c_[np.tile([0, .5, 1, .5, 0], 27), np.repeat(k, 5)]; m = m if x > 0 else m; p.rigid(m, HEAD); p.add(m, A_, 'Crystal'); e = horn[0]; p.cut([(0, 0), (.030, .012), (.004, -.030)], HEAD, e + [-x * .002, -.004, -.004], basis((x * .4, 0, -1)), tip='#c0dcff', root='#8aa6fa', depth=.003, apex=(.010, -.005))
    p.cut([(0, .014), (.006, .008), (.006, -.008), (0, -.014), (-.006, -.008), (-.006, .008)], HEAD, O, tip='#d9c8ff', root='#8f86f2', depth=.014)

    # ---------------- collar, pendant, bodice
    def collar(P):
        w, h = P.w, P.h; P.all('#f6f7fd'); P.line([(0, .15), (w, .15)], .3, '#ffffff')
        for c in np.arange(0, 1.001, .125): x = w * c; P.fill([(x, h * .14), (x + .62, h * .36), (x, h * .58), (x - .62, h * .36)], '#7f90d8'); P.line([(x, h * .56), (x + .1, h)], .10, '#7f90d8'); P.fill([(x + w * .0625 - .1, h * .45), (x + w * .0625 + .45, h), (x + w * .0625 - .3, h)], '#a3b0e4')
    neck = p.solid.pick(['neck', 'torso']); m = shell(neck, [(0, 1.478, -.004), (0, 1.45, -.010), (0, 1.428, -.016)], lambda U, V: .003 + .005 * V, nu=44, nv=10, rmax=.2, top=lambda a: .10 * np.cos(a * 8) + .06, bottom=lambda a: 1 - .0 * a); p.fit(m, neck); p.add(m, p.area(24, 6.5, collar, 15)); b, nb = edge(m, 'bottom')
    for i in range(0, 44, 2): f = basis(nb[i], (0, 1, 0)); o = plate(outline((0, .007), (.010, .002, .006, .008), (.004, -.012, .010, -.006), (-.007, -.004, -.004, -.010)), .002, .0015).at(f, b[i] + nb[i] * .002 + A([0, -.001 - .003 * (i % 4 == 0), 0])); p.fit(o, neck); p.add(o, S if i % 4 else '#ffffff')
    c = p.lay_on(A([[0, 1.372, .2]]))[0]; T2 = BIP + 'Spine2'; p.place(ball(.0125, 16, (1, .85, .5)), T2, c + [0, .002, .003], p.colour('#f2c884', GLOSS, glow=.2)); p.place(torus(.0125, .0022, 26, 6, (1, .85)), T2, c + [0, .002, .004], S)
    for a in range(8): t = a * pi / 4; p.place(plate(outline((0, 0), (.004, .012), (0, .022), (-.004, .012)), .002, .002), T2, c + [math.sin(t) * .011, math.cos(t) * .0095 + .002, .002], S, rot((0, 0, 1), -t))
    lace = lambda P: (P.grad([(0, '#e6ecfa'), (.4, '#f2f5fd'), (1, '#edf2fc')]), [P.fill(star2(4, .75, .26, stretch=(.62, 1), curved=.2) + [x + (j % 2) * 1.3, y], c, a=.75) for j, y in enumerate(np.arange(1, P.h, 1.5)) for x in np.arange(0, P.w, 2.6) for c in ('#d3dcf0',)], [P.line([(x + d * P.h * .87, 0), (x, P.h)], .05, '#d5ddf2') for x in np.arange(-P.w, 2 * P.w, 2.6) for d in (1, -1)])
    def side(P): P.grad([(0, '#a5b2e8'), (.35, '#8fa3e6'), (1, '#7088d6')]); [P.fill([(x, 0), (x + 1.2, P.h), (x - .4, P.h)], '#b4c4f4', a=.5, blur=.2) for x in np.arange(1, P.w, 3.2)]
    W3 = lambda a: turn_(a); topl = lambda a: .13 + .15 * smooth(1.2, 2.4, np.abs(W3(a))) - .05 * bump(np.abs(W3(a)), .60, .32) + .16 * np.exp(-(W3(a) / .16) ** 2); tk = dict(nu=76, nv=22)
    m = p.torso_shell(1.392, 1.185, .0045, top=topl, **tk); p.add(m, p.area(50, 20, side, 8)); fr = lambda a, b, y0, y1, off, t, ar, nu=40, nv=22, **k: p.add(p.torso_shell(y0, y1, off, a=(a, b), nu=nu, nv=nv, top=t, **k), ar)
    m = p.torso_shell(1.392, 1.185, .0062, a=(-1.02, 1.02), top=topl, nu=46, nv=22); p.add(m, p.area(24, 20, lace, 12)); [p.trim(m, e, .006, .003, '#ffffff') for e in ('left', 'right')]
    def cuff(P): P.grad([(0, '#eef6ff'), (.35, '#c6d0f4'), (.7, '#b2bdec'), (1, '#dce9fd')]); [P.line([(P.w / 2 + d * x, .5), (P.w / 2 + d * (x + 1.6), 1.7), (P.w / 2 + d * (x + 3.0), .8), (P.w / 2 + d * (x + 3.6), 2.2)], .16, '#eaf6ff', curved=True, glow=.2) for d in (-1, 1) for x in (3, 8, 13)]
    m = p.torso_shell(1.392, 1.185, lambda U, V: .0085 + .004 * V, top=topl, bottom=lambda a: topl(a) + .155, nu=76, nv=6); p.add(m, p.area(50, 3, cuff, 14)); p.trim(m, 'top', .0035, .0025, '#f8fbff'); p.trim(m, 'bottom', .0035, .0025, '#7e8cd8')
    # the great star at her breast
    B = p.lay_on(A([[0, 1.322, .2]]), off=.012)[0] + [0, 0, .012]; BT = BIP + 'Spine2'
    for ang_, l, w, k, tip, root in ((0, .060, .0150, .010, '#d8f4ff', '#94bcfc'), (pi, .128, .0165, .006, '#c0ecff', '#8ab2fb'), (pi / 2, .108, .0170, .008, '#dcf5ff', '#98c0fc'), (-pi / 2, .108, .0170, .008, '#dcf5ff', '#98c0fc'), (2.35, .060, .0125, .006, '#a0c0fb', '#5a78ea'), (-2.35, .060, .0125, .006, '#a0c0fb', '#5a78ea'), (.75, .030, .008, .005, '#8fa8ee', '#4a5cc8'), (-.75, .030, .008, .005, '#8fa8ee', '#4a5cc8')): p.cut([(0, l), (w, l * .30), (0, 0), (-w, l * .30)], BT, B + [0, 0, .002], rot((0, 0, 1), -ang_), apex=(0, l * .30), depth=k + .003, tip=tip, root=root)
    p.cut([(0, .015), (.006, .008), (.006, -.008), (0, -.015), (-.006, -.008), (-.006, .008)], BT, B + [0, 0, .008], tip='#dccfff', root='#8a90f4', depth=.008)
    for x in (1, -1): p.place(plate(outline((0, 0), (x * .020, .024, x * .004, .016), (x * .030, .020), (x * .012, -.004, x * .022, .006)), .003, .002), BT, B + [x * .004, .012, -.002], S)

    # ---------------- skirts
    wr, y0 = (.064, .050), 1.185; sp = lambda d, a: .43 * np.minimum(d, .2) + .27 * np.maximum(d - .2, 0) + .010 * np.clip(d / .03, 0, 1); ang = np.linspace(-pi, pi, 17); C = p.skirt_chains('A', ang[:-1], lambda a, t: p.flare(A(a), 1.02 - .98 * t, wr, lambda d: sp(d, a), y0=y0), 4); C = C + C[:1]; pan = lambda *a, **k: p.panel(*a, sp, k.pop('area'), C, ang, waist=wr, y0=y0, reach=(1.02, .04), **k)
    lines = lambda P, w=.8, c='#ffffff', g=.35: P.line([(0, 0), (0, P.h), (P.w, P.h), (P.w, 0)], w * 2, c, glow=g)
    kitep = lambda P, x, y, w, h, c, lw, fill=None: (fill and P.grad([(0, '#dff3ff'), (1, fill)], star2(4, 1, .40, stretch=(w / 2, h / 2), curved=.30) + [x, y], (0, y - h / 2), (0, y + h / 2)), P.line(star2(4, 1, .40, stretch=(w / 2, h / 2), curved=.30) + [x, y], lw, c, closed=True))
    # deep blue behind everything, falling to the floor
    def deep(P):
        w, h = P.w, P.h; P.grad([(0, '#8a9ad8'), (.3, '#6a80cc'), (.55, '#6489dc'), (.8, '#719cec'), (1, '#a8c8fa')]); [P.fill([(w / 2, y - 4), (w / 2 + 1.9, y), (w / 2, y + 4), (w / 2 - 1.9, y)], '#8196de', a=.75) for y in np.arange(8, h * .62, 8.2)]
        for d in (-1, 1): X = lambda q: w / 2 + d * q; [P.line([(X(a), h * .52), (X(a * .45), h * .72), (X(0), h * .80)], .32, '#9fc0ff', glow=.3, curved=True) for a in (3, 6, 9)]; [P.line([(X(a), h * .45), (X(b), h)], .4, '#a9c9ff', glow=.3) for a, b in ((9, 16), (18, 30))]
        kitep(P, w / 2, h * .865, 5, 15, '#ffffff', .5); P.line([(w / 2, h * .78), (w / 2, h * .80)], .4, '#ffffff'); P.line([(w / 2, h * .93), (w / 2, h)], .5, '#ffffff'); P.line([(0, h - .6), (w, h - .6)], 1.4, '#e4f2ff', glow=.4)
    da = p.area(96, 100, deep, 6.5); back = lambda d, a: sp(d, a) + .34 * np.maximum(d - .45, 0) * smooth(1.6, 3.0, np.abs(a)); lin = p.colour('#3b55b4', shade=.35)
    p.panel(1.25, 2 * pi - 1.25, 1.17, lambda u: .012 + .15 * (1 - np.abs(2 * ((np.asarray(u) * 5 + .5) % 1) - 1)) ** .8, back, da, C, ang, nu=61, nv=26, waist=wr, y0=y0, reach=(1.02, .04), lift=-.006, lining=da)
    # broad white panels, a star of ice where each hem is caught up
    def white(P):
        w, h = P.w, P.h; P.grad([(0, '#e9eefb'), (.12, '#f6f6fa'), (.45, '#f4f5fb'), (.68, '#dae7fc'), (.88, '#b6d2fb'), (1, '#98c0f9')]); x = w * .5; P.line([(x, h * .06), (x, h * .5)], .28, '#8a90c8'); kitep(P, x, h * .335, 3.2, 9.5, '#7f86c4', .42, '#f6f8ff'); kitep(P, x, h * .60, 9.5, 28, PURP, .85, '#a6e0f8'); [P.line([(x + d * w * .62, h * .74), (x + d * w * .30, h * .90), (x + d * w * .06, h * .985)], .75, '#ffffff', glow=.4, curved=True) for d in (-1, 1)]; lines(P)
    wa = p.area(44, 86, white, 9); notch = lambda lo, a, b: (lambda u: a - (a - lo) * np.abs(u - .5) / .5 + (b - lo) * 0); ST = [(0, 1.45), (.23, .24), (1, 0), (.23, -.24), (0, -1.35), (-.23, -.24), (-1, 0), (-.23, .24)]; lil = p.colour('#8f9cd8', shade=.4)
    for x in (1, -1):
        sf = pan(lambda v: x * (.30 + .16 * v), lambda v: x * (1.62 + .02 * v), 1.18, lambda u: .195 + .215 * (1 - np.abs(u - .55) / .55), area=wa, nu=20, nv=28, lift=.006, lining=lil); sb = pan(lambda v: x * (1.56 + .02 * v), lambda v: x * (2.55 - .08 * v), 1.18, lambda u: .035 + .235 * (1 - np.abs(u - .5) / .5), area=wa, nu=18, nv=28, lift=.002, lining=lil)
        for m, u, k in ((sf, .55, .108), (sb, .5, .098)): g, a = p.facet(A(ST) * [k, k], tip='#c2f0ff', root='#8aa4f6', depth=.016, lw=.55); p.pin(g, m, (u, .955), a, mat='Crystal', lift=.010); g, a = p.facet(kite(.026, .011, .026), tip='#9fc0f8', root='#5f80e6', depth=.005); [p.pin(g, m, (u + d * .16, .86), a, mat='Crystal', lift=.008, turn=-d * .55) for d in (-1, 1)]
        # beneath each star: a teal-edged tongue, a long pale blade, dark shards
        def tongue(P): w, h = P.w, P.h; P.all('#79dbe2', glow=.2); P.fill([(1.0, 0), (1.0, h * .78), (w / 2, h - 2), (w - 1.0, h * .78), (w - 1.0, 0)], '#5a8be4'); P.fill([(2.4, 0), (2.4, h * .70), (w / 2, h - 5), (w - 2.4, h * .70), (w - 2.4, 0)], '#2c4a92')
        def blade(P): w, h = P.w, P.h; P.grad([(0, '#6fa0f0'), (1, '#b4f4ff')]); P.line([(0, 0), (w / 2, h), (w, 0)], .9, '#ffffff', glow=.5); P.line([(w * .3, 0), (w / 2, h * .8), (w * .7, 0)], .4, '#ffffff', glow=.4)
        if x > 0: ta, ba = p.area(9, 22, tongue, 9), p.area(9, 36, blade, 8)
        tip_ = lambda u: 1 - np.abs(2 * u - 1)
        for c0, lo in ((1.02, .165), (2.06, .055)): pan(x * (c0 - .16), x * (c0 + .16), .50, lambda u, lo=lo: lo + .09 - .09 * tip_(u), area=ta, nu=7, nv=10, lift=.000); pan(x * (c0 - .13), x * (c0 + .13), .46, lambda u, lo=lo: max(lo - .15, .005) + .24 - .24 * tip_(u), area=ba, nu=7, nv=12, lift=-.004); [pan(x * (c0 + d * .30 - .10), x * (c0 + d * .30 + .10), .46, lambda u, lo=lo, d=d: lo + .10 - .12 * (u if d > 0 else 1 - u), area=p.colour('#4b5cb4'), nu=5, nv=8, lift=-.007) for d in (-1, 1)]
        # a narrow white fall with gold scrolls, a black ribbon beside it
        def fall(P):
            w, h = P.w, P.h; P.grad([(0, '#ffffff'), (.6, '#f2f3fa'), (1, '#e2e8f8')]); P.line([(.35, 0), (.35, h * .16), (w * .9, h * .30)], .55, GOLD, METAL, curved=True); P.fill(f'M{w * .85} {h * .08}Q{w * .3} {h * .2} {w * .95} {h * .33}L{w} {h * .33}L{w} {h * .08}Z', GOLD, m=METAL)
            for d, y, k in ((1, h * .74, 1.0), (-1, h * .86, .8)): X = lambda q: w / 2 + d * q * k; Y = lambda q: y + q * k; P.fill(f'M{X(2.6)} {Y(-7)}Q{X(3.4)} {Y(-2)} {X(-1.2)} {Y(1.5)}Q{X(-3.2)} {Y(3.4)} {X(-1.6)} {Y(5.6)}Q{X(-.6)} {Y(5.2)} {X(-1.0)} {Y(4.0)}Q{X(1.4)} {Y(5.0)} {X(2.6)} {Y(1.0)}Q{X(1.4)} {Y(2.4)} {X(.4)} {Y(2.0)}Q{X(4.2)} {Y(-1)} {X(2.6)} {Y(-7)}Z', GOLD, m=METAL); P.line([(X(2.4), Y(-5)), (X(2.0), Y(-1)), (X(-1), Y(2.6))], .12, '#9a7038', curved=True)
            P.line([(0, 0), (0, h), (w, h), (w, 0)], .25, '#c2a870')
        if x > 0: fa = p.area(7, 58, fall, 13)
        pan(lambda v: x * (.60 + .10 * v), lambda v: x * (.94 - .02 * v), 1.0, lambda u: .52 - .12 * u, area=fa, nu=7, nv=18, lift=.012, lining=lil); pan(x * .50, x * .62, .95, lambda u: .52 - .05 * u, area=p.colour('#20222e', GLOSS), nu=4, nv=12, lift=.010)
    # short front: a blue tabard with her emblem between two long white leaves
    def tabard(P):
        w, h = P.w, P.h; c = w / 2; P.grad([(0, '#b4c0ec'), (.45, '#94a6e2'), (1, '#8296dc')]); W_ = '#eef4ff'; y = h * .50
        for d in (-1, 1): X = lambda q: c + d * q; [P.line(z, .16, W_, glow=.35, closed=True) for z in ([(X(0), y - 3.4), (X(1.2), y - .6), (X(0), y + .9)], [(X(.6), y - .2), (X(3.4), y - 1.6), (X(1.8), y + .6)], [(X(.5), y + .3), (X(2.6), y + 1.4), (X(.6), y + 1.3)])]; P.line([(X(0), y + 2), (X(1.0), y + 3.2), (X(0), y + 4.6), (X(.7), y + 5.6), (X(0), y + 6.8)], .15, W_, glow=.35); P.line([(X(1.2), y - .9), (X(.5), y - 1.3)], .15, W_, glow=.35); [P.line([(X(q), h), (X(0), h - 3 - q * .9)], .14, '#aebff4') for q in (1.6, 3.2)]
        P.line([(0, 0), (0, h), (w, h), (w, 0)], .5, '#b4c4f4')
    pan(lambda v: -.62 + .16 * v, lambda v: .62 - .16 * v, 1.19, lambda u: .955 - .085 * tip_(u) + .012 * np.abs(np.sin(u * 3 * pi)), area=p.area(14, 32, tabard, 14), nu=17, nv=20, lift=.002)
    def leaf(P): w, h = P.w, P.h; P.grad([(0, '#f3f7ff'), (.5, '#e9effd'), (1, '#c8d6f9')]); [P.line(z, .16, '#ffffff', glow=.35) for z in ([(0, h * .25), (w, h * .75)], [(w, h * .25), (0, h * .8)], [(0, h * .55), (w, h * .98)])]; P.line([(.2, 0), (.2, h), (w - .2, h), (w - .2, 0)], .5, '#ffffff', glow=.3)
    fl = p.area(12, 40, leaf, 11)
    for x in (1, -1): m = pan(lambda v: x * (.16 + .20 * v + .10 * v ** 4), lambda v: x * (.92 + .10 * bump(v, .65, .3) - .20 * v ** 3), 1.215, lambda u: .835 + .10 * u ** 1.3, area=fl, nu=12, nv=24, lift=.013, lining=lil); [p.trim(m, e, .004, .002, '#ffffff') for e in ('left', 'right', 'bottom')]; g, a = p.facet(kite(.030, .017, .024), tip='#a8d6fb', root='#4f78e4', depth=.008); q = p.flare(A(x * .22), A(.93), wr, lambda d: sp(d, 0), y0=y0); p.place(g, C[8][0], q + [0, 0, .008], a, mat='Crystal')

    # ---------------- jewels round the hips
    hip = lambda a, y, o=.02: (p.flare(A(a), A(y), wr, lambda d: sp(d, a) + o, y0=y0, over=o), basis((math.sin(a), 0, math.cos(a)))); ch = [hip(a, y, .024)[0] for a, y in ((-.95, 1.165), (-.3, 1.145), (.25, 1.115), (.75, 1.085), (1.25, 1.10), (2.0, 1.13), (2.8, 1.12), (3.5, 1.12), (4.4, 1.14), (5.0, 1.16))]; line = path(ch, 60)
    for i in range(0, 60, 2):
        j = np.argmin([np.linalg.norm(line[i] - p.where(c[0])) for c in C[:-1]]); root = BIP + 'Pelvis'; f = basis(unit(line[i] * [1, 0, 1]), (0, 1, 0))
        if i % 6 == 0: p.place(plate(star2(4, .0095, .0026, stretch=(1, .8)), .003, .002), root, line[i], S, f)
        elif i % 6 == 2: p.place(bead, root, line[i], pearl, k=.8)
        else: p.cut(kite(.007, .0032, .007), root, line[i], f @ rot((0, 0, 1), 1.4), tip='#bfe0ff', root='#7f9cf0', depth=.003)
    q, f = hip(1.12, 1.03, .030); cb = p.chain('Bone_Accessories_Hip', BIP + 'Pelvis', [q, q - [0, .06, 0], q - [0, .12, 0]])
    p.place(ball(.017, 14, (1, .72, .8)), cb[0], q + [0, .012, 0], p.colour('#2a3a9a', GLOSS), f); [p.place(tube(path([(math.sin(t) * .019, -.002, math.cos(t) * .015), (math.sin(t) * .021, .016, math.cos(t) * .017), (0, .026, 0)], 8), .0014, 5), cb[0], q + [0, .006, 0], S, f) for t in np.arange(0, 2 * pi, pi / 3)]; p.place(torus(.019, .0024, 24, 6).at(rot((1, 0, 0), pi / 2)), cb[0], q + [0, .004, 0], S, f)
    wing = outline((.004, .010), (.040, .024, .020, .012), (.030, .008), (.036, -.004, .036, .002), (.022, -.008), (.020, -.020, .024, -.016), (0, -.030, .008, -.026), (0, .010))
    for x in (1, -1): p.place(plate(wing, .004, .003).at(np.diag([x * 1., 1, 1])), cb[1], q + [0, -.034, .002], '#f2f8ff', f); p.place(plate(wing * [.6, .6], .003, .003).at(np.diag([x * 1., 1, 1])), cb[1], q + [0, -.036, .007], p.colour('#9fdcf0', GLOSS), f)
    p.cut(star2(4, .017, .006), cb[1], q + f @ A([0, -.036, .012]), f, tip='#86b8f0', root='#2c4a9c', depth=.006); p.cut(kite(.010, .006, .016), cb[2], q + f @ A([0, -.076, .004]), f, tip='#8ff0e8', root='#2f9aa8', depth=.004); p.place(plate(star2(6, .013, .004), .003, .003), cb[2], q + f @ A([0, -.106, .004]), S, f); p.cut(kite(.014, .004, .030), cb[2], q + f @ A([0, -.134, .004]), f, tip='#e6f6ff', root='#a9c4f4', depth=.003)
    for a, y, k in ((1.62, 1.045, 1.0), (-1.45, 1.02, .8)): q, f = hip(a, y, .034); p.cut(A(ST) * [.062 * k, .05 * k], BIP + 'Pelvis', q, f, tip='#a9cdfb', root='#5a78e6', depth=.012); p.cut([(0, .012), (.009, 0), (.005, -.03), (0, -.150), (-.005, -.03), (-.009, 0)], BIP + 'Pelvis', q - [0, .075 * k, -.004], f, tip='#8fa6f4', root='#3a4cc0', depth=.007, apex=(0, -.012))
    for a, k in ((1.75, 1.0), (-1.75, 1.0), (.95, .7)): q, f = hip(a, 1.165, .010); p.bow(BIP + 'Pelvis', q, p.colour('#c9d2ee'), k * .62, f, tails=True)

    # ---------------- arms
    ga = lambda P: (P.grad([(0, '#f4eef8'), (.6, '#eef0fb'), (1, '#ffffff')]), [P.line([(x + d * 7, 0), (x, P.h)], .07, '#ffffff', glow=.3) for x in np.arange(-8, P.w + 8, 4.2) for d in (1, -1)], [P.line(star2(4, 1.6, .6, stretch=(.6, 1)) + [P.w * k, P.h * .72], .13, '#a9b4dc', closed=True) for k in (.25, .75)], [P.line([(P.w * k + d * .2, P.h * .5), (P.w * k + d * 1.8, P.h * .66), (P.w * k + d * .5, P.h * .86), (P.w * k + d * 2, P.h * .97)], .2, '#c3c8ea', curved=True) for k in (.25, .75) for d in (-1, 1)])
    gla = p.area(18, 34, ga, 11); glove = p.colour('#f7f9ff'); up = lambda P: (P.grad([(0, '#3a4896'), (.35, '#2a3888'), (1, '#4a62c4')]), [P.fill([(x, 0), (x + .8, P.h), (x - .8, P.h)], '#1c2660', a=.6, blur=.25) for x in np.arange(1, P.w, 3.1)], [P.diamond(x, 1.6 + (i % 2) * .9, 1.3, 1.9, '#f0f6ff', '#c9d6f6', .1, glow=.25) for i, x in enumerate(np.arange(1, P.w, 2.1))], P.line([(0, P.h - .2), (P.w, P.h - .2)], .4, '#6f86dc'))
    sla, slb = p.area(38, 12, up, 9), p.area(38, 24, up, 9)
    for side_, x in SIDES:
        U_, F_ = f'{BIP}{side_} UpperArm', f'{BIP}{side_} Forearm'; m = p.arm_shell(side_, .30, 1.0, .0022, nu=26, nv=28); p.add(m, gla); p.hand(side_, glove); big = x < 0
        L = lambda t: p.line_(p.__dict__['armline' + side_], t, t, 1)[0]; ax = unit(L(.4) - L(.1)); f0, f1 = (.02, .30) if big else (.12, .32)
        m = p.arm_shell(side_, f0, f1, lambda U, V: (.036 if big else .021) * (1 - (2 * V - 1) ** 6) ** .5 + (.006 if big else .004), nu=26, nv=11); p.add(m, fur, 'Fur'); m = p.arm_shell(side_, f1 - .02, f1 + .055, lambda U, V: (.028 if big else .022) * (1 - (2 * V - 1) ** 4) ** .5 + .004, nu=26, nv=7); p.add(m, fur, 'Fur')
        # the pleated navy sleeve, swinging on its own bones
        f = basis(ax, (0, 0, 1)); n_ = 10; r0, r1, ln = (.040, .105, .200) if big else (.038, .082, .105); ce = L(f1 + .02); pt = lambda t, v, w=1: ce + ax * ln * v * (1 + .10 * math.cos(t)) + f @ A([math.cos(t), math.sin(t), 0]) * (r0 + (r1 - r0) * v ** .8 + w * .009 * v * math.sin(t * 11)) + A([0, -.012 * v ** 2, 0]); TH = np.linspace(0, 2 * pi, 67); V = np.linspace(0, 1, 12); P_ = A([[pt(t, v) for t in TH] for v in V]); u_ = np.stack(np.meshgrid(np.linspace(0, 1, 67), V), -1); m = grid(P_, uv=u_, uv1=u_); m.P = P_; ce2 = P_.mean(1, keepdims=True)
        if (m.n * (P_ - ce2).reshape(-1, 3)).sum() < 0: m = flip_(m)
        chs = [p.chain(f'Bone_Sleeve{side_}{i}', U_, [pt(i * 2 * pi / n_, .12, 0), pt(i * 2 * pi / n_, .6, 0)]) for i in range(n_)]; p.fan(m, chs, np.tile(np.linspace(0, 1, 67), 12), np.repeat(V, 67), U_, wrap=True); p.add(m, slb if big else sla, lining=p.colour('#20285c', shade=.3)); p.trim(m, 'bottom', .003, .002, '#6f86dc')
        if big: e, _ = edge(m, 'bottom'); t = tube(np.vstack([e, e[:1]])[::2], .013, 9, cap=False); near = cKDTree(m.v).query(t.v)[1]; t.J, t.W = m.J[near], m.W[near]; p.add(t, fur, 'Fur')
        q = L(.36) + f @ A([.0, 0, 0]) + A([x * .052, 0, .01]); fo = basis((x, .1, .35))
        if big: p.place(plate(star2(8, .030, .009, stretch=(1, 1)), .005, .004), U_, q, S, fo); p.cut(kite(.010, .007, .040), U_, q - [0, .042, 0], fo, tip='#e0f6ff', root='#9fb8f0', depth=.004)
        # silver tracery on the forearm, bracelets
        for t0, r in ((.955, .0024), (.90, .0018)): K = p.arm_shell(side_, t0 - .012, t0 + .012, .006, nu=26, nv=3); e, nr = edge(K, 'top', 1); b_ = tube(np.vstack([e, e[:1]]), r, 7, cap=False); p.fit(b_, p.solid.pick(['arm' + side_])); p.add(b_, p.colour('#d9d2f0', METAL))
        q = L(.94) + A([x * .026, 0, .008]); p.place(plate(star2(4, .016, .005), .004, .003), F_, q, S, basis((x, 0, .3))); hd = p.__dict__['handframe' + side_]; o = hd[0] + hd[1] * .030 - hd[3] * .021; p.place(plate(star2(4, .017, .010, stretch=(.8, 1.15)), .002, .002, holes=[star2(4, .011, .0065, stretch=(.8, 1.15))]), f'{BIP}{side_} Hand', o, S, basis(-hd[3], -hd[1]))

    # ---------------- legs
    def stock(P):
        w, h = P.w, P.h; P.grad([(0, '#aebbe8'), (.26, '#a9b8e6'), (.42, '#d8d4ec'), (.55, '#f2ecf2'), (1, '#fbfafd')]); [P.line([(x + d * 11, 0), (x, h)], .09, '#ffffff', glow=.4) for x in np.arange(-12, w + 12, 3.8) for d in (1, -1)]; X = 0
        for X in (0, w): [P.fill(star2(4, r, r * .28, stretch=(.42, 1), curved=.2) + [X, y], '#8794bd') for r, y in ((4.4, h * .69), (3.4, h * .82))]
    sa = p.area(26, 74, stock, 9)
    for side_, x in SIDES:
        m = p.leg_shell(side_, .19, 1.03, .0028, nu=30, nv=44, top=lambda a: .03 + .05 * (1 - np.cos(a - x * .6)) * .5); p.add(m, sa); p.trim(m, 'top', .004, .002, '#ffffff'); L = lambda t: p.line_(p.__dict__['legline' + side_], t, t, 1)[0]; q = L(.21) + A([x * .012, 0, .066]); T_l = f'{BIP}{side_} Thigh'; f = basis((x * .18, .05, 1))
        for i in range(8): t = i * pi / 4; p.place(plate(outline((0, .003), (.0115, .024, .011, .010), (0, .044, .007, .036), (-.0115, .024, -.007, .036), (0, .003, -.011, .010)), .003, .002), T_l, q, '#ffffff' if i % 3 else p.colour('#a6e4f2', GLOSS), f @ rot((0, 0, 1), -t))
        p.cut(kite(.030, .009, .100), T_l, q - [0, .075, .006], f, tip='#eef4ff', root='#94a4d4', depth=.004)
        heel(p, side_, x, '#fbfbff', p.colour('#b4c6ea', METAL)); C_ = f'{BIP}{side_} Calf'; an = p.where(f'{BIP}{side_} Foot'); p.cut(star2(8, .024, .009), f'{BIP}{side_} Foot', an + [x * .004, -.030, .052], basis((0, .75, .65)), tip='#c4d8f4', root='#6f88b8', depth=.006)
        for y, k in ((.055, .42), (.150, .34)): [p.bow(C_ if y > .1 else f'{BIP}{side_} Foot', an + [x * .0 + d * .029, y - .02, -.006], p.colour('#f2f3fb'), k, basis((d, 0, .1)), knot=p.colour('#aab4d2'), tails=True) for d in (1, -1)]

    # ---------------- behind: the bow, its tails, veils and the train
    K = H(0, -34, -146); bw = np.diag([-1., 1, -1]); blk = p.area(12, 12, lambda P: (P.grad([(0, '#20243c'), (.6, '#343a5c'), (1, '#262b48')]), [P.fill([(P.w / 2, 0), (x + .7, P.h * .8), (x - .5, P.h * .8)], '#14172a', a=.7, blur=.15) for x in np.arange(0, 13, 2)]), 8); p.bow(HEAD, K, blk, 1.0, bw, loop=(.104, .062), tails=False, waist=.26, puff=.30)
    p.cut([(0, .062), (.011, .018), (0, 0), (-.011, .018)], HEAD, K + [0, .004, -.022], bw, tip='#7f9cf2', root='#2f45c4', depth=.008, apex=(0, .020)); p.cut([(0, 0), (.014, -.020), (0, -.078), (-.014, -.020)], HEAD, K + [0, -.004, -.022], bw, tip='#7f9cf2', root='#2f45c4', depth=.009, apex=(0, -.022)); [p.cut([(d * .070, .001), (d * .028, .010), (0, 0), (d * .028, -.010)], HEAD, K + [0, 0, -.022], bw, tip='#8fb0f6', root='#2f45c4', depth=.006, apex=(d * .030, 0)) for d in (1, -1)]; p.cut(star2(4, .010, .008), HEAD, K + [0, 0, -.030], bw, tip='#b8e4ff', root='#5a86ee', depth=.005)
    edgew = p.colour('#b4c8f2', GLOSS, glow=.15)
    for x in (1, -1): p.place(tube(path([(x * .086, -.062, 0), (x * .104, -.030, 0), (x * .112, .010, 0), (x * .104, .046, 0), (x * .118, .078, 0), (x * .130, .100, 0)], 26), lambda k: .0066 * np.sin(np.clip(k * .94 + .04, 0, 1) * pi) ** .6, 6, flat=.6), HEAD, K + [0, 0, -.004], edgew)
    def tail(P): w, h = P.w, P.h; P.grad([(0, '#1c2036'), (.3, '#2c3472'), (1, '#3a4794')]); P.line([(.1, 0), (.1, h), (w - .1, h), (w - .1, 0)], .3, '#0e1020'); P.line(star2(4, 2.6, 1.0, stretch=(.6, 1)) + [w / 2, h * .80], .28, '#b0bce8', closed=True); P.line([(w / 2, h * .66), (w * .4, h * .55), (w * .55, h * .40), (w * .45, h * .28)], .3, '#8f9cd4', curved=True)
    ta = p.area(9, 30, tail, 9); R_c = {}
    for x in (1, -1):
        c = p.chain(f'Bone_RibbonBow{"L" if x > 0 else "R"}', HEAD, [K + A([x * .012, -.02, -.012]), K + A([x * .034, -.16, -.016]), K + A([x * .050, -.29, -.016])]); p.ribbon([K + A([x * .008, -.010, -.012]), K + A([x * .036, -.16, -.018]), K + A([x * .056, -.38, -.018])], lambda k: .026 + .088 * k ** .8, ta, c, n=16)
        long = [K + A([x * .020, -.02, -.010]), K + A([x * .060, -.22, -.055]), K + A([x * .085, -.50, -.150]), K + A([x * .100, -.75, -.250]), K + A([x * .105, -.96, -.330])]; c = p.chain(f'Bone_RibbonLong{"L" if x > 0 else "R"}', HEAD, path(long, 7)[:6]); la = p.area(3, 60, lambda P: (P.grad([(0, '#1a1c2c'), (.25, '#2c3260'), (.42, '#8f9ad8'), (1, '#c4cdf2')]),), 5) if x > 0 else la; p.ribbon(long, lambda k: .012 + .018 * k, la, c, n=30, up=(x * .5, .2, -1))
    def veil(P):
        w, h = P.w, P.h; P.grad([(0, '#c3c8ea'), (.5, '#aab8ec'), (1, '#9ab6f4')]); [P.line([(w / 2 + d * w * .10, 0), (w / 2 + d * w * .16, h)], .35, '#e4eaff', glow=.35) for d in (-1, 1)]; [P.line([(w / 2, y), (w / 2 + d * w * .5, y + 9)], .3, '#eef2ff', glow=.5) for y in np.arange(12, h, 17) for d in (-1, 1)]; P.line([(0, 0), (0, h), (w, h), (w, 0)], .6, '#f2f6ff', glow=.6)
    va = p.area(28, 62, veil, 7, 'Veil'); vb = [K + A([0, -.03, -.020]), A([0, 1.32, -.168]), A([0, 1.15, -.165]), A([0, 1.0, -.200]), A([0, .84, -.240])]; c = p.chain('Bone_RibbonVeil', HEAD, vb[:4]); p.ribbon(vb, lambda k: .030 + .23 * k ** .75 - .10 * smooth(.88, 1, k), va, c, mat='Veil', seg=9, n=30)
    def train(P):
        w, h = P.w, P.h; P.grad([(0, '#c4d6fa'), (.45, '#b8d6fc'), (.8, '#b4dcff'), (1, '#e2f4ff')]); [P.line([(w * a, 0), (w * b, h)], .35, '#ffffff', glow=.8) for a, b in ((.35, .22), (.65, .78))]; kitep(P, w * .5, h * .46, 7, 15, '#ffffff', .8); kitep(P, w * .5, h * .72, 26, 40, '#ffffff', 1.2); [P.line([(w * .5 + d * 7, h * .80), (w * .5 + d * w * .5, h * .70)], .6, '#ffffff', glow=.8) for d in (-1, 1)]; [P.line([(w * .5 + d * 2, h * .93), (w * .5 + d * w * .5, h * .99)], .6, '#ffffff', glow=.8) for d in (-1, 1)]; P.line([(w * .5, h * .60), (w * .5, h * .65)], .5, '#ffffff', glow=.8); P.line([(0, 0), (0, h), (w, h), (w, 0)], 1.6, '#ffffff', glow=.9)
    tr = p.area(46, 122, train, 6.5)
    for x in (1, -1):
        pts = [(x * .055, 1.17, -.070), (x * .105, 1.0, -.150), (x * .20, .68, -.31), (x * .32, .32, -.54), (x * .42, .07, -.86), (x * .52, .010, -1.28)]; c = p.chain(f'Bone_CloakTrain{"L" if x > 0 else "R"}', BIP + 'Spine', path(pts, 9)[:8], hold=3); p.ribbon(pts, lambda k: .035 + .44 * k ** 1.15 - .47 * smooth(.84, 1, k) ** 1.4, tr, c, seg=9, n=40, up=unit(A([x * .35, .35, -1.])))
        pts = [(x * .065, 1.165, -.050), (x * .155, .98, -.080), (x * .255, .66, -.120), (x * .36, .30, -.22), (x * .45, .05, -.40), (x * .62, .012, -.66)]; c = p.chain(f'Bone_CloakSide{"L" if x > 0 else "R"}', BIP + 'Spine', path(pts, 8)[:7], hold=3); sd = p.area(26, 116, lambda P: (P.grad([(0, '#b4cbf8'), (.5, '#a0c2f8'), (1, '#bfe2ff')]), P.line([(0, 0), (0, P.h), (P.w, P.h), (P.w, 0)], 1.3, '#ffffff', glow=.7), P.line([(P.w * .5, 0), (P.w * .5, P.h * .55)], .3, '#dcecff', glow=.5), kitep(P, P.w * .5, P.h * .68, 8, 28, '#ffffff', .6)), 6) if x > 0 else sd; p.ribbon(pts, lambda k: .030 + .17 * k - .15 * smooth(.86, 1, k), sd, c, seg=7, n=30, up=(x * .8, .25, -.7), lining=sd)
    # over the train: the violet star, a gold scrolled plaque, crystals down her spine
    j = C[0]; q = lambda y, o: p.flare(A(pi), A(y), wr, lambda d: back(d, pi), y0=y0, over=0) + A([0, 0, -o]); bk = lambda y: basis((0, .30, -1), (0, 1, 0))
    p.cut([(0, .125), (.022, .026), (.076, .004), (.022, -.014), (0, -.120), (-.022, -.014), (-.076, .004), (-.022, .026)], j[1], q(.60, .030), bk(.6), tip='#d4b0ff', root='#a58cf6', depth=.016); [p.cut([(0, .020), (.008, 0), (0, -.012), (-.008, 0)], j[1], q(.60, .032) + [d * a, b, 0], bk(.6) @ rot((0, 0, 1), d * .6), tip='#e2ccff', root='#a48cf4', depth=.004) for d in (-1, 1) for a, b in ((.036, .040), (.058, .026), (.034, -.032))]
    def plaque(P):
        w, h = P.w, P.h; c = w / 2; P.all('#7a86b8'); P.line([(.6, 0), (.6, h * .55), (w * .12, h * .78), (c, h - .7), (w * .88, h * .78), (w - .6, h * .55), (w - .6, 0)], 1.4, '#c4cce2')
        for d in (-1, 1): X = lambda t: c + d * t; [P.line(z, .75, '#b08850', METAL, curved=True) for z in ([(X(.6), 1), (X(4), 2), (X(5.4), 5), (X(3.4), 7), (X(2.4), 5)], [(X(3.4), 7), (X(1.2), 10), (X(.4), 14)], [(X(1.0), 11), (X(4.6), 12), (X(6), 16), (X(4), 19), (X(2.6), 17)], [(X(4), 19), (X(1.6), 20.5), (X(0), 23)])]
        P.fill([(c, 8), (c + 1.1, 14), (c, 24), (c - 1.1, 14)], '#c89a5c', m=METAL)
    p.panel(pi - .42, pi + .42, .62, lambda u: .33 - .09 * tip_(u), back, p.area(18, 30, plaque, 11), C, ang, waist=wr, y0=y0, reach=(1.02, .04), nu=11, nv=12, lift=.016)
    for y, k in ((1.155, 1.0), (1.02, .8)): z = -p.round_(A(pi), A(y)) - .030; p.cut([(0, .055), (.010, .010), (0, -.012), (-.010, .010)], BIP + 'Spine1', (0, y, z), bw, k, tip='#7fa6f6', root='#2f4cc8', depth=.007, apex=(0, .010)); p.cut([(0, .010), (.012, -.012), (0, -.095), (-.012, -.012)], BIP + 'Spine', (0, y - .02, z), bw, k, tip='#8fc0fb', root='#3a5ad4', depth=.008, apex=(0, -.012)); [p.place(plate(outline((0, 0), (d * .030, .010, d * .014, .012), (d * .006, -.008, d * .014, -.002)), .002, .002), BIP + 'Spine1', (0, y - .01, z - .004), S, bw) for d in (1, -1)]
    p.save()


if __name__ == '__main__': build()
