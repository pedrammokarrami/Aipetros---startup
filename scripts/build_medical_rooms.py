"""Headless Blender builder for the 3 Medical / Aria rooms:
  1. medical_consultation.glb  (Warm Consultation Lounge)
  2. medical_diagnostic.glb    (Diagnostic & Scan Bay)
  3. medical_pharmacy.glb      (Wellness & Pharmacy Corner)

Usage:
    blender --background --python scripts/build_medical_rooms.py
"""

import math
import os
import bpy
import mathutils

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
PROPS_DIR = os.path.join(REPO_ROOT, "public", "models", "props")
AVATARS_DIR = os.path.join(REPO_ROOT, "public", "models", "avatars")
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
    color=(0.8, 0.8, 0.8, 1.0),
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


def make_parquet_floor_mat(name, color_a, color_b, roughness=0.28):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = 0.05
    tc = nt.nodes.new("ShaderNodeTexCoord")
    brick = nt.nodes.new("ShaderNodeTexBrick")
    brick.inputs["Scale"].default_value = 6.0
    brick.inputs["Color1"].default_value = color_a
    brick.inputs["Color2"].default_value = color_b
    brick.inputs["Mortar"].default_value = (0.12, 0.09, 0.07, 1.0)
    brick.inputs["Mortar Size"].default_value = 0.012
    nt.links.new(tc.outputs["Object"], brick.inputs["Vector"])
    nt.links.new(brick.outputs["Color"], bsdf.inputs["Base Color"])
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


def add_cyl(name, r, h, loc, mat=None, seg=32, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=seg, radius=r, depth=h, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    if mat:
        obj.data.materials.append(mat)
    return obj


def add_realistic_potted_plant(prefix, x, y, z=0.0):
    """Sculpted ceramic pot with organic curved stems and broad rounded leaves (no cones/pyramids)."""
    pot_mat = make_mat(f"{prefix}_Pot", (0.86, 0.83, 0.78, 1.0), roughness=0.35)
    soil_mat = make_mat(f"{prefix}_Soil", (0.12, 0.09, 0.07, 1.0), roughness=0.9)
    leaf_mat = make_mat(f"{prefix}_Leaf", (0.11, 0.36, 0.16, 1.0), roughness=0.42)
    stem_mat = make_mat(f"{prefix}_Stem", (0.18, 0.32, 0.14, 1.0), roughness=0.6)

    add_cyl(f"{prefix}_PotMesh", 0.22, 0.38, (x, y, z + 0.19), pot_mat, 28)
    add_cyl(f"{prefix}_SoilMesh", 0.20, 0.04, (x, y, z + 0.36), soil_mat, 24)

    for i in range(9):
        ang = (i / 9.0) * math.tau
        tilt = 0.28 + (i % 3) * 0.16
        stem_h = 0.38 + (i % 3) * 0.14
        sx = x + math.cos(ang) * 0.08
        sy = y + math.sin(ang) * 0.08
        sz = z + 0.36 + stem_h * 0.45
        add_cyl(
            f"{prefix}_Stem_{i}",
            0.01,
            stem_h,
            (sx, sy, sz),
            stem_mat,
            8,
            rot=(math.sin(ang) * tilt, -math.cos(ang) * tilt, 0),
        )
        lx = x + math.cos(ang) * (0.16 + (i % 2) * 0.07)
        ly = y + math.sin(ang) * (0.16 + (i % 2) * 0.07)
        lz = z + 0.42 + stem_h * 0.72
        bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=0.11, location=(lx, ly, lz))
        leaf = bpy.context.active_object
        leaf.name = f"{prefix}_Leaf_{i}"
        leaf.scale = (1.35, 0.85, 0.14)
        leaf.rotation_euler = (math.sin(ang) * 0.55, -math.cos(ang) * 0.55, ang)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        leaf.data.materials.append(leaf_mat)


def import_prop_glb(filename, name_prefix, loc=(0, 0, 0), rot_z_deg=0.0, scale=1.0):
    path = os.path.join(PROPS_DIR, filename)
    if not os.path.exists(path):
        return None
    before = set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    imported = [o for o in bpy.context.scene.objects if o not in before]
    root = bpy.data.objects.new(f"{name_prefix}_Root", None)
    bpy.context.scene.collection.objects.link(root)
    for o in imported:
        if o.parent is None:
            o.parent = root
    root.location = loc
    root.rotation_euler = (0.0, 0.0, math.radians(rot_z_deg))
    root.scale = (scale, scale, scale)
    bpy.context.view_layer.update()
    return root


def add_posed_michelle(name_prefix, pose="standing", loc=(0, 0, 0), rot_z_deg=0.0, outfit_tint=None):
    """Imports Michelle.glb, removes TPose/SambaDance, poses Mixamo bones naturally, bakes & grounds."""
    path = os.path.join(AVATARS_DIR, "Michelle.glb")
    if not os.path.exists(path):
        return None

    before = set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    imported = [o for o in bpy.context.scene.objects if o not in before]

    arm = next((o for o in imported if o.type == "ARMATURE"), None)
    meshes = [o for o in imported if o.type == "MESH"]
    if not arm or not meshes:
        return None

    # Clear SambaDance/TPose action so we can apply a clean natural pose
    if arm.animation_data:
        arm.animation_data_clear()

    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="POSE")
    pb = arm.pose.bones
    # Reset every bone from any residual SambaDance/TPose frame to clean rest pose
    for b in pb:
        b.matrix_basis.identity()

    def set_rot(bone_name, rx_deg, ry_deg, rz_deg):
        b = pb.get(bone_name)
        if b:
            b.rotation_mode = "XYZ"
            b.rotation_euler = (math.radians(rx_deg), math.radians(ry_deg), math.radians(rz_deg))

    # Lower arms naturally from T-pose (negate X rotation to swing arms down to sides)
    set_rot("mixamorig:LeftShoulder", -6, 0, 0)
    set_rot("mixamorig:RightShoulder", 6, 0, 0)
    set_rot("mixamorig:LeftArm", -72, 0, 0)
    set_rot("mixamorig:RightArm", 72, 0, 0)
    set_rot("mixamorig:LeftForeArm", -12, 0, 0)
    set_rot("mixamorig:RightForeArm", 12, 0, 0)
    set_rot("mixamorig:Head", 4, 0, 0)

    if pose == "seated":
        # Natural seated pose on chair
        set_rot("mixamorig:Spine1", 6, 0, 0)
        set_rot("mixamorig:LeftUpLeg", -86, 0, 0)
        set_rot("mixamorig:RightUpLeg", -86, 0, 0)
        set_rot("mixamorig:LeftLeg", 86, 0, 0)
        set_rot("mixamorig:RightLeg", 86, 0, 0)
        set_rot("mixamorig:LeftArm", -54, -18, 0)
        set_rot("mixamorig:RightArm", 54, 18, 0)
        set_rot("mixamorig:LeftForeArm", -24, -28, 0)
        set_rot("mixamorig:RightForeArm", 24, 28, 0)

    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.context.view_layer.update()

    # Bake armature pose into mesh while preserving armature's upright world transform
    for m in meshes:
        bpy.context.view_layer.objects.active = m
        for mod in list(m.modifiers):
            if mod.type == "ARMATURE":
                bpy.ops.object.modifier_apply(modifier=mod.name)
        bpy.ops.object.select_all(action="DESELECT")
        m.select_set(True)
        bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        if outfit_tint:
            for slot in m.material_slots:
                if slot.material and slot.material.use_nodes:
                    mat_copy = slot.material.copy()
                    bsdf = mat_copy.node_tree.nodes.get("Principled BSDF")
                    if bsdf and bsdf.inputs["Base Color"].is_linked is False:
                        bsdf.inputs["Base Color"].default_value = outfit_tint
                    slot.material = mat_copy

    bpy.data.objects.remove(arm, do_unlink=True)
    for o in imported:
        if o != arm and o not in meshes and o.name in bpy.data.objects:
            bpy.data.objects.remove(o, do_unlink=True)

    # Bake scale, Z-rotation, and base-center origin directly into mesh vertices
    zs = [v.co.z for m in meshes for v in m.data.vertices]
    xs = [v.co.x for m in meshes for v in m.data.vertices]
    ys = [v.co.y for m in meshes for v in m.data.vertices]
    h = max(zs) - min(zs)
    target_h = 1.24 if pose == "seated" else 1.68
    s = target_h / max(0.2, h)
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


def setup_camera_and_render(room_name, key_color=(1.0, 0.95, 0.88), rim_color=(0.35, 0.82, 0.78)):
    scene = bpy.context.scene
    world = bpy.data.worlds.new(f"{room_name}_World")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.05, 0.07, 0.09, 1.0)
        bg.inputs[1].default_value = 0.85

    key_d = bpy.data.lights.new("KeyLight", "AREA")
    key_d.energy = 380.0
    key_d.size = 3.2
    key_d.color = key_color
    key_o = bpy.data.objects.new("KeyLight", key_d)
    scene.collection.objects.link(key_o)
    key_o.location = (4.2, -4.5, 4.8)
    key_o.rotation_euler = (mathutils.Vector((0, 0.3, 1.0)) - key_o.location).to_track_quat("-Z", "Y").to_euler()

    rim_d = bpy.data.lights.new("RimLight", "AREA")
    rim_d.energy = 210.0
    rim_d.size = 2.6
    rim_d.color = rim_color
    rim_o = bpy.data.objects.new("RimLight", rim_d)
    scene.collection.objects.link(rim_o)
    rim_o.location = (-3.8, 2.5, 3.0)
    rim_o.rotation_euler = (mathutils.Vector((0, 0, 1.0)) - rim_o.location).to_track_quat("-Z", "Y").to_euler()

    cam_d = bpy.data.cameras.new("PreviewCam")
    cam_d.lens = 38.0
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


def build_consultation_room():
    reset_scene()
    floor_mat = make_parquet_floor_mat("ConsultFloor", (0.28, 0.21, 0.15, 1.0), (0.34, 0.25, 0.18, 1.0), 0.26)
    ivory_wall = make_mat("IvoryWall", (0.84, 0.81, 0.75, 1.0), 0.72)
    oak_mat = make_mat("OakWood", (0.45, 0.32, 0.21, 1.0), 0.45)
    brass_mat = make_mat("BrushedBrass", (0.76, 0.60, 0.34, 1.0), 0.25, metallic=0.88)
    frosted_glass = make_mat("FrostedGlass", (0.82, 0.90, 0.92, 1.0), 0.18, alpha=0.35)
    warm_lamp = make_mat("WarmLamp", (1.0, 0.88, 0.68, 1.0), 0.2, emission=(1.0, 0.86, 0.62, 1.0), emission_strength=3.5)
    rug_mat = make_mat("WovenRug", (0.24, 0.26, 0.27, 1.0), 0.92)

    # Architectural shell
    add_box("Floor", (7.6, 6.8, 0.16), (0, 0, -0.08), floor_mat, bevel=0.01)
    add_box("BackWall", (7.6, 0.18, 3.4), (0, 3.35, 1.7), ivory_wall)
    add_box("BackWainscot", (7.5, 0.06, 1.05), (0, 3.24, 0.525), oak_mat)
    # Frosted glass partition + oak frame on left
    add_box("LeftWall", (0.18, 2.4, 3.4), (-3.72, 2.1, 1.7), ivory_wall)
    add_box("FrostedPartition", (0.05, 3.8, 2.9), (-3.72, -1.1, 1.45), frosted_glass, bevel=0.0)
    add_box("PartitionFrameTop", (0.12, 3.8, 0.1), (-3.72, -1.1, 2.95), brass_mat)
    add_box("PartitionFrameBot", (0.12, 3.8, 0.12), (-3.72, -1.1, 0.06), brass_mat)
    add_box("CoveLED", (7.2, 0.04, 0.03), (0, 3.22, 3.28), warm_lamp, bevel=0.0)

    # Area rug & round consultation table
    add_cyl("ConsultRug", 1.75, 0.016, (-0.5, 0.3, 0.008), rug_mat, 48)
    add_cyl("RoundTableTop", 0.72, 0.045, (-0.5, 0.3, 0.74), oak_mat, 48)
    add_cyl("RoundTableStem", 0.045, 0.72, (-0.5, 0.3, 0.36), brass_mat, 24)
    add_cyl("RoundTableBase", 0.32, 0.03, (-0.5, 0.3, 0.015), brass_mat, 32)
    # Soft table lamp & chart on table
    add_cyl("TableLampBase", 0.07, 0.14, (-0.72, 0.55, 0.83), brass_mat, 20)
    add_cyl("TableLampShade", 0.14, 0.16, (-0.72, 0.55, 0.96), warm_lamp, 24)
    import_prop_glb("ipad_pro.glb", "ConsultTablet", loc=(-0.32, 0.15, 0.765), rot_z_deg=25.0)

    # Comfortable armchairs facing each other across the table
    import_prop_glb("armchair.glb", "DoctorChair", loc=(-1.45, 0.3, 0.0), rot_z_deg=90.0)
    import_prop_glb("armchair.glb", "PatientChair", loc=(0.45, 0.3, 0.0), rot_z_deg=-90.0)

    # Doctor & Patient seated naturally in the chairs across from each other
    add_posed_michelle("MedicalDoctor", pose="seated", loc=(-1.24, 0.3, 0.02), rot_z_deg=90.0)
    add_posed_michelle("MedicalPatient", pose="seated", loc=(0.24, 0.3, 0.02), rot_z_deg=-90.0)

    # Realistic potted plants
    add_realistic_potted_plant("ConsultPlant1", -2.95, 2.55)
    add_realistic_potted_plant("ConsultPlant2", 2.75, 2.55)

    setup_camera_and_render("medical_consultation", key_color=(1.0, 0.94, 0.86), rim_color=(0.25, 0.84, 0.76))
    export_room("medical_consultation")


def build_diagnostic_room():
    reset_scene()
    floor_mat = make_mat("DiagFloor", (0.16, 0.21, 0.25, 1.0), 0.25, metallic=0.08)
    wall_mat = make_mat("DiagWall", (0.78, 0.84, 0.88, 1.0), 0.55)
    panel_mat = make_mat("DiagPanel", (0.22, 0.31, 0.38, 1.0), 0.35, metallic=0.35)
    scanner_white = make_mat("ScannerWhite", (0.91, 0.94, 0.96, 1.0), 0.22, metallic=0.08)
    cyan_glow = make_mat("DiagCyan", (0.22, 0.76, 0.96, 1.0), 0.15, emission=(0.22, 0.76, 0.96, 1.0), emission_strength=3.2)
    bed_pad = make_mat("BedPad", (0.18, 0.28, 0.34, 1.0), 0.65)
    frosted = make_mat("DiagGlass", (0.72, 0.88, 0.95, 1.0), 0.14, alpha=0.32)

    add_box("Floor", (7.6, 6.8, 0.16), (0, 0, -0.08), floor_mat, bevel=0.01)
    add_box("BackWall", (7.6, 0.18, 3.4), (0, 3.35, 1.7), wall_mat)
    add_box("LeftWall", (0.18, 6.6, 3.4), (-3.72, 0, 1.7), wall_mat)
    add_box("ObsWindow", (0.06, 3.2, 1.6), (-3.68, 0.4, 1.65), frosted, bevel=0.0)
    add_box("CeilingLightBar1", (5.2, 0.24, 0.04), (-0.4, 1.2, 3.28), cyan_glow, bevel=0.0)

    # Detailed MRI / Diagnostic Scanner Unit
    add_box("ScannerPlinth", (1.85, 2.2, 0.36), (-1.1, 1.4, 0.18), scanner_white, bevel=0.03)
    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.76,
        minor_radius=0.28,
        major_segments=48,
        minor_segments=24,
        location=(-1.1, 1.55, 1.18),
        rotation=(math.radians(90), 0, 0),
    )
    gantry = bpy.context.active_object
    gantry.name = "ScannerGantry"
    gantry.data.materials.append(scanner_white)

    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.54,
        minor_radius=0.02,
        major_segments=48,
        minor_segments=12,
        location=(-1.1, 1.28, 1.18),
        rotation=(math.radians(90), 0, 0),
    )
    bore_ring = bpy.context.active_object
    bore_ring.name = "ScannerBoreRing"
    bore_ring.data.materials.append(cyan_glow)

    # Sliding patient bed
    add_box("PatientBedBase", (0.72, 1.65, 0.58), (-1.1, 0.15, 0.29), panel_mat, bevel=0.02)
    add_box("PatientBedPad", (0.68, 1.85, 0.10), (-1.1, 0.25, 0.63), bed_pad, bevel=0.02)

    # Vitals monitor console & equipment cart
    add_cyl("MonitorBase", 0.26, 0.04, (0.75, 1.45, 0.02), panel_mat, 24)
    add_cyl("MonitorStem", 0.03, 1.32, (0.75, 1.45, 0.68), panel_mat, 16)
    add_box("MonitorFrame", (0.58, 0.06, 0.42), (0.75, 1.45, 1.40), panel_mat)
    add_box("MonitorScreen", (0.52, 0.02, 0.35), (0.75, 1.41, 1.40), cyan_glow, bevel=0.0)
    import_prop_glb("ipad_pro.glb", "DiagConsoleTablet", loc=(0.75, 1.25, 0.92), rot_z_deg=-20.0)

    # Specialist standing naturally beside the scanner console (grounded at Z=0)
    import_prop_glb("advisor.glb", "MedicalSpecialist", loc=(1.15, -0.25, 0.0), rot_z_deg=-35.0)

    setup_camera_and_render("medical_diagnostic", key_color=(0.94, 0.98, 1.0), rim_color=(0.22, 0.76, 0.96))
    export_room("medical_diagnostic")


def build_pharmacy_room():
    reset_scene()
    floor_mat = make_mat("PharmFloor", (0.20, 0.26, 0.25, 1.0), 0.28, metallic=0.06)
    wall_mat = make_mat("PharmWall", (0.82, 0.87, 0.85, 1.0), 0.65)
    oak_mat = make_mat("PharmOak", (0.48, 0.35, 0.23, 1.0), 0.42)
    counter_white = make_mat("CounterWhite", (0.93, 0.95, 0.94, 1.0), 0.25)
    jade_glow = make_mat("PharmJade", (0.20, 0.83, 0.60, 1.0), 0.2, emission=(0.20, 0.83, 0.60, 1.0), emission_strength=3.0)
    metal_mat = make_mat("PharmMetal", (0.22, 0.26, 0.28, 1.0), 0.3, metallic=0.8)

    add_box("Floor", (7.6, 6.8, 0.16), (0, 0, -0.08), floor_mat, bevel=0.01)
    add_box("BackWall", (7.6, 0.18, 3.4), (0, 3.35, 1.7), wall_mat)
    add_box("LeftWall", (0.18, 6.6, 3.4), (-3.72, 0, 1.7), wall_mat)

    # Illuminated Rx Cross on back wall
    add_box("RxCrossV", (0.16, 0.04, 0.52), (1.9, 3.23, 2.25), jade_glow, bevel=0.01)
    add_box("RxCrossH", (0.52, 0.04, 0.16), (1.9, 3.23, 2.25), jade_glow, bevel=0.01)

    # Multi-tier backlit Rx shelving stocked with colorful boxes & bottles
    add_box("ShelfBack", (2.6, 0.06, 2.2), (-0.8, 3.16, 1.1), metal_mat)
    box_colors = [
        (0.18, 0.62, 0.86, 1.0),
        (0.20, 0.75, 0.55, 1.0),
        (0.92, 0.55, 0.22, 1.0),
        (0.88, 0.88, 0.92, 1.0),
        (0.45, 0.42, 0.85, 1.0),
    ]
    for s_idx, sz in enumerate([0.45, 0.95, 1.45, 1.95]):
        add_box(f"Shelf_{s_idx}", (2.52, 0.36, 0.04), (-0.8, 2.98, sz), oak_mat)
        add_box(f"ShelfLED_{s_idx}", (2.4, 0.02, 0.015), (-0.8, 3.12, sz - 0.025), jade_glow, bevel=0.0)
        for i in range(8):
            bx = -1.85 + i * 0.3
            c_mat = make_mat(f"MedBox_{s_idx}_{i}", box_colors[(i + s_idx) % len(box_colors)], 0.35)
            if (i + s_idx) % 2 == 0:
                add_box(f"RxBox_{s_idx}_{i}", (0.14, 0.12, 0.22), (bx, 2.96, sz + 0.13), c_mat, bevel=0.005)
            else:
                add_cyl(f"RxBottle_{s_idx}_{i}", 0.055, 0.18, (bx, 2.96, sz + 0.11), c_mat, 16)

    # Modern pharmacy care counter
    add_box("CounterBody", (2.8, 0.65, 0.94), (-0.8, 0.85, 0.47), counter_white, bevel=0.015)
    add_box("CounterTop", (2.88, 0.72, 0.05), (-0.8, 0.85, 0.965), oak_mat, bevel=0.01)
    import_prop_glb("ipad_pro.glb", "PharmacyTablet", loc=(-0.35, 0.85, 0.99), rot_z_deg=10.0)
    add_realistic_potted_plant("PharmPlant", 2.55, 2.45)

    # Pharmacist standing naturally behind/beside counter (grounded at Z=0)
    import_prop_glb("advisor.glb", "MedicalPharmacist", loc=(-0.95, 1.65, 0.0), rot_z_deg=-15.0)

    setup_camera_and_render("medical_pharmacy", key_color=(0.96, 1.0, 0.97), rim_color=(0.20, 0.83, 0.60))
    export_room("medical_pharmacy")


def main():
    build_consultation_room()
    build_diagnostic_room()
    build_pharmacy_room()
    print("=== All 3 Medical rooms built and rendered ===", flush=True)


if __name__ == "__main__":
    main()
