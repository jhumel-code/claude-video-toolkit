// The promo timeline: one continuous backdrop, scenes joined by a short push-through,
// each scene as long as its voice line plus a lead-in and a hold.
import React from 'react';
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile } from 'remotion';
import { TransitionSeries, linearTiming } from '@remotion/transitions';
import type { TransitionPresentation, TransitionPresentationComponentProps } from '@remotion/transitions';
import { Backdrop, Fonts, easeInOut } from './kit';
import { SCENES } from './scenes';
import { LEAD, VOICE } from './voice';

const TRANS = 12;

export const timeline = (fps = 30) =>
  SCENES.map((s) => ({ ...s, dur: LEAD + Math.ceil(VOICE[s.id].dur * fps) + s.hold }));
export const totalFrames = (fps = 30) =>
  timeline(fps).reduce((n, s) => n + s.dur, 0) - (SCENES.length - 1) * TRANS;

type NoProps = Record<string, unknown>;
const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

// Push-through: the old scene grows and fades out first, then the new one settles in, so two
// headlines never sit on top of each other.
const PushThrough: React.FC<TransitionPresentationComponentProps<NoProps>> = ({ children, presentationDirection, presentationProgress }) => {
  const out = presentationDirection === 'exiting';
  const opacity = out
    ? interpolate(presentationProgress, [0, 0.55], [1, 0], CLAMP)
    : interpolate(presentationProgress, [0.45, 1], [0, 1], CLAMP);
  const scale = out ? 1 + 0.06 * presentationProgress : 0.95 + 0.05 * presentationProgress;
  return <AbsoluteFill style={{ opacity, transform: `scale(${scale})` }}>{children}</AbsoluteFill>;
};
const pushThrough = (): TransitionPresentation<NoProps> => ({ component: PushThrough, props: {} });

export const Promo: React.FC = () => {
  const items: React.ReactNode[] = [];
  timeline().forEach((s, i) => {
    const { Scene } = s;
    items.push(
      <TransitionSeries.Sequence key={s.id} durationInFrames={s.dur}>
        <Scene dur={s.dur} />
        <Sequence from={LEAD}>
          <Audio src={staticFile(`vo/${s.id}.mp3`)} />
        </Sequence>
      </TransitionSeries.Sequence>,
    );
    if (i < SCENES.length - 1) {
      items.push(
        <TransitionSeries.Transition key={`t-${s.id}`} presentation={pushThrough()}
          timing={linearTiming({ durationInFrames: TRANS, easing: easeInOut })} />,
      );
    }
  });
  return (
    <AbsoluteFill>
      <Fonts />
      <Backdrop />
      <TransitionSeries>{items}</TransitionSeries>
    </AbsoluteFill>
  );
};
