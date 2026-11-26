// Brand tokens for the promo kit. Scenes read only these, so another brand is one file.
// Defaults: the Trustabl navy skin (the toolkit's house brand); fonts live in public/fonts.
export const C = {
  bg: '#08101C', // the backdrop under everything
  ink: '#E8EBF0', // headlines
  strong: '#F0F1F5', // values in callouts
  muted: '#9AA6B8', // secondary lines
  soft: '#C3CAD6', // supporting text in callouts
  label: '#9899A8', // small labels
  teal: '#2DD4BF', // the accent: rings, labels, serif emphasis
  tealText: '#5EEAD4', // accent text on dark chips
  tealDeep: '#0C2B2E', // pill fill
  red: '#F87171', // high risk, errors
  amber: '#FBBF24', // warnings, unknowns
  amberDeep: '#1C160A',
  green: '#4ADE80', // success, approvals
  panel: '#13151D', // cards
  raised: '#1A1D27', // icon tiles
  line: '#2A2E42', // card borders
  chip: 'rgba(15,17,23,0.97)', // callout fill
  page: '#0F1117', // behind a screen image while it loads
  glowA: 'rgba(45,212,191,0.14)', // backdrop glow (accent)
  glowB: 'rgba(59,130,246,0.10)', // backdrop glow (cool)
};

export const FONT = {
  sans: "'Geist', system-ui, sans-serif",
  mono: "'GeistMono', ui-monospace, monospace",
  serif: "'InstrumentSerif', Georgia, serif",
};

// Font faces loaded before the first frame: [family, file under public/, style, weight].
export const FACES: [string, string, string, string][] = [
  ['Geist', 'fonts/Geist.ttf', 'normal', '100 900'],
  ['GeistMono', 'fonts/GeistMono.ttf', 'normal', '100 900'],
  ['InstrumentSerif', 'fonts/InstrumentSerif-Regular.ttf', 'normal', '400'],
  ['InstrumentSerif', 'fonts/InstrumentSerif-Italic.ttf', 'italic', '400'],
];

// The brand's light-on-dark logo lockup, if the video shows one (Logo in kit.tsx).
export const LOGO = { src: 'logos/lockup-dark.svg', aspect: 10449 / 2492 };
