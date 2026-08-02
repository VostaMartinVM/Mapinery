import {StyleSheet} from "react-native";
import {BLUR_BACKDROP} from "../../constants/theme";

export default (c) => StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: c.overlay,
    zIndex: 998,
  },
  sheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    // Height is set inline (full screen height) — translateY controls how
    // much of it is actually visible, from a peek up to fully expanded.
    backgroundColor: c.sheetBg,
    ...BLUR_BACKDROP,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: c.modalBorder,
    shadowColor: "#000",
    shadowOffset: {width: 0, height: -4},
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 12,
    // Above the floating search bar / settings button (zIndex 1001) so a
    // fully-expanded sheet covers them instead of rendering underneath.
    zIndex: 1002,
    overflow: "hidden",
  },
  // Fully expanded reaches the very top of the screen, so a border/rounded
  // top edge right at the physical screen edge just looks like a stray line.
  sheetFull: {
    borderWidth: 0,
  },
  dragZone: {
    paddingTop: 14,
    paddingBottom: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  handle: {
    width: 36,
    height: 5,
    backgroundColor: c.borderLight,
    borderRadius: 3,
  },
  content: {
    flex: 1,
  },
});
