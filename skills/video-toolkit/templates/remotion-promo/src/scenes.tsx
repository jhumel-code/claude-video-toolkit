// The example promo: three scenes that show the kit off. Replace these with your own scenes,
// keep the SCENES list shape, and write each scene's line in narration.json.
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  C, Chip, FONT, Icon, Leader, Lift, Plane, PlaneSpec, Ring, Tour, Words, planePoint, rgba, springAt, tween,
} from './kit';
import { LEAD, cue } from './voice';

const HEAD: React.CSSProperties = {
  position: 'absolute', left: 120, top: 92, fontFamily: FONT.sans, fontSize: 72, lineHeight: 1.08, fontWeight: 600,
  letterSpacing: '-0.025em', color: C.ink, whiteSpace: 'nowrap',
};
const ACCENT: React.CSSProperties = { fontFamily: FONT.serif, fontStyle: 'italic', fontWeight: 400, fontSize: 86, color: C.teal, letterSpacing: 0 };

// 1. Hook: the kit's pieces drift past at three depths while the headline lands.
const PIECES: [string, number, number, number, number][] = [
  ['Backdrop', 1430, 318, 4, 2], ['Pill', 1700, 872, -5, 2], ['Leader', 1080, 948, 3, 2],
  ['Ring', 1560, 96, -4, 1], ['Lift', 1600, 640, 5, 1], ['Chip', 1010, 596, -6, 1],
  ['Plane', 1150, 168, -3, 0], ['Tour', 1330, 452, 2.5, 0], ['Words', 1220, 752, -1.5, 0],
];
const DEPTH = [
  { s: 1, o: 1, b: 0, drift: 12, speed: 1.8 },
  { s: 0.8, o: 0.7, b: 0.6, drift: 7, speed: 1.1 },
  { s: 0.62, o: 0.38, b: 1.6, drift: 4, speed: 0.5 },
];

const Hook: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill>
      <Tour shots={[{ at: 0, x: 960, y: 540, s: 1 }, { at: dur, d: dur, x: 860, y: 520, s: 1.28 }]} creep={0} sway={4}>
        {PIECES.map(([name, x, y, rot, d], i) => {
          const D = DEPTH[d];
          const p = springAt(frame, fps, 2 + i * 2, 20, 110);
          const dx = Math.sin((frame + i * 37) / 45) * D.drift - frame * D.speed;
          const dy = Math.cos((frame + i * 23) / 55) * D.drift * 0.6;
          return (
            <div key={name} style={{
              position: 'absolute', left: x + dx, top: y + dy + (1 - p) * 50, opacity: D.o * Math.min(1, p * 1.5),
              transform: `rotate(${rot}deg) scale(${D.s})`, filter: D.b ? `blur(${D.b}px)` : undefined,
            }}>
              <div style={{
                width: 360, boxSizing: 'border-box', padding: '20px 24px', borderRadius: 18, background: rgba(C.panel, 0.93),
                border: '1px solid rgba(255,255,255,0.09)', display: 'flex', gap: 16, alignItems: 'center', fontFamily: FONT.sans,
              }}>
                <div style={{ width: 56, height: 56, borderRadius: 13, background: C.raised, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="code" size={28} color={C.soft} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span style={{ fontSize: 25, fontWeight: 600, color: C.strong }}>{name}</span>
                  <span style={{ fontFamily: FONT.mono, fontSize: 15, color: C.tealText }}>kit.tsx</span>
                </div>
              </div>
            </div>
          );
        })}
      </Tour>
      <AbsoluteFill style={{ background: `linear-gradient(90deg, ${rgba(C.bg, 0.92)} 0%, ${rgba(C.bg, 0.7)} 42%, ${rgba(C.bg, 0)} 60%)` }} />
      <div style={{ position: 'absolute', left: 128, top: 300, width: 860 }}>
        <Words segs={[{ t: 'Product promos, written as code.' }]} start={LEAD} style={{
          fontFamily: FONT.sans, fontSize: 76, lineHeight: 1.05, fontWeight: 600, letterSpacing: '-0.025em', color: C.ink,
        }} />
        <Words segs={[{ t: 'Every frame is a function of time.' }]} start={cue('hook', 'Every frame')} style={{
          marginTop: 30, fontFamily: FONT.serif, fontStyle: 'italic', fontSize: 84, lineHeight: 1.02, color: C.teal,
        }} />
      </div>
    </AbsoluteFill>
  );
};

// 2. Tour: a real screen on a tilted plane; the camera visits each field as the voice names it.
const SCREEN: PlaneSpec = { x: 300, y: 230, scale: 0.82, rx: 7, ry: -12, porigin: '35% 45%' };
const TOTAL = { x: 264, y: 150, w: 300, h: 120 }; // field boxes, from screens-src/dashboard.html
const DELAYED = { x: 1124, y: 566, w: 120, h: 32 };

const TourScene: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const cCamera = cue('tour', 'the camera');
  const cNames = cue('tour', 'names it');
  const cTotal = cue('tour', 'this total');
  const cStatus = cue('tour', 'this status');
  const atTable = planePoint(SCREEN, 700, 470);
  const atRows = planePoint(SCREEN, 1150, 700);
  const atTotal = planePoint(SCREEN, TOTAL.x + TOTAL.w / 2, TOTAL.y + 110);
  const atStatus = planePoint(SCREEN, DELAYED.x + 110, DELAYED.y + DELAYED.h / 2);
  return (
    <AbsoluteFill>
      <div style={{ opacity: tween(frame, cCamera - 6, 12, 1, 0) }}>
        <Words segs={[{ t: 'A real screen,' }, { t: 'toured.', accent: true }]} start={LEAD} style={HEAD} accent={ACCENT} />
      </div>
      <Tour shots={[
        { at: 0, x: 960, y: 560, s: 1 },
        { at: cCamera + 16, d: 26, x: atTable.x, y: atTable.y, s: 1.25 },
        { at: cNames + 6, d: 24, x: atRows.x, y: atRows.y, s: 1.35 },
        { at: cTotal + 8, d: 18, x: atTotal.x, y: atTotal.y, s: 1.55 },
        { at: cStatus + 8, d: 18, x: atStatus.x, y: atStatus.y, s: 1.55 },
        { at: dur - 4, d: 22, x: 1000, y: 580, s: 1.06 },
      ]}>
        <Plane src="screens/dashboard.png" {...SCREEN} enter={{ start: 4, ry: -36, tx: 340, tz: -260 }}>
          <Ring x={TOTAL.x - 8} y={TOTAL.y - 8} w={TOTAL.w + 16} h={TOTAL.h + 16} start={cTotal} r={18} />
          <Leader x={TOTAL.x + TOTAL.w / 2} y={TOTAL.y + TOTAL.h + 8} len={34} start={cTotal + 6} vertical />
          <Lift x={TOTAL.x - 10} y={TOTAL.y + TOTAL.h + 42} start={cTotal + 6} origin="50% 0%">
            <Chip label="TOTAL"><span style={{ fontSize: 38, fontWeight: 600, color: C.strong }}>$48,210</span></Chip>
          </Lift>
          <Ring x={DELAYED.x - 8} y={DELAYED.y - 8} w={DELAYED.w + 16} h={DELAYED.h + 16} start={cStatus} r={22} color={C.amber} />
          <Leader x={DELAYED.x + DELAYED.w + 8} y={DELAYED.y + DELAYED.h / 2} len={40} start={cStatus + 6} color={C.amber} />
          <Lift x={DELAYED.x + DELAYED.w + 48} y={DELAYED.y - 46} start={cStatus + 6} origin="0% 50%">
            <Chip label="STATUS" color={C.amber}><span style={{ fontSize: 38, fontWeight: 600, color: C.strong }}>Delayed</span></Chip>
          </Lift>
        </Plane>
      </Tour>
    </AbsoluteFill>
  );
};

// 3. End: the name and the line.
const End: React.FC<{ dur: number }> = () => {
  const frame = useCurrentFrame();
  const cLine = cue('end', 'render');
  return (
    <AbsoluteFill>
      <Tour shots={[{ at: 0, x: 960, y: 540, s: 1.32 }, { at: 52, d: 52, x: 960, y: 548, s: 1 }]} creep={0.02} sway={3}>
        <AbsoluteFill style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 40 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 28, opacity: tween(frame, 0, 18, 0, 1) }}>
            <Icon name="film" size={96} color={C.teal} width={1.6} />
            <span style={{ fontFamily: FONT.sans, fontSize: 96, fontWeight: 600, letterSpacing: '-0.03em', color: C.ink }}>claude-video-toolkit</span>
          </div>
          <Words segs={[{ t: 'Render.' }, { t: 'Check.' }, { t: 'Ship.', accent: true }]} start={cLine} stagger={6}
            style={{ fontFamily: FONT.serif, fontSize: 104, lineHeight: 1.1, color: C.ink, whiteSpace: 'nowrap' }}
            accent={{ fontStyle: 'italic', color: C.teal }} />
          <span style={{ fontFamily: FONT.mono, fontSize: 28, color: C.muted, opacity: tween(frame, cLine + 30, 14, 0, 1) }}>templates/remotion-promo</span>
        </AbsoluteFill>
      </Tour>
    </AbsoluteFill>
  );
};

// The film, in order. `hold` is how long a scene stays after its line ends (frames); keep it
// at least 12, the push-through transition's length, so the cut never clips a line.
export const SCENES: { id: string; Scene: React.FC<{ dur: number }>; hold: number }[] = [
  { id: 'hook', Scene: Hook, hold: 16 },
  { id: 'tour', Scene: TourScene, hold: 30 },
  { id: 'end', Scene: End, hold: 26 },
];
