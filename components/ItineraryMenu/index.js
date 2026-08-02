import React, {useState} from "react";
import {View, Text, FlatList, TouchableOpacity, TextInput, Dimensions} from "react-native";
import {PanGestureHandler, State} from 'react-native-gesture-handler';
import {Feather, MaterialCommunityIcons} from '@expo/vector-icons';
import {usePlaces} from "../PlaceContext";
import {useItineraries} from "../ItineraryContext";
import {useTypes} from "../TypeContext";
import {useFilter} from "../FilterContext";
import DraggableScrollView from "../DraggableScrollView";
import ItineraryEditModal from "../ItineraryEditModal";
import TypeListModal from "../TypeListModal";
import TypeCreateModal from "../TypeCreateModal";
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
  const {
    places: allPlaces,
    updatePlace,
    deletePlace,
    isFavorite,
    toggleFavorite,
    isPlacePinned,
    togglePlacePinned,
  } = usePlaces();
  const {itineraries, currentItinerary, currentItineraryId, setCurrentItinerary, getRole} = useItineraries();
  const {getAllTypes, getTypesForItineraries, toggleTypePinned} = useTypes();
  const {selectedFilters, toggleTypeFilter, clearTypeFilters, visitedFilter, setVisitedFilter} = useFilter();
  const allTypes = getAllTypes();
  const {colors} = useTheme();
  const styles = useThemedStyles(createStyles);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showListModal, setShowListModal] = useState(false);
  const [showTypeListModal, setShowTypeListModal] = useState(false);
  const [requestItinerary, setRequestItinerary] = useState(null);
  // Search rolls out at the start of every type filter row — a horizontal
  // chip scroller doesn't scale to a large type library, so this narrows the
  // visible chips by label instead of making users scrub for one. The query
  // is shared across rows (so results stay consistent everywhere), but which
  // row's button is currently expanded is tracked separately, so opening it
  // from one row doesn't pop open a second input box in another.
  const [typeSearchOpenIn, setTypeSearchOpenIn] = useState(null); // null | 'primary' | 'shared'
  const [typeSearchQuery, setTypeSearchQuery] = useState("");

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
      ? isFavorite(place.id)
      : isAllList
      ? true
      : place.itineraryId === currentItineraryId
  );

  // AND semantics: with several types selected, a place must have all of
  // them (e.g. "Nature" + "View" shows only places that are both).
  const typeFilteredPlaces =
    selectedFilters.length === 0
      ? places
      : places.filter((place) => {
          const placeTypes = place.types || (place.type ? [place.type] : ['other']);
          return selectedFilters.every((f) => placeTypes.includes(f));
        });

  const visitedCount = typeFilteredPlaces.filter(p => p.visited).length;
  const unvisitedCount = typeFilteredPlaces.length - visitedCount;

  // Pinning is itinerary data (everyone sharing the itinerary should see the
  // same pins), so it lives on the place doc itself — except in Favorites,
  // which is never shared and aggregates places from any itinerary, so its
  // pin order is a personal, per-user preference instead (same mechanism as
  // itinerary/type pins).
  const isPlacePinnedHere = (place) =>
    isFavoritesList ? isPlacePinned(currentItineraryId, place.id) : !!place.pinned;
  const togglePlacePinnedHere = (place) =>
    isFavoritesList
      ? togglePlacePinned(currentItineraryId, place.id)
      : updatePlace(place.id, {pinned: !place.pinned});

  // Display priority: pinned+favorite > pinned > favorite > rest.
  const priorityScore = (place) =>
    (isPlacePinnedHere(place) ? 2 : 0) + (isFavorite(place.id) ? 1 : 0);

  const filteredPlaces = typeFilteredPlaces
    .filter((place) => {
      if (visitedFilter === 'all') return true;
      if (visitedFilter === 'visited') return !!place.visited;
      return !place.visited;
    })
    .sort((a, b) => priorityScore(b) - priorityScore(a));

  // Type chips: pinned types first, then by how many places in this list use them
  const countTypeUsage = (placeList) => {
    const counts = {};
    placeList.forEach((place) => {
      const placeTypes = place.types || (place.type ? [place.type] : ['other']);
      placeTypes.forEach((t) => {
        counts[t] = (counts[t] || 0) + 1;
      });
    });
    return counts;
  };
  const sortTypes = (typesMap, counts) =>
    Object.entries(typesMap)
      .filter(([, info]) => info)
      .sort(([keyA, infoA], [keyB, infoB]) => {
        const pinDiff = (infoB.pinned ? 1 : 0) - (infoA.pinned ? 1 : 0);
        if (pinDiff) return pinDiff;
        // Pinned types keep their own fixed order (same tie-break TypeListModal
        // uses); only unpinned types are ranked by how often they're used here.
        if (infoA.pinned && infoB.pinned) {
          return (infoA.pinnedAt || infoA.createdAt || "").localeCompare(
            infoB.pinnedAt || infoB.createdAt || ""
          );
        }
        return (counts[keyB] || 0) - (counts[keyA] || 0);
      });

  const typeCounts = countTypeUsage(places);
  // Favorites aggregates starred places from any itinerary (mine or shared),
  // so its own types map (usually empty) isn't the point — but neither is
  // the full cross-itinerary type library like the "All" list uses. Only
  // types actually used by a currently-favorited place belong here.
  const favoritesTypes = isFavoritesList
    ? Object.fromEntries(Object.entries(allTypes).filter(([key]) => typeCounts[key] > 0))
    : allTypes;
  const orderedTypes = sortTypes(favoritesTypes, typeCounts);

  const typeSearchQueryNormalized = typeSearchQuery.trim().toLowerCase();
  const matchesTypeSearch = ([key, info]) =>
    !typeSearchQueryNormalized ||
    (info.label || key || "").toLowerCase().includes(typeSearchQueryNormalized);
  const handleToggleTypeSearch = (row) => {
    setTypeSearchOpenIn((current) => {
      if (current === row) {
        setTypeSearchQuery("");
        return null;
      }
      return row;
    });
  };

  // On the virtual "All" list, types are itinerary-scoped but shown merged,
  // split into what you own vs. what only exists on itineraries shared with
  // you — a type you own always counts as "yours" even if a same-named type
  // also happens to exist on a shared itinerary (key collision), so the two
  // sections never show the same chip twice.
  const ownedItineraryIds = itineraries
    .filter((it) => getRole(it) === 'owner')
    .map((it) => it.id);
  const sharedItineraryIds = itineraries
    .filter((it) => {
      const role = getRole(it);
      return role && role !== 'owner';
    })
    .map((it) => it.id);
  const yourTypes = getTypesForItineraries(ownedItineraryIds);
  const sharedTypesRaw = getTypesForItineraries(sharedItineraryIds);
  const sharedTypes = Object.fromEntries(
    Object.entries(sharedTypesRaw).filter(([key]) => !yourTypes[key])
  );
  const orderedYourTypes = sortTypes(yourTypes, typeCounts);
  const orderedSharedTypes = sortTypes(sharedTypes, typeCounts);
  const visibleYourTypes = orderedYourTypes.filter(matchesTypeSearch);
  const visibleSharedTypes = orderedSharedTypes.filter(matchesTypeSearch);
  const visibleTypes = orderedTypes.filter(matchesTypeSearch);
  // Favorites always sorts first in `itineraries`, but it's an odd default
  // target for "New Type" to pre-check — prefer a real owned itinerary.
  const defaultOwnedItineraryId =
    itineraries.find((it) => ownedItineraryIds.includes(it.id) && !it.isFavorites)?.id ||
    ownedItineraryIds[0] ||
    null;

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
      isFavorite(place.id) &&
      currentItinerary?.isFavorites &&
      place.itineraryId === currentItinerary.id
    ) {
      deletePlace(place.id);
      return;
    }
    toggleFavorite(place.id);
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
        <View style={styles.actionColumn}>
          {/* Favoriting is a personal flag (it never touches the shared
              place doc), so it doesn't affect other members — guests can do
              it too, unlike pinning below, which writes the itinerary's
              shared pin state. */}
          <TouchableOpacity
            style={styles.rowToggle}
            onPress={() => handleToggleFavorite(item)}
            hitSlop={{top: 4, bottom: 2, left: 6, right: 6}}
          >
            <Text style={[styles.starIcon, isFavorite(item.id) && styles.starIconActive]}>
              {isFavorite(item.id) ? '★' : '☆'}
            </Text>
          </TouchableOpacity>
          {!isGuest && (
            <TouchableOpacity
              style={styles.rowToggle}
              onPress={() => togglePlacePinnedHere(item)}
              hitSlop={{top: 2, bottom: 4, left: 6, right: 6}}
            >
              <MaterialCommunityIcons
                name="pin"
                size={20}
                color={colors.textSecondary}
                style={!isPlacePinnedHere(item) && styles.pinIconInactive}
              />
            </TouchableOpacity>
          )}
        </View>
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

  // Leftmost item of every type filter row: single-itinerary view, and both
  // halves of the All view ("Your types" / "Shared with you"), so search is
  // always reachable regardless of which itinerary or section is in view.
  const renderTypeSearchControl = (row) => {
    const isOpen = typeSearchOpenIn === row;
    return (
      <React.Fragment key={`search-${row}`}>
        <TouchableOpacity
          style={[styles.filterChip, styles.filterSearchToggle, isOpen && styles.filterChipActive]}
          onPress={() => handleToggleTypeSearch(row)}
          hitSlop={{top: 4, bottom: 4, left: 4, right: 4}}
        >
          <Feather name="search" size={14} color={isOpen ? colors.textOnAccent : colors.textSecondary} />
        </TouchableOpacity>
        {isOpen && (
          <View style={styles.filterSearchInputWrapper}>
            <TextInput
              style={styles.filterSearchInput}
              value={typeSearchQuery}
              onChangeText={setTypeSearchQuery}
              placeholder="Search types"
              placeholderTextColor={colors.textMuted}
              autoFocus
            />
            {typeSearchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => setTypeSearchQuery("")}
                hitSlop={{top: 8, bottom: 8, left: 4, right: 8}}
              >
                <Feather name="x" size={13} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>
        )}
      </React.Fragment>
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
        {isAllList ? (
          <>
            <Text style={styles.filterSectionLabel}>Your types</Text>
            <DraggableScrollView
              contentContainerStyle={styles.filterContent}
              style={styles.filterScrollView}
            >
              {renderTypeSearchControl('primary')}
              <TouchableOpacity
                style={[
                  styles.filterChip,
                  selectedFilters.length === 0 && styles.filterChipActive,
                ]}
                onPress={clearTypeFilters}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    selectedFilters.length === 0 && styles.filterChipTextActive,
                  ]}
                >
                  All
                </Text>
              </TouchableOpacity>
              {visibleYourTypes.map(([type, typeInfo]) => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.filterChip,
                    typeInfo.color && {borderColor: typeInfo.color},
                    selectedFilters.includes(type) && styles.filterChipActive,
                    selectedFilters.includes(type) && typeInfo.color && {backgroundColor: typeInfo.color, borderColor: typeInfo.color},
                  ]}
                  onPress={() => toggleTypeFilter(type)}
                  onLongPress={() => toggleTypePinned(type)}
                  delayLongPress={350}
                >
                  {typeInfo.pinned && (
                    <MaterialCommunityIcons
                      name="pin"
                      size={11}
                      color={selectedFilters.includes(type) ? colors.textOnAccent : colors.textSecondary}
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
                      selectedFilters.includes(type) && styles.filterChipTextActive,
                    ]}
                  >
                    {typeInfo.label || type}
                  </Text>
                </TouchableOpacity>
              ))}
              {ownedItineraryIds.length > 0 && (
                <TouchableOpacity
                  style={styles.filterChip}
                  onPress={() => setShowTypeListModal(true)}
                >
                  <Feather name="settings" size={13} color={colors.textSecondary} />
                </TouchableOpacity>
              )}
            </DraggableScrollView>

            {(orderedSharedTypes.length > 0 || typeSearchOpenIn === 'shared') && (
              <>
                <Text style={[styles.filterSectionLabel, styles.filterSectionLabelSecondary]}>
                  Shared with you
                </Text>
                <DraggableScrollView
                  contentContainerStyle={styles.filterContent}
                  style={[styles.filterScrollView, styles.filterScrollViewSecondary]}
                >
                  {renderTypeSearchControl('shared')}
                  {visibleSharedTypes.map(([type, typeInfo]) => (
                    <TouchableOpacity
                      key={type}
                      style={[
                        styles.filterChip,
                        typeInfo.color && {borderColor: typeInfo.color},
                        selectedFilters.includes(type) && styles.filterChipActive,
                        selectedFilters.includes(type) && typeInfo.color && {backgroundColor: typeInfo.color, borderColor: typeInfo.color},
                      ]}
                      onPress={() => toggleTypeFilter(type)}
                      onLongPress={() => toggleTypePinned(type)}
                      delayLongPress={350}
                    >
                      {typeInfo.pinned && (
                        <MaterialCommunityIcons
                          name="pin"
                          size={11}
                          color={selectedFilters.includes(type) ? colors.textOnAccent : colors.textSecondary}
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
                          selectedFilters.includes(type) && styles.filterChipTextActive,
                        ]}
                      >
                        {typeInfo.label || type}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </DraggableScrollView>
              </>
            )}
          </>
        ) : (
          <DraggableScrollView
            contentContainerStyle={styles.filterContent}
            style={styles.filterScrollView}
          >
            {renderTypeSearchControl('primary')}
            <TouchableOpacity
              style={[
                styles.filterChip,
                selectedFilters.length === 0 && styles.filterChipActive,
              ]}
              onPress={clearTypeFilters}
            >
              <Text
                style={[
                  styles.filterChipText,
                  selectedFilters.length === 0 && styles.filterChipTextActive,
                ]}
              >
                All
              </Text>
            </TouchableOpacity>
            {visibleTypes.map(([type, typeInfo]) => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.filterChip,
                  typeInfo.color && {borderColor: typeInfo.color},
                  selectedFilters.includes(type) && styles.filterChipActive,
                  selectedFilters.includes(type) && typeInfo.color && {backgroundColor: typeInfo.color, borderColor: typeInfo.color},
                ]}
                onPress={() => toggleTypeFilter(type)}
                onLongPress={() => toggleTypePinned(type)}
                delayLongPress={350}
              >
                {typeInfo.pinned && (
                  <MaterialCommunityIcons
                    name="pin"
                    size={11}
                    color={selectedFilters.includes(type) ? colors.textOnAccent : colors.textSecondary}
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
                    selectedFilters.includes(type) && styles.filterChipTextActive,
                  ]}
                >
                  {typeInfo.label || type}
                </Text>
              </TouchableOpacity>
            ))}
            {role === 'owner' && (
              <TouchableOpacity
                style={styles.filterChip}
                onPress={() => setShowTypeListModal(true)}
              >
                <Feather name="settings" size={13} color={colors.textSecondary} />
              </TouchableOpacity>
            )}
            {role === 'editor' && (
              <TouchableOpacity
                style={styles.filterChip}
                onPress={() => setRequestItinerary(currentItinerary)}
              >
                <Feather name="send" size={12} color={colors.textSecondary} style={styles.filterChipAddIcon} />
                <Text style={styles.filterChipText}>Request Type</Text>
              </TouchableOpacity>
            )}
          </DraggableScrollView>
        )}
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
              : selectedFilters.length === 0
              ? "Add places from the map to your itinerary"
              : `No places found with ${selectedFilters
                  .map((f) => allTypes[f]?.label?.toLowerCase() || f)
                  .join(' + ')}`}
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

      <TypeListModal
        visible={showTypeListModal}
        onClose={() => setShowTypeListModal(false)}
        defaultItineraryId={isAllList ? defaultOwnedItineraryId : currentItineraryId}
      />

      <TypeCreateModal
        visible={!!requestItinerary}
        onClose={() => setRequestItinerary(null)}
        requestForItinerary={requestItinerary}
      />
    </View>
  );
}
