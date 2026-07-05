import React, {useState, useEffect, useRef} from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Alert,
  TextInput,
  Dimensions,
  Animated,
} from "react-native";
import {useItineraries} from "../ItineraryContext";
import Button from "../Button";
import DraggableScrollView from "../DraggableScrollView";
import {ITINERARY_ICONS} from "../../constants/itineraryIcons";
import {COLORS, BLUR_BACKDROP} from "../../constants/theme";

const {width: SCREEN_WIDTH, height: SCREEN_HEIGHT} = Dimensions.get("window");

export default function ItineraryListModal({visible, onClose}) {
  const {
    itineraries,
    currentItineraryId,
    setCurrentItinerary,
    deleteItinerary,
    addItinerary,
  } = useItineraries();
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedItineraries, setSelectedItineraries] = useState(new Set());
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createFormData, setCreateFormData] = useState({
    name: "",
    icon: ITINERARY_ICONS[0],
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
      Alert.alert("No Selection", "Please select itineraries to delete");
      return;
    }

    const favoritesSelected = itineraries.some(
      (it) => it.isFavorites && selectedItineraries.has(it.id)
    );
    if (favoritesSelected) {
      Alert.alert("Error", "The Favorites list cannot be deleted");
      return;
    }

    if (itineraries.length - selectedItineraries.size < 1) {
      Alert.alert(
        "Error",
        "Cannot delete all itineraries. At least one itinerary must remain."
      );
      return;
    }

    Alert.alert(
      "Delete Itineraries",
      `Are you sure you want to delete ${selectedItineraries.size} itinerary(ies)?`,
      [
        {text: "Cancel", style: "cancel"},
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            selectedItineraries.forEach((id) => deleteItinerary(id));
            setIsEditMode(false);
            setSelectedItineraries(new Set());
          },
        },
      ]
    );
  };

  const handleAddPress = () => {
    setShowCreateForm(true);
  };

  const handleCreate = () => {
    if (!createFormData.name.trim()) {
      Alert.alert("Error", "Please enter an itinerary name");
      return;
    }
    addItinerary({
      name: createFormData.name.trim(),
      icon: createFormData.icon,
    });
    setCreateFormData({name: "", icon: ITINERARY_ICONS[0]});
    setShowCreateForm(false);
  };

  const handleCancelCreate = () => {
    setCreateFormData({name: "", icon: ITINERARY_ICONS[0]});
    setShowCreateForm(false);
  };

  const renderItem = ({item}) => {
    const isCurrent = item.id === currentItineraryId;
    const isSelected = selectedItineraries.has(item.id);
    return (
      <TouchableOpacity
        style={[
          styles.item,
          isCurrent && !isEditMode && styles.itemActive,
          isEditMode && isSelected && styles.itemSelected,
        ]}
        onPress={() => handleSelect(item)}
      >
        {isEditMode && (
          <View style={styles.selectionIndicator}>
            <Text style={styles.selectionCheckmark}>
              {isSelected ? "✓" : ""}
            </Text>
          </View>
        )}
        <Text style={styles.icon}>{item.icon}</Text>
        <View style={styles.itemContent}>
          <Text
            style={[styles.name, isCurrent && !isEditMode && styles.nameActive]}
          >
            {item.name}
          </Text>
          {isCurrent && !isEditMode && (
            <Text style={styles.currentLabel}>Current</Text>
          )}
        </View>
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
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>
            </View>

            {showCreateForm ? (
              <View style={styles.createContentWrapper}>
                <View style={styles.createContent}>
                  <View>
                    <Text style={styles.label}>Name</Text>
                    <TextInput
                      style={styles.input}
                      value={createFormData.name}
                      onChangeText={(text) =>
                        setCreateFormData({...createFormData, name: text})
                      }
                      placeholder="Enter itinerary name"
                      placeholderTextColor="#6E7791"
                      autoFocus
                    />
                  </View>

                  <View>
                    <Text style={styles.label}>Icon</Text>
                    <DraggableScrollView contentContainerStyle={styles.iconContainer}>
                      {ITINERARY_ICONS.map((icon, index) => (
                        <TouchableOpacity
                          key={index}
                          style={[
                            styles.iconOption,
                            createFormData.icon === icon &&
                              styles.iconOptionSelected,
                          ]}
                          onPress={() =>
                            setCreateFormData({...createFormData, icon})
                          }
                        >
                          <Text style={styles.iconText}>{icon}</Text>
                        </TouchableOpacity>
                      ))}
                    </DraggableScrollView>
                  </View>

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
              </View>
            ) : (
              <>
                <View style={styles.listWrapper}>
                  <FlatList
                    data={itineraries}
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
                        icon="🗑️"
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
                        icon="➕"
                        label="Add"
                        variant="primary"
                        onPress={handleAddPress}
                        style={styles.bottomActionButton}
                      />
                      <Button
                        icon="✏️"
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
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlayContainer: {
    flex: 1,
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(8, 10, 18, 0.55)",
  },
  modalWrapper: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  modal: {
    backgroundColor: "rgba(26, 30, 45, 0.94)",
    ...BLUR_BACKDROP,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(93, 118, 203, 0.22)",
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
    color: "#FFF",
  },
  closeButton: {
    width: 32,
    height: 32,
    justifyContent: "center",
    alignItems: "center",
  },
  closeButtonText: {
    fontSize: 24,
    color: "#FFF",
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
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  itemActive: {
    backgroundColor: "rgba(76, 141, 255, 0.18)",
    borderColor: COLORS.accent,
  },
  itemSelected: {
    borderColor: COLORS.accent,
    borderWidth: 2,
    backgroundColor: COLORS.surfaceActive,
  },
  selectionIndicator: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.accent,
    backgroundColor: COLORS.accent,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  selectionCheckmark: {
    fontSize: 16,
    color: "#FFF",
    fontWeight: "bold",
  },
  icon: {
    fontSize: 32,
    marginRight: 16,
  },
  itemContent: {
    flex: 1,
  },
  name: {
    fontSize: 18,
    fontWeight: "600",
    color: "#FFF",
  },
  nameActive: {
    color: COLORS.accent,
  },
  currentLabel: {
    fontSize: 12,
    color: COLORS.accent,
    marginTop: 4,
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
  createContent: {
    flex: 1,
    padding: 24,
    paddingBottom: 24,
    justifyContent: "space-between",
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 8,
    color: "#FFF",
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    marginBottom: 24,
    backgroundColor: COLORS.surface,
    color: "#FFF",
  },
  iconContainer: {
    flexDirection: "row",
    marginBottom: 24,
    paddingVertical: 8,
  },
  iconOption: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.surface,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  iconOptionSelected: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  iconText: {
    fontSize: 24,
  },
  createActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 16,
    gap: 12,
  },
  createActionButton: {
    flex: 1,
  },
});
