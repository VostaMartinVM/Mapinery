import React, {useMemo, useRef, useEffect, useState} from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Animated,
  TextInput,
  Platform,
} from "react-native";
import {Feather} from "@expo/vector-icons";
import {useTypes} from "../TypeContext";
import {usePlaces} from "../PlaceContext";
import Button from "../Button";
import EmojiGlyph from "../EmojiGlyph";
import TypeCreateModal from "../TypeCreateModal";
import TypeEditModal from "../TypeEditModal";
import {showConfirm} from "../../utils/dialog";
import {useTheme, useThemedStyles} from "../ThemeContext";
import {BLUR_BACKDROP, EMOJI_FONT, hexToRgba} from "../../constants/theme";

// Browse/edit/remove your whole personal type library — every type across
// every itinerary you own, not just whichever one this modal happened to be
// opened from. Tapping a type expands it in place (an accordion, not a
// separate popup) to show which itineraries it belongs to; each checkbox
// there applies immediately. The pencil icon opens a small modal for
// label/icon/color only, and the trash icon removes a type everywhere at
// once. `defaultItineraryId`, if given, is just which itinerary "New Type"
// pre-checks — it no longer scopes what's shown in the list. Pinning isn't
// exposed here: a type can belong to several itineraries, and a pin only
// ever means something for one specific itinerary's own filter chips, so
// it's set from there (e.g. ItineraryMenu), not from this cross-itinerary
// library view.
export default function TypeListModal({visible, onClose, defaultItineraryId}) {
  const {
    getMyTypeLibrary,
    getManageableItineraries,
    setTypeItineraries,
    addCustomType,
    deleteCustomType,
  } = useTypes();
  const {places, reassignTypeToOther} = usePlaces();
  const {colors} = useTheme();
  const styles = useThemedStyles(createStyles);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editTypeKey, setEditTypeKey] = useState(null);
  const [expandedTypeKey, setExpandedTypeKey] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);

  const modalScale = useRef(new Animated.Value(0.8)).current;
  const modalOpacity = useRef(new Animated.Value(0)).current;
  const [renderModal, setRenderModal] = useState(false);

  useEffect(() => {
    if (visible) {
      setRenderModal(true);
      Animated.parallel([
        Animated.spring(modalScale, {
          toValue: 1,
          useNativeDriver: true,
          tension: 65,
          friction: 11,
        }),
        Animated.timing(modalOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (renderModal) {
      Animated.parallel([
        Animated.timing(modalScale, {
          toValue: 0.8,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(modalOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setRenderModal(false);
      });
    }
  }, [visible, modalScale, modalOpacity, renderModal]);

  const library = getMyTypeLibrary();
  const manageableItineraries = getManageableItineraries();

  const placeCountFor = (item) =>
    places.filter(
      (place) =>
        item.itineraryIds.includes(place.itineraryId) &&
        (place.types || (place.type ? [place.type] : ["other"])).includes(item.key)
    ).length;

  const typeList = useMemo(
    () => [...library].sort((a, b) => (a.label || "").localeCompare(b.label || "")),
    [library]
  );

  const query = searchQuery.trim().toLowerCase();
  const filteredTypeList = query
    ? typeList.filter((t) => (t.label || t.key || "").toLowerCase().includes(query))
    : typeList;

  // Removes the type from every itinerary it's currently checked into — a
  // real, complete delete at the library level. Unchecking it from just some
  // of its itineraries instead is done via the expanded checklist. Either
  // way, affected places move to the real "Other" type rather than being
  // orphaned.
  const handleDelete = (item) => {
    const placeCount = placeCountFor(item);
    const itineraryCount = item.itineraryIds.length;
    showConfirm(
      "Remove Type",
      placeCount > 0
        ? `"${item.label}" is used in ${itineraryCount} itinerar${itineraryCount === 1 ? "y" : "ies"} by ${placeCount} place${placeCount === 1 ? "" : "s"}. Removing it deletes it everywhere and reassigns those places to "Other". Continue?`
        : `Remove "${item.label}" from your types?`,
      () =>
        setTypeItineraries(item.key, item, [], item.itineraryIds, (removedItineraryId) =>
          reassignTypeToOther(removedItineraryId, item.key)
        ),
      {confirmText: "Remove", destructive: true}
    );
  };

  const handleToggleItinerary = (item, itineraryId) => {
    if (item.itineraryIds.includes(itineraryId)) {
      deleteCustomType(item.key, itineraryId).then(() =>
        reassignTypeToOther(itineraryId, item.key)
      );
    } else {
      addCustomType(item.key, {label: item.label, icon: item.icon, color: item.color}, itineraryId);
    }
  };

  const renderItem = ({item}) => {
    const count = placeCountFor(item);
    const isExpanded = expandedTypeKey === item.key;
    return (
      <View
        style={[
          styles.item,
          item.color && {
            backgroundColor: hexToRgba(item.color, 0.1),
            borderColor: hexToRgba(item.color, 0.45),
          },
        ]}
      >
        <TouchableOpacity
          style={styles.itemHeader}
          onPress={() => setExpandedTypeKey(isExpanded ? null : item.key)}
          activeOpacity={0.7}
        >
          <View
            style={[
              styles.iconBadge,
              item.color && {
                backgroundColor: hexToRgba(item.color, 0.16),
                borderColor: hexToRgba(item.color, 0.55),
              },
            ]}
          >
            <EmojiGlyph emoji={item.icon} size={22} textStyle={styles.icon} />
          </View>
          <View style={styles.itemContent}>
            <Text style={styles.name} numberOfLines={1}>
              {item.label || item.key}
            </Text>
            <Text style={styles.countLabel}>
              {item.itineraryIds.length} itinerar{item.itineraryIds.length === 1 ? "y" : "ies"} · {count} {count === 1 ? "place" : "places"}
            </Text>
          </View>
          <View style={styles.actionColumn}>
            <TouchableOpacity
              style={styles.rowButton}
              onPress={() => setEditTypeKey(item.key)}
              hitSlop={{top: 4, bottom: 4, left: 6, right: 6}}
            >
              <Feather name="edit-2" size={14} color={colors.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.rowButton}
              onPress={() => handleDelete(item)}
              hitSlop={{top: 4, bottom: 4, left: 6, right: 6}}
            >
              <Feather name="trash-2" size={14} color={colors.danger} />
            </TouchableOpacity>
            <Feather
              name={isExpanded ? "chevron-up" : "chevron-down"}
              size={16}
              color={colors.textMuted}
            />
          </View>
        </TouchableOpacity>

        {isExpanded && (
          <View style={styles.expandedSection}>
            <Text style={styles.expandedHint}>Itineraries using this type</Text>
            {manageableItineraries.length === 0 ? (
              <Text style={styles.emptyHint}>You don't manage any itineraries yet.</Text>
            ) : (
              manageableItineraries.map((itinerary) => {
                const isSelected = item.itineraryIds.includes(itinerary.id);
                return (
                  <TouchableOpacity
                    key={itinerary.id}
                    style={styles.itineraryRow}
                    onPress={() => handleToggleItinerary(item, itinerary.id)}
                    activeOpacity={0.7}
                  >
                    <Feather
                      name={isSelected ? "check-square" : "square"}
                      size={17}
                      color={isSelected ? colors.accent : colors.textMuted}
                      style={styles.itineraryCheckbox}
                    />
                    <EmojiGlyph
                      emoji={itinerary.icon || "📋"}
                      size={15}
                      textStyle={styles.itineraryRowIcon}
                      imageStyle={styles.itineraryRowIconImage}
                    />
                    <Text style={styles.itineraryRowText} numberOfLines={1}>
                      {itinerary.name}
                    </Text>
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        )}
      </View>
    );
  };

  return (
    <Modal
      visible={renderModal}
      animationType="none"
      transparent={true}
      onRequestClose={onClose}
      presentationStyle="overFullScreen"
      statusBarTranslucent={true}
    >
      <View style={styles.overlayContainer}>
        {visible && (
          <TouchableOpacity
            style={styles.overlay}
            activeOpacity={1}
            onPress={onClose}
          />
        )}
        <Animated.View
          style={[
            styles.modalWrapper,
            {opacity: modalOpacity, transform: [{scale: modalScale}]},
          ]}
          pointerEvents="box-none"
        >
          <TouchableOpacity style={styles.modal} activeOpacity={1} onPress={(e) => e.stopPropagation()}>
            <View style={styles.header}>
              <Text style={styles.title}>Manage Types</Text>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Feather name="x" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={[styles.searchWrapper, searchFocused && styles.searchWrapperFocused]}>
              <Feather name="search" size={15} color={colors.textMuted} style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                value={searchQuery}
                onChangeText={setSearchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                placeholder="Search types"
                placeholderTextColor={colors.textMuted}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity
                  onPress={() => setSearchQuery("")}
                  hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
                >
                  <Feather name="x" size={15} color={colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>

            {filteredTypeList.length === 0 ? (
              <Text style={styles.emptySearchText}>No types match "{searchQuery}"</Text>
            ) : (
              <View style={styles.listWrapper}>
                <FlatList
                  data={filteredTypeList}
                  renderItem={renderItem}
                  keyExtractor={(item) => item.key}
                  extraData={expandedTypeKey}
                  contentContainerStyle={styles.list}
                  showsVerticalScrollIndicator={false}
                />
              </View>
            )}

            <View style={styles.bottomActions}>
              <Button
                iconName="plus"
                label="New Type"
                variant="primary"
                onPress={() => setShowCreateModal(true)}
                style={styles.bottomActionButton}
              />
            </View>
          </TouchableOpacity>
        </Animated.View>

        <TypeCreateModal
          visible={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          itineraryIds={defaultItineraryId}
        />

        <TypeEditModal
          visible={!!editTypeKey}
          typeKey={editTypeKey}
          type={editTypeKey ? typeList.find((t) => t.key === editTypeKey) : null}
          onClose={() => setEditTypeKey(null)}
        />
      </View>
    </Modal>
  );
}

const createStyles = (c) => StyleSheet.create({
  overlayContainer: {
    flex: 1,
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: c.overlay,
  },
  modalWrapper: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  modal: {
    backgroundColor: c.modalBg,
    ...BLUR_BACKDROP,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: c.modalBorder,
    width: "85%",
    maxWidth: 400,
    height: "55%",
    maxHeight: "55%",
    overflow: "hidden",
    flexDirection: "column",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 24,
    paddingBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: c.text,
  },
  closeButton: {
    width: 32,
    height: 32,
    justifyContent: "center",
    alignItems: "center",
  },
  searchWrapper: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 24,
    marginBottom: 12,
    paddingHorizontal: 12,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
  },
  searchWrapperFocused: {
    borderColor: c.accent,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: c.text,
    padding: 0,
    ...Platform.select({web: {outlineStyle: "none", boxShadow: "none"}}),
  },
  listWrapper: {
    flex: 1,
  },
  list: {
    paddingVertical: 8,
    paddingHorizontal: 24,
  },
  emptySearchText: {
    fontSize: 13,
    color: c.textMuted,
    textAlign: "center",
    marginTop: 24,
    paddingHorizontal: 24,
  },
  item: {
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    overflow: "hidden",
  },
  itemHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
  },
  iconBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
    borderWidth: 1,
    borderColor: "transparent",
  },
  icon: {
    ...EMOJI_FONT,
    fontSize: 20,
  },
  itemContent: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontSize: 16,
    fontWeight: "600",
    color: c.text,
  },
  countLabel: {
    fontSize: 12,
    color: c.textSecondary,
    marginTop: 2,
  },
  actionColumn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginLeft: 6,
  },
  rowButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: c.surfaceActive,
    justifyContent: "center",
    alignItems: "center",
  },
  rowButtonInactive: {
    opacity: 0.3,
  },
  expandedSection: {
    paddingHorizontal: 14,
    paddingBottom: 12,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
  expandedHint: {
    fontSize: 11,
    fontWeight: "600",
    color: c.textMuted,
    textTransform: "uppercase",
    marginTop: 8,
    marginBottom: 4,
  },
  emptyHint: {
    fontSize: 13,
    color: c.textMuted,
    fontStyle: "italic",
  },
  itineraryRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
  },
  itineraryCheckbox: {
    marginRight: 8,
  },
  itineraryRowIcon: {
    fontSize: 14,
    marginRight: 6,
  },
  // Flag emoji render as a real <Image> inside EmojiGlyph, not the <Text>
  // that itineraryRowIcon styles — needs its own spacing to match.
  itineraryRowIconImage: {
    marginRight: 6,
  },
  itineraryRowText: {
    flex: 1,
    fontSize: 14,
    color: c.text,
  },
  bottomActions: {
    flexDirection: "row",
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 24,
  },
  bottomActionButton: {
    flex: 1,
  },
});
