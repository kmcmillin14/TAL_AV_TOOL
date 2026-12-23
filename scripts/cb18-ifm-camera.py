"""Adds the ifm camera to public/models/cb18.glb: the CAD leaves it out. Drawn from the owner's photo, under the carriage's
lower bar between the forks (sizes by eye). Run once on a CB18 model that lacks it: python scripts/cb18-ifm-camera.py

Feet, in the vehicle's frame: forks toward -x, y up, floor at 0. It hangs from the `car` node, so it lifts with the forks."""
import json, math, struct

PATH = 'public/models/cb18.glb'
BLACK, TEAL, LENS = (.012, .012, .016), (.05, .27, .24), (.55, .7, .66)          # linear colour
shapes = {BLACK: [], TEAL: [], LENS: []}                   # colour -> triangles


def box(c, x, y, z):
    p = lambda i, j, k: (x[i], y[j], z[k])
    for a, b, d, e in (((0,0,0),(0,0,1),(0,1,1),(0,1,0)), ((1,0,0),(1,1,0),(1,1,1),(1,0,1)), ((0,0,0),(1,0,0),(1,0,1),(0,0,1)),
                       ((0,1,0),(0,1,1),(1,1,1),(1,1,0)), ((0,0,0),(0,1,0),(1,1,0),(1,0,0)), ((0,0,1),(1,0,1),(1,1,1),(0,1,1))):
        shapes[c] += [(p(*a), p(*b), p(*d)), (p(*a), p(*d), p(*e))]

def disc(c, x, y, z, r, n=20):                             # faces the forks
    at = [(x, y + r * math.sin(t), z + r * math.cos(t)) for t in (2 * math.pi * i / n for i in range(n))]
    shapes[c] += [((x, y, z), at[i], at[(i + 1) % n]) for i in range(n)]


box(BLACK, (.09, .34), (.35, .50), (-.22, .22))            # housing
box(BLACK, (.22, .28), (.50, .68), (-.12, .12))            # its bracket, up to the bar
box(TEAL, (.075, .09), (.375, .475), (-.085, .085))        # the window, with two lenses
for z in (-.04, .04):
    disc(LENS, .072, .425, z, .028); disc(BLACK, .069, .425, z, .015)

data = open(PATH, 'rb').read()
n, = struct.unpack_from('<I', data, 12)
doc = json.loads(data[20:20 + n]); body = bytearray(data[28 + n:28 + n + doc['buffers'][0]['byteLength']])
assert not any(x.get('name') == 'ifm' for x in doc['nodes']), 'the camera is already there'

def view(blob, kind, **acc):
    body.extend(b'\0' * (-len(body) % 4))
    doc['bufferViews'].append({'buffer': 0, 'byteOffset': len(body), 'byteLength': len(blob), 'target': 34962})
    body.extend(blob)
    doc['accessors'].append({'bufferView': len(doc['bufferViews']) - 1, 'componentType': 5126, 'type': kind, **acc})
    return len(doc['accessors']) - 1

prims = []
for colour, tris in shapes.items():
    pos, nor = [], []
    for a, b, c in tris:
        u, v = [q - p for p, q in zip(a, b)], [q - p for p, q in zip(a, c)]
        m = (u[1]*v[2] - u[2]*v[1], u[2]*v[0] - u[0]*v[2], u[0]*v[1] - u[1]*v[0]); s = math.hypot(*m)
        pos += [a, b, c]; nor += [[k / s for k in m]] * 3
    pack = lambda vs: struct.pack(f'<{len(vs) * 3}f', *(k for v in vs for k in v))
    doc['materials'].append({'pbrMetallicRoughness': {'baseColorFactor': [*colour, 1], 'roughnessFactor': .5, 'metallicFactor': .1}})
    prims.append({'material': len(doc['materials']) - 1, 'attributes': {
        'POSITION': view(pack(pos), 'VEC3', count=len(pos), min=[min(v[i] for v in pos) for i in range(3)], max=[max(v[i] for v in pos) for i in range(3)]),
        'NORMAL': view(pack(nor), 'VEC3', count=len(nor))}})
doc['meshes'].append({'primitives': prims}); doc['nodes'].append({'name': 'ifm', 'mesh': len(doc['meshes']) - 1})
next(x for x in doc['nodes'] if x.get('name') == 'car')['children'].append(len(doc['nodes']) - 1)

body.extend(b'\0' * (-len(body) % 4)); doc['buffers'][0]['byteLength'] = len(body)
text = json.dumps(doc, separators=(',', ':')).encode(); text += b' ' * (-len(text) % 4)
with open(PATH, 'wb') as f:
    f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(text) + len(body)) + struct.pack('<I4s', len(text), b'JSON') + text
            + struct.pack('<I4s', len(body), b'BIN\0') + body)
