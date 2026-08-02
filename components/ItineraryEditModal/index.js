import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  StyleSheet,
  Animated,
} from 'react-native';
import { useItineraries } from '../ItineraryContext';
import Button from '../Button';
import ColorPicker, { toHex, hexToRgb } from '../ColorPicker';
import IconPicker from '../IconPicker';
import { showAlert } from '../../utils/dialog';
import { useTheme, useThemedStyles } from '../ThemeContext';
import { BLUR_BACKDROP } from '../../constants/theme';
import { nameValidationError } from '../../utils/validateName';

// Edit the name and icon of an existing itinerary. (Sharing lives in
// ShareModal, reached from the itinerary list.)
export default function ItineraryEditModal({ visible, onClose, itinerary }) {
  const { itineraries, updateItinerary, getRole } = useItineraries();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('📋');
  const [color, setColor] = useState({ r: 76, g: 141, b: 255 });

  // Same enter/exit animation as ItineraryListModal: overlay appears
  // instantly, content springs in (scale + fade) and fades out on close.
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

  useEffect(() => {
    if (visible && itinerary) {
      setName(itinerary.name || '');
      setIcon(itinerary.icon || '📋');
      setColor(hexToRgb(itinerary.color, { r: 76, g: 141, b: 255 }));
    }
  }, [visible, itinerary]);

  const handleSave = () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      showAlert('Error', 'Please enter an itinerary name');
      return;
    }
    const nameError = nameValidationError(trimmedName, 'Itinerary name');
    if (nameError) {
      showAlert('Error', nameError);
      return;
    }
    // Only your own itineraries count as a collision — see ItineraryListModal's
    // create-form check for why.
    const isDuplicate = itineraries.some(
      (it) =>
        it.id !== itinerary.id &&
        !it.isFavorites &&
        getRole(it) === 'owner' &&
        (it.name || '').trim().toLowerCase() === trimmedName.toLowerCase()
    );
    if (isDuplicate) {
      showAlert('Error', 'An itinerary with this name already exists');
      return;
    }
    updateItinerary(itinerary.id, {
      name: trimmedName,
      icon: icon.trim() || '📋',
      color: toHex(color),
    });
    onClose();
  };

  if (!itinerary) return null;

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
            {
              opacity: modalOpacity,
              transform: [{ scale: modalScale }],
            },
          ]}
          pointerEvents="box-none"
        >
          <View style={styles.modal}>
          <Text style={styles.title}>Edit Itinerary</Text>

          <ScrollView style={styles.scrollArea} showsVerticalScrollIndicator={false}>
            <Text style={styles.label}>Name</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Enter itinerary name"
              placeholderTextColor={colors.textMuted}
            />

            <Text style={styles.label}>Icon (Emoji)</Text>
            <IconPicker value={icon} onChange={setIcon} />

            <Text style={styles.label}>Color</Text>
            <ColorPicker value={color} onChange={setColor} />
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
        </Animated.View>
      </View>
    </Modal>
  );
}

const createStyles = (c) => StyleSheet.create({
  overlayContainer: {
    flex: 1,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: c.overlay,
  },
  modalWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    backgroundColor: c.modalBg,
    ...BLUR_BACKDROP,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: c.modalBorder,
    padding: 24,
    width: '85%',
    maxWidth: 400,
    // height + maxHeight together, not maxHeight alone: the inner
    // ScrollView (flex:1) needs a definite height to measure itself
    // against. On native (Yoga), maxHeight alone leaves that ambiguous and
    // the ScrollView can resolve to zero height — the fields disappear,
    // leaving just the title. Browsers' CSS flexbox tolerates maxHeight
    // alone, which is why this only showed up on a real device.
    height: '85%',
    maxHeight: '85%',
    // Without this, content taller than the fixed height above spills
    // past the modal's rounded card instead of scrolling within it —
    // the ScrollView needs a clipped, bounded box to actually scroll in.
    overflow: 'hidden',
  },
  scrollArea: {
    flex: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
    color: c.text,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 12,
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
    marginTop: 20,
    gap: 12,
  },
  actionButton: {
    flex: 1,
  },
});
