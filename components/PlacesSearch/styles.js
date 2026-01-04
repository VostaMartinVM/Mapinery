import {StyleSheet} from "react-native";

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
    backgroundColor: "#2C2C2C",
    borderRadius: 24,
    paddingRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 44,
    paddingHorizontal: 16,
    fontSize: 16,
    color: "#FFF",
  },
  closeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#2C2C2C",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 4,
  },
  closeButtonText: {
    fontSize: 18,
    color: "#FFF",
  },
  loadingContainer: {
    padding: 20,
    alignItems: "center",
  },
  loadingText: {
    marginTop: 8,
    fontSize: 14,
    color: "#AAA",
  },
  resultsList: {
    maxHeight: 200,
    backgroundColor: "rgba(30, 30, 30, 0.95)",
    borderRadius: 8,
    marginTop: 8,
  },
  resultItem: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#333",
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
    color: "#FFF",
    fontWeight: "500",
    marginBottom: 4,
    flex: 1,
  },
  resultSecondaryText: {
    fontSize: 14,
    color: "#AAA",
    flex: 1,
  },
  emptyContainer: {
    padding: 20,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 14,
    color: "#888",
  },
});
