import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "skills", "video-toolkit", "scripts"))
from qa_color import hex_rgb, tag_problems  # noqa: E402


def test_hex_rgb_accepts_hash_or_bare():
    assert hex_rgb("#0D1B2A") == [13, 27, 42] == hex_rgb("0d1b2a")


def test_limited_bt709_passes():
    assert tag_problems({"pix_fmt": "yuv420p", "color_range": "tv", "color_space": "bt709"}) == []


def test_remotion_jpeg_output_fails_on_every_tag():
    got = tag_problems({"pix_fmt": "yuvj420p", "color_range": "pc", "color_space": "bt470bg"})
    assert got == ["pix_fmt=yuvj420p (want yuv420p)", "color_range=pc (want tv)", "color_space=bt470bg (want bt709)"]


def test_untagged_fails():
    assert tag_problems({"pix_fmt": "yuv420p"}) == ["color_range=unknown (want tv)", "color_space=unknown (want bt709)"]
