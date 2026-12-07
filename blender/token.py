"""Gera public/models/token.glb: a ficha da stack.

Rodar: blender -b -P blender/token.py

Dois objetos: `Rim` (corpo com aro chanfrado) e `Face` (disco das duas faces,
com UV planar 0..1, onde o site aplica o rótulo). Eixo da moeda = Y no three.js.
"""
import math
import os

import bmesh
import bpy

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'models', 'token.glb')
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

R, H = 0.3, 0.07  # raio e espessura
FACE_R, RECESS = 0.235, 0.012


def mat(name, color, metal, rough, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*color, 1)
    p.inputs['Metallic'].default_value = metal
    p.inputs['Roughness'].default_value = rough
    p.inputs['Coat Weight'].default_value = coat
    return m


# corpo: perfil girado (lathe) com aro alto e centro rebaixado. Eixo = Z no Blender.
prof = [
    (0.0, H / 2 - RECESS),
    (FACE_R - 0.01, H / 2 - RECESS),
    (FACE_R, H / 2 - RECESS + 0.004),
    (FACE_R + 0.012, H / 2),
    (R - 0.02, H / 2),
    (R - 0.004, H / 2 - 0.012),
    (R, H / 2 - 0.026),
    (R, -H / 2 + 0.026),
    (R - 0.004, -H / 2 + 0.012),
    (R - 0.02, -H / 2),
    (FACE_R + 0.012, -H / 2),
    (FACE_R, -H / 2 + RECESS - 0.004),
    (FACE_R - 0.01, -H / 2 + RECESS),
    (0.0, -H / 2 + RECESS),
]
bm = bmesh.new()
geom = [bm.verts.new((r, 0, z)) for r, z in prof]
for a, b in zip(geom, geom[1:]):
    bm.edges.new((a, b))
bmesh.ops.spin(bm, geom=bm.verts[:] + bm.edges[:], cent=(0, 0, 0), axis=(0, 0, 1), angle=math.radians(360), steps=72, use_merge=True)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
me = bpy.data.meshes.new('Rim')
bm.to_mesh(me)
rim = bpy.data.objects.new('Rim', me)
scene.collection.objects.link(rim)
rim.data.materials.append(mat('Rim', (0.86, 0.83, 0.78), 0.0, 0.28, coat=1.0))
bpy.context.view_layer.objects.active = rim
rim.select_set(True)
bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40))
rim.select_set(False)


def face(name, z, flip):
    bm = bmesh.new()
    seg = 72
    c = bm.verts.new((0, 0, z))
    ring = [bm.verts.new((FACE_R * math.cos(2 * math.pi * i / seg), FACE_R * math.sin(2 * math.pi * i / seg), z)) for i in range(seg)]
    for i in range(seg):
        a, b = ring[i], ring[(i + 1) % seg]
        bm.faces.new((c, b, a) if flip else (c, a, b))
    uv = bm.loops.layers.uv.new()
    for f in bm.faces:
        for l in f.loops:
            x, y = l.vert.co.x, l.vert.co.y
            # no verso espelha o x para o texto não sair invertido
            l[uv].uv = (0.5 + (-x if flip else x) / (2 * FACE_R), 0.5 + y / (2 * FACE_R))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    return me


bm_all = bpy.data.meshes.new('Face')
top = face('t', H / 2 - RECESS + 0.0005, False)
bot = face('b', -H / 2 + RECESS - 0.0005, True)
ot = bpy.data.objects.new('Face', top)
ob = bpy.data.objects.new('FaceB', bot)
scene.collection.objects.link(ot)
scene.collection.objects.link(ob)
fm = mat('Face', (1, 1, 1), 0.0, 0.35)
ot.data.materials.append(fm)
ob.data.materials.append(fm)
bpy.ops.object.select_all(action='DESELECT')
ot.select_set(True)
ob.select_set(True)
bpy.context.view_layer.objects.active = ot
bpy.ops.object.join()

bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True)
print('OK', OUT, os.path.getsize(OUT))
