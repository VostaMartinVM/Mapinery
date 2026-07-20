import React, {useState, useEffect} from "react";
import {View, Text, Modal, StyleSheet} from "react-native";
import {useAuth} from "../AuthContext";
import firestoreService from "../../utils/firebase";
import Button from "../Button";
import {useThemedStyles} from "../ThemeContext";
import {BLUR_BACKDROP, EMOJI_FONT} from "../../constants/theme";

// Watches for itinerary invites addressed to the signed-in user's email and
// offers Accept / Decline. Accepting joins the itinerary; it then shows up
// in the itinerary list automatically.
export default function InviteNotifications() {
  const {user} = useAuth();
  const styles = useThemedStyles(createStyles);
  const [invites, setInvites] = useState([]);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!user?.email) return;
    return firestoreService.subscribeToMyInvites(user.email, setInvites);
  }, [user?.email]);

  const handleAccept = async (invite) => {
    if (busyId) return;
    setBusyId(invite.id);
    setError(null);
    try {
      await firestoreService.acceptInvite(invite);
    } catch (err) {
      console.error("Error accepting invite:", err);
      setError("Could not accept the invite. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDecline = async (invite) => {
    if (busyId) return;
    setBusyId(invite.id);
    setError(null);
    try {
      await firestoreService.deleteInvite(invite.id);
    } catch (err) {
      console.error("Error declining invite:", err);
      setError("Could not decline the invite. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  if (invites.length === 0) return null;

  return (
    <Modal
      visible={true}
      animationType="fade"
      transparent={true}
      statusBarTranslucent={true}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>Itinerary invite</Text>
          {invites.map((invite) => (
            <View key={invite.id} style={styles.invite}>
              <Text style={styles.inviteText}>
                <Text style={styles.inviteName}>
                  {invite.inviterName || "Someone"}
                </Text>
                {" invited you to "}
                <Text style={styles.inviteName}>
                  {invite.itineraryIcon} {invite.itineraryName}
                </Text>
                {" as "}
                {invite.role === "editor" ? "an editor" : "a guest"}.
              </Text>
              <Text style={styles.roleHint}>
                {invite.role === "editor"
                  ? "You can add and edit places, but not delete the list."
                  : "You can check places off as visited, nothing else."}
              </Text>
              <View style={styles.actions}>
                <Button
                  label="Decline"
                  variant="neutral"
                  onPress={() => handleDecline(invite)}
                  disabled={busyId === invite.id}
                  style={styles.actionButton}
                />
                <Button
                  label={busyId === invite.id ? "Joining..." : "Accept"}
                  variant="primary"
                  onPress={() => handleAccept(invite)}
                  disabled={busyId === invite.id}
                  style={styles.actionButton}
                />
              </View>
            </View>
          ))}
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (c) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: c.overlay,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  card: {
    backgroundColor: c.modalBg,
    ...BLUR_BACKDROP,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: c.modalBorder,
    padding: 24,
    width: "100%",
    maxWidth: 400,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: c.text,
    marginBottom: 12,
    textAlign: "center",
  },
  invite: {
    marginBottom: 8,
  },
  inviteText: {
    ...EMOJI_FONT,
    fontSize: 15,
    color: c.text,
    lineHeight: 22,
  },
  inviteName: {
    fontWeight: "700",
  },
  roleHint: {
    fontSize: 13,
    color: c.textSecondary,
    marginTop: 6,
    marginBottom: 14,
  },
  actions: {
    flexDirection: "row",
    gap: 12,
  },
  actionButton: {
    flex: 1,
  },
  errorText: {
    color: c.danger,
    fontSize: 13,
    marginTop: 10,
    textAlign: "center",
  },
});
