import bpy, bmesh, math, os, sys, random
from mathutils import Euler, Matrix, Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def get_arg(flag, default=None):
    if flag in argv:
        i = argv.index(flag)
        if i + 1 < len(argv):
            return argv[i + 1]
    return default

outdir = get_arg("--outdir", ".")
mode = get_arg("--mode", "full")  # "test" or "full"
fps = 30
total_frames = 1057  # 47.98s -> 83.20s (35.22s)
t0_song = 47.98
bpm = 130.43
beat_sec = 60.0 / bpm

random.seed(20261204)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'BLENDER_EEVEE'
scene.render.resolution_x = 1920
scene.render.resolution_y = 1080
scene.render.resolution_percentage = 100
scene.render.fps = fps
scene.frame_start = 1
scene.frame_end = total_frames

ee = scene.eevee
if hasattr(ee, 'taa_render_samples'):
    ee.taa_render_samples = 16
if hasattr(ee, 'use_raytracing'):
    ee.use_raytracing = True
if hasattr(ee, 'use_shadows'):
    ee.use_shadows = True

try:
    scene.view_settings.view_transform = 'AgX'
except Exception:
    pass
scene.view_settings.exposure = 0.25

# World
world = bpy.data.worlds.new("NeonWorld")
scene.world = world
wn = world.node_tree.nodes
wl = world.node_tree.links
wn.clear()
w_out = wn.new("ShaderNodeOutputWorld")
w_bg = wn.new("ShaderNodeBackground")
w_bg.inputs['Color'].default_value = (0.007, 0.004, 0.020, 1.0)
w_bg.inputs['Strength'].default_value = 0.55
wl.new(w_bg.outputs['Background'], w_out.inputs['Surface'])

def make_emissive_mat(name, color_rgba, strength=18.0):
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs['Color'].default_value = color_rgba
    em.inputs['Strength'].default_value = strength
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    return m, em

mat_magenta, em_magenta = make_emissive_mat("NeonMagenta", (1.0, 0.02, 0.56, 1.0), 22.0)
mat_cyan, em_cyan       = make_emissive_mat("NeonCyan",    (0.0, 0.85, 1.0, 1.0),  20.0)
mat_white, em_white     = make_emissive_mat("NeonWhite",   (0.95, 0.97, 1.0, 1.0), 15.0)
mat_violet, em_violet   = make_emissive_mat("NeonViolet",  (0.55, 0.08, 1.0, 1.0), 10.0)

# Wet asphalt road
mat_road = bpy.data.materials.new("WetAsphalt")
nt = mat_road.node_tree
nt.nodes.clear()
r_out = nt.nodes.new("ShaderNodeOutputMaterial")
r_bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
r_bsdf.inputs['Base Color'].default_value = (0.010, 0.010, 0.018, 1.0)
r_bsdf.inputs['Metallic'].default_value = 0.18
if 'Coat Weight' in r_bsdf.inputs:
    r_bsdf.inputs['Coat Weight'].default_value = 0.92
    r_bsdf.inputs['Coat Roughness'].default_value = 0.03

tc = nt.nodes.new("ShaderNodeTexCoord")
mp = nt.nodes.new("ShaderNodeMapping")
mp.inputs['Scale'].default_value = (0.35, 0.16, 1.0)
noise_puddle = nt.nodes.new("ShaderNodeTexNoise")
noise_puddle.inputs['Scale'].default_value = 2.4
noise_puddle.inputs['Detail'].default_value = 6.0
noise_puddle.inputs['Roughness'].default_value = 0.55
ramp_r = nt.nodes.new("ShaderNodeValToRGB")
ramp_r.color_ramp.elements[0].position = 0.40
ramp_r.color_ramp.elements[0].color = (0.015, 0.015, 0.015, 1.0)
ramp_r.color_ramp.elements[1].position = 0.68
ramp_r.color_ramp.elements[1].color = (0.34, 0.34, 0.34, 1.0)

noise_fine = nt.nodes.new("ShaderNodeTexNoise")
noise_fine.inputs['Scale'].default_value = 50.0
noise_fine.inputs['Detail'].default_value = 8.0
bump = nt.nodes.new("ShaderNodeBump")
bump.inputs['Strength'].default_value = 0.07
bump.inputs['Distance'].default_value = 0.02

nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
nt.links.new(mp.outputs['Vector'], noise_puddle.inputs['Vector'])
nt.links.new(noise_puddle.outputs['Fac'], ramp_r.inputs['Fac'])
nt.links.new(ramp_r.outputs['Color'], r_bsdf.inputs['Roughness'])
nt.links.new(mp.outputs['Vector'], noise_fine.inputs['Vector'])
nt.links.new(noise_fine.outputs['Fac'], bump.inputs['Height'])
nt.links.new(bump.outputs['Normal'], r_bsdf.inputs['Normal'])
nt.links.new(r_bsdf.outputs['BSDF'], r_out.inputs['Surface'])

mat_bldg = bpy.data.materials.new("CyberBuilding")
bsdf = mat_bldg.node_tree.nodes.get("Principled BSDF")
bsdf.inputs['Base Color'].default_value = (0.014, 0.015, 0.030, 1.0)
bsdf.inputs['Metallic'].default_value = 0.60
bsdf.inputs['Roughness'].default_value = 0.28

mat_metal = bpy.data.materials.new("DarkMetal")
mbsdf = mat_metal.node_tree.nodes.get("Principled BSDF")
mbsdf.inputs['Base Color'].default_value = (0.025, 0.026, 0.045, 1.0)
mbsdf.inputs['Metallic'].default_value = 0.85
mbsdf.inputs['Roughness'].default_value = 0.20

# Fast bmesh batch builder (7 meshes total -> <0.1s build time!)
bms = {k: bmesh.new() for k in ("road", "bldg", "metal", "mag", "cyn", "wht", "vio")}
mats = {"road": mat_road, "bldg": mat_bldg, "metal": mat_metal, "mag": mat_magenta, "cyn": mat_cyan, "wht": mat_white, "vio": mat_violet}

def add_bm_box(key, loc, scale, rot=(0.0, 0.0, 0.0)):
    m_rot = Euler(rot, 'XYZ').to_matrix().to_4x4()
    m_scl = Matrix.Diagonal((scale[0], scale[1], scale[2], 1.0))
    m_tr  = Matrix.Translation(Vector(loc))
    bmesh.ops.create_cube(bms[key], size=1.0, matrix=m_tr @ m_rot @ m_scl)

ROAD_LEN = 960.0
add_bm_box("road", (0.0, ROAD_LEN * 0.5 - 20.0, -0.05), (18.0, ROAD_LEN, 0.1))

# Sleek thin floor curb rails (refined, no thick white blowout)
add_bm_box("mag", (-5.5, ROAD_LEN * 0.5 - 20.0, 0.05), (0.055, ROAD_LEN, 0.055))
add_bm_box("cyn", ( 5.5, ROAD_LEN * 0.5 - 20.0, 0.05), (0.055, ROAD_LEN, 0.055))
add_bm_box("cyn", (-2.9, ROAD_LEN * 0.5 - 20.0, 0.015), (0.025, ROAD_LEN, 0.02))
add_bm_box("mag", ( 2.9, ROAD_LEN * 0.5 - 20.0, 0.015), (0.025, ROAD_LEN, 0.02))

for i in range(114):
    y = i * 8.0
    for side in (-1, 1):
        bw = random.uniform(4.6, 8.2)
        bd = random.uniform(5.8, 7.6)
        bh = random.uniform(15.0, 38.0)
        bx = side * (6.2 + bw * 0.5 + random.uniform(0.0, 1.0))
        add_bm_box("bldg", (bx, y, bh * 0.5), (bw, bd, bh))

        # Fine architectural window dot/slit grid on alley-facing wall
        face_x = side * 6.14
        for row in range(4):
            wz = 2.6 + row * 3.1 + random.uniform(-0.2, 0.2)
            for col in range(3):
                if random.random() < 0.55:
                    wy = y - 2.2 + col * 2.1
                    wk = "vio" if random.random() < 0.55 else ("cyn" if side > 0 else "mag")
                    add_bm_box(wk, (face_x, wy, wz), (0.05, random.uniform(0.6, 1.5), 0.14))

        # Tall sleek vertical neon tube
        if i % 2 == 0:
            nk = "mag" if ((i + (1 if side > 0 else 0)) % 2 == 0) else "cyn"
            nh = random.uniform(7.0, 19.0)
            nz = random.uniform(4.0, 12.0)
            add_bm_box(nk, (side * 5.95, y - 1.5, nz), (0.09, 0.09, nh))

        # Protruding signboard frame
        if i % 3 == (0 if side == -1 else 1):
            sign_z = random.uniform(4.2, 12.2)
            sign_h = random.uniform(2.6, 5.4)
            sign_w = random.uniform(1.6, 2.7)
            sx = side * (5.6 - sign_w * 0.45)
            add_bm_box("metal", (sx, y + 1.2, sign_z), (sign_w, 0.14, sign_h))
            sk = "mag" if (i % 2 == 0) else "cyn"
            add_bm_box(sk, (sx, y + 1.12, sign_z + sign_h * 0.5), (sign_w + 0.08, 0.07, 0.07))
            add_bm_box(sk, (sx, y + 1.12, sign_z - sign_h * 0.5), (sign_w + 0.08, 0.07, 0.07))
            add_bm_box("wht", (sx - side * sign_w * 0.5, y + 1.12, sign_z), (0.07, 0.07, sign_h))

    # Overhead cyber arch gates
    if i % 2 == 0:
        gy = y + 4.0
        gk = "mag" if (i % 4 == 0) else "cyn"
        ga = "cyn" if (i % 4 == 0) else "mag"
        arch_z = 8.8 + (1.5 if (i % 4 == 0) else 0.0)
        add_bm_box(gk, (0.0, gy, arch_z), (11.2, 0.09, 0.09))
        add_bm_box(gk, (-5.5, gy, arch_z * 0.5), (0.09, 0.09, arch_z))
        add_bm_box(gk, ( 5.5, gy, arch_z * 0.5), (0.09, 0.09, arch_z))
        if i % 4 == 0:
            add_bm_box(ga, (-3.4, gy + 2.0, 6.8), (0.07, 0.07, 3.8), rot=(0.0, 0.55, 0.0))
            add_bm_box(ga, ( 3.4, gy + 2.0, 6.8), (0.07, 0.07, 3.8), rot=(0.0, -0.55, 0.0))
        add_bm_box(ga, (0.0, gy, 0.012), (9.8, 0.05, 0.015))

for k, bm in bms.items():
    mesh = bpy.data.meshes.new(f"Mesh_{k}")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(f"Obj_{k}", mesh)
    obj.data.materials.append(mats[k])
    scene.collection.objects.link(obj)

# Camera
cam_data = bpy.data.cameras.new("MainCam")
cam_data.lens = 16.0
cam_data.clip_start = 0.1
cam_data.clip_end = 420.0
cam_obj = bpy.data.objects.new("MainCam", cam_data)
scene.collection.objects.link(cam_obj)
scene.camera = cam_obj

# Distant Focal Anchor (Hero Rings + Floating Cyber Diamond)
anchor = bpy.data.objects.new("FocalAnchor", None)
scene.collection.objects.link(anchor)

bpy.ops.mesh.primitive_torus_add(major_radius=6.8, minor_radius=0.11, major_segments=64, minor_segments=12, location=(0, 68, 8.2), rotation=(math.radians(90), 0, 0))
ring1 = bpy.context.active_object
ring1.name = "HeroRing_Outer"
ring1.data.materials.append(mat_magenta)
ring1.parent = anchor

bpy.ops.mesh.primitive_torus_add(major_radius=4.6, minor_radius=0.08, major_segments=64, minor_segments=12, location=(0, 62, 8.2), rotation=(math.radians(90), 0, 0))
ring2 = bpy.context.active_object
ring2.name = "HeroRing_Inner"
ring2.data.materials.append(mat_cyan)
ring2.parent = anchor

def add_follow_light(name, loc, color, energy, size=4.0):
    ld = bpy.data.lights.new(name, type='AREA')
    ld.color = color
    ld.energy = energy
    ld.size = size
    lo = bpy.data.objects.new(name, ld)
    lo.location = loc
    lo.rotation_euler = (math.radians(75), 0, 0)
    scene.collection.objects.link(lo)
    lo.parent = anchor
    return lo, ld

add_follow_light("FillMag", (-3.5, 16.0, 5.5), (1.0, 0.05, 0.6), 950.0, 5.0)
add_follow_light("FillCyn", ( 3.5, 22.0, 5.5), (0.0, 0.85, 1.0), 900.0, 5.0)
add_follow_light("FarGlow", ( 0.0, 55.0, 9.0), (0.65, 0.15, 1.0), 2200.0, 12.0)

# Beat-synced Animation
y_pos = 10.0
for f in range(1, total_frames + 1):
    t = t0_song + (f - 1) / fps
    beat_pos = (t - 51.64) / beat_sec
    beat_frac = beat_pos - math.floor(beat_pos)
    kick = math.exp(-beat_frac * 6.5)

    if t < 51.20:
        prog = max(0.0, (t - 47.98) / (51.20 - 47.98))
        speed = 5.0 + 10.0 * (prog ** 2)
        roll = math.sin(t * 2.5) * 2.0
        cam_z = 1.15 + 0.35 * prog
        pitch = 93.0 + 4.0 * prog
        lens = 16.0 - 1.5 * prog
        mag_s = 10.0 + 14.0 * prog + 6.0 * kick
        cyn_s = 8.0 + 10.0 * prog
    elif t < 51.64:
        speed = 1.5; roll = 0.0; cam_z = 1.45; pitch = 96.0; lens = 14.5
        mag_s = 2.0; cyn_s = 1.5
    elif t < 60.78:
        bar = (t - 51.64) / (beat_sec * 4.0)
        speed = 16.5 + 3.0 * kick
        roll = math.sin(bar * math.pi) * 8.5
        cam_z = 1.35 + math.sin(t * 1.8) * 0.22
        pitch = 95.5 + math.sin(bar * math.pi * 0.5) * 3.0
        lens = 16.0 - 1.2 * kick
        mag_s = 22.0 + 24.0 * kick
        cyn_s = 12.0 + 10.0 * kick
    elif t < 68.10:
        bar = (t - 60.78) / (beat_sec * 4.0)
        speed = 19.0 + 4.0 * kick
        roll = -math.sin(bar * math.pi) * 11.0
        cam_z = 1.75 + 0.65 * math.sin(bar * math.pi * 0.5)
        pitch = 97.5 + 3.5 * math.sin(bar * math.pi * 0.5)
        lens = 15.2 - 1.4 * kick
        mag_s = 13.0 + 12.0 * kick
        cyn_s = 24.0 + 26.0 * kick
    else:
        bar = (t - 68.10) / (beat_sec * 4.0)
        beat_idx = int(math.floor((t - 68.10) / beat_sec))
        stutter = 1.0 if (78.75 <= t <= 80.55) else 0.0
        speed = 25.0 + 9.0 * kick + 10.0 * stutter * kick
        bank_sign = 1.0 if ((beat_idx // 2) % 2 == 0) else -1.0
        roll = bank_sign * (12.0 + 5.0 * kick) * (1.0 + 0.35 * stutter)
        cam_z = 1.30 + 0.45 * math.sin(bar * math.pi * 2.0) + 0.25 * kick
        pitch = 95.0 + 4.0 * kick
        lens = 14.5 - 2.2 * kick - 1.5 * stutter * kick
        if beat_idx % 2 == 0:
            mag_s = 30.0 + 28.0 * kick; cyn_s = 10.0 + 8.0 * kick
        else:
            mag_s = 10.0 + 8.0 * kick; cyn_s = 30.0 + 28.0 * kick

    y_pos += speed / fps
    cam_x = math.sin(t * 0.85) * 0.85

    cam_obj.location = (cam_x, y_pos, cam_z)
    cam_obj.rotation_euler = (math.radians(pitch), math.radians(roll), 0.0)
    cam_obj.keyframe_insert(data_path="location", frame=f)
    cam_obj.keyframe_insert(data_path="rotation_euler", frame=f)
    cam_data.lens = lens
    cam_data.keyframe_insert(data_path="lens", frame=f)

    anchor.location = (0.0, y_pos, 0.0)
    anchor.keyframe_insert(data_path="location", frame=f)
    ring1.rotation_euler = (math.radians(90), math.radians(f * 1.2), 0.0)
    ring1.keyframe_insert(data_path="rotation_euler", frame=f)
    ring2.rotation_euler = (math.radians(90), math.radians(-f * 2.1), math.radians(15.0 * math.sin(t * 2.0)))
    ring2.keyframe_insert(data_path="rotation_euler", frame=f)

    em_magenta.inputs['Strength'].default_value = mag_s
    em_magenta.inputs['Strength'].keyframe_insert(data_path="default_value", frame=f)
    em_cyan.inputs['Strength'].default_value = cyn_s
    em_cyan.inputs['Strength'].keyframe_insert(data_path="default_value", frame=f)

import subprocess
os.makedirs(outdir, exist_ok=True)
if mode == "test":
    scene.render.image_settings.file_format = 'PNG'
    for fr in (120, 420, 700):
        scene.frame_set(fr)
        scene.render.filepath = os.path.join(outdir, f"test_f{fr:04d}.png")
        bpy.ops.render.render(write_still=True)
else:
    fdir = os.path.join(outdir, "frames")
    os.makedirs(fdir, exist_ok=True)
    scene.render.image_settings.file_format = 'JPEG'
    scene.render.image_settings.quality = 96
    scene.render.filepath = os.path.join(fdir, "f_")
    bpy.ops.render.render(animation=True)
    mp4_path = os.path.join(outdir, "alley_c1d.mp4")
    cmd = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
           "-framerate", str(fps), "-i", os.path.join(fdir, "f_%04d.jpg"),
           "-c:v", "libx264", "-preset", "fast", "-crf", "15", "-pix_fmt", "yuv420p", mp4_path]
    subprocess.run(cmd, check=True)
    print("DONE MP4:", mp4_path)
