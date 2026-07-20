import {StyleSheet, Platform} from "react-native";
import {BLUR_BACKDROP} from "../../constants/theme";

export default (c) => StyleSheet.create({
  container: {
    position: "absolute",
    top: 50,
    left: 10,
    // Leaves room for the round account button in the top-right corner
    right: 64,
    maxHeight: 250,
    zIndex: 1001,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  inputWrapper: {
    flex: 1,
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: c.panelBg,
    ...BLUR_BACKDROP,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: c.panelBorder,
    paddingRight: 8,
    shadowColor: "#000",
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  inputWrapperFocused: {
    borderColor: c.accent,
  },
  searchInput: {
    flex: 1,
    height: "100%",
    paddingHorizontal: 16,
    fontSize: 16,
    color: c.text,
    // The browser draws its own rectangular focus outline around the input,
    // ignoring the pill shape — suppress it (ThemeContext's global focus
    // ring would have the same mismatch here, since this input only covers
    // part of the pill-shaped wrapper); the wrapper's border color change
    // highlights focus instead.
    ...Platform.select({web: {outlineStyle: "none", boxShadow: "none"}}),
  },
  closeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: c.surface,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 4,
  },
  loadingContainer: {
    padding: 20,
    alignItems: "center",
  },
  loadingText: {
    marginTop: 8,
    fontSize: 14,
    color: c.textSecondary,
  },
  resultsList: {
    maxHeight: 200,
    backgroundColor: c.sheetBg,
    ...BLUR_BACKDROP,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: c.modalBorder,
    marginTop: 8,
  },
  resultItem: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  resultItemDisabled: {
    opacity: 0.6,
  },
  itemLoading: {
    marginLeft: 8,
  },
  resultMainText: {
    fontSize: 16,
    color: c.text,
    fontWeight: "500",
    marginBottom: 4,
    flex: 1,
  },
  resultSecondaryText: {
    fontSize: 14,
    color: c.textSecondary,
    flex: 1,
  },
  emptyContainer: {
    padding: 20,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 14,
    color: c.textMuted,
  },
});
