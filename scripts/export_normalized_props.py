"""Headless Blender script to normalize and export modular prop/character GLBs into public/models/props/.

Usage:
    blender --background --python scripts/export_normalized_props.py
"""

import math
import os
import bpy
import mathutils

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
RAW_DIR = os.path.join(REPO_ROOT, "assets", "raw_glb")
OUT_DIR = os.path.join(REPO_ROOT, "public", "models", "props")
os.makedirs(OUT_DIR, exist_ok=True)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    bpy.context.scene.unit_settings.scale_length = 1.0


def compute_vertex_bbox(meshes):
    mins = [1e9, 1e9, 1e9]
    maxs = [-1e9, -1e9, -1e9]
    found = False
    for o in meshes:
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
    return tuple(mins), tuple(maxs), (maxs[0] - mins[0], maxs[1] - mins[1], maxs[2] - mins[2])


def decimate_meshes(meshes, max_verts=22000):
    total = sum(len(o.data.vertices) for o in meshes)
    if total <= max_verts or total == 0:
        return
    ratio = max(0.08, min(0.95, max_verts / float(total)))
    for o in meshes:
        if len(o.data.vertices) < 1200:
            continue
        bpy.context.view_layer.objects.active = o
        mod = o.modifiers.new(name="DecimateProp", type="DECIMATE")
        mod.ratio = ratio
        mod.use_collapse_triangulate = True
        try:
            bpy.ops.object.modifier_apply(modifier=mod.name)
        except Exception:
            o.modifiers.remove(mod)


def export_prop(src_name, out_name, target_height=None, target_max_dim=None, rot_x_deg=0.0, max_verts=22000):
    src_path = os.path.join(RAW_DIR, src_name)
    out_path = os.path.join(OUT_DIR, out_name)
    if not os.path.exists(src_path):
        print(f"[SKIP] Missing {src_name}", flush=True)
        return

    reset_scene()
    try:
        if src_name.endswith(".blend"):
            with bpy.data.libraries.load(src_path, link=False) as (df, dt):
                dt.objects = [n for n in df.objects]
            for obj in dt.objects:
                if obj is not None and obj.type == "MESH":
                    bpy.context.scene.collection.objects.link(obj)
        else:
            bpy.ops.import_scene.gltf(filepath=src_path)
    except Exception as e:
        print(f"[SKIP] Failed {src_name}: {e}", flush=True)
        return

    meshes = []
    for o in list(bpy.context.scene.objects):
        if o.type in ("CAMERA", "LIGHT") or (o.type == "MESH" and o.name.startswith("Icosphere") and len(o.data.vertices) <= 100):
            bpy.data.objects.remove(o, do_unlink=True)
        elif o.type == "MESH":
            meshes.append(o)

    if not meshes:
        return

    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    for o in list(bpy.context.scene.objects):
        if o.type != "MESH":
            bpy.data.objects.remove(o, do_unlink=True)

    decimate_meshes(meshes, max_verts=max_verts)

    root = bpy.data.objects.new("PropRoot", None)
    bpy.context.scene.collection.objects.link(root)
    for o in meshes:
        o.parent = root

    if rot_x_deg != 0.0:
        root.rotation_euler = (math.radians(rot_x_deg), 0.0, 0.0)
    bpy.context.view_layer.update()

    mins, maxs, dims = compute_vertex_bbox(meshes)
    if target_height is not None and dims[2] > 1e-5:
        s = target_height / dims[2]
    elif target_max_dim is not None and max(dims) > 1e-5:
        s = target_max_dim / max(dims)
    else:
        s = 1.0

    root.scale = (s, s, s)
    bpy.context.view_layer.update()
    mins, maxs, _ = compute_vertex_bbox(meshes)
    cx = 0.5 * (mins[0] + maxs[0])
    cy = 0.5 * (mins[1] + maxs[1])
    root.location = (-cx, -cy, -mins[2])
    bpy.context.view_layer.update()

    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_materials="EXPORT",
    )
    mb = os.path.getsize(out_path) / (1024 * 1024)
    print(f"[PROP] {out_name} ({mb:.2f} MB)", flush=True)


def main():
    jobs = [
        ("3d_female_dalia_casual_wear.glb", "dalia.glb", 1.70, None, 90.0, 22000),
        ("i6dwxcka.glb", "advisor.glb", 1.70, None, 0.0, 20000),
        ("dummy_girl.glb", "casual_guest.glb", 1.68, None, 0.0, 18000),
        ("bdzudph4.glb", "coach_tactical.glb", 1.75, None, 0.0, 20000),
        ("patient_pup_dog.glb", "dog.glb", 0.56, None, 0.0, 20000),
        ("modern_red_swivel_armchair_-_3d_sofa_chair.glb", "armchair.glb", 0.92, None, 0.0, 16000),
        ("ps5.glb", "ps5.glb", None, 0.40, 0.0, 18000),
        ("xbox_series_x_console.glb", "xbox_series_x.glb", 0.32, None, 0.0, 15000),
        ("xbox_controller.glb", "xbox_controller.glb", None, 0.18, 0.0, 10000),
        ("apple_ipad_pro_2020.glb", "ipad_pro.glb", None, 0.30, 0.0, 14000),
        ("speaker_black_secondary.glb", "studio_speaker.glb", 0.36, None, 0.0, 8000),
        ("Ukulele_01_1k.blend", "ukulele.glb", 0.70, None, 0.0, 12000),
    ]
    for src, out, th, tmd, rx, mv in jobs:
        export_prop(src, out, th, tmd, rx, mv)


if __name__ == "__main__":
    main()
