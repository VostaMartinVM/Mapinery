import {StyleSheet} from "react-native";

export default (c) => StyleSheet.create({
  row: {
    flexDirection: "row",
    paddingVertical: 4,
    gap: 8,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6,
  },
  chipText: {
    fontSize: 13,
    fontWeight: "600",
    maxWidth: 140,
  },
});
