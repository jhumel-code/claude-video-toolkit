# 15. Remotion promo template

`templates/remotion-promo/` makes short product promos, 30 to 60 seconds, in the style of
agency SaaS launch videos: real screens on tilted 3D planes, a camera that keeps moving and
stops on each field as the voice names it, kinetic type, and one continuous backdrop. Use it
when a video has to sell quickly. Use `remotion-diagrams` (reference 13) when it has to teach.

## Why it exists: the motion gap

The benchmark was an agency's playlist of 156 SaaS explainers. Measured the same way (each
frame against the one before, grayscale at 64x36, "still" = mean change under 0.3 of 255):

| Video | Still share | Longest hold |
|---|---|---|
| Agency SaaS promos (four measured) | 8 to 38% | 1 to 5 s |
| Narrated explainers and product demos made with this toolkit | 86 to 93% | 16 to 18 s |
| A first promo on this kit: planes and callouts, slow drift | 86% | 7.0 s |
| The same promo with the camera tour | 59% | 3.9 s |

Animated callouts alone do not close the gap: once they land, the frame holds. What reads
as agency motion is the camera travelling across the screen to each thing the voice names.
The agency numbers came from in-browser sampling that dropped frames, which reads more
motion than consecutive frames, so compare at a matched rate (`--fps 15`) and treat the gap
as a direction, not an exact figure. Slow parallax of small cards barely registers at this
scale; only moves that shift the whole frame do.

`scripts/motion_check.py <video> --fps 15 --max-still 0.6` is the gate: it exits 1 when
over 60% of the runtime has no large motion.

## Workflow

1. **Script.** One line per scene in `narration.json`, in the promo shape: the problem, the
   product, what it does (one scene per capability), the line to remember. About 80 words
   for 30 seconds. Every claim must be true for the release the video ships with.
2. **Screens.** Capture the product at a 1600x900 viewport, deviceScaleFactor 2
   (3200x1800 PNG), into `public/screens/`. Record each field's box with Playwright
   `locator.boundingBox()` while capturing: those boxes place the rings and aim the camera.
   For mocked screens, write HTML in `screens-src/` and run `scripts/promo_screen.sh`.
   Never ship generated UI: text on screen must be the product's real text.
3. **Voice.** `python scripts/promo_voice.py <project>` lints each line, voices it through
   `tts_engines.speak()` with the brand's pronounce map, and writes `public/vo/<id>.mp3`
   and `src/vo.json`. Promo pace is faster than explainers: Kokoro `af_heart` at speed 0.95
   with 0.35 s and 0.6 s pauses. Kokoro can blur words, so transcribe the joined lines with
   `scripts/transcribe.py` in WSL and read them back before rendering.
4. **Scenes.** In `src/scenes.tsx`, one component per line. Each lasts
   `LEAD + voice + hold` frames; `cue(id, phrase)` gives the frame a phrase is spoken.
5. **QA stills**, then the render, then `motion_check.py`, then `npm run loudnorm`.

## The kit (`src/kit.tsx`)

| Piece | What it does |
|---|---|
| `Backdrop` | Navy base, two slow glows, a faint dot grid. Rendered once under every scene, so cuts never flash. |
| `Tour` | The camera. `shots: {at, x, y, s, d}[]` frames layout point (x, y) at zoom s, arriving at frame `at` after a `d`-frame ease-in-out. `creep` (zoom per second) and `sway` keep it alive between shots. Shots must not overlap. |
| `Words` | Kinetic type: segments with `accent` (serif italic) and `br`, each word springing up in turn. |
| `Plane` | A screen on a 3D plane: `PlaneSpec` (x, y, scale, rx, ry, crop, persp, porigin) plus an `enter` spring. Children sit in the shown image's px: the screen's CSS px, or with a `crop`, the crop's px times its `s`. |
| `planePoint(spec, x, y, z)` | Where a point on the plane lands in the layout, using the browser's projection (rotateX, then rotateY, then perspective, then the outer scale), in the same px as the children. It gives the resting pose, without the `enter` offsets. Checked against a rendered frame: within 1 px. Aim `Tour` shots with it. |
| `Ring` | Draws itself around a box (SVG dash offset), then glows. |
| `Lift` | Springs a callout off the plane toward the viewer (`translateZ`). |
| `Leader` | A connector that grows from a field to its callout. |
| `Chip`, `Pill`, `Icon`, `Logo` | Callout card, label pill, Lucide outline icons, the brand lockup. |

Colors, fonts and the logo come from `src/brand.ts` only.

## Choreography rules

- One camera stop per field the voice names, arriving 6 to 10 frames after the word, with
  16 to 26 frame moves. The callout pops at the word, so the camera arrives to it landing.
- Zoom 1.2 to 1.6 on a stop. Text inside callouts is DOM, so it stays sharp; screen text is
  sampled from the 2x capture, sharp up to about 1.6x.
- Pull back before the cut (a shot at `dur - 4`), so the push-through transition reads.
- Headlines sit under the camera layer and fade as the camera dives in; a zoomed plane
  would cover them.
- Holds: none longer than about 4 seconds; the end card can hold, with a slow push-in.
- The transition is a push-through (out scene grows and fades out first, in scene settles
  in), never a crossfade: two headlines in the same place garble.

## Delivery

Deliver the raw render; never run `finish.sh` over it (see SKILL.md, Finishing). The voice
comes out of Remotion near -22 LUFS: `npm run loudnorm` brings it to -16 LUFS and copies the
video stream untouched. Check colors with `scripts/qa_color.py` as for explainers.

## Not built yet

- Music and sound effects. This is the largest remaining gap to agency promos: they run a
  music bed under the voice with effects on every move. It needs a licensed library choice,
  then `<Audio volume>` ducking under each line.
- A capture helper that writes screens and their field boxes in one pass.

## Gotchas

- `preserve-3d` breaks if the element carrying it has `opacity`, `filter` or `overflow`;
  put those on the parent or the child.
- Verifying the template on Windows without `npm install`: copy it to a short path, add a
  `node_modules` junction to an installed project, render with `--bundle-cache=false`, and
  remove the junction with `cmd /c rmdir` before deleting the copy.
- Render with `--concurrency=2` on Windows; higher values have crashed ffmpeg at startup.
