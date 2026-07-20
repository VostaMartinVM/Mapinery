import React from "react";
import {TouchableOpacity, StyleSheet} from "react-native";
import {Feather} from "@expo/vector-icons";
import {useTheme, useThemedStyles} from "../ThemeContext";

const createStyles = (c) => StyleSheet.create({
  button: {
    position: "absolute",
    bottom: 20,
    right: 20,
    width: 50,
    height: 50,
    backgroundColor: c.panelBg,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: c.panelBorder,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 100, // Lower than itinerary menu (999) so it appears below
  },
});

export default function LocationButton({onPress}) {
  const {colors} = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <TouchableOpacity
      style={styles.button}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <Feather name="crosshair" size={22} color={colors.text} />
    </TouchableOpacity>
  );
}
