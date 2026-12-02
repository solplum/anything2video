#!/usr/bin/env python3
"""Render a matte-clay miniature from a JSON scene in headless Blender.

The optional `plinth` object has `size` [width, depth, height] and `color`.
Each entry in `props` has `type` (box, cylinder, sphere or arch), `size`,
`position` [x, y, base height above plinth], `color`, and optional `name`
and `rotation` (degrees around Z). Colors are sRGB #RRGGBB strings.
Optional `camera` fields: `azimuth`, `elevation`, `f_stop`, `target` [x,y,z],
and `orbit_degrees_per_frame`. `background` sets the studio floor color.
"""
import argparse
import json
import math
from pathlib import Path
import re
import sys
import tempfile

import bmesh
import bpy
from mathutils import Matrix, Vector

UNIT = 0.1  # A 6-unit plinth is a 60 cm tabletop model.


def number(value, label):
    if type(value) not in (int, float) or not math.isfinite(value):
        raise ValueError(f'{label} must be a finite number')
    return value


def vector(value, label, *, positive=False):
    if not isinstance(value, (list, tuple)) or len(value) != 3:
        raise ValueError(f'{label} must contain three numbers')
    values = [number(v, label) for v in value]
    if positive and min(values) <= 0:
        raise ValueError(f'{label} must contain positive dimensions')
    return Vector(values) * UNIT


def material(color, materials):
    if not isinstance(color, str) or not re.fullmatch(r'#[a-fA-F0-9]{6}', color):
        raise ValueError(f'Invalid clay color {color!r}; use #RRGGBB')
    color = color.lower()
    if color in materials:
        return materials[color]
    channels = [int(color[i:i+2], 16) / 255 for i in (1, 3, 5)]
    rgb = [x / 12.92 if x <= .04045 else ((x + .055) / 1.055)**2.4 for x in channels]
    mat = bpy.data.materials.new(f'Clay {color}')
    mat.diffuse_color = (*rgb, 1)
    shader = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    shader.inputs['Base Color'].default_value = mat.diffuse_color
    shader.inputs['Roughness'].default_value = .81
    shader.inputs['Specular IOR Level'].default_value = .27
    grain = mat.node_tree.nodes.new('ShaderNodeTexNoise')
    grain.inputs['Scale'].default_value = 145
    coords = mat.node_tree.nodes.new('ShaderNodeTexCoord')
    mat.node_tree.links.new(coords.outputs['Object'], grain.inputs['Vector'])
    bump = mat.node_tree.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = .18
    bump.inputs['Distance'].default_value = .0007
    factor = next(socket for socket in grain.outputs if socket.identifier == 'Fac')
    mat.node_tree.links.new(factor, bump.inputs['Height'])
    mat.node_tree.links.new(bump.outputs['Normal'], shader.inputs['Normal'])
    materials[color] = mat
    return mat


def arch_mesh(mesh, size):
    w, depth, h = size
    spring = h * .43
    rise = h - spring
    thickness = min(w, h) * .16
    angles = [math.pi * i / 32 for i in range(33)]
    profile = [(w / 2, 0, w / 2 - thickness, 0)]
    profile.extend((w / 2 * math.cos(a), spring + rise * math.sin(a),
                    (w / 2 - thickness) * math.cos(a), spring + (rise - thickness) * math.sin(a)) for a in angles)
    profile.append((-w / 2, 0, -w / 2 + thickness, 0))
    verts = [(x, y, z) for ox, oz, ix, iz in profile for x, y, z in
             ((ox, -depth/2, oz), (ix, -depth/2, iz), (ix, depth/2, iz), (ox, depth/2, oz))]
    faces = [(0, 1, 2, 3)]
    for i in range(0, len(verts) - 4, 4):
        for j in range(4):
            a, b = i + j, i + (j + 1) % 4
            faces.append((a, b, b + 4, a + 4))
    faces.append(tuple(range(len(verts) - 1, len(verts) - 5, -1)))
    mesh.from_pydata(verts, [], faces)


def add_clay(scene, kind, name, size, base, mat, rotation=0):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    try:
        if kind == 'arch':
            arch_mesh(mesh, size)
            bm.from_mesh(mesh)
        else:
            if kind == 'box':
                bmesh.ops.create_cube(bm, size=1)
            elif kind == 'cylinder':
                bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=64,
                                      radius1=.5, radius2=.5, depth=1)
            elif kind == 'sphere':
                bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=32, radius=.5)
            else:
                raise ValueError(f'Unknown diorama prop type {kind!r}')
            bmesh.ops.transform(bm, matrix=Matrix.Diagonal(size), verts=list(bm.verts))
            bmesh.ops.translate(bm, vec=Vector((0, 0, size.z / 2)), verts=list(bm.verts))
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        for face in bm.faces:
            face.smooth = kind == 'sphere' or (kind == 'cylinder' and len(face.verts) == 4)
        bm.to_mesh(mesh)
    finally:
        bm.free()
    mesh.update()
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    obj.location = base
    obj.rotation_euler.z = math.radians(rotation)
    if kind != 'sphere':
        bevel = obj.modifiers.new('Soft clay edges', 'BEVEL')
        bevel.width = min(size) * .09
        bevel.segments = 4
        bevel.harden_normals = True
    return obj


def point_at(obj, target):
    obj.rotation_euler = (target - obj.location).to_track_quat('-Z', 'Y').to_euler()


def area_light(scene, name, position, target, power, width, color):
    light = bpy.data.lights.new(name, 'AREA')
    light.energy = power
    light.size = width
    light.color = color
    obj = bpy.data.objects.new(name, light)
    scene.collection.objects.link(obj)
    obj.location = position
    point_at(obj, target)


def build_scene(spec, frame, width, height):
    if not isinstance(spec, dict):
        raise ValueError('Scene must be a JSON object')
    plinth = spec.get('plinth', {})
    props = spec.get('props', [])
    camera = spec.get('camera', {})
    if not isinstance(plinth, dict) or not isinstance(camera, dict) or not isinstance(props, list):
        raise ValueError('Scene requires plinth and camera objects and a props array when provided')

    scene = bpy.context.scene
    scene.frame_set(frame)
    scene.render.resolution_x, scene.render.resolution_y = width, height
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = 'AgX'
    scene.world = bpy.data.worlds.new('Studio ambient')
    ambient = next(n for n in scene.world.node_tree.nodes if n.type == 'BACKGROUND')
    ambient.inputs['Color'].default_value = (.76, .83, 1, 1)
    ambient.inputs['Strength'].default_value = .22

    materials = {}
    size = vector(plinth.get('size', (6, 4, .36)), 'plinth.size', positive=True)
    base = Vector((0, 0, -size.z))
    subjects = [add_clay(scene, 'box', 'Plinth', size, base, material(plinth.get('color', '#e9cfaa'), materials))]
    for i, prop in enumerate(props, 1):
        if not isinstance(prop, dict):
            raise ValueError(f'props[{i}] must be an object')
        kind = prop.get('type')
        name = prop.get('name', f'Prop {i} ({kind})')
        if not isinstance(name, str) or not name.strip():
            raise ValueError(f'props[{i}].name must be a nonempty string')
        dimensions = vector(prop.get('size', (1, 1, 1)), f'{name}.size', positive=True)
        location = vector(prop.get('position', (0, 0, 0)), f'{name}.position')
        color = material(prop.get('color', '#c58063'), materials)
        rotation = number(prop.get('rotation', 0), f'{name}.rotation')
        subjects.append(add_clay(scene, kind, name, dimensions, location, color, rotation))

    bpy.context.view_layer.update()
    bounds = [obj.matrix_world @ Vector(corner) for obj in subjects for corner in obj.bound_box]
    center = .5 * (Vector(tuple(min(v[i] for v in bounds) for i in range(3)))
                   + Vector(tuple(max(v[i] for v in bounds) for i in range(3))))
    target = vector(camera['target'], 'camera.target') if 'target' in camera else center
    radius = max((v - target).length for v in bounds)
    floor_size = radius * 200
    add_clay(scene, 'box', 'Studio floor', Vector((floor_size, floor_size, .02)),
             base - Vector((0, 0, .02)), material(spec.get('background', '#b9a9a0'), materials))

    azimuth = number(camera.get('azimuth', -54), 'camera.azimuth')
    orbit = number(camera.get('orbit_degrees_per_frame', 0), 'camera.orbit_degrees_per_frame')
    azimuth = math.radians((azimuth + (frame - 1) * orbit) % 360)
    elevation = math.radians(number(camera.get('elevation', 32), 'camera.elevation'))
    f_stop = number(camera.get('f_stop', 4), 'camera.f_stop')
    if not 0 < elevation < math.pi / 2 or not .1 <= f_stop <= 128:
        raise ValueError('camera.elevation must be between 0 and 90 and camera.f_stop in .1..128')
    offset = Vector((math.cos(elevation) * math.cos(azimuth),
                     math.cos(elevation) * math.sin(azimuth), math.sin(elevation)))
    orientation = (-offset).to_track_quat('-Z', 'Y')
    camera_data = bpy.data.cameras.new('85 mm miniature camera')
    camera_data.lens = 85
    camera_data.sensor_fit = 'HORIZONTAL'
    tan_x = camera_data.sensor_width / (2 * camera_data.lens)
    tan_y = tan_x * height / width
    corners = [orientation.inverted() @ (v - target) for v in bounds]
    distance = max(v.z + 1.16 * max(abs(v.x) / tan_x, abs(v.y) / tan_y) for v in corners)
    cam = bpy.data.objects.new('Miniature camera', camera_data)
    scene.collection.objects.link(cam)
    cam.location = target + offset * distance
    cam.rotation_euler = orientation.to_euler()
    scene.camera = cam
    camera_data.clip_start = distance * .02
    camera_data.clip_end = max(distance * 20, floor_size)
    camera_data.dof.use_dof = True
    camera_data.dof.focus_distance = distance
    camera_data.dof.aperture_fstop = f_stop
    camera_data.dof.aperture_blades = 8

    area_light(scene, 'Softbox key', center + radius * Vector((-1.4, -2, 3.1)), center,
               410 * radius**2, 2.7 * radius, (1, .88, .77))
    area_light(scene, 'Softbox fill', center + radius * Vector((2.4, -1, 1.1)), center,
               105 * radius**2, 2.4 * radius, (.82, .9, 1))
    area_light(scene, 'Softbox rim', center + radius * Vector((.4, 2.7, 2.4)), center,
               280 * radius**2, 2.0 * radius, (1, .94, .85))
    return scene


def render(args):
    spec = json.loads(args.scene.read_text(encoding='utf-8'))
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = build_scene(spec, args.frame, args.width, args.height)
    try:
        scene.render.engine = 'CYCLES'
    except TypeError:
        print('[blender_diorama] Cycles is unavailable; using EEVEE', file=sys.stderr)
        scene.render.engine = 'BLENDER_EEVEE'
        scene.eevee.taa_render_samples = args.samples
    else:
        scene.cycles.device = 'CPU'
        scene.cycles.samples = args.samples
        scene.cycles.seed = 42
        scene.cycles.use_animated_seed = False
        scene.cycles.use_adaptive_sampling = False
        scene.cycles.use_denoising = True

    scene.render.image_settings.media_type = 'IMAGE'
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'
    args.out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=args.out.parent) as directory:
        png = Path(directory) / 'render.png'
        scene.render.filepath = str(png.resolve())
        if bpy.ops.render.render(write_still=True) != {'FINISHED'} or not png.is_file() or not png.stat().st_size:
            raise RuntimeError('Blender did not produce a PNG')
        png.replace(args.out)


def main(argv):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--scene', required=True, type=Path)
    parser.add_argument('--out', required=True, type=Path)
    parser.add_argument('--frame', type=int, default=1)
    parser.add_argument('--width', type=int, default=1920)
    parser.add_argument('--height', type=int, default=1080)
    parser.add_argument('--samples', type=int, default=24)
    args = parser.parse_args(argv)
    if min(args.frame, args.width, args.height, args.samples) < 1:
        parser.error('frame, width, height and samples must be positive integers')
    if args.out.suffix.lower() != '.png' or args.out.resolve() == args.scene.resolve():
        parser.error('out must be a PNG path distinct from scene')
    if not bpy.app.background:
        parser.error('Run this renderer in blender --background')
    try:
        render(args)
    except (OSError, ValueError, RuntimeError) as exc:
        raise SystemExit(f'[blender_diorama] {exc}') from None


if __name__ == '__main__':
    main(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
