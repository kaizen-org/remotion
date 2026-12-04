"""
Seamless 5-Layer 2D Cutout Puppet Rig Builder for Blender (Side-Right Profile).

Uses clean, individually illustrated cutout assets (ZERO programmatic slicing!):
  - `public/characters/troglodita_side_torso.png` (closed jacket torso + head)
  - `public/characters/troglodita_side_limbs.png` (2x2 isolated limbs hanging vertically at 0°)

Anatomical depth order (front to back along World +Y):
  1. `Layer_NearRightArm` (Y = -0.040): right arm swinging IN FRONT of jacket
  2. `Layer_TorsoHead`    (Y =  0.000): complete jacket + t-shirt + head (zero belly stretch!)
  3. `Layer_NearRightLeg` (Y = +0.015): right leg (cargo pocket) IN FRONT of left leg!
  4. `Layer_FarLeftLeg`   (Y = +0.030): left leg (darker, no pocket) HIDDEN BEHIND right leg!
  5. `Layer_FarLeftArm`   (Y = +0.045): left arm (smartwatch) swinging BEHIND torso
"""

import math
import os
from collections import deque

import bmesh
import bpy
import numpy as np


def _remove_outer_white(rgba: np.ndarray, threshold: float = 0.91) -> np.ndarray:
    """Flood-fills from image borders to remove only outer white background."""
    h, w, _ = rgba.shape
    out = rgba.copy()
    is_white = (out[:, :, 0] >= threshold) & (out[:, :, 1] >= threshold) & (out[:, :, 2] >= threshold)
    visited = np.zeros((h, w), dtype=bool)
    q = deque()

    for x in range(w):
        if is_white[0, x]:
            visited[0, x] = True
            q.append((0, x))
        if is_white[h - 1, x]:
            visited[h - 1, x] = True
            q.append((h - 1, x))
    for y in range(h):
        if is_white[y, 0] and not visited[y, 0]:
            visited[y, 0] = True
            q.append((y, 0))
        if is_white[y, w - 1] and not visited[y, w - 1]:
            visited[y, w - 1] = True
            q.append((y, w - 1))

    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and is_white[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))

    out[visited, 3] = 0.0
    return out


def _crop_to_opaque(rgba: np.ndarray, pad: int = 8) -> np.ndarray:
    """Tightly crops an RGBA image to its opaque bounding box with small padding."""
    h, w, _ = rgba.shape
    ys, xs = np.where(rgba[:, :, 3] > 0.1)
    y0 = max(0, int(ys.min()) - pad)
    y1 = min(h, int(ys.max()) + pad + 1)
    x0 = max(0, int(xs.min()) - pad)
    x1 = min(w, int(xs.max()) + pad + 1)
    return np.ascontiguousarray(rgba[y0:y1, x0:x1, :])


def _make_unlit_mat(name: str, img: bpy.types.Image):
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


def _build_plane_part(
    name: str,
    rgba: np.ndarray,
    center_x: float,
    y_depth: float,
    z_bottom: float,
    height_world: float,
    sub_x: int = 32,
    sub_y: int = 48,
):
    """Creates a clean subdivided 2D plane for one isolated body part in exact world space."""
    h, w, _ = rgba.shape
    aspect = w / float(h)
    width_world = height_world * aspect
    z_center = z_bottom + height_world * 0.5

    img = bpy.data.images.new(f"Img_{name}", width=w, height=h, alpha=True)
    img.pixels.foreach_set(rgba.ravel())
    img.pack()

    bpy.ops.mesh.primitive_grid_add(
        x_subdivisions=sub_x,
        y_subdivisions=sub_y,
        size=1.0,
        location=(center_x, y_depth, z_center),
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (width_world, height_world, 1.0)
    obj.rotation_euler = (math.radians(90.0), 0.0, 0.0)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    # Trim fully transparent background quads
    alpha = rgba[:, :, 3]
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    uv_layer = bm.loops.layers.uv.active
    to_del = []
    for face in bm.faces:
        max_a = 0.0
        for loop in face.loops:
            u, v = loop[uv_layer].uv
            px = min(w - 1, max(0, int(u * w)))
            py = min(h - 1, max(0, int(v * h)))
            if alpha[py, px] > max_a:
                max_a = float(alpha[py, px])
        if max_a < 0.15:
            to_del.append(face)
    bmesh.ops.delete(bm, geom=to_del, context="FACES")
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()

    obj.data.materials.append(_make_unlit_mat(f"Mat_{name}", img))
    return obj


def _smoothstep(edge0: float, edge1: float, x: float) -> float:
    if edge1 == edge0:
        return 1.0 if x >= edge1 else 0.0
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def _bind_vertical_chain(obj, arm_obj, bone_names, split_zs, blend_half: float = 0.045):
    """Binds a vertically-hanging part to its 2- or 3-bone chain cleanly along World Z."""
    mod = obj.modifiers.new(name="Rig", type="ARMATURE")
    mod.object = arm_obj
    vgs = [obj.vertex_groups.new(name=bn) for bn in bone_names]

    for v in obj.data.vertices:
        z = v.co.z
        if len(bone_names) == 2:
            s = split_zs[0]
            w1 = _smoothstep(s + blend_half, s - blend_half, z)
            w0 = 1.0 - w1
            if w0 > 0.001:
                vgs[0].add([v.index], w0, "REPLACE")
            if w1 > 0.001:
                vgs[1].add([v.index], w1, "REPLACE")
        elif len(bone_names) == 3:
            s0, s1 = split_zs
            t0 = _smoothstep(s0 + blend_half, s0 - blend_half, z)
            t1 = _smoothstep(s1 + blend_half, s1 - blend_half, z)
            w0 = 1.0 - t0
            w1 = t0 * (1.0 - t1)
            w2 = t1
            for vg, w in zip(vgs, (w0, w1, w2)):
                if w > 0.001:
                    vg.add([v.index], w, "REPLACE")


def _slice_x_center_norm(rgba: np.ndarray, y_lo_frac: float, y_hi_frac: float) -> float:
    """
    Returns the horizontal center of opaque pixels within vertical slice [y_lo_frac..y_hi_frac]
    in normalized offset [-0.5 .. +0.5] relative to the image's own horizontal center.
    (y=0 is bottom, y=1 is top in Blender pixel arrays.)
    """
    h, w, _ = rgba.shape
    y0 = max(0, int(h * y_lo_frac))
    y1 = min(h, int(h * y_hi_frac))
    _, xs = np.where(rgba[y0:y1, :, 3] > 0.1)
    if len(xs) == 0:
        return 0.0
    cx = 0.5 * (float(xs.min()) + float(xs.max()))
    return (cx / float(w)) - 0.5


def build_layered_side_character(_unused_img, arm_obj, view: str = "side_right", character: str = "troglodita"):
    """
    Loads clean cutout torso + 2x2 limbs sheet for ANY `<character>` in `side_right` OR `side_left`,
    auto-aligns each leg's hip cap directly onto the torso's waist center (so protruding sneaker
    toes never shift the hip backward!), and binds each layer ONLY to its own bones.
    """
    base_dir = os.path.abspath("public/characters")
    if view == "side_left":
        torso_path = os.path.join(base_dir, f"{character}_side_left_torso.png")
        limbs_path = os.path.join(base_dir, f"{character}_side_left_limbs.png")
        d = -1.0
        near_leg_bones = ["leg_left_upper", "leg_left_lower", "leg_left_foot"]
        far_leg_bones = ["leg_right_upper", "leg_right_lower", "leg_right_foot"]
    else:
        torso_path = os.path.join(base_dir, f"{character}_side_torso.png")
        limbs_path = os.path.join(base_dir, f"{character}_side_limbs.png")
        d = 1.0
        near_leg_bones = ["leg_right_upper", "leg_right_lower", "leg_right_foot"]
        far_leg_bones = ["leg_left_upper", "leg_left_lower", "leg_left_foot"]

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

    # Measure torso waist center in world X so legs attach directly under the waist for ANY body width!
    torso_h = 1.16
    torso_w = torso_h * (torso_rgba.shape[1] / float(torso_rgba.shape[0]))
    waist_world_x = _slice_x_center_norm(torso_rgba, 0.0, 0.14) * torso_w

    leg_h = 0.80  # z_bottom=0.04 -> z_top=0.84 (tucked cleanly under torso hem z=0.77!)
    near_leg_w = leg_h * (near_leg_rgba.shape[1] / float(near_leg_rgba.shape[0]))
    far_leg_w = leg_h * (far_leg_rgba.shape[1] / float(far_leg_rgba.shape[0]))

    # Shift each leg so its HIP CAP (top 18% of leg) lands squarely on waist_world_x!
    near_hip_off = _slice_x_center_norm(near_leg_rgba, 0.82, 1.0) * near_leg_w
    far_hip_off = _slice_x_center_norm(far_leg_rgba, 0.82, 1.0) * far_leg_w
    near_leg_cx = waist_world_x - near_hip_off
    far_leg_cx = (waist_world_x + 0.015 * d) - far_hip_off

    # Exact anatomical depth order (front to back along World +Y):
    # NearArm (-0.04) -> TorsoHead (0.00) -> NearLeg (+0.015) -> FarLeg (+0.030) -> FarArm (+0.045)
    torso_obj = _build_plane_part(
        "Layer_TorsoHead", torso_rgba, center_x=0.0, y_depth=0.000, z_bottom=0.77, height_world=torso_h, sub_x=48, sub_y=48
    )
    near_arm_obj = _build_plane_part(
        "Layer_NearArm", near_arm_rgba, center_x=waist_world_x - 0.02 * d, y_depth=-0.040, z_bottom=0.64, height_world=0.76, sub_x=24, sub_y=44
    )
    far_arm_obj = _build_plane_part(
        "Layer_FarArm", far_arm_rgba, center_x=waist_world_x + 0.03 * d, y_depth=0.045, z_bottom=0.64, height_world=0.76, sub_x=24, sub_y=44
    )
    near_leg_obj = _build_plane_part(
        "Layer_NearLeg", near_leg_rgba, center_x=near_leg_cx, y_depth=0.015, z_bottom=0.04, height_world=leg_h, sub_x=28, sub_y=48
    )
    far_leg_obj = _build_plane_part(
        "Layer_FarLeg", far_leg_rgba, center_x=far_leg_cx, y_depth=0.030, z_bottom=0.04, height_world=leg_h, sub_x=28, sub_y=48
    )

    _bind_vertical_chain(torso_obj, arm_obj, ["head", "spine"], [1.46], blend_half=0.03)
    _bind_vertical_chain(near_arm_obj, arm_obj, ["arm_near_upper", "arm_near_lower"], [1.02], blend_half=0.04)
    _bind_vertical_chain(far_arm_obj, arm_obj, ["arm_far_upper", "arm_far_lower"], [1.02], blend_half=0.04)
    _bind_vertical_chain(near_leg_obj, arm_obj, near_leg_bones, [0.47, 0.22], blend_half=0.04)
    _bind_vertical_chain(far_leg_obj, arm_obj, far_leg_bones, [0.47, 0.22], blend_half=0.04)

    return [near_arm_obj, torso_obj, near_leg_obj, far_leg_obj, far_arm_obj]
