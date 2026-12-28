from people import *

PALE, MID, DEEP = '#ecfbff', '#b2e0f8', '#5a98e8'


def build():
    """The spear of ice: a lance wound out of ribbons, four barbs, a slim shaft; seven lights ride round it on a ring."""
    p = Figure('spike'); p.bone('Spear', None, (0, 0, 0)); p.mat('SpikeIce', node='Spike_Model'); p.mat('Spike_Crystal', node='Spike_Crystal'); p.mat('Spike_Ring', node='Spike_Ring')
    put = lambda m, a, mat='SpikeIce': (p.rigid(m, 'Spear'), p.add(m, a, mat))
    def rib(P):
        w, h = P.w, P.h; P.grad([(0, MID), (.25, PALE), (.8, PALE), (1, '#d2e8ff')]); P.fill([(0, 0), (w * .16, 0), (w * .10, h), (0, h)], DEEP, a=.8, blur=.1); P.fill([(w * .84, 0), (w, 0), (w, h), (w * .92, h)], MID, blur=.1); g = np.random.default_rng(3); [P.fill([(x, y), (x + .25, y + l / 2), (x + .1, y + l)], '#ffffff' if i % 2 else MID, a=.6) for i, (x, y, l) in enumerate(np.c_[g.uniform(w * .2, w * .8, 26), g.uniform(0, h * .8, 26), g.uniform(2, 7, 26)])]
    ra = p.area(5, 60, rib, 10, 'SpikeIce'); inn = p.area(5, 60, lambda P: (P.grad([(0, '#4678d8'), (1, '#6fa4ee')]), P.line([(2.5, 0), (2.5, 60)], .5, '#8fc0fa')), 6, 'SpikeIce'); flat = p.area(12, 12, lambda P: (P.grad([(0, '#f2f9ff'), (.6, PALE), (1, MID)]), [P.line([(a, 0), (a + 3, 12)], .22, MID) for a in (2, 6)]), 10, 'SpikeIce')
    on_ = lambda a, r, y: np.stack([np.sin(a) * r, y, np.cos(a) * r], -1); out = lambda P: unit(P * [1, 0, 1] + [0, 1e-6, 0])
    # the point
    k = np.linspace(0, 1, 28); r = curve((1.66, .052), (1.80, .046), (1.95, .037), (2.15, .023), (2.43, .0004)); tip = p.area(6, 80, lambda P: (P.grad([(0, '#4a84ee'), (.28, '#6cb4f8'), (.55, '#a4e0fb'), (1, PALE)]), [P.line([(a, 6), (a - .3, 80)], .16, '#8fd0f8') for a in (1, 2.4, 3.8, 5.2)]), 7, 'SpikeIce'); y = lerp(1.66, 2.43, k)
    a_ = np.arange(12) * pi / 6; G = A([[(math.sin(a) * r(v) * (1 if i % 2 else .82), v, math.cos(a) * r(v) * (1 if i % 2 else .82)) for i, a in enumerate(a_)] for v in y]); m = grid(G, True); m = m if (m.n * m.v * [1, 0, 1]).sum() > 0 else flip_(m); m.uv = np.c_[m.uv[:, 0], (2.43 - m.v[:, 1]) / .77]; put(m, tip)
    # ribbons winding down from it, wider and looser
    env = curve((1.02, .128), (1.12, .122), (1.22, .110), (1.42, .087), (1.62, .068), (1.82, .046), (2.02, .034)); th = lambda y, a0: a0 + 3.5 * (y - 1.1) + .9 * np.maximum(y - 1.5, 0)
    for i in range(6): y0, y1 = 1.10 + .08 * (i % 3), 1.94 + .05 * (i % 2); y = np.linspace(y0, y1, 34); P = on_(th(y, i * 2 * pi / 6), env(y) + .003 * (i % 2), y); put(strand(P, curve((0, .010), (.12, .056), (.5, .052), (.8, .034), (1, .002)), .014, out(P), 7, 3, sharp=.5), ra)
    for i in range(3): y = np.linspace(1.02, 1.80, 26); P = on_(th(y, i * 2 * pi / 3 + .5), env(y) * .62, y); put(strand(P, curve((0, .03), (.4, .085), (1, .02)), .008, out(P), 5, 2), inn)
    # below the lance they part, cross, open round the heart and close upon the shaft
    loop = curve((.40, .020), (.47, .040), (.60, .072), (.71, .056), (.80, .022), (.88, .062), (.98, .112), (1.10, .124), (1.28, .102))
    for i in range(4): y = np.linspace(.40, 1.28 - .05 * (i % 2), 44); a = i * pi / 2 + .5 + 2.7 * (y - .8) + 1.5 * smooth(.70, .90, y); P = on_(a, loop(y), y); put(strand(P, curve((0, .016), (.2, .036), (.45, .034), (.7, .056), (1, .004)), .013, out(P), 7, 3, sharp=.5), ra if i % 2 else inn); put(strand(P * [1.05, 1, 1.05], curve((0, .010), (.2, .026), (.45, .024), (.7, .036), (1, .002)), .010, out(P), 5, 2, sharp=.5), ra)
    # two fins like curled leaves; two barbed hooks set across them
    for s_ in (0, pi):
        f = rot((0, 1, 0), s_ - .38); fin = plate(outline((.085, 1.27), (.150, 1.075, .110, 1.15), (.250, .980, .185, 1.0), (.185, .958, .215, .955), (.135, .985, .155, .962), (.098, 1.06, .112, 1.02)), .016, .010); put(fin.at(f), flat); put(strand(path([(.080, 1.30, 0), (.115, 1.12, .012), (.165, 1.02, .016), (.240, .984, .004)], 18), curve((0, .004), (.4, .034), (1, .002)), .018, (0, .2, 1), 5, 2, sharp=1).at(f), ra); put(strand(path([(.080, 1.30, 0), (.115, 1.12, -.012), (.165, 1.02, -.016), (.240, .984, -.004)], 18), curve((0, .004), (.4, .034), (1, .002)), .018, (0, .2, -1), 5, 2, sharp=1).at(f), ra)
        f = rot((0, 1, 0), s_ + .42); hook = [(.072, .630), (.094, .548), (.132, .468), (.108, .490), (.116, .412), (.168, .366), (.150, .432), (.204, .346), (.300, .205), (.152, .292), (.078, .366), (.066, .470)]; put(plate(outline(*hook), .018, .010).at(f), flat); put(tube(path([(.070, .60, .0), (.090, .47, .012), (.100, .385, .012), (.160, .315, .010), (.285, .215, .0)], 18), lambda k: .008 * (1 - .8 * k), 5).at(f), ra)
    # shaft, its spiral groove, the kite and hook at its foot
    y = np.linspace(-.50, .46, 40); put(tube(np.stack([0 * y, y, 0 * y], 1), lambda k: np.interp(k, [0, .06, .5, .92, 1], [.026, .018, .0175, .021, .032]), 10), p.area(6, 96, lambda P: (P.all('#d4eafd'), P.fill([(0, 0), (1.6, 0), (1.6, 96), (0, 96)], '#8fb8ea'), [P.line([(0, y_), (6, y_ - 7)], .5, '#6c9ce0') for y_ in range(14, 100, 15)]), 6, 'SpikeIce'))
    y = np.linspace(-.48, .44, 90); P = on_(y * 11, 0 * y + .0195, y); put(tube(P, .0035, 5), ra); [put(torus(.024, .006, 18, 6).at(rot((1, 0, 0), pi / 2), (0, v, 0)), flat) for v in (.44, .40, -.46)]
    kite = lambda s: outline((0, -.485), (.066 * s, -.630, .022, -.560), (0, -.815), (-.066 * s, -.630), (0, -.485, -.022, -.560)); hole = [(0, -.555), (.038, -.632), (0, -.735), (-.038, -.632)]; put(plate(kite(1), .010, .006, holes=[hole]), flat); put(plate(kite(.7), .010, .006, holes=[[(q[0] * .7, q[1]) for q in hole]]).at(rot((0, 1, 0), pi / 2)), flat); put(gem(.018, .060, .070, 4).at(t=(0, -.640, 0)), inn)
    put(tube([(0, -.45, 0), (0, -.52, 0), (0, -.57, 0)], lambda k: .024 - .012 * k, 8), flat); put(tube([(0, -.76, 0), (0, -.84, 0), (0, -.94, 0)], lambda k: .008 + .010 * k, 8), flat)
    for s_ in (0, pi): put(plate(outline((.012, -.985), (.050, -.930, .042, -.985), (.062, -.815, .072, -.870), (.034, -.900, .040, -.850), (.008, -.930, .026, -.925)), .010, .005).at(rot((0, 1, 0), s_)), flat)
    put(gem(.021, .105, .065, 4).at(t=(0, -.935, 0)), flat)
    # crystal: the heart in its cage, a star at the crossing, a drop at the foot, ice rising round it
    cr = p.colour('#6fb4ff', mat='Spike_Crystal'); [put(m, cr, 'Spike_Crystal') for m in (gem(.062, .34, .20, 6).at(t=(0, 1.02, 0)), star(4, .085, .024, .030, (.7, 1)).at(t=(0, .69, 0)), star(4, .085, .024, .030, (.7, 1)).at(rot((0, 1, 0), pi / 2), (0, .69, 0)), gem(.024, .09, .14, 4).at(t=(0, -1.17, 0)))]
    # the ring and its seven lights
    wr = p.colour('#ffffff', mat='Spike_Ring'); put(torus(.414, .0055, 96, 6).at(rot((1, 0, 0), pi / 2), (0, .83, 0)), wr, 'Spike_Ring'); put(torus(.428, .0018, 96, 4).at(rot((1, 0, 0), pi / 2), (0, .83, 0)), wr, 'Spike_Ring')
    for i in range(7): f = rot((0, 1, 0), i * 2 * pi / 7); [put(star(4, .078, .015, .013, (.42, 1), lengths=(1, 1, 1.15, 1)).at(f @ rot((0, 1, 0), q), f @ A([0, .83, .414])), wr, 'Spike_Ring') for q in (0, pi / 2)]; put(gem(.009, .022, .040, 4).at(t=f @ A([0, .705, .414])), wr, 'Spike_Ring')
    p.save()


if __name__ == '__main__': build()
