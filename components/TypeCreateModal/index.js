import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { showAlert } from '../../utils/dialog';
import { useTypes } from '../TypeContext';
import { useAuth } from '../AuthContext';
import firestoreService from '../../utils/firebase';
import { sanitizeTypeKey } from '../../utils/typeKey';
import { nameValidationError } from '../../utils/validateName';
import Button from '../Button';
import ColorPicker, { toHex, hexToRgb } from '../ColorPicker';
import IconPicker from '../IconPicker';
import EmojiGlyph from '../EmojiGlyph';
import { useTheme, useThemedStyles } from '../ThemeContext';
import { BLUR_BACKDROP } from '../../constants/theme';

const DEFAULT_RGB = { r: 255, g: 107, b: 107 }; // #FF6B6B

// Three modes in one form, since they're all "type name/icon/color":
//  - normal create (default): `itineraryIds` is just the default pre-checked
//    selection — the checklist lets it be broadened to any itinerary the
//    user owns.
//  - request (`requestForItinerary` set): an editor on a shared itinerary
//    doesn't own it, so there's no checklist — submitting sends a request to
//    the owner instead of writing the type directly.
//  - review (`reviewRequest` set): the owner opens a pending request
//    pre-filled with what the editor asked for, can still change anything
//    (including which of their own itineraries it goes into) before
//    Accepting, or Reject with an optional note back to the requester.
export default function TypeCreateModal({
  visible,
  onClose,
  onTypeCreated,
  itineraryIds,
  requestForItinerary,
  reviewRequest,
}) {
  const { addCustomType, getMyTypeLibrary, getManageableItineraries } = useTypes();
  const { user } = useAuth();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [typeName, setTypeName] = useState('');
  const [typeIcon, setTypeIcon] = useState('📍');
  const [rgb, setRgb] = useState(DEFAULT_RGB);
  const [selectedItineraryIds, setSelectedItineraryIds] = useState(() => new Set());
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [requestUsage, setRequestUsage] = useState(null);

  const isRequestMode = !!requestForItinerary;
  const isReviewMode = !!reviewRequest;

  const manageableItineraries = getManageableItineraries();
  const hex = toHex(rgb);

  useEffect(() => {
    if (!visible) return;
    setNote('');
    if (reviewRequest) {
      setTypeName(reviewRequest.label || '');
      setTypeIcon(reviewRequest.icon || '📍');
      setRgb(hexToRgb(reviewRequest.color, DEFAULT_RGB));
      setSelectedItineraryIds(new Set([reviewRequest.itineraryId].filter(Boolean)));
    } else {
      setTypeName('');
      setTypeIcon('📍');
      setRgb(DEFAULT_RGB);
      const defaults = (Array.isArray(itineraryIds) ? itineraryIds : [itineraryIds]).filter(Boolean);
      setSelectedItineraryIds(new Set(defaults));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, reviewRequest?.id, itineraryIds]);

  // Surfaced up front in request mode so the limit doesn't come as a
  // surprise only after filling out the whole form.
  useEffect(() => {
    if (!visible || !requestForItinerary) {
      setRequestUsage(null);
      return;
    }
    firestoreService.getTypeRequestUsageToday().then(setRequestUsage);
  }, [visible, requestForItinerary]);

  const resetForm = () => {
    setTypeName('');
    setTypeIcon('📍');
    setRgb(DEFAULT_RGB);
    setNote('');
  };

  const toggleItinerary = (id) => {
    setSelectedItineraryIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSendRequest = async () => {
    if (!typeName.trim()) {
      showAlert('Error', 'Please enter a type name');
      return;
    }
    const nameError = nameValidationError(typeName, 'Type name');
    if (nameError) {
      showAlert('Error', nameError);
      return;
    }
    setBusy(true);
    try {
      await firestoreService.createTypeRequest(
        requestForItinerary,
        { label: typeName.trim(), icon: typeIcon || '📍', color: hex },
        user?.email || '',
        user?.displayName || ''
      );
      resetForm();
      onClose();
    } catch (err) {
      showAlert('Error', err?.message || 'Could not send request.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreate = () => {
    if (!typeName.trim()) {
      showAlert('Error', 'Please enter a type name');
      return;
    }

    const nameError = nameValidationError(typeName, 'Type name');
    if (nameError) {
      showAlert('Error', nameError);
      return;
    }

    const targets = Array.from(selectedItineraryIds);
    if (targets.length === 0) {
      showAlert('Error', 'Select at least one itinerary for this type');
      return;
    }

    const typeKey = sanitizeTypeKey(typeName);

    if (getMyTypeLibrary().some((t) => t.key === typeKey)) {
      showAlert('Error', 'A type with this name already exists');
      return;
    }

    const newType = {
      label: typeName.trim(),
      icon: typeIcon || '📍',
      color: hex,
    };

    addCustomType(typeKey, newType, targets);

    if (onTypeCreated) {
      onTypeCreated(typeKey);
    }

    resetForm();
    onClose();
  };

  const handleAcceptRequest = async () => {
    if (!typeName.trim()) {
      showAlert('Error', 'Please enter a type name');
      return;
    }
    const nameError = nameValidationError(typeName, 'Type name');
    if (nameError) {
      showAlert('Error', nameError);
      return;
    }
    const targets = Array.from(selectedItineraryIds);
    if (targets.length === 0) {
      showAlert('Error', 'Select at least one itinerary for this type');
      return;
    }
    const typeKey = sanitizeTypeKey(typeName);
    if (getMyTypeLibrary().some((t) => t.key === typeKey)) {
      showAlert(
        'Error',
        'A type with this name already exists — rename it, or reject the request and check the existing type into this itinerary instead.'
      );
      return;
    }
    setBusy(true);
    try {
      await addCustomType(typeKey, { label: typeName.trim(), icon: typeIcon || '📍', color: hex }, targets);
      await firestoreService.resolveTypeRequest(reviewRequest.id, 'accepted', note.trim() || null);
      resetForm();
      onClose();
    } catch (err) {
      showAlert('Error', err?.message || 'Could not accept request.');
    } finally {
      setBusy(false);
    }
  };

  const handleRejectRequest = async () => {
    setBusy(true);
    try {
      await firestoreService.resolveTypeRequest(reviewRequest.id, 'rejected', note.trim() || null);
      resetForm();
      onClose();
    } catch (err) {
      showAlert('Error', err?.message || 'Could not reject request.');
    } finally {
      setBusy(false);
    }
  };

  const title = isReviewMode ? 'Review Type Request' : isRequestMode ? 'Request New Type' : 'Create New Type';

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <Text style={styles.title}>{title}</Text>
          {isReviewMode && (
            <Text style={styles.subtitle} numberOfLines={1}>
              Requested by {reviewRequest.requesterName || reviewRequest.requesterEmail}
            </Text>
          )}
          {isRequestMode && (
            <Text
              style={[styles.subtitle, requestUsage && styles.subtitleTight]}
              numberOfLines={1}
            >
              For {requestForItinerary.icon} {requestForItinerary.name}
            </Text>
          )}
          {isRequestMode && requestUsage && (
            <Text
              style={[
                styles.subtitle,
                requestUsage.count >= requestUsage.limit && styles.subtitleWarning,
              ]}
            >
              {requestUsage.count >= requestUsage.limit
                ? `You've used all ${requestUsage.limit} type requests for today.`
                : `${requestUsage.count} of ${requestUsage.limit} requests used today`}
            </Text>
          )}

          <ScrollView style={styles.scrollArea} showsVerticalScrollIndicator={false}>
            <Text style={styles.label}>Type Name</Text>
            <TextInput
              style={styles.input}
              value={typeName}
              onChangeText={setTypeName}
              placeholder="Enter type name"
              placeholderTextColor={colors.textMuted}
            />

            <Text style={styles.label}>Icon (Emoji)</Text>
            <IconPicker value={typeIcon} onChange={setTypeIcon} />

            <Text style={styles.label}>Color</Text>
            <ColorPicker value={rgb} onChange={setRgb} />

            {!isRequestMode && (
              <>
                <Text style={styles.label}>Itineraries</Text>
                {manageableItineraries.length === 0 ? (
                  <Text style={styles.emptyHint}>
                    You don't manage any itineraries yet.
                  </Text>
                ) : (
                  manageableItineraries.map((itinerary) => {
                    const isSelected = selectedItineraryIds.has(itinerary.id);
                    return (
                      <TouchableOpacity
                        key={itinerary.id}
                        style={styles.itineraryRow}
                        onPress={() => toggleItinerary(itinerary.id)}
                        activeOpacity={0.7}
                      >
                        <Feather
                          name={isSelected ? 'check-square' : 'square'}
                          size={18}
                          color={isSelected ? colors.accent : colors.textMuted}
                          style={styles.itineraryCheckbox}
                        />
                        <EmojiGlyph
                          emoji={itinerary.icon || '📋'}
                          size={16}
                          textStyle={styles.itineraryRowIcon}
                          imageStyle={styles.itineraryRowIconImage}
                        />
                        <Text style={styles.itineraryRowText} numberOfLines={1}>
                          {itinerary.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })
                )}
              </>
            )}

            {isReviewMode && (
              <>
                <Text style={styles.label}>Note back to them (optional)</Text>
                <TextInput
                  style={[styles.input, styles.noteInput]}
                  value={note}
                  onChangeText={setNote}
                  placeholder="e.g. why you rejected it, or that you used an existing type instead"
                  placeholderTextColor={colors.textMuted}
                  multiline
                />
              </>
            )}
          </ScrollView>

          <View style={styles.actions}>
            {isReviewMode ? (
              <>
                <Button
                  label="Reject"
                  variant="danger"
                  onPress={handleRejectRequest}
                  disabled={busy}
                  style={styles.actionButton}
                />
                <Button
                  label="Accept"
                  variant="primary"
                  onPress={handleAcceptRequest}
                  disabled={busy}
                  style={styles.actionButton}
                />
              </>
            ) : (
              <>
                <Button
                  label="Cancel"
                  variant="neutral"
                  onPress={handleClose}
                  style={styles.actionButton}
                />
                <Button
                  label={isRequestMode ? 'Send Request' : 'Create'}
                  variant="primary"
                  onPress={isRequestMode ? handleSendRequest : handleCreate}
                  disabled={busy || (isRequestMode && requestUsage?.count >= requestUsage?.limit)}
                  style={styles.actionButton}
                />
              </>
            )}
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
    marginBottom: 4,
    textAlign: 'center',
    color: c.text,
  },
  subtitle: {
    fontSize: 13,
    color: c.textSecondary,
    textAlign: 'center',
    marginBottom: 20,
  },
  subtitleWarning: {
    color: c.danger,
    fontWeight: '600',
  },
  subtitleTight: {
    marginBottom: 4,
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
  noteInput: {
    minHeight: 70,
    textAlignVertical: 'top',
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
  emptyHint: {
    fontSize: 13,
    color: c.textMuted,
    fontStyle: 'italic',
  },
  itineraryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  itineraryCheckbox: {
    marginRight: 10,
  },
  itineraryRowIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  // Flag emoji render as a real <Image> inside EmojiGlyph, not the <Text>
  // that itineraryRowIcon styles — needs its own spacing to match.
  itineraryRowIconImage: {
    marginRight: 8,
  },
  itineraryRowText: {
    flex: 1,
    fontSize: 15,
    color: c.text,
  },
});
