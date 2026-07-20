import React, {useState, useEffect, useRef} from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  FlatList,
  ScrollView,
  StyleSheet,
  TextInput,
  Animated,
} from "react-native";
import {Feather, MaterialCommunityIcons} from "@expo/vector-icons";
import {useItineraries} from "../ItineraryContext";
import {usePlaces} from "../PlaceContext";
import Button from "../Button";
import ColorPicker, {toHex} from "../ColorPicker";
import IconPicker from "../IconPicker";
import EmojiGlyph from "../EmojiGlyph";
import ShareModal from "../ShareModal";
import ItineraryEditModal from "../ItineraryEditModal";
import {showAlert, showConfirm} from "../../utils/dialog";
import {ALL_ITINERARY} from "../ItineraryContext";
import {useTheme, useThemedStyles} from "../ThemeContext";
import {BLUR_BACKDROP, EMOJI_FONT, hexToRgba} from "../../constants/theme";

const DEFAULT_COLOR_RGB = {r: 76, g: 141, b: 255}; // app accent

export default function ItineraryListModal({visible, onClose}) {
  const {
    itineraries,
    currentItineraryId,
    setCurrentItinerary,
    deleteItinerary,
    addItinerary,
    getRole,
    isItineraryPinned,
    toggleItineraryPinned,
  } = useItineraries();
  const {places} = usePlaces();
  const {colors} = useTheme();
  const styles = useThemedStyles(createStyles);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedItineraries, setSelectedItineraries] = useState(new Set());
  const [shareItineraryId, setShareItineraryId] = useState(null);
  const [editItineraryId, setEditItineraryId] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createFormData, setCreateFormData] = useState({
    name: "",
    icon: "📋",
    color: DEFAULT_COLOR_RGB,
  });
  
  // Animation for modal content (overlay appears instantly, modal slides up)
  const modalScale = useRef(new Animated.Value(0.8)).current;
  const modalOpacity = useRef(new Animated.Value(0)).current;
  const [renderModal, setRenderModal] = useState(false);
  
  useEffect(() => {
    if (visible) {
      // Start rendering modal (overlay appears instantly)
      setRenderModal(true);
      // Animate modal content (scale and fade in)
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
      // Animate modal content out, then remove from render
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

  const handleSelect = (itinerary) => {
    if (isEditMode) {
      const newSelected = new Set(selectedItineraries);
      if (newSelected.has(itinerary.id)) {
        newSelected.delete(itinerary.id);
      } else {
        newSelected.add(itinerary.id);
      }
      setSelectedItineraries(newSelected);
    } else {
      setCurrentItinerary(itinerary.id);
      onClose();
    }
  };

  const handleEditPress = () => {
    setIsEditMode(true);
    setSelectedItineraries(new Set());
  };

  const handleCancelEdit = () => {
    setIsEditMode(false);
    setSelectedItineraries(new Set());
  };

  const handleDeleteSelected = () => {
    if (selectedItineraries.size === 0) {
      showAlert("No Selection", "Please select itineraries to delete");
      return;
    }

    const favoritesSelected = itineraries.some(
      (it) => it.isFavorites && selectedItineraries.has(it.id)
    );
    if (favoritesSelected) {
      showAlert("Error", "The Favorites list cannot be deleted");
      return;
    }

    const sharedSelected = itineraries.some(
      (it) => selectedItineraries.has(it.id) && getRole(it) !== "owner"
    );
    if (sharedSelected) {
      showAlert(
        "Error",
        "Shared itineraries can't be deleted — open the itinerary's share settings to leave them instead."
      );
      return;
    }

    if (itineraries.length - selectedItineraries.size < 1) {
      showAlert(
        "Error",
        "Cannot delete all itineraries. At least one itinerary must remain."
      );
      return;
    }

    showConfirm(
      "Delete Itineraries",
      `Are you sure you want to delete ${selectedItineraries.size} itinerary(ies)?`,
      () => {
        selectedItineraries.forEach((id) => deleteItinerary(id));
        setIsEditMode(false);
        setSelectedItineraries(new Set());
      },
      {confirmText: "Delete", destructive: true}
    );
  };

  const handleAddPress = () => {
    setShowCreateForm(true);
  };

  const handleCreate = () => {
    if (!createFormData.name.trim()) {
      showAlert("Error", "Please enter an itinerary name");
      return;
    }
    addItinerary({
      name: createFormData.name.trim(),
      icon: createFormData.icon.trim() || "📋",
      color: toHex(createFormData.color),
    });
    setCreateFormData({name: "", icon: "📋", color: DEFAULT_COLOR_RGB});
    setShowCreateForm(false);
  };

  const handleCancelCreate = () => {
    setCreateFormData({name: "", icon: "📋", color: DEFAULT_COLOR_RGB});
    setShowCreateForm(false);
  };

  // Favorites and All are virtual lists; regular itineraries own the
  // places whose itineraryId matches theirs.
  const placeCount = (itinerary) =>
    itinerary.isAll
      ? places.length
      : itinerary.isFavorites
      ? places.filter((p) => p.favorite).length
      : places.filter((p) => p.itineraryId === itinerary.id).length;

  // The virtual All row leads the picker; it is not editable or deletable
  const listData = isEditMode ? itineraries : [ALL_ITINERARY, ...itineraries];

  const renderItem = ({item}) => {
    const isCurrent = item.id === currentItineraryId;
    const isSelected = selectedItineraries.has(item.id);
    const count = placeCount(item);
    const isSharedWithMe = !item.isAll && getRole(item) !== "owner";
    // Favorites is personal and the All view is virtual — neither is shareable
    const canShare = !item.isFavorites && !item.isAll && !isEditMode;
    // Favorites always sorts first and All is virtual, so neither is pinnable
    const canPin = canShare;
    // Guests can't rename/re-color a shared list; Favorites' name/icon/color
    // are fixed and the All view is virtual — neither is editable
    const canEdit =
      !item.isFavorites && !item.isAll && !isEditMode && getRole(item) !== "guest";
    return (
      <TouchableOpacity
        style={[
          styles.item,
          item.color && {
            backgroundColor: hexToRgba(item.color, 0.1),
            borderColor: hexToRgba(item.color, 0.45),
          },
          isCurrent && !isEditMode && styles.itemActive,
          isCurrent && !isEditMode && item.color && {
            backgroundColor: hexToRgba(item.color, 0.22),
            borderColor: item.color,
          },
          isEditMode && isSelected && styles.itemSelected,
        ]}
        onPress={() => handleSelect(item)}
      >
        {isEditMode && (
          <View
            style={[
              styles.selectionIndicator,
              isSelected && styles.selectionIndicatorActive,
            ]}
          >
            {isSelected ? (
              <Feather name="check" size={15} color={colors.textOnAccent} />
            ) : null}
          </View>
        )}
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
          <View style={styles.nameRow}>
            <Text
              style={[
                styles.name,
                isCurrent && !isEditMode && styles.nameActive,
                isCurrent && !isEditMode && item.color && {color: item.color},
              ]}
              numberOfLines={1}
            >
              {item.name}
            </Text>
            {canEdit && (
              <TouchableOpacity
                onPress={() => setEditItineraryId(item.id)}
                hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
              >
                <Feather
                  name="edit-2"
                  size={13}
                  color={colors.textSecondary}
                  style={styles.nameEditIcon}
                />
              </TouchableOpacity>
            )}
          </View>
          <Text style={styles.countLabel}>
            {count} {count === 1 ? "place" : "places"}
            {isSharedWithMe ? "  ·  Shared" : ""}
            {isCurrent && !isEditMode ? "  ·  Current" : ""}
          </Text>
        </View>
        {canShare && (
          <View style={styles.actionColumn}>
            <TouchableOpacity
              style={styles.pinButton}
              onPress={() => toggleItineraryPinned(item.id)}
              hitSlop={{top: 4, bottom: 2, left: 8, right: 8}}
            >
              <MaterialCommunityIcons
                name="pin"
                size={16}
                color={colors.textSecondary}
                style={!isItineraryPinned(item.id) && styles.pinButtonInactive}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.shareButton}
              onPress={() => setShareItineraryId(item.id)}
              hitSlop={{top: 2, bottom: 4, left: 8, right: 8}}
            >
              <Feather
                name={isSharedWithMe ? "users" : "share-2"}
                size={14}
                color={colors.textSecondary}
              />
            </TouchableOpacity>
          </View>
        )}
      </TouchableOpacity>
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
        {/* Overlay appears instantly without animation */}
        {visible && (
          <TouchableOpacity
            style={styles.overlay}
            activeOpacity={1}
            onPress={onClose}
          />
        )}
        {/* Modal content animates (scale and fade) */}
        <Animated.View
          style={[
            styles.modalWrapper,
            {
              opacity: modalOpacity,
              transform: [{ scale: modalScale }],
            },
          ]}
          pointerEvents="box-none"
        >
          <TouchableOpacity
            style={styles.modal}
            activeOpacity={1}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.header}>
              <Text style={styles.title}>
                {showCreateForm ? "Create New Itinerary" : "Itineraries"}
              </Text>
              <TouchableOpacity
                onPress={showCreateForm ? handleCancelCreate : onClose}
                style={styles.closeButton}
              >
                <Feather name="x" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>

            {showCreateForm ? (
              <View style={styles.createContentWrapper}>
                <ScrollView
                  style={styles.createScroll}
                  contentContainerStyle={styles.createContent}
                  showsVerticalScrollIndicator={false}
                >
                  <View>
                    <Text style={styles.label}>Name</Text>
                    <TextInput
                      style={styles.input}
                      value={createFormData.name}
                      onChangeText={(text) =>
                        setCreateFormData({...createFormData, name: text})
                      }
                      placeholder="Enter itinerary name"
                      placeholderTextColor={colors.textMuted}
                      autoFocus
                    />
                  </View>

                  <View>
                    <Text style={styles.label}>Icon (Emoji)</Text>
                    <IconPicker
                      value={createFormData.icon}
                      onChange={(icon) =>
                        setCreateFormData({...createFormData, icon})
                      }
                    />
                    <Text style={[styles.label, {marginTop: 16}]}>Color</Text>
                    <ColorPicker
                      value={createFormData.color}
                      onChange={(color) =>
                        setCreateFormData({...createFormData, color})
                      }
                    />
                  </View>
                </ScrollView>
                <View style={styles.createActions}>
                    <Button
                      label="Cancel"
                      variant="neutral"
                      onPress={handleCancelCreate}
                      style={styles.createActionButton}
                    />
                    <Button
                      label="Create"
                      variant="primary"
                      onPress={handleCreate}
                      style={styles.createActionButton}
                    />
                </View>
              </View>
            ) : (
              <>
                <View style={styles.listWrapper}>
                  <FlatList
                    data={listData}
                    renderItem={renderItem}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={styles.list}
                    showsVerticalScrollIndicator={false}
                  />
                </View>

                <View style={styles.bottomActions}>
                  {isEditMode ? (
                    <>
                      <Button
                        iconName="trash-2"
                        label="Delete"
                        variant="danger"
                        onPress={handleDeleteSelected}
                        disabled={selectedItineraries.size === 0}
                        style={styles.bottomActionButton}
                      />
                      <Button
                        label="Cancel"
                        variant="neutral"
                        onPress={handleCancelEdit}
                        style={styles.bottomActionButton}
                      />
                    </>
                  ) : (
                    <>
                      <Button
                        iconName="plus"
                        label="Add"
                        variant="primary"
                        onPress={handleAddPress}
                        style={styles.bottomActionButton}
                      />
                      <Button
                        iconName="edit-2"
                        label="Edit"
                        variant="neutral"
                        onPress={handleEditPress}
                        style={styles.bottomActionButton}
                      />
                    </>
                  )}
                </View>
              </>
            )}
          </TouchableOpacity>
        </Animated.View>

        <ShareModal
          visible={!!shareItineraryId}
          itineraryId={shareItineraryId}
          onClose={() => setShareItineraryId(null)}
        />

        <ItineraryEditModal
          visible={!!editItineraryId}
          itinerary={itineraries.find((it) => it.id === editItineraryId) || null}
          onClose={() => setEditItineraryId(null)}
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
    position: "relative",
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
  listWrapper: {
    flex: 1,
  },
  list: {
    paddingVertical: 8,
    paddingHorizontal: 24,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
  },
  itemActive: {
    backgroundColor: c.accentSoft,
    borderColor: c.accent,
  },
  itemSelected: {
    borderColor: c.accent,
    borderWidth: 2,
    backgroundColor: c.surfaceActive,
  },
  // Empty outline until the row is actually selected
  selectionIndicator: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: c.borderLight,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  selectionIndicatorActive: {
    backgroundColor: c.accent,
    borderColor: c.accent,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
    borderWidth: 1,
    borderColor: "transparent",
  },
  icon: {
    ...EMOJI_FONT,
    fontSize: 22,
  },
  itemContent: {
    flex: 1,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  name: {
    fontSize: 18,
    fontWeight: "600",
    color: c.text,
    flexShrink: 1,
  },
  nameEditIcon: {
    marginLeft: 8,
  },
  nameActive: {
    color: c.accent,
  },
  countLabel: {
    fontSize: 12,
    color: c.textSecondary,
    marginTop: 4,
  },
  actionColumn: {
    marginLeft: 6,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  pinButton: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: c.surfaceActive,
    justifyContent: "center",
    alignItems: "center",
  },
  pinButtonInactive: {
    opacity: 0.3,
  },
  shareButton: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: c.surfaceActive,
    justifyContent: "center",
    alignItems: "center",
  },
  bottomActions: {
    flexDirection: "row",
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 24,
    gap: 8,
    backgroundColor: "transparent",
  },
  bottomActionButton: {
    flex: 1,
  },
  createContentWrapper: {
    flex: 1,
  },
  createScroll: {
    flex: 1,
  },
  createContent: {
    padding: 24,
    paddingTop: 0,
    paddingBottom: 8,
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 8,
    color: c.text,
  },
  input: {
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    marginBottom: 24,
    backgroundColor: c.surface,
    color: c.text,
  },
  createActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 24,
    gap: 12,
  },
  createActionButton: {
    flex: 1,
  },
});
