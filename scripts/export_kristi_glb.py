"""Headless Blender script to relink & pack Kristi_textures.rar into kristi.glb.

Usage:
    blender --background assets/raw_glb/Kristi.blend --python scripts/export_kristi_glb.py
"""

import math
import os
import re
import bpy
import mathutils

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
TEX_ROOT = os.path.join(REPO_ROOT, "assets", "raw_glb", "Kristi_textures")
OUT_GLB = os.path.join(REPO_ROOT, "public", "models", "characters", "kristi.glb")
PREVIEW_PNG = os.path.join(REPO_ROOT, "assets", "renders_preview", "kristi_preview.png")

os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
os.makedirs(os.path.dirname(PREVIEW_PNG), exist_ok=True)


def build_texture_map():
    tmap = {}
    for root, _, files in os.walk(TEX_ROOT):
        for f in files:
            tmap[f.lower()] = os.path.join(root, f)
    return tmap


def relink_and_pack_textures():
    tmap = build_texture_map()
    relinked = 0
    for img in list(bpy.data.images):
        if img.source not in ("FILE", "GENERATED") or "kiara_interior" in img.name.lower():
            continue
        raw_name = os.path.basename(img.filepath.replace("\\", "/")) or img.name
        clean_name = re.sub(r"\.\d{3}$", "", raw_name).lower()
        fallback_name = re.sub(r"\.\d{3}$", "", img.name).lower()
        target = tmap.get(clean_name) or tmap.get(fallback_name)
        if target and os.path.exists(target):
            img.filepath = target
            try:
                img.reload()
                if img.size[0] > 1024 or img.size[1] > 1024:
                    img.scale(1024, 1024)
                img.pack()
                relinked += 1
            except Exception as e:
                print(f"[WARN] Could not pack {target}: {e}", flush=True)
    print(f"[TEXTURES] Relinked & packed {relinked} textures", flush=True)


def normalize_and_ground():
    # Remove any lights/cameras from source .blend
    for o in list(bpy.data.objects):
        if o.type in ("CAMERA", "LIGHT"):
            bpy.data.objects.remove(o, do_unlink=True)

    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    total_polys = sum(len(m.data.polygons) for m in meshes)
    print(f"[MESH] {len(meshes)} meshes, {total_polys} total polygons", flush=True)

    # Apply transforms cleanly
    bpy.ops.object.select_all(action="DESELECT")
    for m in meshes:
        m.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    # Light decimate only on ultra-dense meshes (> 25k polys) for smooth mobile WebGL
    for m in meshes:
        poly_cnt = len(m.data.polygons)
        if poly_cnt > 25000:
            ratio = max(0.18, min(0.55, 18000.0 / poly_cnt))
            dec = m.modifiers.new("MobileDecimate", "DECIMATE")
            dec.ratio = ratio
            bpy.context.view_layer.objects.active = m
            bpy.ops.object.modifier_apply(modifier=dec.name)

    after_polys = sum(len(m.data.polygons) for m in meshes)
    print(f"[MESH] Optimized to {after_polys} total polygons", flush=True)

    # Compute exact bounding box across all meshes
    zs = [(m.matrix_world @ v.co).z for m in meshes for v in m.data.vertices]
    xs = [(m.matrix_world @ v.co).x for m in meshes for v in m.data.vertices]
    ys = [(m.matrix_world @ v.co).y for m in meshes for v in m.data.vertices]
    min_z, max_z = min(zs), max(zs)
    h = max_z - min_z
    cx = 0.5 * (min(xs) + max(xs))
    cy = 0.5 * (min(ys) + max(ys))
    s = 1.68 / max(0.2, h)

    for m in meshes:
        for v in m.data.vertices:
            v.co.x = (v.co.x - cx) * s
            v.co.y = (v.co.y - cy) * s
            v.co.z = (v.co.z - min_z) * s
        m.data.update()

    # Ensure hair cards & eyelashes use alpha clip/blend cleanly for glTF
    for mat in bpy.data.materials:
        if not mat.use_nodes:
            continue
        if any(k in mat.name.lower() for k in ("hair", "lash", "brow")):
            mat.blend_method = "HASHED" if hasattr(mat, "blend_method") else mat.blend_method
            bsdf = mat.node_tree.nodes.get("Principled BSDF")
            if bsdf and bsdf.inputs.get("Roughness"):
                bsdf.inputs["Roughness"].default_value = 0.65

    bpy.context.view_layer.update()
    add_natural_rig_and_pose(meshes)


def add_natural_rig_and_pose(meshes):
    """Build a lightweight humanoid armature so arms hang naturally (no A-pose) and Three.js can animate walk/idle."""
    arm_data = bpy.data.armatures.new("KristiRig")
    arm = bpy.data.objects.new("KristiRig", arm_data)
    bpy.context.scene.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="EDIT")

    eb = arm_data.edit_bones
    def add_bone(name, head, tail, parent=None):
        b = eb.new(name)
        b.head = head
        b.tail = tail
        if parent:
            b.parent = parent
        return b

    hips = add_bone("Hips", (0, 0, 0.88), (0, 0, 1.02))
    spine = add_bone("Spine", (0, 0, 1.02), (0, 0, 1.36), hips)
    head = add_bone("Head", (0, 0, 1.38), (0, 0, 1.66), spine)

    # Kristi faces -Y in Blender; Left is +X, Right is -X
    l_arm = add_bone("LeftArm", (0.14, 0.02, 1.33), (0.34, 0.02, 1.15), spine)
    add_bone("LeftForeArm", (0.34, 0.02, 1.15), (0.52, 0.01, 0.98), l_arm)
    r_arm = add_bone("RightArm", (-0.14, 0.02, 1.33), (-0.34, 0.02, 1.15), spine)
    add_bone("RightForeArm", (-0.34, 0.02, 1.15), (-0.52, 0.01, 0.98), r_arm)

    l_upleg = add_bone("LeftUpLeg", (0.09, 0.0, 0.86), (0.09, 0.0, 0.46), hips)
    add_bone("LeftLeg", (0.09, 0.0, 0.46), (0.09, 0.0, 0.06), l_upleg)
    r_upleg = add_bone("RightUpLeg", (-0.09, 0.0, 0.86), (-0.09, 0.0, 0.46), hips)
    add_bone("RightLeg", (-0.09, 0.0, 0.46), (-0.09, 0.0, 0.06), r_upleg)

    bpy.ops.object.mode_set(mode="OBJECT")

    # Bind all 25 meshes to the armature with automatic weights
    bpy.ops.object.select_all(action="DESELECT")
    for m in meshes:
        m.select_set(True)
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")

    # Pose arms naturally down at her sides using world-axis rotations (independent of bone roll)
    bpy.ops.object.mode_set(mode="POSE")
    arm.pose.bones["LeftArm"].matrix = mathutils.Matrix.Translation(arm.pose.bones["LeftArm"].head) @ mathutils.Matrix.Rotation(math.radians(42), 4, "Y") @ mathutils.Matrix.Translation(-arm.pose.bones["LeftArm"].head) @ arm.pose.bones["LeftArm"].matrix
    bpy.context.view_layer.update()
    arm.pose.bones["RightArm"].matrix = mathutils.Matrix.Translation(arm.pose.bones["RightArm"].head) @ mathutils.Matrix.Rotation(math.radians(-42), 4, "Y") @ mathutils.Matrix.Translation(-arm.pose.bones["RightArm"].head) @ arm.pose.bones["RightArm"].matrix
    bpy.context.view_layer.update()
    bpy.ops.object.mode_set(mode="OBJECT")

    # Apply the relaxed arm pose into the meshes & rest pose so exported rest pose has arms down
    for m in meshes:
        bpy.context.view_layer.objects.active = m
        for mod in list(m.modifiers):
            if mod.type == "ARMATURE":
                bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="POSE")
    bpy.ops.pose.armature_apply()
    bpy.ops.object.mode_set(mode="OBJECT")

    # Re-attach meshes cleanly to the updated rest-pose armature
    bpy.ops.object.select_all(action="DESELECT")
    for m in meshes:
        m.select_set(True)
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")
    bpy.context.view_layer.update()


def render_preview():
    scene = bpy.context.scene
    world = bpy.data.worlds.new("KristiPreviewWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.04, 0.055, 0.09, 1.0)
        bg.inputs[1].default_value = 0.9

    key_d = bpy.data.lights.new("Key", "AREA")
    key_d.energy = 260.0
    key_d.size = 2.5
    key_o = bpy.data.objects.new("Key", key_d)
    scene.collection.objects.link(key_o)
    key_o.location = (2.2, -2.8, 2.5)
    key_o.rotation_euler = (mathutils.Vector((0, 0, 1.0)) - key_o.location).to_track_quat("-Z", "Y").to_euler()

    rim_d = bpy.data.lights.new("Rim", "AREA")
    rim_d.energy = 160.0
    rim_d.color = (0.22, 0.74, 0.97)
    rim_o = bpy.data.objects.new("Rim", rim_d)
    scene.collection.objects.link(rim_o)
    rim_o.location = (-2.0, 2.2, 2.1)
    rim_o.rotation_euler = (mathutils.Vector((0, 0, 1.0)) - rim_o.location).to_track_quat("-Z", "Y").to_euler()

    cam_d = bpy.data.cameras.new("Cam")
    cam_d.lens = 45.0
    cam_o = bpy.data.objects.new("Cam", cam_d)
    scene.collection.objects.link(cam_o)
    cam_o.location = (0.45, -3.1, 1.15)
    cam_o.rotation_euler = (mathutils.Vector((0, 0, 0.92)) - cam_o.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam_o

    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16
    scene.render.resolution_x = 480
    scene.render.resolution_y = 640
    scene.render.filepath = PREVIEW_PNG
    bpy.ops.render.render(write_still=True)
    print(f"[PREVIEW] {PREVIEW_PNG}", flush=True)

    for o in (key_o, rim_o, cam_o):
        bpy.data.objects.remove(o, do_unlink=True)


def export_glb():
    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_materials="EXPORT",
        export_image_format="AUTO",
    )
    mb = os.path.getsize(OUT_GLB) / (1024 * 1024)
    print(f"[EXPORT] {OUT_GLB} ({mb:.2f} MB)", flush=True)


def main():
    relink_and_pack_textures()
    normalize_and_ground()
    render_preview()
    export_glb()


if __name__ == "__main__":
    main()
