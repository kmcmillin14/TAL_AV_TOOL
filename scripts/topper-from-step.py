"""An ML2 topper's STEP file -> the web models the 3D viewer loads (public/models/toppers/*.glb).

  pip install cascadio trimesh numpy scipy fast-simplification networkx
  python scripts/topper-from-step.py <file.STEP> <preset> <out dir>
  npx gltfpack -kn -cc -i <raw>.glb -o public/models/toppers/<name>.glb      (once per model written)

Model frame (same as ml2.glb): feet, y up, floor at 0, x along the vehicle with its front toward -x, centred on
the ML2. A new topper needs a preset: which way the CAD is modelled, the ML2's place in it, and which
assembly nodes to leave out (the CAD's own ML2, sample totes); `whole` parts keep
full detail. List the nodes by loading the file in trimesh."""
import os, sys, tempfile, collections
import cascadio, numpy as np, trimesh, fast_simplification

IN = 0.0254
PRESETS = {
    # Side-transfer roller conveyor: CAD x along (front +x), z up; ML2 floor at z = -5.5 in, centre x = -0.4 in.
    'conveyor-side': dict(to_app=lambda v: np.c_[-(v[:, 0] + 0.4), v[:, 2] + 5.5, v[:, 1]],
                          out={'conveyor-side': dict(drop={'NAUO1', 'NAUO8', 'NAUO9'}, ratio=0.25,
                                                   whole={'NAUO122', 'NAUO609'})}, moving={}, angular=0.8),
    # Two-lane version: CAD z along (front +z), y up; ML2 centre z = -0.4 in. Drops its ML2 and the tote stacks.
    'conveyor-side-2': dict(to_app=lambda v: np.c_[-(v[:, 2] + 0.4), v[:, 1], v[:, 0]],
                            out={'conveyor-side-2': dict(drop={'NAUO1', 'NAUO115', 'NAUO116', *(f'NAUO{n}' for n in range(63, 69))},
                                                         ratio=0.25, whole={'NAUO199'})}, moving={}, angular=0.8),
    # Narrow one-lane version: CAD z along (front +z), y up; ML2 on the floor, centre z = -0.4 in.
    'conveyor-side-narrow': dict(to_app=lambda v: np.c_[-(v[:, 2] + 0.4), v[:, 1], v[:, 0]],
                                 out={'conveyor-side-narrow': dict(drop={'NAUO107', 'NAUO108'}, ratio=0.25, whole={'NAUO151'})},
                                 moving={}, angular=0.8),
    # Two lanes, two totes deep: placed like conveyor-side.
    'conveyor-side-deep': dict(to_app=lambda v: np.c_[-(v[:, 0] + 0.4), v[:, 2] + 5.5, v[:, 1]],
                               out={'conveyor-side-deep': dict(drop={'NAUO1', *(f'NAUO{n}' for n in range(9, 13))}, ratio=0.2,
                                                               whole={'NAUO409'})}, moving={}, angular=0.8),
    # End transfer, three loads in line: CAD z along (front +z), y up; ML2 floor at y = -5.5 in, centre z = -0.4 in.
    'conveyor-end': dict(to_app=lambda v: np.c_[-(v[:, 2] + 0.4), v[:, 1] + 5.5, v[:, 0]],
                         out={'conveyor-end': dict(drop={'NAUO37', 'NAUO202'}, ratio=0.25, whole={'NAUO227'})}, moving={}, angular=0.8),
    # Pin unit and its cart: CAD z along (front +z), y up; ML2 centre z = 14.65 in.
    'pin': dict(to_app=lambda v: np.c_[-(v[:, 2] - 14.65), v[:, 1], v[:, 0]],
                out={'pin': dict(only={'NAUO196', 'NAUO194'}, ratio=1),
                     'pin-cart': dict(drop={'NAUO13', 'NAUO14', 'NAUO15'}, ratio=0.45)}, moving={'NAUO194': 'pin'}, angular=1.2),
}
KEEP = 700
SMALLEST_IN = 0.8                                          # screws and washers under this are left out


def main(step, preset, outdir):
    p = PRESETS[preset]
    raw = os.path.join(tempfile.mkdtemp(), 'raw.glb')
    cascadio.step_to_glb(step, raw, tol_linear=0.5, tol_angular=p['angular'])
    sc = trimesh.load(raw, process=False)
    parent = sc.graph.transforms.parents
    def path(n):
        while n is not None:
            yield n
            n = parent.get(n)
    for name, o in p['out'].items():
        groups, total = collections.defaultdict(list), 0
        for n in sc.graph.nodes_geometry:
            up = set(path(n))
            if up & o.get('drop', set()) or ('only' in o and not up & o['only']): continue
            T, g = sc.graph[n]
            m = sc.geometry[g]
            if np.ptp(m.bounds, axis=0).max() / IN < SMALLEST_IN: continue
            c = np.array(m.visual.material.baseColorFactor[:3], float)
            c = tuple(np.round(c / 255 if c.max() > 1 else c, 3))
            node = next((v for k, v in p['moving'].items() if k in up), 'frame')
            v = p['to_app'](trimesh.transform_points(m.vertices, T) / IN) / 12
            total += len(m.faces)
            # Each part on its own (merged first, thin posts and handles collapse), and never below KEEP triangles.
            m = trimesh.Trimesh(v, m.faces, process=True)
            keep = len(m.faces) if up & o.get('whole', set()) else max(KEEP, int(len(m.faces) * o['ratio']))
            if keep < len(m.faces):
                m = trimesh.Trimesh(*fast_simplification.simplify(
                    m.vertices.astype(np.float32), m.faces.astype(np.int32), target_reduction=1 - keep / len(m.faces)), process=True)
            groups[node, c].append(m)
        scene, n = trimesh.Scene(), 0
        for node in {k[0] for k in groups}: scene.graph.update(frame_from=scene.graph.base_frame, frame_to=node, matrix=np.eye(4))
        for i, ((node, c), ms) in enumerate(groups.items()):
            m = trimesh.util.concatenate(ms)
            m = trimesh.graph.smooth_shade(m, angle=np.radians(35))
            m.visual = trimesh.visual.TextureVisuals(material=trimesh.visual.material.PBRMaterial(
                baseColorFactor=[*c, 1.0], metallicFactor=0.2, roughnessFactor=0.55))
            scene.add_geometry(m, node_name=f'{node}_{i}', geom_name=f'{node}_{i}', parent_node_name=node); n += len(m.faces)
        f = os.path.join(outdir, f'{name}.raw.glb')
        open(f, 'wb').write(trimesh.exchange.gltf.export_glb(scene, include_normals=True))
        print(f, total, '->', n, 'triangles; in:', (scene.bounds * 12).round(1).tolist(), len(groups), 'colours')


main(*sys.argv[1:4])
