import { StyleSheet } from 'react-native';
import { COLORS, EMOJI_FONT } from '../../constants/theme';

export default StyleSheet.create({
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
    borderBottomColor: COLORS.border,
  },
  headerContent: {
    flex: 1,
    flexDirection: 'column',
    minWidth: 0,
  },
  title: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.text,
    flexShrink: 1,
  },
  subtitle: {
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
    color: COLORS.text,
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#C9D0E3',
    marginBottom: 8,
    lineHeight: 20,
  },
  infoLink: {
    color: COLORS.accent,
    textDecorationLine: 'underline',
  },
  photoStrip: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  photo: {
    width: 170,
    height: 115,
    borderRadius: 12,
    marginRight: 10,
    backgroundColor: COLORS.surface,
  },
  openText: {
    color: COLORS.success,
    fontWeight: '600',
  },
  closedText: {
    color: COLORS.danger,
    fontWeight: '600',
  },
  closedWarning: {
    fontSize: 14,
    color: COLORS.danger,
    fontWeight: '600',
    marginBottom: 8,
  },
  hoursText: {
    fontSize: 13,
    color: '#AEB6CC',
    marginBottom: 4,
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
  itineraryChipSelected: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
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
  priorityHint: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
    fontStyle: 'italic',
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
    marginLeft: 8,
  },
  addTypeButtonText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    backgroundColor: COLORS.surface,
    color: COLORS.text,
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
    backgroundColor: '#1F2C4A',
  },
  tonalAccentText: {
    color: COLORS.accent,
  },
});
