import {StyleSheet} from "react-native";
import {COLORS, BLUR_BACKDROP} from "../../constants/theme";

export default StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(8, 10, 18, 0.45)",
    zIndex: 998,
  },
  sheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: "65%",
    backgroundColor: COLORS.sheetBg,
    ...BLUR_BACKDROP,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: "rgba(93, 118, 203, 0.22)",
    shadowColor: "#000",
    shadowOffset: {width: 0, height: -4},
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 12,
    zIndex: 999,
    overflow: "hidden",
  },
  dragZone: {
    paddingTop: 10,
    paddingBottom: 6,
    alignItems: "center",
  },
  handle: {
    width: 36,
    height: 5,
    backgroundColor: "#4A5370",
    borderRadius: 3,
  },
  content: {
    flex: 1,
  },
});
