import React from "react";
import {TouchableOpacity, Text, StyleSheet} from "react-native";
import {COLORS, EMOJI_FONT} from "../../constants/theme";

// Shared pill button so every action in the app looks the same.
// variant: primary | neutral | danger | success
export default function Button({
  label,
  icon,
  onPress,
  variant = "primary",
  disabled = false,
  style,
}) {
  return (
    <TouchableOpacity
      style={[
        styles.button,
        styles[variant],
        disabled && styles.disabled,
        style,
      ]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={disabled ? 1 : 0.7}
    >
      {icon ? <Text style={[styles.icon, label ? styles.iconSpaced : null]}>{icon}</Text> : null}
      {label ? (
        <Text style={[styles.label, disabled && styles.labelDisabled]}>
          {label}
        </Text>
      ) : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 44,
    borderRadius: 22,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  primary: {
    backgroundColor: COLORS.accent,
  },
  neutral: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  danger: {
    backgroundColor: COLORS.danger,
  },
  success: {
    backgroundColor: COLORS.success,
  },
  disabled: {
    opacity: 0.45,
  },
  icon: {
    ...EMOJI_FONT,
    fontSize: 15,
    color: "#FFF",
  },
  iconSpaced: {
    marginRight: 6,
  },
  label: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFF",
  },
  labelDisabled: {
    color: "#C9D0E3",
  },
});
