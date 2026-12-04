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
total_frames = 540  # 18.0s dense cinematic cobalt-blue industrial cyber stage (Beyond-the-way aesthetic!)

random.seed(20261210)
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
if hasattr(ee, 'taa_render_samples'): ee.taa_render_samples = 24
if hasattr(ee, 'use_raytracing'): ee.use_raytracing = True
if hasattr(ee, 'use_shadows'): ee.use_shadows = True
if hasattr(ee, 'use_volumetric_shadows'): ee.use_volumetric_shadows = True

try:
    scene.view_settings.view_transform = 'AgX'
except Exception:
    pass
scene.view_settings.exposure = 0.20

# World: Deep obsidian night + REAL Volumetric Scatter Haze for cinema light shafts!
world = bpy.data.worlds.new("CobaltStageWorld")
scene.world = world
wn = world.node_tree.nodes
wl = world.node_tree.links
wn.clear()
w_out = wn.new("ShaderNodeOutputWorld")
w_bg = wn.new("ShaderNodeBackground")
w_bg.inputs['Color'].default_value = (0.002, 0.005, 0.018, 1.0)
w_bg.inputs['Strength'].default_value = 0.30
w_vol = wn.new("ShaderNodeVolumeScatter")
w_vol.inputs['Color'].default_value = (0.12, 0.42, 1.0, 1.0)
w_vol.inputs['Density'].default_value = 0.011
w_vol.inputs['Anisotropy'].default_value = 0.68
wl.new(w_bg.outputs['Background'], w_out.inputs['Surface'])
wl.new(w_vol.outputs['Volume'], w_out.inputs['Volume'])

def make_emissive(name, col, strength=20.0):
    m = bpy.data.materials.new(name)
    nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs['Color'].default_value = col
    em.inputs['Strength'].default_value = strength
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    return m

def make_pbr(name, col, metal=0.8, rough=0.25, coat=0.0):
    m = bpy.data.materials.new(name)
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs['Base Color'].default_value = col
    bsdf.inputs['Metallic'].default_value = metal
    bsdf.inputs['Roughness'].default_value = rough
    if coat > 0 and 'Coat Weight' in bsdf.inputs:
        bsdf.inputs['Coat Weight'].default_value = coat
        bsdf.inputs['Coat Roughness'].default_value = 0.04
    return m

# Glossy wet reflective dark studio floor (procedural puddle roughness like Screenshot 1!)
mat_floor = bpy.data.materials.new("WetStageFloor")
nt = mat_floor.node_tree; nt.nodes.clear()
fo = nt.nodes.new("ShaderNodeOutputMaterial")
fb = nt.nodes.new("ShaderNodeBsdfPrincipled")
fb.inputs['Base Color'].default_value = (0.006, 0.012, 0.032, 1.0)
fb.inputs['Metallic'].default_value = 0.22
if 'Coat Weight' in fb.inputs:
    fb.inputs['Coat Weight'].default_value = 0.96
    fb.inputs['Coat Roughness'].default_value = 0.035
tc = nt.nodes.new("ShaderNodeTexCoord")
ns = nt.nodes.new("ShaderNodeTexNoise")
ns.inputs['Scale'].default_value = 1.6
ns.inputs['Detail'].default_value = 6.0
rm = nt.nodes.new("ShaderNodeValToRGB")
rm.color_ramp.elements[0].position = 0.36; rm.color_ramp.elements[0].color = (0.02, 0.02, 0.02, 1.0)
rm.color_ramp.elements[1].position = 0.68; rm.color_ramp.elements[1].color = (0.28, 0.28, 0.28, 1.0)
nt.links.new(tc.outputs['Object'], ns.inputs['Vector'])
nt.links.new(ns.outputs['Fac'], rm.inputs['Fac'])
nt.links.new(rm.outputs['Color'], fb.inputs['Roughness'])
nt.links.new(fb.outputs['BSDF'], fo.inputs['Surface'])

mat_steel  = make_pbr("DarkTrussSteel", (0.018, 0.022, 0.038, 1.0), metal=0.88, rough=0.26)
mat_drape  = make_pbr("ForeDrapeSilh",  (0.004, 0.006, 0.014, 1.0), metal=0.10, rough=0.58)
mat_chrome = make_pbr("StageChrome",    (0.75, 0.85, 1.0, 1.0),     metal=0.98, rough=0.08)
mat_cobalt = make_emissive("LED_Cobalt", (0.02, 0.45, 1.0, 1.0), 22.0)
mat_cyan   = make_emissive("LED_Cyan",   (0.05, 0.90, 1.0, 1.0), 18.0)
mat_mag    = make_emissive("LED_Mag",    (1.0, 0.04, 0.42, 1.0), 20.0)
mat_warm   = make_emissive("LED_Warm",   (1.0, 0.72, 0.48, 1.0), 14.0)

bms = {k: bmesh.new() for k in ("floor", "steel", "drape", "chrome", "cobalt", "cyan", "mag", "warm")}
mats = {"floor": mat_floor, "steel": mat_steel, "drape": mat_drape, "chrome": mat_chrome,
        "cobalt": mat_cobalt, "cyan": mat_cyan, "mag": mat_mag, "warm": mat_warm}

def add_box(key, loc, scale, rot=(0.0, 0.0, 0.0)):
    m = Matrix.Translation(Vector(loc)) @ Euler(rot, 'XYZ').to_matrix().to_4x4() @ Matrix.Diagonal((scale[0], scale[1], scale[2], 1.0))
    bmesh.ops.create_cube(bms[key], size=1.0, matrix=m)

def add_truss_beam(p0, p1, w=0.55, segs=8):
    """Builds a real dense 3D cross-braced industrial concert steel truss between p0 and p1."""
    v0, v1 = Vector(p0), Vector(p1)
    dv = v1 - v0
    length = dv.length
    if length < 0.1: return
    up = Vector((0, 0, 1)) if abs(dv.normalized().z) < 0.95 else Vector((1, 0, 0))
    side1 = dv.cross(up).normalized() * (w * 0.5)
    side2 = dv.cross(side1).normalized() * (w * 0.5)
    rot_q = dv.to_track_quat('Y', 'Z').to_euler()
    # 4 corner chord pipes
    for s1 in (-1, 1):
        for s2 in (-1, 1):
            c = (v0 + v1) * 0.5 + side1 * s1 + side2 * s2
            add_box("steel", c, (0.045, length, 0.045), rot_q)
    # Cross-bracing ribs along length
    for i in range(segs):
        t0 = i / float(segs); t1 = (i + 1) / float(segs)
        pa = v0.lerp(v1, t0); pb = v0.lerp(v1, t1)
        for s1 in (-1, 1):
            a = pa + side1 * s1 - side2
            b = pb + side1 * s1 + side2
            d = b - a
            add_box("steel", (a + b) * 0.5, (0.025, d.length, 0.025), d.to_track_quat('Y', 'Z').to_euler())

# Huge glossy wet studio floor
add_box("floor", (0.0, 12.0, -0.1), (90.0, 90.0, 0.2))

# Central Architectural Pavilion Stage Platform (multi-tiered industrial deck!)
add_box("steel", (0.0, 12.0, 0.35), (14.5, 10.5, 0.7))
add_box("steel", (0.0, 12.5, 0.85), (11.0, 7.5, 0.3))
add_box("cobalt", (0.0, 6.72, 0.68), (14.6, 0.08, 0.07))
add_box("mag",    (0.0, 8.72, 0.98), (11.1, 0.06, 0.05))

# Dramatic Asymmetric Sloped Architectural Gantry Frame (direct nod to Screenshot 1!)
add_truss_beam((-7.2, 7.0, 0.0), (-7.2, 7.0, 11.5), 0.7, 14)
add_truss_beam(( 7.2, 7.0, 0.0), ( 7.2, 7.0,  7.2), 0.7, 10)
add_truss_beam((-7.2, 16.5, 0.0), (-7.2, 16.5, 11.5), 0.7, 14)
add_truss_beam(( 7.2, 16.5, 0.0), ( 7.2, 16.5,  7.2), 0.7, 10)
# Iconic angled roof beam descending left-to-right with blazing cobalt edge!
add_truss_beam((-7.4, 7.0, 11.4), (7.4, 7.0, 7.1), 0.85, 16)
add_truss_beam((-7.4, 16.5, 11.4), (7.4, 16.5, 7.1), 0.85, 16)
add_truss_beam((-7.2, 7.0, 11.4), (-7.2, 16.5, 11.4), 0.7, 12)
add_truss_beam(( 7.2, 7.0,  7.1), ( 7.2, 16.5,  7.1), 0.7, 12)

# Luminous Cobalt architectural rim bar along the sloped roof & vertical right pillar
roof_v = Vector((7.4, 6.6, 7.1)) - Vector((-7.4, 6.6, 11.4))
add_box("cobalt", (0.0, 6.55, 9.25), (0.18, roof_v.length, 0.38), roof_v.to_track_quat('Y', 'Z').to_euler())
add_box("cobalt", (7.45, 6.55, 3.6), (0.34, 0.16, 7.2))

# Dense hanging vertical cable curtain (52 steel cables + chrome rigging rods!)
for i in range(52):
    cx = random.uniform(-6.6, 6.4)
    cy = random.uniform(7.5, 16.0)
    roof_z = 11.4 - ((cx + 7.4) / 14.8) * 4.3
    drop_len = random.uniform(3.2, roof_z - 2.2)
    add_box("chrome" if i % 3 == 0 else "steel", (cx, cy, roof_z - drop_len * 0.5), (0.022, 0.022, drop_len))

# Overhead concert LED lighting rig clusters + angled light bars + speaker/amp stacks on deck!
for k in range(28):
    lx = random.uniform(-5.5, 5.5)
    ly = random.uniform(8.2, 15.0)
    lz = random.uniform(4.4, 7.4)
    add_box("steel", (lx, ly, lz), (0.45, 0.32, 0.28), (random.uniform(-0.3, 0.3), random.uniform(-0.2, 0.2), random.uniform(-0.4, 0.4)))
    em_k = random.choice(["cyan", "cobalt", "mag", "warm"])
    add_box(em_k, (lx, ly - 0.18, lz - 0.06), (0.32, 0.06, 0.14))

# Backstage dense cyber wall rack / circuit scaffolding & vertical glowing tubes
for r in range(22):
    rx = -5.8 + r * 0.55
    rh = random.uniform(2.5, 7.2)
    add_box("steel", (rx, 15.6, 0.9 + rh * 0.5), (0.38, 0.65, rh))
    if r % 2 == 0:
        add_box("mag" if r % 4 == 0 else "cyan", (rx, 15.22, 1.6 + random.uniform(0.5, rh * 0.7)), (0.06, 0.06, random.uniform(1.2, 3.6)))
    if r % 3 == 0:
        add_box("cobalt", (rx, 15.25, 1.2 + random.uniform(0.2, 3.0)), (0.30, 0.04, 0.04))

# Stage floor gear: speaker wedges, vertical monitor towers, angled metal ribs
for sx in (-4.8, -2.6, 2.6, 4.8):
    add_box("steel", (sx, 9.2, 1.25), (1.1, 0.8, 0.65), (math.radians(-22), 0.0, math.radians(sx * 3.0)))
    add_box("chrome", (sx, 9.0, 1.25), (0.9, 0.06, 0.06))

# Iconic Dark Foreground Draped Monoliths / Equipment Silhouettes for TRUE foreground parallax!
silhs = [
    (-7.5, 1.6, 1.6, (2.2, 2.0, 3.4), (0.0, 0.08, 0.35)),
    (-4.2, 2.4, 1.2, (1.8, 1.6, 2.4), (0.05, -0.06, -0.2)),
    ( 5.8, 0.8, 1.8, (2.6, 2.2, 3.8), (-0.04, 0.05, -0.4)),
    ( 8.6, 2.6, 1.3, (2.0, 1.8, 2.8), (0.0, -0.08, 0.25)),
]
for loc_x, loc_y, loc_z, sc, rt in silhs:
    add_box("drape", (loc_x, loc_y, loc_z), sc, rt)

for k, bm in bms.items():
    mesh = bpy.data.meshes.new("StageM_" + k)
    bm.to_mesh(mesh); bm.free()
    obj = bpy.data.objects.new("StageO_" + k, mesh)
    obj.data.materials.append(mats[k])
    scene.collection.objects.link(obj)

# Real Dramatic Cinema Lights (Deep Cobalt Back-Key, Electric Cyan Floor-Wash, Hot Magenta Rim Spot!)
def add_light(name, ltype, loc, rot, col, energy, size=4.0, spot_deg=48.0):
    ld = bpy.data.lights.new(name, type=ltype)
    ld.color = col; ld.energy = energy
    if ltype == 'AREA':
        ld.size = size
    elif ltype == 'SPOT':
        ld.spot_size = math.radians(spot_deg); ld.spot_blend = 0.45; ld.shadow_soft_size = 0.6
    lo = bpy.data.objects.new(name, ld)
    scene.collection.objects.link(lo)
    lo.location = loc
    lo.rotation_euler = tuple(math.radians(a) for a in rot)
    return ld, lo

l_cob, _ = add_light("Spot_Cobalt", 'SPOT', (-3.0, 11.0, 12.5), (18, -14, 0), (0.04, 0.42, 1.0), 18000, spot_deg=55)
l_mag, _ = add_light("Spot_Mag",    'SPOT', ( 4.5, 13.5, 9.5),  (25,  22, 0), (1.0, 0.05, 0.48), 14000, spot_deg=45)
l_cyn, _ = add_light("Area_Cyan",   'AREA', ( 0.0,  7.0, 2.2),  (82,   0, 0), (0.0, 0.78, 1.0),   2800, size=9.0)
l_top, _ = add_light("Spot_Top",    'SPOT', ( 0.0, 14.5, 13.0), (10,   0, 0), (0.75, 0.88, 1.0), 12000, spot_deg=38)

# Cinema Camera with Real Shallow DOF + Silky Deliberate Sweeping Crane Motion (ZERO jittery beat bounce!)
cam_data = bpy.data.cameras.new("StageCam")
cam_data.lens = 28.0
cam_data.clip_end = 300.0
cam_data.dof.use_dof = True
cam_data.dof.focus_distance = 15.5
cam_data.dof.aperture_fstop = 2.0
cam_obj = bpy.data.objects.new("StageCam", cam_data)
scene.collection.objects.link(cam_obj)
scene.camera = cam_obj

# Track target smoothly across central industrial stage
target = bpy.data.objects.new("CamTarget", None)
scene.collection.objects.link(target)
target.location = (0.0, 12.0, 3.6)
con = cam_obj.constraints.new(type='TRACK_TO')
con.target = target; con.track_axis = 'TRACK_NEGATIVE_Z'; con.up_axis = 'UP_Y'

for f in range(1, total_frames + 1):
    u = (f - 1) / float(total_frames - 1)  # 0..1 smooth 18s sweep
    # Sweeping crane arc: left-low wide establishing -> gliding low past foreground silhouettes -> dramatic right-up orbit!
    ang = -0.58 + u * 1.18
    rad = 17.5 - 4.2 * math.sin(u * math.pi)
    cx = math.sin(ang) * rad
    cy = 12.0 - math.cos(ang) * rad
    cz = 2.0 + 2.4 * (0.5 - 0.5 * math.cos(u * math.pi * 2.0))
    cam_obj.location = (cx, cy, cz)
    cam_obj.keyframe_insert(data_path="location", frame=f)

    # Smooth focus tracking to central gantry
    dist_t = (Vector((cx, cy, cz)) - Vector((0.0, 12.0, 3.6))).length
    cam_data.dof.focus_distance = dist_t
    cam_data.dof.keyframe_insert(data_path="focus_distance", frame=f)

    # Subtle living atmospheric light sweep (smooth cinematic breathing, NOT epileptic strobe!)
    l_cob.energy = 16000 + 6000 * math.sin(u * math.pi * 6.0)
    l_cob.keyframe_insert(data_path="energy", frame=f)
    l_mag.energy = 11000 + 7000 * math.cos(u * math.pi * 5.0)
    l_mag.keyframe_insert(data_path="energy", frame=f)

os.makedirs(outdir, exist_ok=True)
fdir = os.path.join(outdir, "frames")
os.makedirs(fdir, exist_ok=True)
scene.render.image_settings.file_format = 'JPEG'
scene.render.image_settings.quality = 96
scene.render.filepath = os.path.join(fdir, "f_")
bpy.ops.render.render(animation=True)

mp4_path = os.path.join(outdir, "stage_cobalt.mp4")
subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
                "-framerate", str(fps), "-i", os.path.join(fdir, "f_%04d.jpg"),
                "-c:v", "libx264", "-preset", "fast", "-crf", "15", "-pix_fmt", "yuv420p", mp4_path], check=True)
print("DONE MP4:", mp4_path)
