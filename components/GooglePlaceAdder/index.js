import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  Linking,
} from 'react-native';
import GooglePlaceInfo from '../GooglePlaceInfo';
import { usePlaces } from '../PlaceContext';
import { useItineraries } from '../ItineraryContext';
import { useTypes } from '../TypeContext';
import TypeCreateModal from '../TypeCreateModal';
import Button from '../Button';
import DraggableScrollView from '../DraggableScrollView';
import styles from './styles';

// "tourist_attraction" -> "Tourist Attraction"
const prettifyGoogleType = (type) =>
  (type || '')
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

export default function GooglePlaceAdder({ googlePlace, onClose, onAdd }) {
  const [showTypeCreateModal, setShowTypeCreateModal] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  // Info view first (like tapping a place in Google Maps); the add form
  // only opens after pressing "Add to Itinerary".
  const [isAddingMode, setIsAddingMode] = useState(false);
  const [formData, setFormData] = useState({
    name: googlePlace?.name || '',
    description: '',
    types: [],
    priorityType: null,
  });
  const { addPlace } = usePlaces();
  const { currentItineraryId, itineraries } = useItineraries();
  const { getAllTypes } = useTypes();
  const allTypes = getAllTypes();
  // Target itineraries for the new place; the current one is preselected
  const [selectedItineraryIds, setSelectedItineraryIds] = useState(
    () => new Set(currentItineraryId ? [currentItineraryId] : [])
  );

  // Reset the form when a different place is selected while the sheet is open
  useEffect(() => {
    setFormData({
      name: googlePlace?.name || '',
      description: '',
      types: [],
      priorityType: null,
    });
    setIsAddingMode(false);
    setSelectedItineraryIds(new Set(currentItineraryId ? [currentItineraryId] : []));
  }, [googlePlace?.place_id]);

  // Follow the current itinerary if it's switched while the sheet is open
  useEffect(() => {
    setSelectedItineraryIds(new Set(currentItineraryId ? [currentItineraryId] : []));
  }, [currentItineraryId]);

  const toggleItinerary = (id) => {
    setSelectedItineraryIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };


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

    if (selectedItineraryIds.size === 0) {
      Alert.alert('Error', 'Please select at least one itinerary to add this place to.');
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

    const basePlace = {
      name: formData.name.trim() || googlePlace.name || 'Unnamed Place',
      description: formData.description.trim(),
      latitude: lat,
      longitude: lng,
      types: formData.types,
      priorityType: formData.priorityType || formData.types[0],
      type: formData.priorityType || formData.types[0], // For backward compatibility
      // Only the place id is stored; Google details are fetched live when needed
      googlePlaceId: googlePlace.place_id,
    };

    try {
      // One place document per selected itinerary, each with a unique id
      const targets = itineraries.filter((it) => selectedItineraryIds.has(it.id));
      let firstAdded = null;
      for (const [index, target] of targets.entries()) {
        const added = await addPlace(
          {
            ...basePlace,
            id: `${Date.now()}-${index}`,
            // A place homed in Favorites is starred so the virtual list shows it
            ...(target.isFavorites && { favorite: true }),
          },
          target.id
        );
        if (!firstAdded) firstAdded = added;
      }
      if (firstAdded && onAdd) {
        onAdd(firstAdded);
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

  const openInGoogleMaps = () => {
    const lat = googlePlace.geometry?.location?.lat;
    const lng = googlePlace.geometry?.location?.lng;
    const url =
      googlePlace.google_maps_uri ||
      `https://www.google.com/maps/search/?api=1&query=${lat},${lng}&query_place_id=${googlePlace.place_id}`;
    Linking.openURL(url).catch(() => {});
  };

  if (!isAddingMode) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <Text style={styles.title} numberOfLines={1}>
              {googlePlace.name || 'Unnamed Place'}
            </Text>
            {googlePlace.types?.[0] && (
              <Text style={styles.subtitle}>
                {prettifyGoogleType(googlePlace.types[0])}
              </Text>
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
            <GooglePlaceInfo place={googlePlace} />
          </ScrollView>
        </View>

        <View style={styles.stickyActionButtons}>
          <TouchableOpacity
            style={[styles.tonalButton, styles.tonalAccent]}
            onPress={openInGoogleMaps}
            activeOpacity={0.7}
          >
            <Text style={[styles.tonalButtonText, styles.tonalAccentText]}>➤ Maps</Text>
          </TouchableOpacity>
          <Button
            label="＋ Add to Itinerary"
            variant="primary"
            onPress={() => setIsAddingMode(true)}
            style={styles.addAction}
          />
        </View>
      </View>
    );
  }

  return (
    <>
      <View style={styles.container}>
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
              <Text style={styles.sectionTitle}>Name</Text>
              <TextInput
                style={styles.input}
                value={formData.name}
                onChangeText={(text) => setFormData({ ...formData, name: text })}
                placeholder={googlePlace.name || 'Enter place name'}
                placeholderTextColor="#6E7791"
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Add to Itineraries</Text>
              <DraggableScrollView contentContainerStyle={styles.typeContainer}>
                {(() => {
                  const allSelected =
                    itineraries.length > 0 &&
                    itineraries.every((it) => selectedItineraryIds.has(it.id));
                  return (
                    <TouchableOpacity
                      style={[
                        styles.typeOption,
                        allSelected && styles.itineraryChipSelected,
                      ]}
                      onPress={() => {
                        // Toggling off "All" falls back to just the current itinerary
                        setSelectedItineraryIds(
                          allSelected
                            ? new Set(currentItineraryId ? [currentItineraryId] : [])
                            : new Set(itineraries.map((it) => it.id))
                        );
                      }}
                    >
                      <Text style={styles.typeOptionText}>All</Text>
                    </TouchableOpacity>
                  );
                })()}
                {itineraries.map((itinerary) => {
                  const isSelected = selectedItineraryIds.has(itinerary.id);
                  return (
                    <TouchableOpacity
                      key={itinerary.id}
                      style={[
                        styles.typeOption,
                        isSelected && styles.itineraryChipSelected,
                      ]}
                      onPress={() => toggleItinerary(itinerary.id)}
                    >
                      <Text style={styles.typeOptionIcon}>{itinerary.icon || '📋'}</Text>
                      <Text style={styles.typeOptionText}>{itinerary.name}</Text>
                    </TouchableOpacity>
                  );
                })}
              </DraggableScrollView>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Types (select multiple, hold to set priority)</Text>
              <DraggableScrollView contentContainerStyle={styles.typeContainer}>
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
              </DraggableScrollView>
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
          <Button
            label="Back"
            variant="neutral"
            onPress={() => setIsAddingMode(false)}
            style={styles.actionButton}
          />
          <Button
            label={isAdding ? 'Adding...' : 'Add to Itinerary'}
            variant="primary"
            onPress={handleAddPlace}
            disabled={!formData.types || formData.types.length === 0 || isAdding || selectedItineraryIds.size === 0}
            style={styles.actionButton}
          />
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
