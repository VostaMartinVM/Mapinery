import {StyleSheet} from "react-native";

export default (c) => StyleSheet.create({
  row: {
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 12,
    padding: 10,
    marginBottom: 10,
    backgroundColor: c.surface,
    gap: 8,
  },
  rowHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  typeRow: {
    flexDirection: "row",
    gap: 6,
    flexGrow: 1,
  },
  typeChip: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  removeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 8,
    padding: 10,
    fontSize: 14,
    backgroundColor: c.surfaceActive,
    color: c.text,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: c.border,
    borderStyle: "dashed",
    borderRadius: 10,
    paddingVertical: 10,
  },
  addButtonText: {
    color: c.accent,
    fontSize: 14,
    fontWeight: "600",
  },
});
