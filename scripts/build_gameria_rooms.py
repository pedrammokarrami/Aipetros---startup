"""Headless Blender builder for the 3 AIGameria architectural 3D rooms:
  1. gameria_command_arena.glb   (Command Arena)
  2. gameria_console_lounge.glb  (Console Lounge)
  3. gameria_stream_booth.glb    (Stream Booth)

Usage:
    blender --background --python scripts/build_gameria_rooms.py
"""

import math
import os
import bpy
import mathutils

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
PROPS_DIR = os.path.join(REPO_ROOT, "public", "models", "props")
CHAR_DIR = os.path.join(REPO_ROOT, "public", "models", "characters")
RAW_DIR = os.path.join(REPO_ROOT, "assets", "raw_glb")
OUT_DIR = os.path.join(REPO_ROOT, "public", "models", "rooms")
PREVIEW_DIR = os.path.join(REPO_ROOT, "assets", "renders_preview")

os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(PREVIEW_DIR, exist_ok=True)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    return scene


def make_mat(
    name,
    color=(0.15, 0.17, 0.22, 1.0),
    roughness=0.45,
    metallic=0.0,
    emission=None,
    emission_strength=0.0,
    alpha=1.0,
):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = color
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
        if "Alpha" in bsdf.inputs:
            bsdf.inputs["Alpha"].default_value = alpha
        if emission and "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = emission
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    if alpha < 1.0 and hasattr(mat, "blend_method"):
        mat.blend_method = "BLEND"
    return mat


def make_tiled_floor_mat(name, color_a, color_b, mortar_color, scale=5.0, roughness=0.34, metallic=0.08):
    """Create a glTF-exportable dark tiled floor material using a packed Image Texture."""
    w, h = 256, 256
    img = bpy.data.images.new(f"{name}_Tex", width=w, height=h)
    pixels = [0.0] * (w * h * 4)
    tile = 64
    for y in range(h):
        for x in range(w):
            idx = (y * w + x) * 4
            tx = x % tile
            ty = y % tile
            is_mortar = tx < 2 or ty < 2
            alt = ((x // tile) + (y // tile)) % 2 == 0
            c = mortar_color if is_mortar else (color_a if alt else color_b)
            pixels[idx] = c[0]
            pixels[idx + 1] = c[1]
            pixels[idx + 2] = c[2]
            pixels[idx + 3] = 1.0
    img.pixels.foreach_set(pixels)
    img.pack()

    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic

    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (scale, scale, 1.0)
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], tex.inputs["Vector"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def make_screen_mat(name, primary=(0.08, 0.55, 0.92, 1.0), secondary=(0.35, 0.22, 0.85, 1.0), strength=0.78):
    """Create a glTF-exportable dark-mode tactical/sports HUD screen Image Texture."""
    w, h = 256, 128
    img = bpy.data.images.new(f"{name}_HUD", width=w, height=h)
    pixels = [0.0] * (w * h * 4)
    bg = (0.018, 0.026, 0.048)
    for y in range(h):
        for x in range(w):
            idx = (y * w + x) * 4
            r, g, b = bg
            # Subtle tactical grid
            if x % 32 == 0 or y % 32 == 0:
                r += primary[0] * 0.22
                g += primary[1] * 0.22
                b += primary[2] * 0.22
            # Top & bottom HUD header bars
            if 108 <= y <= 116 or 10 <= y <= 14:
                r, g, b = primary[0] * 0.65, primary[1] * 0.65, primary[2] * 0.65
            # Center tactical radar / sports pitch circle & crosshair
            dx = (x - 128) / 42.0
            dy = (y - 64) / 42.0
            dist = math.hypot(dx, dy)
            if 0.86 <= dist <= 0.96 or 0.42 <= dist <= 0.50:
                r, g, b = primary[0] * 0.85, primary[1] * 0.85, primary[2] * 0.85
            elif (abs(x - 128) <= 1 and 26 <= y <= 102) or (abs(y - 64) <= 1 and 86 <= x <= 170):
                r, g, b = secondary[0] * 0.55, secondary[1] * 0.55, secondary[2] * 0.55
            # Left & right telemetry bar charts
            if 18 <= x <= 68 and 24 <= y <= 96 and (y % 12) < 6:
                bar_len = 22 + ((y * 17) % 44)
                if x <= 18 + bar_len:
                    r, g, b = primary[0] * 0.78, primary[1] * 0.78, primary[2] * 0.78
            if 188 <= x <= 238 and 24 <= y <= 96 and (x % 10) < 6:
                bar_h = 26 + ((x * 23) % 58)
                if y <= 24 + bar_h:
                    r, g, b = secondary[0] * 0.82, secondary[1] * 0.82, secondary[2] * 0.82

            pixels[idx] = min(1.0, r)
            pixels[idx + 1] = min(1.0, g)
            pixels[idx + 2] = min(1.0, b)
            pixels[idx + 3] = 1.0

    img.pixels.foreach_set(pixels)
    img.pack()

    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = 0.24
    bsdf.inputs["Metallic"].default_value = 0.05

    tc = nt.nodes.new("ShaderNodeTexCoord")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    nt.links.new(tc.outputs["UV"], tex.inputs["Vector"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
    bsdf.inputs["Emission Strength"].default_value = strength
    return mat


def add_box(name, size, loc, mat=None, bevel=0.012, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0:
        b = obj.modifiers.new("Bevel", "BEVEL")
        b.width = bevel
        b.segments = 2
        bpy.ops.object.modifier_apply(modifier=b.name)
    if mat:
        obj.data.materials.append(mat)
    return obj


def add_cyl(name, r, h, loc, mat=None, seg=28, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=seg, radius=r, depth=h, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    if mat:
        obj.data.materials.append(mat)
    return obj


def import_prop_glb(filename, name_prefix, loc=(0, 0, 0), rot_z_deg=0.0, scale=1.0, target_height=None):
    path = os.path.join(PROPS_DIR, filename)
    if not os.path.exists(path):
        print(f"[WARN] Missing prop: {path}", flush=True)
        return None
    before = set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    imported = [o for o in bpy.context.scene.objects if o not in before]
    bpy.context.view_layer.update()

    meshes = [o for o in imported if o.type == "MESH"]
    if not meshes:
        return None

    # Compute world-space bounds of imported asset
    zs = []
    xs = []
    ys = []
    for m in meshes:
        for c in m.bound_box:
            wc = m.matrix_world @ mathutils.Vector(c)
            xs.append(wc.x)
            ys.append(wc.y)
            zs.append(wc.z)
    min_z = min(zs)
    h = max(zs) - min_z
    cx = 0.5 * (min(xs) + max(xs))
    cy = 0.5 * (min(ys) + max(ys))

    s = scale
    if target_height is not None and h > 0.001:
        s = target_height / h

    root = bpy.data.objects.new(f"{name_prefix}_Root", None)
    bpy.context.scene.collection.objects.link(root)

    # Create centering & grounding offset parent
    offset = bpy.data.objects.new(f"{name_prefix}_Offset", None)
    bpy.context.scene.collection.objects.link(offset)
    offset.parent = root
    offset.location = (-cx * s, -cy * s, -min_z * s)
    offset.scale = (s, s, s)

    for o in imported:
        if o.parent is None:
            o.parent = offset

    root.location = loc
    root.rotation_euler = (0.0, 0.0, math.radians(rot_z_deg))
    bpy.context.view_layer.update()
    return root


def add_posed_michelle(name_prefix, loc=(0, 0, 0), rot_z_deg=0.0):
    """Import Michelle.glb, pose her naturally seated (arms forward, knees bent), and bake grounded vertices."""
    path = os.path.join(RAW_DIR, "Michelle.glb")
    if not os.path.exists(path):
        path = os.path.join(CHAR_DIR, "michelle_animated.glb")
    if not os.path.exists(path):
        return None
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    imported = [o for o in bpy.data.objects if o not in before]
    arm = next((o for o in imported if o.type == "ARMATURE"), None)
    meshes = [o for o in imported if o.type == "MESH"]
    if not arm or not meshes:
        return None

    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="POSE")
    bone_eulers = {
        "mixamorig:LeftArm": (36, 0, -48),
        "mixamorig:LeftForeArm": (-28, 0, 22),
        "mixamorig:RightArm": (36, 0, 48),
        "mixamorig:RightForeArm": (-28, 0, -22),
        "mixamorig:LeftUpLeg": (-86, 0, 0),
        "mixamorig:LeftLeg": (86, 0, 0),
        "mixamorig:RightUpLeg": (-86, 0, 0),
        "mixamorig:RightLeg": (86, 0, 0),
        "mixamorig:Spine1": (8, 0, 0),
        "mixamorig:Head": (-4, 0, 0),
    }
    for bname, (rx, ry, rz) in bone_eulers.items():
        pb = arm.pose.bones.get(bname)
        if pb:
            pb.rotation_mode = "XYZ"
            pb.rotation_euler = (math.radians(rx), math.radians(ry), math.radians(rz))
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.context.view_layer.update()

    for m in meshes:
        bpy.context.view_layer.objects.active = m
        for mod in list(m.modifiers):
            if mod.type == "ARMATURE":
                bpy.ops.object.modifier_apply(modifier=mod.name)
        bpy.ops.object.select_all(action="DESELECT")
        m.select_set(True)
        bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    bpy.data.objects.remove(arm, do_unlink=True)
    for o in imported:
        if o != arm and o not in meshes and o.name in bpy.data.objects:
            bpy.data.objects.remove(o, do_unlink=True)

    zs = [v.co.z for m in meshes for v in m.data.vertices]
    xs = [v.co.x for m in meshes for v in m.data.vertices]
    ys = [v.co.y for m in meshes for v in m.data.vertices]
    h = max(zs) - min(zs)
    s = 1.28 / max(0.2, h)
    cx = 0.5 * (min(xs) + max(xs))
    cy = 0.5 * (min(ys) + max(ys))
    min_z = min(zs)
    rad = math.radians(rot_z_deg)
    cos_r, sin_r = math.cos(rad), math.sin(rad)

    for m in meshes:
        for v in m.data.vertices:
            vx = (v.co.x - cx) * s
            vy = (v.co.y - cy) * s
            vz = (v.co.z - min_z) * s
            v.co.x = vx * cos_r - vy * sin_r
            v.co.y = vx * sin_r + vy * cos_r
            v.co.z = vz
        m.data.update()

    root = bpy.data.objects.new(name_prefix, None)
    bpy.context.scene.collection.objects.link(root)
    root.location = loc
    for m in meshes:
        m.parent = root
        m.matrix_parent_inverse.identity()
        m.location = (0.0, 0.0, 0.0)
        m.rotation_euler = (0.0, 0.0, 0.0)
        m.scale = (1.0, 1.0, 1.0)
    bpy.context.view_layer.update()
    return root


def add_keyboard_mouse_rig(prefix, x, y, z, rot_z_deg=0.0, accent_color=(0.22, 0.74, 0.97, 1.0)):
    """Detailed mechanical RGB keyboard, desk mat & ergonomic gaming mouse."""
    root = bpy.data.objects.new(f"{prefix}_Root", None)
    bpy.context.scene.collection.objects.link(root)
    root.location = (x, y, z)
    root.rotation_euler = (0.0, 0.0, math.radians(rot_z_deg))

    mat_pad = make_mat(f"{prefix}_Mat", (0.05, 0.06, 0.09, 1.0), roughness=0.82)
    kb_body = make_mat(f"{prefix}_KbBody", (0.10, 0.12, 0.16, 1.0), roughness=0.35, metallic=0.4)
    key_cap = make_mat(f"{prefix}_Keys", (0.16, 0.18, 0.24, 1.0), roughness=0.45)
    rgb_glow = make_mat(f"{prefix}_RGB", accent_color, roughness=0.2, emission=accent_color, emission_strength=2.2)

    pad = add_box(f"{prefix}_DeskMat", (0.72, 0.34, 0.006), (0, 0, 0.003), mat_pad, bevel=0.002)
    kb = add_box(f"{prefix}_KbBase", (0.36, 0.13, 0.018), (-0.06, 0.01, 0.015), kb_body, bevel=0.004)
    glow = add_box(f"{prefix}_KbGlow", (0.35, 0.12, 0.006), (-0.06, 0.01, 0.025), rgb_glow, bevel=0.0)
    keys = add_box(f"{prefix}_KeyDeck", (0.33, 0.10, 0.010), (-0.06, 0.01, 0.029), key_cap, bevel=0.002)
    mouse = add_box(f"{prefix}_Mouse", (0.065, 0.11, 0.032), (0.21, -0.01, 0.022), kb_body, bevel=0.012)
    m_glow = add_box(f"{prefix}_MouseGlow", (0.012, 0.04, 0.006), (0.21, 0.01, 0.038), rgb_glow, bevel=0.0)

    for o in (pad, kb, glow, keys, mouse, m_glow):
        o.parent = root
    return root


def add_curved_monitor(prefix, x, y, z, width=0.85, height=0.42, rot_z_deg=0.0, accent=(0.22, 0.74, 0.97, 1.0)):
    root = bpy.data.objects.new(f"{prefix}_MonRoot", None)
    bpy.context.scene.collection.objects.link(root)
    root.location = (x, y, z)
    root.rotation_euler = (0.0, 0.0, math.radians(rot_z_deg))

    frame_mat = make_mat(f"{prefix}_Frame", (0.07, 0.08, 0.11, 1.0), roughness=0.28, metallic=0.6)
    screen_mat = make_screen_mat(f"{prefix}_Screen", primary=accent, secondary=(0.45, 0.25, 0.92, 1.0), strength=0.72)

    base = add_box(f"{prefix}_StandBase", (0.24, 0.18, 0.014), (0, 0.02, 0.007), frame_mat, bevel=0.004)
    neck = add_box(f"{prefix}_StandNeck", (0.045, 0.04, 0.26), (0, 0.05, 0.14), frame_mat, bevel=0.004)
    panel = add_box(f"{prefix}_Panel", (width, 0.024, height), (0, 0.01, 0.28 + height * 0.5), frame_mat, bevel=0.006)
    screen = add_box(f"{prefix}_ScreenMesh", (width - 0.026, 0.008, height - 0.026), (0, -0.004, 0.28 + height * 0.5), screen_mat, bevel=0.0)

    for o in (base, neck, panel, screen):
        o.parent = root
    return root


def build_room_shell(
    prefix,
    width=10.6,
    depth=7.2,
    wall_h=3.55,
    floor_mat=None,
    wall_mat=None,
    trim_mat=None,
    accent_mat=None,
    secondary_accent_mat=None,
):
    # Beveled plinth base
    add_box(f"{prefix}_Plinth", (width + 0.36, depth + 0.36, 0.16), (0, 0, -0.09), trim_mat, bevel=0.022)
    # Main textured floor
    add_box(f"{prefix}_Floor", (width, depth, 0.04), (0, 0, -0.02), floor_mat, bevel=0.006)

    # Back wall (at +Y in Blender, maps to -Z in Three.js)
    back_y = depth * 0.5 - 0.12
    left_x = -width * 0.5 + 0.12
    add_box(f"{prefix}_BackWall", (width, 0.24, wall_h), (0, back_y, wall_h * 0.5), wall_mat, bevel=0.015)
    add_box(f"{prefix}_LeftWall", (0.24, depth, wall_h), (left_x, 0, wall_h * 0.5), wall_mat, bevel=0.015)

    # Architectural baseboard & top cornice
    add_box(f"{prefix}_BackBaseboard", (width - 0.1, 0.05, 0.12), (0, back_y - 0.13, 0.06), trim_mat, bevel=0.006)
    add_box(f"{prefix}_LeftBaseboard", (0.05, depth - 0.1, 0.12), (left_x + 0.13, 0, 0.06), trim_mat, bevel=0.006)

    # Recessed LED cove accent strips
    add_box(f"{prefix}_BackStripTop", (width - 0.6, 0.03, 0.035), (0, back_y - 0.14, wall_h - 0.18), accent_mat, bevel=0.0)
    add_box(f"{prefix}_BackStripLow", (width - 0.6, 0.03, 0.025), (0, back_y - 0.14, 0.16), secondary_accent_mat or accent_mat, bevel=0.0)
    add_box(f"{prefix}_LeftStripTop", (0.03, depth - 0.6, 0.035), (left_x + 0.14, 0, wall_h - 0.18), secondary_accent_mat or accent_mat, bevel=0.0)

    # Ceiling coffer canopy (open in front so camera looks cleanly in)
    add_box(f"{prefix}_CeilingCanopy", (width * 0.72, depth * 0.55, 0.14), (0.3, 0.9, wall_h - 0.04), trim_mat, bevel=0.015)
    add_box(f"{prefix}_CeilingGlow", (width * 0.64, 0.06, 0.02), (0.3, -0.75, wall_h - 0.115), accent_mat, bevel=0.0)


def setup_camera_and_render(room_name, key_color=(0.90, 0.95, 1.0), rim_color=(0.22, 0.74, 0.97)):
    scene = bpy.context.scene
    world = bpy.data.worlds.new(f"{room_name}_World")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.035, 0.045, 0.065, 1.0)
        bg.inputs[1].default_value = 0.7

    key_d = bpy.data.lights.new("KeyLight", "AREA")
    key_d.energy = 320.0
    key_d.size = 3.5
    key_d.color = key_color
    key_o = bpy.data.objects.new("KeyLight", key_d)
    scene.collection.objects.link(key_o)
    key_o.location = (4.5, -5.0, 4.5)
    key_o.rotation_euler = (mathutils.Vector((0, 0.2, 1.0)) - key_o.location).to_track_quat("-Z", "Y").to_euler()

    rim_d = bpy.data.lights.new("RimLight", "AREA")
    rim_d.energy = 240.0
    rim_d.size = 2.8
    rim_d.color = rim_color
    rim_o = bpy.data.objects.new("RimLight", rim_d)
    scene.collection.objects.link(rim_o)
    rim_o.location = (-4.0, 2.2, 3.0)
    rim_o.rotation_euler = (mathutils.Vector((0, 0, 1.0)) - rim_o.location).to_track_quat("-Z", "Y").to_euler()

    cam_d = bpy.data.cameras.new("PreviewCam")
    cam_d.lens = 36.0
    cam_o = bpy.data.objects.new("PreviewCam", cam_d)
    scene.collection.objects.link(cam_o)
    cam_o.location = (5.0, -9.2, 2.35)
    cam_o.rotation_euler = (mathutils.Vector((-0.2, 0.4, 1.15)) - cam_o.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam_o

    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = False
    scene.render.resolution_x = 640
    scene.render.resolution_y = 360
    scene.render.filepath = os.path.join(PREVIEW_DIR, f"{room_name}.png")
    bpy.ops.render.render(write_still=True)
    print(f"[PREVIEW] {scene.render.filepath}", flush=True)


def export_room(room_name):
    for o in list(bpy.context.scene.objects):
        if o.type in ("CAMERA", "LIGHT"):
            bpy.data.objects.remove(o, do_unlink=True)
    out_path = os.path.join(OUT_DIR, f"{room_name}.glb")
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_yup=True,
        export_apply=False,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_materials="EXPORT",
    )
    mb = os.path.getsize(out_path) / (1024 * 1024)
    print(f"[EXPORT] {out_path} ({mb:.2f} MB)", flush=True)


# ============================================================================
# 1. COMMAND ARENA (pro-command)
# ============================================================================
def build_command_arena():
    reset_scene()
    floor_mat = make_tiled_floor_mat(
        "ArenaFloor",
        (0.04, 0.055, 0.09, 1.0),
        (0.055, 0.075, 0.12, 1.0),
        (0.015, 0.02, 0.035, 1.0),
        scale=4.2,
        roughness=0.32,
        metallic=0.06,
    )
    wall_mat = make_mat("ArenaWall", (0.05, 0.065, 0.10, 1.0), roughness=0.58, metallic=0.10)
    trim_mat = make_mat("ArenaTrim", (0.10, 0.13, 0.20, 1.0), roughness=0.34, metallic=0.55)
    cyan_glow = make_mat("ArenaCyan", (0.18, 0.68, 0.92, 1.0), roughness=0.22, emission=(0.18, 0.68, 0.92, 1.0), emission_strength=0.85)
    violet_glow = make_mat("ArenaViolet", (0.48, 0.32, 0.90, 1.0), roughness=0.22, emission=(0.48, 0.32, 0.90, 1.0), emission_strength=0.75)
    carbon_mat = make_mat("ArenaCarbon", (0.07, 0.08, 0.11, 1.0), roughness=0.34, metallic=0.35)

    build_room_shell("Arena", 10.6, 7.2, 3.55, floor_mat, wall_mat, trim_mat, cyan_glow, violet_glow)

    # Vertical architectural wall ribs on back wall
    for rx in (-3.8, -1.9, 1.9, 3.8):
        add_box(f"ArenaRib_{rx}", (0.16, 0.14, 3.35), (rx, 3.36, 1.675), trim_mat, bevel=0.01)

    # Giant Curved War-Map Tactical Wall Display
    map_screen_mat = make_screen_mat("ArenaWarMap", (0.10, 0.68, 0.92, 1.0), (0.08, 0.28, 0.58, 1.0), strength=0.72)
    add_box("WarMapFrame", (3.6, 0.12, 1.75), (0.0, 3.34, 1.85), trim_mat, bevel=0.015)
    add_box("WarMapScreen", (3.44, 0.04, 1.60), (0.0, 3.27, 1.85), map_screen_mat, bevel=0.0)
    # Side telemetry screens
    add_box("SideHudLeftFrame", (1.4, 0.10, 1.45), (-2.75, 3.28, 1.80), trim_mat, bevel=0.012, rot=(0, 0, math.radians(-12)))
    add_box("SideHudLeftScreen", (1.28, 0.04, 1.32), (-2.74, 3.22, 1.80), map_screen_mat, bevel=0.0, rot=(0, 0, math.radians(-12)))
    add_box("SideHudRightFrame", (1.4, 0.10, 1.45), (2.75, 3.28, 1.80), trim_mat, bevel=0.012, rot=(0, 0, math.radians(12)))
    add_box("SideHudRightScreen", (1.28, 0.04, 1.32), (2.74, 3.22, 1.80), map_screen_mat, bevel=0.0, rot=(0, 0, math.radians(12)))

    # Futuristic Pro Command Desk (front-left/center)
    add_box("CmdDeskTop", (3.4, 0.92, 0.06), (-0.75, 1.45, 0.75), carbon_mat, bevel=0.014)
    add_box("CmdDeskGlow", (3.32, 0.86, 0.02), (-0.75, 1.45, 0.715), cyan_glow, bevel=0.0)
    add_box("CmdDeskLegL", (0.14, 0.76, 0.73), (-2.30, 1.45, 0.365), trim_mat, bevel=0.012)
    add_box("CmdDeskLegR", (0.14, 0.76, 0.73), (0.80, 1.45, 0.365), trim_mat, bevel=0.012)
    add_box("CmdDeskModesty", (2.96, 0.06, 0.56), (-0.75, 1.82, 0.42), carbon_mat, bevel=0.008)

    # Triple-curved monitor array, RGB peripherals & PS5 console setup on desk
    add_curved_monitor("ArenaMonL", -1.62, 1.58, 0.78, width=0.82, height=0.42, rot_z_deg=18.0, accent=(0.22, 0.74, 0.97, 1.0))
    add_curved_monitor("ArenaMonC", -0.75, 1.66, 0.78, width=0.88, height=0.44, rot_z_deg=0.0, accent=(0.16, 0.82, 0.92, 1.0))
    add_curved_monitor("ArenaMonR", 0.12, 1.58, 0.78, width=0.82, height=0.42, rot_z_deg=-18.0, accent=(0.55, 0.36, 0.96, 1.0))
    add_keyboard_mouse_rig("ArenaKbL", -0.82, 1.24, 0.78, rot_z_deg=0.0, accent_color=(0.22, 0.74, 0.97, 1.0))
    import_prop_glb("ipad_pro.glb", "ArenaTablet", loc=(-1.42, 1.24, 0.78), rot_z_deg=14.0)
    import_prop_glb("ps5.glb", "ArenaPS5", loc=(0.52, 1.52, 0.78), rot_z_deg=-18.0)
    import_prop_glb("xbox_controller.glb", "ArenaCtrl", loc=(0.25, 1.18, 0.78), rot_z_deg=16.0)

    # Grounded gaming swivel chairs
    import_prop_glb("modern_red_swivel_armchair_-_3d_sofa_chair.glb", "ArenaChairL", loc=(-1.45, 0.45, 0.0), rot_z_deg=172.0, target_height=0.96)
    import_prop_glb("armchair.glb", "ArenaChairR", loc=(-0.05, 0.45, 0.0), rot_z_deg=186.0)

    setup_camera_and_render("gameria_command_arena", key_color=(0.88, 0.94, 1.0), rim_color=(0.22, 0.74, 0.97))
    export_room("gameria_command_arena")


# ============================================================================
# 2. CONSOLE LOUNGE (console-lounge)
# ============================================================================
def build_console_lounge():
    reset_scene()
    floor_mat = make_tiled_floor_mat(
        "LoungeWoodFloor",
        (0.11, 0.07, 0.045, 1.0),
        (0.15, 0.095, 0.06, 1.0),
        (0.05, 0.03, 0.02, 1.0),
        scale=5.5,
        roughness=0.34,
        metallic=0.04,
    )
    walnut_mat = make_mat("LoungeWalnut", (0.14, 0.09, 0.06, 1.0), roughness=0.42, metallic=0.04)
    wall_mat = make_mat("LoungeWall", (0.08, 0.065, 0.10, 1.0), roughness=0.60)
    trim_mat = make_mat("LoungeTrim", (0.13, 0.11, 0.18, 1.0), roughness=0.36, metallic=0.40)
    violet_glow = make_mat("LoungeViolet", (0.58, 0.48, 0.92, 1.0), roughness=0.22, emission=(0.58, 0.48, 0.92, 1.0), emission_strength=0.75)
    warm_glow = make_mat("LoungeWarm", (0.95, 0.72, 0.42, 1.0), roughness=0.25, emission=(0.95, 0.72, 0.42, 1.0), emission_strength=0.68)
    rug_mat = make_mat("LoungeRug", (0.12, 0.11, 0.15, 1.0), roughness=0.92)
    leather_mat = make_mat("LoungeLeather", (0.16, 0.14, 0.20, 1.0), roughness=0.44)
    cushion_mat = make_mat("LoungeCushion", (0.22, 0.19, 0.28, 1.0), roughness=0.58)

    build_room_shell("Lounge", 10.6, 7.2, 3.55, floor_mat, wall_mat, trim_mat, violet_glow, warm_glow)

    # Fluted walnut acoustic slats on back wall
    for sx in [x * 0.28 for x in range(-16, 17)]:
        add_box(f"WalnutSlat_{sx:.2f}", (0.10, 0.05, 3.2), (sx, 3.35, 1.65), walnut_mat, bevel=0.006)

    # Woven lounge rug
    add_box("LoungeRugMesh", (5.8, 3.6, 0.022), (0.3, -0.35, 0.011), rug_mat, bevel=0.008)

    # Floating Walnut Media Console Shelf on back-right
    add_box("MediaConsole", (3.6, 0.56, 0.46), (0.8, 3.02, 0.28), walnut_mat, bevel=0.014)
    add_box("MediaConsoleGlow", (3.4, 0.03, 0.02), (0.8, 2.75, 0.06), violet_glow, bevel=0.0)

    # Wall-mounted 4K OLED TV
    tv_screen_mat = make_screen_mat("LoungeTVScreen", (0.22, 0.52, 0.92, 1.0), (0.65, 0.34, 0.88, 1.0), strength=0.72)
    add_box("OLEDFrame", (2.95, 0.07, 1.62), (0.8, 3.26, 1.72), trim_mat, bevel=0.01)
    add_box("OLEDScreen", (2.82, 0.03, 1.50), (0.8, 3.21, 1.72), tv_screen_mat, bevel=0.0)

    # Grounded PS5 & Xbox Series X on the Media Console (top surface z = 0.51)
    import_prop_glb("ps5.glb", "LoungePS5", loc=(-0.15, 2.98, 0.51), rot_z_deg=14.0)
    import_prop_glb("xbox_series_x.glb", "LoungeXboxX", loc=(1.75, 2.98, 0.51), rot_z_deg=-12.0)

    # Plush Co-Op Sofa facing the TV
    add_box("SofaBase", (3.1, 1.02, 0.34), (0.8, -0.65, 0.17), leather_mat, bevel=0.04)
    add_box("SofaBack", (3.1, 0.26, 0.62), (0.8, -1.03, 0.58), leather_mat, bevel=0.04)
    add_box("SofaArmL", (0.26, 1.00, 0.52), (-0.62, -0.65, 0.32), leather_mat, bevel=0.04)
    add_box("SofaArmR", (0.26, 1.00, 0.52), (2.22, -0.65, 0.32), leather_mat, bevel=0.04)
    for cx in (-0.15, 0.80, 1.75):
        add_box(f"SofaCushion_{cx}", (0.88, 0.82, 0.16), (cx, -0.56, 0.38), cushion_mat, bevel=0.035)
    add_posed_michelle("GameriaLoungePlayer", loc=(1.75, -0.48, 0.06), rot_z_deg=180.0)

    # Coffee table & grounded Xbox Controller
    add_box("CoffeeTableTop", (1.65, 0.78, 0.05), (0.8, 0.85, 0.42), walnut_mat, bevel=0.012)
    add_box("CoffeeTableLeg1", (0.08, 0.62, 0.39), (0.15, 0.85, 0.20), trim_mat, bevel=0.008)
    add_box("CoffeeTableLeg2", (0.08, 0.62, 0.39), (1.45, 0.85, 0.20), trim_mat, bevel=0.008)
    import_prop_glb("xbox_controller.glb", "LoungeCtrl1", loc=(0.55, 0.82, 0.445), rot_z_deg=22.0)
    import_prop_glb("xbox_controller.glb", "LoungeCtrl2", loc=(1.10, 0.88, 0.445), rot_z_deg=-18.0)

    # Side Gaming Desk (Left) with dual monitors & chair
    add_box("SideDeskTop", (2.1, 0.82, 0.05), (-3.1, 1.65, 0.74), walnut_mat, bevel=0.012)
    add_box("SideDeskLegL", (0.08, 0.72, 0.72), (-4.05, 1.65, 0.36), trim_mat, bevel=0.008)
    add_box("SideDeskLegR", (0.08, 0.72, 0.72), (-2.15, 1.65, 0.36), trim_mat, bevel=0.008)
    add_curved_monitor("SideMon", -3.1, 1.82, 0.765, width=1.15, height=0.46, rot_z_deg=0.0, accent=(0.65, 0.55, 0.98, 1.0))
    add_keyboard_mouse_rig("SideKb", -3.1, 1.48, 0.765, rot_z_deg=0.0, accent_color=(0.65, 0.55, 0.98, 1.0))
    import_prop_glb("armchair.glb", "SideGamingChair", loc=(-3.1, 0.75, 0.0), rot_z_deg=180.0)

    # Warm floor lamp in corner
    add_cyl("LampBase", 0.22, 0.04, (-4.3, 2.8, 0.02), trim_mat, 24)
    add_cyl("LampPole", 0.022, 1.65, (-4.3, 2.8, 0.85), trim_mat, 16)
    add_cyl("LampShade", 0.24, 0.32, (-4.3, 2.8, 1.72), warm_glow, 24)

    setup_camera_and_render("gameria_console_lounge", key_color=(1.0, 0.92, 0.84), rim_color=(0.65, 0.55, 0.98))
    export_room("gameria_console_lounge")


# ============================================================================
# 3. STREAM BOOTH (stream-booth)
# ============================================================================
def build_stream_booth():
    reset_scene()
    floor_mat = make_tiled_floor_mat(
        "BoothFloor",
        (0.05, 0.065, 0.10, 1.0),
        (0.065, 0.09, 0.13, 1.0),
        (0.02, 0.03, 0.045, 1.0),
        scale=4.8,
        roughness=0.32,
        metallic=0.06,
    )
    walnut_mat = make_mat("BoothWalnut", (0.16, 0.10, 0.07, 1.0), roughness=0.40)
    wall_mat = make_mat("BoothWall", (0.055, 0.07, 0.11, 1.0), roughness=0.58)
    trim_mat = make_mat("BoothTrim", (0.11, 0.14, 0.21, 1.0), roughness=0.34, metallic=0.48)
    cyan_glow = make_mat("BoothCyan", (0.13, 0.76, 0.88, 1.0), roughness=0.22, emission=(0.13, 0.76, 0.88, 1.0), emission_strength=0.80)
    violet_glow = make_mat("BoothViolet", (0.58, 0.48, 0.92, 1.0), roughness=0.22, emission=(0.58, 0.48, 0.92, 1.0), emission_strength=0.72)
    acoustic_mat = make_mat("BoothAcoustic", (0.10, 0.12, 0.17, 1.0), roughness=0.78)
    rug_mat = make_mat("BoothRug", (0.13, 0.15, 0.20, 1.0), roughness=0.90)

    build_room_shell("Booth", 10.2, 7.0, 3.50, floor_mat, wall_mat, trim_mat, cyan_glow, violet_glow)

    # Acoustic slat + diffuser panels on back wall
    for sx in [x * 0.26 for x in range(-15, 16)]:
        add_box(f"BoothSlat_{sx:.2f}", (0.09, 0.05, 3.15), (sx, 3.24, 1.62), walnut_mat, bevel=0.005)
    for ax in (-2.4, 0.0, 2.4):
        add_box(f"AcousticTile_{ax}", (1.5, 0.08, 1.25), (ax, 3.18, 2.05), acoustic_mat, bevel=0.015)

    # Neon Gamer Sign frame on right-back wall
    add_box("NeonSignRing", (0.95, 0.04, 0.95), (2.4, 3.12, 2.05), cyan_glow, bevel=0.02, rot=(0, math.radians(45), 0))
    add_box("NeonSignInner", (0.82, 0.05, 0.82), (2.4, 3.11, 2.05), acoustic_mat, bevel=0.015, rot=(0, math.radians(45), 0))

    # Studio rug under creator chair
    add_box("BoothRugMesh", (3.6, 2.6, 0.02), (-0.4, 0.35, 0.01), rug_mat, bevel=0.008)

    # L-Shaped Creator Walnut Desk
    add_box("CreatorDeskMain", (3.2, 0.88, 0.055), (-0.55, 1.65, 0.74), walnut_mat, bevel=0.012)
    add_box("CreatorDeskWing", (0.88, 2.2, 0.055), (-1.71, 0.45, 0.74), walnut_mat, bevel=0.012)
    add_box("CreatorDeskRightWing", (2.1, 0.76, 0.055), (2.1, 2.25, 0.74), walnut_mat, bevel=0.012)
    add_box("DeskLeg1", (0.09, 0.75, 0.72), (-2.05, -0.55, 0.36), trim_mat, bevel=0.008)
    add_box("DeskLeg2", (0.09, 0.75, 0.72), (0.95, 1.65, 0.36), trim_mat, bevel=0.008)
    add_box("DeskLeg3", (0.09, 0.65, 0.72), (3.05, 2.25, 0.36), trim_mat, bevel=0.008)

    # Triple Curved Studio Monitors
    add_curved_monitor("BoothMonC", -0.55, 1.86, 0.768, width=0.88, height=0.44, rot_z_deg=0.0, accent=(0.13, 0.83, 0.93, 1.0))
    add_curved_monitor("BoothMonL", -1.44, 1.72, 0.768, width=0.84, height=0.44, rot_z_deg=20.0, accent=(0.65, 0.55, 0.98, 1.0))
    add_curved_monitor("BoothMonR", 0.34, 1.72, 0.768, width=0.84, height=0.44, rot_z_deg=-20.0, accent=(0.13, 0.83, 0.93, 1.0))

    # Mechanical Keyboard & Mouse
    add_keyboard_mouse_rig("BoothKb", -0.55, 1.42, 0.768, rot_z_deg=0.0, accent_color=(0.13, 0.83, 0.93, 1.0))

    # Articulated Boom Mic Arm + Condenser Mic
    add_cyl("BoomBase", 0.045, 0.06, (-1.35, 0.85, 0.798), trim_mat, 16)
    add_box("BoomArm1", (0.025, 0.025, 0.52), (-1.22, 0.95, 1.02), trim_mat, bevel=0.004, rot=(math.radians(24), math.radians(-26), 0))
    add_box("BoomArm2", (0.022, 0.022, 0.48), (-0.95, 1.12, 1.16), trim_mat, bevel=0.004, rot=(math.radians(-42), math.radians(38), 0))
    add_cyl("BoomMicBody", 0.032, 0.16, (-0.75, 1.18, 1.04), trim_mat, 20, rot=(math.radians(65), 0, math.radians(-25)))
    add_cyl("BoomMicRing", 0.036, 0.015, (-0.75, 1.18, 1.04), cyan_glow, 20, rot=(math.radians(65), 0, math.radians(-25)))

    # Grounded Studio Reference Speakers on right wing (surface z = 0.768)
    add_box("SpkPadL", (0.24, 0.28, 0.04), (1.35, 2.32, 0.788), acoustic_mat, bevel=0.004)
    add_box("SpkPadR", (0.24, 0.28, 0.04), (2.75, 2.32, 0.788), acoustic_mat, bevel=0.004)
    import_prop_glb("studio_speaker.glb", "BoothSpeakerL", loc=(1.35, 2.32, 0.808), rot_z_deg=18.0)
    import_prop_glb("studio_speaker.glb", "BoothSpeakerR", loc=(2.75, 2.32, 0.808), rot_z_deg=-18.0)

    # Audio Interface & Stream Deck Macro Pad
    add_box("AudioInterface", (0.28, 0.16, 0.055), (1.85, 2.15, 0.795), trim_mat, bevel=0.006)
    add_box("StreamDeck", (0.18, 0.14, 0.04), (2.25, 2.10, 0.788), trim_mat, bevel=0.006, rot=(math.radians(-22), 0, 0))
    add_box("StreamDeckKeys", (0.15, 0.11, 0.01), (2.25, 2.09, 0.805), cyan_glow, bevel=0.0, rot=(math.radians(-22), 0, 0))

    # Grounded Swivel Gaming Chair & seated streamer
    import_prop_glb("modern_red_swivel_armchair_-_3d_sofa_chair.glb", "BoothCreatorChair", loc=(-0.55, 0.55, 0.0), rot_z_deg=176.0, target_height=0.96)
    add_posed_michelle("GameriaBoothStreamer", loc=(-0.55, 0.74, 0.02), rot_z_deg=180.0)

    setup_camera_and_render("gameria_stream_booth", key_color=(0.92, 0.96, 1.0), rim_color=(0.13, 0.83, 0.93))
    export_room("gameria_stream_booth")


def main():
    build_command_arena()
    build_console_lounge()
    build_stream_booth()
    print("=== All 3 AIGameria rooms built, rendered, and exported ===", flush=True)


if __name__ == "__main__":
    main()
