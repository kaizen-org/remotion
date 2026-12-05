"""
Headless Blender 2D Puppet-Deform Rigging & Lip-Sync Rendering Pipeline.

Takes the exact illustrated T-pose character (`public/characters/troglodita_tpose.png`),
removes only the outer white background via border flood-fill, builds a subdivided 2D
plane + 2D Armature aligned to the front XZ plane, attaches head-locked illustrated
Mouth Lip-Sync (A-F) and Blink overlays, and renders transparent 2D PNG sequences
ready for Remotion's `<BlenderSequenceActor />`.

Usage:
  # Short reusable walk cycle (24 frames):
  blender -b --python blender_pipeline/rig_2d_tpose.py -- --action walk --frames 24

  # Full audio-synced Walk-and-Talk performance (animated on 2s = 15fps):
  blender -b --python blender_pipeline/rig_2d_tpose.py -- \\
    --action walk_and_talk --lipsync src/cartoon2d/animation/voz_lipsync.json --step 2
"""

import argparse
import json
import math
import os
import sys
from collections import deque

import bpy
import numpy as np

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from layered_side_rig import build_layered_side_character
from routines import (
    apply_face_performance,
    apply_front_idle,
    apply_front_talk,
    apply_idle_breathing,
    apply_talk_gestures,
    apply_talk_gestures_side,
    apply_turn_transition,
    apply_walk_natural,
    apply_walk_side,
    apply_wave_overlay,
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
        default="troglodita",
        help="Character prefix in public/characters/<character>_*.png (e.g. troglodita, informatico)",
    )
    parser.add_argument(
        "--view",
        default="front",
        choices=["front", "side_right", "side_left"],
        help="Character view / rig template ('front', 'side_right', or 'side_left')",
    )
    parser.add_argument(
        "--image",
        default="",
        help="Path to character PNG (defaults automatically based on --view)",
    )
    parser.add_argument(
        "--action",
        default="walk",
        choices=[
            "walk",
            "idle",
            "talk",
            "wave",
            "walk_and_talk",
            "turn_right_to_front",
            "turn_left_to_front",
            "turn_front_to_right",
            "turn_front_to_left",
        ],
        help="Animation clip to bake and render",
    )
    parser.add_argument(
        "--lipsync",
        default="",
        help="Path to Rhubarb-compatible lip-sync JSON (used for talk / walk_and_talk)",
    )
    parser.add_argument("--frames", type=int, default=24, help="Number of frames (ignored if --lipsync is set)")
    parser.add_argument("--max-frames", type=int, default=0, help="Optional cap on total frames when using --lipsync")
    parser.add_argument("--out-name", default="", help="Optional custom output subfolder inside --out-dir")
    parser.add_argument("--step", type=int, default=1, help="Frame step (2 = classic cartoon on twos)")
    parser.add_argument(
        "--out-dir",
        default="public/blender_renders",
        help="Base output folder for PNG sequences",
    )
    parser.add_argument(
        "--res",
        type=int,
        default=720,
        help="Render resolution height in px (width scales with aspect ratio)",
    )
    parser.add_argument(
        "--save-blend",
        default="blender_pipeline/troglodita_2d_rig.blend",
        help="Path to save the generated .blend rig file",
    )
    return parser.parse_args(argv)


def remove_outer_white_background(img: bpy.types.Image, threshold: float = 0.92):
    """Flood-fill from image borders to remove only outer white background, keeping white eyes/shoes."""
    w, h = img.size
    pixels = np.array(img.pixels[:], dtype=np.float32).reshape((h, w, 4))

    is_white = (
        (pixels[:, :, 0] >= threshold)
        & (pixels[:, :, 1] >= threshold)
        & (pixels[:, :, 2] >= threshold)
    )
    visited = np.zeros((h, w), dtype=bool)
    queue = deque()

    for x in range(w):
        if is_white[0, x]:
            visited[0, x] = True
            queue.append((0, x))
        if is_white[h - 1, x]:
            visited[h - 1, x] = True
            queue.append((h - 1, x))
    for y in range(h):
        if is_white[y, 0] and not visited[y, 0]:
            visited[y, 0] = True
            queue.append((y, 0))
        if is_white[y, w - 1] and not visited[y, w - 1]:
            visited[y, w - 1] = True
            queue.append((y, w - 1))

    while queue:
        cy, cx = queue.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and is_white[ny, nx]:
                visited[ny, nx] = True
                queue.append((ny, nx))

    pixels[visited, 3] = 0.0
    img.pixels.foreach_set(pixels.ravel())
    img.pack()


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_unlit_2d_material(name: str, img: bpy.types.Image):
    mat = bpy.data.materials.new(name=name)
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()

    tex = nodes.new("ShaderNodeTexImage")
    tex.image = img
    tex.extension = "CLIP"

    emit = nodes.new("ShaderNodeEmission")
    emit.inputs["Strength"].default_value = 1.0

    transp = nodes.new("ShaderNodeBsdfTransparent")
    mix = nodes.new("ShaderNodeMixShader")
    out = nodes.new("ShaderNodeOutputMaterial")

    links.new(tex.outputs["Color"], emit.inputs["Color"])
    links.new(tex.outputs["Alpha"], mix.inputs["Fac"])
    links.new(transp.outputs["BSDF"], mix.inputs[1])
    links.new(emit.outputs["Emission"], mix.inputs[2])
    links.new(mix.outputs["Shader"], out.inputs["Surface"])
    return mat


def create_mouth_sprite_image(shape: str, size: int = 128) -> bpy.types.Image:
    """Generates a crisp cel-shaded cartoon mouth sprite matching troglodita_tpose.png colors."""
    arr = np.zeros((size, size, 4), dtype=np.float32)
    yy, xx = np.mgrid[0:size, 0:size]
    # Normalized [-1..1] where y=+1 is top (under mustache) and y=-1 is bottom (chin)
    nx = (xx / (size - 1.0)) * 2.0 - 1.0
    ny = (yy / (size - 1.0)) * 2.0 - 1.0

    ink = np.array([0.11, 0.08, 0.06, 1.0], dtype=np.float32)
    mouth_dark = np.array([0.38, 0.10, 0.12, 1.0], dtype=np.float32)
    tongue = np.array([0.84, 0.36, 0.40, 1.0], dtype=np.float32)
    teeth = np.array([0.98, 0.97, 0.95, 1.0], dtype=np.float32)
    skin = np.array([0.882, 0.635, 0.482, 1.0], dtype=np.float32)

    if shape == "A":
        # Pressed lips line (covers tiny white gap in rest smile)
        mask = (np.abs(nx) < 0.72) & (np.abs(ny - 0.15) < 0.16)
        arr[mask] = skin
        line = (np.abs(nx) < 0.65) & (np.abs(ny - 0.15) < 0.06)
        arr[line] = ink
    elif shape == "B":
        # Slightly open teeth smile
        outer = ((nx / 0.76) ** 2 + ((ny - 0.05) / 0.36) ** 2) <= 1.0
        inner = ((nx / 0.64) ** 2 + ((ny - 0.05) / 0.24) ** 2) <= 1.0
        arr[outer] = ink
        arr[inner] = teeth
    elif shape == "C":
        # Medium open E/AE
        outer = ((nx / 0.78) ** 2 + ((ny + 0.04) / 0.54) ** 2) <= 1.0
        inner = ((nx / 0.66) ** 2 + ((ny + 0.04) / 0.42) ** 2) <= 1.0
        arr[outer] = ink
        arr[inner] = mouth_dark
        arr[inner & (ny > 0.18)] = teeth
        arr[inner & (((nx / 0.42) ** 2 + ((ny + 0.32) / 0.24) ** 2) <= 1.0)] = tongue
    elif shape == "D":
        # Wide open A/AH
        outer = ((nx / 0.82) ** 2 + ((ny + 0.08) / 0.74) ** 2) <= 1.0
        inner = ((nx / 0.70) ** 2 + ((ny + 0.08) / 0.62) ** 2) <= 1.0
        arr[outer] = ink
        arr[inner] = mouth_dark
        arr[inner & (ny > 0.28)] = teeth
        arr[inner & (((nx / 0.48) ** 2 + ((ny + 0.45) / 0.30) ** 2) <= 1.0)] = tongue
    elif shape == "E":
        # Rounded O/U
        outer = ((nx / 0.46) ** 2 + ((ny + 0.05) / 0.56) ** 2) <= 1.0
        inner = ((nx / 0.34) ** 2 + ((ny + 0.05) / 0.44) ** 2) <= 1.0
        arr[outer] = ink
        arr[inner] = mouth_dark
        arr[inner & (((nx / 0.24) ** 2 + ((ny + 0.28) / 0.20) ** 2) <= 1.0)] = tongue
    elif shape == "F":
        # F / V upper teeth biting lower lip
        outer = ((nx / 0.68) ** 2 + ((ny - 0.05) / 0.32) ** 2) <= 1.0
        inner = ((nx / 0.56) ** 2 + ((ny - 0.05) / 0.20) ** 2) <= 1.0
        arr[outer] = ink
        arr[inner] = teeth
        lip = (np.abs(nx) < 0.58) & (ny < -0.10) & (ny > -0.28)
        arr[lip] = skin

    img = bpy.data.images.new(f"mouth_{shape}", width=size, height=size, alpha=True)
    img.pixels.foreach_set(arr.ravel())
    img.pack()
    return img


def create_eyelid_blink_image(size: int = 128, single_eye: bool = False) -> bpy.types.Image:
    """Generates skin-toned closed eyelids with dark cartoon lash lines."""
    arr = np.zeros((size, size, 4), dtype=np.float32)
    yy, xx = np.mgrid[0:size, 0:size]
    nx = (xx / (size - 1.0)) * 2.0 - 1.0
    ny = (yy / (size - 1.0)) * 2.0 - 1.0

    skin = np.array([0.87, 0.62, 0.46, 1.0], dtype=np.float32)
    ink = np.array([0.11, 0.08, 0.06, 1.0], dtype=np.float32)

    if single_eye:
        eye = ((nx / 0.65) ** 2 + (ny / 0.62) ** 2) <= 1.0
        arr[eye] = skin
        lash = (np.abs(nx) < 0.58) & (np.abs(ny + 0.08 - 0.16 * (nx / 0.58) ** 2) < 0.10)
        arr[lash] = ink
    else:
        left_eye = (((nx + 0.52) / 0.36) ** 2 + (ny / 0.55) ** 2) <= 1.0
        right_eye = (((nx - 0.52) / 0.36) ** 2 + (ny / 0.55) ** 2) <= 1.0
        arr[left_eye | right_eye] = skin

        left_lash = (np.abs(nx + 0.52) < 0.32) & (np.abs(ny + 0.08 - 0.14 * ((nx + 0.52) / 0.32) ** 2) < 0.08)
        right_lash = (np.abs(nx - 0.52) < 0.32) & (np.abs(ny + 0.08 - 0.14 * ((nx - 0.52) / 0.32) ** 2) < 0.08)
        arr[left_lash | right_lash] = ink

    img = bpy.data.images.new("eyelids_blink", width=size, height=size, alpha=True)
    img.pixels.foreach_set(arr.ravel())
    img.pack()
    return img


def build_2d_character_mesh(img: bpy.types.Image):
    import bmesh

    w, h = img.size
    aspect = w / float(h)
    plane_h = 2.0
    plane_w = plane_h * aspect

    bpy.ops.mesh.primitive_grid_add(
        x_subdivisions=96,
        y_subdivisions=72,
        size=1.0,
        location=(0.0, 0.0, 1.0),
    )
    mesh_obj = bpy.context.active_object
    mesh_obj.name = "Troglodita2DPlane"
    mesh_obj.scale = (plane_w, plane_h, 1.0)
    mesh_obj.rotation_euler = (math.radians(90.0), 0.0, 0.0)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

    # Delete fully-transparent background faces so arms/legs are cleanly separated
    # with zero self-overlapping transparent fold artifacts!
    pixels = np.array(img.pixels[:], dtype=np.float32).reshape((h, w, 4))
    alpha_map = pixels[:, :, 3]

    bm = bmesh.new()
    bm.from_mesh(mesh_obj.data)
    uv_layer = bm.loops.layers.uv.active
    faces_to_delete = []

    for face in bm.faces:
        max_a = 0.0
        for loop in face.loops:
            u, v = loop[uv_layer].uv
            px = min(w - 1, max(0, int(u * w)))
            py = min(h - 1, max(0, int(v * h)))
            if alpha_map[py, px] > max_a:
                max_a = float(alpha_map[py, px])
        # Also sample face center
        cu = sum(l[uv_layer].uv[0] for l in face.loops) / len(face.loops)
        cv = sum(l[uv_layer].uv[1] for l in face.loops) / len(face.loops)
        cpx = min(w - 1, max(0, int(cu * w)))
        cpy = min(h - 1, max(0, int(cv * h)))
        if alpha_map[cpy, cpx] > max_a:
            max_a = float(alpha_map[cpy, cpx])

        if max_a < 0.20:
            faces_to_delete.append(face)

    bmesh.ops.delete(bm, geom=faces_to_delete, context="FACES")
    bm.to_mesh(mesh_obj.data)
    bm.free()
    mesh_obj.data.update()

    mat = make_unlit_2d_material("Troglodita2DMat", img)
    mesh_obj.data.materials.append(mat)
    return mesh_obj, plane_w, plane_h


def build_2d_armature(view: str = "front"):
    """Creates a clean 2D skeleton aligned to either `front` T-pose or `side_right` profile."""
    bpy.ops.object.armature_add(enter_editmode=True, location=(0.0, 0.0, 0.0))
    arm_obj = bpy.context.active_object
    arm_obj.name = f"Troglodita2DRig_{view}"
    arm = arm_obj.data
    arm.edit_bones.remove(arm.edit_bones[0])

    def add_bone(name, head, tail, parent=None, connected=False):
        b = arm.edit_bones.new(name)
        b.head = head
        b.tail = tail
        b.align_roll((0.0, 1.0, 0.0))
        if parent:
            b.parent = parent
            b.use_connect = connected
        return b

    if view in ("side_right", "side_left"):
        d = 1.0 if view == "side_right" else -1.0
        pelvis = add_bone("pelvis", (-0.02 * d, 0.0, 0.78), (-0.03 * d, 0.0, 1.02))
        spine = add_bone("spine", (-0.03 * d, 0.0, 1.02), (-0.04 * d, 0.0, 1.44), pelvis, True)
        add_bone("head", (-0.04 * d, 0.0, 1.44), (0.04 * d, 0.0, 1.90), spine, True)

        arm_n_u = add_bone("arm_near_upper", (-0.06 * d, 0.0, 1.32), (-0.06 * d, 0.0, 1.02), spine)
        add_bone("arm_near_lower", (-0.06 * d, 0.0, 1.02), (-0.06 * d, 0.0, 0.68), arm_n_u, True)

        arm_f_u = add_bone("arm_far_upper", (0.04 * d, 0.0, 1.32), (0.04 * d, 0.0, 1.02), spine)
        add_bone("arm_far_lower", (0.04 * d, 0.0, 1.02), (0.04 * d, 0.0, 0.68), arm_f_u, True)

        near_leg = "leg_right" if view == "side_right" else "leg_left"
        far_leg = "leg_left" if view == "side_right" else "leg_right"

        nl_u = add_bone(f"{near_leg}_upper", (-0.02 * d, 0.0, 0.78), (-0.02 * d, 0.0, 0.48), pelvis)
        nl_l = add_bone(f"{near_leg}_lower", (-0.02 * d, 0.0, 0.48), (-0.02 * d, 0.0, 0.22), nl_u, True)
        add_bone(f"{near_leg}_foot", (-0.02 * d, 0.0, 0.22), (0.14 * d, 0.0, 0.08), nl_l, True)

        fl_u = add_bone(f"{far_leg}_upper", (0.03 * d, 0.0, 0.78), (0.03 * d, 0.0, 0.48), pelvis)
        fl_l = add_bone(f"{far_leg}_lower", (0.03 * d, 0.0, 0.48), (0.03 * d, 0.0, 0.22), fl_u, True)
        add_bone(f"{far_leg}_foot", (0.03 * d, 0.0, 0.22), (0.19 * d, 0.0, 0.08), fl_l, True)
    else:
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


def bind_overlay_to_head_bone(obj, arm_obj):
    """Locks a 2D overlay plane 100% to the `head` bone via Armature modifier (exact world pos)."""
    vg = obj.vertex_groups.new(name="head")
    vg.add([v.index for v in obj.data.vertices], 1.0, "REPLACE")
    mod = obj.modifiers.new(name="HeadArmature", type="ARMATURE")
    mod.object = arm_obj


def attach_face_overlays_to_head(arm_obj, view: str = "front"):
    """Locks Mouth (A..F) and Eyelid Blink planes directly to the `head` bone."""
    mouth_objs = {}
    if view in ("side_right", "side_left"):
        d = 1.0 if view == "side_right" else -1.0
        mouth_pos = (0.162 * d, -0.055, 1.608)
        mouth_scale = (0.092, 0.072, 1.0)
        blink_pos = (0.118 * d, -0.058, 1.710)
        blink_scale = (0.072, 0.052, 1.0)
        single_eye = True
    else:
        mouth_pos = (0.0, -0.02, 1.622)
        mouth_scale = (0.125, 0.082, 1.0)
        blink_pos = (0.0, -0.022, 1.725)
        blink_scale = (0.21, 0.056, 1.0)
        single_eye = False

    for shape in ("A", "B", "C", "D", "E", "F"):
        bpy.ops.mesh.primitive_plane_add(size=1.0, location=mouth_pos)
        obj = bpy.context.active_object
        obj.name = f"MouthOverlay_{shape}"
        obj.scale = mouth_scale
        obj.rotation_euler = (math.radians(90.0), 0.0, 0.0)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

        img = create_mouth_sprite_image(shape)
        obj.data.materials.append(make_unlit_2d_material(f"MouthMat_{shape}", img))
        bind_overlay_to_head_bone(obj, arm_obj)

        obj.hide_render = True
        obj.hide_viewport = True
        mouth_objs[shape] = obj

    bpy.ops.mesh.primitive_plane_add(size=1.0, location=blink_pos)
    blink_obj = bpy.context.active_object
    blink_obj.name = "BlinkOverlay"
    blink_obj.scale = blink_scale
    blink_obj.rotation_euler = (math.radians(90.0), 0.0, 0.0)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    blink_obj.data.materials.append(
        make_unlit_2d_material("BlinkMat", create_eyelid_blink_image(single_eye=single_eye))
    )
    bind_overlay_to_head_bone(blink_obj, arm_obj)

    blink_obj.hide_render = True
    blink_obj.hide_viewport = True

    return mouth_objs, blink_obj


def bind_mesh_to_armature(mesh_obj, arm_obj, view: str = "front"):
    bpy.ops.object.select_all(action="DESELECT")
    mesh_obj.select_set(True)
    arm_obj.select_set(True)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")

    # Prevent arms/torso from ever pulling the beard or head vertices
    head_z_cutoff = 1.47 if view == "side_right" else 1.50
    head_vg = mesh_obj.vertex_groups.get("head")
    if head_vg is not None:
        head_verts = [v.index for v in mesh_obj.data.vertices if v.co.z >= head_z_cutoff]
        for vg in mesh_obj.vertex_groups:
            if vg.name != "head":
                vg.remove(head_verts)
        head_vg.add(head_verts, 1.0, "REPLACE")


def animate_action(
    arm_obj, mouth_objs, blink_obj, action_name: str, frame_count: int, lipsync_data=None, view: str = "front"
):
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="POSE")

    pb = arm_obj.pose.bones
    for b in pb:
        b.rotation_mode = "XYZ"

    fps = lipsync_data.get("fps", 30) if lipsync_data else 30
    energies = lipsync_data.get("frameEnergy", []) if lipsync_data else []

    for f in range(1, frame_count + 1):
        bpy.context.scene.frame_set(f)
        t_sec = (f - 1) / float(fps)

        if view in ("side_right", "side_left"):
            direction = 1 if view == "side_right" else -1
            if action_name == "walk_and_talk":
                apply_walk_side(pb, t_sec, stride_hz=1.35, direction=direction, intensity=1.0)
                mouth = apply_face_performance(mouth_objs, blink_obj, f, fps, lipsync_data)
                energy = energies[min(f - 1, len(energies) - 1)] if energies else 0.0
                apply_talk_gestures_side(pb, t_sec, energy=energy, is_speaking=(mouth != "X"), direction=direction)
            else:
                loop_t = (f - 1) / float(frame_count)
                apply_walk_side(pb, loop_t, stride_hz=1.0, direction=direction, intensity=1.0)
        else:
            if action_name == "walk_and_talk":
                apply_walk_natural(pb, t_sec, stride_hz=1.35, intensity=1.0)
                mouth = apply_face_performance(mouth_objs, blink_obj, f, fps, lipsync_data)
                energy = energies[min(f - 1, len(energies) - 1)] if energies else 0.0
                apply_talk_gestures(pb, t_sec, energy=energy, is_speaking=(mouth != "X"))

            elif action_name == "talk":
                mouth = apply_face_performance(mouth_objs, blink_obj, f, fps, lipsync_data)
                energy = energies[min(f - 1, len(energies) - 1)] if energies else 0.0
                apply_front_talk(pb, t_sec, energy=energy, is_speaking=(mouth != "X"))

            elif action_name == "idle":
                loop_t = (f - 1) / float(frame_count)
                apply_front_idle(pb, loop_t, breath_hz=1.0)
                apply_face_performance(mouth_objs, blink_obj, f, fps, None)

            elif action_name == "walk":
                loop_t = (f - 1) / float(frame_count)
                apply_walk_natural(pb, loop_t, stride_hz=1.0, intensity=1.0)

            elif action_name == "wave":
                loop_t = (f - 1) / float(frame_count)
                apply_idle_breathing(pb, loop_t, breath_hz=1.0)
                apply_wave_overlay(pb, loop_t, wave_hz=1.0)

        for b in pb:
            b.keyframe_insert("location", frame=f)
            b.keyframe_insert("rotation_euler", frame=f)
            b.keyframe_insert("scale", frame=f)

    bpy.ops.object.mode_set(mode="OBJECT")


def setup_camera_and_render(scene, out_folder: str, frame_count: int, step: int, res_h: int, aspect: float):
    bpy.ops.object.camera_add(location=(0.0, -5.0, 1.02), rotation=(math.radians(90.0), 0.0, 0.0))
    cam = bpy.context.active_object
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = 2.55
    scene.camera = cam

    scene.render.engine = "BLENDER_EEVEE"
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.resolution_y = res_h
    scene.render.resolution_x = int(res_h * aspect)
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = "Standard"

    scene.frame_start = 1
    scene.frame_end = frame_count
    scene.frame_step = step
    os.makedirs(out_folder, exist_ok=True)
    scene.render.filepath = os.path.join(out_folder, "frame_")


def _normalize_turn_frame(path: str, res: int, target_char_h: int, target_bottom: int):
    """Aligns front-rig turn frames to the exact char_h and footY baseline of side/3q frames."""
    img = bpy.data.images.load(path)
    w, h = img.size
    px = np.array(img.pixels[:], dtype=np.float32).reshape((h, w, 4))
    top_down = px[::-1, :, :].copy()
    td_ys, td_xs = np.where(top_down[:, :, 3] > 0.08)
    if len(td_ys) == 0:
        return

    y0, y1 = int(td_ys.min()), int(td_ys.max())
    x0, x1 = int(td_xs.min()), int(td_xs.max())
    crop = top_down[y0 : y1 + 1, x0 : x1 + 1, :]
    ch, cw = crop.shape[:2]

    scale = target_char_h / float(ch)
    new_h = target_char_h
    new_w = max(1, int(round(cw * scale)))

    gy = np.clip((np.arange(new_h) / scale), 0, ch - 1)
    gx = np.clip((np.arange(new_w) / scale), 0, cw - 1)
    y_lo = np.floor(gy).astype(int)
    x_lo = np.floor(gx).astype(int)
    y_hi = np.minimum(ch - 1, y_lo + 1)
    x_hi = np.minimum(cw - 1, x_lo + 1)
    wy = (gy - y_lo)[:, None, None]
    wx = (gx - x_lo)[None, :, None]

    resized = (
        crop[y_lo[:, None], x_lo[None, :]] * (1 - wy) * (1 - wx)
        + crop[y_hi[:, None], x_lo[None, :]] * wy * (1 - wx)
        + crop[y_lo[:, None], x_hi[None, :]] * (1 - wy) * wx
        + crop[y_hi[:, None], x_hi[None, :]] * wy * wx
    )

    canvas = np.zeros((res, res, 4), dtype=np.float32)
    dst_y0 = max(0, target_bottom - new_h)
    dst_x0 = max(0, (res - new_w) // 2)
    paste_h = min(new_h, res - dst_y0)
    paste_w = min(new_w, res - dst_x0)
    canvas[dst_y0 : dst_y0 + paste_h, dst_x0 : dst_x0 + paste_w] = resized[:paste_h, :paste_w]

    out_img = bpy.data.images.new("turn_norm", width=res, height=res, alpha=True)
    out_img.pixels.foreach_set(canvas[::-1, :, :].ravel())
    out_img.filepath_raw = path
    out_img.file_format = "PNG"
    out_img.save()


def render_turn_sequence(character: str, action_name: str, out_folder: str, frame_count: int, res: int):
    """Renders a 6-frame turn clip chaining side <-> 3/4 <-> front with aligned footY."""
    to_front = action_name in ("turn_right_to_front", "turn_left_to_front")
    direction = 1 if "right" in action_name else -1
    side_view = "side_right" if direction == 1 else "side_left"
    dir_name = "right" if direction == 1 else "left"

    side_img_path = os.path.abspath(
        f"public/characters/{character}_side_torso.png"
        if direction == 1
        else f"public/characters/{character}_side_left_torso.png"
    )
    q3_img_path = os.path.abspath(f"public/characters/{character}_3q_{dir_name}.png")
    front_img_path = os.path.abspath(f"public/characters/{character}_tpose.png")

    # Match exact foot baseline and height of walk_side at 720p
    base_h, base_bottom = (536, 639) if character == "informatico" else (531, 632)
    target_char_h = int(round(base_h * (res / 720.0)))
    target_bottom = int(round(base_bottom * (res / 720.0)))

    os.makedirs(out_folder, exist_ok=True)
    stage_order = ("side", "3q", "front") if to_front else ("front", "3q", "side")

    for f in range(1, frame_count + 1):
        progress = (f - 1) / float(max(1, frame_count - 1))
        stage_idx = min(2, int((f - 1) * 3 // max(1, frame_count)))
        rig_kind = stage_order[stage_idx]

        clear_scene()
        scene = bpy.context.scene

        if rig_kind == "side":
            img = bpy.data.images.load(side_img_path)
            remove_outer_white_background(img)
            arm_obj = build_2d_armature(view=side_view)
            build_layered_side_character(img, arm_obj, view=side_view, character=character)
        elif rig_kind == "3q":
            img = bpy.data.images.load(q3_img_path)
            arm_obj = build_2d_armature(view="front")
            mesh_obj, _, _ = build_2d_character_mesh(img)
            bind_mesh_to_armature(mesh_obj, arm_obj, view="front")
        else:
            img = bpy.data.images.load(front_img_path)
            remove_outer_white_background(img)
            arm_obj = build_2d_armature(view="front")
            mesh_obj, _, _ = build_2d_character_mesh(img)
            bind_mesh_to_armature(mesh_obj, arm_obj, view="front")

        bpy.context.view_layer.objects.active = arm_obj
        bpy.ops.object.mode_set(mode="POSE")
        pb = arm_obj.pose.bones
        for b in pb:
            b.rotation_mode = "XYZ"
        apply_turn_transition(pb, progress, direction=direction, to_front=to_front, rig_kind=rig_kind)
        bpy.ops.object.mode_set(mode="OBJECT")

        bpy.ops.object.camera_add(location=(0.0, -5.0, 1.02), rotation=(math.radians(90.0), 0.0, 0.0))
        cam = bpy.context.active_object
        cam.data.type = "ORTHO"
        cam.data.ortho_scale = 2.55
        scene.camera = cam

        scene.render.engine = "BLENDER_EEVEE"
        scene.render.film_transparent = True
        scene.render.image_settings.file_format = "PNG"
        scene.render.image_settings.color_mode = "RGBA"
        scene.render.resolution_x = res
        scene.render.resolution_y = res
        scene.render.resolution_percentage = 100
        scene.view_settings.view_transform = "Standard"

        out_path = os.path.join(out_folder, f"frame_{f:04d}.png")
        scene.render.filepath = out_path
        bpy.ops.render.render(write_still=True)

        if rig_kind in ("front", "3q"):
            _normalize_turn_frame(out_path, res, target_char_h, target_bottom)

    print(f"[OK] Rendered {action_name} ({frame_count} frames) to {out_folder}")


def main():
    args = parse_args()
    c = args.character
    prefix = "" if c == "troglodita" else f"{c}_"

    if args.action.startswith("turn_"):
        out_sub = args.out_name or f"{prefix}{args.action}"
        out_folder = os.path.abspath(os.path.join(args.out_dir, out_sub))
        render_turn_sequence(c, args.action, out_folder, args.frames, args.res)
        return
    default_img = {
        "side_right": f"public/characters/{c}_side_torso.png",
        "side_left": f"public/characters/{c}_side_left_torso.png",
        "front": f"public/characters/{c}_tpose.png",
    }[args.view]
    img_path = os.path.abspath(args.image or default_img)
    if not os.path.exists(img_path):
        raise FileNotFoundError(f"Character image not found: {img_path}")

    lipsync_data = None
    frame_count = args.frames
    if args.lipsync:
        with open(os.path.abspath(args.lipsync), "r", encoding="utf-8") as f:
            lipsync_data = json.load(f)
        frame_count = int(lipsync_data.get("totalFrames", frame_count)) + 6
    if args.max_frames and args.max_frames > 0:
        frame_count = min(frame_count, args.max_frames)

    clear_scene()
    scene = bpy.context.scene

    img = bpy.data.images.load(img_path)
    remove_outer_white_background(img)
    w, h = img.size
    aspect = w / float(h)

    arm_obj = build_2d_armature(view=args.view)
    if args.view in ("side_right", "side_left"):
        build_layered_side_character(img, arm_obj, view=args.view, character=c)
    else:
        mesh_obj, _, _ = build_2d_character_mesh(img)
        bind_mesh_to_armature(mesh_obj, arm_obj, view=args.view)
    mouth_objs, blink_obj = attach_face_overlays_to_head(arm_obj, view=args.view)
    animate_action(arm_obj, mouth_objs, blink_obj, args.action, frame_count, lipsync_data, view=args.view)

    prefix = "" if c == "troglodita" else f"{c}_"
    if args.out_name:
        out_sub = args.out_name
    elif args.view == "side_right":
        out_sub = f"{prefix}{args.action}_side"
    elif args.view == "side_left":
        out_sub = f"{prefix}{args.action}_left"
    else:
        out_sub = f"{prefix}{args.action}"
    out_folder = os.path.abspath(os.path.join(args.out_dir, out_sub))
    setup_camera_and_render(scene, out_folder, frame_count, args.step, args.res, aspect)

    if args.save_blend:
        os.makedirs(os.path.dirname(os.path.abspath(args.save_blend)), exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(args.save_blend))

    bpy.ops.render.render(animation=True)
    print(f"[OK] Rendered {out_sub} (frames 1..{frame_count}, step={args.step}) to {out_folder}")


if __name__ == "__main__":
    main()
