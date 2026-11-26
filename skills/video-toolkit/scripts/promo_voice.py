#!/usr/bin/env python3
"""promo_voice.py <project> : voice a promo project's narration.json, one file per scene.

Reads <project>/narration.json:
  {"brand": "trustabl", "tts": {...optional, else the brand profile's}, "lines": {scene id: text}}
Lints every line (narration_lint.py; errors stop the run), voices it through tts_engines.speak()
with the brand's pronounce map, and writes
  <project>/public/vo/<id>.mp3   the scene's audio
  <project>/src/vo.json          {id: {text, dur, starts, durs}}, read by src/voice.ts
so each scene lasts as long as its line and cue(id, phrase) lands on the words.
Sentences are cached in <project>/.tts-cache, so editing one line re-voices only that line.
"""
import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from narration_lint import lint  # noqa: E402
from pronounce import load_map  # noqa: E402
from tts_engines import speak  # noqa: E402


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    proj = os.path.abspath(sys.argv[1])
    with open(os.path.join(proj, "narration.json"), encoding="utf-8") as f:
        narr = json.load(f)
    brand = narr.get("brand", os.environ.get("BRAND_PROFILE", "trustabl"))
    tts = narr.get("tts")
    if not tts:
        with open(os.path.join(HERE, "..", "profiles", f"{brand}.json"), encoding="utf-8") as f:
            tts = json.load(f).get("tts") or {"engine": "edge", "voice": "en-US-AvaNeural"}
    lines = narr["lines"]

    errors = 0
    for sid, text in lines.items():
        for level, msg in lint(text):
            print(f"{level}: {sid}: {msg}")
            errors += level == "error"
    if errors:
        sys.exit(f"{errors} narration error(s): fix narration.json before voicing")

    vo_dir = os.path.join(proj, "public", "vo")
    os.makedirs(vo_dir, exist_ok=True)
    cache = os.path.join(proj, ".tts-cache")
    pmap = load_map(brand=brand)
    out = {}
    for sid, text in lines.items():
        wav = os.path.join(cache, f"_{sid}.wav")
        os.makedirs(cache, exist_ok=True)
        r = speak(text, wav, tts, pmap, cache)
        subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", wav, "-c:a", "libmp3lame", "-b:a", "192k",
                        os.path.join(vo_dir, f"{sid}.mp3")], check=True)
        out[sid] = {"text": text, **r}
        print(f"{sid}: {r['dur']:.2f}s, sentences at {r['starts']}")
    with open(os.path.join(proj, "src", "vo.json"), "w", encoding="utf-8") as f:
        json.dump(out, f, indent=2)
        f.write("\n")
    print(f"total voice {sum(v['dur'] for v in out.values()):.1f}s across {len(out)} scenes")


if __name__ == "__main__":
    main()
