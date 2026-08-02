import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Linking, TextInput } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { showAlert } from '../../utils/dialog';
import { usePlaces } from '../PlaceContext';
import { useItineraries } from '../ItineraryContext';
import { useTypes } from '../TypeContext';
import { hexToRgba } from '../../constants/theme';
import TypeListModal from '../TypeListModal';
import TypeCreateModal from '../TypeCreateModal';
import Button from '../Button';
import DraggableScrollView from '../DraggableScrollView';
import LinkedText from '../LinkedText';
import PlaceLinksEditor from '../PlaceLinksEditor';
import PlaceLinksDisplay from '../PlaceLinksDisplay';
import GooglePlaceInfo from '../GooglePlaceInfo';
import { getPlaceDetails } from '../../utils/placesApi';
import { useTheme, useThemedStyles } from '../ThemeContext';
import EmojiGlyph from '../EmojiGlyph';
import createStyles from './styles';

export default function PlaceDetail({ place, onClose }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { deletePlace, places, updatePlace } = usePlaces();
  const { itineraries, getRole } = useItineraries();
  const { getTypesForItinerary } = useTypes();
  const [isEditMode, setIsEditMode] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [priorityType, setPriorityType] = useState(null);
  const [links, setLinks] = useState([]);
  const [showTypeListModal, setShowTypeListModal] = useState(false);
  const [requestItinerary, setRequestItinerary] = useState(null);
  const [liveGoogleInfo, setLiveGoogleInfo] = useState(null);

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

  // Showing a different place always starts in view mode; without this,
  // switching places mid-edit would keep the old place's form values.
  useEffect(() => {
    setIsEditMode(false);
  }, [place?.id]);

  if (!place) return null;

  const currentPlace = places.find(p => p.id === place.id) || place;
  // Types are locked to whichever itinerary this place lives in.
  const allTypes = getTypesForItinerary(currentPlace.itineraryId);

  // Guests on a shared itinerary may only toggle visited state
  const placeItinerary = itineraries.find(
    (it) => it.id === currentPlace.itineraryId
  );
  const placeItineraryRole = getRole(placeItinerary);
  const isGuest = placeItineraryRole === 'guest';

  const placeTypes = currentPlace.types || (currentPlace.type ? [currentPlace.type] : ['other']);
  const currentPriorityType = currentPlace.priorityType || currentPlace.type || placeTypes[0] || 'other';
  const placeType = (currentPriorityType && allTypes[currentPriorityType]) || allTypes.other || { color: '#95A5A6', icon: '📍', label: 'Other' };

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
    // Fill the form before flipping the mode so the edit view never
    // renders a frame with empty/stale values.
    setName(currentPlace.name || '');
    setDescription(currentPlace.description || '');
    setSelectedTypes(currentPlace.types || (currentPlace.type ? [currentPlace.type] : ['other']));
    setPriorityType(currentPlace.priorityType || currentPlace.type || placeTypes[0] || 'other');
    setLinks(currentPlace.links || []);
    setIsEditMode(true);
  };

  const handleCancel = () => {
    setIsEditMode(false);
  };

  const handleSave = () => {
    if (!name.trim()) {
      showAlert('Error', 'Please enter a place name');
      return;
    }
    if (selectedTypes.length === 0) {
      return;
    }
    const finalLinks = links
      .filter((link) => link.url && link.url.trim())
      .map((link) => ({...link, label: link.label.trim(), url: link.url.trim()}));
    if (!priorityType || !selectedTypes.includes(priorityType)) {
      const finalPriorityType = selectedTypes[0] || null;
      updatePlace(currentPlace.id, {
        name: name.trim(),
        description: description.trim(),
        types: selectedTypes,
        priorityType: finalPriorityType,
        type: finalPriorityType,
        links: finalLinks,
      });
    } else {
      updatePlace(currentPlace.id, {
        name: name.trim(),
        description: description.trim(),
        types: selectedTypes,
        priorityType: priorityType,
        type: priorityType,
        links: finalLinks,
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

  return (
    <>
      <View style={styles.container}>
        <View style={styles.header}>
          <View
            style={[
              styles.typeBadge,
              currentPlace.visited
                ? {
                    backgroundColor: colors.visitedSoftBg,
                    borderColor: colors.visitedSoftBorder,
                  }
                : {
                    backgroundColor: hexToRgba(displayTypeInfo?.color || '#95A5A6', 0.16),
                    borderColor: hexToRgba(displayTypeInfo?.color || '#95A5A6', 0.55),
                  },
            ]}
          >
            <EmojiGlyph
              emoji={displayTypeInfo?.icon || '📍'}
              size={26}
              textStyle={[styles.typeIcon, currentPlace.visited && styles.typeIconVisited]}
            />
          </View>
          <View style={styles.headerContent}>
            <View style={styles.titleRow}>
              <Text
                style={styles.title}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {isEditMode ? (name || 'Unnamed Place') : (currentPlace.name || 'Unnamed Place')}
              </Text>
              {!isGuest && !isEditMode && (
                <TouchableOpacity
                  onPress={handleEdit}
                  hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
                >
                  <Feather name="edit-2" size={14} color={colors.textSecondary} style={styles.titleEditIcon} />
                </TouchableOpacity>
              )}
            </View>
            <Text style={styles.typeLabel}>
              {displayTypeInfo?.label || 'Other'}{currentPlace.visited ? '  ·  ✓ Visited' : ''}
            </Text>
          </View>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Feather name="x" size={16} color={colors.textSecondary} />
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
                  <Text style={styles.sectionTitle}>Name</Text>
                  <TextInput
                    style={styles.input}
                    value={name}
                    onChangeText={setName}
                    placeholder="Enter place name"
                    placeholderTextColor={colors.textMuted}
                  />
                </View>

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
                            typeInfo.color && { borderColor: typeInfo.color },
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
                          <EmojiGlyph
                            emoji={typeInfo.icon || '📍'}
                            size={16}
                            textStyle={styles.typeOptionIcon}
                            imageStyle={styles.typeOptionIconImage}
                          />
                          <Text style={styles.typeOptionText}>{typeInfo.label || typeKey}</Text>
                          {isPriority && isSelected && <Text style={styles.priorityBadge}>★</Text>}
                        </TouchableOpacity>
                      );
                    })}
                    {placeItineraryRole === 'owner' && (
                      <TouchableOpacity
                        style={styles.manageTypeButton}
                        onPress={() => setShowTypeListModal(true)}
                      >
                        <Feather name="settings" size={14} color={colors.textSecondary} />
                      </TouchableOpacity>
                    )}
                    {placeItineraryRole === 'editor' && (
                      <TouchableOpacity
                        style={styles.manageTypeButton}
                        onPress={() => setRequestItinerary(placeItinerary)}
                      >
                        <Feather name="send" size={13} color={colors.textSecondary} />
                      </TouchableOpacity>
                    )}
                  </DraggableScrollView>
                </View>

                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Your Notes</Text>
                  <TextInput
                    style={styles.textArea}
                    value={description}
                    onChangeText={setDescription}
                    placeholder="Add notes about this place (optional)"
                    placeholderTextColor={colors.textMuted}
                    multiline
                    numberOfLines={6}
                  />
                </View>

                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Links</Text>
                  <PlaceLinksEditor links={links} onChange={setLinks} />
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
                          <EmojiGlyph
                            emoji={typeInfo?.icon || '📍'}
                            size={16}
                            textStyle={styles.typeOptionIcon}
                            imageStyle={styles.typeOptionIconImage}
                          />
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

                {currentPlace.links?.length > 0 && (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Links</Text>
                    <PlaceLinksDisplay links={currentPlace.links} />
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
                          showAlert('Error', 'Could not open Google Maps');
                        });
                      });
                    }}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.tonalButtonText, styles.tonalAccentText]}>➤ Maps</Text>
                  </TouchableOpacity>
                )}
                {!isGuest && (
                  <TouchableOpacity
                    style={[styles.tonalButton, styles.tonalDanger]}
                    onPress={handleDelete}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.tonalButtonText, styles.tonalDangerText]}>
                      <Feather name="trash-2" size={13} color={colors.danger} /> Delete
                    </Text>
                  </TouchableOpacity>
                )}
              </>
            )}
          </View>
        </View>
      </View>
      <TypeListModal
        visible={showTypeListModal}
        onClose={() => setShowTypeListModal(false)}
        defaultItineraryId={currentPlace.itineraryId}
      />

      <TypeCreateModal
        visible={!!requestItinerary}
        onClose={() => setRequestItinerary(null)}
        requestForItinerary={requestItinerary}
      />
    </>
  );
}
