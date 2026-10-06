# Remotion animated diagram explainers

A higher-fidelity engine for **narrated, animated, branded diagram explainers**
("what are these artifacts / why do they matter"). Complements the Pillow/VHS
pipeline: use this when you want editorial-grade diagrams with smooth native
animation; use Pillow when you want zero extra dependencies.

## What it is
- **Engine**: [Remotion](https://www.remotion.dev) (React → video). Template lives in
  `templates/remotion-diagrams/`.
- **Visual language**: the [diagram-design](https://github.com/cathrynlavery/diagram-design)
  system (MIT) — Instrument Serif titles, Geist Sans labels, Geist Mono technical,
  eyebrow tags, hairline rules, one accent-tint focal node per figure — mapped to a
  brand in `src/brand.ts`.
- **Data-driven**: each section is a `Spec` (header + ordered `groups[]` of
  nodes/arrows/pills/mono). A generic `Section` component reveals each group with an
  ease-out fade+slide, **paced across the section's voiceover and finished by ~80%** so
  no detail pops in at the cut. Sections join via `@remotion/transitions` **`slide()`**
  — never `fade()` between content sections: a crossfade superimposes the two sections'
  same-position headers for the overlap and garbles them (invisible in mid-section
  stills, only visible on the transition frames). `fade()` is fine at the bookend edges.

## Why it beats the Pillow path for this
- Real `interpolate`/`spring` animation + `TransitionSeries` transitions (no hand-rolled
  ffmpeg xfade chains).
- CSS-gradient backgrounds render smooth — **no 8-bit banding** (a recurring Pillow
  pain point; see [[10-style-guide]] and the dither/deband workarounds it needed).
- HTML/SVG means the diagram-design language drops in directly.

## Workflow
See `templates/remotion-diagrams/README.md`. In short: write the script in
`narration.json`, run `python scripts/voice.py <project>` (audio + `narration.gen.ts`
with every duration, sentence cue and word start), edit `src/specs.tsx` with every
reveal pinned to the words that name it (`atSec: w('scan', 'readiness score')`),
QA with `npx remotion still ... --scale=0.5`, then
`npx remotion render src/index.ts ExplainerWorking out/explainer.mp4` (IntroA + sections,
no outro: the default shape; `Explainer` adds the branded outro).
4K: `--scale=1.5 --crf=10 --concurrency=2`, started in the background.

**Deliver that render as is, in limited-range BT.709.** Do not run `finish.sh` on a
Remotion explainer: the CSS background is already band-free, the colours belong in
`src/brand.ts`, and `GRAIN=2` only adds grain. Then check it:
```bash
python scripts/qa_color.py out/explainer.mp4 --hex 0D1B2A   # exit 0 = PASS
```
It fails unless ffprobe reads `yuv420p`, `color_range=tv`, `color_space=bt709`, and a
patch of the side gutter decodes to the paper colour (within 2 levels).

Why: the template used to render JPEG frames, which Remotion encodes as FULL-range
`yuvj420p` tagged bt470bg. On 2026-10-06 the user's Windows player ignored that tag and
decoded the product overview as limited range: paper #0D1B2A (13,27,42) showed as
(0,13,30), exactly (v-16)*255/219, crushed navy with amplified noise that read as grain
and dark corners. That was the "weird texture", not the dots and not finish.sh alone
(finish.sh passed the full range through, so removing it changed nothing). The template's
`remotion.config.ts` now sets PNG frames and `setColorSpace('bt709')`, and its ffmpeg
override stamps BT.709 primaries, transfer, matrix and the limited-range flag into the
H.264 stream (lossless), so a plain `npx remotion render` comes out right. PNG frames cost
about 12% more render time. An older render that is already limited range but missing
tags can be retagged losslessly:
```bash
ffmpeg -i in.mp4 -c copy -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv -movflags +faststart out.mp4
```
Never retag a full-range (`yuvj420p`) file that way: its values are still full range.
Re-render it with the current config, or run it through finish.sh, which converts it.

**Keep the dot grid in `Bg`.** It was wrongly blamed for the texture once; the user asked
for the "vague dots" to stay.

## Pacing
The template's defaults are the pace the user accepted on 2026-10-06 after calling the
first product overview cut too fast: the brand voice at Kokoro speed 0.85 with 0.55 s /
1.1 s sentence / paragraph pauses (`14-narration-voice.md`), a 2.5 s hold after each
section's last word (`secFrames` in `Section.tsx`), 28-frame slides between sections
(`XF` in `Root.tsx`), 20-frame reveals (`Reveal` in `components.tsx`), and a fade-out on
the last scene of `ExplainerWorking`, which has no outro to end on. Speed these up only
when the user asks.

## Keeping the template current
The live Trustabl project the template came from evolves; re-sync the engine files
(`brand.ts`, `components.tsx`, `Section.tsx`, `Bookends.tsx`, `fonts.ts`, `network.tsx`,
`Spof.tsx`, `specs.tsx`) when it improves, and check the shipped mp3s still match the
specs' `audioDur` (a 2026-09-29 sync found them 6.9 s apart on one section, and IntroA
drawing "Trust" navy-on-navy). `Root.tsx` is the template's own: it registers only the
template's compositions.

## Skins and bookends
`src/brand.ts` holds two skins with identical token names: navy (default) and the
original light skin (`REMOTION_SKIN=light`); any other value throws. Bookends:
`IntroA` opens explainers; `DemoIntro` / `DemoOutro` are the dark terminal-demo bookends
(`DemoIntro` ships pre-rendered as `assets/trustabl-intro.mp4`, the official intro).

## Template codenames
The template is versioned by codename + git tag; the directory at HEAD is the
default. **Headway (v3, default)** (`template/headway-v3`) = Slipstream plus narration as
data: `narration.json` voiced by `scripts/voice.py`, which writes `narration.gen.ts` so
`audioDur` and every reveal follow the measured audio (see `14-narration-voice.md`).
Since 2026-10-06 reveals pin to words, `w(id, phrase)`, from a whisper transcript of the
voiced clip (promoted from the product overview project's `gen_words.py`); sentence
cues, `cue(id, n, frac)`, remain for coarser timing. **Slipstream (v2)** (`template/slipstream-v2.1`, with the
2026-09-29 fixes; `template/slipstream-v2`) = everything below with hand-typed timings.
**Harbor (v1)** = the reveal-only Section/spec model before the network primitives
(`template/harbor-v1`).

## Network primitives (Slipstream, 2026-07-26)
`src/network.tsx` adds a second, **stateful** visual language for network/topology
explainers (content styling borrowed from the social "single point of failure"
format, rendered in the system's own 16:9 canvas): curved **`FlowEdge`** bezier
edges with particles riding them, **`RingNode`** hubs and **`AppNode`** endpoints
that flip `live → down` mid-scene, **`StatCard`** / **`TagPill`** / timed
**`CaptionPill`** (subtitle beats). `Header` gained `titleParts` (two-tone title)
and `sub`. Unlike the Section/spec model (reveal-only), these components take a
`states`/`items` **timeline in seconds from the enclosing Sequence start**, so a
node can fail, recover, or re-route on the narration beat. `src/Spof.tsx` is the
proving example (`Spof`, standard CW×CH canvas): three slides joined by the
Explainer's slide/fade `TransitionSeries` — one shared edge failing (everything
OFFLINE), a second independent path keeping the apps LIVE, then a closing card.
Beat times derive from the measured narration clip durations
(`public/audio/spof_1..4.mp3`), the same discipline as `specs.tsx` `audioDur`.
Reuse the pattern: keep reveals for *appearing*, state timelines for *changing*,
pin both to narration seconds, and change slides with `TransitionSeries` (slide
between content scenes, fade at bookend edges). The primitives are
resolution-agnostic — `VHeader` (centered two-tone header) exists for 9:16
vertical cuts if a social format is ever needed.

## Licensing (read before commercial use)
Remotion is **source-available, not free for all**: free for individuals, non-profits,
and for-profit companies with **≤3 employees**; larger companies need a paid Company
License (~$75/mo). The Pillow pipeline remains the $0 fallback. The diagram-design
language and the digitalsamba toolkit it's modeled on are both MIT.
