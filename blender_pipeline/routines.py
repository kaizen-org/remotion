"""
Reusable 2D Cartoon Animation Routines for Blender Armatures.

Designed to be composable:
  - Lower-body routines (`apply_walk_natural`, `apply_idle_breathing`) control pelvis, legs, and feet.
  - Upper-body routines (`apply_talk_gestures`, `apply_wave`) layer cleanly on top of arms, spine, and head.
  - Face routines (`apply_face_performance`) control lip-sync mouth shapes and deterministic blinking.

All angles are in radians around local Z (which is aligned to World +Y depth in `rig_2d_tpose.py`),
plus local Y bone scaling for 2D foreshortening (natural forward knee lifts in front/3/4 views).
"""

import math


def clamp(v: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, v))


def smoothstep(x: float) -> float:
    x = clamp(x, 0.0, 1.0)
    return x * x * (3.0 - 2.0 * x)


def _apply_leg_cycle(pb, side: str, phase: float, intensity: float = 1.0):
    """
    Applies a Richard Williams 4-phase walk cycle (Contact -> Down -> Passing -> Up)
    to one leg (`R` or `L`) using 2D foreshortening + knee articulation + ankle flex.

    `phase` in [0, 2*pi):
      0 .. pi   : Swing phase (foot lifts off ground, knee bends forward & lifts, extends to contact)
      pi .. 2pi : Stance phase (foot planted, absorbs weight on Down, pushes off at Toe-off)
    """
    sign = -1.0 if side == "R" else 1.0  # R is viewer's left (-X), L is viewer's right (+X)
    upper = pb[f"leg_{side}_upper"]
    lower = pb[f"leg_{side}_lower"]
    foot = pb.get(f"foot_{side}")

    s = math.sin(phase)          # >0 during swing (0..pi), <0 during stance (pi..2pi)
    c = math.cos(phase)

    # Swing factor: peaks smoothly at passing pose (phase = pi/2)
    swing = max(0.0, s)
    # Stance cushion: peaks at Down pose (phase = 3*pi/2)
    down_cushion = max(0.0, -s)
    # Toe-off push: peaks just before swing starts (phase near 0 / 2pi)
    toe_off = max(0.0, c) * (0.4 + 0.6 * swing)

    # 1. Thigh: lifts & foreshortens cleanly when knee comes forward in swing,
    #    slight outward knee angle so the leg visibly bends rather than sliding straight.
    thigh_foreshorten = 1.0 - (0.24 * swing + 0.05 * down_cushion) * intensity
    thigh_rot = (sign * (11.0 * swing - 4.0 * down_cushion) + (-c * 5.0)) * intensity

    upper.scale = (1.0 + 0.05 * swing * intensity, thigh_foreshorten, 1.0)
    upper.rotation_euler = (0.0, 0.0, math.radians(thigh_rot))

    # 2. Shin / Knee: bends sharply inward/back during swing passing pose (counter to thigh)
    #    so the knee forms a clear bend angle and the sneaker lifts cleanly off the ground!
    shin_foreshorten = 1.0 - (0.16 * swing + 0.04 * down_cushion) * intensity
    shin_rot = (-sign * (22.0 * swing) + sign * (5.0 * down_cushion)) * intensity

    lower.scale = (1.0, shin_foreshorten, 1.0)
    lower.rotation_euler = (0.0, 0.0, math.radians(shin_rot))

    # 3. Foot / Sneaker: drags/points down during swing, flattens on contact, peels on toe-off
    if foot is not None:
        foot_rot = (sign * (14.0 * swing - 8.0 * toe_off)) * intensity
        foot_scale_y = 1.0 - 0.10 * swing * intensity
        foot.scale = (1.0, foot_scale_y, 1.0)
        foot.rotation_euler = (0.0, 0.0, math.radians(foot_rot))


def apply_walk_natural(pb, t_sec: float, stride_hz: float = 1.35, intensity: float = 1.0):
    """
    Reusable natural cartoon walk routine with:
      - Weight-shifting pelvis sway (X), double-frequency bounce (Z), and hip tilt (rot Z)
      - Articulated knee lift & foreshortening on both legs + sneaker ankle flex
      - Counter-rotating torso & lagged head bob (overlapping action)
      - Opposite-phase arm swing with elbow follow-through
    """
    phase = t_sec * math.pi * 2.0 * stride_hz
    s = math.sin(phase)
    c = math.cos(phase)

    # Double-frequency vertical bounce: lowest on Down, highest on Passing
    bounce_z = (abs(s) * 0.065 - 0.025) * intensity
    # Lateral weight shift onto the planted foot (smooth sine)
    sway_x = (-c * 0.048) * intensity
    # Hip tilt: planted hip rises, swinging hip drops slightly
    pelvis_tilt = (s * 4.5) * intensity

    pb["pelvis"].location = (sway_x, 0.0, bounce_z)
    pb["pelvis"].rotation_euler = (0.0, 0.0, math.radians(pelvis_tilt))

    # Legs (180 degrees out of phase)
    _apply_leg_cycle(pb, "R", phase, intensity=intensity)
    _apply_leg_cycle(pb, "L", phase + math.pi, intensity=intensity)

    # Counter-rotating spine & lagged head bob
    pb["spine"].rotation_euler = (0.0, 0.0, math.radians(-s * 3.8 * intensity))
    pb["spine"].scale = (
        1.0 + math.cos(phase * 2.0) * 0.02 * intensity,
        1.0 - math.cos(phase * 2.0) * 0.02 * intensity,
        1.0,
    )
    head_lag = -math.sin(phase - 0.55) * 4.2 * intensity
    pb["head"].rotation_euler = (0.0, 0.0, math.radians(head_lag))

    # Opposite-phase natural arm swing from T-pose rest (-48° R, +48° L)
    # Kept slightly clear of torso/pants plane so arms never z-fight with coplanar hips
    arm_r_swing = -s * 10.0 * intensity
    arm_l_swing = s * 10.0 * intensity

    pb["arm_R_upper"].rotation_euler = (0.0, 0.0, math.radians(-48.0 + arm_r_swing))
    pb["arm_R_lower"].rotation_euler = (
        0.0,
        0.0,
        math.radians(-12.0 - max(0.0, -s) * 10.0 * intensity),
    )

    pb["arm_L_upper"].rotation_euler = (0.0, 0.0, math.radians(48.0 + arm_l_swing))
    pb["arm_L_lower"].rotation_euler = (
        0.0,
        0.0,
        math.radians(12.0 + max(0.0, s) * 10.0 * intensity),
    )


def apply_idle_breathing(pb, t_sec: float, breath_hz: float = 0.55):
    """Reusable living idle routine: calm breathing, relaxed arms, subtle head sway."""
    s = math.sin(t_sec * math.pi * 2.0 * breath_hz)
    pb["pelvis"].location = (0.0, 0.0, s * 0.012)
    pb["pelvis"].rotation_euler = (0.0, 0.0, 0.0)
    pb["spine"].scale = (1.0 + s * 0.015, 1.0 - s * 0.015, 1.0)
    pb["spine"].rotation_euler = (0.0, 0.0, math.radians(s * 1.2))
    pb["head"].rotation_euler = (0.0, 0.0, math.radians(math.sin(t_sec * 1.7) * 2.4))

    pb["arm_R_upper"].rotation_euler = (0.0, 0.0, math.radians(-62.0 + s * 2.0))
    pb["arm_R_lower"].rotation_euler = (0.0, 0.0, math.radians(-12.0))
    pb["arm_L_upper"].rotation_euler = (0.0, 0.0, math.radians(62.0 - s * 2.0))
    pb["arm_L_lower"].rotation_euler = (0.0, 0.0, math.radians(12.0))

    for side in ("R", "L"):
        pb[f"leg_{side}_upper"].scale = (1.0, 1.0, 1.0)
        pb[f"leg_{side}_upper"].rotation_euler = (0.0, 0.0, 0.0)
        pb[f"leg_{side}_lower"].scale = (1.0, 1.0, 1.0)
        pb[f"leg_{side}_lower"].rotation_euler = (0.0, 0.0, 0.0)
        if f"foot_{side}" in pb:
            pb[f"foot_{side}"].scale = (1.0, 1.0, 1.0)
            pb[f"foot_{side}"].rotation_euler = (0.0, 0.0, 0.0)


def apply_talk_gestures(pb, t_sec: float, energy: float, is_speaking: bool):
    """
    Reusable upper-body speaking overlay: layers expressive hand gestures & vocal head nods
    cleanly on top of any lower-body routine (e.g., `apply_walk_natural` or `apply_idle_breathing`).
    """
    if not is_speaking:
        return

    # Add subtle vocal emphasis to spine & head
    cur_spine_z = pb["spine"].rotation_euler[2]
    pb["spine"].rotation_euler = (0.0, 0.0, cur_spine_z + math.radians(energy * 2.2))

    cur_head_z = pb["head"].rotation_euler[2]
    nod = math.sin(t_sec * 4.8) * 3.8 * energy
    pb["head"].rotation_euler = (0.0, 0.0, cur_head_z + math.radians(nod))

    # Left arm (viewer's right, with smartwatch) gestures naturally while explaining
    gest = math.sin(t_sec * 5.0) * (10.0 + energy * 16.0)
    pb["arm_L_upper"].rotation_euler = (
        0.0,
        0.0,
        math.radians(46.0 - energy * 14.0 + math.sin(t_sec * 2.6) * 5.0),
    )
    pb["arm_L_lower"].rotation_euler = (0.0, 0.0, math.radians(-28.0 - gest))


def apply_wave_overlay(pb, t_sec: float, wave_hz: float = 2.2):
    """Reusable friendly YouTube wave overlay for the left arm + happy head tilt."""
    s = math.sin(t_sec * math.pi * 2.0 * wave_hz)
    pb["spine"].rotation_euler = (0.0, 0.0, math.radians(-3.5 + s * 1.8))
    pb["head"].rotation_euler = (0.0, 0.0, math.radians(5.0 + s * 2.5))
    pb["arm_L_upper"].rotation_euler = (0.0, 0.0, math.radians(-26.0))
    pb["arm_L_lower"].rotation_euler = (0.0, 0.0, math.radians(-42.0 + s * 22.0))


def get_mouth_at_time(cues, t_sec: float) -> str:
    for cue in cues:
        if cue["start"] <= t_sec < cue["end"]:
            return cue["value"]
    return "X"


def apply_face_performance(mouth_objs, blink_obj, frame: int, fps: float, lipsync_data=None):
    """Reusable face routine: drives Rhubarb-compatible lip-sync + natural periodic blinking."""
    t_sec = (frame - 1) / float(fps)
    cues = lipsync_data.get("mouthCues", []) if lipsync_data else []
    mouth = get_mouth_at_time(cues, t_sec)

    for shape, obj in mouth_objs.items():
        hidden = shape != mouth
        obj.hide_render = hidden
        obj.hide_viewport = hidden
        obj.keyframe_insert("hide_render", frame=frame)
        obj.keyframe_insert("hide_viewport", frame=frame)

    cycle = int(round(fps * 3.2))
    is_blink = ((frame - 1) % cycle) >= (cycle - 4)
    blink_obj.hide_render = not is_blink
    blink_obj.hide_viewport = not is_blink
    blink_obj.keyframe_insert("hide_render", frame=frame)
    blink_obj.keyframe_insert("hide_viewport", frame=frame)

    return mouth


def apply_front_idle(pb, t_sec: float, breath_hz: float = 0.5):
    """
    Reusable front-facing SILENT idle routine:
    Relaxed breathing, subtle torso sway, gentle head micro-motion, arms comfortably
    lowered clear of the hips (zero overlap), feet planted firmly.
    """
    s = math.sin(t_sec * math.pi * 2.0 * breath_hz)
    pb["pelvis"].location = (math.sin(t_sec * math.pi * breath_hz) * 0.012, 0.0, s * 0.014)
    pb["pelvis"].rotation_euler = (0.0, 0.0, 0.0)
    pb["spine"].scale = (1.0 + s * 0.012, 1.0 - s * 0.012, 1.0)
    pb["spine"].rotation_euler = (0.0, 0.0, math.radians(s * 1.4))
    pb["head"].rotation_euler = (0.0, 0.0, math.radians(math.sin(t_sec * 1.6) * 2.8))

    # Relaxed arms clear of the hips
    pb["arm_R_upper"].rotation_euler = (0.0, 0.0, math.radians(-50.0 + s * 2.2))
    pb["arm_R_lower"].rotation_euler = (0.0, 0.0, math.radians(-10.0 - s * 2.0))
    pb["arm_L_upper"].rotation_euler = (0.0, 0.0, math.radians(50.0 - s * 2.2))
    pb["arm_L_lower"].rotation_euler = (0.0, 0.0, math.radians(10.0 + s * 2.0))

    for side in ("R", "L"):
        pb[f"leg_{side}_upper"].scale = (1.0, 1.0, 1.0)
        pb[f"leg_{side}_upper"].rotation_euler = (0.0, 0.0, 0.0)
        pb[f"leg_{side}_lower"].scale = (1.0, 1.0, 1.0)
        pb[f"leg_{side}_lower"].rotation_euler = (0.0, 0.0, 0.0)
        if f"foot_{side}" in pb:
            pb[f"foot_{side}"].scale = (1.0, 1.0, 1.0)
            pb[f"foot_{side}"].rotation_euler = (0.0, 0.0, 0.0)


def apply_front_talk(pb, t_sec: float, energy: float, is_speaking: bool):
    """
    Reusable front-facing TALKING presenter routine:
    Starts from planted idle stance and layers expressive YouTube presenter hand gestures,
    subtle torso lean, and vocal emphasis head nods.
    """
    apply_front_idle(pb, t_sec, breath_hz=0.55)
    if not is_speaking:
        return

    e = clamp(energy, 0.0, 1.0)
    pb["spine"].rotation_euler = (0.0, 0.0, math.radians(math.sin(t_sec * 2.4) * 2.2 + e * 1.8))
    pb["head"].rotation_euler = (0.0, 0.0, math.radians(math.sin(t_sec * 4.6) * 4.2 * e))

    # Both arms gesture conversationally while staying clear of the torso
    gest_l = math.sin(t_sec * 4.8) * (8.0 + e * 14.0)
    gest_r = math.cos(t_sec * 3.9) * (6.0 + e * 10.0)
    pb["arm_L_upper"].rotation_euler = (0.0, 0.0, math.radians(38.0 - e * 14.0 + math.sin(t_sec * 2.5) * 5.0))
    pb["arm_L_lower"].rotation_euler = (0.0, 0.0, math.radians(-24.0 - gest_l))
    pb["arm_R_upper"].rotation_euler = (0.0, 0.0, math.radians(-42.0 + e * 10.0 + math.cos(t_sec * 2.1) * 4.0))
    pb["arm_R_lower"].rotation_euler = (0.0, 0.0, math.radians(16.0 + gest_r))


def _apply_side_leg(pb, name_prefix: str, phase: float, direction: int = 1, intensity: float = 1.0):
    """
    True 2D side-profile leg cycle on a clean 0° vertical leg!
    `direction = +1` (facing RIGHT) or `-1` (facing LEFT).
    Knees ALWAYS bend backward relative to the walking direction!
    """
    upper = pb[f"{name_prefix}_upper"]
    lower = pb[f"{name_prefix}_lower"]
    foot = pb.get(f"{name_prefix}_foot")

    s = math.sin(phase)   # +1 = forward swing peak, -1 = back push-off peak
    c = math.cos(phase)   # +1 = passing pose (mid-swing forward), -1 = mid-stance

    thigh_rot = direction * (-s * 25.0 * intensity)
    passing_lift = max(0.0, c)
    contact_cushion = max(0.0, s) * 0.20
    knee_bend = direction * ((4.0 + 42.0 * passing_lift + 10.0 * contact_cushion) * intensity)
    ankle_rot = direction * ((-12.0 * max(0.0, s) + 18.0 * max(0.0, -s) + 8.0 * passing_lift) * intensity)

    upper.rotation_euler = (0.0, 0.0, math.radians(thigh_rot))
    lower.rotation_euler = (0.0, 0.0, math.radians(knee_bend))
    if foot is not None:
        foot.rotation_euler = (0.0, 0.0, math.radians(ankle_rot))


def apply_walk_side(pb, t_sec: float, stride_hz: float = 1.35, direction: int = 1, intensity: float = 1.0):
    """
    Reusable natural 2D SIDE-PROFILE walk routine for BOTH directions (`direction=+1` right, `-1` left):
      - Near Leg (IN FRONT) and Far Leg (BEHIND) cross cleanly with backward knee bend
      - Double-frequency pelvis bounce + forward walk lean + lagged head bob
      - BOTH arms swing naturally forward & backward in opposite phase to their matching legs!
    """
    phase = t_sec * math.pi * 2.0 * stride_hz
    s = math.sin(phase)

    bounce_z = (-abs(s) * 0.065 + 0.03) * intensity
    pb["pelvis"].location = (0.0, 0.0, bounce_z)
    pb["pelvis"].rotation_euler = (0.0, 0.0, math.radians(direction * -2.0 * intensity))

    # Near leg & Far leg (180° out of phase)
    near_leg = "leg_right" if direction == 1 else "leg_left"
    far_leg = "leg_left" if direction == 1 else "leg_right"
    _apply_side_leg(pb, near_leg, phase, direction=direction, intensity=intensity)
    _apply_side_leg(pb, far_leg, phase + math.pi, direction=direction, intensity=intensity)

    pb["spine"].rotation_euler = (
        0.0,
        0.0,
        math.radians(direction * (-2.5 + math.sin(phase * 2.0) * 1.5) * intensity),
    )
    pb["head"].rotation_euler = (
        0.0,
        0.0,
        math.radians(direction * math.sin(phase * 2.0 - 0.6) * 3.0 * intensity),
    )

    near_arm_rot = direction * (s * 26.0 * intensity)
    pb["arm_near_upper"].rotation_euler = (0.0, 0.0, math.radians(near_arm_rot))
    pb["arm_near_lower"].rotation_euler = (
        0.0,
        0.0,
        math.radians(direction * (-14.0 - max(0.0, -s) * 20.0 * intensity)),
    )

    far_arm_rot = direction * (-s * 26.0 * intensity)
    pb["arm_far_upper"].rotation_euler = (0.0, 0.0, math.radians(far_arm_rot))
    pb["arm_far_lower"].rotation_euler = (
        0.0,
        0.0,
        math.radians(direction * (-14.0 - max(0.0, s) * 20.0 * intensity)),
    )


def apply_talk_gestures_side(pb, t_sec: float, energy: float, is_speaking: bool, direction: int = 1):
    """
    Reusable side-profile speaking overlay (works for both right & left directions):
    keeps BOTH arms swinging with the walk while adding subtle vocal emphasis.
    """
    if not is_speaking:
        return

    cur_head_z = pb["head"].rotation_euler[2]
    nod = direction * math.sin(t_sec * 4.8) * 3.6 * energy
    pb["head"].rotation_euler = (0.0, 0.0, cur_head_z + math.radians(nod))

    cur_near_low = pb["arm_near_lower"].rotation_euler[2]
    pb["arm_near_lower"].rotation_euler = (0.0, 0.0, cur_near_low - math.radians(direction * 10.0 * energy))


def apply_turn_transition(
    pb,
    progress: float,
    direction: int = 1,
    to_front: bool = True,
    rig_kind: str = "3q",
):
    """
    6-frame turn transition routine (`progress` in [0.0 .. 1.0]) chaining
    profile <-> 3/4 <-> front with cartoon squash & stretch, head lead, and foot settle.

    `direction = +1` (right side) or `-1` (left side).
    `rig_kind` is one of `'side'`, `'3q'`, or `'front'`.
    """
    p = clamp(progress, 0.0, 1.0)
    # Mid-turn squash & stretch bell curve (peaks around p = 0.5)
    mid_bell = math.sin(p * math.pi)
    squash_z = 1.0 - 0.045 * mid_bell
    stretch_x = 1.0 + 0.035 * mid_bell
    # Slight anticipation/settle dip on pelvis
    dip_z = -0.025 * mid_bell

    turn_sign = direction * (-1.0 if to_front else 1.0)

    if rig_kind == "side":
        pb["pelvis"].location = (0.0, 0.0, dip_z)
        pb["pelvis"].rotation_euler = (0.0, 0.0, math.radians(turn_sign * 3.0 * mid_bell))
        pb["spine"].scale = (stretch_x, squash_z, 1.0)
        pb["spine"].rotation_euler = (0.0, 0.0, math.radians(turn_sign * 4.0 * mid_bell))
        pb["head"].rotation_euler = (0.0, 0.0, math.radians(turn_sign * 6.0 * mid_bell))
        pb["arm_near_upper"].rotation_euler = (0.0, 0.0, math.radians(direction * 8.0 * mid_bell))
        pb["arm_near_lower"].rotation_euler = (0.0, 0.0, math.radians(direction * -10.0))
        pb["arm_far_upper"].rotation_euler = (0.0, 0.0, math.radians(direction * -6.0 * mid_bell))
        pb["arm_far_lower"].rotation_euler = (0.0, 0.0, math.radians(direction * -8.0))
        for leg in ("leg_right", "leg_left"):
            pb[f"{leg}_upper"].rotation_euler = (0.0, 0.0, math.radians(direction * -4.0 * mid_bell))
            pb[f"{leg}_lower"].rotation_euler = (0.0, 0.0, math.radians(direction * 8.0 * mid_bell))
            if f"{leg}_foot" in pb:
                pb[f"{leg}_foot"].rotation_euler = (0.0, 0.0, math.radians(direction * -4.0 * mid_bell))
    elif rig_kind == "3q":
        # 3/4 view sprite already has relaxed arms; apply subtle squash, head lead, and weight shift
        pb["pelvis"].location = (turn_sign * 0.015 * mid_bell, 0.0, dip_z)
        pb["pelvis"].rotation_euler = (0.0, 0.0, math.radians(turn_sign * 2.5 * mid_bell))
        pb["spine"].scale = (stretch_x, squash_z, 1.0)
        pb["spine"].rotation_euler = (0.0, 0.0, math.radians(turn_sign * 3.5 * mid_bell))
        pb["head"].rotation_euler = (0.0, 0.0, math.radians(turn_sign * 5.0 * mid_bell))
    else:
        # Front rig: lower T-pose arms to relaxed idle stance + settle overshoot
        settle = (1.0 - p) if to_front else p
        pb["pelvis"].location = (0.0, 0.0, -0.014 * settle)
        pb["pelvis"].rotation_euler = (0.0, 0.0, math.radians(turn_sign * 2.0 * settle))
        pb["spine"].scale = (1.0 + 0.02 * settle, 1.0 - 0.02 * settle, 1.0)
        pb["spine"].rotation_euler = (0.0, 0.0, math.radians(turn_sign * 2.5 * settle))
        pb["head"].rotation_euler = (0.0, 0.0, math.radians(turn_sign * 4.0 * settle))

        pb["arm_R_upper"].rotation_euler = (0.0, 0.0, math.radians(-64.0 - 3.0 * settle))
        pb["arm_R_lower"].rotation_euler = (0.0, 0.0, math.radians(-10.0))
        pb["arm_L_upper"].rotation_euler = (0.0, 0.0, math.radians(64.0 + 3.0 * settle))
        pb["arm_L_lower"].rotation_euler = (0.0, 0.0, math.radians(10.0))
        for side in ("R", "L"):
            pb[f"leg_{side}_upper"].scale = (1.0, 1.0, 1.0)
            pb[f"leg_{side}_upper"].rotation_euler = (0.0, 0.0, 0.0)
            pb[f"leg_{side}_lower"].scale = (1.0, 1.0, 1.0)
            pb[f"leg_{side}_lower"].rotation_euler = (0.0, 0.0, 0.0)
            if f"foot_{side}" in pb:
                pb[f"foot_{side}"].scale = (1.0, 1.0, 1.0)
                pb[f"foot_{side}"].rotation_euler = (0.0, 0.0, 0.0)

