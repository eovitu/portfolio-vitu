"""Gera public/models/clipboard.glb.

Rodar: blender -b -P blender/clipboard.py

Eixos: no Blender a frente da prancheta olha para -Y e o Z é para cima. O
exportador glTF converte para o Y-up do three.js (frente vira +Z).
Medidas batem com o Clipboard3D.tsx: placa 3.3 x 4.5 x 0.12, presilha em z=2.05.
"""
import math
import os

import bmesh
import bpy

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'models', 'clipboard.glb')

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def mat(name, color, metal=0.0, rough=0.5, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*color, 1)
    p.inputs['Metallic'].default_value = metal
    p.inputs['Roughness'].default_value = rough
    p.inputs['Coat Weight'].default_value = coat
    p.inputs['Coat Roughness'].default_value = 0.15
    return m


def srgb(h):
    def c(v):
        v /= 255
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4

    return tuple(c(int(h[i:i + 2], 16)) for i in (0, 2, 4))


orange = mat('Board', srgb('2f4bff'), rough=0.32, coat=0.8)
steel = mat('Steel', srgb('d6d2cc'), metal=1.0, rough=0.18)
dark = mat('SteelDark', srgb('8d8882'), metal=1.0, rough=0.35)


def smooth(obj, angle=35):
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(angle))
    obj.select_set(False)


def apply_mods(obj):
    bpy.context.view_layer.objects.active = obj
    for m in list(obj.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)


def rounded_rect(name, w, h, r, depth, seg=10):
    """Placa: retângulo de cantos redondos extrudado."""
    bm = bmesh.new()
    pts = []
    for cx, cz, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(seg + 1):
            a = math.radians(a0 + 90 * i / seg)
            pts.append((cx + r * math.cos(a), 0, cz + r * math.sin(a)))
    verts = [bm.verts.new(p) for p in pts]
    face = bm.faces.new(verts)
    ext = bmesh.ops.extrude_face_region(bm, geom=[face])
    bmesh.ops.translate(bm, verts=[v for v in ext['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, depth, 0))
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, -depth / 2, 0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    obj = bpy.data.objects.new(name, me)
    scene.collection.objects.link(obj)
    return obj


# ---------- placa ----------
board = rounded_rect('Board', 3.3, 4.5, 0.16, 0.12)
board.data.materials.append(orange)
# furo para pendurar, logo acima da presilha
hole = rounded_rect('Hole', 0.5, 0.18, 0.09, 0.4)
hole.location.z = 2.08
board.modifiers.new('hole', 'BOOLEAN').object = hole
board.modifiers['hole'].operation = 'DIFFERENCE'
bev = board.modifiers.new('bevel', 'BEVEL')
bev.width = 0.035
bev.segments = 5
bev.limit_method = 'ANGLE'
apply_mods(board)
bpy.data.objects.remove(hole)
smooth(board)

# ---------- presilha ----------
parts = []

# chapa base: perfil curvo (arco) extrudado na largura
bm = bmesh.new()
prof = []
for i in range(17):
    t = i / 16
    z = -0.26 + t * 0.52
    y = -0.07 - 0.05 * math.sin(t * math.pi)  # levemente abaulada para fora
    prof.append((z, y))
edges_prev = None
rows = []
for x in (-0.8, 0.8):
    rows.append([bm.verts.new((x, y, z)) for z, y in prof])
for i in range(len(prof) - 1):
    bm.faces.new((rows[0][i], rows[0][i + 1], rows[1][i + 1], rows[1][i]))
me = bpy.data.meshes.new('ClipPlate')
bm.to_mesh(me)
plate = bpy.data.objects.new('ClipPlate', me)
scene.collection.objects.link(plate)
sol = plate.modifiers.new('sol', 'SOLIDIFY')
sol.thickness = 0.025
b2 = plate.modifiers.new('bev', 'BEVEL')
b2.width = 0.012
b2.segments = 3
sub = plate.modifiers.new('sub', 'SUBSURF')
sub.levels = 1
apply_mods(plate)
plate.data.materials.append(steel)
smooth(plate, 60)
parts.append(plate)

# mola enrolada no topo da chapa
bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=0.075, depth=1.0, rotation=(0, math.pi / 2, 0), location=(0, -0.1, 0.27))
spring = bpy.context.object
spring.name = 'ClipSpring'
spring.data.materials.append(dark)
b3 = spring.modifiers.new('bev', 'BEVEL')
b3.width = 0.015
b3.segments = 3
apply_mods(spring)
smooth(spring)
parts.append(spring)

# alavanca de arame: curva em U que sai da mola
cu = bpy.data.curves.new('Lever', 'CURVE')
cu.dimensions = '3D'
cu.bevel_depth = 0.028
cu.bevel_resolution = 6
sp = cu.splines.new('BEZIER')
pts = [(-0.42, -0.1, 0.27), (-0.42, -0.32, 0.5), (0.0, -0.36, 0.62), (0.42, -0.32, 0.5), (0.42, -0.1, 0.27)]
sp.bezier_points.add(len(pts) - 1)
for bp, p in zip(sp.bezier_points, pts):
    bp.co = p
    bp.handle_left_type = bp.handle_right_type = 'AUTO'
lever = bpy.data.objects.new('ClipLever', cu)
scene.collection.objects.link(lever)
lever.data.materials.append(steel)
bpy.context.view_layer.objects.active = lever
lever.select_set(True)
bpy.ops.object.convert(target='MESH')
lever = bpy.context.object
smooth(lever, 80)
parts.append(lever)

# rebites
for x in (-0.55, 0.55):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=0.06, location=(x, -0.115, -0.12))
    r = bpy.context.object
    r.scale.y = 0.45
    r.data.materials.append(steel)
    bpy.ops.object.transform_apply(scale=True)
    bpy.ops.object.shade_smooth()
    parts.append(r)

# junta a presilha num objeto só, com a origem no centro dela
bpy.ops.object.select_all(action='DESELECT')
for p in parts:
    p.select_set(True)
bpy.context.view_layer.objects.active = plate
bpy.ops.object.join()
clip = bpy.context.object
clip.name = 'Clip'
clip.location.z = 2.05
# a chapa encosta na frente da placa (frente = -Y, espessura 0.12)
clip.location.y = 0.0

os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=OUT,
    export_format='GLB',
    export_apply=True,
    export_yup=True,
    export_draco_mesh_compression_enable=False,
)
print('OK', OUT, os.path.getsize(OUT))
