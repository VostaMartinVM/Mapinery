import { StyleSheet } from 'react-native';
import { EMOJI_FONT } from '../../constants/theme';

export default (c) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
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
  headerContent: {
    flex: 1,
    flexDirection: 'column',
    minWidth: 0,
  },
  title: {
    fontSize: 19,
    fontWeight: '700',
    color: c.text,
    flexShrink: 1,
  },
  subtitle: {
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
  contentWrapper: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
    paddingBottom: 80,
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
  infoText: {
    fontSize: 14,
    color: c.textSecondary,
    marginBottom: 8,
    lineHeight: 20,
  },
  infoLink: {
    color: c.accent,
    textDecorationLine: 'underline',
  },
  openText: {
    color: c.success,
    fontWeight: '600',
  },
  closedText: {
    color: c.danger,
    fontWeight: '600',
  },
  closedWarning: {
    fontSize: 14,
    color: c.danger,
    fontWeight: '600',
    marginBottom: 8,
  },
  hoursText: {
    fontSize: 13,
    color: c.textSecondary,
    marginBottom: 4,
  },
  typeContainer: {
    flexDirection: 'row',
    paddingVertical: 8,
  },
  typeContainerSecondary: {
    borderTopWidth: 1,
    borderTopColor: c.border,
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
  itineraryChipSelected: {
    backgroundColor: c.accent,
    borderColor: c.accent,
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
  priorityHint: {
    fontSize: 12,
    color: c.textSecondary,
    marginTop: 4,
    fontStyle: 'italic',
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
    marginLeft: 8,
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
  input: {
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    backgroundColor: c.surface,
    color: c.text,
  },
  textArea: {
    minHeight: 120,
    textAlignVertical: 'top',
  },
  stickyActionButtons: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: 'transparent',
  },
  actionButton: {
    flex: 1,
    maxWidth: 180,
  },
  addAction: {
    flex: 1,
    maxWidth: 240,
  },
  tonalButton: {
    height: 42,
    borderRadius: 12,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tonalButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  // Solid, pre-blended with the sheet background so content can't show through
  tonalAccent: {
    backgroundColor: c.tonalAccentBg,
  },
  tonalAccentText: {
    color: c.accent,
  },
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
});
