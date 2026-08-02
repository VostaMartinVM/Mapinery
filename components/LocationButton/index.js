import React from "react";
import {TouchableOpacity, StyleSheet} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {Feather} from "@expo/vector-icons";
import {useTheme, useThemedStyles} from "../ThemeContext";

const createStyles = (c) => StyleSheet.create({
  button: {
    position: "absolute",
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
  // On devices with a classic 3-button nav bar (as opposed to gesture nav),
  // that bar sits on top of our absolutely-positioned buttons unless we push
  // them up by its height.
  const insets = useSafeAreaInsets();

  return (
    <TouchableOpacity
      style={[styles.button, {bottom: 20 + insets.bottom}]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <Feather name="crosshair" size={22} color={colors.text} />
    </TouchableOpacity>
  );
}
