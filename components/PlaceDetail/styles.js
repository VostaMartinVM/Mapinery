import { StyleSheet } from 'react-native';
import { COLORS, EMOJI_FONT } from '../../constants/theme';

export default StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  typeIconVisited: {
    opacity: 0.55,
  },
  contentWrapper: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
    paddingBottom: 90,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  typeBadge: {
    width: 48,
    height: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  typeIcon: {
    ...EMOJI_FONT,
    fontSize: 26,
  },
  headerContent: {
    flex: 1,
    flexDirection: 'column',
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.text,
    flexShrink: 1,
  },
  titleEditIcon: {
    fontSize: 15,
    marginLeft: 8,
    color: COLORS.textSecondary,
    // Mirror the glyph so the pencil tip points bottom-left, the usual edit-icon direction
    transform: [{scaleX: -1}],
  },
  typeLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 3,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  closeButtonText: {
    fontSize: 15,
    color: COLORS.textSecondary,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  description: {
    fontSize: 15,
    color: '#C9D0E3',
    lineHeight: 22,
  },
  noDescription: {
    fontSize: 14,
    color: COLORS.textMuted,
    fontStyle: 'italic',
  },
  infoText: {
    fontSize: 14,
    color: '#C9D0E3',
    marginBottom: 6,
  },
  infoLink: {
    color: COLORS.accent,
    textDecorationLine: 'underline',
  },
  stickyActionButtons: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: 'transparent',
  },
  actionButton: {
    flex: 1,
    maxWidth: 140,
    paddingHorizontal: 8,
  },
  tonalButton: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tonalButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  // Solid colors pre-blended with the sheet background so scrolled content
  // can't show through the buttons
  tonalSuccess: {
    backgroundColor: '#1C362F',
  },
  tonalSuccessText: {
    color: COLORS.success,
  },
  tonalNeutral: {
    backgroundColor: '#2A2D3C',
  },
  tonalNeutralText: {
    color: COLORS.textSecondary,
  },
  tonalAccent: {
    backgroundColor: '#1F2C4A',
  },
  tonalAccentText: {
    color: COLORS.accent,
  },
  tonalDanger: {
    backgroundColor: '#37232E',
  },
  tonalDangerText: {
    color: COLORS.danger,
  },
  titleInput: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.text,
    flexShrink: 1,
    padding: 0,
  },
  typeContainer: {
    flexDirection: 'row',
    paddingVertical: 8,
  },
  typeOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    marginRight: 8,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  typeOptionIcon: {
    ...EMOJI_FONT,
    fontSize: 16,
    marginRight: 6,
  },
  typeOptionText: {
    fontSize: 14,
    color: COLORS.text,
  },
  addTypeButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.accent,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.accent,
  },
  addTypeButtonText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
  },
  textArea: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    backgroundColor: COLORS.surface,
    color: '#C9D0E3',
    minHeight: 120,
    textAlignVertical: 'top',
  },
  priorityType: {
    borderWidth: 2,
    borderColor: COLORS.gold,
  },
  priorityBadge: {
    fontSize: 12,
    color: COLORS.gold,
    marginLeft: 4,
  },
});
