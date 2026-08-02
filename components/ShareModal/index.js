import React, {useState, useEffect, useRef} from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  StyleSheet,
  Animated,
} from "react-native";
import {Feather} from "@expo/vector-icons";
import {useItineraries} from "../ItineraryContext";
import {usePlaces} from "../PlaceContext";
import {useTypes} from "../TypeContext";
import {useAuth} from "../AuthContext";
import firestoreService from "../../utils/firebase";
import {showConfirm} from "../../utils/dialog";
import Button from "../Button";
import EmojiGlyph from "../EmojiGlyph";
import {useTheme, useThemedStyles} from "../ThemeContext";
import {BLUR_BACKDROP, EMOJI_FONT} from "../../constants/theme";

const ROLE_LABELS = {editor: "Editor", guest: "Guest"};

// Share an itinerary: invite people by email as Editor or Guest, see and
// manage members and pending invites. For itineraries shared WITH you it
// shows your role and lets you leave. Same dimensions as ItineraryListModal.
export default function ShareModal({visible, onClose, itineraryId}) {
  const {itineraries, getRole} = useItineraries();
  const {places, isFavorite} = usePlaces();
  const {getTypesForItinerary, addCustomType} = useTypes();
  const {user} = useAuth();
  const {colors} = useTheme();
  const styles = useThemedStyles(createStyles);

  // Always read the live itinerary from context so member changes stream in
  const itinerary = itineraries.find((it) => it.id === itineraryId) || null;
  const role = getRole(itinerary);
  const isOwner = role === "owner";

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("editor");
  const [pendingInvites, setPendingInvites] = useState([]);
  const [status, setStatus] = useState(null); // {ok, text}
  const [duplicating, setDuplicating] = useState(false);
  const [busy, setBusy] = useState(false);

  // Same overlay/scale animation as ItineraryListModal
  const modalScale = useRef(new Animated.Value(0.8)).current;
  const modalOpacity = useRef(new Animated.Value(0)).current;
  const [renderModal, setRenderModal] = useState(false);

  useEffect(() => {
    if (visible) {
      setInviteEmail("");
      setStatus(null);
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

  // Live pending invites (owner only)
  useEffect(() => {
    if (!visible || !itineraryId || !isOwner) {
      setPendingInvites([]);
      return;
    }
    return firestoreService.subscribeToItineraryInvites(
      itineraryId,
      setPendingInvites
    );
  }, [visible, itineraryId, isOwner]);

  const handleInvite = async () => {
    if (busy) return;
    const email = inviteEmail.trim().toLowerCase();
    if (!email.includes("@")) {
      setStatus({ok: false, text: "Enter a valid email address."});
      return;
    }
    if (email === user?.email?.toLowerCase()) {
      setStatus({ok: false, text: "That's your own email."});
      return;
    }
    setBusy(true);
    setStatus(null);
    try {
      await firestoreService.createInvite(
        itinerary,
        email,
        inviteRole,
        user?.displayName || user?.email || ""
      );
      setInviteEmail("");
      setStatus({
        ok: true,
        text: `Invite sent. ${email} will see it when they open Mapinery.`,
      });
    } catch (err) {
      setStatus({ok: false, text: err?.message || "Invite failed."});
    } finally {
      setBusy(false);
    }
  };

  const handleCancelInvite = async (invite) => {
    try {
      await firestoreService.deleteInvite(invite.id);
    } catch (err) {
      setStatus({ok: false, text: err?.message || "Could not cancel."});
    }
  };

  // Removing someone revokes their read access to this itinerary — any of
  // its places they'd favorited will disappear from their own Favorites too
  // (their client cleans up the now-dangling favorite the next time it
  // loads; there's no way to warn them in advance, so warn here instead).
  const confirmRemoveMember = (member) => {
    showConfirm(
      "Remove Member",
      `Remove ${member.email}? They'll lose access to this itinerary, and any of its places they've favorited will disappear from their Favorites.`,
      () => handleRemoveMember(member.uid),
      {confirmText: "Remove", destructive: true}
    );
  };

  const handleRemoveMember = async (memberUid) => {
    if (busy) return;
    setBusy(true);
    try {
      await firestoreService.removeMember(itinerary, memberUid);
      setStatus({ok: true, text: "Member removed."});
    } catch (err) {
      setStatus({ok: false, text: err?.message || "Remove failed."});
    } finally {
      setBusy(false);
    }
  };

  // Places you'd favorited here would otherwise vanish from your Favorites
  // the moment you lose read access to this itinerary (favoriting is just a
  // personal flag pointing at the shared place, not a copy of it). So
  // before actually leaving — while still a member and still able to read
  // this itinerary's places/types — clone each of your favorited places
  // into your own Favorites itinerary as a real, independent place (same id,
  // so the existing favorite flag keeps pointing at something valid), and
  // copy over whatever types those places used so they keep their real
  // icon/color instead of falling back to "Other".
  const cloneFavoritesIntoOwnList = async () => {
    const uid = user?.uid;
    if (!uid) return;
    const favoritesId = `favorites-${uid}`;
    const favoritesItinerary = itineraries.find((it) => it.id === favoritesId);
    if (!favoritesItinerary) return;

    const myFavoritedPlaces = places.filter(
      (p) => p.itineraryId === itinerary.id && isFavorite(p.id)
    );
    if (myFavoritedPlaces.length === 0) return;

    const itineraryTypes = getTypesForItinerary(itinerary.id);
    const neededKeys = new Set();
    myFavoritedPlaces.forEach((p) => {
      (p.types || (p.type ? [p.type] : ["other"])).forEach((k) => neededKeys.add(k));
    });
    await Promise.all(
      [...neededKeys]
        .filter((k) => itineraryTypes[k])
        .map((k) =>
          addCustomType(
            k,
            {
              label: itineraryTypes[k].label,
              icon: itineraryTypes[k].icon,
              color: itineraryTypes[k].color,
            },
            favoritesId
          )
        )
    );

    await Promise.all(
      myFavoritedPlaces.map((p) =>
        firestoreService.setPlace(favoritesId, p.id, {
          id: p.id,
          name: p.name,
          description: p.description,
          latitude: p.latitude,
          longitude: p.longitude,
          types: p.types || (p.type ? [p.type] : ["other"]),
          priorityType: p.priorityType,
          visited: p.visited,
          links: p.links,
          googlePlaceId: p.googlePlaceId,
          itineraryId: favoritesId,
          memberIds: favoritesItinerary.memberIds || [uid],
          createdAt: p.createdAt || new Date().toISOString(),
        })
      )
    );
  };

  const handleLeave = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await cloneFavoritesIntoOwnList();
      await firestoreService.leaveItinerary(itinerary);
      onClose();
    } catch (err) {
      setStatus({ok: false, text: err?.message || "Could not leave."});
    } finally {
      setBusy(false);
    }
  };

  // A real, independent copy — its own types map and places, not a
  // reference to this one. Available to guests too (unlike Leave, which is
  // available to any non-owner already), since duplicating doesn't require
  // any write access to the original, only read access every member has.
  const handleDuplicate = async () => {
    if (duplicating) return;
    setDuplicating(true);
    setStatus(null);
    try {
      await firestoreService.duplicateItinerary(itinerary, user?.uid);
      setStatus({ok: true, text: `Duplicated as "${itinerary.name} (Copy)" in your own itineraries.`});
    } catch (err) {
      setStatus({ok: false, text: err?.message || "Could not duplicate."});
    } finally {
      setDuplicating(false);
    }
  };

  if (!itinerary) return null;

  const memberRows = (itinerary.memberIds || [])
    .filter((uid) => uid !== itinerary.ownerId)
    .map((uid) => ({
      uid,
      email: itinerary.memberEmails?.[uid] || "Unknown member",
      role: ROLE_LABELS[itinerary.roles?.[uid]] || "Guest",
    }));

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
            {opacity: modalOpacity, transform: [{scale: modalScale}]},
          ]}
          pointerEvents="box-none"
        >
          <View style={styles.modal}>
            <View style={styles.header}>
              <Text style={styles.title}>Share</Text>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Feather name="x" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.itineraryRow}>
              <EmojiGlyph
                emoji={itinerary.icon}
                size={16}
                textStyle={styles.itineraryIcon}
                imageStyle={styles.itineraryIconImage}
              />
              <Text style={styles.itineraryLine} numberOfLines={1}>
                {itinerary.name}
              </Text>
            </View>

            <ScrollView
              style={styles.content}
              contentContainerStyle={styles.contentContainer}
              showsVerticalScrollIndicator={false}
            >
              {isOwner ? (
                <>
                  <Text style={styles.sectionLabel}>Invite by email</Text>
                  <TextInput
                    style={styles.input}
                    value={inviteEmail}
                    onChangeText={setInviteEmail}
                    placeholder="friend@example.com"
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    editable={!busy}
                    onSubmitEditing={handleInvite}
                  />

                  <View style={styles.roleRow}>
                    {["editor", "guest"].map((r) => (
                      <TouchableOpacity
                        key={r}
                        style={[
                          styles.roleCard,
                          inviteRole === r && styles.roleCardActive,
                        ]}
                        onPress={() => setInviteRole(r)}
                      >
                        <Text
                          style={[
                            styles.roleCardTitle,
                            inviteRole === r && styles.roleCardTitleActive,
                          ]}
                        >
                          {ROLE_LABELS[r]}
                        </Text>
                        <Text style={styles.roleCardHint}>
                          {r === "editor"
                            ? "Can add and edit places, but not delete the list"
                            : "Can only check places off as visited"}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Button
                    label={busy ? "Sending..." : "Send Invite"}
                    variant="primary"
                    onPress={handleInvite}
                    disabled={busy}
                    style={styles.sendButton}
                  />

                  {(memberRows.length > 0 || pendingInvites.length > 0) && (
                    <>
                      <View style={styles.divider} />
                      <Text style={styles.sectionLabel}>People with access</Text>
                      {memberRows.map((m) => (
                        <View key={m.uid} style={styles.memberRow}>
                          <Text style={styles.memberEmail} numberOfLines={1}>
                            {m.email}
                          </Text>
                          <Text style={styles.memberRole}>{m.role}</Text>
                          <TouchableOpacity
                            onPress={() => confirmRemoveMember(m)}
                            hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
                          >
                            <Feather name="x" size={16} color={colors.danger} />
                          </TouchableOpacity>
                        </View>
                      ))}
                      {pendingInvites.map((inv) => (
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
                    </>
                  )}
                </>
              ) : (
                <>
                  <Text style={styles.sharedHint}>
                    This itinerary is shared with you as{" "}
                    {ROLE_LABELS[role] || "Guest"}
                    {itinerary.memberEmails?.[itinerary.ownerId]
                      ? ` by ${itinerary.memberEmails[itinerary.ownerId]}`
                      : ""}
                    .
                    {role === "guest"
                      ? " You can check places off as visited."
                      : " You can add and edit places, but not delete the list."}
                  </Text>
                  <Button
                    label={duplicating ? "Duplicating..." : "Duplicate to My Itineraries"}
                    variant="neutral"
                    onPress={handleDuplicate}
                    disabled={duplicating || busy}
                    style={styles.duplicateButton}
                  />
                  <Button
                    label={busy ? "..." : "Leave Itinerary"}
                    variant="danger"
                    onPress={handleLeave}
                    disabled={busy || duplicating}
                  />
                </>
              )}

              {status ? (
                <Text
                  style={[
                    styles.statusText,
                    status.ok ? styles.statusOk : styles.statusError,
                  ]}
                >
                  {status.text}
                </Text>
              ) : null}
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
  // Same dimensions as ItineraryListModal for visual consistency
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
    paddingBottom: 4,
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
  itineraryRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    marginBottom: 12,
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
  itineraryLine: {
    fontSize: 16,
    color: c.textSecondary,
    flexShrink: 1,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: c.textSecondary,
    marginBottom: 8,
    marginTop: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    backgroundColor: c.surface,
    color: c.text,
  },
  roleRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
  },
  roleCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
    padding: 12,
  },
  roleCardActive: {
    borderColor: c.accent,
    backgroundColor: c.accentSoft,
  },
  roleCardTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: c.textSecondary,
    marginBottom: 4,
  },
  roleCardTitleActive: {
    color: c.accent,
  },
  roleCardHint: {
    fontSize: 12,
    color: c.textMuted,
    lineHeight: 16,
  },
  sendButton: {
    marginTop: 14,
  },
  divider: {
    height: 1,
    backgroundColor: c.border,
    marginVertical: 18,
  },
  memberRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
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
  sharedHint: {
    fontSize: 14,
    color: c.textSecondary,
    lineHeight: 20,
    marginBottom: 16,
  },
  duplicateButton: {
    marginBottom: 10,
  },
  statusText: {
    fontSize: 13,
    marginTop: 12,
  },
  statusOk: {
    color: c.success,
  },
  statusError: {
    color: c.danger,
  },
});
