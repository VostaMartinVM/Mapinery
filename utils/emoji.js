// Matches one full emoji "grapheme" — either a flag (two regional-indicator
// letters) or a pictographic sequence with optional variation selector and
// ZWJ-joined parts (e.g. skin tones, family/profession emoji). Plain
// String.length / TextInput maxLength count UTF-16 code units, which splits
// these sequences apart (a flag is 4 units), so anything relying on that
// silently truncates flags and joined emoji mid-sequence.
const VARIATION_SELECTOR = "️";
const ZWJ = "‍";
// A "part" is a base pictograph plus its optional skin-tone modifier and
// variation selector; parts can chain with ZWJ (person + hair, family, etc).
const PART = `\\p{Extended_Pictographic}(?:\\p{Emoji_Modifier})?(?:${VARIATION_SELECTOR})?`;
const EMOJI_PATTERN = new RegExp(
  `\\p{Regional_Indicator}{2}|${PART}(?:${ZWJ}${PART})*`,
  "gu"
);

// Extracts the last complete emoji found in text, so a controlled TextInput
// can accept typed or pasted emoji (including multi-part ones) without ever
// committing a half-formed sequence.
export const lastEmoji = (text) => {
  const matches = text.match(EMOJI_PATTERN);
  return matches ? matches[matches.length - 1] : "";
};
