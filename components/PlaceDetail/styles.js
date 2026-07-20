import { StyleSheet } from 'react-native';
import { EMOJI_FONT } from '../../constants/theme';

export default (c) => StyleSheet.create({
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
    borderBottomColor: c.border,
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
    color: c.text,
    flexShrink: 1,
  },
  titleEditIcon: {
    marginLeft: 8,
  },
  typeLabel: {
    fontSize: 13,
    color: c.textSecondary,
    marginTop: 3,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: c.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: c.text,
    marginBottom: 8,
  },
  description: {
    fontSize: 15,
    color: c.textSecondary,
    lineHeight: 22,
  },
  noDescription: {
    fontSize: 14,
    color: c.textMuted,
    fontStyle: 'italic',
  },
  infoText: {
    fontSize: 14,
    color: c.textSecondary,
    marginBottom: 6,
  },
  infoLink: {
    color: c.accent,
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
    backgroundColor: c.tonalSuccessBg,
  },
  tonalSuccessText: {
    color: c.success,
  },
  tonalNeutral: {
    backgroundColor: c.tonalNeutralBg,
  },
  tonalNeutralText: {
    color: c.textSecondary,
  },
  tonalAccent: {
    backgroundColor: c.tonalAccentBg,
  },
  tonalAccentText: {
    color: c.accent,
  },
  tonalDanger: {
    backgroundColor: c.tonalDangerBg,
  },
  tonalDangerText: {
    color: c.danger,
  },
  input: {
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    backgroundColor: c.surface,
    color: c.text,
  },
  typeContainer: {
    flexDirection: 'row',
    paddingVertical: 8,
  },
  typeOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: c.surface,
    marginRight: 8,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: c.border,
  },
  typeOptionIcon: {
    ...EMOJI_FONT,
    fontSize: 16,
    marginRight: 6,
  },
  typeOptionIconImage: {
    marginRight: 6,
  },
  typeOptionText: {
    fontSize: 14,
    color: c.text,
  },
  addTypeButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: c.accent,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: c.accent,
  },
  addTypeButtonText: {
    color: c.textOnAccent,
    fontSize: 14,
    fontWeight: '600',
  },
  manageTypeButton: {
    width: 36,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: c.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: c.border,
    marginLeft: 8,
  },
  textArea: {
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    backgroundColor: c.surface,
    color: c.textSecondary,
    minHeight: 120,
    textAlignVertical: 'top',
  },
  priorityType: {
    borderWidth: 2,
    borderColor: c.gold,
  },
  priorityBadge: {
    fontSize: 12,
    color: c.gold,
    marginLeft: 4,
  },
});
