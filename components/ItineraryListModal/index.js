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
  ScrollView,
  Dimensions,
  Animated,
} from "react-native";
import {useItineraries} from "../ItineraryContext";

const {width: SCREEN_WIDTH, height: SCREEN_HEIGHT} = Dimensions.get("window");

const ITINERARY_ICONS = [
  "📋",
  "🗺️",
  "✈️",
  "🏖️",
  "🏔️",
  "🏙️",
  "🌆",
  "🎯",
  "🎨",
  "🍽️",
  "☕",
  "🏨",
  "🛍️",
  "🎭",
  "🏛️",
  "🌉",
  "🌴",
  "❄️",
  "🌸",
  "🍂",
  "⭐",
  "❤️",
  "💙",
  "💚",
];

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
                      placeholderTextColor="#666"
                      autoFocus
                    />
                  </View>

                  <View>
                    <Text style={styles.label}>Icon</Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.iconContainer}
                    >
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
                    </ScrollView>
                  </View>

                  <View style={styles.createActions}>
                    <TouchableOpacity
                      style={[styles.button, styles.cancelButton]}
                      onPress={handleCancelCreate}
                    >
                      <Text style={styles.cancelButtonText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.button, styles.createButton]}
                      onPress={handleCreate}
                    >
                      <Text style={styles.createButtonText}>Create</Text>
                    </TouchableOpacity>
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
                      <TouchableOpacity
                        style={[
                          styles.bottomActionButton,
                          styles.deleteActionButton,
                        ]}
                        onPress={handleDeleteSelected}
                        disabled={selectedItineraries.size === 0}
                      >
                        <Text style={styles.bottomActionButtonText}>
                          🗑️ Delete
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.bottomActionButton,
                          styles.cancelActionButton,
                        ]}
                        onPress={handleCancelEdit}
                      >
                        <Text style={styles.bottomActionButtonText}>
                          Cancel
                        </Text>
                      </TouchableOpacity>
                    </>
                  ) : (
                    <>
                      <TouchableOpacity
                        style={[
                          styles.bottomActionButton,
                          styles.addActionButton,
                        ]}
                        onPress={handleAddPress}
                      >
                        <Text style={styles.bottomActionButtonText}>
                          ➕ Add
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.bottomActionButton,
                          styles.editActionButton,
                        ]}
                        onPress={handleEditPress}
                      >
                        <Text style={styles.bottomActionButtonText}>
                          ✏️ Edit
                        </Text>
                      </TouchableOpacity>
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
    backgroundColor: "rgba(0, 0, 0, 0.7)",
  },
  modalWrapper: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  modal: {
    backgroundColor: "#1E1E1E",
    borderRadius: 16,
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
    backgroundColor: "#2C2C2C",
    borderWidth: 1,
    borderColor: "#333",
  },
  itemActive: {
    backgroundColor: "#2C3E50",
    borderColor: "#007AFF",
  },
  itemSelected: {
    borderColor: "#007AFF",
    borderWidth: 2,
    backgroundColor: "#2A2A3A",
  },
  selectionIndicator: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#007AFF",
    backgroundColor: "#007AFF",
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
    color: "#007AFF",
  },
  currentLabel: {
    fontSize: 12,
    color: "#007AFF",
    marginTop: 4,
  },
  bottomActions: {
    flexDirection: "row",
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 24,
    gap: 8,
    backgroundColor: "#1E1E1E",
  },
  bottomActionButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  addActionButton: {
    backgroundColor: "#007AFF",
  },
  editActionButton: {
    backgroundColor: "#007AFF",
  },
  deleteActionButton: {
    backgroundColor: "#FF5252",
  },
  cancelActionButton: {
    backgroundColor: "#2C2C2C",
  },
  bottomActionButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFF",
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
    borderColor: "#444",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 24,
    backgroundColor: "#2C2C2C",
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
    backgroundColor: "#2C2C2C",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    borderWidth: 1,
    borderColor: "#444",
  },
  iconOptionSelected: {
    backgroundColor: "#007AFF",
    borderColor: "#007AFF",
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
  button: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    alignItems: "center",
  },
  cancelButton: {
    backgroundColor: "#2C2C2C",
  },
  createButton: {
    backgroundColor: "#007AFF",
  },
  cancelButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "600",
  },
  createButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "600",
  },
});
