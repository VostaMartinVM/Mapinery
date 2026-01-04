import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { useTypes } from '../TypeContext';

const COLOR_OPTIONS = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8', '#95A5A6',
  '#FFD93D', '#6BCB77', '#4D96FF', '#9B59B6', '#E17055', '#00B894',
  '#FD79A8', '#FDCB6E', '#E84393', '#00CEC9', '#A29BFE', '#6C5CE7',
];

export default function TypeCreateModal({ visible, onClose, onTypeCreated }) {
  const { addCustomType, getAllTypes } = useTypes();
  const [typeName, setTypeName] = useState('');
  const [typeIcon, setTypeIcon] = useState('📍');
  const [selectedColor, setSelectedColor] = useState(COLOR_OPTIONS[0]);

  const allTypes = getAllTypes();

  const handleCreate = () => {
    if (!typeName.trim()) {
      Alert.alert('Error', 'Please enter a type name');
      return;
    }

    // Generate a key from the type name (lowercase, replace spaces with underscores)
    const typeKey = typeName.trim().toLowerCase().replace(/\s+/g, '_');

    // Check if type already exists
    if (allTypes[typeKey]) {
      Alert.alert('Error', 'A type with this name already exists');
      return;
    }

    // Create the new type
    const newType = {
      label: typeName.trim(),
      icon: typeIcon || '📍',
      color: selectedColor,
    };

    addCustomType(typeKey, newType);

    // Call the callback if provided (to select the newly created type)
    if (onTypeCreated) {
      onTypeCreated(typeKey);
    }

    // Reset form
    setTypeName('');
    setTypeIcon('📍');
    setSelectedColor(COLOR_OPTIONS[0]);
    onClose();
  };

  const handleClose = () => {
    setTypeName('');
    setTypeIcon('📍');
    setSelectedColor(COLOR_OPTIONS[0]);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <Text style={styles.title}>Create New Type</Text>

          <Text style={styles.label}>Type Name</Text>
          <TextInput
            style={styles.input}
            value={typeName}
            onChangeText={setTypeName}
            placeholder="Enter type name (e.g., Museum, Park)"
            placeholderTextColor="#666"
          />

          <Text style={styles.label}>Icon (Emoji)</Text>
          <TextInput
            style={styles.input}
            value={typeIcon}
            onChangeText={setTypeIcon}
            placeholder="📍"
            placeholderTextColor="#666"
            maxLength={2}
          />

          <Text style={styles.label}>Color</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.colorContainer}
          >
            {COLOR_OPTIONS.map((color, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.colorOption,
                  { backgroundColor: color },
                  selectedColor === color && styles.colorOptionSelected,
                ]}
                onPress={() => setSelectedColor(color)}
              >
                {selectedColor === color && (
                  <Text style={styles.checkmark}>✓</Text>
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.button, styles.cancelButton]}
              onPress={handleClose}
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
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 24,
    width: '85%',
    maxWidth: 400,
    maxHeight: '80%',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 24,
    textAlign: 'center',
    color: '#FFF',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 16,
    color: '#FFF',
  },
  input: {
    borderWidth: 1,
    borderColor: '#444',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#2C2C2C',
    color: '#FFF',
  },
  colorContainer: {
    flexDirection: 'row',
    paddingVertical: 8,
    marginBottom: 8,
  },
  colorOption: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginRight: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorOptionSelected: {
    borderColor: '#FFF',
  },
  checkmark: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24,
  },
  button: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#2C2C2C',
    marginRight: 12,
  },
  createButton: {
    backgroundColor: '#007AFF',
  },
  cancelButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  createButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

