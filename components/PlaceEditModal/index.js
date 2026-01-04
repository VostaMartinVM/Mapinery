import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { usePlaces } from '../PlaceContext';
import { useTypes } from '../TypeContext';
import TypeCreateModal from '../TypeCreateModal';

export default function PlaceEditModal({ visible, place, onClose }) {
  const { updatePlace } = usePlaces();
  const { getAllTypes } = useTypes();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [priorityType, setPriorityType] = useState(null);
  const [showTypeCreateModal, setShowTypeCreateModal] = useState(false);

  useEffect(() => {
    if (place) {
      setName(place.name || '');
      setDescription(place.description || '');
      // Support both old single type and new types array
      const types = place.types || (place.type ? [place.type] : ['other']);
      setSelectedTypes(types);
      setPriorityType(place.priorityType || place.type || types[0] || null);
    } else {
      // Reset when place is null
      setName('');
      setDescription('');
      setSelectedTypes([]);
      setPriorityType(null);
    }
  }, [place]);

  const allTypes = getAllTypes();

  // Get the main type for header display
  const mainType = selectedTypes.length > 0 ? selectedTypes[0] : 'other';
  const mainTypeInfo = ((mainType && allTypes[mainType]) || allTypes.other || { color: '#95A5A6', icon: '📍', label: 'Other' });
  const safeMainTypeInfo = mainTypeInfo?.icon ? mainTypeInfo : { color: '#95A5A6', icon: '📍', label: 'Other' };

  const handleToggleType = (typeKey) => {
    setSelectedTypes(prev => {
      const currentTypes = prev || [];
      if (!currentTypes.includes(typeKey)) {
        // Adding a type
        const newTypes = [...currentTypes, typeKey];
        // Auto-assign priority to first type if none is set (matches ItineraryMenu logic)
        setPriorityType(prevPriority => {
          if (!prevPriority) {
            return typeKey;
          }
          return prevPriority;
        });
        return newTypes;
      } else {
        // Removing a type
        const newTypes = currentTypes.filter(t => t !== typeKey);
        // Clear priority if the removed type was the priority type, or set to first remaining type (matches ItineraryMenu logic)
        setPriorityType(prevPriority => {
          if (prevPriority === typeKey) {
            return newTypes.length > 0 ? newTypes[0] : null;
          }
          return prevPriority;
        });
        return newTypes;
      }
    });
  };

  const handleSetPriorityType = (typeKey) => {
    setPriorityType(typeKey);
  };

  const handleTypeCreated = (typeKey) => {
    // Add the newly created type to selected types
    setSelectedTypes(prev => {
      if (!prev.includes(typeKey)) {
        return [...prev, typeKey];
      }
      return prev;
    });
  };

  const handleSave = () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter a place name');
      return;
    }
    if (selectedTypes.length === 0) {
      return; // Button is disabled, but just in case
    }
    if (!priorityType || !selectedTypes.includes(priorityType)) {
      // Auto-assign priority to first type if invalid
      const finalPriorityType = selectedTypes[0] || null;
      updatePlace(place.id, {
        name: name.trim(),
        description: description.trim(),
        types: selectedTypes,
        priorityType: finalPriorityType,
        // Keep old type for backward compatibility
        type: finalPriorityType,
      });
    } else {
      updatePlace(place.id, {
        name: name.trim(),
        description: description.trim(),
        types: selectedTypes,
        priorityType: priorityType,
        // Keep old type for backward compatibility
        type: priorityType,
      });
    }
    onClose();
  };

  if (!place) return null;

  return (
    <>
      <Modal
        visible={visible}
        animationType="slide"
        transparent={true}
        onRequestClose={onClose}
      >
        <View style={styles.overlay}>
          <View style={styles.container}>
            <View style={styles.handle} />
            <View style={styles.header}>
              <View style={[styles.typeBadge, { backgroundColor: safeMainTypeInfo.color }]}>
                <Text style={styles.typeIcon}>{safeMainTypeInfo.icon}</Text>
              </View>
              <View style={styles.headerContent}>
                <TextInput
                  style={styles.titleInput}
                  value={name}
                  onChangeText={setName}
                  placeholder="Enter place name"
                  placeholderTextColor="#AAA"
                />
                <Text style={styles.typeLabel}>{safeMainTypeInfo.label}</Text>
              </View>
              <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.content}
              contentContainerStyle={styles.contentContainer}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Types (select multiple, hold to set priority)</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.typeContainer}
                >
                  {Object.entries(allTypes).map(([typeKey, typeInfo]) => {
                    if (!typeInfo) return null;
                    const isSelected = selectedTypes.includes(typeKey);
                    const isPriority = priorityType === typeKey;
                    return (
                      <TouchableOpacity
                        key={typeKey}
                        style={[
                          styles.typeOption,
                          isSelected && typeInfo.color && { backgroundColor: typeInfo.color, opacity: 0.8 },
                          isPriority && styles.priorityType,
                        ]}
                        onPress={() => handleToggleType(typeKey)}
                        onLongPress={() => {
                          if (isSelected) {
                            handleSetPriorityType(typeKey);
                          }
                        }}
                      >
                        <Text style={styles.typeOptionIcon}>{typeInfo.icon || '📍'}</Text>
                        <Text style={styles.typeOptionText}>{typeInfo.label || typeKey}</Text>
                        {isPriority && isSelected && <Text style={styles.priorityBadge}>★</Text>}
                      </TouchableOpacity>
                    );
                  })}
                  <TouchableOpacity
                    style={styles.addTypeButton}
                    onPress={() => setShowTypeCreateModal(true)}
                  >
                    <Text style={styles.addTypeButtonText}>+ New Type</Text>
                  </TouchableOpacity>
                </ScrollView>
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Your Notes</Text>
                <TextInput
                  style={styles.textArea}
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Add notes about this place (optional)"
                  placeholderTextColor="#666"
                  multiline
                  numberOfLines={6}
                />
              </View>

              <View style={styles.actionButtons}>
                <TouchableOpacity
                  style={[styles.actionButton, styles.cancelButton]}
                  onPress={onClose}
                >
                  <Text style={styles.actionButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    selectedTypes.length === 0 ? styles.saveButtonDisabled : styles.saveButton
                  ]}
                  onPress={handleSave}
                  disabled={selectedTypes.length === 0}
                >
                  <Text style={[
                    styles.actionButtonText,
                    selectedTypes.length === 0 && styles.actionButtonTextDisabled
                  ]}>Save</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
      <TypeCreateModal
        visible={showTypeCreateModal}
        onClose={() => setShowTypeCreateModal(false)}
        onTypeCreated={handleTypeCreated}
      />
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: '#1E1E1E',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: '90%',
    minHeight: '50%',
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
  titleInput: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFF',
    flexShrink: 1,
    padding: 0,
  },
  typeLabel: {
    fontSize: 14,
    color: '#AAA',
    marginTop: 2,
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
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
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
  priorityType: {
    borderWidth: 2,
    borderColor: '#FFD700',
  },
  priorityBadge: {
    fontSize: 12,
    color: '#FFD700',
    marginLeft: 4,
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
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
    justifyContent: 'center',
    width: '100%',
  },
  actionButton: {
    flex: 1,
    maxWidth: 120,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: '#2C2C2C',
  },
  saveButton: {
    backgroundColor: '#007AFF',
  },
  saveButtonDisabled: {
    backgroundColor: '#555',
    opacity: 0.5,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
  actionButtonTextDisabled: {
    color: '#999',
  },
});
