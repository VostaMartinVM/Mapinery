import React, {useState} from "react";
import {View, Text, FlatList, TouchableOpacity, Dimensions} from "react-native";
import {PanGestureHandler, State} from 'react-native-gesture-handler';
import {Feather, MaterialCommunityIcons} from '@expo/vector-icons';
import {usePlaces} from "../PlaceContext";
import {useItineraries} from "../ItineraryContext";
import {useTypes} from "../TypeContext";
import {useFilter} from "../FilterContext";
import DraggableScrollView from "../DraggableScrollView";
import ItineraryEditModal from "../ItineraryEditModal";
import TypeCreateModal from "../TypeCreateModal";
import TypeListModal from "../TypeListModal";
import ItineraryListModal from "../ItineraryListModal";
import EmojiGlyph from "../EmojiGlyph";
import {hexToRgba} from "../../constants/theme";
import {useTheme, useThemedStyles} from "../ThemeContext";
import createStyles from "./styles";

const SCREEN_WIDTH = Dimensions.get('window').width;

const VISITED_OPTIONS = [
  {key: 'all', label: 'All'},
  {key: 'unvisited', label: 'Planned'},
  {key: 'visited', label: 'Visited'},
];

const FALLBACK_TYPE = {color: '#95A5A6', icon: '📍', label: 'Other'};

export default function ItineraryMenu({onPlaceSelect, onClose}) {
  const {places: allPlaces, updatePlace, deletePlace} = usePlaces();
  const {itineraries, currentItinerary, currentItineraryId, setCurrentItinerary, getRole} = useItineraries();
  const {getAllTypes, toggleTypePinned} = useTypes();
  const {selectedFilter, setSelectedFilter, visitedFilter, setVisitedFilter} = useFilter();
  const allTypes = getAllTypes();
  const {colors} = useTheme();
  const styles = useThemedStyles(createStyles);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showListModal, setShowListModal] = useState(false);
  const [showTypeCreateModal, setShowTypeCreateModal] = useState(false);
  const [showTypeListModal, setShowTypeListModal] = useState(false);

  const currentIndex = itineraries.findIndex(it => it.id === currentItineraryId);
  // Role on the current list: guests can only toggle visited state
  const role = getRole(currentItinerary);
  const isGuest = role === 'guest';
  const isShared = !!role && role !== 'owner';

  // Favorites and "All" are virtual lists: Favorites shows every starred
  // place, All shows everything; regular lists show their own places.
  const isFavoritesList = !!currentItinerary?.isFavorites;
  const isAllList = !!currentItinerary?.isAll;
  const places = allPlaces.filter(place =>
    isFavoritesList
      ? !!place.favorite
      : isAllList
      ? true
      : place.itineraryId === currentItineraryId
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
    // In the virtual lists, show which itinerary a place actually belongs to
    const sourceItinerary =
      (isFavoritesList || isAllList) && item.itineraryId !== currentItineraryId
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
                  backgroundColor: colors.visitedSoftBg,
                  borderColor: colors.visitedSoftBorder,
                }
              : {
                  backgroundColor: hexToRgba(safePlaceType.color, 0.16),
                  borderColor: hexToRgba(safePlaceType.color, 0.55),
                },
          ]}
        >
          <EmojiGlyph
            emoji={safePlaceType.icon}
            size={19}
            textStyle={[styles.placeTypeIcon, isVisited && styles.placeTypeIconVisited]}
          />
        </View>
        <View style={styles.placeContent}>
          <Text
            style={[styles.placeName, isVisited && styles.placeNameVisited]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {item.name || "Unnamed Place"}
          </Text>
          <Text style={styles.placeTypeLabel} numberOfLines={1}>
            {safePlaceType.label}
            {sourceItinerary ? (
              <>
                {"  ·  "}
                <EmojiGlyph emoji={sourceItinerary.icon} size={12} textStyle={styles.placeTypeLabel} />
                {` ${sourceItinerary.name}`}
              </>
            ) : ''}
            {isVisited ? '  ·  Visited' : ''}
          </Text>
          {item.description ? (
            <Text style={styles.placeDescription} numberOfLines={1}>
              {item.description}
            </Text>
          ) : null}
        </View>
        {!isGuest && (
          <View style={styles.actionColumn}>
            <TouchableOpacity
              style={styles.rowToggle}
              onPress={() => handleToggleFavorite(item)}
              hitSlop={{top: 4, bottom: 2, left: 6, right: 6}}
            >
              <Text style={[styles.starIcon, item.favorite && styles.starIconActive]}>
                {item.favorite ? '★' : '☆'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.rowToggle}
              onPress={() => updatePlace(item.id, {[pinField]: !item[pinField]})}
              hitSlop={{top: 2, bottom: 4, left: 6, right: 6}}
            >
              <MaterialCommunityIcons
                name="pin"
                size={20}
                color={colors.textSecondary}
                style={!item[pinField] && styles.pinIconInactive}
              />
            </TouchableOpacity>
          </View>
        )}
        <TouchableOpacity
          style={[styles.visitedToggle, isVisited && styles.visitedToggleActive]}
          onPress={() => handleToggleVisited(item)}
          hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
        >
          <Feather
            name="check"
            size={15}
            color={isVisited ? colors.textOnAccent : colors.textMuted}
          />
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
            style={[
              styles.itineraryBadge,
              currentItinerary?.color && {
                backgroundColor: hexToRgba(currentItinerary.color, 0.16),
                borderColor: hexToRgba(currentItinerary.color, 0.55),
              },
            ]}
            onPress={() => setShowListModal(true)}
            activeOpacity={0.7}
          >
            <EmojiGlyph emoji={currentItinerary?.icon || '📋'} size={26} textStyle={styles.itineraryIcon} />
          </TouchableOpacity>
          <View style={styles.headerContent}>
            <View style={styles.headerTitleRow}>
              <Text style={styles.headerTitle} numberOfLines={1}>
                {currentItinerary?.name || 'Places to visit'}
              </Text>
              {!isGuest && !isAllList && !isFavoritesList && (
                <TouchableOpacity
                  onPress={() => setShowEditModal(true)}
                  hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
                >
                  <Feather name="edit-2" size={14} color={colors.textSecondary} style={styles.headerEditIcon} />
                </TouchableOpacity>
              )}
            </View>
            <Text style={styles.headerSubtitle}>
              {unvisitedCount} planned{visitedCount > 0 ? ` · ${visitedCount} visited` : ''}
              {isShared ? `  ·  Shared (${isGuest ? 'guest' : 'editor'})` : ''}
            </Text>
          </View>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Feather name="x" size={16} color={colors.textSecondary} />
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
                typeInfo.color && {borderColor: typeInfo.color},
                selectedFilter === type && styles.filterChipActive,
                selectedFilter === type && typeInfo.color && {backgroundColor: typeInfo.color, borderColor: typeInfo.color},
              ]}
              onPress={() => setSelectedFilter(type)}
              onLongPress={() => toggleTypePinned(type)}
              delayLongPress={350}
            >
              {typeInfo.pinned && (
                <MaterialCommunityIcons
                  name="pin"
                  size={11}
                  color={selectedFilter === type ? colors.textOnAccent : colors.textSecondary}
                  style={styles.filterChipPin}
                />
              )}
              <EmojiGlyph
                emoji={typeInfo.icon || '📍'}
                size={14}
                textStyle={styles.filterChipIcon}
                imageStyle={styles.filterChipIconImage}
              />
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
          <TouchableOpacity
            style={styles.filterChip}
            onPress={() => setShowTypeCreateModal(true)}
          >
            <Feather
              name="plus"
              size={13}
              color={colors.textSecondary}
              style={styles.filterChipAddIcon}
            />
            <Text style={styles.filterChipText}>New Type</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.filterChip}
            onPress={() => setShowTypeListModal(true)}
          >
            <Feather name="settings" size={13} color={colors.textSecondary} />
          </TouchableOpacity>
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

      <ItineraryListModal
        visible={showListModal}
        onClose={() => setShowListModal(false)}
      />

      <TypeCreateModal
        visible={showTypeCreateModal}
        onClose={() => setShowTypeCreateModal(false)}
        onTypeCreated={(typeKey) => setSelectedFilter(typeKey)}
      />

      <TypeListModal
        visible={showTypeListModal}
        onClose={() => setShowTypeListModal(false)}
      />
    </View>
  );
}
