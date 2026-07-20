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
    height: "65%",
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
    backgroundColor: c.borderLight,
    borderRadius: 3,
  },
  content: {
    flex: 1,
  },
});
