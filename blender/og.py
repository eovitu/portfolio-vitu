"""Renderiza as imagens de preview (1200x630) em public/og/.

Rodar: blender -b -P blender/og.py -- blender/og.json
O JSON vem de scripts/og-data.mjs (lista com slug, name, color, ink, tagline).
Cada imagem tem o nome em Inter Tight extrudado e a ficha da stack (token.glb)
na cor do projeto.
"""
import json
import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..')
OUT = os.path.join(ROOT, 'public', 'og')
FONT = os.path.join(HERE, 'InterTight-Bold.ttf')
TOKEN = os.path.join(ROOT, 'public', 'models', 'token.glb')
items = json.load(open(sys.argv[sys.argv.index('--') + 1], encoding='utf8'))
os.makedirs(OUT, exist_ok=True)


def lin(h):
    h = h.lstrip('#')

    def c(v):
        v /= 255
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4

    return (c(int(h[0:2], 16)), c(int(h[2:4], 16)), c(int(h[4:6], 16)), 1)


def material(name, color, rough=0.5, metal=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = lin(color)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    p.inputs['Coat Weight'].default_value = coat
    return m


def text(body, size, x, z, color, width=None, font=None):
    cu = bpy.data.curves.new('t', 'FONT')
    cu.body = body
    cu.font = font
    cu.size = size
    cu.extrude = size * 0.04
    cu.bevel_depth = size * 0.006
    if width:
        cu.text_boxes[0].width = width
    ob = bpy.data.objects.new('t', cu)
    bpy.context.scene.collection.objects.link(ob)
    ob.rotation_euler = (math.radians(90), 0, 0)
    ob.location = (x, -0.2, z)
    ob.data.materials.append(material('txt', color, 0.6))
    return ob


for it in items:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_EEVEE'
    sc.render.resolution_x, sc.render.resolution_y = 1200, 630
    sc.render.film_transparent = False
    sc.view_settings.view_transform = 'Standard'
    if hasattr(sc, 'eevee'):
        sc.eevee.taa_render_samples = 48
    font = bpy.data.fonts.load(FONT)

    world = bpy.data.worlds.new('w')
    sc.world = world
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Color'].default_value = lin(it['color'])
    world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.25

    # fundo na cor do projeto
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 1.5, 0), rotation=(math.radians(90), 0, 0))
    bg = material('bg', it['color'], 0.8)
    pb = bg.node_tree.nodes['Principled BSDF']
    pb.inputs['Emission Color'].default_value = lin(it['color'])
    pb.inputs['Emission Strength'].default_value = 0.75
    bpy.context.object.data.materials.append(bg)

    # ficha
    bpy.ops.import_scene.gltf(filepath=TOKEN)
    parts = list(bpy.context.selected_objects)
    for o in parts:
        for slot in o.material_slots:
            if o.name.startswith('Face'):
                slot.material = material('face', it.get('face', it['ink']), 0.4)
    bpy.ops.object.empty_add(location=(3.7, 0, 0.1))
    pivot = bpy.context.object
    for o in parts:
        o.parent = pivot
    pivot.scale = (8.5, 8.5, 8.5)
    pivot.rotation_euler = (math.radians(90 - 38), math.radians(-22), math.radians(-30))

    # textos
    text(it['name'], 1.25 if len(it['name']) < 9 else 0.95, -5.4, 0.35, it['ink'], font=font)
    text(it['tagline'], 0.36, -5.4, -0.75, it['ink'], width=5.6, font=font)
    text('VITU®', 0.3, -5.4, 2.55, it['ink'], font=font)
    text('eovitu.com.br', 0.22, -5.4, -2.75, it['ink'], font=font)

    # luz e câmera
    bpy.ops.object.light_add(type='AREA', location=(-3, -6, 5))
    key = bpy.context.object
    key.data.energy = 650
    key.data.size = 6
    key.rotation_euler = (math.radians(55), 0, math.radians(-25))
    bpy.ops.object.light_add(type='AREA', location=(6, -4, -2))
    rim = bpy.context.object
    rim.data.energy = 180
    rim.data.size = 4
    rim.rotation_euler = (math.radians(105), 0, math.radians(55))

    bpy.ops.object.camera_add(location=(0, -12, 0), rotation=(math.radians(90), 0, 0))
    cam = bpy.context.object
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = 12.4
    sc.camera = cam

    sc.render.image_settings.file_format = 'JPEG'
    sc.render.image_settings.quality = 86
    sc.render.filepath = os.path.join(OUT, it['slug'] + '.jpg')
    bpy.ops.render.render(write_still=True)
    print('OG', it['slug'])
