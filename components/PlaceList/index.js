import React from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
} from 'react-native';
import { usePlaces } from '../PlaceContext';
import { PLACE_TYPES } from '../../constants/placeTypes';
import styles from './styles';

export default function PlaceList({ onPlaceSelect }) {
  const { places, selectedPlace, updatePlace, deletePlace, selectPlace } = usePlaces();
  const [editModalVisible, setEditModalVisible] = React.useState(false);
  const [editingPlace, setEditingPlace] = React.useState(null);
  const [editForm, setEditForm] = React.useState({ name: '', description: '', type: 'restaurant' });

  const handlePlacePress = (place) => {
    selectPlace(place);
    onPlaceSelect(place);
  };

  const handleEdit = (place) => {
    setEditingPlace(place);
    setEditForm({
      name: place.name || '',
      description: place.description || '',
      type: place.type || 'restaurant',
    });
    setEditModalVisible(true);
  };

  const handleSaveEdit = () => {
    if (editingPlace) {
      updatePlace(editingPlace.id, editForm);
      setEditModalVisible(false);
      setEditingPlace(null);
    }
  };

  const handleDelete = (place) => {
    deletePlace(place.id);
    if (selectedPlace?.id === place.id) {
      onPlaceSelect(null);
    }
  };

  const renderPlaceItem = ({ item }) => {
    const placeType = PLACE_TYPES[item.type] || PLACE_TYPES.other;
    const isSelected = selectedPlace?.id === item.id;

    return (
      <TouchableOpacity
        style={[styles.placeItem, isSelected && styles.selectedPlaceItem]}
        onPress={() => handlePlacePress(item)}
        activeOpacity={0.7}
      >
        <View style={[styles.placeTypeIndicator, { backgroundColor: placeType.color }]}>
          <Text style={styles.placeTypeIcon}>{placeType.icon}</Text>
        </View>
        <View style={styles.placeContent}>
          <Text style={styles.placeName}>{item.name || 'Unnamed Place'}</Text>
          <Text style={styles.placeTypeLabel}>{placeType.label}</Text>
          {item.description ? (
            <Text style={styles.placeDescription} numberOfLines={2}>
              {item.description}
            </Text>
          ) : null}
        </View>
        <View style={styles.placeActions}>
          <TouchableOpacity
            style={styles.editButton}
            onPress={() => handleEdit(item)}
          >
            <Text style={styles.editButtonText}>✏️</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => handleDelete(item)}
          >
            <Text style={styles.deleteButtonText}>🗑️</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Itinerary</Text>
        <Text style={styles.headerSubtitle}>{places.length} places</Text>
      </View>
      {places.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No places yet</Text>
          <Text style={styles.emptySubtext}>Add places from the map to your itinerary</Text>
        </View>
      ) : (
        <FlatList
          data={places}
          renderItem={renderPlaceItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      <Modal
        visible={editModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit Place</Text>
            
            <Text style={styles.label}>Name</Text>
            <TextInput
              style={styles.input}
              value={editForm.name}
              onChangeText={(text) => setEditForm({ ...editForm, name: text })}
              placeholder="Place name"
            />

            <Text style={styles.label}>Type</Text>
            <View style={styles.typeSelector}>
              {Object.keys(PLACE_TYPES).map((type) => {
                const typeInfo = PLACE_TYPES[type];
                return (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.typeOption,
                      editForm.type === type && { backgroundColor: typeInfo.color, opacity: 0.8 },
                    ]}
                    onPress={() => setEditForm({ ...editForm, type })}
                  >
                    <Text style={styles.typeOptionIcon}>{typeInfo.icon}</Text>
                    <Text style={styles.typeOptionText}>{typeInfo.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={editForm.description}
              onChangeText={(text) => setEditForm({ ...editForm, description: text })}
              placeholder="Add a description..."
              multiline
              numberOfLines={4}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setEditModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton]}
                onPress={handleSaveEdit}
              >
                <Text style={styles.saveButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}


