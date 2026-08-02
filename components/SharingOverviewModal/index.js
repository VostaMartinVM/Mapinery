import React, {useState, useEffect, useRef, useMemo} from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Animated,
} from "react-native";
import {Feather} from "@expo/vector-icons";
import {useItineraries} from "../ItineraryContext";
import firestoreService from "../../utils/firebase";
import {showConfirm} from "../../utils/dialog";
import EmojiGlyph from "../EmojiGlyph";
import {useTheme, useThemedStyles} from "../ThemeContext";
import {BLUR_BACKDROP, EMOJI_FONT} from "../../constants/theme";

const ROLE_LABELS = {editor: "Editor", guest: "Guest"};

// One place to see everything you've shared, across every itinerary you
// own, instead of opening ShareModal one itinerary at a time: who has
// access to what, and a quick way to remove them. Inviting new people still
// happens in ShareModal (opened per itinerary from ItineraryListModal) —
// this view is about seeing and revoking existing access at a glance.
export default function SharingOverviewModal({visible, onClose}) {
  const {itineraries, getRole} = useItineraries();
  const {colors} = useTheme();
  const styles = useThemedStyles(createStyles);
  const [pendingByItinerary, setPendingByItinerary] = useState({});
  const [busyKey, setBusyKey] = useState(null); // `${itineraryId}:${uid}` while removing
  const [error, setError] = useState(null);

  const modalScale = useRef(new Animated.Value(0.8)).current;
  const modalOpacity = useRef(new Animated.Value(0)).current;
  const [renderModal, setRenderModal] = useState(false);

  useEffect(() => {
    if (visible) {
      setError(null);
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

  const ownedItineraries = useMemo(
    () => itineraries.filter((it) => !it.isFavorites && !it.isAll && getRole(it) === "owner"),
    [itineraries, getRole]
  );
  const ownedIdsKey = ownedItineraries.map((it) => it.id).join(",");

  // Pending invites are per-itinerary subscriptions — set one up for every
  // itinerary you own while this is open, torn down together on close.
  useEffect(() => {
    if (!visible || ownedItineraries.length === 0) {
      setPendingByItinerary({});
      return;
    }
    const unsubs = ownedItineraries.map((it) =>
      firestoreService.subscribeToItineraryInvites(it.id, (invites) => {
        setPendingByItinerary((prev) => ({...prev, [it.id]: invites}));
      })
    );
    return () => unsubs.forEach((u) => u());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, ownedIdsKey]);

  const sharedItineraries = ownedItineraries
    .map((it) => ({
      itinerary: it,
      members: (it.memberIds || [])
        .filter((uid) => uid !== it.ownerId)
        .map((uid) => ({
          uid,
          email: it.memberEmails?.[uid] || "Unknown member",
          role: ROLE_LABELS[it.roles?.[uid]] || "Guest",
        })),
      pending: pendingByItinerary[it.id] || [],
    }))
    .filter(({members, pending}) => members.length > 0 || pending.length > 0);

  const handleRemoveMember = async (itinerary, memberUid) => {
    const key = `${itinerary.id}:${memberUid}`;
    if (busyKey) return;
    setBusyKey(key);
    setError(null);
    try {
      await firestoreService.removeMember(itinerary, memberUid);
    } catch (err) {
      setError(err?.message || "Could not remove member.");
    } finally {
      setBusyKey(null);
    }
  };

  // Removing someone revokes their read access — any places they'd
  // favorited from this itinerary will disappear from their own Favorites
  // too (their client cleans up the now-dangling favorite next time it
  // loads; there's no way to warn them ahead of time, so warn here instead).
  const confirmRemoveMember = (itinerary, member) => {
    showConfirm(
      "Remove Member",
      `Remove ${member.email} from "${itinerary.name}"? They'll lose access, and any of its places they've favorited will disappear from their Favorites.`,
      () => handleRemoveMember(itinerary, member.uid),
      {confirmText: "Remove", destructive: true}
    );
  };

  const handleCancelInvite = async (invite) => {
    try {
      await firestoreService.deleteInvite(invite.id);
    } catch (err) {
      setError(err?.message || "Could not cancel invite.");
    }
  };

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
          <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose} />
        )}
        <Animated.View
          style={[
            styles.modalWrapper,
            {opacity: modalOpacity, transform: [{scale: modalScale}]},
          ]}
          pointerEvents="box-none"
        >
          <View style={styles.modal}>
            <View style={styles.header}>
              <Text style={styles.title}>Sharing</Text>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Feather name="x" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.content}
              contentContainerStyle={styles.contentContainer}
              showsVerticalScrollIndicator={false}
            >
              {sharedItineraries.length === 0 ? (
                <Text style={styles.emptyText}>
                  You haven't shared any itineraries yet. Open an itinerary's share
                  button to invite someone.
                </Text>
              ) : (
                sharedItineraries.map(({itinerary, members, pending}) => (
                  <View key={itinerary.id} style={styles.itineraryBlock}>
                    <View style={styles.itineraryHeader}>
                      <EmojiGlyph
                        emoji={itinerary.icon || "📋"}
                        size={16}
                        textStyle={styles.itineraryIcon}
                        imageStyle={styles.itineraryIconImage}
                      />
                      <Text style={styles.itineraryName} numberOfLines={1}>
                        {itinerary.name}
                      </Text>
                    </View>

                    {members.map((m) => (
                      <View key={m.uid} style={styles.memberRow}>
                        <Text style={styles.memberEmail} numberOfLines={1}>
                          {m.email}
                        </Text>
                        <Text style={styles.memberRole}>{m.role}</Text>
                        <TouchableOpacity
                          onPress={() => confirmRemoveMember(itinerary, m)}
                          disabled={busyKey === `${itinerary.id}:${m.uid}`}
                          hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
                        >
                          <Feather name="x" size={16} color={colors.danger} />
                        </TouchableOpacity>
                      </View>
                    ))}
                    {pending.map((inv) => (
                      <View key={inv.id} style={styles.memberRow}>
                        <Text style={styles.memberEmail} numberOfLines={1}>
                          {inv.email}
                        </Text>
                        <Text style={styles.memberPending}>
                          {ROLE_LABELS[inv.role]} · pending
                        </Text>
                        <TouchableOpacity
                          onPress={() => handleCancelInvite(inv)}
                          hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
                        >
                          <Feather name="x" size={16} color={colors.danger} />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                ))
              )}

              {error ? <Text style={styles.errorText}>{error}</Text> : null}
            </ScrollView>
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
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: c.overlay,
  },
  modalWrapper: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  modal: {
    backgroundColor: c.modalBg,
    ...BLUR_BACKDROP,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: c.modalBorder,
    width: "85%",
    maxWidth: 400,
    height: "55%",
    maxHeight: "55%",
    overflow: "hidden",
    flexDirection: "column",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 24,
    paddingBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: c.text,
  },
  closeButton: {
    width: 32,
    height: 32,
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  emptyText: {
    fontSize: 14,
    color: c.textMuted,
    lineHeight: 20,
    textAlign: "center",
    marginTop: 24,
  },
  itineraryBlock: {
    marginBottom: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
    padding: 14,
  },
  itineraryHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  itineraryIcon: {
    ...EMOJI_FONT,
    fontSize: 16,
    marginRight: 10,
  },
  // Flag emoji render as a real <Image> inside EmojiGlyph, not the <Text>
  // that itineraryIcon styles — needs its own spacing to match.
  itineraryIconImage: {
    marginRight: 10,
  },
  itineraryName: {
    fontSize: 15,
    fontWeight: "700",
    color: c.text,
    flexShrink: 1,
  },
  memberRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 6,
  },
  memberEmail: {
    flex: 1,
    fontSize: 14,
    color: c.text,
  },
  memberRole: {
    fontSize: 12,
    color: c.textSecondary,
  },
  memberPending: {
    fontSize: 12,
    color: c.textMuted,
    fontStyle: "italic",
  },
  errorText: {
    fontSize: 13,
    color: c.danger,
    marginTop: 8,
  },
});
