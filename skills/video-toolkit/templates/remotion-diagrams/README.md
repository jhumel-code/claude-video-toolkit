# Remotion animated diagram explainer (template)

> **Codename: Headway (v3), the default template.** The narration is data
> (`narration.json`), written to sound like a person and voiced by `scripts/voice.py`
> (Kokoro by default), and every section length and reveal time comes from the measured
> audio. Older versions are git-tagged: `template/slipstream-v2.1` (v2 with the
> 2026-09-29 fixes), `template/slipstream-v2`, `template/harbor-v1`.

A **Remotion**-based engine for narrated, animated, branded diagram explainers — the
"what are these artifacts and why do they matter" style video. Each section is a
**data spec** (nodes / arrows / a mono code card), rendered by a generic `Section`
component with eased reveals paced to the section's voiceover, joined by native
slide transitions (`fade()` only at the bookend edges — crossfading content sections
superimposes their same-position headers).

Adopts the **diagram-design** visual language (Instrument Serif titles, Geist Sans
labels, Geist Mono technical, eyebrow tags, hairline rules, one accent-tint focal
node) mapped onto a brand via `src/brand.ts`.

## Why Remotion (vs the Pillow path)
Native animation (`interpolate`/`spring`), real CSS-gradient backgrounds (no 8-bit
banding), `TransitionSeries` crossfades, and HTML/SVG that the diagram-design language
drops straight into. The Pillow pipeline (see the rest of this skill) is the
zero-dependency fallback; this is the higher-fidelity engine.

## Use it
```bash
cp -r <this template> my-explainer && cd my-explainer
npm install                                  # Remotion + bundled browser, ~free
npx remotion studio                          # live preview while you edit specs
npx remotion render src/index.ts ExplainerWorking out/explainer.mp4   # full video (default: no outro)
npx remotion render src/index.ts scan out/scan.mp4                    # one section
npx remotion still src/index.ts scan out/scan.png --frame=1800 --scale=0.5   # QA still (cheap)
```
The example's narration, bookend audio, and logos ship in `public/`, so the render
commands above work out of the box (asset licensing: repo `NOTICE.md`).

Compositions: `ExplainerWorking` (IntroA + sections, the default shape for new
videos), `Explainer` (same plus the branded outro), one per section id, `Spof`, and
the bookends. `DemoIntro` is the official intro for terminal demos (dark terminal
background); the toolkit ships it pre-rendered as `assets/trustabl-intro.mp4`.

**4K delivery:** `--scale=1.5 --crf=10 --concurrency=2` (renders the 2560x1440 canvas
at 3840x2160). Keep concurrency at 2 on Windows: higher values crash ffmpeg at DLL
init. A 4K60 render runs ~30 min for ~4 min of video, so start it in the background.
QA with stills first, then render once. **The render is the deliverable:** do not run the
toolkit's `finish.sh` on it. `remotion.config.ts` renders PNG frames in limited-range
BT.709 and tags the H.264 stream, because JPEG frames came out full range and looked
crushed and grainy in the user's player. Check the file before you hand it over:
`python <toolkit>/scripts/qa_color.py out/explainer.mp4 --hex 0D1B2A` must PASS. Keep the
faint dot grid in `Bg`; it is wanted.

**Skins:** navy is the default. `REMOTION_SKIN=light` selects the original light
skin (same token names in `src/brand.ts`); anything else throws.

## Author your video
1. Write the script in `narration.json` (one entry per section, blank lines between
   paragraphs), following the toolkit's `references/14-narration-voice.md`: short
   sentences, contractions, one list at most, and name each thing just before it appears.
2. Voice it: `python <toolkit>/scripts/voice.py .` lints the script, voices every sentence
   (engine and voice from `narration.json`'s `tts`, else the brand profile), writes
   `public/audio/*.mp3`, transcribes each clip with faster-whisper, and writes
   `src/narration.gen.ts` with each section's exact duration, sentence starts and word
   starts. It prints every spot where the voice said something other than the script
   ("check: the script says ..."): listen, reword the line if the voice blurred it, and
   re-voice. Re-run it after any edit; unchanged sentences come from the cache.
   `--only scan,opa` re-voices just those sections.
3. Edit `src/specs.tsx`, one `Spec` per section. `audioDur: NARRATION.<id>.dur` sets the
   section length. Pin every reveal to the words that name it with
   `w(id, phrase, nth = 0, delay = 0.15)`: the start of the phrase's last word plus
   `delay`, from the voiceover's own transcript. `focalAt: w('contract', 'called the
   contract')` for the focal group, `atSec: w('scan', 'readiness score')` for any other.
   Write the phrase as whisper heard it (the words are in `narration.timing.json`;
   respelled words appear respelled, numbers often as digits, so prefer plain words),
   don't end it on the first word of a sentence (whisper can place a word that follows
   a pause up to half a second off), and pass `nth` for a repeated phrase. `w()` throws when the phrase is not in the voiceover, so a
   re-voice that loses a phrase fails the render instead of mistiming it.
   `cue(id, n, frac)` (the start of sentence n) is there for sentence-level timing.
   Groups with neither spread out evenly and finish by ~80% of the voiceover. Never type
   a duration by hand.
4. Put logos in `public/logos/<name>.png`. Brand colors/fonts live in `src/brand.ts`.
   No em dashes in on-screen text.
5. `Root.tsx` registers each section plus the `Explainer` / `ExplainerWorking` chains
   (slide between sections, fade only at the bookend edges).

## Network primitives
`src/network.tsx` holds the stateful diagram language for network/topology
explainers: `FlowEdge` (curved bezier edge with particles riding it), `RingNode` /
`AppNode` (flip `live → down` on a timeline), `StatCard`, `TagPill`, `CaptionPill`
(timed subtitle beats). These take state timelines in **seconds from the enclosing
Sequence start**, so nodes can fail or re-route mid-scene on the narration beat —
reveals are for *appearing*, states for *changing*. `src/Spof.tsx` (`Spof`,
standard 16:9 canvas) is the worked example: three slides joined by slide/fade
`TransitionSeries`, beats pinned to the narration clips in `public/audio/`:
```bash
npx remotion render src/index.ts Spof out/spof.mp4
```
(`VHeader` in network.tsx is a centered two-tone header for 9:16 vertical cuts,
should a social format ever be needed.)

## Brand
Edit `src/brand.ts` (navy/teal Trustabl defaults). Map the diagram-design roles
(paper→card, ink→text, accent→one focal color) to your palette. Fonts in
`public/fonts/` (Geist + Instrument Serif, swap if your brand differs but keep the
serif title for contrast).

## Credits & licensing
- **Diagram design language**: [cathrynlavery/diagram-design](https://github.com/cathrynlavery/diagram-design) (MIT) — typography + node-treatment system.
- **Remotion engine pattern** inspired by [digitalsamba/claude-code-video-toolkit](https://github.com/digitalsamba/claude-code-video-toolkit) (MIT).
- **Remotion** itself is **source-available, not free for all**: free for individuals,
  non-profits, and for-profit companies with **≤3 employees**; larger companies need a
  paid Company License (~$75/mo, remotion.pro). Confirm eligibility before commercial use.
- Fonts: Geist (Vercel, OFL) + Instrument Serif (OFL). Vendor logos are the trademarks
  of their owners — show illustratively, prefer text for ISO/AICPA/PCI/EU marks.
