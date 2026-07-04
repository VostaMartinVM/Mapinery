import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { usePlaces } from '../PlaceContext';
import { useItineraries } from '../ItineraryContext';
import { useTypes } from '../TypeContext';
import styles from './styles';

export default function MapTapHandler({ coordinate, onClose, onAdd }) {
  const [modalVisible, setModalVisible] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    type: 'restaurant',
  });
  const { addPlace } = usePlaces();
  const { currentItineraryId } = useItineraries();
  const { getAllTypes } = useTypes();
  const allTypes = getAllTypes();

  const handleAddPlace = async () => {
    if (!formData.name.trim()) {
      Alert.alert('Error', 'Please enter a place name');
      return;
    }

    if (!currentItineraryId) {
      Alert.alert('Error', 'Please select or create an itinerary first before adding places.');
      return;
    }

    try {
      const newPlace = await addPlace({
        name: formData.name.trim(),
        description: formData.description.trim(),
        type: formData.type,
        latitude: coordinate.latitude,
        longitude: coordinate.longitude,
      }, currentItineraryId);

      setModalVisible(false);
      if (onAdd && newPlace) {
        onAdd(newPlace);
      }
      if (onClose) {
        onClose();
      }
    } catch (error) {
      console.error('Error adding place:', error);
      const errorMessage = error?.message || 'Failed to add place. Please try again.';
      Alert.alert('Error', errorMessage);
    }
  };

  const handleCancel = () => {
    setModalVisible(false);
    if (onClose) {
      onClose();
    }
  };

  if (!coordinate) return null;

  return (
    <Modal
      visible={modalVisible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleCancel}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Add Place to Itinerary</Text>
          <Text style={styles.locationHint}>
            Location: {coordinate.latitude.toFixed(6)}, {coordinate.longitude.toFixed(6)}
          </Text>

          <Text style={styles.label}>Name *</Text>
          <TextInput
            style={styles.input}
            value={formData.name}
            onChangeText={(text) => setFormData({ ...formData, name: text })}
            placeholder="Enter place name"
            placeholderTextColor="#666"
            autoFocus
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
                    formData.type === type && typeInfo.color && { backgroundColor: typeInfo.color, opacity: 0.8 },
                  ]}
                  onPress={() => setFormData({ ...formData, type })}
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
            onChangeText={(text) => setFormData({ ...formData, description: text })}
            placeholder="Add a description (optional)"
            placeholderTextColor="#666"
            multiline
            numberOfLines={3}
          />

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={[styles.modalButton, styles.cancelButton]}
              onPress={handleCancel}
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


