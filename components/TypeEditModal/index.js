import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TextInput,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { useTypes } from '../TypeContext';
import Button from '../Button';
import ColorPicker, { toHex, hexToRgb } from '../ColorPicker';
import IconPicker from '../IconPicker';
import { showAlert } from '../../utils/dialog';
import { useTheme, useThemedStyles } from '../ThemeContext';
import { BLUR_BACKDROP } from '../../constants/theme';
import { sanitizeTypeKey } from '../../utils/typeKey';
import { nameValidationError } from '../../utils/validateName';

const DEFAULT_RGB = { r: 255, g: 107, b: 107 };

// Edit an existing type's label/icon/color only — which itineraries it
// belongs to is managed separately (tap the type itself in Manage Types to
// expand its itinerary checklist in place) so this stays a quick, focused
// edit. The key (e.g. "restaurant") isn't editable here — renaming it would
// mean migrating every place that references it, so only the display label
// changes. Saving pushes the new label/icon/color to every itinerary this
// type currently belongs to, so it stays visually consistent everywhere.
export default function TypeEditModal({ visible, onClose, typeKey, type }) {
  const { getMyTypeLibrary, updateCustomType } = useTypes();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [label, setLabel] = useState('');
  const [icon, setIcon] = useState('📍');
  const [rgb, setRgb] = useState(DEFAULT_RGB);

  useEffect(() => {
    if (visible && type) {
      setLabel(type.label || '');
      setIcon(type.icon || '📍');
      setRgb(hexToRgb(type.color, DEFAULT_RGB));
    }
  }, [visible, type]);

  const handleSave = async () => {
    if (!label.trim()) {
      showAlert('Error', 'Please enter a type name');
      return;
    }
    const nameError = nameValidationError(label, 'Type name');
    if (nameError) {
      showAlert('Error', nameError);
      return;
    }
    // Same collision rule as creating a type: block renaming to a name that
    // would auto-generate another type's key, so two library rows can't end
    // up displaying the same name with different keys/icons/colors.
    const renamedKey = sanitizeTypeKey(label);
    if (renamedKey !== typeKey && getMyTypeLibrary().some((t) => t.key === renamedKey)) {
      showAlert('Error', 'A type with this name already exists');
      return;
    }
    const newData = {
      label: label.trim(),
      icon: icon.trim() || '📍',
      color: toHex(rgb),
    };
    const itineraryIds =
      getMyTypeLibrary().find((t) => t.key === typeKey)?.itineraryIds || [];
    await Promise.all(itineraryIds.map((id) => updateCustomType(typeKey, newData, id)));
    onClose();
  };

  if (!type) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <Text style={styles.title}>Edit Type</Text>

          <ScrollView style={styles.scrollArea} showsVerticalScrollIndicator={false}>
            <Text style={styles.label}>Type Name</Text>
            <TextInput
              style={styles.input}
              value={label}
              onChangeText={setLabel}
              placeholder="Enter type name"
              placeholderTextColor={colors.textMuted}
            />

            <Text style={styles.label}>Icon (Emoji)</Text>
            <IconPicker value={icon} onChange={setIcon} />

            <Text style={styles.label}>Color</Text>
            <ColorPicker value={rgb} onChange={setRgb} />
          </ScrollView>

          <View style={styles.actions}>
            <Button
              label="Cancel"
              variant="neutral"
              onPress={onClose}
              style={styles.actionButton}
            />
            <Button
              label="Save"
              variant="primary"
              onPress={handleSave}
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
    // height + maxHeight together, not maxHeight alone: see ItineraryEditModal
    // for why — on native, maxHeight alone left the inner ScrollView with
    // no definite height to fill, collapsing it to nothing.
    height: '80%',
    maxHeight: '80%',
    // Without this, content taller than the fixed height above spills
    // past the modal's rounded card instead of scrolling within it.
    overflow: 'hidden',
  },
  scrollArea: {
    flex: 1,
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
