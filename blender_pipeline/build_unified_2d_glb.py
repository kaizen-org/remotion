"""
Unified 2D Cutout Character -> Single GLB Exporter for Blender.

Builds a single unified 2D rig containing `front`, `side_right`, and `side_left`
mesh layers under one Armature, using ONLY existing textures in `public/characters/`
(ZERO new PNG/JPG files generated).

Bakes 4 independent NLA animation clips:
  - `front_idle`
  - `front_talk`
  - `walk_right`
  - `walk_left`

And attaches facial overlay nodes (`mouth_A`..`mouth_F`, `mouth_X`, `blink`)
to the `head` bone for programmatic lip-sync and blinking in Remotion & browser game.

Usage:
  blender -b --python blender_pipeline/build_unified_2d_glb.py -- --character troglodita
  blender -b --python blender_pipeline/build_unified_2d_glb.py -- --character all
"""

import argparse
import json
import math
import os
import struct
import sys

import bmesh
import bpy
import numpy as np

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from layered_side_rig import (
    _bind_vertical_chain,
    _build_plane_part,
    _crop_to_opaque,
    _remove_outer_white,
    _slice_x_center_norm,
)
from rig_2d_tpose import (
    bind_mesh_to_armature,
    build_2d_character_mesh,
    clear_scene,
    create_eyelid_blink_image,
    create_mouth_sprite_image,
    make_unlit_2d_material,
    remove_outer_white_background,
)
from routines import (
    apply_front_idle,
    apply_front_talk,
    apply_walk_side,
)


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []

    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--character",
        default="all",
        help="Character name ('troglodita', 'informatico', or 'all')",
    )
    parser.add_argument(
        "--out-dir",
        default="public/models",
        help="Output directory for .glb files",
    )
    return parser.parse_args(argv)


def _configure_gltf_unlit_material(mat: bpy.types.Material):
    """Rebuild material node tree to export as KHR_materials_unlit with alphaMode BLEND and doubleSided."""
    mat.use_backface_culling = False
    if hasattr(mat, "blend_method"):
        mat.blend_method = "BLEND"
    if hasattr(mat, "surface_render_method"):
        mat.surface_render_method = "BLENDED"

    nodes = mat.node_tree.nodes
    links = mat.node_tree.links

    img = None
    for n in nodes:
        if n.type == "TEX_IMAGE" and n.image is not None:
            img = n.image
            break
    if img is None:
        return

    nodes.clear()
    tex = nodes.new("ShaderNodeTexImage")
    tex.image = img
    tex.extension = "CLIP"

    bg = nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = 1.0

    transp = nodes.new("ShaderNodeBsdfTransparent")
    mix = nodes.new("ShaderNodeMixShader")
    out = nodes.new("ShaderNodeOutputMaterial")

    links.new(tex.outputs["Color"], bg.inputs["Color"])
    links.new(tex.outputs["Alpha"], mix.inputs["Fac"])
    links.new(transp.outputs["BSDF"], mix.inputs[1])
    links.new(bg.outputs["Background"], mix.inputs[2])
    links.new(mix.outputs["Shader"], out.inputs["Surface"])


def _build_front_armature(character: str):
    """Build only the front bones first so ARMATURE_AUTO cannot leak weights to side/view bones."""
    bpy.ops.object.armature_add(enter_editmode=True, location=(0.0, 0.0, 0.0))
    arm_obj = bpy.context.active_object
    arm_obj.name = f"{character}_2d_armature"
    arm = arm_obj.data
    arm.edit_bones.remove(arm.edit_bones[0])

    def add_bone(name, head, tail, parent=None, connected=False):
        b = arm.edit_bones.new(name)
        b.head = head
        b.tail = tail
        b.align_roll((0.0, 1.0, 0.0))
        if parent is not None:
            b.parent = parent
            b.use_connect = connected
        return b

    pelvis = add_bone("pelvis", (0.0, 0.0, 0.88), (0.0, 0.0, 1.12))
    spine = add_bone("spine", (0.0, 0.0, 1.12), (0.0, 0.0, 1.48), pelvis, True)
    add_bone("head", (0.0, 0.0, 1.48), (0.0, 0.0, 1.92), spine, True)

    arm_r_u = add_bone("arm_R_upper", (-0.28, 0.0, 1.38), (-0.68, 0.0, 1.38), spine)
    add_bone("arm_R_lower", (-0.68, 0.0, 1.38), (-1.12, 0.0, 1.38), arm_r_u, True)

    arm_l_u = add_bone("arm_L_upper", (0.28, 0.0, 1.38), (0.68, 0.0, 1.38), spine)
    add_bone("arm_L_lower", (0.68, 0.0, 1.38), (1.12, 0.0, 1.38), arm_l_u, True)

    leg_r_u = add_bone("leg_R_upper", (-0.18, 0.0, 0.85), (-0.21, 0.0, 0.52), pelvis)
    leg_r_l = add_bone("leg_R_lower", (-0.21, 0.0, 0.52), (-0.23, 0.0, 0.24), leg_r_u, True)
    add_bone("foot_R", (-0.23, 0.0, 0.24), (-0.26, 0.0, 0.04), leg_r_l, True)

    leg_l_u = add_bone("leg_L_upper", (0.18, 0.0, 0.85), (0.21, 0.0, 0.52), pelvis)
    leg_l_l = add_bone("leg_L_lower", (0.21, 0.0, 0.52), (0.23, 0.0, 0.24), leg_l_u, True)
    add_bone("foot_L", (0.23, 0.0, 0.24), (0.26, 0.0, 0.04), leg_l_l, True)

    bpy.ops.object.mode_set(mode="OBJECT")
    return arm_obj


def _add_view_and_side_bones(arm_obj):
    """Add view_front_root, view_side_right_root, view_side_left_root, and side bones after front binding."""
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")
    arm = arm_obj.data

    def add_bone(name, head, tail, parent=None, connected=False):
        b = arm.edit_bones.new(name)
        b.head = head
        b.tail = tail
        b.align_roll((0.0, 1.0, 0.0))
        if parent is not None:
            b.parent = parent
            b.use_connect = connected
        return b

    vf_root = add_bone("view_front_root", (0.0, 0.0, 0.0), (0.0, 0.0, 0.2))
    vsr_root = add_bone("view_side_right_root", (0.0, 0.0, 0.0), (0.0, 0.0, 0.2))
    vsl_root = add_bone("view_side_left_root", (0.0, 0.0, 0.0), (0.0, 0.0, 0.2))

    arm.edit_bones["pelvis"].parent = vf_root

    for prefix, root_bone, view in (
        ("sr_", vsr_root, "side_right"),
        ("sl_", vsl_root, "side_left"),
    ):
        d = 1.0 if view == "side_right" else -1.0
        s_pelvis = add_bone(f"{prefix}pelvis", (-0.02 * d, 0.0, 0.78), (-0.03 * d, 0.0, 1.02), root_bone)
        s_spine = add_bone(f"{prefix}spine", (-0.03 * d, 0.0, 1.02), (-0.04 * d, 0.0, 1.44), s_pelvis, True)
        add_bone(f"{prefix}head", (-0.04 * d, 0.0, 1.44), (0.04 * d, 0.0, 1.90), s_spine, True)

        s_an_u = add_bone(f"{prefix}arm_near_upper", (-0.06 * d, 0.0, 1.32), (-0.06 * d, 0.0, 1.02), s_spine)
        add_bone(f"{prefix}arm_near_lower", (-0.06 * d, 0.0, 1.02), (-0.06 * d, 0.0, 0.68), s_an_u, True)

        s_af_u = add_bone(f"{prefix}arm_far_upper", (0.04 * d, 0.0, 1.32), (0.04 * d, 0.0, 1.02), s_spine)
        add_bone(f"{prefix}arm_far_lower", (0.04 * d, 0.0, 1.02), (0.04 * d, 0.0, 0.68), s_af_u, True)

        near_leg = "leg_right" if view == "side_right" else "leg_left"
        far_leg = "leg_left" if view == "side_right" else "leg_right"

        nl_u = add_bone(f"{prefix}{near_leg}_upper", (-0.02 * d, 0.0, 0.78), (-0.02 * d, 0.0, 0.48), s_pelvis)
        nl_l = add_bone(f"{prefix}{near_leg}_lower", (-0.02 * d, 0.0, 0.48), (-0.02 * d, 0.0, 0.22), nl_u, True)
        add_bone(f"{prefix}{near_leg}_foot", (-0.02 * d, 0.0, 0.22), (0.14 * d, 0.0, 0.08), nl_l, True)

        fl_u = add_bone(f"{prefix}{far_leg}_upper", (0.03 * d, 0.0, 0.78), (0.03 * d, 0.0, 0.48), s_pelvis)
        fl_l = add_bone(f"{prefix}{far_leg}_lower", (0.03 * d, 0.0, 0.48), (0.03 * d, 0.0, 0.22), fl_u, True)
        add_bone(f"{prefix}{far_leg}_foot", (0.03 * d, 0.0, 0.22), (0.19 * d, 0.0, 0.08), fl_l, True)

    bpy.ops.object.mode_set(mode="OBJECT")


def _build_side_layers(arm_obj, character: str, view: str, prefix: str):
    base_dir = os.path.abspath("public/characters")
    if view == "side_left":
        torso_path = os.path.join(base_dir, f"{character}_side_left_torso.png")
        limbs_path = os.path.join(base_dir, f"{character}_side_left_limbs.png")
        d = -1.0
        near_leg_bones = [f"{prefix}leg_left_upper", f"{prefix}leg_left_lower", f"{prefix}leg_left_foot"]
        far_leg_bones = [f"{prefix}leg_right_upper", f"{prefix}leg_right_lower", f"{prefix}leg_right_foot"]
    else:
        torso_path = os.path.join(base_dir, f"{character}_side_torso.png")
        limbs_path = os.path.join(base_dir, f"{character}_side_limbs.png")
        d = 1.0
        near_leg_bones = [f"{prefix}leg_right_upper", f"{prefix}leg_right_lower", f"{prefix}leg_right_foot"]
        far_leg_bones = [f"{prefix}leg_left_upper", f"{prefix}leg_left_lower", f"{prefix}leg_left_foot"]

    torso_img = bpy.data.images.load(torso_path)
    tw, th = torso_img.size
    torso_rgba = _crop_to_opaque(
        _remove_outer_white(np.array(torso_img.pixels[:], dtype=np.float32).reshape((th, tw, 4)))
    )

    limbs_img = bpy.data.images.load(limbs_path)
    lw, lh = limbs_img.size
    limbs_rgba = np.array(limbs_img.pixels[:], dtype=np.float32).reshape((lh, lw, 4))
    mx, my = lw // 2, lh // 2

    near_arm_rgba = _crop_to_opaque(_remove_outer_white(limbs_rgba[my:, :mx, :]))
    far_arm_raw = _crop_to_opaque(_remove_outer_white(limbs_rgba[my:, mx:, :]))
    far_arm_rgba = np.ascontiguousarray(far_arm_raw[:, ::-1, :]) if view == "side_right" else far_arm_raw
    near_leg_rgba = _crop_to_opaque(_remove_outer_white(limbs_rgba[:my, :mx, :]))
    far_leg_rgba = _crop_to_opaque(_remove_outer_white(limbs_rgba[:my, mx:, :]))

    torso_h = 1.16
    torso_w = torso_h * (torso_rgba.shape[1] / float(torso_rgba.shape[0]))
    waist_world_x = _slice_x_center_norm(torso_rgba, 0.0, 0.14) * torso_w

    leg_h = 0.80
    near_leg_w = leg_h * (near_leg_rgba.shape[1] / float(near_leg_rgba.shape[0]))
    far_leg_w = leg_h * (far_leg_rgba.shape[1] / float(far_leg_rgba.shape[0]))

    near_hip_off = _slice_x_center_norm(near_leg_rgba, 0.82, 1.0) * near_leg_w
    far_hip_off = _slice_x_center_norm(far_leg_rgba, 0.82, 1.0) * far_leg_w
    near_leg_cx = waist_world_x - near_hip_off
    far_leg_cx = (waist_world_x + 0.015 * d) - far_hip_off

    tag = "sr" if view == "side_right" else "sl"
    torso_obj = _build_plane_part(
        f"{tag}_TorsoHead", torso_rgba, center_x=0.0, y_depth=0.000, z_bottom=0.77, height_world=torso_h, sub_x=48, sub_y=48
    )
    near_arm_obj = _build_plane_part(
        f"{tag}_NearArm", near_arm_rgba, center_x=waist_world_x - 0.02 * d, y_depth=-0.040, z_bottom=0.64, height_world=0.76, sub_x=24, sub_y=44
    )
    far_arm_obj = _build_plane_part(
        f"{tag}_FarArm", far_arm_rgba, center_x=waist_world_x + 0.03 * d, y_depth=0.045, z_bottom=0.64, height_world=0.76, sub_x=24, sub_y=44
    )
    near_leg_obj = _build_plane_part(
        f"{tag}_NearLeg", near_leg_rgba, center_x=near_leg_cx, y_depth=0.015, z_bottom=0.04, height_world=leg_h, sub_x=28, sub_y=48
    )
    far_leg_obj = _build_plane_part(
        f"{tag}_FarLeg", far_leg_rgba, center_x=far_leg_cx, y_depth=0.030, z_bottom=0.04, height_world=leg_h, sub_x=28, sub_y=48
    )

    _bind_vertical_chain(torso_obj, arm_obj, [f"{prefix}head", f"{prefix}spine"], [1.46], blend_half=0.03)
    _bind_vertical_chain(near_arm_obj, arm_obj, [f"{prefix}arm_near_upper", f"{prefix}arm_near_lower"], [1.02], blend_half=0.04)
    _bind_vertical_chain(far_arm_obj, arm_obj, [f"{prefix}arm_far_upper", f"{prefix}arm_far_lower"], [1.02], blend_half=0.04)
    _bind_vertical_chain(near_leg_obj, arm_obj, near_leg_bones, [0.47, 0.22], blend_half=0.04)
    _bind_vertical_chain(far_leg_obj, arm_obj, far_leg_bones, [0.47, 0.22], blend_half=0.04)

    for obj in (near_arm_obj, torso_obj, near_leg_obj, far_leg_obj, far_arm_obj):
        obj.parent = arm_obj
        for mat in obj.data.materials:
            _configure_gltf_unlit_material(mat)

    return [near_arm_obj, torso_obj, near_leg_obj, far_leg_obj, far_arm_obj]


def _attach_face_nodes_to_head(arm_obj):
    """Attach mouth_A..mouth_F, mouth_X, and blink nodes directly to the front `head` bone."""
    mouth_pos = (0.0, -0.02, 1.622)
    mouth_scale = (0.125, 0.082, 1.0)
    blink_pos = (0.0, -0.022, 1.725)
    blink_scale = (0.21, 0.056, 1.0)

    head_bone = arm_obj.data.bones["head"]
    # Bone-parented objects in Blender use coordinates relative to the bone's TAIL in bone space.
    # Instead, we parent to arm_obj with Armature modifier? No: bone parenting exports as child of bone in glTF,
    # OR we can bind with Armature modifier AND keep them as top-level nodes?
    # Wait: if we use BONE parenting, glTF exporter places `mouth_A` as a child of `head` bone!
    # Let's place each plane in world space first, then parent to `head` bone with `keep_transform=True`!

    def parent_to_head_keep_world(obj):
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        arm_obj.select_set(True)
        bpy.context.view_layer.objects.active = arm_obj
        bpy.ops.object.mode_set(mode="POSE")
        arm_obj.data.bones.active = head_bone
        bpy.ops.object.parent_set(type="BONE", keep_transform=True)
        bpy.ops.object.mode_set(mode="OBJECT")

    for shape in ("A", "B", "C", "D", "E", "F"):
        bpy.ops.mesh.primitive_plane_add(size=1.0, location=mouth_pos)
        obj = bpy.context.active_object
        obj.name = f"mouth_{shape}"
        obj.scale = mouth_scale
        obj.rotation_euler = (math.radians(90.0), 0.0, 0.0)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

        img = create_mouth_sprite_image(shape)
        mat = make_unlit_2d_material(f"MouthMat_{shape}", img)
        _configure_gltf_unlit_material(mat)
        obj.data.materials.append(mat)
        parent_to_head_keep_world(obj)

    # Empty rest mouth node
    mouth_x = bpy.data.objects.new("mouth_X", None)
    mouth_x.location = mouth_pos
    bpy.context.collection.objects.link(mouth_x)
    parent_to_head_keep_world(mouth_x)

    # Blink eyelid overlay
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=blink_pos)
    blink_obj = bpy.context.active_object
    blink_obj.name = "blink"
    blink_obj.scale = blink_scale
    blink_obj.rotation_euler = (math.radians(90.0), 0.0, 0.0)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    blink_mat = make_unlit_2d_material("BlinkMat", create_eyelid_blink_image(single_eye=False))
    _configure_gltf_unlit_material(blink_mat)
    blink_obj.data.materials.append(blink_mat)
    parent_to_head_keep_world(blink_obj)


class _BoneDictProxy(dict):
    """Maps unprefixed routine bone names to prefixed bones in the unified armature."""
    pass


def _make_proxy(pb, prefix: str = ""):
    proxy = _BoneDictProxy()
    for b in pb:
        if prefix:
            if b.name.startswith(prefix):
                proxy[b.name[len(prefix):]] = b
        else:
            if not b.name.startswith("sr_") and not b.name.startswith("sl_") and not b.name.startswith("view_"):
                proxy[b.name] = b
    return proxy


def _bake_action(arm_obj, action_name: str, frame_count: int, fps: int, mode: str):
    """Creates a dedicated Blender Action, keyframes all bones, and pushes it to an NLA track."""
    action = bpy.data.actions.new(name=action_name)
    if arm_obj.animation_data is None:
        arm_obj.animation_data_create()
    arm_obj.animation_data.action = action

    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="POSE")
    pb = arm_obj.pose.bones

    for b in pb:
        b.rotation_mode = "XYZ"
        b.location = (0.0, 0.0, 0.0)
        b.rotation_euler = (0.0, 0.0, 0.0)
        b.scale = (1.0, 1.0, 1.0)

    front_pb = _make_proxy(pb, "")
    sr_pb = _make_proxy(pb, "sr_")
    sl_pb = _make_proxy(pb, "sl_")

    for f in range(1, frame_count + 1):
        bpy.context.scene.frame_set(f)
        loop_t = (f - 1) / float(frame_count)
        t_sec = (f - 1) / float(fps)

        if mode == "front_idle":
            pb["view_front_root"].scale = (1.0, 1.0, 1.0)
            pb["view_side_right_root"].scale = (0.0, 0.0, 0.0)
            pb["view_side_left_root"].scale = (0.0, 0.0, 0.0)
            apply_front_idle(front_pb, loop_t, breath_hz=1.0)

        elif mode == "front_talk":
            pb["view_front_root"].scale = (1.0, 1.0, 1.0)
            pb["view_side_right_root"].scale = (0.0, 0.0, 0.0)
            pb["view_side_left_root"].scale = (0.0, 0.0, 0.0)
            apply_front_talk(front_pb, t_sec, energy=0.72, is_speaking=True)

        elif mode == "walk_right":
            pb["view_front_root"].scale = (0.0, 0.0, 0.0)
            pb["view_side_right_root"].scale = (1.0, 1.0, 1.0)
            pb["view_side_left_root"].scale = (0.0, 0.0, 0.0)
            apply_walk_side(sr_pb, loop_t, stride_hz=1.0, direction=1, intensity=1.0)

        elif mode == "walk_left":
            pb["view_front_root"].scale = (0.0, 0.0, 0.0)
            pb["view_side_right_root"].scale = (0.0, 0.0, 0.0)
            pb["view_side_left_root"].scale = (1.0, 1.0, 1.0)
            apply_walk_side(sl_pb, loop_t, stride_hz=1.0, direction=-1, intensity=1.0)

        for b in pb:
            b.keyframe_insert("location", frame=f)
            b.keyframe_insert("rotation_euler", frame=f)
            b.keyframe_insert("scale", frame=f)

    bpy.ops.object.mode_set(mode="OBJECT")

    # Push to NLA track so glTF exporter exports all 4 actions independently
    track = arm_obj.animation_data.nla_tracks.new()
    track.name = action_name
    strip = track.strips.new(action_name, 1, action)
    strip.name = action_name
    arm_obj.animation_data.action = None


def build_character_glb(character: str, out_dir: str):
    clear_scene()
    scene = bpy.context.scene
    scene.render.fps = 30

    arm_obj = _build_front_armature(character)

    # 1. Front mesh (from existing *_tpose.png) - bound BEFORE side/view bones exist
    front_path = os.path.abspath(f"public/characters/{character}_tpose.png")
    front_img = bpy.data.images.load(front_path)
    remove_outer_white_background(front_img)
    front_mesh, _, _ = build_2d_character_mesh(front_img)
    front_mesh.name = f"{character}_front_body"
    for mat in front_mesh.data.materials:
        _configure_gltf_unlit_material(mat)
    bind_mesh_to_armature(front_mesh, arm_obj, view="front")

    # 2. Add view root bones + side bones, then build side-right & side-left layered meshes
    _add_view_and_side_bones(arm_obj)
    _build_side_layers(arm_obj, character, "side_right", "sr_")
    _build_side_layers(arm_obj, character, "side_left", "sl_")

    # 3. Facial nodes (mouth_A..F, mouth_X, blink) parented to front `head` bone
    _attach_face_nodes_to_head(arm_obj)

    # 4. Bake all 4 NLA actions
    _bake_action(arm_obj, "front_idle", frame_count=48, fps=30, mode="front_idle")
    _bake_action(arm_obj, "front_talk", frame_count=60, fps=30, mode="front_talk")
    _bake_action(arm_obj, "walk_right", frame_count=24, fps=30, mode="walk_right")
    _bake_action(arm_obj, "walk_left", frame_count=24, fps=30, mode="walk_left")

    # Reset pose to front_idle frame 1 before export
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="POSE")
    for b in arm_obj.pose.bones:
        b.location = (0.0, 0.0, 0.0)
        b.rotation_euler = (0.0, 0.0, 0.0)
        b.scale = (1.0, 1.0, 1.0)
    arm_obj.pose.bones["view_side_right_root"].scale = (0.0, 0.0, 0.0)
    arm_obj.pose.bones["view_side_left_root"].scale = (0.0, 0.0, 0.0)
    bpy.ops.object.mode_set(mode="OBJECT")

    os.makedirs(out_dir, exist_ok=True)
    out_path = os.path.abspath(os.path.join(out_dir, f"{character}_2d.glb"))
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_yup=True,
        export_animations=True,
        export_animation_mode="NLA_TRACKS",
        export_nla_strips=True,
        export_nla_strips_merged_animation_name="",
        export_apply=False,
        export_materials="EXPORT",
        export_image_format="AUTO",
    )
    _patch_glb_alpha_blend(out_path)
    print(f"[build_unified_2d_glb] Exported {out_path} ({os.path.getsize(out_path)} bytes)")
    return out_path


def _patch_glb_alpha_blend(glb_path: str):
    """Ensure every material in the GLB has alphaMode='BLEND' for clean 2D alpha transparency."""
    with open(glb_path, "rb") as f:
        data = f.read()

    magic, version, _ = struct.unpack("<III", data[:12])
    assert magic == 0x46546C67
    json_len, json_type = struct.unpack("<II", data[12:20])
    assert json_type == 0x4E4F534A

    gltf = json.loads(data[20 : 20 + json_len].decode("utf-8"))
    for mat in gltf.get("materials", []):
        mat["alphaMode"] = "BLEND"

    new_json = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    pad = (4 - (len(new_json) % 4)) % 4
    new_json += b" " * pad

    rest = data[20 + json_len :]
    total_len = 12 + 8 + len(new_json) + len(rest)

    with open(glb_path, "wb") as f:
        f.write(struct.pack("<III", magic, version, total_len))
        f.write(struct.pack("<II", len(new_json), json_type))
        f.write(new_json)
        f.write(rest)


def inspect_glb(glb_path: str):
    """Reads the glTF JSON chunk from a .glb file to verify animations, nodes, and materials."""
    with open(glb_path, "rb") as f:
        magic, version, length = struct.unpack("<III", f.read(12))
        assert magic == 0x46546C67, f"Invalid GLB magic: {magic}"
        chunk_len, chunk_type = struct.unpack("<II", f.read(8))
        assert chunk_type == 0x4E4F534A, "First chunk is not JSON"
        gltf = json.loads(f.read(chunk_len).decode("utf-8"))

    anim_names = [a.get("name") for a in gltf.get("animations", [])]
    node_names = [n.get("name") for n in gltf.get("nodes", [])]
    mat_unlit = [
        "KHR_materials_unlit" in m.get("extensions", {}) for m in gltf.get("materials", [])
    ]
    print(f"  Animations ({len(anim_names)}): {anim_names}")
    print(f"  Face nodes: {[n for n in node_names if n and (n.startswith('mouth_') or n == 'blink')]}")
    print(f"  Materials unlit: {all(mat_unlit)} ({len(mat_unlit)} materials)")


def main():
    args = parse_args()
    chars = ["troglodita", "informatico"] if args.character == "all" else [args.character]
    for c in chars:
        out_path = build_character_glb(c, args.out_dir)
        inspect_glb(out_path)


if __name__ == "__main__":
    main()
