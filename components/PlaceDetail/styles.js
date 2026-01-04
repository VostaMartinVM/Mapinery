import { StyleSheet } from 'react-native';

export default StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1E',
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: '#666',
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 8,
    marginBottom: 4,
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  typeBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  typeIcon: {
    fontSize: 32,
  },
  headerContent: {
    flex: 1,
    flexDirection: 'column',
    minWidth: 0,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFF',
    flexShrink: 1,
  },
  typeLabel: {
    fontSize: 14,
    color: '#AAA',
    marginTop: 2,
  },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2C2C2C',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 6,
    borderWidth: 1,
    borderColor: '#444',
  },
  typeChipIcon: {
    fontSize: 12,
    marginRight: 4,
  },
  typeChipText: {
    fontSize: 12,
    color: '#AAA',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#2C2C2C',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  closeButtonText: {
    fontSize: 18,
    color: '#FFF',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
    marginBottom: 8,
  },
  description: {
    fontSize: 15,
    color: '#CCC',
    lineHeight: 22,
  },
  noDescription: {
    fontSize: 14,
    color: '#888',
    fontStyle: 'italic',
  },
  locationText: {
    fontSize: 14,
    color: '#AAA',
    fontFamily: 'monospace',
  },
  infoText: {
    fontSize: 14,
    color: '#CCC',
    marginBottom: 6,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
    justifyContent: 'center',
    width: '100%',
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
    backgroundColor: '#1E1E1E',
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  actionButton: {
    flex: 1,
    maxWidth: 120,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editButton: {
    backgroundColor: '#007AFF',
  },
  googleMapsButton: {
    backgroundColor: '#4285F4',
  },
  deleteButton: {
    backgroundColor: '#FF5252',
  },
  actionButtonText: {
    fontSize: 20,
  },
  // Edit mode styles
  titleInput: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFF',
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
    backgroundColor: '#2C2C2C',
    marginRight: 8,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#444',
  },
  typeOptionIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  typeOptionText: {
    fontSize: 14,
    color: '#FFF',
  },
  addTypeButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  addTypeButtonText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
  },
  textArea: {
    borderWidth: 1,
    borderColor: '#444',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    backgroundColor: '#2C2C2C',
    color: '#CCC',
    minHeight: 120,
    textAlignVertical: 'top',
  },
  cancelButton: {
    backgroundColor: '#2C2C2C',
  },
  saveButton: {
    backgroundColor: '#007AFF',
  },
  actionButtonTextLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
  priorityType: {
    borderWidth: 2,
    borderColor: '#FFD700',
  },
  priorityBadge: {
    fontSize: 12,
    color: '#FFD700',
    marginLeft: 4,
  },
  saveButtonDisabled: {
    backgroundColor: '#555',
    opacity: 0.5,
  },
  actionButtonTextDisabled: {
    color: '#999',
  },
});

