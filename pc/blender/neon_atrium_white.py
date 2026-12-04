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
total_frames = 300  # 10.0s monumental brutalist white marble & chrome architectural atrium!

random.seed(20261211)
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
if hasattr(ee, 'taa_render_samples'): ee.taa_render_samples = 20
if hasattr(ee, 'use_raytracing'): ee.use_raytracing = True
if hasattr(ee, 'use_shadows'): ee.use_shadows = True

try:
    scene.view_settings.view_transform = 'AgX'
except Exception:
    pass
scene.view_settings.exposure = -0.15

# High-key luminous daylight architectural sky + subtle airy mist
world = bpy.data.worlds.new("WhiteAtriumWorld")
scene.world = world
wn = world.node_tree.nodes
wl = world.node_tree.links
wn.clear()
w_out = wn.new("ShaderNodeOutputWorld")
w_bg = wn.new("ShaderNodeBackground")
w_bg.inputs['Color'].default_value = (0.94, 0.97, 1.0, 1.0)
w_bg.inputs['Strength'].default_value = 1.55
wl.new(w_bg.outputs['Background'], w_out.inputs['Surface'])

# Sculptural architectural sunlight casting crisp dramatic shadows through overhead ribs!
sun = bpy.data.lights.new("AtriumSun", type='SUN')
sun.energy = 4.2
sun.color = (0.98, 0.99, 1.0)
sun.angle = math.radians(2.5)
sun_o = bpy.data.objects.new("AtriumSun", sun)
scene.collection.objects.link(sun_o)
sun_o.rotation_euler = (math.radians(52), math.radians(-24), math.radians(22))

def make_pbr(name, col, metal=0.1, rough=0.2, coat=0.0):
    m = bpy.data.materials.new(name)
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs['Base Color'].default_value = col
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    if coat > 0 and 'Coat Weight' in b.inputs:
        b.inputs['Coat Weight'].default_value = coat
        b.inputs['Coat Roughness'].default_value = 0.03
    return m

def make_em(name, col, s=12.0):
    m = bpy.data.materials.new(name)
    nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs['Color'].default_value = col; em.inputs['Strength'].default_value = s
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    return m

mat_marble = make_pbr("GlossWhiteMarble", (0.93, 0.95, 0.98, 1.0), metal=0.06, rough=0.06, coat=0.9)
mat_conc   = make_pbr("ArchConcrete",     (0.84, 0.87, 0.92, 1.0), metal=0.04, rough=0.35)
mat_chrome = make_pbr("MirrorChrome",     (0.88, 0.93, 1.0,  1.0), metal=0.98, rough=0.05)
mat_steel  = make_pbr("GraphiteSteel",    (0.06, 0.07, 0.11, 1.0), metal=0.85, rough=0.22)
mat_cyn    = make_em("RecessCyan", (0.0, 0.82, 1.0, 1.0), 10.0)
mat_mag    = make_em("RecessMag",  (1.0, 0.06, 0.48, 1.0), 10.0)

bms = {k: bmesh.new() for k in ("marble", "conc", "chrome", "steel", "cyn", "mag")}
mats = {"marble": mat_marble, "conc": mat_conc, "chrome": mat_chrome, "steel": mat_steel, "cyn": mat_cyn, "mag": mat_mag}

def add_box(key, loc, scale, rot=(0.0, 0.0, 0.0)):
    m = Matrix.Translation(Vector(loc)) @ Euler(rot, 'XYZ').to_matrix().to_4x4() @ Matrix.Diagonal((scale[0], scale[1], scale[2], 1.0))
    bmesh.ops.create_cube(bms[key], size=1.0, matrix=m)

LEN = 260.0
# Gleaming mirror-white marble floor reflecting giant arches & chrome columns
add_box("marble", (0.0, LEN * 0.5 - 10.0, -0.1), (26.0, LEN, 0.2))
# Sleek recessed floor light guide channels
add_box("cyn", (-4.2, LEN * 0.5 - 10.0, 0.01), (0.05, LEN, 0.02))
add_box("mag", ( 4.2, LEN * 0.5 - 10.0, 0.01), (0.05, LEN, 0.02))

# Monumental brutalist architectural colonnade + overhead skylight louvers + suspended catwalks!
for i in range(44):
    y = i * 5.8
    # Towering angled white concrete buttress arches left & right
    for side in (-1, 1):
        add_box("conc", (side * 8.2, y, 7.5), (1.8, 1.3, 15.0))
        # Diagonal brutalist upper arch rib
        add_box("conc", (side * 4.8, y, 13.8), (7.6, 1.1, 1.2), (0.0, side * math.radians(28), 0.0))
        # Mirror-chrome cylindrical-look square inner structural columns
        add_box("chrome", (side * 6.4, y + 1.8, 6.2), (0.55, 0.55, 12.4))
        # Recessed thin neon architectural cove strip
        add_box("cyn" if side < 0 else "mag", (side * 7.25, y, 6.5), (0.06, 0.14, 11.5))

    # Overhead sculptural skylight louver beams casting dramatic crisp sunlight stripes on the floor!
    add_box("conc", (0.0, y + 2.9, 15.6), (17.0, 0.65, 1.1))
    # High dark graphite structural catwalk trusses every 3 bays for crisp dark/light architectural contrast!
    if i % 3 == 0:
        add_box("steel", (0.0, y, 9.8), (15.5, 0.45, 0.35))
        add_box("steel", (-5.2, y, 4.9), (0.22, 0.22, 9.8))
        add_box("steel", ( 5.2, y, 4.9), (0.22, 0.22, 9.8))

for k, bm in bms.items():
    mesh = bpy.data.meshes.new("AtrM_" + k)
    bm.to_mesh(mesh); bm.free()
    obj = bpy.data.objects.new("AtrO_" + k, mesh)
    obj.data.materials.append(mats[k])
    scene.collection.objects.link(obj)

# Smooth gliding wide-angle architectural cinema camera (ZERO cheap jitter!)
cam_data = bpy.data.cameras.new("AtriumCam")
cam_data.lens = 20.0
cam_data.clip_end = 300.0
cam_data.dof.use_dof = True
cam_data.dof.focus_distance = 18.0
cam_data.dof.aperture_fstop = 2.4
cam_obj = bpy.data.objects.new("AtriumCam", cam_data)
scene.collection.objects.link(cam_obj)
scene.camera = cam_obj

for f in range(1, total_frames + 1):
    u = (f - 1) / float(total_frames - 1)
    y = 6.0 + u * 150.0
    cx = math.sin(u * math.pi * 2.0) * 1.4
    cz = 2.6 + 1.8 * math.sin(u * math.pi)
    roll = 8.0 * math.sin(u * math.pi * 2.0)
    cam_obj.location = (cx, y, cz)
    cam_obj.rotation_euler = (math.radians(95.0 - 4.0 * math.sin(u * math.pi)), math.radians(roll), 0.0)
    cam_obj.keyframe_insert(data_path="location", frame=f)
    cam_obj.keyframe_insert(data_path="rotation_euler", frame=f)

os.makedirs(outdir, exist_ok=True)
fdir = os.path.join(outdir, "frames")
os.makedirs(fdir, exist_ok=True)
scene.render.image_settings.file_format = 'JPEG'
scene.render.image_settings.quality = 96
scene.render.filepath = os.path.join(fdir, "f_")
bpy.ops.render.render(animation=True)

mp4_path = os.path.join(outdir, "atrium_white.mp4")
subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
                "-framerate", str(fps), "-i", os.path.join(fdir, "f_%04d.jpg"),
                "-c:v", "libx264", "-preset", "fast", "-crf", "15", "-pix_fmt", "yuv420p", mp4_path], check=True)
print("DONE MP4:", mp4_path)
