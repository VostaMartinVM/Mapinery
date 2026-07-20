import React, {useState} from "react";
import {Text, Image} from "react-native";

// Country flags are two regional-indicator letters (U+1F1E6-U+1F1FF, one per
// A-Z) — that pair encodes the ISO 3166-1 alpha-2 code directly, so we can
// derive it without a lookup table. Special flags (pirate, rainbow, England/
// Scotland/Wales tag sequences) aren't two plain regional indicators and
// correctly fall through to null.
export function flagEmojiToCountryCode(emoji) {
  if (!emoji) return null;
  const points = Array.from(emoji).map((c) => c.codePointAt(0));
  if (points.length !== 2) return null;
  const letters = points.map((p) =>
    p >= 0x1f1e6 && p <= 0x1f1ff ? String.fromCharCode(p - 0x1f1e6 + 65) : null
  );
  return letters[0] && letters[1] ? letters.join("") : null;
}

// Drop-in replacement for <Text style={textStyle}>{emoji}</Text> used
// anywhere an itinerary/type icon is displayed. On Windows/Linux Chromium,
// flag emoji render as plain "JP"/"US" text — a deliberate browser policy,
// not a font or app bug — and a plain Text node has no way around that.
// Rendering a real flag image (from a free, keyless CDN) fixes it wherever
// this is used instead of just the picker's own preview, with a graceful
// fallback to plain emoji text if the image fails to load (offline, CDN
// down, or a "special" flag with no ISO code). `size` should roughly match
// the fontSize the Text would have used; works standalone or nested inside
// a parent <Text> (RN supports Image as an inline Text child).
export default function EmojiGlyph({emoji, size = 20, textStyle, imageStyle}) {
  const [imageFailed, setImageFailed] = useState(false);
  const countryCode = flagEmojiToCountryCode(emoji);

  if (countryCode && !imageFailed) {
    // Sized down from the badge/fontSize it's standing in for — a flag
    // image is a rectangle, and at a Text glyph's full size its corners
    // poke past the edge of the round icon badges used across the app
    // (itinerary buttons, list rows, etc).
    return (
      <Image
        source={{uri: `https://flagcdn.com/w80/${countryCode.toLowerCase()}.png`}}
        style={[{width: size * 1.05, height: size * 0.75, borderRadius: 2}, imageStyle]}
        resizeMode="cover"
        onError={() => setImageFailed(true)}
      />
    );
  }
  return <Text style={textStyle}>{emoji}</Text>;
}
