"""Headless Blender pipeline to convert Mixamo FBX & existing GLB characters into normalized,
grounded (Y=0 in glTF) animated GLBs in public/models/characters/.

Usage:
    blender --background --python scripts/process_characters_blender.py
"""

import math
import os
import bpy
import mathutils

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
MIXAMO_RAW_DIR = os.path.join(REPO_ROOT, "assets", "mixamo_raw")
AVATARS_DIR = os.path.join(REPO_ROOT, "public", "models", "avatars")
RAW_GLB_DIR = os.path.join(REPO_ROOT, "assets", "raw_glb")
OUT_CHARS_DIR = os.path.join(REPO_ROOT, "public", "models", "characters")

os.makedirs(MIXAMO_RAW_DIR, exist_ok=True)
os.makedirs(OUT_CHARS_DIR, exist_ok=True)

EXPECTED_MIXAMO_CLIPS = ["Idle.fbx", "Talking.fbx", "Sitting.fbx", "Presenting.fbx", "Walking.fbx"]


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


def process_character(src_path, out_name, target_height=1.70, preserve_rig=True):
    if not os.path.exists(src_path):
        print(f"[SKIP] Missing {src_path}", flush=True)
        return

    reset_scene()
    try:
        if src_path.lower().endswith(".fbx"):
            bpy.ops.import_scene.fbx(filepath=src_path)
        else:
            bpy.ops.import_scene.gltf(filepath=src_path)
    except Exception as e:
        print(f"[ERROR] Failed importing {os.path.basename(src_path)}: {e}", flush=True)
        return

    # Remove cameras, lights, and Sketchfab skybox icospheres
    for o in list(bpy.context.scene.objects):
        if o.type in ("CAMERA", "LIGHT") or (
            o.type == "MESH" and o.name.startswith("Icosphere") and len(o.data.vertices) <= 100
        ):
            bpy.data.objects.remove(o, do_unlink=True)

    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    if not meshes:
        print(f"[SKIP] No meshes in {src_path}", flush=True)
        return

    top_objects = [o for o in bpy.context.scene.objects if o.parent is None]
    root = bpy.data.objects.new("CharacterRoot", None)
    bpy.context.scene.collection.objects.link(root)
    for o in top_objects:
        o.parent = root

    bpy.context.view_layer.update()
    mins, maxs, dims = compute_vertex_bbox(meshes)

    # If mesh was exported lying along Y (e.g. Dalia static mesh without armature), stand it up
    if not bpy.data.actions and dims[1] > dims[2] * 1.6:
        root.rotation_euler = (math.radians(90.0), 0.0, 0.0)
        bpy.context.view_layer.update()
        mins, maxs, dims = compute_vertex_bbox(meshes)

    if dims[2] > 1e-5:
        s = target_height / dims[2]
        root.scale = (s, s, s)
        bpy.context.view_layer.update()
        mins, maxs, _ = compute_vertex_bbox(meshes)

    cx = 0.5 * (mins[0] + maxs[0])
    cy = 0.5 * (mins[1] + maxs[1])
    root.location = (-cx, -cy, -mins[2])
    bpy.context.view_layer.update()

    out_path = os.path.join(OUT_CHARS_DIR, out_name)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_yup=True,
        export_animations=True,
        export_nla_strips=True,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_materials="EXPORT",
    )
    actions = [a.name for a in bpy.data.actions]
    mb = os.path.getsize(out_path) / (1024 * 1024)
    print(f"[CHAR] {out_name} ({mb:.2f} MB) animations={actions}", flush=True)


def main():
    print("=== Checking assets/mixamo_raw/ for Mixamo FBX/GLB files ===", flush=True)
    raw_files = [
        f for f in os.listdir(MIXAMO_RAW_DIR)
        if f.lower().endswith((".fbx", ".glb"))
    ]
    missing = [f for f in EXPECTED_MIXAMO_CLIPS if f not in raw_files]
    if missing:
        print(
            f"[MIXAMO] Note: Mixamo requires interactive Adobe login; missing in assets/mixamo_raw/: {missing}. "
            "Using embedded skeletal AnimationClips + procedural breathing/look-at fallback.",
            flush=True,
        )

    for fn in sorted(raw_files):
        out_name = os.path.splitext(fn)[0].lower() + ".glb"
        process_character(os.path.join(MIXAMO_RAW_DIR, fn), out_name, target_height=1.70)

    # Normalize & export animated skeletal characters from public/models/avatars/
    animated_avatars = [
        ("Soldier.glb", "soldier_animated.glb", 1.74),
        ("Xbot.glb", "xbot_animated.glb", 1.72),
        ("Michelle.glb", "michelle_animated.glb", 1.68),
        ("RobotExpressive.glb", "robot_animated.glb", 1.58),
    ]
    for src_fn, out_fn, h in animated_avatars:
        process_character(os.path.join(AVATARS_DIR, src_fn), out_fn, target_height=h)

    print("=== Character processing complete ===", flush=True)


if __name__ == "__main__":
    main()
