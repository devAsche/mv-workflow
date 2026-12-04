import bpy, bmesh, math, os, sys, random, subprocess
from mathutils import Euler, Matrix, Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def get_arg(flag, default=None):
    if flag in argv:
        i = argv.index(flag)
        if i + 1 < len(argv):
            return argv[i + 1]
    return default

outdir = get_arg("--outdir", ".")
fps = 30
total_frames = 300  # 10.0s high-speed white cyber spiral
bpm = 130.43
beat_sec = 60.0 / bpm

random.seed(20261205)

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
scene.view_settings.exposure = 0.0

# High-key luminous Ice-White World
world = bpy.data.worlds.new("SkySpiralWorld")
scene.world = world
wn = world.node_tree.nodes
wl = world.node_tree.links
wn.clear()
w_out = wn.new("ShaderNodeOutputWorld")
w_bg = wn.new("ShaderNodeBackground")
w_bg.inputs['Color'].default_value = (0.93, 0.96, 1.0, 1.0)
w_bg.inputs['Strength'].default_value = 1.45
wl.new(w_bg.outputs['Background'], w_out.inputs['Surface'])

# Crisp directional sun for sculptural architectural shadows on white monoliths
sun_data = bpy.data.lights.new("KeySun", type='SUN')
sun_data.energy = 3.2
sun_data.color = (0.96, 0.98, 1.0)
sun_obj = bpy.data.objects.new("KeySun", sun_data)
scene.collection.objects.link(sun_obj)
sun_obj.rotation_euler = (math.radians(42), math.radians(-25), math.radians(30))

def make_emissive_mat(name, color_rgba, strength=14.0):
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs['Color'].default_value = color_rgba
    em.inputs['Strength'].default_value = strength
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    return m, em

mat_white_arch = bpy.data.materials.new("WhiteArch")
bsdf = mat_white_arch.node_tree.nodes.get("Principled BSDF")
bsdf.inputs['Base Color'].default_value = (0.94, 0.96, 0.99, 1.0)
bsdf.inputs['Metallic'].default_value = 0.12
bsdf.inputs['Roughness'].default_value = 0.18
if 'Coat Weight' in bsdf.inputs:
    bsdf.inputs['Coat Weight'].default_value = 0.6

mat_chrome = bpy.data.materials.new("SilverChrome")
cbsdf = mat_chrome.node_tree.nodes.get("Principled BSDF")
cbsdf.inputs['Base Color'].default_value = (0.85, 0.92, 1.0, 1.0)
cbsdf.inputs['Metallic'].default_value = 0.95
cbsdf.inputs['Roughness'].default_value = 0.08

mat_dark_accent = bpy.data.materials.new("ObsidianAccent")
dbsdf = mat_dark_accent.node_tree.nodes.get("Principled BSDF")
dbsdf.inputs['Base Color'].default_value = (0.04, 0.05, 0.09, 1.0)
dbsdf.inputs['Metallic'].default_value = 0.75
dbsdf.inputs['Roughness'].default_value = 0.22

mat_cyan, em_cyan = make_emissive_mat("SkyCyan", (0.0, 0.85, 1.0, 1.0), 16.0)
mat_pink, em_pink = make_emissive_mat("SkyPink", (1.0, 0.05, 0.52, 1.0), 16.0)

bms = {k: bmesh.new() for k in ("arch", "chrome", "dark", "cyn", "pnk")}
mats = {"arch": mat_white_arch, "chrome": mat_chrome, "dark": mat_dark_accent, "cyn": mat_cyan, "pnk": mat_pink}

def add_box(key, loc, scale, rot=(0.0, 0.0, 0.0)):
    m_rot = Euler(rot, 'XYZ').to_matrix().to_4x4()
    m_scl = Matrix.Diagonal((scale[0], scale[1], scale[2], 1.0))
    m_tr  = Matrix.Translation(Vector(loc))
    bmesh.ops.create_cube(bms[key], size=1.0, matrix=m_tr @ m_rot @ m_scl)

# Build 480m spiraling architectural prism corridor
for i in range(95):
    y = i * 5.2
    ang_base = i * 0.16
    radius = 6.2 + 0.8 * math.sin(i * 0.25)

    # 6 spiraling monolith ribs around the tunnel
    for k in range(6):
        ang = ang_base + k * (math.pi / 3.0)
        rx = math.cos(ang) * radius
        rz = math.sin(ang) * radius
        w = random.uniform(1.1, 2.2)
        h = random.uniform(0.5, 1.3)
        d = random.uniform(3.2, 4.8)
        key = "arch" if (k % 3 != 0) else ("chrome" if i % 2 == 0 else "dark")
        add_box(key, (rx, y, rz), (w, d, h), (0.0, ang + math.pi * 0.5, 0.0))

    # Crisp neon diamond portal frames every 2 segments
    if i % 2 == 0:
        neon_key = "cyn" if (i // 2) % 2 == 0 else "pnk"
        r_gate = 5.0
        g_ang = ang_base + math.pi * 0.25
        for side in range(4):
            a = g_ang + side * (math.pi * 0.5)
            mx = math.cos(a) * r_gate * 0.72
            mz = math.sin(a) * r_gate * 0.72
            add_box(neon_key, (mx, y, mz), (r_gate * 1.44, 0.09, 0.09), (0.0, a + math.pi * 0.5, 0.0))

    # Floating razor chrome/neon geometric shards in mid-air outside flight core
    for s in range(3):
        sa = random.uniform(0, math.pi * 2.0)
        sr = random.uniform(2.6, 5.2)
        sx = math.cos(sa) * sr
        sz = math.sin(sa) * sr
        skey = random.choice(["chrome", "cyn", "pnk", "dark"])
        add_box(skey, (sx, y + random.uniform(-2.0, 2.0), sz),
                (random.uniform(0.08, 0.22), random.uniform(1.8, 4.5), random.uniform(0.08, 0.22)),
                (random.uniform(-0.15, 0.15), sa, random.uniform(-0.15, 0.15)))

for k, bm in bms.items():
    mesh = bpy.data.meshes.new("Mesh_" + k)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new("Obj_" + k, mesh)
    obj.data.materials.append(mats[k])
    scene.collection.objects.link(obj)

# Spinning foreground prism rings riding ahead of camera
anchor = bpy.data.objects.new("SkyAnchor", None)
scene.collection.objects.link(anchor)

def make_ring(name, r, thick, mat, y_off):
    bpy.ops.mesh.primitive_torus_add(major_segments=6, minor_segments=4, major_radius=r, minor_radius=thick, location=(0, y_off, 0))
    ob = bpy.context.active_object
    ob.name = name
    ob.data.materials.append(mat)
    ob.parent = anchor
    return ob

ring1 = make_ring("HexRing1", 3.6, 0.06, mat_cyan, 12.0)
ring2 = make_ring("HexRing2", 4.6, 0.05, mat_pink, 19.0)
ring3 = make_ring("HexRing3", 2.8, 0.04, mat_dark_accent, 8.5)

# Camera
cam_data = bpy.data.cameras.new("SkyCam")
cam_data.lens = 15.0
cam_data.clip_end = 500.0
cam_obj = bpy.data.objects.new("SkyCam", cam_data)
scene.collection.objects.link(cam_obj)
scene.camera = cam_obj

y_pos = 4.0
for f in range(1, total_frames + 1):
    t = (f - 1) / float(fps)
    bphase = (t % beat_sec) / beat_sec
    kick = math.exp(-bphase * 7.5)
    beat_idx = int(t / beat_sec)

    y_pos += (42.0 + 14.0 * kick) / fps
    cam_x = math.sin(t * 1.6) * 0.55
    cam_z = math.cos(t * 1.2) * 0.45
    roll = 24.0 * math.sin(t * 1.1) + (1 if beat_idx % 2 == 0 else -1) * 6.0 * kick
    lens = 15.0 - 2.6 * kick

    cam_obj.location = (cam_x, y_pos, cam_z)
    cam_obj.rotation_euler = (math.radians(90.0), math.radians(roll), 0.0)
    cam_obj.keyframe_insert(data_path="location", frame=f)
    cam_obj.keyframe_insert(data_path="rotation_euler", frame=f)
    cam_data.lens = lens
    cam_data.keyframe_insert(data_path="lens", frame=f)

    anchor.location = (0.0, y_pos, 0.0)
    anchor.keyframe_insert(data_path="location", frame=f)
    ring1.rotation_euler = (math.radians(90), math.radians(f * 2.4), 0.0)
    ring1.keyframe_insert(data_path="rotation_euler", frame=f)
    ring2.rotation_euler = (math.radians(90), math.radians(-f * 1.8), math.radians(12.0 * math.sin(t * 2.2)))
    ring2.keyframe_insert(data_path="rotation_euler", frame=f)
    ring3.rotation_euler = (math.radians(90), math.radians(f * 3.5), 0.0)
    ring3.keyframe_insert(data_path="rotation_euler", frame=f)

    em_cyan.inputs['Strength'].default_value = 14.0 + 18.0 * kick if beat_idx % 2 == 0 else 8.0
    em_cyan.inputs['Strength'].keyframe_insert(data_path="default_value", frame=f)
    em_pink.inputs['Strength'].default_value = 8.0 if beat_idx % 2 == 0 else 14.0 + 18.0 * kick
    em_pink.inputs['Strength'].keyframe_insert(data_path="default_value", frame=f)

os.makedirs(outdir, exist_ok=True)
fdir = os.path.join(outdir, "frames")
os.makedirs(fdir, exist_ok=True)
scene.render.image_settings.file_format = 'JPEG'
scene.render.image_settings.quality = 96
scene.render.filepath = os.path.join(fdir, "f_")
bpy.ops.render.render(animation=True)

mp4_path = os.path.join(outdir, "sky_spiral.mp4")
cmd = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
       "-framerate", str(fps), "-i", os.path.join(fdir, "f_%04d.jpg"),
       "-c:v", "libx264", "-preset", "fast", "-crf", "15", "-pix_fmt", "yuv420p", mp4_path]
subprocess.run(cmd, check=True)
print("DONE MP4:", mp4_path)
