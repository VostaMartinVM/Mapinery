import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert,
  Animated,
} from 'react-native';
import { useItineraries } from '../ItineraryContext';
import Button from '../Button';
import DraggableScrollView from '../DraggableScrollView';
import { ITINERARY_ICONS } from '../../constants/itineraryIcons';
import { COLORS, BLUR_BACKDROP, EMOJI_FONT } from '../../constants/theme';

// Edit the name and icon of an existing itinerary.
export default function ItineraryEditModal({ visible, onClose, itinerary }) {
  const { updateItinerary } = useItineraries();
  const [name, setName] = useState('');
  const [icon, setIcon] = useState(ITINERARY_ICONS[0]);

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
      setIcon(itinerary.icon || ITINERARY_ICONS[0]);
    }
  }, [visible, itinerary]);

  // Show the itinerary's current icon even if it's not in the preset list
  const iconOptions = ITINERARY_ICONS.includes(icon)
    ? ITINERARY_ICONS
    : [icon, ...ITINERARY_ICONS];

  const handleSave = () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter an itinerary name');
      return;
    }
    updateItinerary(itinerary.id, { name: name.trim(), icon });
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

          <Text style={styles.label}>Name</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Enter itinerary name"
            placeholderTextColor="#6E7791"
          />

          <Text style={styles.label}>Icon</Text>
          <DraggableScrollView contentContainerStyle={styles.iconContainer}>
            {iconOptions.map((option, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.iconOption,
                  icon === option && styles.iconOptionSelected,
                ]}
                onPress={() => setIcon(option)}
              >
                <Text style={styles.iconText}>{option}</Text>
              </TouchableOpacity>
            ))}
          </DraggableScrollView>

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

const styles = StyleSheet.create({
  overlayContainer: {
    flex: 1,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(8, 10, 18, 0.55)',
  },
  modalWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    backgroundColor: 'rgba(26, 30, 45, 0.94)',
    ...BLUR_BACKDROP,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(93, 118, 203, 0.22)',
    padding: 24,
    width: '85%',
    maxWidth: 400,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
    color: COLORS.text,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 12,
    color: COLORS.text,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    backgroundColor: COLORS.surface,
    color: COLORS.text,
  },
  iconContainer: {
    flexDirection: 'row',
    paddingVertical: 8,
  },
  iconOption: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  iconOptionSelected: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  iconText: {
    ...EMOJI_FONT,
    fontSize: 24,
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
