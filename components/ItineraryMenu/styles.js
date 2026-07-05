import {StyleSheet} from "react-native";
import {COLORS, EMOJI_FONT} from "../../constants/theme";

export default StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "transparent",
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 14,
    flexDirection: "row",
    alignItems: "center",
  },
  itineraryBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  itineraryIcon: {
    ...EMOJI_FONT,
    fontSize: 26,
  },
  headerContent: {
    flexDirection: "column",
    flex: 1,
    minWidth: 0,
  },
  headerTitleRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  headerEditIcon: {
    fontSize: 15,
    marginLeft: 8,
    color: COLORS.textSecondary,
    // Mirror the glyph so the pencil tip points bottom-left, the usual edit-icon direction
    transform: [{scaleX: -1}],
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 12,
  },
  closeButtonText: {
    fontSize: 15,
    color: COLORS.textSecondary,
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: COLORS.text,
    letterSpacing: 0.2,
    flexShrink: 1,
  },
  headerSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 3,
  },
  segmentFooter: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 14,
    backgroundColor: "transparent",
  },
  segmentContainer: {
    flexDirection: "row",
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    padding: 3,
  },
  segment: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentActive: {
    backgroundColor: COLORS.accent,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: "500",
    color: COLORS.textSecondary,
  },
  segmentTextActive: {
    color: "#FFF",
    fontWeight: "600",
  },
  filterContainer: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  filterScrollView: {
    flexGrow: 0,
  },
  filterContent: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    alignItems: "center",
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
    height: 34,
    justifyContent: "center",
  },
  filterChipActive: {
    borderColor: COLORS.accent,
    backgroundColor: COLORS.accent,
  },
  filterChipIcon: {
    ...EMOJI_FONT,
    fontSize: 14,
    marginRight: 6,
  },
  filterChipPin: {
    ...EMOJI_FONT,
    fontSize: 10,
    marginRight: 4,
  },
  filterChipText: {
    fontSize: 13,
    color: "#C9D0E3",
    fontWeight: "500",
  },
  filterChipTextActive: {
    color: "#FFF",
    fontWeight: "600",
  },
  list: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    paddingBottom: 80,
  },
  placeItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    marginBottom: 10,
    backgroundColor: COLORS.surfaceTranslucent,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(93, 118, 203, 0.14)",
  },
  placeTypeIndicator: {
    width: 46,
    height: 46,
    borderRadius: 14,
    borderWidth: 1.5,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  placeTypeIcon: {
    ...EMOJI_FONT,
    fontSize: 22,
  },
  placeTypeIconVisited: {
    opacity: 0.55,
  },
  placeContent: {
    flex: 1,
    minWidth: 0,
  },
  placeName: {
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.text,
    marginBottom: 2,
  },
  placeNameVisited: {
    color: COLORS.textSecondary,
  },
  placeTypeLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  placeDescription: {
    fontSize: 13,
    color: "#AEB6CC",
  },
  rowToggle: {
    marginLeft: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  starIcon: {
    fontSize: 20,
    color: COLORS.textMuted,
  },
  starIconActive: {
    color: COLORS.gold,
  },
  pinIcon: {
    ...EMOJI_FONT,
    fontSize: 15,
  },
  pinIconInactive: {
    opacity: 0.3,
  },
  visitedToggle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.borderLight,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 10,
  },
  visitedToggleActive: {
    backgroundColor: COLORS.success,
    borderColor: COLORS.success,
  },
  visitedToggleCheck: {
    fontSize: 14,
    color: COLORS.textMuted,
    fontWeight: "bold",
  },
  visitedToggleCheckActive: {
    color: "#FFF",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 40,
  },
  emptyIcon: {
    ...EMOJI_FONT,
    fontSize: 40,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 17,
    fontWeight: "600",
    color: "#C9D0E3",
    marginBottom: 6,
  },
  emptySubtext: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
});
