#!/usr/bin/env python3
"""Check a delivered video decodes the same in every player: limited-range BT.709 yuv420p,
and (with --hex) a flat background patch that comes back as the design colour.

Why: Remotion's JPEG frame path wrote full-range yuvj420p, and the user's Windows player
ignored the range tag and decoded it as limited range, so the navy #0D1B2A showed as
(0,13,30), dark and noisy (2026-10-06). ffprobe tags alone catch that; the patch check also
catches a wrong matrix (BT.601 values tagged BT.709 decode a few levels dark).

Usage: python qa_color.py video.mp4 [--hex 0D1B2A] [--patch x,y,w,h] [--at SECONDS] [--tol 2]
  --patch defaults to a small square near the bottom-left corner (the template's side
  gutter, plain background); --at defaults to the middle of the video.
Exit 0 PASS, 1 FAIL.
"""
import argparse, json, subprocess, sys

WANT = {"pix_fmt": "yuv420p", "color_range": "tv", "color_space": "bt709"}


def hex_rgb(h):
    h = h.lstrip("#")
    return [int(h[i:i + 2], 16) for i in (0, 2, 4)]


def tag_problems(stream):
    """Every tag that is not limited-range BT.709 yuv420p, as 'key=got (want x)'."""
    return [f"{k}={stream.get(k, 'unknown')} (want {v})" for k, v in WANT.items() if stream.get(k) != v]


def patch_rgb(video, at, x, y, w, h):
    """Median RGB of a patch, decoded the way ffmpeg reads the file's own tags."""
    import numpy as np
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{at:.3f}", "-i", video, "-frames:v", "1",
                          "-vf", f"crop={w}:{h}:{x}:{y}", "-pix_fmt", "rgb24", "-f", "rawvideo", "-"],
                         capture_output=True, check=True, stdin=subprocess.DEVNULL).stdout
    return np.median(np.frombuffer(raw, np.uint8).reshape(-1, 3), axis=0).astype(int).tolist()


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("video")
    ap.add_argument("--hex", help="design colour of the patch, e.g. 0D1B2A (the template's navy paper)")
    ap.add_argument("--patch", help="x,y,w,h in output pixels")
    ap.add_argument("--at", type=float)
    ap.add_argument("--tol", type=int, default=2, help="max per-channel difference (default 2)")
    a = ap.parse_args()

    info = json.loads(subprocess.check_output(
        ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
         "stream=pix_fmt,color_range,color_space,color_transfer,color_primaries,width,height:format=duration",
         "-of", "json", a.video], stdin=subprocess.DEVNULL))
    st, dur = info["streams"][0], float(info["format"]["duration"])
    fails = tag_problems(st)
    print(f"tags: {st['pix_fmt']} range={st.get('color_range')} matrix={st.get('color_space')} "
          f"transfer={st.get('color_transfer')} primaries={st.get('color_primaries')}")
    if a.hex:
        W, H = st["width"], st["height"]
        x, y, w, h = [int(v) for v in a.patch.split(",")] if a.patch else \
            [int(W * 0.02), int(H * 0.85), max(8, int(W * 0.03)), max(8, int(W * 0.03))]
        at = a.at if a.at is not None else dur / 2
        got, want = patch_rgb(a.video, at, x, y, w, h), hex_rgb(a.hex)
        off = max(abs(g - t) for g, t in zip(got, want))
        print(f"patch {x},{y},{w},{h} @ {at:.1f}s: {tuple(got)} vs design {tuple(want)} (off by {off})")
        if off > a.tol:
            fails.append(f"patch decodes {tuple(got)}, design {tuple(want)}: off by {off} > {a.tol}")
    for f in fails:
        print(f"FAIL {f}")
    print("VERDICT: " + ("FAIL" if fails else "PASS"))
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
