import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Linking, Alert, TextInput } from 'react-native';
import { usePlaces } from '../PlaceContext';
import { useTypes } from '../TypeContext';
import { hexToRgba } from '../../constants/theme';
import TypeCreateModal from '../TypeCreateModal';
import Button from '../Button';
import DraggableScrollView from '../DraggableScrollView';
import LinkedText from '../LinkedText';
import GooglePlaceInfo from '../GooglePlaceInfo';
import { getPlaceDetails } from '../../utils/placesApi';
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
  const [liveGoogleInfo, setLiveGoogleInfo] = useState(null);

  const allTypes = getAllTypes();

  const googlePlaceId = place?.googlePlaceId;

  // Load Google details when the place window opens (cached per session)
  useEffect(() => {
    let cancelled = false;
    setLiveGoogleInfo(null);
    if (googlePlaceId) {
      getPlaceDetails(googlePlaceId).then((details) => {
        if (!cancelled && details) {
          setLiveGoogleInfo(details);
        }
      });
    }
    return () => {
      cancelled = true;
    };
  }, [googlePlaceId]);

  if (!place) return null;

  const currentPlace = places.find(p => p.id === place.id) || place;

  const placeTypes = currentPlace.types || (currentPlace.type ? [currentPlace.type] : ['other']);
  const currentPriorityType = currentPlace.priorityType || currentPlace.type || placeTypes[0] || 'other';
  const placeType = (currentPriorityType && allTypes[currentPriorityType]) || allTypes.other || { color: '#95A5A6', icon: '📍', label: 'Other' };

  useEffect(() => {
    if (isEditMode) {
      setName(currentPlace.name || '');
      setDescription(currentPlace.description || '');
      setSelectedTypes(currentPlace.types || (currentPlace.type ? [currentPlace.type] : ['other']));
      setPriorityType(currentPlace.priorityType || currentPlace.type || placeTypes[0] || 'other');
    }
  }, [isEditMode, currentPlace]);

  const displayPriorityType = isEditMode ? (priorityType || selectedTypes[0] || 'other') : currentPriorityType;
  const displayTypeInfo = (displayPriorityType && allTypes[displayPriorityType]) || allTypes.other || { color: '#95A5A6', icon: '📍', label: 'Other' };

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
      return;
    }
    if (!priorityType || !selectedTypes.includes(priorityType)) {
      const finalPriorityType = selectedTypes[0] || null;
      updatePlace(currentPlace.id, {
        name: name.trim(),
        description: description.trim(),
        types: selectedTypes,
        priorityType: finalPriorityType,
        type: finalPriorityType,
      });
    } else {
      updatePlace(currentPlace.id, {
        name: name.trim(),
        description: description.trim(),
        types: selectedTypes,
        priorityType: priorityType,
        type: priorityType,
      });
    }
    setIsEditMode(false);
  };

  const handleToggleType = (typeKey) => {
    setSelectedTypes(prev => {
      const currentTypes = prev || [];
      if (!currentTypes.includes(typeKey)) {
        const newTypes = [...currentTypes, typeKey];
        setPriorityType(prevPriority => {
          if (!prevPriority) {
            return typeKey;
          }
          return prevPriority;
        });
        return newTypes;
      } else {
        const newTypes = currentTypes.filter(t => t !== typeKey);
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
        <View style={styles.header}>
          <TouchableOpacity
            style={[
              styles.typeBadge,
              currentPlace.visited
                ? {
                    backgroundColor: 'rgba(139, 147, 168, 0.12)',
                    borderColor: 'rgba(139, 147, 168, 0.35)',
                  }
                : {
                    backgroundColor: hexToRgba(displayTypeInfo?.color || '#95A5A6', 0.16),
                    borderColor: hexToRgba(displayTypeInfo?.color || '#95A5A6', 0.55),
                  },
            ]}
            onPress={handleEdit}
            disabled={isEditMode}
            activeOpacity={0.7}
          >
            <Text style={[styles.typeIcon, currentPlace.visited && styles.typeIconVisited]}>{displayTypeInfo?.icon || '📍'}</Text>
          </TouchableOpacity>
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
              <View style={styles.titleRow}>
                <Text
                  style={styles.title}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {currentPlace.name || 'Unnamed Place'}
                </Text>
                <TouchableOpacity
                  onPress={handleEdit}
                  hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
                >
                  <Text style={styles.titleEditIcon}>✎</Text>
                </TouchableOpacity>
              </View>
            )}
            <Text style={styles.typeLabel}>
              {displayTypeInfo?.label || 'Other'}{currentPlace.visited ? '  ·  ✓ Visited' : ''}
            </Text>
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
                  <DraggableScrollView contentContainerStyle={styles.typeContainer}>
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
                  </DraggableScrollView>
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
                {liveGoogleInfo && <GooglePlaceInfo place={liveGoogleInfo} />}

                {placeTypes.length > 1 && (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Types</Text>
                    <DraggableScrollView contentContainerStyle={styles.typeContainer}>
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
                    </DraggableScrollView>
                  </View>
                )}

                {currentPlace.description ? (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Your Notes</Text>
                    <LinkedText style={styles.description}>{currentPlace.description}</LinkedText>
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
                <Button
                  label="Cancel"
                  variant="neutral"
                  onPress={handleCancel}
                  style={styles.actionButton}
                />
                <Button
                  label="Save"
                  variant="primary"
                  onPress={handleSave}
                  disabled={selectedTypes.length === 0}
                  style={styles.actionButton}
                />
              </>
            ) : (
              <>
                <TouchableOpacity
                  style={[styles.tonalButton, currentPlace.visited ? styles.tonalSuccess : styles.tonalNeutral]}
                  onPress={() => updatePlace(currentPlace.id, { visited: !currentPlace.visited })}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.tonalButtonText, currentPlace.visited ? styles.tonalSuccessText : styles.tonalNeutralText]}>
                    ✓ Visited
                  </Text>
                </TouchableOpacity>
                {currentPlace.googlePlaceId && (
                  <TouchableOpacity
                    style={[styles.tonalButton, styles.tonalAccent]}
                    onPress={() => {
                      const url = `https://www.google.com/maps/search/?api=1&query=${currentPlace.latitude},${currentPlace.longitude}&query_place_id=${currentPlace.googlePlaceId}`;
                      Linking.openURL(url).catch(() => {
                        const fallbackUrl = `https://www.google.com/maps/search/?api=1&query=${currentPlace.latitude},${currentPlace.longitude}`;
                        Linking.openURL(fallbackUrl).catch(err => {
                          Alert.alert('Error', 'Could not open Google Maps');
                        });
                      });
                    }}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.tonalButtonText, styles.tonalAccentText]}>➤ Maps</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={[styles.tonalButton, styles.tonalDanger]}
                  onPress={handleDelete}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.tonalButtonText, styles.tonalDangerText]}>✕ Delete</Text>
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
