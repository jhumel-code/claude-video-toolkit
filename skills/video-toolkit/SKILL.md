---
name: video-toolkit
description: >
  This skill should be used when the user wants to produce a marketing, demo, or explainer
  video from the command line: "make a demo video", "record a terminal/CLI demo", "narrate
  a screencast", "record a Claude Code session", "make an explainer video", "make a brand
  intro", "create an animated banner", or "finish/color-grade a rendered video". A free,
  deterministic VHS + edge-tts + ffmpeg pipeline for real terminal footage, a Remotion
  template for animated diagram explainers, and Pillow motion graphics. Brand-agnostic via
  JSON brand profiles (Trustabl ships as the example).
metadata:
  version: "0.3.0"
---

# Claude Video Toolkit

Produce narrated terminal demos (VHS + edge-tts + ffmpeg), animated diagram explainers
(Remotion), recorded Claude Code sessions, and brand intros/banners (Pillow), fully from the
CLI. Brand identity is **data**: a profile in `profiles/<name>.json`.

Paths below are relative to this skill's directory. Read the matching guide in
`references/` before running a workflow; run the tools in `scripts/`.

## Prerequisites: check first, fail loudly if missing
- **Host:** `ffmpeg` + `ffprobe`; Python 3 with `pip install edge-tts pillow numpy`.
- **VHS recording and `review.sh` run in WSL** (Ubuntu) as a non-root `demo` user:
  `vhs` + `ttyd` + chromium libs, `tesseract-ocr`, and `faster-whisper`
  (`references/12-self-review.md`). Windows VHS hangs.
- **Remotion explainers:** Node + `npm install` in a copy of the template.
- If a tool is missing, tell the user exactly what to install before running.

## Brand profiles
- `BRAND_PROFILE=<name>` (default `trustabl`); `example-northwind.json` proves genericity.
- A profile carries the look (`palette`, `logo`, fonts, `grade`), the voice (`voice`,
  `rate`, `pronounce` respellings), the terminal style (`terminal`: canvas size, font
  size, theme, margin colour), and `intro_clip`, the brand's official intro if it has one.
- `python scripts/brand_config.py show <profile>` prints all of it. Schema:
  `references/11-brand-profiles.md`.

## Golden rules (non-negotiable)
1. **Official intro first.** If `python scripts/brand_config.py intro` prints a clip, that
   clip IS the intro: `assemble.py` prepends it. Never generate one for that brand
   (`brand_intro.py` refuses). Trustabl demos: official intro, no outro. The opening
   narration still has to say what the video is for.
2. **Real footage.** A demo shows real commands producing real output, recorded with VHS.
   Never a Pillow slideshow of fake terminal frames unless the user asks for one.
3. **Native pixels.** Record terminals at the canvas size (gentape.py does, from the
   profile). The builders pad, never upscale or stretch, footage that fits the canvas.
4. **The brand's voice** comes from the profile's `tts` block (Trustabl: Kokoro `af_heart`,
   chosen by ear on 2026-09-29, slowed on 2026-10-06 to speed 0.85 with 0.55 s / 1.1 s
   sentence / paragraph pauses after the user found 0.93 too fast; engines and setup in
   `references/14-narration-voice.md`). edge-tts is the fallback and must be
   English-locked: `*MultilingualNeural` voices are refused because they code-switch on
   coined words, which respelling cannot fix.
5. **You cannot hear audio.** `review.sh` checks sync, spillover, loudness and on-screen
   text; its `pron_suspect` notes mean a human spot-listens that beat.
6. **Verify frames yourself** (`ffmpeg -ss N -i v.mp4 -frames:v 1 f.png`). Vision
   subagents hallucinate on runs of near-identical terminal frames.
7. **Narration sounds like a person:** short sentences, contractions, "you", one list at
   most, no "X: the Y" reveals or tagline closers, no structural labels ("Act one",
   "Part 2"), no em dashes. Introduce each beat before it lands, and keep claims to what
   the footage shows. The builders lint every line (`scripts/narration_lint.py`) before
   voicing it; `references/14-narration-voice.md` has the rules and the voice engines.
8. **VHS only in WSL**, as `demo`, with absolute `/home/demo/demo/` paths, and a tape's
   `Output` must be relative. Live timing changes on every take: re-pin after re-recording.

## Terminal demo (the main path)
```bash
python scripts/gentape.py batch.json                 # tapes in the brand's house style
wsl.exe -u demo bash -s <<'EOF'                      # quoted heredoc: wsl.exe mangles $
cd /home/demo/demo && vhs f01.tape
EOF
python scripts/beats.py f01.mp4 --spec spec.json --sheet pins.png   # pins ts/res/end per beat
# look at pins.png, write narration a/b + expect tokens into spec.json
python scripts/vid.py spec.json                      # -> out/<name>.mp4 + <name>.beats.json
bash scripts/review.sh out/<name>.mp4                # in WSL; gate on exit code 0
python scripts/assemble.py out/<name>.mp4 out/joined.mp4          # + official intro
bash scripts/finish.sh out/joined.mp4 final.mp4 demo
```
- `batch.json` (`templates/batch.example.json`): commands may contain double quotes. Env
  the commands need goes in the entry's `setup`: the VHS shell does not reliably source
  `~/.bashrc`, and a missing licence var fails silently behind `2>/dev/null`.
- `beats.py` needs the clear-before-each-command structure gentape emits. For tmux
  dual screens or long streams, pin by hand from a contact sheet. For scroll or stream
  beats that should keep moving under the narration, set `"play_b": true` and use the
  beat's `first_out` as `res`.
- Full detail: `references/02-terminal-demo-factory.md`.

## Explainer video (Remotion)
Copy `templates/remotion-diagrams/` (Headway v3), `npm install`, write the script in
`narration.json`, and voice it with `python scripts/voice.py <project>`: it lints the
script, writes the audio, transcribes it, and writes every section duration and word time
the specs use (`audioDur: NARRATION.<id>.dur`, reveals pinned to the word that names them
via `w(id, phrase)`). Read its "check:" lines: slow Kokoro blurs some words, so reword
those lines and re-voice. Author `src/specs.tsx`. QA with
`npx remotion still` first, then render `ExplainerWorking` (IntroA + sections, no outro).
4K: `--scale=1.5 --crf=10 --concurrency=2`, in the background (about 30 min per 4 min).
That render is the deliverable: no `finish.sh` pass (see Finishing). The template's
`remotion.config.ts` renders PNG frames in limited-range BT.709 and tags the file; keep it.
Gate delivery on `python scripts/qa_color.py out/explainer.mp4 --hex 0D1B2A` (exit 0):
the tags must read yuv420p / tv / bt709 and the background must decode to the brand hex.
Keep the faint dot grid in `Bg`: the user wants it.
Detail: `references/13-remotion-diagrams.md` and the template README.

## Promo video (Remotion)
For a 30 to 60 second product promo, copy `templates/remotion-promo/`: real screens on
tilted 3D planes, a camera that tours each field as the voice names it, kinetic type, one
continuous backdrop. Write one line per scene in `narration.json` and voice it with
`python scripts/promo_voice.py <project>` (lints, voices with the brand's pronounce map,
writes `public/vo/*.mp3` and `src/vo.json`); `cue(id, phrase)` times every reveal and
camera stop to the words. Capture screens at 1600x900, deviceScaleFactor 2
(`scripts/promo_screen.sh` renders mocked HTML screens) and aim the camera with
`planePoint()`, never by measuring stills. QA with `npm run stills`, render with
`npm run render`, then gate on `python scripts/motion_check.py out/promo.mp4 --fps 15
--max-still 0.6` (promos keep moving; explainers sit at 86 to 93% still) and bring the
voice to -16 LUFS with `npm run loudnorm` (video copied, no `finish.sh`). Promo voice runs
faster than explainers: Kokoro `af_heart` at 0.95. Never commit unreleased product screens
to this public repo. Detail: `references/15-remotion-promo.md` and the template README.

## Real Claude Code session
VHS drives `claude` in WSL; `session_vid.py` re-paces the long take from a scenes spec
(`templates/session.example.json`). Detail: `references/03-recording-claude-sessions.md`.

## Brand intro / banner (brands without an official intro)
```bash
BRAND_PROFILE=<p> OUT_DIR=<dir> python scripts/brand_intro.py intro       # or: banner
WORKDIR=<dir> python scripts/sound_gen.py                                 # intro_audio.wav
ffmpeg -i <dir>/intro_silent.mp4 -i <dir>/intro_audio.wav -c:v copy -c:a aac -shortest intro.mp4
GRADE="$(python scripts/brand_config.py grade <p>)" bash scripts/finish.sh intro.mp4 intro_final.mp4 brand
```
`python scripts/brand_intro.py intro mock` renders a 6-frame storyboard first. Detail:
`references/04-brand-intro-and-banner.md`, `references/05-sound-design.md`.

## Finishing (`finish.sh`, last step for VHS and Pillow output)
- `demo` mode for anything recorded (terminal, screen capture): deband only, crystal
  clear. The user rejected grain and vignette on narrated terminal footage.
- `brand` mode for Pillow motion graphics (brand intros, banners): deband + the
  profile's grade + light grain + a soft vignette.
- **Never finish a Remotion explainer.** Deliver the raw `--crf=10` render; its colours
  belong in `src/brand.ts`. The "weird texture" the user saw on 2026-10-06 was full-range
  video: Remotion's JPEG frame path wrote `yuvj420p`, their Windows player decoded it as
  limited range, and the navy #0D1B2A came out (0,13,30), dark and noisy. finish.sh kept
  it full range, so finishing never fixed it, and `GRAIN=2` added real grain on top.
- Every finish.sh output is limited-range BT.709 `yuv420p`, tagged, whatever the source
  (zscale converts range and matrix). Check a delivery with `scripts/qa_color.py`.
- Over ~2 minutes or at 4K pass `FAST=1`. Unknown modes are rejected.

## Long jobs
4K renders and finish passes run far past the Bash tool's 10-minute cap. Start them in
the background from the outset. If a shell does time out, ffmpeg keeps running: check
`tasklist` for it and wait, do not start a second pass on the same output.

## Verification discipline
Run `scripts/review.sh <body.mp4>` on the vid.py/session_vid.py output **before**
assembling and finishing, and gate on its exit code (0 PASS, 1 FAIL, 2 ERROR). It checks
narration-to-visual sync, spillover/double-voice, dead air, loudness/clipping, and
on-screen text (OCR) against the `.beats.json` sidecar. `expect` tokens per beat make the
OCR check precise. After assembling, check the seams and the true last frame yourself.
Detail: `references/12-self-review.md`.

## References
`references/`: 01 pipeline · 02 terminal-demo-factory · 03 recording-claude-sessions ·
04 brand-intro-and-banner · 05 sound-design · 06 voice-models · 07 environment-and-gotchas ·
08 research-report · 09 improvement-plan (historical) · 10 style-guide · 11 brand-profiles ·
12 self-review · 13 remotion-diagrams · 14 narration-voice · 15 remotion-promo · brand.md.

## Default template
`templates/remotion-diagrams/` is the default starting point for any brand/product
explainer: the Trustabl Artifacts Explainer system (IntroA bookend, navy `src/brand.ts`
tokens, Instrument Serif + Geist, one accent-tint focal node per figure, `slide()`
between sections; `fade()` superimposes same-position headers, so bookend edges only).
Improve this template rather than forking it ad hoc; add new templates beside it
(`templates/<name>/`) for new video shapes and products. Short promos start from
`templates/remotion-promo/` instead (see Promo video).

Template versions are code-named and git-tagged (`template/<codename>-vN`); the
directory at HEAD is always the default:
- **Headway (v3, default)**, tag `template/headway-v3`: narration as data
  (`narration.json` voiced by `voice.py`), a script written for the ear, and every
  duration and reveal time taken from the measured audio.
- **Slipstream (v2)**, tags `template/slipstream-v2.1` (with the 2026-09-29 fixes) and
  `template/slipstream-v2`: the stateful network language (`src/network.tsx`), two-tone
  headers, the `Spof` example; hand-typed durations.
- **Harbor (v1)**, tag `template/harbor-v1`: the reveal-only Section/spec model.
Recover one with `git checkout <tag> -- skills/video-toolkit/templates/remotion-diagrams`.
Remotion is free only for individuals and companies of up to 3 employees; the VHS and
Pillow paths stay the $0 route.
