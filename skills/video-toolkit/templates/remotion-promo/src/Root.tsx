import React from 'react';
import { Composition } from 'remotion';
import { Promo, totalFrames } from './Promo';

export const PromoRoot: React.FC = () => (
  <Composition id="Promo" component={Promo} durationInFrames={totalFrames(30)} fps={30} width={1920} height={1080} />
);
