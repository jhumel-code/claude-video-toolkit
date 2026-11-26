// Voice timing: vo.json is written by scripts/promo_voice.py from narration.json.
// Every scene lasts as long as its line, and cues land on the words.
import vo from './vo.json';

export type VO = { text: string; dur: number; starts: number[]; durs: number[] };
export const VOICE = vo as Record<string, VO>;

// Frames before the voice starts in each scene (the scene settles, then the line begins).
export const LEAD = 8;

// Sentences exactly as tts_engines.split_sentences cuts them (paragraphs on blank lines, then
// a space after . ! or ?), so the index lines up with vo.json's starts and durs.
const sentencesOf = (text: string) => text.trim().split(/\n\s*\n/)
  .flatMap((p) => p.replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+/))
  .filter(Boolean);

// The scene frame at which a phrase is spoken, from its place in its sentence.
export const cue = (id: string, phrase: string, fps = 30): number => {
  const v = VOICE[id];
  if (!v) throw new Error(`cue: no voice line "${id}" in vo.json (run scripts/promo_voice.py)`);
  const sentences = sentencesOf(v.text);
  for (let i = 0; i < sentences.length; i += 1) {
    const k = sentences[i].toLowerCase().indexOf(phrase.toLowerCase());
    if (k >= 0) return LEAD + Math.round((v.starts[i] + (k / sentences[i].length) * v.durs[i]) * fps);
  }
  throw new Error(`cue: "${phrase}" is not in the ${id} line`);
};
