"""The E7's conveyor toppers -> public/models/toppers/e7-conveyor-*.glb. Drawn here in the style of the ML2's (there
is no Oppent CAD): replace with topper-from-step.py output when there is. They stand where the lift table was.

  pip install trimesh numpy scipy networkx
  python scripts/topper-e7.py <out dir>
  npx gltfpack -kn -cc -i <raw>.glb -o public/models/toppers/<name>.glb      (once per model written)

Drawn in inches with loads leaving toward +u, v across, y up; written in the vehicle's frame (e7.glb): feet, front
toward -x."""
import os, sys, collections
import numpy as np, trimesh
from trimesh.transformations import rotation_matrix as rot, translation_matrix as move

DECK = 12.2                                                # top of the E7's body, lift table off
ROLLERS = 24.0                                             # top of the rollers (assumed)
STEEL, FRAME, RAIL, ROLLER, BLACK = (.83, .84, .83), (.43, .46, .49), (.95, .95, .95), (.75, .75, .75), (.12, .12, .12)
BLUE, RED, YELLOW, GREEN, PALE = (0, .5, .79), (.78, .05, .08), (.95, .78, .05), (.05, .6, .15), (.74, .76, .86)


def build(length, opening, foot_u, foot_v, turn):
    """`length` along the travel, `opening` between the guides, feet at ±foot_u, ±foot_v, turned to face its exit."""
    parts = collections.defaultdict(list)
    add = lambda c, m, T=None: parts[c].append(m if T is None else m.apply_transform(T))
    def box(c, u, y, v, T=None):                           # spans (from, to)
        m = trimesh.creation.box([u[1] - u[0], y[1] - y[0], v[1] - v[0]])
        add(c, m.apply_translation([(u[0] + u[1]) / 2, (y[0] + y[1]) / 2, (v[0] + v[1]) / 2]), T)
    def cyl(c, r, a, b, n=20): add(c, trimesh.creation.cylinder(r, segment=[a, b], sections=n))
    L, O = length / 2, opening / 2

    # Base plate bolted where the lift table was, four posts with gussets, a frame of square tube.
    pu, pv = foot_u + 2.5, foot_v + 2.5
    box(BLACK, (-pu, pu), (DECK - .3, DECK + .35), (-pv, pv))
    top = ROLLERS - 4.2
    for u in (-foot_u, foot_u):
        for v in (-foot_v, foot_v):
            box(FRAME, (u - 1, u + 1), (DECK + .35, top - 2), (v - 1, v + 1))
            box(FRAME, (u - 2.2, u + 2.2), (DECK + .35, DECK + .75), (v - 2.2, v + 2.2))
            for du, dv in ((-1.6, -1.6), (1.6, 1.6), (-1.6, 1.6), (1.6, -1.6)):
                cyl(ROLLER, .32, [u + du, DECK + .7, v + dv], [u + du, DECK + 1, v + dv], 6)
            s, w = np.sign(u), .2                          # a gusset inside each post's head
            add(FRAME, trimesh.convex.convex_hull([[u - s + a, top - 2 + b, v + c] for a, b in ((0, 0), (-4 * s, 0), (0, -4)) for c in (-w, w)]))
        box(FRAME, (u - 1, u + 1), (top - 2, top), (-O - 1.2, O + 1.2))
    for v in (-foot_v, foot_v): box(FRAME, (-foot_u, foot_u), (top - 1.9, top - .1), (v - .9, v + .9))

    # Side channels, rollers on shafts between them, a drive band beside one channel.
    for s in (-1, 1):
        v = sorted((s * (O + .6), s * (O + .85)))
        box(STEEL, (-L, L), (top, ROLLERS + .3), v)
        for y in (top, ROLLERS + .1): box(STEEL, (-L, L), (y, y + .2), sorted((s * (O + .6), s * (O + 1.9))))
    n = int((2 * L - 2.2) // 2.9)
    us = np.linspace(-L + 1.1, L - 1.1, n + 1)
    for k, u in enumerate(us):
        cyl(ROLLER, .95, [u, ROLLERS - .95, -O - .3], [u, ROLLERS - .95, O + .3], 24)
        for s in (-1, 1): cyl(BLACK, .28, [u, ROLLERS - .95, s * (O + .3)], [u, ROLLERS - .95, s * (O + 1.05)], 6)
        if k < n:                                          # round belts, staggered, roller to roller
            v = -O + 1.4 + .8 * (k % 2)
            for y in (ROLLERS - .02, ROLLERS - 1.88): cyl(BLUE, .11, [u, y, v], [us[k + 1], y, v], 8)

    # Guides on posts, each end flared so a load finds its way in.
    gy, bend, flare = (ROLLERS + 2.2, ROLLERS + 4.6), L - 4.5, np.radians(20)
    for s in (-1, 1):
        v = sorted((s * O, s * (O + .5)))
        box(RAIL, (-bend, bend), gy, v)
        for e in (-1, 1): box(RAIL, sorted((0, e * 4.8)), gy, sorted((0, s * .5)), move([e * bend, 0, s * O]) @ rot(-e * s * flare, [0, 1, 0]))
        for u in np.linspace(-bend + 1.5, bend - 1.5, 4):
            box(FRAME, (u - .8, u + .8), (top + .6, gy[1] - .3), sorted((s * (O + .5), s * (O + 1))))
        for e in (-1, 1):                                  # a photo-eye at each end
            box(BLACK, sorted((e * (L - 3), e * (L - 1.6))), (ROLLERS + .4, ROLLERS + 1.9), sorted((s * (O + .3), s * (O + 1.1))))
    # A stop across the far end.
    box(RAIL, (-L, -L + .5), (ROLLERS + .8, ROLLERS + 3.2), (-O, O))
    for s in (-1, 1): box(FRAME, (-L, -L + .5), (top + 1, ROLLERS + 3.2), sorted((s * (O - .4), s * (O + .9))))

    # Under the rollers: gearmotor and electrical box.
    cyl(FRAME, 1.9, [-6, top - 1.6, foot_v - 4], [3, top - 1.6, foot_v - 4], 28)
    box(BLACK, (3, 6), (top - 4, top), (foot_v - 6, foot_v - 2))
    box(PALE, (-foot_u + 2, foot_u - 6), (DECK + .4, DECK + 4), (-foot_v + 2, foot_v - 8))

    # Controls beside the far end: a box of buttons and an e-stop on its bracket, and the antenna.
    cu, cv, cy = -L + 8, -O - 1.1, ROLLERS + 6.4
    for u in (cu - 3, cu + 3): box(FRAME, (u - .5, u + .5), (top + .6, cy), (cv - .3, cv + .1))
    box(PALE, (cu - 4.6, cu + 4.6), (cy, cy + 2.6), (cv - .9, cv + 1.1))
    for u, c in ((-3, GREEN), (-1.2, BLACK), (.4, BLACK)): cyl(c, .5, [cu + u, cy + 2.6, cv + .1], [cu + u, cy + 3, cv + .1], 18)
    cyl(YELLOW, .95, [cu + 2.9, cy + 2.6, cv + .1], [cu + 2.9, cy + 2.8, cv + .1], 24)
    cyl(RED, .75, [cu + 2.9, cy + 2.8, cv + .1], [cu + 2.9, cy + 3.7, cv + .1], 24)
    au = cu - 6.3
    cyl(PALE, .3, [au, top + .6, cv], [au, ROLLERS + 14, cv], 12)
    cyl(BLACK, .75, [au, ROLLERS + 14, cv], [au, ROLLERS + 21, cv], 16)

    scene = trimesh.Scene()
    scene.graph.update(frame_from=scene.graph.base_frame, frame_to='frame', matrix=np.eye(4))
    for i, (c, ms) in enumerate(parts.items()):
        m = trimesh.util.concatenate(ms); m.apply_transform(rot(turn, [0, 1, 0])); m.apply_scale(1 / 12)
        m = trimesh.graph.smooth_shade(m, angle=np.radians(35))
        m.visual = trimesh.visual.TextureVisuals(material=trimesh.visual.material.PBRMaterial(
            baseColorFactor=[*c, 1.0], metallicFactor=0.2, roughnessFactor=0.55))
        scene.add_geometry(m, node_name=f'frame_{i}', geom_name=f'frame_{i}', parent_node_name='frame')
    return scene


# A 48 x 40 in pallet, 48 in along the vehicle: over the front it needs 40 in between the guides, over a side 48 in.
for name, args in {'e7-conveyor-end': (58, 42, 20, 11, np.pi), 'e7-conveyor-side': (42, 50, 11, 20, -np.pi / 2)}.items():
    sc = build(*args)
    f = os.path.join(sys.argv[1], f'{name}.raw.glb')
    open(f, 'wb').write(trimesh.exchange.gltf.export_glb(sc, include_normals=True))
    print(f, 'ft:', (sc.bounds).round(2).tolist(), 'size', sc.extents.round(2).tolist())
