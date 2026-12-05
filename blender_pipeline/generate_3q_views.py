"""
Generates clean 3/4 view character sprites (`<character>_3q_right.png` and `<character>_3q_left.png`)
in `public/characters/` from `<character>_tpose.png`, with relaxed arms, subtle 3D dome depth +
32-degree yaw, zero white halo, and feet aligned to the side-view sprite baseline.

Usage:
  blender -b --python blender_pipeline/generate_3q_views.py
"""

import math
import os
import sys

import bpy
import numpy as np

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from rig_2d_tpose import (
    bind_mesh_to_armature,
    build_2d_armature,
    build_2d_character_mesh,
    clear_scene,
    remove_outer_white_background,
)


def dehalo_alpha_edges(img: bpy.types.Image, white_threshold: float = 0.80):
    """Removes 1px near-white fringe around newly exposed transparent borders."""
    w, h = img.size
    pixels = np.array(img.pixels[:], dtype=np.float32).reshape((h, w, 4))
    alpha = pixels[:, :, 3]
    transparent = alpha < 0.1

    padded = np.pad(transparent, 1, mode="constant", constant_values=True)
    adjacent_to_transp = (
        padded[:-2, 1:-1]
        | padded[2:, 1:-1]
        | padded[1:-1, :-2]
        | padded[1:-1, 2:]
    )
    near_white = (
        (pixels[:, :, 0] >= white_threshold)
        & (pixels[:, :, 1] >= white_threshold)
        & (pixels[:, :, 2] >= white_threshold)
    )
    fringe = (~transparent) & adjacent_to_transp & near_white
    pixels[fringe, 3] = 0.0
    img.pixels.foreach_set(pixels.ravel())
    img.pack()


def apply_dome_depth(mesh_obj, depth: float = 0.34):
    """Adds convex Y-depth toward X=0 so Z-yaw produces natural 3/4 foreshortening."""
    for v in mesh_obj.data.vertices:
        # World-space X is ~[-1.34..1.34], Z is ~[0..2.0]
        nx = min(1.0, abs(v.co.x) / 0.85)
        dome = math.cos(nx * math.pi * 0.5)
        v.co.y -= depth * dome
    mesh_obj.data.update()


def normalize_output_framing(path: str, target_char_h: int = 755, target_bottom: int = 899):
    """Centers horizontally and aligns character height & foot baseline in a 1024x1024 RGBA PNG."""
    img = bpy.data.images.load(path)
    w, h = img.size
    px = np.array(img.pixels[:], dtype=np.float32).reshape((h, w, 4))
    ys, xs = np.where(px[:, :, 3] > 0.08)
    if len(ys) == 0:
        return

    # Flip vertically to top-down coordinates for clean crop/scale
    top_down = px[::-1, :, :].copy()
    td_ys, td_xs = np.where(top_down[:, :, 3] > 0.08)
    y0, y1 = int(td_ys.min()), int(td_ys.max())
    x0, x1 = int(td_xs.min()), int(td_xs.max())
    crop = top_down[y0 : y1 + 1, x0 : x1 + 1, :]
    ch, cw = crop.shape[:2]

    scale = target_char_h / float(ch)
    new_h = target_char_h
    new_w = max(1, int(round(cw * scale)))

    # Bilinear-ish nearest/linear resize using numpy grid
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

    canvas = np.zeros((1024, 1024, 4), dtype=np.float32)
    dst_y0 = target_bottom - new_h
    dst_x0 = (1024 - new_w) // 2
    canvas[dst_y0 : dst_y0 + new_h, dst_x0 : dst_x0 + new_w] = resized

    # Flip back to Blender bottom-up and save
    out_img = bpy.data.images.new("out_3q", width=1024, height=1024, alpha=True)
    out_img.pixels.foreach_set(canvas[::-1, :, :].ravel())
    out_img.filepath_raw = path
    out_img.file_format = "PNG"
    out_img.save()


def render_3q_sprite(character: str, direction: str, target_char_h: int, target_bottom: int):
    src_path = os.path.abspath(f"public/characters/{character}_tpose.png")
    out_path = os.path.abspath(f"public/characters/{character}_3q_{direction}.png")

    clear_scene()
    scene = bpy.context.scene

    img = bpy.data.images.load(src_path)
    remove_outer_white_background(img)
    dehalo_alpha_edges(img)

    arm_obj = build_2d_armature(view="front")
    mesh_obj, _, _ = build_2d_character_mesh(img)
    apply_dome_depth(mesh_obj, depth=0.34)
    bind_mesh_to_armature(mesh_obj, arm_obj, view="front")

    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="POSE")
    pb = arm_obj.pose.bones
    for b in pb:
        b.rotation_mode = "XYZ"

    # Relaxed arms tucked naturally for 3/4 view
    arm_base = 72.0 if character == "informatico" else 62.0
    pb["arm_R_upper"].rotation_euler = (0.0, 0.0, math.radians(-arm_base))
    pb["arm_R_lower"].rotation_euler = (0.0, 0.0, math.radians(-10.0))
    pb["arm_L_upper"].rotation_euler = (0.0, 0.0, math.radians(arm_base))
    pb["arm_L_lower"].rotation_euler = (0.0, 0.0, math.radians(10.0))
    bpy.ops.object.mode_set(mode="OBJECT")

    # Rotate whole armature + mesh around Z (-42 deg faces +X/right, +42 deg faces -X/left)
    yaw_deg = -42.0 if direction == "right" else 42.0
    arm_obj.rotation_euler = (0.0, 0.0, math.radians(yaw_deg))

    bpy.ops.object.camera_add(location=(0.0, -5.0, 1.0), rotation=(math.radians(90.0), 0.0, 0.0))
    cam = bpy.context.active_object
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = 2.4
    scene.camera = cam

    scene.render.engine = "BLENDER_EEVEE"
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.resolution_x = 1024
    scene.render.resolution_y = 1024
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = "Standard"
    scene.render.filepath = out_path

    bpy.ops.render.render(write_still=True)
    normalize_output_framing(out_path, target_char_h=target_char_h, target_bottom=target_bottom)
    print(f"[OK] Generated {out_path}")


def main():
    # Match exact character height & foot baseline of walk_side (720px -> 1024px)
    # troglodita walk_side: char_h=531/720 -> 755/1024, bottom=632/720 -> 899/1024
    # informatico walk_side: char_h=536/720 -> 762/1024, bottom=639/720 -> 909/1024
    specs = {
        "troglodita": (755, 899),
        "informatico": (762, 909),
    }
    for char, (ch, bot) in specs.items():
        for direction in ("right", "left"):
            render_3q_sprite(char, direction, ch, bot)


if __name__ == "__main__":
    main()
