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
  const [isAdding, setIsAdding] = useState(false);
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
        const newTypes = [...currentTypes, typeKey];
        const newPriorityType = !prev.priorityType ? typeKey : prev.priorityType;
        return { ...prev, types: newTypes, priorityType: newPriorityType };
      } else {
        const newTypes = currentTypes.filter(t => t !== typeKey);
        const newPriorityType = prev.priorityType === typeKey ? (newTypes[0] || null) : prev.priorityType;
        return { ...prev, types: newTypes, priorityType: newPriorityType };
      }
    });
  };

  const handleSetPriorityType = (typeKey) => {
    setFormData(prev => ({ ...prev, priorityType: typeKey }));
  };

  const handleAddPlace = async () => {
    if (!googlePlace || isAdding) return;

    if (!formData.types || formData.types.length === 0) {
      Alert.alert('Error', 'Please select at least one type for this place.');
      return;
    }

    if (!currentItineraryId) {
      Alert.alert('Error', 'Please select or create an itinerary first before adding places.');
      return;
    }

    // Validate coordinates
    const lat = googlePlace.geometry?.location?.lat;
    const lng = googlePlace.geometry?.location?.lng;
    if (!lat || !lng || lat === 0 || lng === 0) {
      Alert.alert('Error', 'Invalid location data. Please try selecting the place again.');
      return;
    }

    setIsAdding(true);

    const newPlace = {
      name: googlePlace.name || 'Unnamed Place',
      description: formData.description.trim(),
      latitude: lat,
      longitude: lng,
      types: formData.types,
      priorityType: formData.priorityType || formData.types[0],
      type: formData.priorityType || formData.types[0], // For backward compatibility
      googlePlaceId: googlePlace.place_id,
      googlePlaceData: {
        ...(googlePlace.formatted_address && { address: googlePlace.formatted_address }),
        ...(googlePlace.rating !== undefined && { rating: googlePlace.rating }),
        ...(googlePlace.formatted_phone_number && { phone: googlePlace.formatted_phone_number }),
        ...(googlePlace.website && { website: googlePlace.website }),
        ...(googlePlace.types && { types: googlePlace.types }),
      },
    };

    try {
      const addedPlace = await addPlace(newPlace, currentItineraryId);
      if (addedPlace && onAdd) {
        onAdd(addedPlace);
      }
      if (onClose) {
        onClose();
      }
    } catch (error) {
      console.error('Error adding place:', error);
      const errorMessage = error?.message || 'Failed to add place. Please try again.';
      Alert.alert('Error', errorMessage);
    } finally {
      setIsAdding(false);
    }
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
              (!formData.types || formData.types.length === 0 || isAdding || !currentItineraryId) 
                ? styles.saveButtonDisabled 
                : styles.saveButton
            ]}
            onPress={handleAddPlace}
            disabled={!formData.types || formData.types.length === 0 || isAdding || !currentItineraryId}
            activeOpacity={(!formData.types || formData.types.length === 0 || isAdding || !currentItineraryId) ? 1 : 0.7}
          >
            <Text style={[
              styles.actionButtonTextLabel,
              (!formData.types || formData.types.length === 0 || isAdding || !currentItineraryId) && styles.actionButtonTextDisabled
            ]}>
              {isAdding ? 'Adding...' : 'Add to Itinerary'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
      <TypeCreateModal
        visible={showTypeCreateModal}
        onClose={() => setShowTypeCreateModal(false)}
        onTypeCreated={(typeKey) => {
          if (!formData.types.includes(typeKey)) {
            handleToggleType(typeKey);
          }
          setShowTypeCreateModal(false);
        }}
      />
    </>
  );
}
