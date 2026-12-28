"""Optional studio setup for Blender 4+ from the project root.
blender --factory-startup --background --python-exit-code 1 --python blender/build.py
Needs Node 18+ and network access to the site's pinned Three.js distribution.
Creates a new file beside this script and never replaces an existing one.
"""
import json
import math
from pathlib import Path
import subprocess
import bpy
from mathutils import Vector

folder = Path(__file__).resolve().parent
out = folder / "Battleworld.blend"
if out.exists():
    raise FileExistsError(out)
parts = json.loads(subprocess.check_output(["node", str(folder / "meshes.cjs")]))
scene = bpy.data.scenes.new("Battleworld")
bpy.context.window.scene = scene
scene.world = bpy.data.worlds.new("Night")
scene.world.color = (0.004, 0.009, 0.016)
scene.render.engine = "CYCLES"
scene.cycles.samples = 64
scene.render.resolution_x, scene.render.resolution_y = 1920, 1080
scene.render.resolution_percentage = 100
scene.frame_end = 180

def add(name, data, xyz):
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.location = xyz
    return obj

roots = {}
for key, part in parts.items():
    name = part["name"]
    if name not in roots:
        a = (len(roots) - 1) * math.pi / 4
        loc = (0, 0, 0) if name == "Doom" else (6*math.sin(a), 5-5*math.cos(a), -3)
        roots[name] = add(name, None, loc)
    mesh = bpy.data.meshes.new(key)
    mesh.from_pydata(part["vertices"], [], part["faces"])
    mesh.validate()
    mesh.update()
    obj = add(key, mesh, (0, 0, 0))
    obj.parent = roots[name]
    if part["smooth"]:
        for face in mesh.polygons:
            face.use_smooth = True
    if ".BoxGeometry" in key:
        bevel = obj.modifiers.new("Edge highlights", "BEVEL")
        bevel.width, bevel.segments = .008, 3
    mat = bpy.data.materials.new(key)
    mat.use_nodes = True
    color = (*part["color"], 1.0)
    mat.diffuse_color = color
    shader = mat.node_tree.nodes.get("Principled BSDF").inputs
    shader["Base Color"].default_value = color
    shader["Metallic"].default_value = part["metal"]
    shader["Roughness"].default_value = part["rough"]
    if part["glow"]:
        shader["Emission Color"].default_value = color
        shader["Emission Strength"].default_value = 3
    mesh.materials.append(mat)

for i, root in enumerate(roots.values()):
    for frame in (1, 46, 91, 136, 181):
        root.rotation_euler.z = math.sin((frame-1)*math.pi/90 + i)*.27
        root.keyframe_insert(data_path="rotation_euler", frame=frame)
for name, pos, rgb, power in [
        ("Softbox", (4,-6,7), (1,.91,.77), 1550),
        ("Rim", (-4,4,5), (.28,.59,1), 2000),
        ("Verdant", (-3,-3,-1), (.06,1,.37), 430)]:
    light = bpy.data.lights.new(name, "AREA")
    light.color, light.energy, light.size = rgb, power, 5
    lamp = add(name, light, pos)
    lamp.rotation_euler = (-lamp.location).to_track_quat("-Z", "Y").to_euler()
cam = add("Journey", bpy.data.cameras.new("Journey"), (0,-10,1))
scene.camera = cam
for frame, pos, target in [(1,(0,-10,1),(0,0,.75)),(180,(8,-19,11),(0,4,-1))]:
    cam.location = pos
    cam.rotation_euler = (Vector(target)-cam.location).to_track_quat("-Z","Y").to_euler()
    cam.keyframe_insert(data_path="location", frame=frame)
    cam.keyframe_insert(data_path="rotation_euler", frame=frame)
scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(out))
