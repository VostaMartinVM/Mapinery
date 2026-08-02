import {StyleSheet, Platform} from "react-native";
import {EMOJI_FONT} from "../../constants/theme";

export default (c) => StyleSheet.create({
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
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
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
    marginLeft: 8,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: c.surface,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 12,
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: c.text,
    letterSpacing: 0.2,
    flexShrink: 1,
  },
  headerSubtitle: {
    fontSize: 13,
    color: c.textSecondary,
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
    backgroundColor: c.surface,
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
    backgroundColor: c.accent,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: "500",
    color: c.textSecondary,
  },
  segmentTextActive: {
    color: c.textOnAccent,
    fontWeight: "600",
  },
  filterContainer: {
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  filterScrollView: {
    flexGrow: 0,
  },
  filterScrollViewSecondary: {
    borderTopWidth: 1,
    borderTopColor: c.border,
    // Matches filterContent's paddingBottom (12) so the chip row is
    // centered in its lane instead of sitting closer to the top.
    paddingTop: 12,
  },
  filterSectionLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: c.textMuted,
    textTransform: "uppercase",
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 2,
  },
  filterSectionLabelSecondary: {
    paddingTop: 8,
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
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    marginRight: 8,
    height: 34,
    justifyContent: "center",
  },
  filterChipActive: {
    borderColor: c.accent,
    backgroundColor: c.accent,
  },
  filterSearchToggle: {
    paddingHorizontal: 9,
    width: 34,
  },
  filterSearchInputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    width: 150,
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 18,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.accent,
    marginRight: 8,
  },
  filterSearchInput: {
    flex: 1,
    fontSize: 13,
    color: c.text,
    padding: 0,
    marginRight: 6,
    ...Platform.select({web: {outlineStyle: "none", boxShadow: "none"}}),
  },
  filterChipIcon: {
    ...EMOJI_FONT,
    fontSize: 14,
    marginRight: 6,
  },
  filterChipIconImage: {
    marginRight: 6,
  },
  filterChipPin: {
    marginRight: 4,
  },
  filterChipAddIcon: {
    marginRight: 4,
  },
  filterChipText: {
    fontSize: 13,
    color: c.textSecondary,
    fontWeight: "500",
  },
  filterChipTextActive: {
    color: c.textOnAccent,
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
    paddingVertical: 12,
    paddingHorizontal: 12,
    marginBottom: 10,
    backgroundColor: c.surfaceTranslucent,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: c.modalBorder,
  },
  placeTypeIndicator: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1.5,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  placeTypeIcon: {
    ...EMOJI_FONT,
    fontSize: 19,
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
    color: c.text,
    marginBottom: 2,
  },
  placeNameVisited: {
    color: c.textSecondary,
  },
  placeTypeLabel: {
    fontSize: 12,
    color: c.textSecondary,
    marginBottom: 2,
  },
  placeDescription: {
    fontSize: 13,
    color: c.textSecondary,
  },
  actionColumn: {
    marginLeft: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  rowToggle: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 3,
  },
  starIcon: {
    fontSize: 20,
    color: c.textMuted,
  },
  starIconActive: {
    color: c.gold,
  },
  pinIconInactive: {
    opacity: 0.3,
  },
  visitedToggle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: c.borderLight,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8,
  },
  visitedToggleActive: {
    backgroundColor: c.success,
    borderColor: c.success,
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
    color: c.textSecondary,
    marginBottom: 6,
  },
  emptySubtext: {
    fontSize: 14,
    color: c.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
});
