// Promo motion kit: the reusable pieces every promo scene is built from.
//   Backdrop   one continuous navy backdrop with drifting glows and a dot grid
//   Tour       a touring camera: frame a point at a zoom, ease between shots, never fully still
//   Words      kinetic type, each word springing into place
//   Plane      a real screen on a 3D plane; children sit in the screen's own pixels
//   planePoint where a point on a Plane lands in the scene, for aiming the Tour at a field
//   Ring       a highlight that draws itself around a field, then glows
//   Lift       a callout that springs off the plane toward the viewer
//   Leader     a connector that grows from a field to its callout
//   Chip, Pill, Icon, Logo, Fonts
// Colors and fonts come from brand.ts only.
import React, { useEffect, useState } from 'react';
import {
  AbsoluteFill, Easing, Img, continueRender, delayRender, interpolate, spring, staticFile,
  useCurrentFrame, useVideoConfig,
} from 'remotion';
import { C, FACES, FONT, LOGO } from './brand';

export { C, FONT };

export const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
export const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);
const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const tween = (frame: number, start: number, dur: number, from: number, to: number, easing = easeOut) =>
  interpolate(frame, [start, start + Math.max(1, dur)], [from, to], { ...CLAMP, easing });

export const springAt = (frame: number, fps: number, start: number, damping = 16, stiffness = 150, mass = 1) =>
  spring({ frame: frame - start, fps, config: { damping, stiffness, mass } });

// Fonts from brand.ts, loaded before the first frame renders.
export const Fonts: React.FC = () => {
  const [handle] = useState(() => delayRender('promo fonts'));
  useEffect(() => {
    Promise.all(FACES.map(([family, file, style, weight]) =>
      new FontFace(family, `url(${staticFile(file)})`, { style, weight }).load().then((f) => {
        (document.fonts as unknown as Set<FontFace>).add(f);
      })))
      .then(() => continueRender(handle))
      .catch((err) => { console.error(err); continueRender(handle); });
  }, [handle]);
  return null;
};

export const Backdrop: React.FC = () => {
  const frame = useCurrentFrame();
  const dx = Math.sin(frame / 95) * 4;
  const dy = Math.cos(frame / 120) * 3;
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <AbsoluteFill style={{
        background: `radial-gradient(1000px 680px at ${68 + dx}% ${36 + dy}%, ${C.glowA}, rgba(0,0,0,0) 70%),`
          + ` radial-gradient(820px 620px at ${10 - dx}% ${90 - dy}%, ${C.glowB}, rgba(0,0,0,0) 70%)`,
      }} />
      <AbsoluteFill style={{
        backgroundImage: 'radial-gradient(rgba(232,235,240,0.07) 1.2px, transparent 1.7px)',
        backgroundSize: '32px 32px', opacity: 0.5,
      }} />
    </AbsoluteFill>
  );
};

// Touring camera. Each shot frames a point (x, y, in scene layout px) at zoom s, arriving at
// frame `at` after a `d`-frame ease. Shots must not overlap: each starts after the previous one
// arrives. A slow creep and sway keep the camera moving between shots.
export type Shot = { at: number; x: number; y: number; s: number; d?: number };
export const camAt = (frame: number, shots: Shot[]) => {
  let { x, y, s } = shots[0];
  for (let i = 1; i < shots.length; i += 1) {
    const sh = shots[i];
    const d = sh.d ?? 18;
    if (frame <= sh.at - d) break;
    const t = easeInOut(Math.min(1, (frame - (sh.at - d)) / d));
    x += (sh.x - x) * t;
    y += (sh.y - y) * t;
    s += (sh.s - s) * t;
    if (frame < sh.at) break;
  }
  return { x, y, s };
};
export const Tour: React.FC<{ shots: Shot[]; creep?: number; sway?: number; children: React.ReactNode }> = (
  { shots, creep = 0.005, sway = 6, children },
) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const { x, y, s } = camAt(frame, shots);
  const S = s * (1 + creep * (frame / fps));
  const cx = x + Math.sin(frame / 38) * sway;
  const cy = y + Math.cos(frame / 47) * sway * 0.6;
  return (
    <AbsoluteFill style={{ transformOrigin: '0 0', transform: `translate(${width / 2 - cx * S}px, ${height / 2 - cy * S}px) scale(${S})` }}>
      {children}
    </AbsoluteFill>
  );
};

// Kinetic type: each word rises into place on a spring, one after another.
export type Seg = { t?: string; accent?: boolean; br?: boolean };
export const Words: React.FC<{ segs: Seg[]; start: number; stagger?: number; style: React.CSSProperties; accent?: React.CSSProperties }> = (
  { segs, start, stagger = 3, style, accent },
) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const total = segs.reduce((n, s) => n + (s.t ?? '').split(' ').filter(Boolean).length, 0);
  let i = 0;
  const out: React.ReactNode[] = [];
  segs.forEach((seg, si) => {
    if (seg.br) { out.push(<br key={`br${si}`} />); return; }
    (seg.t ?? '').split(' ').filter(Boolean).forEach((w, wi) => {
      const p = springAt(frame, fps, start + i * stagger, 18, 140);
      i += 1;
      out.push(
        <span key={`${si}-${wi}`} style={{
          display: 'inline-block', marginRight: i < total ? '0.26em' : 0, opacity: Math.min(1, p * 1.4),
          transform: `translateY(${(1 - p) * 42}px)`, ...(seg.accent ? accent : {}),
        }}>{w}</span>,
      );
    });
  });
  return <div style={style}>{out}</div>;
};

// A screen on a 3D plane. The image is a 2x capture of a 1600x900 CSS viewport (3200x1800 px);
// `crop` shows part of it, enlarged by `s`. Children sit in the shown image's own CSS px.
export type Crop = { x: number; y: number; w: number; h: number; s: number };
export type PlaneSpec = {
  x: number; y: number; scale?: number; rx: number; ry: number; crop?: Crop; persp?: number; porigin?: string;
};
const planeSize = (crop?: Crop) => ({ w: crop ? crop.w * crop.s : 1600, h: crop ? crop.h * crop.s : 900 });

// Where a point (px, py, lifted by pz) on a Plane lands in the scene, with the same projection
// the browser applies. Aim the Tour with it instead of measuring stills. It gives the plane's
// resting pose: `enter` offsets (spent by the time the camera arrives) are left out. With a
// crop, px and py are in the shown image's px (crop size times s), like the plane's children.
export const planePoint = (p: PlaneSpec, px: number, py: number, pz = 0) => {
  const { w, h } = planeSize(p.crop);
  const [ox, oy] = (p.porigin ?? '35% 45%').split(' ').map((v, i) => (parseFloat(v) / 100) * (i ? h : w));
  const P = p.persp ?? 2600;
  const rx = (p.rx * Math.PI) / 180;
  const ry = (p.ry * Math.PI) / 180;
  const X = px - w / 2;
  const Y = py - h / 2;
  const y1 = Y * Math.cos(rx) - pz * Math.sin(rx); // rotateX runs first (rightmost in the CSS)
  const z1 = Y * Math.sin(rx) + pz * Math.cos(rx);
  const x2 = X * Math.cos(ry) + z1 * Math.sin(ry); // then rotateY
  const z2 = -X * Math.sin(ry) + z1 * Math.cos(ry);
  const k = P / (P - z2);
  const s = p.scale ?? 1;
  return { x: p.x + (ox + (x2 + w / 2 - ox) * k) * s, y: p.y + (oy + (y1 + h / 2 - oy) * k) * s };
};

export const Plane: React.FC<PlaneSpec & {
  src: string; dim?: number; border?: string; children?: React.ReactNode;
  enter?: { start: number; rx?: number; ry?: number; tx?: number; ty?: number; tz?: number };
}> = ({ src, x, y, scale = 1, rx, ry, crop, persp = 2600, porigin = '35% 45%', dim = 0, enter, border, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = enter ? springAt(frame, fps, enter.start, 22, 70) : 1;
  const k = 1 - p;
  const { w, h } = planeSize(crop);
  const s = crop?.s ?? 1;
  return (
    <div style={{
      position: 'absolute', left: x, top: y, width: w, height: h, transform: `scale(${scale})`,
      transformOrigin: '0 0', perspective: persp, perspectiveOrigin: porigin, opacity: enter ? Math.min(1, p * 1.8) : 1,
    }}>
      <div style={{
        position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transformOrigin: '50% 50%',
        transform: `translate3d(${k * (enter?.tx ?? 0)}px, ${k * (enter?.ty ?? 0)}px, ${k * (enter?.tz ?? 0)}px) rotateY(${ry + k * (enter?.ry ?? 0)}deg) rotateX(${rx + k * (enter?.rx ?? 0)}deg)`,
      }}>
        <div style={{
          position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 18, background: C.page,
          border: border ?? `1px solid ${rgba(C.teal, 0.28)}`,
          boxShadow: `0 60px 140px rgba(0,0,0,0.6), 0 0 90px ${rgba(C.teal, 0.1)}`,
        }}>
          <Img src={staticFile(src)} style={{
            position: 'absolute', left: -(crop?.x ?? 0) * s, top: -(crop?.y ?? 0) * s, width: 1600 * s, height: 900 * s,
          }} />
          {dim > 0 ? <AbsoluteFill style={{ background: `rgba(0,0,0,${dim})` }} /> : null}
        </div>
        {children}
      </div>
    </div>
  );
};

export const Ring: React.FC<{ x: number; y: number; w: number; h: number; start: number; color?: string; r?: number; dur?: number }> = (
  { x, y, w, h, start, color = C.teal, r = 14, dur = 14 },
) => {
  const frame = useCurrentFrame();
  const p = tween(frame, start, dur, 0, 1);
  const perim = 2 * (w + h);
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, transform: 'translateZ(1px)' }}>
      <div style={{
        position: 'absolute', inset: 0, borderRadius: r, opacity: tween(frame, start + dur * 0.5, 10, 0, 1),
        boxShadow: `0 0 0 8px ${rgba(color, 0.14)}, 0 0 50px ${rgba(color, 0.4)}`,
      }} />
      <svg width={w} height={h} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
        <rect x={1.5} y={1.5} width={w - 3} height={h - 3} rx={r} fill="none" stroke={color} strokeWidth={3}
          strokeDasharray={perim} strokeDashoffset={perim * (1 - p)} />
      </svg>
    </div>
  );
};

export const Lift: React.FC<{ x: number; y: number; start: number; z?: number; origin?: string; children: React.ReactNode }> = (
  { x, y, start, z = 120, origin = '50% 100%', children },
) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = springAt(frame, fps, start, 12, 170, 0.9);
  return (
    <div style={{
      position: 'absolute', left: x, top: y, transformOrigin: origin, opacity: Math.min(1, p * 2.2),
      transform: `translateZ(${z * Math.min(p, 1.08)}px) scale(${0.55 + 0.45 * p})`,
    }}>{children}</div>
  );
};

// `from` is the end the line grows from: 'start' (left or top) or 'end' (right or bottom).
export const Leader: React.FC<{ x: number; y: number; len: number; start: number; vertical?: boolean; color?: string; from?: 'start' | 'end' }> = (
  { x, y, len, start, vertical = false, color = C.teal, from = 'start' },
) => {
  const frame = useCurrentFrame();
  const p = tween(frame, start, 10, 0, 1);
  const origin = vertical ? (from === 'start' ? '50% 0' : '50% 100%') : (from === 'start' ? '0 50%' : '100% 50%');
  return (
    <div style={{
      position: 'absolute', left: x, top: y, width: vertical ? 3 : len, height: vertical ? len : 3, background: color,
      opacity: 0.85, transform: `translateZ(60px) ${vertical ? `scaleY(${p})` : `scaleX(${p})`}`, transformOrigin: origin,
    }} />
  );
};

export const Chip: React.FC<{ label: string; color?: string; children: React.ReactNode; icon?: React.ReactNode; width?: number }> = (
  { label, color = C.teal, children, icon, width },
) => (
  <div style={{
    boxSizing: 'border-box', width, padding: '18px 26px', borderRadius: 16, background: C.chip,
    border: `1px solid ${rgba(color, 0.6)}`, boxShadow: `0 30px 70px rgba(0,0,0,0.6), 0 0 0 6px ${rgba(color, 0.08)}`,
    display: 'flex', alignItems: 'center', gap: 16, fontFamily: FONT.sans, whiteSpace: 'nowrap',
  }}>
    {icon}
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <span style={{ fontSize: 18, fontWeight: 600, letterSpacing: '0.1em', color }}>{label}</span>
      {children}
    </div>
  </div>
);

export const Pill: React.FC<{ icon?: React.ReactNode; size?: number; children: React.ReactNode }> = ({ icon, size = 26, children }) => (
  <div style={{
    display: 'inline-flex', alignItems: 'center', gap: 12, padding: '12px 22px', borderRadius: 9999,
    background: C.tealDeep, border: `1px solid ${rgba(C.teal, 0.7)}`, boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
    fontFamily: FONT.sans, fontSize: size, fontWeight: 600, color: C.ink, whiteSpace: 'nowrap',
  }}>{icon}{children}</div>
);

// Lucide outline icons (ISC licence). Add paths here as scenes need them.
const ICONS: Record<string, React.ReactNode> = {
  bot: <><path d="M12 8V4H8" /><rect width="16" height="12" x="4" y="8" rx="2" /><path d="M2 14h2" /><path d="M20 14h2" /><path d="M15 13v2" /><path d="M9 13v2" /></>,
  code: <><path d="m18 16 4-4-4-4" /><path d="m6 8-4 4 4 4" /><path d="m14.5 4-5 16" /></>,
  laptop: <path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16" />,
  lock: <><rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></>,
  check: <><circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" /></>,
  shield: <><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /><path d="m9 12 2 2 4-4" /></>,
  compass: <><circle cx="12" cy="12" r="10" /><path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z" /></>,
  film: <><rect width="18" height="18" x="3" y="3" rx="2" /><path d="M7 3v18" /><path d="M3 7.5h4" /><path d="M3 12h18" /><path d="M3 16.5h4" /><path d="M17 3v18" /><path d="M17 7.5h4" /><path d="M17 16.5h4" /></>,
};
export const Icon: React.FC<{ name: string; size?: number; color?: string; width?: number }> = (
  { name, size = 28, color = C.teal, width = 2 },
) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">
    {ICONS[name]}
  </svg>
);

export const Logo: React.FC<{ width: number; style?: React.CSSProperties }> = ({ width, style }) => (
  <Img src={staticFile(LOGO.src)} style={{ width, height: width / LOGO.aspect, display: 'block', ...style }} />
);
