"""Headless Blender pipeline to assemble and export 6 architectural 3D rooms as Draco-compressed GLBs.

Usage:
    blender --background --python scripts/build_blender_rooms.py
"""

import math
import os
import sys
import bpy
import mathutils

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
RAW_GLB_DIR = os.path.join(REPO_ROOT, "assets", "raw_glb")
OUT_ROOMS_DIR = os.path.join(REPO_ROOT, "public", "models", "rooms")
PREVIEW_DIR = os.path.join(REPO_ROOT, "assets", "renders_preview")

os.makedirs(OUT_ROOMS_DIR, exist_ok=True)
os.makedirs(PREVIEW_DIR, exist_ok=True)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    return scene


def get_or_create_collection(name, parent=None):
    if name in bpy.data.collections:
        return bpy.data.collections[name]
    col = bpy.data.collections.new(name)
    if parent is None:
        bpy.context.scene.collection.children.link(col)
    else:
        parent.children.link(col)
    return col


def make_pbr_material(
    name,
    base_color=(0.15, 0.16, 0.18, 1.0),
    roughness=0.45,
    metallic=0.0,
    emission_color=None,
    emission_strength=0.0,
    alpha=1.0,
    ior=1.45,
):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    bsdf = nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = base_color
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
        if "IOR" in bsdf.inputs:
            bsdf.inputs["IOR"].default_value = ior
        if "Alpha" in bsdf.inputs:
            bsdf.inputs["Alpha"].default_value = alpha
        if emission_color is not None and "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = emission_color
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    if alpha < 1.0:
        mat.blend_method = "BLEND" if hasattr(mat, "blend_method") else "HASHED"
    return mat


def make_tiled_floor_material(name, color_a, color_b, roughness=0.16, metallic=0.12, scale=8.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nodes = nt.nodes
    links = nt.links
    bsdf = nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic

    tex_coord = nodes.new("ShaderNodeTexCoord")
    checker = nodes.new("ShaderNodeTexChecker")
    checker.inputs["Scale"].default_value = scale
    checker.inputs["Color1"].default_value = color_a
    checker.inputs["Color2"].default_value = color_b

    links.new(tex_coord.outputs["Object"], checker.inputs["Vector"])
    links.new(checker.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def add_box(name, size, location, mat=None, bevel_width=0.015, rotation=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=location, rotation=rotation)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel_width > 0:
        bev = obj.modifiers.new(name="Bevel", type="BEVEL")
        bev.width = bevel_width
        bev.segments = 2
        bpy.ops.object.modifier_apply(modifier=bev.name)
    if mat:
        obj.data.materials.append(mat)
    return obj


def add_cylinder(name, radius, depth, location, mat=None, vertices=48, rotation=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=vertices, radius=radius, depth=depth, location=location, rotation=rotation
    )
    obj = bpy.context.active_object
    obj.name = name
    if mat:
        obj.data.materials.append(mat)
    return obj


def add_torus(name, major_r, minor_r, location, mat=None, major_seg=64, minor_seg=16):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=major_r,
        minor_radius=minor_r,
        major_segments=major_seg,
        minor_segments=minor_seg,
        location=location,
    )
    obj = bpy.context.active_object
    obj.name = name
    if mat:
        obj.data.materials.append(mat)
    return obj


def compute_world_bbox(objs):
    mins = [1e9, 1e9, 1e9]
    maxs = [-1e9, -1e9, -1e9]
    found = False
    for o in objs:
        if o.type != "MESH" or not o.data.vertices:
            continue
        found = True
        mw = o.matrix_world
        for v in o.data.vertices:
            w = mw @ v.co
            if w[0] < mins[0]: mins[0] = w[0]
            if w[1] < mins[1]: mins[1] = w[1]
            if w[2] < mins[2]: mins[2] = w[2]
            if w[0] > maxs[0]: maxs[0] = w[0]
            if w[1] > maxs[1]: maxs[1] = w[1]
            if w[2] > maxs[2]: maxs[2] = w[2]
    if not found:
        return (0, 0, 0), (0, 0, 0), (0, 0, 0)
    dims = (maxs[0] - mins[0], maxs[1] - mins[1], maxs[2] - mins[2])
    return tuple(mins), tuple(maxs), dims


def decimate_objects(objs, target_verts_total=28000):
    meshes = [o for o in objs if o.type == "MESH" and len(o.data.vertices) > 500]
    total_verts = sum(len(o.data.vertices) for o in meshes)
    if total_verts <= target_verts_total or total_verts == 0:
        return
    ratio = max(0.08, min(0.95, target_verts_total / float(total_verts)))
    for o in meshes:
        if len(o.data.vertices) < 1200:
            continue
        bpy.context.view_layer.objects.active = o
        mod = o.modifiers.new(name="DecimateOpt", type="DECIMATE")
        mod.ratio = ratio
        mod.use_collapse_triangulate = True
        try:
            bpy.ops.object.modifier_apply(modifier=mod.name)
        except Exception:
            o.modifiers.remove(mod)


def import_and_normalize_glb(
    filepath,
    name_prefix,
    target_height=None,
    target_max_dim=None,
    location=(0.0, 0.0, 0.0),
    rot_z_deg=0.0,
    rot_x_deg=0.0,
    max_verts=28000,
):
    """Imports a GLB, normalizes scale to real-world meters, sets base at Z=0, places at location."""
    if not os.path.exists(filepath):
        print(f"[WARN] Missing asset: {filepath}", flush=True)
        return None

    before = set(bpy.context.scene.objects)
    try:
        bpy.ops.import_scene.gltf(filepath=filepath)
    except Exception as exc:
        print(f"[WARN] Failed to import {os.path.basename(filepath)}: {exc}", flush=True)
        return None

    imported = [o for o in bpy.context.scene.objects if o not in before]
    if not imported:
        return None

    # Remove cameras/lights/skybox icospheres that came from source asset
    kept = []
    for o in imported:
        if o.type in ("CAMERA", "LIGHT") or (
            o.type == "MESH" and o.name.startswith("Icosphere") and len(o.data.vertices) <= 100
        ):
            bpy.data.objects.remove(o, do_unlink=True)
        else:
            kept.append(o)

    if not kept:
        return None

    meshes = [o for o in kept if o.type == "MESH"]
    if not meshes:
        return None

    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    for o in kept:
        if o.type != "MESH" and o.name in bpy.data.objects:
            bpy.data.objects.remove(o, do_unlink=True)
    kept = meshes

    decimate_objects(kept, target_verts_total=max_verts)

    root = bpy.data.objects.new(f"{name_prefix}_Root", None)
    bpy.context.scene.collection.objects.link(root)
    for o in kept:
        o.parent = root

    root.rotation_euler = (math.radians(rot_x_deg), 0.0, math.radians(rot_z_deg))
    bpy.context.view_layer.update()
    mins, maxs, dims = compute_world_bbox(kept)
    if dims[2] < 1e-5 and max(dims) < 1e-5:
        return root

    if target_height is not None and dims[2] > 1e-5:
        scale_factor = target_height / dims[2]
    elif target_max_dim is not None and max(dims) > 1e-5:
        scale_factor = target_max_dim / max(dims)
    else:
        scale_factor = 1.0

    root.scale = (scale_factor, scale_factor, scale_factor)
    bpy.context.view_layer.update()

    mins, maxs, dims = compute_world_bbox(kept)
    cx = 0.5 * (mins[0] + maxs[0])
    cy = 0.5 * (mins[1] + maxs[1])
    min_z = mins[2]

    root.location = (
        location[0] - cx,
        location[1] - cy,
        location[2] - min_z,
    )
    bpy.context.view_layer.update()
    return root


def import_ukulele_blend(location=(0.0, 0.0, 0.0), rot_z_deg=0.0, target_height=0.68):
    blend_path = os.path.join(RAW_GLB_DIR, "Ukulele_01_1k.blend")
    if not os.path.exists(blend_path):
        return None
    before = set(bpy.context.scene.objects)
    with bpy.data.libraries.load(blend_path, link=False) as (data_from, data_to):
        data_to.objects = [name for name in data_from.objects]
    imported = []
    for obj in data_to.objects:
        if obj is not None and obj.type == "MESH":
            bpy.context.scene.collection.objects.link(obj)
            imported.append(obj)
    if not imported:
        return None

    root = bpy.data.objects.new("Ukulele_Root", None)
    bpy.context.scene.collection.objects.link(root)
    for o in imported:
        o.parent = root
    bpy.context.view_layer.update()
    mins, maxs, dims = compute_world_bbox(imported)
    s = target_height / max(0.05, dims[2])
    root.scale = (s, s, s)
    root.rotation_euler = (0.0, 0.0, math.radians(rot_z_deg))
    bpy.context.view_layer.update()
    mins, maxs, _ = compute_world_bbox(imported)
    cx = 0.5 * (mins[0] + maxs[0])
    cy = 0.5 * (mins[1] + maxs[1])
    root.location = (location[0] - cx, location[1] - cy, location[2] - mins[2])
    bpy.context.view_layer.update()
    return root


def build_architectural_shell(
    room_id,
    floor_color_a,
    floor_color_b,
    wall_color,
    slat_color,
    accent_rgba,
    window_tint=(0.14, 0.24, 0.34, 0.35),
):
    """Builds a cinematic 3/4 architectural room shell with floor at Z=0, back wall at Y=+3.6, left wall at X=-4.2."""
    floor_mat = make_tiled_floor_material(
        f"{room_id}_FloorMat", floor_color_a, floor_color_b, roughness=0.14, metallic=0.15, scale=8.0
    )
    plinth_mat = make_pbr_material(f"{room_id}_PlinthMat", (0.04, 0.045, 0.055, 1.0), roughness=0.35, metallic=0.4)
    wall_mat = make_pbr_material(f"{room_id}_WallMat", wall_color, roughness=0.68, metallic=0.05)
    slat_mat = make_pbr_material(f"{room_id}_SlatMat", slat_color, roughness=0.48, metallic=0.04)
    mullion_mat = make_pbr_material(f"{room_id}_MullionMat", (0.07, 0.075, 0.085, 1.0), roughness=0.28, metallic=0.82)
    glass_mat = make_pbr_material(f"{room_id}_GlassMat", window_tint, roughness=0.06, metallic=0.05, alpha=0.32, ior=1.5)
    cove_led_mat = make_pbr_material(
        f"{room_id}_CoveLedMat",
        accent_rgba,
        roughness=0.2,
        emission_color=accent_rgba,
        emission_strength=4.2,
    )
    warm_led_mat = make_pbr_material(
        f"{room_id}_WarmLedMat",
        (1.0, 0.86, 0.68, 1.0),
        roughness=0.2,
        emission_color=(1.0, 0.84, 0.62, 1.0),
        emission_strength=3.6,
    )

    # Main floor slab: top face strictly at Z = 0.0
    add_box(f"{room_id}_Floor", (8.6, 7.6, 0.16), (0.0, 0.0, -0.08), floor_mat, bevel_width=0.01)
    # Architectural plinth trim around floor
    add_box(f"{room_id}_Plinth", (8.8, 7.8, 0.14), (0.0, 0.0, -0.15), plinth_mat, bevel_width=0.015)

    # Back wall (Y = +3.65, height 3.8m)
    add_box(f"{room_id}_BackWall", (8.6, 0.22, 3.8), (0.0, 3.71, 1.9), wall_mat, bevel_width=0.01)
    # Left wall (X = -4.2, with floor-to-ceiling window opening)
    add_box(f"{room_id}_LeftWallRear", (0.22, 2.2, 3.8), (-4.21, 2.6, 1.9), wall_mat, bevel_width=0.01)
    add_box(f"{room_id}_LeftWallFront", (0.22, 1.4, 3.8), (-4.21, -3.0, 1.9), wall_mat, bevel_width=0.01)
    add_box(f"{room_id}_LeftWindowSill", (0.24, 3.9, 0.28), (-4.21, -0.4, 0.14), mullion_mat, bevel_width=0.01)
    add_box(f"{room_id}_LeftWindowHeader", (0.24, 3.9, 0.35), (-4.21, -0.4, 3.625), mullion_mat, bevel_width=0.01)
    add_box(f"{room_id}_LeftWindowGlass", (0.03, 3.8, 3.2), (-4.21, -0.4, 1.88), glass_mat, bevel_width=0.0)

    # Vertical window mullions
    for wy in (-2.25, -1.0, 0.25, 1.5):
        add_box(f"{room_id}_Mullion_{wy:.2f}", (0.08, 0.06, 3.22), (-4.18, wy, 1.88), mullion_mat, bevel_width=0.005)

    # Acoustic wood/architectural slats on right side of back wall
    for i in range(14):
        sx = 1.45 + i * 0.19
        add_box(f"{room_id}_Slat_{i}", (0.07, 0.06, 3.55), (sx, 3.57, 1.82), slat_mat, bevel_width=0.004)

    # Ceiling soffit overhang along back & left walls + warm linear cove LED strips
    add_box(f"{room_id}_BackSoffit", (8.6, 0.85, 0.18), (0.0, 3.38, 3.71), wall_mat, bevel_width=0.01)
    add_box(f"{room_id}_LeftSoffit", (0.85, 7.6, 0.18), (-3.88, 0.0, 3.71), wall_mat, bevel_width=0.01)

    add_box(f"{room_id}_BackCoveLED", (8.2, 0.035, 0.025), (0.0, 3.56, 3.60), warm_led_mat, bevel_width=0.0)
    add_box(f"{room_id}_LeftCoveLED", (0.035, 7.0, 0.025), (-4.06, 0.0, 3.60), warm_led_mat, bevel_width=0.0)
    add_box(f"{room_id}_FloorCoveLED", (8.2, 0.03, 0.025), (0.0, 3.58, 0.02), cove_led_mat, bevel_width=0.0)

    # Subtle holographic base ring at (X=0.65, Y=-0.65, Z=0.0) -> Three.js (0.65, 0, 0.65)
    holo_x, holo_y = 0.65, -0.65
    ring_rim_mat = make_pbr_material(f"{room_id}_HoloRimMat", (0.10, 0.12, 0.15, 1.0), roughness=0.22, metallic=0.88)
    ring_glow_mat = make_pbr_material(
        f"{room_id}_HoloGlowMat",
        accent_rgba,
        roughness=0.15,
        emission_color=accent_rgba,
        emission_strength=5.0,
    )
    add_cylinder("HologramEmitterBase", 0.56, 0.022, (holo_x, holo_y, 0.011), ring_rim_mat, vertices=64)
    add_torus("HologramEmitterRing", 0.53, 0.014, (holo_x, holo_y, 0.024), ring_glow_mat)

    return {
        "holo_pos": (holo_x, holo_y, 0.022),
        "mullion_mat": mullion_mat,
        "slat_mat": slat_mat,
        "cove_led_mat": cove_led_mat,
        "warm_led_mat": warm_led_mat,
        "glass_mat": glass_mat,
        "wall_mat": wall_mat,
    }


def add_wall_display(name, width, height, location, frame_mat, screen_color, emission_strength=1.8):
    screen_mat = make_pbr_material(
        f"{name}_ScreenMat",
        screen_color,
        roughness=0.12,
        metallic=0.05,
        emission_color=screen_color,
        emission_strength=emission_strength,
    )
    add_box(f"{name}_Frame", (width + 0.08, 0.05, height + 0.08), location, frame_mat, bevel_width=0.008)
    add_box(
        f"{name}_Panel",
        (width, 0.02, height),
        (location[0], location[1] - 0.025, location[2]),
        screen_mat,
        bevel_width=0.0,
    )


def add_shelving_unit(name, location, frame_mat, wood_mat, accent_mat):
    x, y, z = location
    add_box(f"{name}_Back", (1.6, 0.04, 2.2), (x, y + 0.18, z + 1.1), frame_mat, bevel_width=0.005)
    for sx in (x - 0.78, x + 0.78):
        add_box(f"{name}_Side_{sx:.2f}", (0.04, 0.38, 2.2), (sx, y, z + 1.1), frame_mat, bevel_width=0.005)
    for sz in (0.45, 1.0, 1.55, 2.1):
        add_box(f"{name}_Shelf_{sz:.2f}", (1.56, 0.36, 0.035), (x, y, z + sz), wood_mat, bevel_width=0.004)
        add_box(f"{name}_ShelfLED_{sz:.2f}", (1.5, 0.015, 0.012), (x, y + 0.14, z + sz - 0.022), accent_mat, bevel_width=0.0)


def add_designer_table(name, size, location, top_mat, leg_mat):
    w, d, h = size
    x, y, z = location
    add_box(f"{name}_Top", (w, d, 0.045), (x, y, z + h - 0.022), top_mat, bevel_width=0.01)
    for lx in (x - w * 0.42, x + w * 0.42):
        for ly in (y - d * 0.38, y + d * 0.38):
            add_cylinder(f"{name}_Leg_{lx:.2f}_{ly:.2f}", 0.025, h - 0.04, (lx, ly, z + (h - 0.04) * 0.5), leg_mat, 16)


def setup_preview_lighting_and_camera(room_id, accent_rgba):
    scene = bpy.context.scene
    # World ambient
    world = bpy.data.worlds.new(f"{room_id}_World")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.04, 0.05, 0.07, 1.0)
        bg.inputs[1].default_value = 0.8

    # Key light
    key_data = bpy.data.lights.new(name="KeyLight", type="AREA")
    key_data.energy = 320.0
    key_data.size = 3.5
    key_data.color = (1.0, 0.96, 0.92)
    key_obj = bpy.data.objects.new(name="KeyLight", object_data=key_data)
    scene.collection.objects.link(key_obj)
    key_obj.location = (4.5, -4.5, 5.2)
    direction = mathutils.Vector((0.0, 0.5, 1.0)) - key_obj.location
    key_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()

    # Rim light
    rim_data = bpy.data.lights.new(name="RimLight", type="AREA")
    rim_data.energy = 180.0
    rim_data.size = 2.5
    rim_data.color = accent_rgba[:3]
    rim_obj = bpy.data.objects.new(name="RimLight", object_data=rim_data)
    scene.collection.objects.link(rim_obj)
    rim_obj.location = (-3.5, 2.8, 3.2)
    direction_r = mathutils.Vector((0.0, 0.0, 1.0)) - rim_obj.location
    rim_obj.rotation_euler = direction_r.to_track_quat("-Z", "Y").to_euler()

    # Camera matching frontend 3/4 view: Three.js (5.35, 2.55, 10.6) -> Blender (5.35, -10.6, 2.55)
    cam_data = bpy.data.cameras.new("PreviewCamera")
    cam_data.lens = 38.0
    cam_obj = bpy.data.objects.new("PreviewCamera", cam_data)
    scene.collection.objects.link(cam_obj)
    cam_obj.location = (5.35, -10.6, 2.55)
    look_target = mathutils.Vector((-0.1, 1.05, 1.35))
    cam_dir = look_target - cam_obj.location
    cam_obj.rotation_euler = cam_dir.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam_obj


def render_preview(room_id):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    if hasattr(scene, "cycles"):
        scene.cycles.device = "CPU"
        scene.cycles.samples = 16
        scene.cycles.use_denoising = False
    scene.render.resolution_x = 640
    scene.render.resolution_y = 360
    scene.render.image_settings.file_format = "PNG"
    out_png = os.path.join(PREVIEW_DIR, f"{room_id}.png")
    scene.render.filepath = out_png
    bpy.ops.render.render(write_still=True)
    print(f"[PREVIEW] Rendered {out_png}", flush=True)


def export_room_glb(room_id):
    # Remove preview camera & lights before exporting clean room GLB
    for obj in list(bpy.context.scene.objects):
        if obj.type in ("CAMERA", "LIGHT"):
            bpy.data.objects.remove(obj, do_unlink=True)

    out_path = os.path.join(OUT_ROOMS_DIR, f"{room_id}.glb")
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_draco_position_quantization=14,
        export_draco_normal_quantization=10,
        export_draco_texcoord_quantization=12,
        export_materials="EXPORT",
    )
    size_mb = os.path.getsize(out_path) / (1024 * 1024)
    print(f"[EXPORT] {out_path} ({size_mb:.2f} MB)", flush=True)


def build_medical_room():
    reset_scene()
    accent = (0.18, 0.83, 0.75, 1.0)
    shell = build_architectural_shell(
        "medical",
        floor_color_a=(0.07, 0.10, 0.12, 1.0),
        floor_color_b=(0.09, 0.13, 0.15, 1.0),
        wall_color=(0.11, 0.14, 0.17, 1.0),
        slat_color=(0.45, 0.34, 0.25, 1.0),
        accent_rgba=accent,
    )
    desk_mat = make_pbr_material("MedDesk", (0.88, 0.90, 0.92, 1.0), roughness=0.22, metallic=0.05)
    oak_mat = make_pbr_material("MedOak", (0.50, 0.37, 0.27, 1.0), roughness=0.45)

    # Consultation desk & diagnostic wall display
    add_designer_table("MedConsultDesk", (2.1, 0.85, 0.76), (-1.45, 1.55, 0.0), desk_mat, shell["mullion_mat"])
    add_wall_display("MedTelemetryDisplay", 2.4, 1.25, (-1.1, 3.55, 1.95), shell["mullion_mat"], (0.08, 0.45, 0.52, 1.0), 1.6)
    add_shelving_unit("MedSupplyShelf", (-3.3, 2.3, 0.0), shell["mullion_mat"], oak_mat, shell["cove_led_mat"])

    # Real GLB assets
    import_and_normalize_glb(
        os.path.join(RAW_GLB_DIR, "modern_red_swivel_armchair_-_3d_sofa_chair.glb"),
        "MedChair",
        target_height=0.92,
        location=(-1.45, 0.45, 0.0),
        rot_z_deg=25.0,
        max_verts=20000,
    )
    import_and_normalize_glb(
        os.path.join(RAW_GLB_DIR, "apple_ipad_pro_2020.glb"),
        "MedTablet",
        target_max_dim=0.30,
        location=(-1.25, 1.48, 0.76),
        rot_z_deg=-18.0,
        max_verts=18000,
    )
    import_and_normalize_glb(
        os.path.join(RAW_GLB_DIR, "3d_female_dalia_casual_wear.glb"),
        "MedAvatar",
        target_height=1.70,
        location=shell["holo_pos"],
        rot_z_deg=-25.0,
        rot_x_deg=90.0,
        max_verts=30000,
    )

    setup_preview_lighting_and_camera("medical", accent)
    render_preview("medical")
    export_room_glb("medical")


def build_travel_room():
    reset_scene()
    accent = (0.22, 0.74, 0.97, 1.0)
    shell = build_architectural_shell(
        "travel",
        floor_color_a=(0.12, 0.09, 0.07, 1.0),
        floor_color_b=(0.15, 0.11, 0.08, 1.0),
        wall_color=(0.10, 0.13, 0.18, 1.0),
        slat_color=(0.35, 0.25, 0.18, 1.0),
        accent_rgba=accent,
    )
    stone_mat = make_pbr_material("TravelStone", (0.22, 0.23, 0.25, 1.0), roughness=0.25, metallic=0.1)
    brass_mat = make_pbr_material("TravelBrass", (0.78, 0.60, 0.30, 1.0), roughness=0.24, metallic=0.88)
    globe_mat = make_pbr_material(
        "TravelGlobe", (0.08, 0.45, 0.75, 1.0), roughness=0.15, emission_color=(0.12, 0.65, 0.98, 1.0), emission_strength=2.2
    )

    add_designer_table("TravelCoffeeTable", (1.6, 0.9, 0.44), (-1.2, 0.6, 0.0), stone_mat, brass_mat)
    add_wall_display("TravelAtlasDisplay", 2.8, 1.45, (-0.9, 3.55, 1.95), shell["mullion_mat"], (0.06, 0.28, 0.55, 1.0), 1.8)
    add_shelving_unit("TravelCredenza", (-3.3, 2.2, 0.0), shell["mullion_mat"], stone_mat, shell["cove_led_mat"])

    # Architectural globe pedestal
    add_cylinder("GlobePedestal", 0.34, 0.88, (-2.6, 2.1, 0.44), stone_mat, 32)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.28, location=(-2.6, 2.1, 1.24))
    globe = bpy.context.active_object
    globe.name = "TravelGlobeSphere"
    globe.data.materials.append(globe_mat)
    add_torus("GlobeOrbitRing", 0.36, 0.01, (-2.6, 2.1, 1.24), brass_mat)

    import_and_normalize_glb(
        os.path.join(RAW_GLB_DIR, "modern_red_swivel_armchair_-_3d_sofa_chair.glb"),
        "TravelChair",
        target_height=0.92,
        location=(-2.35, -0.35, 0.0),
        rot_z_deg=45.0,
        max_verts=20000,
    )
    import_and_normalize_glb(
        os.path.join(RAW_GLB_DIR, "apple_ipad_pro_2020.glb"),
        "TravelTablet",
        target_max_dim=0.30,
        location=(-1.05, 0.55, 0.44),
        rot_z_deg=15.0,
        max_verts=18000,
    )
    import_and_normalize_glb(
        os.path.join(RAW_GLB_DIR, "i6dwxcka.glb"),
        "TravelAvatar",
        target_height=1.70,
        location=shell["holo_pos"],
        rot_z_deg=-25.0,
        max_verts=26000,
    )

    setup_preview_lighting_and_camera("travel", accent)
    render_preview("travel")
    export_room_glb("travel")


def build_pet_room():
    reset_scene()
    accent = (0.96, 0.62, 0.04, 1.0)
    shell = build_architectural_shell(
        "pet",
        floor_color_a=(0.28, 0.21, 0.15, 1.0),
        floor_color_b=(0.32, 0.24, 0.17, 1.0),
        wall_color=(0.14, 0.17, 0.15, 1.0),
        slat_color=(0.48, 0.36, 0.24, 1.0),
        accent_rgba=accent,
    )
    oak_mat = make_pbr_material("PetOak", (0.52, 0.38, 0.26, 1.0), roughness=0.45)
    bed_mat = make_pbr_material("PetBedMat", (0.20, 0.25, 0.28, 1.0), roughness=0.85)
    turf_mat = make_pbr_material("PetTurfMat", (0.14, 0.32, 0.18, 1.0), roughness=0.90)

    # Cozy pet lounge pad & care shelf
    add_cylinder("PetBedCushion", 0.68, 0.10, (-1.15, 0.45, 0.05), bed_mat, 48)
    add_box("PetPlayMat", (1.8, 1.4, 0.02), (-1.15, 0.45, 0.01), turf_mat, bevel_width=0.005)
    add_shelving_unit("PetCareShelf", (-3.3, 2.2, 0.0), shell["mullion_mat"], oak_mat, shell["warm_led_mat"])
    add_wall_display("PetHealthDisplay", 2.2, 1.15, (-1.0, 3.55, 1.95), shell["mullion_mat"], (0.35, 0.24, 0.08, 1.0), 1.4)

    import_and_normalize_glb(
        os.path.join(RAW_GLB_DIR, "patient_pup_dog.glb"),
        "PetDog",
        target_height=0.58,
        location=(-1.15, 0.45, 0.10),
        rot_z_deg=-32.0,
        max_verts=28000,
    )
    import_and_normalize_glb(
        os.path.join(RAW_GLB_DIR, "modern_red_swivel_armchair_-_3d_sofa_chair.glb"),
        "PetChair",
        target_height=0.92,
        location=(-2.5, 0.1, 0.0),
        rot_z_deg=40.0,
        max_verts=20000,
    )
    import_and_normalize_glb(
        os.path.join(RAW_GLB_DIR, "3d_female_dalia_casual_wear.glb"),
        "PetAvatar",
        target_height=1.70,
        location=shell["holo_pos"],
        rot_z_deg=-25.0,
        rot_x_deg=90.0,
        max_verts=30000,
    )

    setup_preview_lighting_and_camera("pet", accent)
    render_preview("pet")
    export_room_glb("pet")


def build_music_room():
    reset_scene()
    accent = (0.98, 0.55, 0.22, 1.0)
    shell = build_architectural_shell(
        "music",
        floor_color_a=(0.14, 0.10, 0.08, 1.0),
        floor_color_b=(0.17, 0.12, 0.09, 1.0),
        wall_color=(0.09, 0.09, 0.11, 1.0),
        slat_color=(0.42, 0.28, 0.18, 1.0),
        accent_rgba=accent,
    )
    desk_mat = make_pbr_material("MusicDesk", (0.12, 0.12, 0.14, 1.0), roughness=0.28, metallic=0.2)
    walnut_mat = make_pbr_material("MusicWalnut", (0.32, 0.20, 0.12, 1.0), roughness=0.4)

    add_designer_table("StudioProducerDesk", (2.3, 0.9, 0.76), (-1.2, 2.2, 0.0), walnut_mat, shell["mullion_mat"])
    add_wall_display("MusicDAWDisplay", 2.4, 1.15, (-1.2, 3.55, 1.95), shell["mullion_mat"], (0.48, 0.22, 0.06, 1.0), 1.7)
    add_shelving_unit("VinylShelf", (-3.3, 2.2, 0.0), shell["mullion_mat"], walnut_mat, shell["warm_led_mat"])

    # Studio monitor speakers on desk
    for idx, sx in enumerate((-2.05, -0.35)):
        import_and_normalize_glb(
            os.path.join(RAW_GLB_DIR, "speaker_black_secondary.glb"),
            f"StudioMonitor_{idx}",
            target_height=0.34,
            location=(sx, 2.35, 0.76),
            rot_z_deg=15.0 if idx == 0 else -15.0,
            max_verts=8000,
        )

    import_and_normalize_glb(
        os.path.join(RAW_GLB_DIR, "apple_ipad_pro_2020.glb"),
        "MusicControllerTablet",
        target_max_dim=0.30,
        location=(-1.2, 2.05, 0.76),
        rot_z_deg=0.0,
        max_verts=18000,
    )
    import_ukulele_blend(location=(-2.55, 1.25, 0.0), rot_z_deg=25.0, target_height=0.72)
    import_and_normalize_glb(
        os.path.join(RAW_GLB_DIR, "modern_red_swivel_armchair_-_3d_sofa_chair.glb"),
        "MusicChair",
        target_height=0.92,
        location=(-1.2, 0.85, 0.0),
        rot_z_deg=180.0,
        max_verts=20000,
    )
    import_and_normalize_glb(
        os.path.join(RAW_GLB_DIR, "i6dwxcka.glb"),
        "MusicAvatar",
        target_height=1.70,
        location=shell["holo_pos"],
        rot_z_deg=-25.0,
        max_verts=26000,
    )

    setup_preview_lighting_and_camera("music", accent)
    render_preview("music")
    export_room_glb("music")


def build_video_room():
    reset_scene()
    accent = (0.95, 0.28, 0.42, 1.0)
    shell = build_architectural_shell(
        "video",
        floor_color_a=(0.06, 0.06, 0.08, 1.0),
        floor_color_b=(0.08, 0.08, 0.11, 1.0),
        wall_color=(0.08, 0.08, 0.10, 1.0),
        slat_color=(0.24, 0.16, 0.16, 1.0),
        accent_rgba=accent,
    )
    credenza_mat = make_pbr_material("CinemaCredenza", (0.10, 0.10, 0.12, 1.0), roughness=0.24, metallic=0.25)

    # Wide cinema screen & media credenza
    add_wall_display("CinemaScreen", 3.6, 1.85, (-1.1, 3.55, 1.95), shell["mullion_mat"], (0.35, 0.09, 0.18, 1.0), 2.1)
    add_box("MediaCredenza", (3.2, 0.55, 0.46), (-1.1, 3.25, 0.23), credenza_mat, bevel_width=0.01)
    add_designer_table("CinemaSnackTable", (1.2, 0.65, 0.42), (-1.1, 1.35, 0.0), credenza_mat, shell["mullion_mat"])

    for idx, sx in enumerate((-2.85, 0.65)):
        import_and_normalize_glb(
            os.path.join(RAW_GLB_DIR, "speaker_black_secondary.glb"),
            f"CinemaSpeaker_{idx}",
            target_height=0.46,
            location=(sx, 3.22, 0.46),
            rot_z_deg=12.0 if idx == 0 else -12.0,
            max_verts=8000,
        )

    import_and_normalize_glb(
        os.path.join(RAW_GLB_DIR, "modern_red_swivel_armchair_-_3d_sofa_chair.glb"),
        "CinemaChairLeft",
        target_height=0.94,
        location=(-2.1, 0.45, 0.0),
        rot_z_deg=170.0,
        max_verts=20000,
    )
    import_and_normalize_glb(
        os.path.join(RAW_GLB_DIR, "apple_ipad_pro_2020.glb"),
        "CinemaRemoteTablet",
        target_max_dim=0.28,
        location=(-1.1, 1.35, 0.42),
        rot_z_deg=10.0,
        max_verts=18000,
    )
    import_and_normalize_glb(
        os.path.join(RAW_GLB_DIR, "dummy_girl.glb"),
        "VideoAvatar",
        target_height=1.70,
        location=shell["holo_pos"],
        rot_z_deg=-25.0,
        max_verts=20000,
    )

    setup_preview_lighting_and_camera("video", accent)
    render_preview("video")
    export_room_glb("video")


def build_aigameria_room():
    reset_scene()
    accent = (0.55, 0.36, 0.96, 1.0)
    shell = build_architectural_shell(
        "aigameria",
        floor_color_a=(0.05, 0.06, 0.09, 1.0),
        floor_color_b=(0.07, 0.08, 0.12, 1.0),
        wall_color=(0.07, 0.08, 0.12, 1.0),
        slat_color=(0.14, 0.15, 0.22, 1.0),
        accent_rgba=accent,
    )
    desk_mat = make_pbr_material("GamingDesk", (0.09, 0.10, 0.14, 1.0), roughness=0.20, metallic=0.35)

    # VIP Gaming Desk & dual curved/wide displays
    add_designer_table("GamingDesk", (2.6, 0.9, 0.76), (-1.2, 2.35, 0.0), desk_mat, shell["mullion_mat"])
    add_wall_display("GamingMainDisplay", 2.5, 1.25, (-1.2, 3.55, 1.95), shell["mullion_mat"], (0.24, 0.12, 0.52, 1.0), 2.0)
    add_shelving_unit("GamingTrophyShelf", (-3.3, 2.2, 0.0), shell["mullion_mat"], desk_mat, shell["cove_led_mat"])

    # Real gaming consoles & peripherals from raw_glb
    import_and_normalize_glb(
        os.path.join(RAW_GLB_DIR, "ps5.glb"),
        "GamingPS5",
        target_max_dim=0.40,
        location=(-2.15, 2.40, 0.76),
        rot_z_deg=-20.0,
        max_verts=22000,
    )
    import_and_normalize_glb(
        os.path.join(RAW_GLB_DIR, "xbox_series_x_console.glb"),
        "GamingXboxSeriesX",
        target_height=0.32,
        location=(-0.25, 2.40, 0.76),
        rot_z_deg=20.0,
        max_verts=18000,
    )
    import_and_normalize_glb(
        os.path.join(RAW_GLB_DIR, "xbox_controller.glb"),
        "GamingXboxController",
        target_max_dim=0.18,
        location=(-1.15, 2.05, 0.76),
        rot_z_deg=12.0,
        max_verts=12000,
    )
    import_and_normalize_glb(
        os.path.join(RAW_GLB_DIR, "modern_red_swivel_armchair_-_3d_sofa_chair.glb"),
        "GamingLoungeChair",
        target_height=0.94,
        location=(-1.25, 0.85, 0.0),
        rot_z_deg=165.0,
        max_verts=20000,
    )
    import_and_normalize_glb(
        os.path.join(RAW_GLB_DIR, "3d_female_dalia_casual_wear.glb"),
        "GameriaAvatar",
        target_height=1.70,
        location=shell["holo_pos"],
        rot_z_deg=-25.0,
        rot_x_deg=90.0,
        max_verts=30000,
    )

    setup_preview_lighting_and_camera("aigameria", accent)
    render_preview("aigameria")
    export_room_glb("aigameria")


def main():
    builders = [
        ("medical", build_medical_room),
        ("travel", build_travel_room),
        ("pet", build_pet_room),
        ("music", build_music_room),
        ("video", build_video_room),
        ("aigameria", build_aigameria_room),
    ]
    only = [a for a in sys.argv if a in dict(builders)]
    for room_id, fn in builders:
        if only and room_id not in only:
            continue
        print(f"=== Building room: {room_id} ===", flush=True)
        fn()
    print("=== All rooms built successfully ===", flush=True)


if __name__ == "__main__":
    main()
