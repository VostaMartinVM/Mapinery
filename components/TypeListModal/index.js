import React, {useMemo, useRef, useEffect, useState} from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Animated,
} from "react-native";
import {Feather, MaterialCommunityIcons} from "@expo/vector-icons";
import {useTypes} from "../TypeContext";
import {usePlaces} from "../PlaceContext";
import {PLACE_TYPES as DEFAULT_PLACE_TYPES} from "../../constants/placeTypes";
import Button from "../Button";
import EmojiGlyph from "../EmojiGlyph";
import TypeCreateModal from "../TypeCreateModal";
import TypeEditModal from "../TypeEditModal";
import {showConfirm} from "../../utils/dialog";
import {useTheme, useThemedStyles} from "../ThemeContext";
import {BLUR_BACKDROP, EMOJI_FONT, hexToRgba} from "../../constants/theme";

// Browse/edit/delete place types. Mirrors ItineraryListModal's shape (same
// modal dimensions and enter/exit animation) but simpler — types have no
// sharing/current-selection concept, just a pinned flag and a key that a
// place-count check depends on, so no multi-select delete mode either.
export default function TypeListModal({visible, onClose}) {
  const {getAllTypes, deleteCustomType, toggleTypePinned} = useTypes();
  const {places} = usePlaces();
  const {colors} = useTheme();
  const styles = useThemedStyles(createStyles);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editTypeKey, setEditTypeKey] = useState(null);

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

  const allTypes = getAllTypes();

  const placeCounts = useMemo(() => {
    const counts = {};
    for (const place of places) {
      const types = place.types || (place.type ? [place.type] : ["other"]);
      for (const t of types) {
        counts[t] = (counts[t] || 0) + 1;
      }
    }
    return counts;
  }, [places]);

  const typeList = useMemo(
    () =>
      Object.entries(allTypes)
        .map(([key, data]) => ({key, ...data}))
        .sort(
          (a, b) =>
            (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) ||
            (a.label || a.key).localeCompare(b.label || b.key)
        ),
    [allTypes]
  );

  const handleDelete = (item) => {
    const count = placeCounts[item.key] || 0;
    showConfirm(
      "Delete Type",
      count > 0
        ? `"${item.label}" is used by ${count} place${count === 1 ? "" : "s"}. Deleting it won't remove those places, but they'll lose this type. Continue?`
        : `Delete "${item.label}"?`,
      () => deleteCustomType(item.key),
      {confirmText: "Delete", destructive: true}
    );
  };

  const renderItem = ({item}) => {
    const isDefault = !!DEFAULT_PLACE_TYPES[item.key];
    const count = placeCounts[item.key] || 0;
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
            {count} {count === 1 ? "place" : "places"}
            {isDefault ? "  ·  Built-in" : ""}
          </Text>
        </View>
        <View style={styles.actionColumn}>
          <TouchableOpacity
            style={styles.rowButton}
            onPress={() => toggleTypePinned(item.key)}
            hitSlop={{top: 4, bottom: 4, left: 6, right: 6}}
          >
            <MaterialCommunityIcons
              name="pin"
              size={15}
              color={colors.textSecondary}
              style={!item.pinned && styles.rowButtonInactive}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.rowButton}
            onPress={() => setEditTypeKey(item.key)}
            hitSlop={{top: 4, bottom: 4, left: 6, right: 6}}
          >
            <Feather name="edit-2" size={14} color={colors.textSecondary} />
          </TouchableOpacity>
          {!isDefault && (
            <TouchableOpacity
              style={styles.rowButton}
              onPress={() => handleDelete(item)}
              hitSlop={{top: 4, bottom: 4, left: 6, right: 6}}
            >
              <Feather name="trash-2" size={14} color={colors.danger} />
            </TouchableOpacity>
          )}
        </View>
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

            <View style={styles.listWrapper}>
              <FlatList
                data={typeList}
                renderItem={renderItem}
                keyExtractor={(item) => item.key}
                contentContainerStyle={styles.list}
                showsVerticalScrollIndicator={false}
              />
            </View>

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
        />

        <TypeEditModal
          visible={!!editTypeKey}
          typeKey={editTypeKey}
          type={editTypeKey ? allTypes[editTypeKey] : null}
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
    padding: 14,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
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
