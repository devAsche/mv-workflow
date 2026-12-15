"""hall_checker.py - a long hall with a diamond-checker runner, columns on both sides, steps and a throne at the end.

Cel look without lights: every material is an emission whose colour comes from a constant colour ramp over
dot(normal, light direction) (2-3 flat tones), the far part fades to black by view depth, and Freestyle draws the
black outlines. Same result in Cycles (cloud test, CPU) and EEVEE (PC). Colours are exact: view transform Standard.

Made for the 2026-12-16 reference study (a red/black checker throne hall that appears in the intro, the credits
interlude and the ending of the reference), kept generic: colours, sizes, camera path and length are arguments.

usage (blender -b --python hall_checker.py -- [options] --outdir DIR):
  --mode still|anim        still: frames from --stills; anim: frames frame_start..frame_end
  --engine cycles|eevee    default eevee
  --res 1920x1080 --pct 100 --fps 24 --frames 48
  --cam "y0,y1,h,pitch"    camera dolly from y0 to y1 (metres), height h, pitch in degrees below horizontal
  --sway 0.0               sideways sway amplitude (m)
  --palette red|mono       mono renders grey tones (to tint in AE)
  --stills "1,24,48"       frames written as PNG in still mode
  --lines 1.6              Freestyle line thickness (px at 1080p); 0 = no lines
"""
import bpy, math, sys, os
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def arg(flag, default=None):
    if flag in argv:
        i = argv.index(flag)
        if i + 1 < len(argv):
            return argv[i + 1]
    return default


OUT = arg("--outdir", ".")
MODE = arg("--mode", "still")
ENGINE = arg("--engine", "eevee")
RX, RY = [int(v) for v in arg("--res", "1920x1080").split("x")]
PCT = int(arg("--pct", "100"))
FPS = int(arg("--fps", "24"))
NFR = int(arg("--frames", "48"))
CAM = [float(v) for v in arg("--cam", "0,2,3.2,12").split(",")]
SWAY = float(arg("--sway", "0.0"))
PAL = arg("--palette", "red")
STILLS = [int(v) for v in arg("--stills", "1").split(",")]
LINES = float(arg("--lines", "3.0"))

# palette: (shadow, mid, light) per material family, sRGB 0..1
if PAL == "mono":
    C = {"red": [(0.10,) * 3, (0.42,) * 3, (0.62,) * 3], "dark": [(0.02,) * 3, (0.06,) * 3, (0.10,) * 3],
         "chk_a": (0.55,) * 3, "chk_b": (0.03,) * 3, "pink": (0.85,) * 3}
else:
    C = {"red": [(0.30, 0.0, 0.02), (0.78, 0.02, 0.04), (0.95, 0.12, 0.14)],
         "dark": [(0.03, 0.0, 0.0), (0.09, 0.0, 0.01), (0.16, 0.01, 0.02)],
         "chk_a": (0.86, 0.02, 0.04), "chk_b": (0.05, 0.0, 0.01), "pink": (1.0, 0.35, 0.40)}

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = RX, RY, PCT
sc.render.fps = FPS
sc.frame_start, sc.frame_end = 1, NFR
sc.view_settings.view_transform = "Standard"
sc.view_settings.look = "None"
sc.render.film_transparent = False
if ENGINE == "cycles":
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 8
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 0
else:
    sc.render.engine = "BLENDER_EEVEE"
    try:
        sc.eevee.taa_render_samples = 16
    except Exception:
        pass

world = bpy.data.worlds.new("w")
sc.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0, 0, 0, 1)

FOG = [float(v) for v in arg("--fog", "9,30").split(",")]
LDIR = Vector((-0.75, -0.35, 0.55)).normalized()      # fake key light: from upper front-left


def lin(c):
    """sRGB -> linear (emission colours are linear in the node tree)"""
    return tuple(((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in c)


def toon_mat(name, tones, fog=None, checker=None):
    """emission: constant ramp of dot(N, L) -> tones; mixed to black by view depth between fog[0] and fog[1] m.
    checker: (size, colour a, colour b) for a 45-degree diamond checker in object XY (tones then only shade it)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    for n in list(N):
        N.remove(n)
    out = N.new("ShaderNodeOutputMaterial")
    em = N.new("ShaderNodeEmission")
    geo = N.new("ShaderNodeNewGeometry")
    dot = N.new("ShaderNodeVectorMath"); dot.operation = "DOT_PRODUCT"
    dot.inputs[1].default_value = LDIR
    L.new(geo.outputs["Normal"], dot.inputs[0])
    ramp = N.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "CONSTANT"
    els = ramp.color_ramp.elements
    els[0].position, els[0].color = 0.0, (*lin(tones[0]), 1)
    els[1].position, els[1].color = 0.35, (*lin(tones[1]), 1)
    if len(tones) > 2:
        e = els.new(0.97); e.color = (*lin(tones[2]), 1)
    L.new(dot.outputs["Value"], ramp.inputs["Fac"])
    col = ramp.outputs["Color"]
    if checker:
        size, ca, cb = checker
        tc = N.new("ShaderNodeTexCoord")
        rot = N.new("ShaderNodeVectorRotate"); rot.rotation_type = "Z_AXIS"; rot.inputs["Angle"].default_value = math.radians(45)
        L.new(tc.outputs["Object"], rot.inputs["Vector"])
        ck = N.new("ShaderNodeTexChecker")
        ck.inputs["Scale"].default_value = 1.0 / size
        ck.inputs["Color1"].default_value = (*lin(ca), 1)
        ck.inputs["Color2"].default_value = (*lin(cb), 1)
        L.new(rot.outputs["Vector"], ck.inputs["Vector"])
        col = ck.outputs["Color"]
    fog = fog or FOG
    # depth fog
    cam = N.new("ShaderNodeCameraData")
    mr = N.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value, mr.inputs["From Max"].default_value = fog
    L.new(cam.outputs["View Z Depth"], mr.inputs["Value"])
    mix = N.new("ShaderNodeMix"); mix.data_type = "RGBA"
    L.new(mr.outputs["Result"], mix.inputs["Factor"])
    L.new(col, mix.inputs[6])
    mix.inputs[7].default_value = (0, 0, 0, 1)
    L.new(mix.outputs[2], em.inputs["Color"])
    L.new(em.outputs[0], out.inputs["Surface"])
    return m


M_RED = toon_mat("red", C["red"])
M_DARK = toon_mat("dark", C["dark"])
M_CHK = toon_mat("chk", C["red"], checker=(float(arg("--chk", "0.36")), C["chk_a"], C["chk_b"]))


def add(obj, mat):
    obj.data.materials.append(mat)
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def box(name, loc, size, mat):
    bpy.ops.mesh.primitive_cube_add(location=loc)
    o = bpy.context.object; o.name = name
    o.scale = (size[0] / 2, size[1] / 2, size[2] / 2)
    bpy.ops.object.transform_apply(scale=True)
    for p in o.data.polygons:
        p.use_smooth = False
    o.data.materials.append(mat)
    return o


def cyl(name, loc, r, h, mat, v=40):
    bpy.ops.mesh.primitive_cylinder_add(vertices=v, radius=r, depth=h, location=(loc[0], loc[1], loc[2] + h / 2))
    o = bpy.context.object; o.name = name
    return add(o, mat)


def torus(name, loc, R, r, mat):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=loc, major_segments=48, minor_segments=12)
    o = bpy.context.object; o.name = name
    return add(o, mat)


Y_END = float(arg("--end", "15"))
HALL_W, LEN = 6.0, Y_END + 12.0
# floor: checker runner, black borders, plain red side floor
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, LEN / 2 - 8, 0))
run = bpy.context.object; run.name = "runner"; run.scale = (HALL_W, LEN, 1)
bpy.ops.object.transform_apply(scale=True)
run.data.materials.append(M_CHK)
for s in (-1, 1):
    box(f"border{s}", (s * (HALL_W / 2 + 0.22), LEN / 2 - 8, 0.03), (0.44, LEN, 0.06), M_DARK)
    box(f"side{s}", (s * (HALL_W / 2 + 3.2), LEN / 2 - 8, -0.02), (6.0, LEN, 0.04), M_RED)
    box(f"wall{s}", (s * (HALL_W / 2 + 6.4), LEN / 2 - 8, 6), (0.4, LEN, 12), M_DARK)

# columns: a lathed profile (pot-shaped base, black band, shaft, capital) on a square plinth
PROFILE = [(0.0, 0.30), (1.05, 0.30), (1.10, 0.38), (1.28, 0.55), (1.32, 0.72), (1.22, 0.88), (0.98, 1.00), (0.90, 1.08),
           (0.92, 1.12), (0.92, 1.40), (0.80, 1.45), (0.76, 1.52), (0.74, 9.0), (0.95, 9.2), (1.05, 9.6), (0.0, 9.6)]


def lathe(name, loc, prof, mat, seg=48, scale=1.0):
    me = bpy.data.meshes.new(name)
    verts, faces = [], []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        for r, z in prof:
            verts.append((r * scale * math.cos(a), r * scale * math.sin(a), z))
    n = len(prof)
    for i in range(seg):
        j = (i + 1) % seg
        for k in range(n - 1):
            faces.append([i * n + k, j * n + k, j * n + k + 1, i * n + k + 1])
    me.from_pydata(verts, [], faces)
    me.validate()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.data.materials.append(mat)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


COL_STEP = float(arg("--colstep", "6.0"))
for s in (-1, 1):
    for k in range(int((Y_END + 8) / COL_STEP) + 1):
        y = -4 + k * COL_STEP
        for dx, sc_ in ((HALL_W / 2 + 1.6, 1.0), (HALL_W / 2 + 5.0, 1.1)):
            x = s * dx
            box(f"plinth{s}_{k}_{dx}", (x, y, 0.15), (2.8 * sc_, 2.8 * sc_, 0.3), M_RED)
            lathe(f"col{s}_{k}_{dx}", (x, y, 0), PROFILE, M_RED, scale=sc_)
            cyl(f"band{s}_{k}_{dx}", (x, y, 1.14), 0.93 * sc_, 0.24, M_DARK)

# steps and platform at the end
for i in range(5):
    box(f"step{i}", (0, Y_END + i * 0.6, 0.18 + i * 0.36), (HALL_W + 2.0 - i * 0.2, 0.6 + (4 - i) * 0.0, 0.36), M_RED)
box("platform", (0, Y_END + 5.5, 1.8), (HALL_W + 1.0, 4.0, 0.4), M_RED)

# throne: seat, legs and a heart-topped back with scroll arms (2D outline extruded)
box("seat", (0, Y_END + 6.0, 2.6), (2.4, 1.6, 0.4), M_RED)
box("seatfront", (0, Y_END + 5.3, 2.2), (2.4, 0.2, 0.8), M_DARK)


def heart_pts(n=64, w=1.0):
    pts = []
    for i in range(n):
        t = 2 * math.pi * i / n
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append((x / 17 * w, y / 17 * w))
    return pts


def extrude_outline(name, pts, depth, loc, mat, rot_x=90):
    me = bpy.data.meshes.new(name)
    verts = [(x, y, 0) for x, y in pts] + [(x, y, depth) for x, y in pts]
    n = len(pts)
    faces = [list(range(n))[::-1], list(range(n, 2 * n))] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]
    me.from_pydata(verts, [], faces)
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (math.radians(rot_x), 0, 0)
    o.data.materials.append(mat)
    return o


THRONE = arg("--throne", "scroll")


def spiral_band(cx, cy, r0, r1, turns, width, flip=1, n=60):
    a_max = 2 * math.pi * turns
    outer, inner = [], []
    for i in range(n + 1):
        a = a_max * i / n
        r = r0 + (r1 - r0) * i / n
        outer.append((cx + flip * r * math.cos(a), cy + r * math.sin(a)))
        inner.append((cx + flip * (r - width) * math.cos(a), cy + (r - width) * math.sin(a)))
    return outer + inner[::-1]


if THRONE == "heart":
    extrude_outline("throne_back", heart_pts(w=2.1), 0.35, (0, Y_END + 6.9, 4.9), M_RED)
    extrude_outline("throne_hole", heart_pts(w=1.0), 0.40, (0, Y_END + 6.85, 4.9), M_DARK)
else:
    # tall back with an arched top, a dark inner panel and two big volutes on the top corners and on the arms
    arch = [(-1.6, 0.0), (1.6, 0.0)] + [(1.6 * math.cos(a), 3.0 + 0.7 * math.sin(a)) for a in
                                         [i * math.pi / 24 for i in range(25)]]
    extrude_outline("throne_back", arch, 0.4, (0, Y_END + 6.9, 2.8), M_RED)
    inner = [(-1.1, 0.4), (1.1, 0.4)] + [(1.1 * math.cos(a), 2.7 + 0.4 * math.sin(a)) for a in [i * math.pi / 24 for i in range(25)]]
    extrude_outline("throne_panel", inner, 0.45, (0, Y_END + 6.85, 2.8), M_DARK)
    for s_ in (-1, 1):
        extrude_outline(f"volute_top{s_}", spiral_band(0, 0, 0.15, 0.75, 1.6, 0.16, flip=s_), 0.5, (s_ * 1.55, Y_END + 6.8, 6.0), M_RED)
        extrude_outline(f"volute_arm{s_}", spiral_band(0, 0, 0.12, 0.6, 1.5, 0.14, flip=-s_), 0.5, (s_ * 1.5, Y_END + 6.1, 3.0), M_RED)
        box(f"arm{s_}", (s_ * 1.5, Y_END + 6.0, 2.85), (0.35, 1.6, 0.5), M_RED)
box("backwall", (0, Y_END + 9.5, 6), (HALL_W + 12, 0.4, 12), M_DARK)
# arch frame behind the throne
for s in (-1, 1):
    box(f"archpost{s}", (s * 2.6, Y_END + 8.6, 4.5), (0.5, 0.5, 6.6), M_RED)
box("archtop", (0, Y_END + 8.6, 7.9), (5.7, 0.5, 0.5), M_RED)

# camera
cd = bpy.data.cameras.new("cam"); cd.lens = float(arg("--lens", "32")); cd.sensor_width = 36
cam = bpy.data.objects.new("cam", cd); bpy.context.collection.objects.link(cam)
sc.camera = cam
y0, y1, h, pitch = CAM
cam.rotation_euler = (math.radians(90 - pitch), 0, 0)
cam.location = (0, y0, h)
cam.keyframe_insert("location", frame=1)
cam.location = (0, y1, h)
cam.keyframe_insert("location", frame=NFR)
if cam.animation_data and cam.animation_data.action:
    try:
        for fc in cam.animation_data.action.fcurves:
            for kp in fc.keyframe_points:
                kp.interpolation = "LINEAR"
    except Exception:
        pass   # 5.x layered actions: keys stay bezier (ease in/out), acceptable
if SWAY:
    d = cam.driver_add("location", 0).driver
    d.expression = f"{SWAY}*sin(frame/{FPS}*1.3)"

# outlines
if LINES > 0:
    sc.render.use_freestyle = True
    sc.render.line_thickness_mode = "ABSOLUTE"
    sc.render.line_thickness = LINES * RX / 1920.0
    vl = sc.view_layers[0]
    ls = vl.freestyle_settings.linesets[0] if vl.freestyle_settings.linesets else vl.freestyle_settings.linesets.new("l")
    ls.select_by_visibility = True
    ls.select_silhouette = ls.select_border = ls.select_crease = True
    if ls.linestyle is None:
        ls.linestyle = bpy.data.linestyles.new("ink")
    ls.linestyle.color = (0, 0, 0)
    ls.linestyle.thickness = LINES
    vl.freestyle_settings.crease_angle = math.radians(120)

os.makedirs(OUT, exist_ok=True)
if MODE == "still":
    for f in STILLS:
        sc.frame_set(f)
        sc.render.filepath = os.path.join(OUT, f"hall_{f:04d}.png")
        bpy.ops.render.render(write_still=True)
else:
    sc.render.image_settings.file_format = "PNG"
    sc.render.filepath = os.path.join(OUT, "hall_")
    bpy.ops.render.render(animation=True)
print("HALL_DONE", OUT)
