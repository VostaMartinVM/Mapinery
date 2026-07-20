import React, {useState} from "react";
import {View, Text, StyleSheet} from "react-native";
import {PanGestureHandler, State} from "react-native-gesture-handler";
import {useTheme, useThemedStyles} from "../ThemeContext";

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

// One RGB channel: draggable/tappable track with a live value readout
function ChannelSlider({label, value, tint, onChange, styles}) {
  const [trackWidth, setTrackWidth] = useState(0);

  const setFromX = (x) => {
    if (!trackWidth) return;
    const ratio = Math.min(1, Math.max(0, x / trackWidth));
    onChange(Math.round(ratio * 255));
  };

  return (
    <View style={styles.sliderRow}>
      <Text style={[styles.sliderLabel, {color: tint}]}>{label}</Text>
      <PanGestureHandler
        onGestureEvent={(e) => setFromX(e.nativeEvent.x)}
        onHandlerStateChange={(e) => {
          // BEGAN fires on touch-down, so a plain tap also sets the value
          if (e.nativeEvent.state === State.BEGAN) {
            setFromX(e.nativeEvent.x);
          }
        }}
      >
        <View
          style={styles.sliderTrackArea}
          onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
        >
          <View style={styles.sliderTrack} />
          <View
            style={[
              styles.sliderFill,
              {width: (value / 255) * trackWidth, backgroundColor: tint},
            ]}
          />
          <View
            style={[
              styles.sliderThumb,
              {left: Math.max(0, (value / 255) * trackWidth - 9), borderColor: tint},
            ]}
          />
        </View>
      </PanGestureHandler>
      <Text style={styles.sliderValue}>{value}</Text>
    </View>
  );
}

// RGB color picker: live preview swatch + hex readout + one slider per channel.
// value is {r, g, b}; onChange receives the full next value.
export default function RgbColorPicker({value, onChange}) {
  const {colors} = useTheme();
  const styles = useThemedStyles(createStyles);
  const hex = toHex(value);

  return (
    <View>
      <View style={styles.previewRow}>
        <View style={[styles.preview, {backgroundColor: hex}]} />
        <Text style={styles.previewHex}>{hex}</Text>
      </View>
      <ChannelSlider
        label="R"
        value={value.r}
        tint={colors.danger}
        onChange={(r) => onChange({...value, r})}
        styles={styles}
      />
      <ChannelSlider
        label="G"
        value={value.g}
        tint={colors.success}
        onChange={(g) => onChange({...value, g})}
        styles={styles}
      />
      <ChannelSlider
        label="B"
        value={value.b}
        tint={colors.accent}
        onChange={(b) => onChange({...value, b})}
        styles={styles}
      />
    </View>
  );
}

const createStyles = (c) => StyleSheet.create({
  previewRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  preview: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: c.border,
    marginRight: 12,
  },
  previewHex: {
    fontSize: 15,
    fontWeight: "600",
    color: c.textSecondary,
    fontVariant: ["tabular-nums"],
  },
  sliderRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  sliderLabel: {
    width: 18,
    fontSize: 14,
    fontWeight: "700",
  },
  sliderTrackArea: {
    flex: 1,
    height: 28,
    justifyContent: "center",
  },
  sliderTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: c.surfaceActive,
  },
  sliderFill: {
    position: "absolute",
    left: 0,
    height: 6,
    borderRadius: 3,
    opacity: 0.55,
  },
  sliderThumb: {
    position: "absolute",
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    backgroundColor: c.sheetBgSolid,
  },
  sliderValue: {
    width: 38,
    fontSize: 14,
    color: c.textSecondary,
    textAlign: "right",
    fontVariant: ["tabular-nums"],
  },
});
