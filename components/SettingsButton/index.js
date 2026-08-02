import React, {useState, useEffect} from "react";
import {View, TouchableOpacity, StyleSheet} from "react-native";
import {Feather} from "@expo/vector-icons";
import SettingsModal from "../SettingsModal";
import firestoreService from "../../utils/firebase";
import {useTheme, useThemedStyles} from "../ThemeContext";
import {BLUR_BACKDROP} from "../../constants/theme";

// Round account button in the top-right corner, next to the search bar.
// Also owns the type-request subscriptions (both directions: requests
// waiting on me as an owner, and my own requests someone's resolved that I
// haven't seen yet) so the unread badge here and the Requests section inside
// SettingsModal always agree — one source of truth, passed down as props.
export default function SettingsButton() {
  const [open, setOpen] = useState(false);
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [resolvedRequests, setResolvedRequests] = useState([]);
  const {colors} = useTheme();
  const styles = useThemedStyles(createStyles);

  useEffect(() => {
    const unsubIncoming = firestoreService.subscribeToIncomingTypeRequests(setIncomingRequests);
    const unsubResolved = firestoreService.subscribeToMyResolvedTypeRequests(setResolvedRequests);
    return () => {
      unsubIncoming();
      unsubResolved();
    };
  }, []);

  const unreadCount = incomingRequests.length + resolvedRequests.length;

  return (
    <>
      <TouchableOpacity
        style={styles.button}
        onPress={() => setOpen(true)}
        activeOpacity={0.8}
      >
        <Feather name="user" size={20} color={colors.text} />
        {unreadCount > 0 && <View style={styles.badge} />}
      </TouchableOpacity>

      <SettingsModal
        visible={open}
        onClose={() => setOpen(false)}
        incomingRequests={incomingRequests}
        resolvedRequests={resolvedRequests}
      />
    </>
  );
}

const createStyles = (c) => StyleSheet.create({
  button: {
    position: "absolute",
    top: 50,
    right: 10,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: c.panelBg,
    ...BLUR_BACKDROP,
    borderWidth: 1,
    borderColor: c.panelBorder,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1001,
    shadowColor: "#000",
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  badge: {
    position: "absolute",
    top: 2,
    right: 2,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: c.danger,
    borderWidth: 1.5,
    borderColor: c.panelBg,
  },
});
