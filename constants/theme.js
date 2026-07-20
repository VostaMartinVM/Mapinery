import {Platform} from "react-native";

// Two app palettes sharing the same token names. Components never import a
// palette directly — they read the active one from ThemeContext (useTheme /
// useThemedStyles) so switching the mode restyles the whole app.

// Midnight-blue dark theme
export const DARK_COLORS = {
  mode: "dark",

  // Backgrounds
  bg: "#151824",
  sheetBg: "rgba(23, 26, 39, 0.94)",
  sheetBgSolid: "#171A27",
  surface: "#242A3C",
  surfaceTranslucent: "rgba(36, 42, 60, 0.85)",
  surfaceActive: "#2F374E",
  border: "#333B54",
  borderLight: "#3D4660",

  // Floating chrome (round map buttons, search bar)
  panelBg: "rgba(23, 26, 39, 0.92)",
  panelBorder: "rgba(93, 118, 203, 0.25)",

  // Modals
  overlay: "rgba(8, 10, 18, 0.55)",
  modalBg: "rgba(26, 30, 45, 0.94)",
  modalBorder: "rgba(93, 118, 203, 0.22)",

  // Text
  text: "#FFFFFF",
  textSecondary: "#9CA5BD",
  textMuted: "#6E7791",
  textOnAccent: "#FFFFFF",

  // Accents
  accent: "#4C8DFF",
  accentSoft: "rgba(76, 141, 255, 0.14)",
  // Solid tonal button fills, pre-blended with the sheet background so
  // scrolled content can't show through
  tonalAccentBg: "#1F2C4A",
  tonalSuccessBg: "#1C362F",
  tonalNeutralBg: "#2A2D3C",
  tonalDangerBg: "#37232E",
  success: "#34C759",
  danger: "#FF5C5C",
  gold: "#FFD700",

  // Visited (grayed-out) state
  visitedFill: "#454B5E",
  visitedBorder: "#8B93A8",
  visitedSoftBg: "rgba(139, 147, 168, 0.12)",
  visitedSoftBorder: "rgba(139, 147, 168, 0.35)",
};

// Light counterpart — same structure, tuned for white surfaces
export const LIGHT_COLORS = {
  mode: "light",

  // Backgrounds
  bg: "#F2F4F9",
  sheetBg: "rgba(255, 255, 255, 0.96)",
  sheetBgSolid: "#FFFFFF",
  surface: "#EEF1F7",
  surfaceTranslucent: "rgba(238, 241, 247, 0.9)",
  surfaceActive: "#E1E6F2",
  border: "#D6DBE8",
  borderLight: "#C8CFE0",

  // Floating chrome (round map buttons, search bar)
  panelBg: "rgba(255, 255, 255, 0.94)",
  panelBorder: "rgba(70, 100, 190, 0.28)",

  // Modals
  overlay: "rgba(20, 26, 45, 0.35)",
  modalBg: "rgba(255, 255, 255, 0.97)",
  modalBorder: "rgba(70, 100, 190, 0.22)",

  // Text
  text: "#1A2033",
  textSecondary: "#5B6478",
  textMuted: "#8A92A8",
  textOnAccent: "#FFFFFF",

  // Accents
  accent: "#3B77E8",
  accentSoft: "rgba(59, 119, 232, 0.12)",
  // Solid tonal button fills, pre-blended with the sheet background so
  // scrolled content can't show through
  tonalAccentBg: "#DCE7FB",
  tonalSuccessBg: "#DCEFE3",
  tonalNeutralBg: "#E6E9F1",
  tonalDangerBg: "#FBE2DF",
  success: "#248A3D",
  danger: "#D93025",
  gold: "#D4A500",

  // Visited (grayed-out) state
  visitedFill: "#C6CDDC",
  visitedBorder: "#8B93A8",
  visitedSoftBg: "rgba(110, 120, 145, 0.12)",
  visitedSoftBorder: "rgba(110, 120, 145, 0.4)",
};

export const PALETTES = {dark: DARK_COLORS, light: LIGHT_COLORS};

// Legacy static export — only for code that cannot use hooks (ErrorBoundary).
// Everything else should read colors from ThemeContext.
export const COLORS = DARK_COLORS;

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
