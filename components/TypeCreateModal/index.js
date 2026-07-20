import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TextInput,
  StyleSheet,
} from 'react-native';
import { showAlert } from '../../utils/dialog';
import { useTypes } from '../TypeContext';
import Button from '../Button';
import RgbColorPicker, { toHex } from '../RgbColorPicker';
import { useTheme, useThemedStyles } from '../ThemeContext';
import { BLUR_BACKDROP } from '../../constants/theme';

const DEFAULT_RGB = { r: 255, g: 107, b: 107 }; // #FF6B6B

export default function TypeCreateModal({ visible, onClose, onTypeCreated }) {
  const { addCustomType, getAllTypes } = useTypes();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [typeName, setTypeName] = useState('');
  const [typeIcon, setTypeIcon] = useState('📍');
  const [rgb, setRgb] = useState(DEFAULT_RGB);

  const allTypes = getAllTypes();
  const hex = toHex(rgb);

  const resetForm = () => {
    setTypeName('');
    setTypeIcon('📍');
    setRgb(DEFAULT_RGB);
  };

  const handleCreate = () => {
    if (!typeName.trim()) {
      showAlert('Error', 'Please enter a type name');
      return;
    }

    const typeKey = typeName.trim().toLowerCase().replace(/\s+/g, '_');

    if (allTypes[typeKey]) {
      showAlert('Error', 'A type with this name already exists');
      return;
    }

    const newType = {
      label: typeName.trim(),
      icon: typeIcon || '📍',
      color: hex,
    };

    addCustomType(typeKey, newType);

    if (onTypeCreated) {
      onTypeCreated(typeKey);
    }

    resetForm();
    onClose();
  };

  const handleClose = () => {
    resetForm();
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
            placeholderTextColor={colors.textMuted}
          />

          <Text style={styles.label}>Icon (Emoji)</Text>
          <TextInput
            style={styles.input}
            value={typeIcon}
            onChangeText={setTypeIcon}
            placeholder="📍"
            placeholderTextColor={colors.textMuted}
            maxLength={2}
          />

          <Text style={styles.label}>Color</Text>
          <RgbColorPicker value={rgb} onChange={setRgb} />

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

const createStyles = (c) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: c.overlay,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    backgroundColor: c.modalBg,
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
    color: c.text,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 16,
    color: c.text,
  },
  input: {
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    backgroundColor: c.surface,
    color: c.text,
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
