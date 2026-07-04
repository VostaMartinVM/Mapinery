import React, {useState, useEffect} from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  TextInput,
  ScrollView,
} from "react-native";
import * as Location from "expo-location";
import {usePlaces} from "../PlaceContext";
import {useItineraries} from "../ItineraryContext";
import {useTypes} from "../TypeContext";
import styles from "./styles";

export default function AddPlaceButton({mapRegion, onClose, visible = false}) {
  const [modalVisible, setModalVisible] = useState(false);

  useEffect(() => {
    setModalVisible(visible);
  }, [visible]);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    type: "restaurant",
  });
  const {addPlace} = usePlaces();
  const {currentItineraryId} = useItineraries();
  const {getAllTypes} = useTypes();
  const allTypes = getAllTypes();

  const handleAddPlace = async () => {
    if (!formData.name.trim()) {
      alert("Please enter a place name");
      return;
    }

    if (!currentItineraryId) {
      alert("Please select or create an itinerary first before adding places.");
      return;
    }

    let latitude, longitude;
    if (mapRegion && mapRegion.latitude && mapRegion.longitude) {
      latitude = mapRegion.latitude;
      longitude = mapRegion.longitude;
    } else {
      try {
        const location = await Location.getCurrentPositionAsync({});
        latitude = location.coords.latitude;
        longitude = location.coords.longitude;
      } catch (error) {
        alert(
          "Unable to get location. Please center the map on the location and try again."
        );
        return;
      }
    }

    try {
      await addPlace({
        name: formData.name.trim(),
        description: formData.description.trim(),
        type: formData.type,
        latitude,
        longitude,
      }, currentItineraryId);

      setFormData({name: "", description: "", type: "restaurant"});
      setModalVisible(false);
      if (onClose) {
        onClose();
      }
    } catch (error) {
      console.error('Error adding place:', error);
      const errorMessage = error?.message || 'Failed to add place. Please try again.';
      alert(errorMessage);
    }
  };

  return (
    <Modal
      visible={modalVisible}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setModalVisible(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Add Place to Itinerary</Text>

          <Text style={styles.label}>Name *</Text>
          <TextInput
            style={styles.input}
            value={formData.name}
            onChangeText={(text) => setFormData({...formData, name: text})}
            placeholder="Enter place name"
            placeholderTextColor="#666"
          />

          <Text style={styles.label}>Type</Text>
          <View style={styles.typeSelector}>
            {Object.entries(allTypes).map(([type, typeInfo]) => {
              if (!typeInfo) return null;
              return (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.typeOption,
                    formData.type === type && typeInfo.color && {
                      backgroundColor: typeInfo.color,
                      opacity: 0.8,
                    },
                  ]}
                  onPress={() => setFormData({...formData, type})}
                >
                  <Text style={styles.typeOptionIcon}>{typeInfo.icon || '📍'}</Text>
                  <Text style={styles.typeOptionText}>{typeInfo.label || type}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={formData.description}
            onChangeText={(text) =>
              setFormData({...formData, description: text})
            }
            placeholder="Add a description (optional)"
            placeholderTextColor="#666"
            multiline
            numberOfLines={4}
          />

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={[styles.modalButton, styles.cancelButton]}
              onPress={() => setModalVisible(false)}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modalButton, styles.saveButton]}
              onPress={handleAddPlace}
            >
              <Text style={styles.saveButtonText}>Add Place</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}


