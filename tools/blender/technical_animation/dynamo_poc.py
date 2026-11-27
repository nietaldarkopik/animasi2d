"""
Technical Animation POC — Bicycle Dynamo
Blender 5.2+ | Procedural geometry | No external video/image generator

Run:
  blender -b -P tools/blender/technical_animation/dynamo_poc.py -- --output tools/blender/output/dynamo_poc --render

Without --render, the script only builds and saves the .blend file.
"""
import argparse
import math
import os
import sys

import bpy
from mathutils import Vector

FPS = 24
DURATION = 8
FRAME_END = FPS * DURATION


def args_after_separator():
    argv = sys.argv
    argv = argv[argv.index("--") + 1:] if "--" in argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", default="tools/blender/output/dynamo_poc")
    parser.add_argument("--render", action="store_true")
    parser.add_argument("--resolution", type=int, default=720,
                        help="Portrait render width; height is width * 16/9")
    return parser.parse_args(argv)


def material(name, color, metallic=0.0, roughness=0.4, emission=None, strength=0.0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission:
        socket = bsdf.inputs.get("Emission Color") or bsdf.inputs.get("Emission")
        if socket:
            socket.default_value = (*emission, 1)
        power = bsdf.inputs.get("Emission Strength")
        if power:
            power.default_value = strength
    return mat


def assign(obj, mat):
    if mat:
        obj.data.materials.append(mat)
    return obj


def cylinder_between(name, start, end, radius, mat, vertices=24):
    a, b = Vector(start), Vector(end)
    delta = b - a
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=vertices, radius=radius, depth=delta.length,
        location=(a + b) / 2
    )
    obj = bpy.context.object
    obj.name = name
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = delta.to_track_quat("Z", "Y")
    return assign(obj, mat)


def add_text(name, body, location, size, mat, camera):
    bpy.ops.object.text_add(location=location)
    obj = bpy.context.object
    obj.name = name
    obj.data.body = body
    obj.data.size = size
    obj.data.extrude = 0.001
    obj.data.align_x = "CENTER"
    obj.rotation_euler = (camera.location - obj.location).to_track_quat("-Z", "Y").to_euler()
    return assign(obj, mat)


def build_scene(output_dir, render, resolution):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE_NEXT"
    scene.render.resolution_x = resolution
    scene.render.resolution_y = int(resolution * 16 / 9)
    scene.render.resolution_percentage = 100
    scene.render.fps = FPS
    scene.frame_start = 1
    scene.frame_end = FRAME_END
    scene.render.image_settings.file_format = "PNG"
    scene.render.film_transparent = False

    # Palette: dark studio, cool steel, copper winding, electric cyan.
    tire = material("Rubber | graphite", (0.025, 0.035, 0.05), roughness=0.82)
    steel = material("Steel | brushed", (0.34, 0.43, 0.52), metallic=0.82, roughness=0.26)
    dark = material("Housing | midnight", (0.025, 0.07, 0.11), metallic=0.65)
    copper = material("Copper winding", (0.85, 0.29, 0.075), metallic=0.72, roughness=0.3)
    cyan = material("Electric cyan", (0.02, 0.48, 0.72), metallic=0.25,
                    emission=(0.02, 0.55, 1.0), strength=1.8)
    lamp_mat = material("Lamp lens | glow", (0.5, 0.85, 1.0), roughness=0.18,
                        emission=(0.12, 0.65, 1.0), strength=0.0)
    white = material("Typography", (0.82, 0.91, 1.0), emission=(0.35, 0.65, 1.0), strength=0.4)

    # Ground and studio.
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, 0))
    ground = bpy.context.object
    ground.name = "STUDIO | floor"
    assign(ground, material("Floor", (0.012, 0.022, 0.035), roughness=0.9))

    # Bicycle wheel: local origin is the axle, so the whole assembly spins cleanly.
    wheel = bpy.data.objects.new("ANIM | bicycle wheel", None)
    scene.collection.objects.link(wheel)
    wheel.location = (0, 0, 2.05)

    bpy.ops.mesh.primitive_torus_add(major_radius=0.94, minor_radius=0.055,
                                    major_segments=96, minor_segments=16)
    obj = bpy.context.object
    obj.name = "Wheel | rubber tire"
    assign(obj, tire)
    obj.parent = wheel

    bpy.ops.mesh.primitive_torus_add(major_radius=0.82, minor_radius=0.018,
                                    major_segments=96, minor_segments=8)
    obj = bpy.context.object
    obj.name = "Wheel | metal rim"
    assign(obj, steel)
    obj.parent = wheel

    # Spokes and hub are constructed in wheel-local coordinates.
    for i in range(24):
        angle = (2 * math.pi * i) / 24
        x, z = math.sin(angle), math.cos(angle)
        cylinder_between("Wheel | spoke %02d" % i, (0.08*x, 0, 0.08*z),
                         (0.82*x, 0, 0.82*z), 0.008, steel, 8).parent = wheel

    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.105, depth=0.22,
                                        rotation=(math.pi/2, 0, 0))
    hub = bpy.context.object
    hub.name = "Wheel | axle hub"
    assign(hub, steel)
    hub.parent = wheel

    # Dynamo contact roller touches the tire at its right edge.
    roller_center = (0.98, -0.02, 2.05)
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.115, depth=0.19,
                                        location=roller_center,
                                        rotation=(math.pi/2, 0, 0))
    roller = bpy.context.object
    roller.name = "DYNAMO | contact roller"
    assign(roller, steel)

    # Dynamo housing, cutaway-style coil and internal rotating magnet.
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16,
                                        radius=0.28, location=(1.28, 0, 1.78))
    housing = bpy.context.object
    housing.name = "DYNAMO | cutaway housing"
    housing.scale = (0.72, 0.62, 1.0)
    assign(housing, dark)

    bpy.ops.mesh.primitive_torus_add(major_radius=0.19, minor_radius=0.035,
                                    major_segments=48, minor_segments=12,
                                    location=(1.28, -0.18, 1.78),
                                    rotation=(math.pi/2, 0, 0))
    coil = bpy.context.object
    coil.name = "DYNAMO | copper stator coil"
    assign(coil, copper)

    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.095, depth=0.27,
                                        location=(1.28, -0.02, 1.78),
                                        rotation=(math.pi/2, 0, 0))
    magnet = bpy.context.object
    magnet.name = "ANIM | rotating magnet"
    assign(magnet, cyan)

    # Lamp and visible electrical cable.
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16,
                                        radius=0.23, location=(2.18, 0, 2.1))
    lamp = bpy.context.object
    lamp.name = "LAMP | lens"
    assign(lamp, lamp_mat)
    cylinder_between("Cable | dynamo to lamp", (1.42, 0.08, 1.85),
                      (2.08, 0.08, 2.03), 0.018, cyan, 12)

    # Camera and lighting.
    bpy.ops.object.camera_add(location=(3.4, -7.8, 3.5))
    camera = bpy.context.object
    camera.name = "CAM | technical hero"
    target = Vector((0.7, 0, 1.65))
    camera.rotation_euler = (target - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera.data.lens = 52
    scene.camera = camera

    def area_light(name, location, energy, color, size, target_point):
        bpy.ops.object.light_add(type="AREA", location=location)
        light = bpy.context.object
        light.name = name
        light.data.energy = energy
        light.data.color = color
        light.data.shape = "DISK"
        light.data.size = size
        light.rotation_euler = (Vector(target_point) - light.location).to_track_quat("-Z", "Y").to_euler()

    area_light("LIGHT | key", (1.5, -4.5, 6), 850, (0.55, 0.78, 1.0), 5, (0, 0, 1.5))
    area_light("LIGHT | rim", (-3, 2, 4), 1100, (0.08, 0.45, 1.0), 3, (0, 0, 1.7))
    area_light("LIGHT | warm fill", (4, 1, 3), 500, (1.0, 0.38, 0.12), 2, (1, 0, 1.7))

    # Camera-facing title cards are placed in the scene as readable 3D typography.
    add_text("TITLE", "HOW A BICYCLE DYNAMO WORKS", (0.45, -0.15, 3.45), 0.16, white, camera)
    add_text("LABEL | roller", "CONTACT ROLLER", (1.48, -0.38, 2.65), 0.085, white, camera)
    add_text("LABEL | coil", "COPPER COIL", (1.75, -0.4, 1.45), 0.085, white, camera)
    add_text("LABEL | lamp", "ELECTRIC LIGHT", (2.45, -0.25, 2.55), 0.085, white, camera)

    # Keyframes: wheel drives roller and magnet; lamp emission follows rotation.
    wheel.rotation_mode = "XYZ"
    for frame, angle in ((1, 0), (FRAME_END, math.tau * 2.4)):
        wheel.rotation_euler[1] = angle
        wheel.keyframe_insert(data_path="rotation_euler", frame=frame)

    roller.rotation_mode = "XYZ"
    magnet.rotation_mode = "XYZ"
    for frame, angle in ((1, 0), (FRAME_END, -math.tau * 2.4)):
        roller.rotation_euler[1] = angle
        roller.keyframe_insert(data_path="rotation_euler", frame=frame)
        magnet.rotation_euler[1] = angle * 3.0
        magnet.keyframe_insert(data_path="rotation_euler", frame=frame)

    # Smooth constant-speed motion.
    for obj in (wheel, roller, magnet):
        if obj.animation_data and obj.animation_data.action:
            for fc in obj.animation_data.action.fcurves:
                for key in fc.keyframe_points:
                    key.interpolation = "LINEAR"

    emission = lamp_mat.node_tree.nodes.get("Principled BSDF").inputs.get("Emission Strength")
    if emission:
        for frame, value in ((1, 0.0), (12, 0.2), (24, 1.8), (FRAME_END, 1.8)):
            emission.default_value = value
            emission.keyframe_insert(data_path="default_value", frame=frame)

    # World and render look.
    world = bpy.data.worlds.new("World | deep blue") if not bpy.data.worlds else bpy.data.worlds[0]
    scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.008, 0.018, 0.035, 1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.35
    scene.view_settings.view_transform = "AgX"
    scene.render.image_settings.color_mode = "RGB"

    os.makedirs(output_dir, exist_ok=True)
    blend_path = os.path.join(output_dir, "bicycle_dynamo_poc.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    print("[DynamoPOC] Saved:", blend_path)

    if render:
        scene.render.image_settings.file_format = "FFMPEG"
        scene.render.ffmpeg.format = "MPEG4"
        scene.render.ffmpeg.codec = "H264"
        scene.render.ffmpeg.constant_rate_factor = "MEDIUM"
        scene.render.filepath = os.path.join(output_dir, "bicycle_dynamo_poc")
        bpy.ops.render.render(animation=True)
        print("[DynamoPOC] Render complete:", scene.render.filepath + ".mp4")


if __name__ == "__main__":
    options = args_after_separator()
    build_scene(os.path.abspath(options.output), options.render, options.resolution)
