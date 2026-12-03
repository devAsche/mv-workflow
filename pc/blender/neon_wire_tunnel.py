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
total_frames = 240  # 8.0s typography-stage obsidian cyber wireframe tunnel
bpm = 130.43
beat_sec = 60.0 / bpm

random.seed(20261206)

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
    ee.use_raytracing = False
if hasattr(ee, 'use_shadows'):
    ee.use_shadows = False

try:
    scene.view_settings.view_transform = 'AgX'
except Exception:
    pass
scene.view_settings.exposure = 0.0

world = bpy.data.worlds.new("WireWorld")
scene.world = world
wn = world.node_tree.nodes
wl = world.node_tree.links
wn.clear()
w_out = wn.new("ShaderNodeOutputWorld")
w_bg = wn.new("ShaderNodeBackground")
w_bg.inputs['Color'].default_value = (0.004, 0.003, 0.010, 1.0)
w_bg.inputs['Strength'].default_value = 0.25
wl.new(w_bg.outputs['Background'], w_out.inputs['Surface'])

def make_emissive_mat(name, color_rgba, strength=12.0):
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs['Color'].default_value = color_rgba
    em.inputs['Strength'].default_value = strength
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    return m, em

mat_mag, em_mag = make_emissive_mat("WireMag", (1.0, 0.03, 0.55, 1.0), 14.0)
mat_cyn, em_cyn = make_emissive_mat("WireCyn", (0.0, 0.90, 1.0, 1.0), 14.0)
mat_dim, em_dim = make_emissive_mat("WireDim", (0.28, 0.14, 0.55, 1.0), 3.5)
mat_wht, em_wht = make_emissive_mat("WireWht", (0.95, 0.97, 1.0, 1.0), 10.0)

bms = {k: bmesh.new() for k in ("mag", "cyn", "dim", "wht")}
mats = {"mag": mat_mag, "cyn": mat_cyn, "dim": mat_dim, "wht": mat_wht}

def add_box(key, loc, scale, rot=(0.0, 0.0, 0.0)):
    m_rot = Euler(rot, 'XYZ').to_matrix().to_4x4()
    m_scl = Matrix.Diagonal((scale[0], scale[1], scale[2], 1.0))
    m_tr  = Matrix.Translation(Vector(loc))
    bmesh.ops.create_cube(bms[key], size=1.0, matrix=m_tr @ m_rot @ m_scl)

LEN = 420.0
# Infinite cyber perspective rails on floor & ceiling (subtle purple-dim grid)
for x in range(-10, 11, 2):
    k = "dim" if abs(x) != 6 else ("mag" if x < 0 else "cyn")
    t = 0.022 if k == "dim" else 0.04
    add_box(k, (x * 1.1, LEN * 0.5 - 10.0, -3.8), (t, LEN, t))
    add_box(k, (x * 1.1, LEN * 0.5 - 10.0,  3.8), (t, LEN, t))

# Cross-grid lines & nested octagonal wireframe gates
for i in range(72):
    y = i * 5.6
    # Floor/ceiling cross bars
    add_box("dim", (0.0, y, -3.8), (22.0, 0.022, 0.022))
    add_box("dim", (0.0, y,  3.8), (22.0, 0.022, 0.022))

    # Octagon wireframe gate rotating progressively
    r = 5.4 if (i % 3 != 0) else 4.2
    sides = 8 if (i % 2 == 0) else 4
    base_a = i * 0.12
    gkey = "mag" if (i % 2 == 0) else "cyn"
    thick = 0.05 if (i % 3 == 0) else 0.028
    seg_len = 2.0 * r * math.tan(math.pi / sides)
    for s in range(sides):
        a = base_a + s * (2.0 * math.pi / sides)
        mx = math.cos(a) * r
        mz = math.sin(a) * r
        add_box(gkey, (mx, y, mz), (seg_len, thick, thick), (0.0, a + math.pi * 0.5, 0.0))

    # Crisp speed streaks rushing past peripheral vision
    for p in range(3):
        sa = random.uniform(0, math.pi * 2.0)
        sr = random.uniform(3.2, 6.2)
        add_box("wht" if p == 0 else gkey,
                (math.cos(sa) * sr, y + random.uniform(-2.5, 2.5), math.sin(sa) * sr),
                (0.025, random.uniform(2.2, 5.5), 0.025))

for k, bm in bms.items():
    mesh = bpy.data.meshes.new("WMesh_" + k)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new("WObj_" + k, mesh)
    obj.data.materials.append(mats[k])
    scene.collection.objects.link(obj)

cam_data = bpy.data.cameras.new("WireCam")
cam_data.lens = 16.0
cam_data.clip_end = 400.0
cam_obj = bpy.data.objects.new("WireCam", cam_data)
scene.collection.objects.link(cam_obj)
scene.camera = cam_obj

y_pos = 2.0
for f in range(1, total_frames + 1):
    t = (f - 1) / float(fps)
    bphase = (t % beat_sec) / beat_sec
    kick = math.exp(-bphase * 8.0)
    beat_idx = int(t / beat_sec)

    y_pos += (38.0 + 16.0 * kick) / fps
    roll = 32.0 * math.sin(t * 1.45) + (1 if beat_idx % 2 == 0 else -1) * 7.0 * kick
    lens = 16.0 - 2.8 * kick

    cam_obj.location = (math.sin(t * 1.2) * 0.4, y_pos, math.cos(t * 0.9) * 0.35)
    cam_obj.rotation_euler = (math.radians(90.0), math.radians(roll), 0.0)
    cam_obj.keyframe_insert(data_path="location", frame=f)
    cam_obj.keyframe_insert(data_path="rotation_euler", frame=f)
    cam_data.lens = lens
    cam_data.keyframe_insert(data_path="lens", frame=f)

    em_mag.inputs['Strength'].default_value = 18.0 + 14.0 * kick if beat_idx % 2 == 0 else 7.0
    em_mag.inputs['Strength'].keyframe_insert(data_path="default_value", frame=f)
    em_cyn.inputs['Strength'].default_value = 7.0 if beat_idx % 2 == 0 else 18.0 + 14.0 * kick
    em_cyn.inputs['Strength'].keyframe_insert(data_path="default_value", frame=f)

os.makedirs(outdir, exist_ok=True)
fdir = os.path.join(outdir, "frames")
os.makedirs(fdir, exist_ok=True)
scene.render.image_settings.file_format = 'JPEG'
scene.render.image_settings.quality = 96
scene.render.filepath = os.path.join(fdir, "f_")
bpy.ops.render.render(animation=True)

mp4_path = os.path.join(outdir, "wire_tunnel.mp4")
cmd = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
       "-framerate", str(fps), "-i", os.path.join(fdir, "f_%04d.jpg"),
       "-c:v", "libx264", "-preset", "fast", "-crf", "15", "-pix_fmt", "yuv420p", mp4_path]
subprocess.run(cmd, check=True)
print("DONE MP4:", mp4_path)
