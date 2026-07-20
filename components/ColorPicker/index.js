import React, {useRef, useState} from "react";
import {View, TextInput, StyleSheet, PanResponder, Platform} from "react-native";
import {LinearGradient} from "expo-linear-gradient";
import {useThemedStyles} from "../ThemeContext";

export const toHex = ({r, g, b}) =>
  "#" +
  [r, g, b]
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();

export const hexToRgb = (hex, fallback) => {
  if (typeof hex !== "string" || !/^#[0-9a-f]{6}$/i.test(hex)) return fallback;
  const n = parseInt(hex.slice(1), 16);
  return {r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255};
};

const rgbToHsv = ({r, g, b}) => {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return {h, s: max === 0 ? 0 : d / max, v: max};
};

const hsvToRgb = (h, s, v) => {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let rn = 0, gn = 0, bn = 0;
  if (h < 60) [rn, gn, bn] = [c, x, 0];
  else if (h < 120) [rn, gn, bn] = [x, c, 0];
  else if (h < 180) [rn, gn, bn] = [0, c, x];
  else if (h < 240) [rn, gn, bn] = [0, x, c];
  else if (h < 300) [rn, gn, bn] = [x, 0, c];
  else [rn, gn, bn] = [c, 0, x];
  return {
    r: Math.round((rn + m) * 255),
    g: Math.round((gn + m) * 255),
    b: Math.round((bn + m) * 255),
  };
};

// Full rainbow, red back to red so the bar has no visible seam
const HUE_GRADIENT = [
  "#FF0000",
  "#FFFF00",
  "#00FF00",
  "#00FFFF",
  "#0000FF",
  "#FF00FF",
  "#FF0000",
];

// Both pickers below live inside a ScrollView on every screen that shows
// them. On Android, a plain bubble-phase PanResponder reliably loses the
// gesture to the ScrollView's own touch interception — claiming during the
// capture phase (top-down, before the ScrollView gets to intercept) is the
// standard fix. react-native-web's PanResponder polyfill doesn't handle
// capture-phase claims the same way real native does, though — adding them
// there breaks dragging entirely (verified) — so this is native-only.
const CAPTURE_PHASE_HANDLERS =
  Platform.OS === "web"
    ? {}
    : {
        onStartShouldSetPanResponderCapture: () => true,
        onMoveShouldSetPanResponderCapture: () => true,
      };

// Saturation/Value square: drag anywhere to set both at once. Value increases
// upward, saturation increases rightward — same convention as the OS pickers
// this is modeled after.
function SaturationValueSquare({hue, s, v, onChange, styles}) {
  const sizeRef = useRef(0);
  const [size, setSize] = useState(0);

  // PanResponder is created once (below) and its handlers close over
  // whatever `updateFromLocation` looked like at that first render. Routing
  // through a ref that's reassigned every render means the frozen handler
  // still reads the latest onChange when a gesture actually fires.
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const updateFromLocation = (x, y) => {
    const dimension = sizeRef.current;
    if (!dimension) return;
    const clampedX = Math.min(dimension, Math.max(0, x));
    const clampedY = Math.min(dimension, Math.max(0, y));
    onChangeRef.current(clampedX / dimension, 1 - clampedY / dimension);
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      ...CAPTURE_PHASE_HANDLERS,
      onPanResponderGrant: (e) =>
        updateFromLocation(e.nativeEvent.locationX, e.nativeEvent.locationY),
      onPanResponderMove: (e) =>
        updateFromLocation(e.nativeEvent.locationX, e.nativeEvent.locationY),
    })
  ).current;

  const thumbLeft = s * size;
  const thumbTop = (1 - v) * size;

  return (
    <View
      style={styles.square}
      onLayout={(e) => {
        sizeRef.current = e.nativeEvent.layout.width;
        setSize(e.nativeEvent.layout.width);
      }}
      {...panResponder.panHandlers}
    >
      <View
        style={[StyleSheet.absoluteFill, {backgroundColor: `hsl(${hue}, 100%, 50%)`}]}
      />
      <LinearGradient
        colors={["#FFFFFF", "rgba(255,255,255,0)"]}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 0}}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={["rgba(0,0,0,0)", "#000000"]}
        start={{x: 0, y: 0}}
        end={{x: 0, y: 1}}
        style={StyleSheet.absoluteFill}
      />
      {size > 0 && (
        <View
          pointerEvents="none"
          style={[
            styles.squareThumb,
            {
              left: thumbLeft - 12,
              top: thumbTop - 12,
              backgroundColor: `hsl(${hue}, ${s * 100}%, ${v * 100}%)`,
            },
          ]}
        />
      )}
    </View>
  );
}

function HueSlider({hue, onChange, styles}) {
  const widthRef = useRef(0);
  const [width, setWidth] = useState(0);

  // Same stale-closure fix as SaturationValueSquare — see comment there.
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const updateFromX = (x) => {
    const dimension = widthRef.current;
    if (!dimension) return;
    const ratio = Math.min(1, Math.max(0, x / dimension));
    onChangeRef.current(ratio * 360);
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      ...CAPTURE_PHASE_HANDLERS,
      onPanResponderGrant: (e) => updateFromX(e.nativeEvent.locationX),
      onPanResponderMove: (e) => updateFromX(e.nativeEvent.locationX),
    })
  ).current;

  const thumbLeft = (hue / 360) * width;

  return (
    <View
      style={styles.hueTrack}
      onLayout={(e) => {
        widthRef.current = e.nativeEvent.layout.width;
        setWidth(e.nativeEvent.layout.width);
      }}
      {...panResponder.panHandlers}
    >
      <LinearGradient
        colors={HUE_GRADIENT}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 0}}
        style={StyleSheet.absoluteFill}
      />
      {width > 0 && (
        <View
          pointerEvents="none"
          style={[
            styles.hueThumb,
            {left: thumbLeft - 12, backgroundColor: `hsl(${hue}, 100%, 50%)`},
          ]}
        />
      )}
    </View>
  );
}

// Modern replacement for the old channel-slider picker: a saturation/value
// square + hue bar (tap or drag to pinpoint a color), plus a hex field for
// exact values. Uses PanResponder (not react-native-gesture-handler) since
// this is always rendered inside a React Native <Modal>, and RNGH gestures
// don't reliably reach across a Modal's separate native root.
export default function ColorPicker({value, onChange}) {
  const styles = useThemedStyles(createStyles);
  const hex = toHex(value);

  // Hue is ambiguous for grayscale colors (s or v near 0), so we track it
  // locally and only resync from props when the incoming color didn't come
  // from our own last emit — otherwise dragging saturation to 0 would make
  // the hue thumb jump back to red on the next render.
  const lastRgbRef = useRef(value);
  const [hue, setHue] = useState(() => rgbToHsv(value).h);
  const [hexDraft, setHexDraft] = useState(hex);
  const lastHexRef = useRef(hex);

  const rgbChanged =
    value.r !== lastRgbRef.current.r ||
    value.g !== lastRgbRef.current.g ||
    value.b !== lastRgbRef.current.b;

  const hsv = rgbToHsv(value);

  if (rgbChanged) {
    lastRgbRef.current = value;
    if (hsv.s > 0.02 && hsv.v > 0.02 && hue !== hsv.h) {
      setHue(hsv.h);
    }
  }
  if (lastHexRef.current !== hex) {
    lastHexRef.current = hex;
    if (hexDraft !== hex) setHexDraft(hex);
  }

  const commit = (nextHue, nextS, nextV) => {
    const rgb = hsvToRgb(nextHue, nextS, nextV);
    lastRgbRef.current = rgb;
    setHue(nextHue);
    onChange(rgb);
  };

  const handleHexChange = (text) => {
    setHexDraft(text);
    const normalized = text.startsWith("#") ? text : `#${text}`;
    const rgb = hexToRgb(normalized);
    if (rgb) {
      lastRgbRef.current = rgb;
      lastHexRef.current = toHex(rgb);
      const nextHsv = rgbToHsv(rgb);
      if (nextHsv.s > 0.02 && nextHsv.v > 0.02) setHue(nextHsv.h);
      onChange(rgb);
    }
  };

  return (
    <View>
      <View style={styles.previewRow}>
        <View style={[styles.preview, {backgroundColor: hex}]} />
        <TextInput
          style={styles.hexInput}
          value={hexDraft}
          onChangeText={handleHexChange}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={7}
          placeholder="#RRGGBB"
          placeholderTextColor={styles.hexInput.color}
        />
      </View>
      <SaturationValueSquare
        hue={hue}
        s={hsv.s}
        v={hsv.v}
        onChange={(s, v) => commit(hue, s, v)}
        styles={styles}
      />
      <HueSlider hue={hue} onChange={(h) => commit(h, hsv.s, hsv.v)} styles={styles} />
    </View>
  );
}

const createStyles = (c) => StyleSheet.create({
  previewRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  preview: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: c.border,
    marginRight: 12,
  },
  hexInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: "600",
    color: c.textSecondary,
    fontVariant: ["tabular-nums"],
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: c.surface,
  },
  square: {
    width: "100%",
    aspectRatio: 1.6,
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: c.border,
    marginBottom: 14,
  },
  squareThumb: {
    position: "absolute",
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: c.sheetBgSolid,
    shadowColor: "#000",
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 3,
  },
  hueTrack: {
    width: "100%",
    height: 22,
    borderRadius: 11,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: c.border,
  },
  hueThumb: {
    position: "absolute",
    top: -3,
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: c.sheetBgSolid,
    shadowColor: "#000",
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 3,
  },
});
