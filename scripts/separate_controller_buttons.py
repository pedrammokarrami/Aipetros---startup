"""Headless Blender script to separate merged controller/mouse/keyboard meshes into
distinct named physical button/trigger/stick/keycap parts with clean local origins.

Usage:
    blender --background --python scripts/separate_controller_buttons.py
"""

import os
import bpy
import mathutils

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
MODELS_DIR = os.path.join(REPO_ROOT, "public", "models")
PROPS_DIR = os.path.join(MODELS_DIR, "props")


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def separate_and_center_origins():
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for m in meshes:
        m.select_set(True)
    if meshes:
        bpy.context.view_layer.objects.active = meshes[0]
        bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    for m in list(bpy.data.objects):
        if m.type != "MESH":
            continue
        bpy.ops.object.select_all(action="DESELECT")
        m.select_set(True)
        bpy.context.view_layer.objects.active = m
        try:
            bpy.ops.mesh.separate(type="LOOSE")
        except Exception:
            pass

    parts = [o for o in bpy.data.objects if o.type == "MESH" and len(o.data.vertices) > 0]
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        p.select_set(True)
    if parts:
        bpy.context.view_layer.objects.active = parts[0]
        bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="BOUNDS")
    bpy.context.view_layer.update()
    return parts


def get_bounds_info(parts):
    all_pts = [p.matrix_world @ v.co for p in parts for v in p.data.vertices]
    xs = [pt.x for pt in all_pts]
    ys = [pt.y for pt in all_pts]
    zs = [pt.z for pt in all_pts]
    min_v = mathutils.Vector((min(xs), min(ys), min(zs)))
    max_v = mathutils.Vector((max(xs), max(ys), max(zs)))
    size = max_v - min_v
    center = (min_v + max_v) * 0.5
    return min_v, max_v, size, center


def assign_closest_targets(parts, target_norm_points, min_v, size, prefix=""):
    """Assign each canonical target name to the closest small separated mesh part."""
    used = set()
    # Filter out the huge main body shell (> 45% of total width)
    candidates = []
    for p in parts:
        p_xs = [(p.matrix_world @ v.co).x for v in p.data.vertices]
        p_w = max(p_xs) - min(p_xs)
        if p_w < size.x * 0.45:
            candidates.append(p)

    assigned = []
    for target_name, (nx, ny, nz) in target_norm_points.items():
        target_pt = mathutils.Vector((
            min_v.x + nx * size.x,
            min_v.y + ny * size.y,
            min_v.z + nz * size.z,
        ))
        best_p = None
        best_d = 1e9
        for p in candidates:
            if p in used:
                continue
            d = (p.location - target_pt).length
            if d < best_d:
                best_d = d
                best_p = p
        if best_p is not None and best_d < size.length * 0.25:
            best_p.name = target_name
            used.add(best_p)
            assigned.append((target_name, round(best_d, 4)))
    print(f"[{prefix}] Separated {len(parts)} parts, assigned {len(assigned)}: {assigned}", flush=True)


def process_ps5():
    src = os.path.join(MODELS_DIR, "ps5-dualsense.glb")
    out = os.path.join(MODELS_DIR, "ps5-dualsense-rigged.glb")
    if not os.path.exists(src):
        return
    reset_scene()
    bpy.ops.import_scene.gltf(filepath=src)
    parts = separate_and_center_origins()
    min_v, _, size, _ = get_bounds_info(parts)

    # Normalized (0..1) target positions on DualSense (X=left-right, Y=bottom-top, Z=back-front)
    targets = {
        "BTN_L1": (0.20, 0.82, 0.78),
        "BTN_R1": (0.80, 0.82, 0.78),
        "BTN_L2": (0.20, 0.78, 0.48),
        "BTN_R2": (0.80, 0.78, 0.48),
        "BTN_CROSS": (0.76, 0.30, 0.78),
        "BTN_CIRCLE": (0.83, 0.36, 0.78),
        "BTN_SQUARE": (0.69, 0.36, 0.78),
        "BTN_TRIANGLE": (0.76, 0.44, 0.78),
        "STICK_L": (0.36, 0.37, 0.90),
        "STICK_R": (0.64, 0.37, 0.90),
        "DPAD_UP": (0.22, 0.44, 0.78),
        "DPAD_DOWN": (0.22, 0.28, 0.78),
        "DPAD_LEFT": (0.15, 0.36, 0.78),
        "DPAD_RIGHT": (0.29, 0.36, 0.78),
        "TOUCHPAD": (0.50, 0.80, 0.86),
    }
    assign_closest_targets(parts, targets, min_v, size, "PS5")
    bpy.ops.export_scene.gltf(
        filepath=out,
        export_format="GLB",
        export_yup=True,
        export_draco_mesh_compression_enable=False,
    )


def process_xbox():
    src = os.path.join(MODELS_DIR, "xbox-controller.glb")
    out = os.path.join(MODELS_DIR, "xbox-controller-rigged.glb")
    if not os.path.exists(src):
        return
    reset_scene()
    bpy.ops.import_scene.gltf(filepath=src)
    parts = separate_and_center_origins()
    min_v, _, size, _ = get_bounds_info(parts)

    targets = {
        "BTN_LB": (0.20, 0.85, 0.78),
        "BTN_RB": (0.80, 0.85, 0.78),
        "BTN_LT": (0.20, 0.92, 0.45),
        "BTN_RT": (0.80, 0.92, 0.45),
        "BTN_A": (0.78, 0.48, 0.75),
        "BTN_B": (0.84, 0.56, 0.75),
        "BTN_X": (0.72, 0.56, 0.75),
        "BTN_Y": (0.78, 0.64, 0.75),
        "STICK_L": (0.22, 0.62, 0.80),
        "STICK_R": (0.64, 0.38, 0.80),
    }
    assign_closest_targets(parts, targets, min_v, size, "XBOX")
    bpy.ops.export_scene.gltf(
        filepath=out,
        export_format="GLB",
        export_yup=True,
        export_draco_mesh_compression_enable=False,
    )


def process_kbm():
    src = os.path.join(PROPS_DIR, "rgb_keyboard_and_mouse.glb")
    out = os.path.join(MODELS_DIR, "pc-keyboard-mouse.glb")
    if not os.path.exists(src):
        return
    reset_scene()
    bpy.ops.import_scene.gltf(filepath=src)
    parts = separate_and_center_origins()
    min_v, _, size, _ = get_bounds_info(parts)

    targets = {
        "KEY_W": (0.20, 0.58, 0.65),
        "KEY_A": (0.16, 0.48, 0.65),
        "KEY_S": (0.20, 0.48, 0.65),
        "KEY_D": (0.24, 0.48, 0.65),
        "KEY_E": (0.24, 0.58, 0.65),
        "KEY_Q": (0.16, 0.58, 0.65),
        "KEY_R": (0.28, 0.58, 0.65),
        "KEY_SPACE": (0.30, 0.25, 0.65),
        "KEY_SHIFT": (0.10, 0.36, 0.65),
        "KEY_CTRL": (0.10, 0.25, 0.65),
        "KEY_TAB": (0.10, 0.58, 0.65),
        "BTN_LMB": (0.82, 0.68, 0.55),
        "BTN_RMB": (0.90, 0.68, 0.55),
    }
    assign_closest_targets(parts, targets, min_v, size, "KBM")
    bpy.ops.export_scene.gltf(
        filepath=out,
        export_format="GLB",
        export_yup=True,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
    )


def main():
    process_ps5()
    process_xbox()
    print("=== Separated PS5 & Xbox controller button meshes ===", flush=True)


if __name__ == "__main__":
    main()
