// QA stills: bundle once, render several frames of the Promo composition.
// Usage: node src/stills.mjs <outDir> <frame> [frame ...]
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';

const [outDir = 'out', ...frames] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
const composition = await selectComposition({ serveUrl, id: 'Promo' });
console.log(`Promo: ${composition.durationInFrames} frames at ${composition.fps} fps`);
const pick = frames.length ? frames.map(Number) : [0.15, 0.5, 0.85].map((f) => Math.round(f * composition.durationInFrames));
for (const f of pick) {
  const output = path.resolve(outDir, `still-${String(f).padStart(4, '0')}.png`);
  await renderStill({ composition, serveUrl, output, frame: f });
  console.log('wrote', output);
}
