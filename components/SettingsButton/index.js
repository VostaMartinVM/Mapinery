import React, {useState} from "react";
import {TouchableOpacity, StyleSheet} from "react-native";
import {Feather} from "@expo/vector-icons";
import SettingsModal from "../SettingsModal";
import {useTheme, useThemedStyles} from "../ThemeContext";
import {BLUR_BACKDROP} from "../../constants/theme";

// Round account button in the top-right corner, next to the search bar.
export default function SettingsButton() {
  const [open, setOpen] = useState(false);
  const {colors} = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <>
      <TouchableOpacity
        style={styles.button}
        onPress={() => setOpen(true)}
        activeOpacity={0.8}
      >
        <Feather name="user" size={20} color={colors.text} />
      </TouchableOpacity>

      <SettingsModal visible={open} onClose={() => setOpen(false)} />
    </>
  );
}

const createStyles = (c) => StyleSheet.create({
  button: {
    position: "absolute",
    top: 50,
    right: 10,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: c.panelBg,
    ...BLUR_BACKDROP,
    borderWidth: 1,
    borderColor: c.panelBorder,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1001,
    shadowColor: "#000",
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
});
