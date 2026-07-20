import React from "react";
import {TouchableOpacity, Text, StyleSheet} from "react-native";
import {Feather} from "@expo/vector-icons";
import {useTheme, useThemedStyles} from "../ThemeContext";
import {EMOJI_FONT} from "../../constants/theme";

// Shared pill button so every action in the app looks the same.
// variant: primary | neutral | danger | success
// iconName renders a Feather icon (preferred for app chrome); icon renders
// a raw glyph/emoji.
export default function Button({
  label,
  icon,
  iconName,
  onPress,
  variant = "primary",
  disabled = false,
  style,
}) {
  const {colors} = useTheme();
  const styles = useThemedStyles(createStyles);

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
      {iconName ? (
        <Feather
          name={iconName}
          size={15}
          color={variant === "neutral" ? colors.text : colors.textOnAccent}
          style={label ? styles.iconSpaced : null}
        />
      ) : icon ? (
        <Text style={[styles.icon, label ? styles.iconSpaced : null]}>{icon}</Text>
      ) : null}
      {label ? (
        <Text
          style={[
            styles.label,
            variant === "neutral" && styles.labelNeutral,
            disabled && styles.labelDisabled,
          ]}
        >
          {label}
        </Text>
      ) : null}
    </TouchableOpacity>
  );
}

const createStyles = (c) => StyleSheet.create({
  button: {
    height: 44,
    borderRadius: 22,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  primary: {
    backgroundColor: c.accent,
  },
  neutral: {
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.borderLight,
  },
  danger: {
    backgroundColor: c.danger,
  },
  success: {
    backgroundColor: c.success,
  },
  disabled: {
    opacity: 0.45,
  },
  icon: {
    ...EMOJI_FONT,
    fontSize: 15,
    color: c.textOnAccent,
  },
  iconSpaced: {
    marginRight: 6,
  },
  label: {
    fontSize: 15,
    fontWeight: "600",
    color: c.textOnAccent,
  },
  // Neutral sits on a surface background, so it uses the normal text color
  labelNeutral: {
    color: c.text,
  },
  labelDisabled: {
    opacity: 0.8,
  },
});
