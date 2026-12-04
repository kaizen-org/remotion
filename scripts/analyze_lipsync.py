"""
Acoustic Lip-Sync & Vocal Emphasis Analyzer (Rhubarb JSON compatible).

Reads any 16-bit PCM WAV file and outputs a JSON containing:
  - `mouthCues`: Rhubarb-format mouth shapes (X, A, B, C, D, E, F) with start/end times
  - `frameEnergy`: normalized [0..1] vocal energy per video frame for driving head nods & gestures
  - `durationSec`, `fps`, `totalFrames`

Usage:
  python3 scripts/analyze_lipsync.py public/audio/voz.wav src/cartoon2d/animation/voz_lipsync.json --fps 30
"""

import argparse
import json
import math
import struct
import wave


def analyze_wav(wav_path: str, fps: int = 30):
    with wave.open(wav_path, "rb") as w:
        ch = w.getnchannels()
        sr = w.getframerate()
        sw = w.getsampwidth()
        n_frames = w.getnframes()
        raw = w.readframes(n_frames)

    if sw != 2:
        raise ValueError(f"Expected 16-bit PCM WAV, got sample width {sw}")

    samples = struct.unpack(f"<{n_frames * ch}h", raw)
    if ch > 1:
        samples = [sum(samples[i : i + ch]) / ch for i in range(0, len(samples), ch)]

    duration = len(samples) / float(sr)
    total_video_frames = int(math.ceil(duration * fps))
    spf = sr / float(fps)

    # First pass: compute per-frame RMS and ZCR
    rms_list = []
    zcr_list = []
    low_ratio_list = []

    for f in range(total_video_frames):
        s0 = int(f * spf)
        s1 = min(len(samples), int((f + 1) * spf))
        chunk = samples[s0:s1]
        if not chunk:
            rms_list.append(0.0)
            zcr_list.append(0.0)
            low_ratio_list.append(0.0)
            continue

        n = len(chunk)
        rms = math.sqrt(sum(x * x for x in chunk) / n) / 32768.0
        zcr = sum(1 for i in range(1, n) if (chunk[i - 1] >= 0) != (chunk[i] >= 0)) / float(max(1, n - 1))

        # Simple 1st-difference energy ratio (high = sibilant/fricatives, low = rounded vowels O/U)
        diff_rms = math.sqrt(sum((chunk[i] - chunk[i - 1]) ** 2 for i in range(1, n)) / max(1, n - 1)) / 32768.0
        brightness = diff_rms / (rms + 1e-6)

        rms_list.append(rms)
        zcr_list.append(zcr)
        low_ratio_list.append(brightness)

    # Normalize RMS robustly using 95th percentile
    sorted_rms = sorted(rms_list)
    p95 = sorted_rms[int(len(sorted_rms) * 0.95)] if sorted_rms else 1.0
    p95 = max(p95, 1e-4)
    norm_energy = [min(1.0, r / p95) for r in rms_list]

    # Map each frame to a Preston Blair / Rhubarb mouth shape
    raw_shapes = []
    for f in range(total_video_frames):
        e = norm_energy[f]
        zcr = zcr_list[f]
        bright = low_ratio_list[f]

        if e < 0.06:
            shape = "X"  # silence / closed
        elif e < 0.14:
            shape = "A"  # pressed lips / soft consonant
        elif zcr > 0.22 or bright > 0.72:
            shape = "F" if e < 0.35 else "B"  # F/V/S/T fricatives & teeth
        elif e > 0.68:
            shape = "D"  # wide open A/AH vowel
        elif bright < 0.32 and e > 0.25:
            shape = "E"  # rounded O/U vowel
        elif e > 0.36:
            shape = "C"  # open E/AE vowel
        else:
            shape = "B"  # slightly open

        raw_shapes.append(shape)

    # Smooth 1-frame glitches so mouth animation reads cleanly at 30fps
    smoothed = list(raw_shapes)
    for i in range(1, len(raw_shapes) - 1):
        if raw_shapes[i - 1] == raw_shapes[i + 1] and raw_shapes[i] != raw_shapes[i - 1]:
            smoothed[i] = raw_shapes[i - 1]

    # Compress consecutive identical shapes into Rhubarb mouthCues
    cues = []
    if smoothed:
        cur_val = smoothed[0]
        cur_start = 0
        for i in range(1, len(smoothed)):
            if smoothed[i] != cur_val:
                cues.append(
                    {
                        "start": round(cur_start / float(fps), 4),
                        "end": round(i / float(fps), 4),
                        "value": cur_val,
                    }
                )
                cur_val = smoothed[i]
                cur_start = i
        cues.append(
            {
                "start": round(cur_start / float(fps), 4),
                "end": round(len(smoothed) / float(fps), 4),
                "value": cur_val,
            }
        )

    return {
        "durationSec": round(duration, 3),
        "fps": fps,
        "totalFrames": total_video_frames,
        "mouthCues": cues,
        "frameEnergy": [round(e, 3) for e in norm_energy],
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("wav_path")
    parser.add_argument("out_json")
    parser.add_argument("--fps", type=int, default=30)
    args = parser.parse_args()

    result = analyze_wav(args.wav_path, fps=args.fps)
    with open(args.out_json, "w", encoding="utf-8") as f:
        json.dump(result, f, indent=2)
    print(
        f"[OK] Generated {len(result['mouthCues'])} mouth cues over {result['durationSec']}s ({result['totalFrames']} frames) -> {args.out_json}"
    )


if __name__ == "__main__":
    main()
