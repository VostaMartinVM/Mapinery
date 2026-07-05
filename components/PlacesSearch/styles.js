import {StyleSheet, Platform} from "react-native";
import {COLORS, BLUR_BACKDROP} from "../../constants/theme";

export default StyleSheet.create({
  container: {
    position: "absolute",
    top: 50,
    left: 10,
    right: 10,
    maxHeight: 250,
    zIndex: 1001,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  inputWrapper: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(23, 26, 39, 0.92)",
    ...BLUR_BACKDROP,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(93, 118, 203, 0.25)",
    paddingRight: 8,
    shadowColor: "#000",
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  inputWrapperFocused: {
    borderColor: COLORS.accent,
  },
  searchInput: {
    flex: 1,
    height: 44,
    paddingHorizontal: 16,
    fontSize: 16,
    color: COLORS.text,
    // The browser draws its own rectangular focus outline around the input,
    // ignoring the pill shape — suppress it; the wrapper highlights instead.
    ...Platform.select({web: {outlineStyle: "none"}}),
  },
  closeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 4,
  },
  closeButtonText: {
    fontSize: 15,
    color: COLORS.textSecondary,
  },
  loadingContainer: {
    padding: 20,
    alignItems: "center",
  },
  loadingText: {
    marginTop: 8,
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  resultsList: {
    maxHeight: 200,
    backgroundColor: "rgba(23, 26, 39, 0.94)",
    ...BLUR_BACKDROP,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(93, 118, 203, 0.2)",
    marginTop: 8,
  },
  resultItem: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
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
    color: COLORS.text,
    fontWeight: "500",
    marginBottom: 4,
    flex: 1,
  },
  resultSecondaryText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    flex: 1,
  },
  emptyContainer: {
    padding: 20,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textMuted,
  },
});
