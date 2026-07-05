import {Platform} from "react-native";

// Midnight-blue dark theme shared across the app
export const COLORS = {
  // Backgrounds
  bg: "#151824",
  sheetBg: "rgba(23, 26, 39, 0.94)",
  sheetBgSolid: "#171A27",
  surface: "#242A3C",
  surfaceTranslucent: "rgba(36, 42, 60, 0.85)",
  surfaceActive: "#2F374E",
  border: "#333B54",
  borderLight: "#3D4660",

  // Text
  text: "#FFFFFF",
  textSecondary: "#9CA5BD",
  textMuted: "#6E7791",

  // Accents
  accent: "#4C8DFF",
  success: "#34C759",
  danger: "#FF5C5C",
  gold: "#FFD700",

  // Visited (grayed-out) state
  visitedFill: "#454B5E",
  visitedBorder: "#8B93A8",
};

// Convert a #RRGGBB color to rgba() with the given alpha; returns input unchanged
// if it's not a 6-digit hex (custom type colors are always hex, but be safe).
export const hexToRgba = (hex, alpha) => {
  if (typeof hex !== "string" || !/^#[0-9a-f]{6}$/i.test(hex)) return hex;
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
};

// Emoji glyphs on web can render as dark monochrome silhouettes when the
// browser resolves them from a text font — force a color-emoji font stack.
export const EMOJI_FONT = Platform.select({
  web: {
    fontFamily:
      "'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', 'Segoe UI Symbol', sans-serif",
  },
  default: {},
});

// Backdrop blur for translucent surfaces (web only; native falls back to rgba)
export const BLUR_BACKDROP = Platform.select({
  web: {backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)"},
  default: {},
});
