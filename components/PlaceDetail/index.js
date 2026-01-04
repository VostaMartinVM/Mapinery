import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Linking, Alert, TextInput } from 'react-native';
import { usePlaces } from '../PlaceContext';
import { useTypes } from '../TypeContext';
import TypeCreateModal from '../TypeCreateModal';
import styles from './styles';

export default function PlaceDetail({ place, onClose }) {
  const { deletePlace, places, updatePlace } = usePlaces();
  const { getAllTypes } = useTypes();
  const [isEditMode, setIsEditMode] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [priorityType, setPriorityType] = useState(null);
  const [showTypeCreateModal, setShowTypeCreateModal] = useState(false);

  const allTypes = getAllTypes();

  if (!place) return null;

  // Get the latest place data from context to ensure updates are reflected
  const currentPlace = places.find(p => p.id === place.id) || place;

  // Support both old single type and new types array
  const placeTypes = currentPlace.types || (currentPlace.type ? [currentPlace.type] : ['other']);
  // Use priorityType if available, otherwise fall back to first type or old 'type' field
  const currentPriorityType = currentPlace.priorityType || currentPlace.type || placeTypes[0] || 'other';
  const placeType = (currentPriorityType && allTypes[currentPriorityType]) || allTypes.other || { color: '#95A5A6', icon: '📍', label: 'Other' };

  // Initialize edit form when entering edit mode
  useEffect(() => {
    if (isEditMode) {
      setName(currentPlace.name || '');
      setDescription(currentPlace.description || '');
      setSelectedTypes(currentPlace.types || (currentPlace.type ? [currentPlace.type] : ['other']));
      setPriorityType(currentPlace.priorityType || currentPlace.type || placeTypes[0] || 'other');
    }
  }, [isEditMode, currentPlace]);

  // Get the priority type for header display
  const displayPriorityType = isEditMode ? (priorityType || selectedTypes[0] || 'other') : currentPriorityType;
  const displayTypeInfo = (displayPriorityType && allTypes[displayPriorityType]) || allTypes.other || { color: '#95A5A6', icon: '📍', label: 'Other' };

  // Format date for display
  const formatDate = (dateString) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return '';
    }
  };

  const handleDelete = () => {
    deletePlace(currentPlace.id);
    onClose();
  };

  const handleEdit = () => {
    setIsEditMode(true);
  };

  const handleCancel = () => {
    setIsEditMode(false);
    // Reset form
    setName(currentPlace.name || '');
    setDescription(currentPlace.description || '');
    setSelectedTypes(currentPlace.types || (currentPlace.type ? [currentPlace.type] : ['other']));
    setPriorityType(currentPlace.priorityType || currentPlace.type || placeTypes[0] || 'other');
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
      updatePlace(currentPlace.id, {
        name: name.trim(),
        description: description.trim(),
        types: selectedTypes,
        priorityType: finalPriorityType,
        // Keep old type for backward compatibility
        type: finalPriorityType,
      });
    } else {
      updatePlace(currentPlace.id, {
        name: name.trim(),
        description: description.trim(),
        types: selectedTypes,
        priorityType: priorityType,
        // Keep old type for backward compatibility
        type: priorityType,
      });
    }
    setIsEditMode(false);
  };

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

  return (
    <>
      <View style={styles.container}>
        <View style={styles.handle} />
        <View style={styles.header}>
          <View style={[styles.typeBadge, { backgroundColor: displayTypeInfo?.color || '#95A5A6' }]}>
            <Text style={styles.typeIcon}>{displayTypeInfo?.icon || '📍'}</Text>
          </View>
          <View style={styles.headerContent}>
            {isEditMode ? (
              <TextInput
                style={styles.titleInput}
                value={name}
                onChangeText={setName}
                placeholder="Enter place name"
                placeholderTextColor="#AAA"
              />
            ) : (
              <Text 
                style={styles.title}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {currentPlace.name || 'Unnamed Place'}
              </Text>
            )}
            <Text style={styles.typeLabel}>{displayTypeInfo?.label || 'Other'}</Text>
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
            {isEditMode ? (
              <>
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
              </>
            ) : (
              <>
                {currentPlace.googlePlaceData && (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Google Place Info</Text>
                    {currentPlace.googlePlaceData.address && (
                      <Text style={styles.infoText}>📍 {currentPlace.googlePlaceData.address}</Text>
                    )}
                    {currentPlace.googlePlaceData.rating && (
                      <Text style={styles.infoText}>⭐ Rating: {currentPlace.googlePlaceData.rating}</Text>
                    )}
                    {currentPlace.googlePlaceData.phone && (
                      <Text style={styles.infoText}>📞 {currentPlace.googlePlaceData.phone}</Text>
                    )}
                    {currentPlace.googlePlaceData.website && (
                      <Text style={styles.infoText}>🌐 {currentPlace.googlePlaceData.website}</Text>
                    )}
                  </View>
                )}

                {placeTypes.length > 1 && (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Types</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.typeContainer}>
                    {placeTypes.map((typeKey) => {
                      const typeInfo = (typeKey && allTypes[typeKey]) || allTypes.other || { color: '#95A5A6', icon: '📍', label: 'Other' };
                      const isPriority = typeKey === currentPriorityType;
                      const typeColor = typeInfo?.color || '#95A5A6';
                      return (
                        <View key={typeKey} style={[styles.typeOption, { backgroundColor: typeColor + '40', borderColor: typeColor }, isPriority && styles.priorityType]}>
                          <Text style={styles.typeOptionIcon}>{typeInfo?.icon || '📍'}</Text>
                          <Text style={styles.typeOptionText}>{typeInfo?.label || typeKey}</Text>
                          {isPriority && <Text style={styles.priorityBadge}>★</Text>}
                        </View>
                      );
                    })}
                    </ScrollView>
                  </View>
                )}

                {currentPlace.description ? (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Your Notes</Text>
                    <Text style={styles.description}>{currentPlace.description}</Text>
                  </View>
                ) : (
                  <View style={styles.section}>
                    <Text style={styles.noDescription}>No notes added yet</Text>
                  </View>
                )}

                {currentPlace.createdAt && (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Added</Text>
                    <Text style={styles.infoText}>📅 {formatDate(currentPlace.createdAt)}</Text>
                  </View>
                )}
              </>
            )}
          </ScrollView>
          
          <View style={styles.stickyActionButtons}>
            {isEditMode ? (
              <>
                <TouchableOpacity
                  style={[styles.actionButton, styles.cancelButton]}
                  onPress={handleCancel}
                >
                  <Text style={styles.actionButtonTextLabel}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    selectedTypes.length === 0 ? styles.saveButtonDisabled : styles.saveButton
                  ]}
                  onPress={handleSave}
                  disabled={selectedTypes.length === 0}
                  activeOpacity={selectedTypes.length === 0 ? 1 : 0.7}
                >
                  <Text style={[
                    styles.actionButtonTextLabel,
                    selectedTypes.length === 0 && styles.actionButtonTextDisabled
                  ]}>Save</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <TouchableOpacity style={[styles.actionButton, styles.editButton]} onPress={handleEdit}>
                  <Text style={styles.actionButtonText}>✏️</Text>
                </TouchableOpacity>
                {currentPlace.googlePlaceId && (
                  <TouchableOpacity 
                    style={[styles.actionButton, styles.googleMapsButton]} 
                    onPress={() => {
                      const url = `https://www.google.com/maps/search/?api=1&query=${currentPlace.latitude},${currentPlace.longitude}&query_place_id=${currentPlace.googlePlaceId}`;
                      Linking.openURL(url).catch(() => {
                        // Fallback if place_id doesn't work
                        const fallbackUrl = `https://www.google.com/maps/search/?api=1&query=${currentPlace.latitude},${currentPlace.longitude}`;
                        Linking.openURL(fallbackUrl).catch(err => {
                          Alert.alert('Error', 'Could not open Google Maps');
                        });
                      });
                    }}
                  >
                    <Text style={styles.actionButtonText}>🗺️</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity style={[styles.actionButton, styles.deleteButton]} onPress={handleDelete}>
                  <Text style={styles.actionButtonText}>🗑️</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </View>
      <TypeCreateModal
        visible={showTypeCreateModal}
        onClose={() => setShowTypeCreateModal(false)}
        onTypeCreated={handleTypeCreated}
      />
    </>
  );
}
