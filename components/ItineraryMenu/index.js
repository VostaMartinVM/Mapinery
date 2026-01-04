import React, {useState, useRef} from "react";
import {View, Text, FlatList, TouchableOpacity, ScrollView, Dimensions, Modal, TextInput, Alert} from "react-native";
import {PanGestureHandler, State} from 'react-native-gesture-handler';
import * as Location from "expo-location";
import {usePlaces} from "../PlaceContext";
import {useItineraries} from "../ItineraryContext";
import {useTypes} from "../TypeContext";
import {useFilter} from "../FilterContext";
import TypeCreateModal from "../TypeCreateModal";
import styles from "./styles";

const SCREEN_WIDTH = Dimensions.get('window').width;

export default function ItineraryMenu({onPlaceSelect, onClose, mapRegion}) {
  const {places: allPlaces, addPlace, deletePlace} = usePlaces();
  const {itineraries, currentItineraryId, setCurrentItinerary} = useItineraries();
  const {getAllTypes} = useTypes();
  const {selectedFilter, setSelectedFilter} = useFilter();
  const swipeStartX = useRef(0);
  const allTypes = getAllTypes();
  
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedPlaces, setSelectedPlaces] = useState(new Set());
  const [showAddModal, setShowAddModal] = useState(false);
  const [showTypeCreateModal, setShowTypeCreateModal] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    types: [],
    priorityType: null,
  });
  
  // Filter places for current itinerary - only show places that belong to this itinerary
  const places = allPlaces.filter(place => place.itineraryId === currentItineraryId);
  const currentItinerary = itineraries.find(it => it.id === currentItineraryId);
  const currentIndex = itineraries.findIndex(it => it.id === currentItineraryId);

  // Filter places by selected type - support both old single type and new types array
  const filteredPlaces =
    selectedFilter === "all"
      ? places
      : places.filter((place) => {
          const placeTypes = place.types || (place.type ? [place.type] : ['other']);
          return placeTypes.includes(selectedFilter);
        });

  const handleFilterPress = (type) => {
    setSelectedFilter(type);
  };

  const handleGestureEvent = (event) => {
    // Track swipe start
    const { translationX } = event.nativeEvent;
    if (Math.abs(translationX) < 10) {
      swipeStartX.current = translationX;
    }
  };

  const handleGestureStateChange = (event) => {
    if (event.nativeEvent.state === State.END || event.nativeEvent.state === State.CANCELLED) {
      const { translationX } = event.nativeEvent;
      const threshold = SCREEN_WIDTH * 0.25; // 25% of screen width
      
      if (Math.abs(translationX) > threshold) {
        if (translationX > 0 && currentIndex > 0) {
          // Swipe right - go to previous itinerary
          setCurrentItinerary(itineraries[currentIndex - 1].id);
        } else if (translationX < 0 && currentIndex < itineraries.length - 1) {
          // Swipe left - go to next itinerary
          setCurrentItinerary(itineraries[currentIndex + 1].id);
        }
      }
    }
  };

  const handleEditPress = () => {
    setIsEditMode(true);
    setSelectedPlaces(new Set());
  };

  const handleCancelEdit = () => {
    setIsEditMode(false);
    setSelectedPlaces(new Set());
  };

  const handlePlaceToggle = (placeId) => {
    if (!isEditMode) {
      // In normal mode, select the place
      const place = filteredPlaces.find(p => p.id === placeId);
      if (place && onPlaceSelect) {
        onPlaceSelect(place);
      }
      return;
    }

    // In edit mode, toggle selection
    const newSelected = new Set(selectedPlaces);
    if (newSelected.has(placeId)) {
      newSelected.delete(placeId);
    } else {
      newSelected.add(placeId);
    }
    setSelectedPlaces(newSelected);
  };

  const handleDeleteSelected = () => {
    if (selectedPlaces.size === 0) {
      Alert.alert('No Selection', 'Please select places to delete');
      return;
    }

    Alert.alert(
      'Delete Places',
      `Delete ${selectedPlaces.size} place(s)?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            selectedPlaces.forEach(placeId => {
              deletePlace(placeId);
            });
            setSelectedPlaces(new Set());
            setIsEditMode(false);
          },
        },
      ]
    );
  };

  const handleAddPlace = async () => {
    if (!formData.name.trim()) {
      Alert.alert('Error', 'Please enter a place name');
      return;
    }
    if (!formData.types || formData.types.length === 0) {
      Alert.alert('Error', 'Please select at least one type');
      return;
    }

    // Use current map center or get user location
    let latitude, longitude;
    if (mapRegion && mapRegion.latitude && mapRegion.longitude) {
      latitude = mapRegion.latitude;
      longitude = mapRegion.longitude;
    } else {
      try {
        const location = await Location.getCurrentPositionAsync({});
        latitude = location.coords.latitude;
        longitude = location.coords.longitude;
      } catch (error) {
        Alert.alert('Error', 'Unable to get location. Please center the map on the location and try again.');
        return;
      }
    }

    addPlace({
      name: formData.name.trim(),
      description: formData.description.trim(),
      types: formData.types,
      priorityType: formData.priorityType || formData.types[0],
      // Keep old type for backward compatibility
      type: formData.priorityType || formData.types[0],
      latitude,
      longitude,
    }, currentItineraryId);

    setFormData({ name: "", description: "", types: [], priorityType: null });
    setShowAddModal(false);
  };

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

  const renderPlaceItem = ({item}) => {
    // Support both old single type and new types array - use first type for display
    const placeTypes = item.types || (item.type ? [item.type] : ['other']);
    const mainType = placeTypes[0];
    const placeType = (mainType && allTypes[mainType]) || allTypes.other || { color: '#95A5A6', icon: '📍', label: 'Other' };
    const safePlaceType = placeType?.icon ? placeType : { color: '#95A5A6', icon: '📍', label: 'Other' };
    const isSelected = selectedPlaces.has(item.id);

    return (
      <TouchableOpacity
        style={[
          styles.placeItem,
          isEditMode && isSelected && styles.placeItemSelected,
        ]}
        onPress={() => handlePlaceToggle(item.id)}
        activeOpacity={0.7}
      >
        {isEditMode && (
          <View style={styles.selectionIndicator}>
            <Text style={styles.selectionCheckmark}>
              {isSelected ? '✓' : ''}
            </Text>
          </View>
        )}
        <View
          style={[
            styles.placeTypeIndicator,
            {backgroundColor: safePlaceType.color},
          ]}
        >
          <Text style={styles.placeTypeIcon}>{safePlaceType.icon}</Text>
        </View>
        <View style={styles.placeContent}>
          <Text style={styles.placeName}>{item.name || "Unnamed Place"}</Text>
          <Text style={styles.placeTypeLabel}>{safePlaceType.label}</Text>
          {item.description && (
            <Text
              style={styles.placeDescription}
              numberOfLines={1}
            >
              {item.description}
            </Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <>
      <View style={styles.container}>
        <View style={styles.handle} />
        <PanGestureHandler
          onGestureEvent={handleGestureEvent}
          onHandlerStateChange={handleGestureStateChange}
          activeOffsetX={[-10, 10]}
        >
          <View style={styles.header}>
            <View style={styles.itineraryBadge}>
              <Text style={styles.itineraryIcon}>{currentItinerary?.icon || '📋'}</Text>
            </View>
            <View style={styles.headerContent}>
              <Text style={styles.headerTitle}>{currentItinerary?.name || 'Places to visit'}</Text>
              <Text style={styles.headerSubtitle}>
                {filteredPlaces.length} places
              </Text>
            </View>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={onClose}
            >
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          </View>
        </PanGestureHandler>

        {/* Filter Bar */}
        <View style={styles.filterContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterContent}
            style={styles.filterScrollView}
          >
            <TouchableOpacity
              style={[
                styles.filterChip,
                selectedFilter === "all" && styles.filterChipActive,
              ]}
              onPress={() => handleFilterPress("all")}
            >
              <Text
                style={[
                  styles.filterChipText,
                  selectedFilter === "all" && styles.filterChipTextActive,
                ]}
              >
                All
              </Text>
            </TouchableOpacity>
            {Object.entries(allTypes).map(([type, typeInfo]) => {
              if (!typeInfo) return null;
              return (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.filterChip,
                    selectedFilter === type && styles.filterChipActive,
                    selectedFilter === type && typeInfo.color && {backgroundColor: typeInfo.color},
                  ]}
                  onPress={() => handleFilterPress(type)}
                >
                  <Text style={styles.filterChipIcon}>{typeInfo.icon || '📍'}</Text>
                  <Text
                    style={[
                      styles.filterChipText,
                      selectedFilter === type && styles.filterChipTextActive,
                    ]}
                  >
                    {typeInfo.label || type}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Places List */}
        {filteredPlaces.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No places yet</Text>
            <Text style={styles.emptySubtext}>
              {selectedFilter === "all"
                ? "Add places from the map to your itinerary"
                : `No ${allTypes[
                    selectedFilter
                  ]?.label.toLowerCase()} places found`}
            </Text>
          </View>
        ) : (
          <FlatList
            data={filteredPlaces}
            renderItem={renderPlaceItem}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>

      {/* Add Place Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add Place to Itinerary</Text>

            <Text style={styles.modalLabel}>Name *</Text>
            <TextInput
              style={styles.modalInput}
              value={formData.name}
              onChangeText={(text) => setFormData({...formData, name: text})}
              placeholder="Enter place name"
              placeholderTextColor="#666"
            />

            <Text style={styles.modalLabel}>Types (select multiple, hold to set priority)</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.modalTypeContainer}
            >
              {Object.entries(allTypes).map(([type, typeInfo]) => {
                if (!typeInfo) return null;
                const isSelected = formData.types.includes(type);
                const isPriority = formData.priorityType === type;
                return (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.modalTypeOption,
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
                    <Text style={styles.modalTypeIcon}>{typeInfo.icon || '📍'}</Text>
                    <Text style={styles.modalTypeText}>{typeInfo.label || type}</Text>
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
            {formData.priorityType && (
              <Text style={styles.priorityHint}>
                Priority: {allTypes[formData.priorityType]?.label || formData.priorityType}
              </Text>
            )}

            <Text style={styles.modalLabel}>Description</Text>
            <TextInput
              style={[styles.modalInput, styles.modalTextArea]}
              value={formData.description}
              onChangeText={(text) => setFormData({...formData, description: text})}
              placeholder="Add a description (optional)"
              placeholderTextColor="#666"
              multiline
              numberOfLines={4}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalCancelButton]}
                onPress={() => setShowAddModal(false)}
              >
                <Text style={styles.modalCancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalButton,
                  formData.types.length === 0 ? styles.modalSaveButtonDisabled : styles.modalSaveButton
                ]}
                onPress={handleAddPlace}
                disabled={formData.types.length === 0}
              >
                <Text style={[
                  styles.modalSaveButtonText,
                  formData.types.length === 0 && styles.modalSaveButtonTextDisabled
                ]}>Add Place</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
