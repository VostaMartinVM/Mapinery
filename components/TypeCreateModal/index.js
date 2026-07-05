import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert,
} from 'react-native';
import { useTypes } from '../TypeContext';
import Button from '../Button';
import DraggableScrollView from '../DraggableScrollView';
import { COLORS, BLUR_BACKDROP } from '../../constants/theme';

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

    const typeKey = typeName.trim().toLowerCase().replace(/\s+/g, '_');

    if (allTypes[typeKey]) {
      Alert.alert('Error', 'A type with this name already exists');
      return;
    }

    const newType = {
      label: typeName.trim(),
      icon: typeIcon || '📍',
      color: selectedColor,
    };

    addCustomType(typeKey, newType);

    if (onTypeCreated) {
      onTypeCreated(typeKey);
    }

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
          <DraggableScrollView contentContainerStyle={styles.colorContainer}>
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
          </DraggableScrollView>

          <View style={styles.actions}>
            <Button
              label="Cancel"
              variant="neutral"
              onPress={handleClose}
              style={styles.actionButton}
            />
            <Button
              label="Create"
              variant="primary"
              onPress={handleCreate}
              style={styles.actionButton}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(8, 10, 18, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    backgroundColor: 'rgba(26, 30, 45, 0.94)',
    ...BLUR_BACKDROP,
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
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    backgroundColor: COLORS.surface,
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
    gap: 12,
  },
  actionButton: {
    flex: 1,
  },
});

