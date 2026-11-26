import { Config } from '@remotion/cli/config';

// PNG frames + BT.709: limited-range yuv420p. The JPEG frame path writes FULL-range yuvj420p
// (bt470bg), and a player that ignores the range tag decodes it crushed: the navy paper
// #0D1B2A showed as (0,13,30), dark and noisy, on the user's Windows player (2026-10-06).
// PNG costs about 12% more render time.
Config.setVideoImageFormat('png');
Config.setColorSpace('bt709');
Config.setOverwriteOutput(true);

// Stamp BT.709 primaries, transfer, matrix and limited range into the H.264 bitstream itself
// (lossless), which Remotion's own flags leave partly unset, so every player decodes the
// colours as designed. Only touches libx264 encodes.
const BT709 = 'h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0';
Config.overrideFfmpegCommand(({ args }) =>
  args.includes('libx264') ? [...args.slice(0, -1), '-bsf:v', BT709, args[args.length - 1]] : args);
