import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
} from 'react-native';
import { usePlaces } from '../PlaceContext';
import { useItineraries } from '../ItineraryContext';
import { useTypes } from '../TypeContext';
import TypeCreateModal from '../TypeCreateModal';
import styles from './styles';

export default function GooglePlaceAdder({ googlePlace, onClose, onAdd }) {
  const [showTypeCreateModal, setShowTypeCreateModal] = useState(false);
  const [formData, setFormData] = useState({
    description: '',
    types: [],
    priorityType: null,
  });
  const { addPlace } = usePlaces();
  const { currentItineraryId } = useItineraries();
  const { getAllTypes } = useTypes();
  const allTypes = getAllTypes();


  const handleToggleType = (typeKey) => {
    setFormData(prev => {
      const currentTypes = prev.types || [];
      if (!currentTypes.includes(typeKey)) {
        // Adding a type
        const newTypes = [...currentTypes, typeKey];
        // Auto-assign priority to first type if none is set
        const newPriorityType = !prev.priorityType ? typeKey : prev.priorityType;
        return { ...prev, types: newTypes, priorityType: newPriorityType };
      } else {
        // Removing a type
        const newTypes = currentTypes.filter(t => t !== typeKey);
        // Clear priority if the removed type was the priority type, or set to first remaining type
        const newPriorityType = prev.priorityType === typeKey ? (newTypes[0] || null) : prev.priorityType;
        return { ...prev, types: newTypes, priorityType: newPriorityType };
      }
    });
  };

  const handleSetPriorityType = (typeKey) => {
    setFormData(prev => ({ ...prev, priorityType: typeKey }));
  };

  const handleAddPlace = () => {
    if (!googlePlace) return;

    if (!formData.types || formData.types.length === 0) {
      return; // Button is disabled, but just in case
    }

    const newPlace = {
      name: googlePlace.name || 'Unnamed Place',
      description: formData.description.trim(),
      latitude: googlePlace.geometry?.location?.lat || 0,
      longitude: googlePlace.geometry?.location?.lng || 0,
      types: formData.types,
      priorityType: formData.priorityType || formData.types[0],
      type: formData.priorityType || formData.types[0], // For backward compatibility
      googlePlaceId: googlePlace.place_id,
      googlePlaceData: {
        address: googlePlace.formatted_address,
        rating: googlePlace.rating,
        phone: googlePlace.formatted_phone_number,
        website: googlePlace.website,
        types: googlePlace.types,
      },
    };

    addPlace(newPlace, currentItineraryId).then((addedPlace) => {
      if (addedPlace && onAdd) {
        onAdd(addedPlace);
      }
      if (onClose) {
        onClose();
      }
    }).catch((error) => {
      console.error('Error adding place:', error);
      Alert.alert('Error', 'Failed to add place. Please try again.');
    });
  };

  if (!googlePlace) return null;

  return (
    <>
      <View style={styles.container}>
        <View style={styles.handle} />
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <Text style={styles.title}>Add to Itinerary</Text>
            {googlePlace.name && (
              <Text style={styles.subtitle}>{googlePlace.name}</Text>
            )}
          </View>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.contentWrapper}>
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
                {Object.entries(allTypes).map(([type, typeInfo]) => {
                  if (!typeInfo) return null;
                  const isSelected = formData.types && formData.types.includes(type);
                  const isPriority = formData.priorityType === type;
                  return (
                    <TouchableOpacity
                      key={type}
                      style={[
                        styles.typeOption,
                        isSelected && typeInfo.color && { backgroundColor: typeInfo.color, opacity: 0.8 },
                        isPriority && styles.priorityType,
                      ]}
                      onPress={() => handleToggleType(type)}
                      onLongPress={() => {
                        if (isSelected) {
                          handleSetPriorityType(type);
                        }
                      }}
                    >
                      <Text style={styles.typeOptionIcon}>{typeInfo?.icon || '📍'}</Text>
                      <Text style={styles.typeOptionText}>{typeInfo?.label || type}</Text>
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
              {formData.priorityType && formData.types.includes(formData.priorityType) && (
                <Text style={styles.priorityHint}>
                  Priority: {allTypes[formData.priorityType]?.label || formData.priorityType}
                </Text>
              )}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Your Notes / Description</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={formData.description}
                onChangeText={(text) => setFormData({ ...formData, description: text })}
                placeholder="Add your notes about this place (optional)"
                placeholderTextColor="#666"
                multiline
                numberOfLines={4}
              />
            </View>
          </ScrollView>
        </View>

        <View style={styles.stickyActionButtons}>
          <TouchableOpacity
            style={[styles.actionButton, styles.cancelButton]}
            onPress={onClose}
          >
            <Text style={styles.actionButtonTextLabel}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.actionButton,
              (!formData.types || formData.types.length === 0) ? styles.saveButtonDisabled : styles.saveButton
            ]}
            onPress={handleAddPlace}
            disabled={!formData.types || formData.types.length === 0}
            activeOpacity={(!formData.types || formData.types.length === 0) ? 1 : 0.7}
          >
            <Text style={[
              styles.actionButtonTextLabel,
              (!formData.types || formData.types.length === 0) && styles.actionButtonTextDisabled
            ]}>Add to Itinerary</Text>
          </TouchableOpacity>
        </View>
      </View>
      <TypeCreateModal
        visible={showTypeCreateModal}
        onClose={() => setShowTypeCreateModal(false)}
        onTypeCreated={(typeKey) => {
          // Auto-select the newly created type
          if (!formData.types.includes(typeKey)) {
            handleToggleType(typeKey);
          }
          setShowTypeCreateModal(false);
        }}
      />
    </>
  );
}
