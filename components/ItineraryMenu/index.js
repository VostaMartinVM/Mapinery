import React, {useState} from "react";
import {View, Text, FlatList, TouchableOpacity, Dimensions} from "react-native";
import {PanGestureHandler, State} from 'react-native-gesture-handler';
import {usePlaces} from "../PlaceContext";
import {useItineraries} from "../ItineraryContext";
import {useTypes} from "../TypeContext";
import {useFilter} from "../FilterContext";
import DraggableScrollView from "../DraggableScrollView";
import ItineraryEditModal from "../ItineraryEditModal";
import {hexToRgba} from "../../constants/theme";
import styles from "./styles";

const SCREEN_WIDTH = Dimensions.get('window').width;

const VISITED_OPTIONS = [
  {key: 'all', label: 'All'},
  {key: 'unvisited', label: 'Planned'},
  {key: 'visited', label: 'Visited'},
];

const FALLBACK_TYPE = {color: '#95A5A6', icon: '📍', label: 'Other'};

export default function ItineraryMenu({onPlaceSelect, onClose}) {
  const {places: allPlaces, updatePlace, deletePlace} = usePlaces();
  const {itineraries, currentItineraryId, setCurrentItinerary} = useItineraries();
  const {getAllTypes, toggleTypePinned} = useTypes();
  const {selectedFilter, setSelectedFilter, visitedFilter, setVisitedFilter} = useFilter();
  const allTypes = getAllTypes();
  const [showEditModal, setShowEditModal] = useState(false);

  const currentItinerary = itineraries.find(it => it.id === currentItineraryId);
  const currentIndex = itineraries.findIndex(it => it.id === currentItineraryId);

  // The Favorites list is virtual: it shows every starred place across all
  // itineraries; regular lists show their own places.
  const isFavoritesList = !!currentItinerary?.isFavorites;
  const places = allPlaces.filter(place =>
    isFavoritesList ? !!place.favorite : place.itineraryId === currentItineraryId
  );

  const typeFilteredPlaces =
    selectedFilter === "all"
      ? places
      : places.filter((place) => {
          const placeTypes = place.types || (place.type ? [place.type] : ['other']);
          return placeTypes.includes(selectedFilter);
        });

  const visitedCount = typeFilteredPlaces.filter(p => p.visited).length;
  const unvisitedCount = typeFilteredPlaces.length - visitedCount;

  // Pins are scoped per list: the Favorites list has its own pin state so a
  // place pinned in its home itinerary is not automatically pinned there too.
  const pinField = isFavoritesList ? 'favoritePinned' : 'pinned';

  // Display priority: pinned+favorite > pinned > favorite > rest
  const priorityScore = (place) =>
    (place[pinField] ? 2 : 0) + (place.favorite ? 1 : 0);

  const filteredPlaces = typeFilteredPlaces
    .filter((place) => {
      if (visitedFilter === 'all') return true;
      if (visitedFilter === 'visited') return !!place.visited;
      return !place.visited;
    })
    .sort((a, b) => priorityScore(b) - priorityScore(a));

  // Type chips: pinned types first, then by how many places in this list use them
  const typeCounts = {};
  places.forEach((place) => {
    const placeTypes = place.types || (place.type ? [place.type] : ['other']);
    placeTypes.forEach((t) => {
      typeCounts[t] = (typeCounts[t] || 0) + 1;
    });
  });
  const orderedTypes = Object.entries(allTypes)
    .filter(([, info]) => info)
    .sort(([keyA, infoA], [keyB, infoB]) => {
      const pinDiff = (infoB.pinned ? 1 : 0) - (infoA.pinned ? 1 : 0);
      if (pinDiff) return pinDiff;
      return (typeCounts[keyB] || 0) - (typeCounts[keyA] || 0);
    });

  const handleGestureStateChange = (event) => {
    if (event.nativeEvent.state === State.END || event.nativeEvent.state === State.CANCELLED) {
      const {translationX} = event.nativeEvent;
      const threshold = SCREEN_WIDTH * 0.25;

      if (Math.abs(translationX) > threshold) {
        if (translationX > 0 && currentIndex > 0) {
          setCurrentItinerary(itineraries[currentIndex - 1].id);
        } else if (translationX < 0 && currentIndex < itineraries.length - 1) {
          setCurrentItinerary(itineraries[currentIndex + 1].id);
        }
      }
    }
  };

  const handleToggleVisited = (place) => {
    updatePlace(place.id, {visited: !place.visited});
  };

  const handleToggleFavorite = (place) => {
    // A place homed in the Favorites itinerary exists nowhere else, so
    // unstarring it removes it entirely instead of leaving an orphan.
    if (
      place.favorite &&
      currentItinerary?.isFavorites &&
      place.itineraryId === currentItinerary.id
    ) {
      deletePlace(place.id);
      return;
    }
    updatePlace(place.id, {favorite: !place.favorite});
  };

  const renderPlaceItem = ({item}) => {
    const placeTypes = item.types || (item.type ? [item.type] : ['other']);
    const mainType = item.priorityType || placeTypes[0];
    const placeType = (mainType && allTypes[mainType]) || allTypes.other || FALLBACK_TYPE;
    const safePlaceType = placeType?.icon ? placeType : FALLBACK_TYPE;
    const isVisited = !!item.visited;
    // In Favorites, show which itinerary a starred place actually belongs to
    const sourceItinerary =
      isFavoritesList && item.itineraryId !== currentItineraryId
        ? itineraries.find((it) => it.id === item.itineraryId)
        : null;

    return (
      <TouchableOpacity
        style={styles.placeItem}
        onPress={() => onPlaceSelect?.(item)}
        activeOpacity={0.7}
      >
        <View
          style={[
            styles.placeTypeIndicator,
            isVisited
              ? {
                  backgroundColor: 'rgba(139, 147, 168, 0.12)',
                  borderColor: 'rgba(139, 147, 168, 0.35)',
                }
              : {
                  backgroundColor: hexToRgba(safePlaceType.color, 0.16),
                  borderColor: hexToRgba(safePlaceType.color, 0.55),
                },
          ]}
        >
          <Text style={[styles.placeTypeIcon, isVisited && styles.placeTypeIconVisited]}>
            {safePlaceType.icon}
          </Text>
        </View>
        <View style={styles.placeContent}>
          <Text style={[styles.placeName, isVisited && styles.placeNameVisited]}>
            {item.name || "Unnamed Place"}
          </Text>
          <Text style={styles.placeTypeLabel} numberOfLines={1}>
            {safePlaceType.label}
            {sourceItinerary ? `  ·  ${sourceItinerary.icon || ''} ${sourceItinerary.name}` : ''}
            {isVisited ? '  ·  Visited' : ''}
          </Text>
          {item.description ? (
            <Text style={styles.placeDescription} numberOfLines={1}>
              {item.description}
            </Text>
          ) : null}
        </View>
        <TouchableOpacity
          style={styles.rowToggle}
          onPress={() => handleToggleFavorite(item)}
          hitSlop={{top: 6, bottom: 6, left: 4, right: 4}}
        >
          <Text style={[styles.starIcon, item.favorite && styles.starIconActive]}>
            {item.favorite ? '★' : '☆'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.rowToggle}
          onPress={() => updatePlace(item.id, {[pinField]: !item[pinField]})}
          hitSlop={{top: 6, bottom: 6, left: 4, right: 4}}
        >
          <Text style={[styles.pinIcon, !item[pinField] && styles.pinIconInactive]}>
            📌
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.visitedToggle, isVisited && styles.visitedToggleActive]}
          onPress={() => handleToggleVisited(item)}
          hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
        >
          <Text style={[styles.visitedToggleCheck, isVisited && styles.visitedToggleCheckActive]}>
            ✓
          </Text>
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <PanGestureHandler
        onHandlerStateChange={handleGestureStateChange}
        activeOffsetX={[-10, 10]}
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.itineraryBadge}
            onPress={() => setShowEditModal(true)}
            activeOpacity={0.7}
          >
            <Text style={styles.itineraryIcon}>{currentItinerary?.icon || '📋'}</Text>
          </TouchableOpacity>
          <View style={styles.headerContent}>
            <View style={styles.headerTitleRow}>
              <Text style={styles.headerTitle} numberOfLines={1}>
                {currentItinerary?.name || 'Places to visit'}
              </Text>
              <TouchableOpacity
                onPress={() => setShowEditModal(true)}
                hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
              >
                <Text style={styles.headerEditIcon}>✎</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.headerSubtitle}>
              {unvisitedCount} planned{visitedCount > 0 ? ` · ${visitedCount} visited` : ''}
            </Text>
          </View>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
        </View>
      </PanGestureHandler>

      <View style={styles.filterContainer}>
        <DraggableScrollView
          contentContainerStyle={styles.filterContent}
          style={styles.filterScrollView}
        >
          <TouchableOpacity
            style={[
              styles.filterChip,
              selectedFilter === "all" && styles.filterChipActive,
            ]}
            onPress={() => setSelectedFilter("all")}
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
          {orderedTypes.map(([type, typeInfo]) => (
            <TouchableOpacity
              key={type}
              style={[
                styles.filterChip,
                selectedFilter === type && styles.filterChipActive,
                selectedFilter === type && typeInfo.color && {backgroundColor: typeInfo.color, borderColor: typeInfo.color},
              ]}
              onPress={() => setSelectedFilter(type)}
              onLongPress={() => toggleTypePinned(type)}
              delayLongPress={350}
            >
              {typeInfo.pinned && <Text style={styles.filterChipPin}>📌</Text>}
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
          ))}
        </DraggableScrollView>
      </View>

      {filteredPlaces.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>
            {visitedFilter === 'visited' ? '🏁' : '🗺️'}
          </Text>
          <Text style={styles.emptyText}>
            {visitedFilter === 'visited' ? 'No visited places yet' : 'No places yet'}
          </Text>
          <Text style={styles.emptySubtext}>
            {visitedFilter === 'visited'
              ? 'Check off places as you visit them'
              : selectedFilter === "all"
              ? "Add places from the map to your itinerary"
              : `No ${allTypes[selectedFilter]?.label?.toLowerCase() || ''} places found`}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredPlaces}
          renderItem={renderPlaceItem}
          keyExtractor={(item) => item.id}
          style={styles.list}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      <View style={styles.segmentFooter}>
        <View style={styles.segmentContainer}>
          {VISITED_OPTIONS.map((option) => {
            const isActive = visitedFilter === option.key;
            return (
              <TouchableOpacity
                key={option.key}
                style={[styles.segment, isActive && styles.segmentActive]}
                onPress={() => setVisitedFilter(option.key)}
              >
                <Text style={[styles.segmentText, isActive && styles.segmentTextActive]}>
                  {option.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <ItineraryEditModal
        visible={showEditModal}
        onClose={() => setShowEditModal(false)}
        itinerary={currentItinerary}
      />
    </View>
  );
}
