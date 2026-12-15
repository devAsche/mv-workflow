import math
import os
import sys
import bpy

# Blender 5.2: Render Kingslayer-style 3D Crimson/Black Checkerboard Hall + Pillars
# Also outputs a high-contrast 3D casino/hall plate for both benchmark and MV use.

out_dir = r"c:\Users\user\Videos\MV制作\脳内777_ag\public\assets\bg_hall_3d"
os.makedirs(out_dir, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# Render engine: EEVEE for fast crisp rendering
scene.render.engine = "BLENDER_EEVEE"
scene.render.resolution_x = 1280
scene.render.resolution_y = 720
scene.render.resolution_percentage = 100
scene.render.fps = 24
scene.frame_start = 1
scene.frame_end = 48  # 2 seconds loop/push-in
scene.render.image_settings.file_format = "PNG"

# World: pitch black with subtle dark red fog feel
world = bpy.data.worlds.new("CrimsonWorld")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
bg.inputs[0].default_value = (0.015, 0.0, 0.002, 1.0)
bg.inputs[1].default_value = 1.0

# Helper: Checkerboard floor material (Crimson #C80015 & Pitch Black #050507)
mat_floor = bpy.data.materials.new("CheckerFloor")
mat_floor.use_nodes = True
nt = mat_floor.node_tree
nt.nodes.clear()
out_n = nt.nodes.new("ShaderNodeOutputMaterial")
bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
bsdf.inputs["Roughness"].default_value = 0.22
bsdf.inputs["Specular IOR Level"].default_value = 0.7

tex_coord = nt.nodes.new("ShaderNodeTexCoord")
checker = nt.nodes.new("ShaderNodeTexChecker")
checker.inputs["Scale"].default_value = 26.0
checker.inputs["Color1"].default_value = (0.85, 0.01, 0.04, 1.0)
checker.inputs["Color2"].default_value = (0.01, 0.01, 0.015, 1.0)

# Subtle emission on red tiles so it glows like Kingslayer 0:01
emit = nt.nodes.new("ShaderNodeEmission")
emit.inputs["Strength"].default_value = 0.55

mix_sh = nt.nodes.new("ShaderNodeMixShader")
mix_sh.inputs["Fac"].default_value = 0.35

nt.links.new(tex_coord.outputs["Object"], checker.inputs["Vector"])
nt.links.new(checker.outputs["Color"], bsdf.inputs["Base Color"])
nt.links.new(checker.outputs["Color"], emit.inputs["Color"])
nt.links.new(bsdf.outputs["BSDF"], mix_sh.inputs[1])
nt.links.new(emit.outputs["Emission"], mix_sh.inputs[2])
nt.links.new(mix_sh.outputs["Shader"], out_n.inputs["Surface"])

# Floor plane
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 20, 0))
floor = bpy.context.active_object
floor.name = "CheckerFloor"
floor.data.materials.append(mat_floor)

# Pillar material (Dark crimson fluted stone with dramatic rim specular)
mat_pillar = bpy.data.materials.new("CrimsonPillar")
mat_pillar.use_nodes = True
pnt = mat_pillar.node_tree
pbsdf = pnt.nodes.get("Principled BSDF")
pbsdf.inputs["Base Color"].default_value = (0.38, 0.01, 0.03, 1.0)
pbsdf.inputs["Roughness"].default_value = 0.35
pbsdf.inputs["Metallic"].default_value = 0.25

# Add rows of temple/casino pillars on left and right
for side in (-1, 1):
    for i in range(7):
        y = 3.0 + i * 5.2
        x = side * 4.6
        bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.72, depth=12.0, location=(x, y, 6.0))
        cyl = bpy.context.active_object
        cyl.data.materials.append(mat_pillar)
        # Base pedestal
        bpy.ops.mesh.primitive_cube_add(size=1.8, location=(x, y, 0.45))
        base = bpy.context.active_object
        base.scale = (1.0, 1.0, 0.5)
        base.data.materials.append(mat_pillar)

# Glowing red archway / slot-frame monolith in the far back
mat_arch = bpy.data.materials.new("CrimsonGlow")
mat_arch.use_nodes = True
ant = mat_arch.node_tree
ant.nodes.clear()
aout = ant.nodes.new("ShaderNodeOutputMaterial")
aem = ant.nodes.new("ShaderNodeEmission")
aem.inputs["Color"].default_value = (1.0, 0.03, 0.08, 1.0)
aem.inputs["Strength"].default_value = 5.0
ant.links.new(aem.outputs["Emission"], aout.inputs["Surface"])

# Back steps / throne dais
for s in range(4):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 32.0 + s * 1.1, 0.25 + s * 0.45))
    step = bpy.context.active_object
    step.scale = (8.5 - s * 0.8, 1.4, 0.45)
    step.data.materials.append(mat_pillar)

# Back glowing gate frame
for sx in (-3.6, 3.6):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(sx, 36.0, 5.5))
    bar = bpy.context.active_object
    bar.scale = (0.25, 0.25, 11.0)
    bar.data.materials.append(mat_arch)
bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 36.0, 10.8))
top_bar = bpy.context.active_object
top_bar.scale = (7.5, 0.25, 0.3)
top_bar.data.materials.append(mat_arch)

# Lighting: High-contrast crimson point/area lights down the corridor
for i in range(4):
    bpy.ops.object.light_add(type="POINT", location=(0, 4.0 + i * 9.0, 5.5))
    lt = bpy.context.active_object
    lt.data.energy = 1400.0
    lt.data.color = (1.0, 0.06, 0.12)
    lt.data.shadow_soft_size = 1.2

# Rim lights behind pillars
for side in (-1, 1):
    bpy.ops.object.light_add(type="AREA", location=(side * 7.5, 14.0, 4.0))
    lt = bpy.context.active_object
    lt.data.energy = 2200.0
    lt.data.color = (1.0, 0.04, 0.1)
    lt.rotation_euler = (0, side * math.radians(80), 0)

# Camera: low-angle dramatic push-in along the checkerboard floor
bpy.ops.object.camera_add(location=(0, -3.5, 1.9), rotation=(math.radians(84), 0, 0))
cam = bpy.context.active_object
cam.data.lens = 24.0
scene.camera = cam

# Animate fast camera push-in (frame 1 -> 48)
cam.location = (0, -3.5, 1.95)
cam.keyframe_insert(data_path="location", frame=1)
cam.location = (0, 6.9, 1.85)
cam.keyframe_insert(data_path="location", frame=48)

# Render key test frame (frame 1) first if --still passed, else full 48 frames
still_only = "--still" in sys.argv
if still_only:
    scene.frame_set(12)
    scene.render.filepath = os.path.join(out_dir, "hall_test_still.png")
    bpy.ops.render.render(write_still=True)
    print("Rendered still:", scene.render.filepath)
else:
    scene.render.filepath = os.path.join(out_dir, "frame_")
    bpy.ops.render.render(animation=True)
    print("Rendered animation to:", out_dir)
