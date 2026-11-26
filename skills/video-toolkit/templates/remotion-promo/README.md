# remotion-promo

A Remotion template for short product promos (about 30 to 60 seconds): real product screens
on tilted 3D planes, a camera that tours each field as the voice names it, kinetic type, and
scenes timed to the narration. It sits beside `remotion-diagrams` (long explainers): use this
one when the video has to sell in under a minute, that one when it has to teach.

The example renders out of the box: a 16-second tour of the kit itself over a plain orders
screen. Replace it with your own scenes and screens.

## Run it

```bash
TK=<path to>/claude-video-toolkit/skills/video-toolkit
cp -r $TK/templates/remotion-promo my-promo && cd my-promo && npm install
python $TK/scripts/promo_voice.py .     # narration.json -> public/vo/*.mp3 + src/vo.json
npm run stills -- out 120 300 460        # QA stills (bundles once)
npm run render                           # out/promo.mp4, 1920x1080 at 30 fps
python $TK/scripts/motion_check.py out/promo.mp4 --fps 15 --max-still 0.6
npm run loudnorm                         # out/promo-final.mp4 with the voice at -16 LUFS
```

`npm run render:4k` renders 3840x2160. Render in the background: about 2 minutes per 16
seconds at 1080p here.

## Files

| Path | What it is |
|---|---|
| `narration.json` | One line per scene, keyed by scene id, plus the voice settings |
| `src/scenes.tsx` | The scenes and the `SCENES` list (order, and how long each holds after its line) |
| `src/kit.tsx` | The motion kit: Backdrop, Tour, Words, Plane, planePoint, Ring, Lift, Leader, Chip, Pill, Icon, Logo |
| `src/brand.ts` | Colors, fonts and the logo: the only place brand values live |
| `src/voice.ts` | Reads `vo.json`; `cue(id, phrase)` gives the frame a phrase is spoken |
| `src/Promo.tsx` | The timeline: one backdrop, scenes joined by a push-through, durations from the voice |
| `public/screens/` | 2x captures of 1600x900 screens (3200x1800 px) |
| `screens-src/` | HTML for mocked screens, rendered with `scripts/promo_screen.sh` |

## Making a scene

1. **Screens.** Capture the product at a 1600x900 viewport with deviceScaleFactor 2. Record
   each field's box (Playwright `locator.boundingBox()`) while you capture.
2. **Plane.** Describe the plane once as a `PlaneSpec` and spread it into `<Plane>`.
   Children (`Ring`, `Lift`, `Leader`) use the screen's own CSS px, so a ring drawn at a
   field's box lands on it whatever the tilt.
3. **Tour.** Aim the camera with `planePoint(spec, x, y)`: it applies the same projection the
   browser does, so no measuring stills. One shot per field, arriving a few frames after the
   word: `{ at: cue('find', 'its owner') + 8, d: 18, x, y, s: 1.55 }`. Shots must not
   overlap; end with a pull-back before the cut.
4. **Words.** Headlines fade as the camera dives in (the plane would cover them).

## Rules that keep it promo-grade

- Keep it moving: at 15 fps sampling, under 60% of the runtime still
  (`motion_check.py --max-still 0.6`). Narrated explainers sit at 86 to 93%.
- No hold longer than about 4 seconds. Each field gets its own camera stop.
- Real screens and exact text. Never generated UI.
- No badges, corner tags or "example" labels on screen.
- Public repo: never commit unreleased product screens here; keep a real promo's
  screens in its own project.
