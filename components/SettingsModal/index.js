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
import {useAuth} from "../AuthContext";
import {useTheme, useThemedStyles} from "../ThemeContext";
import {getAuthErrorMessage} from "../../utils/auth";
import Button from "../Button";
import {BLUR_BACKDROP, EMOJI_FONT} from "../../constants/theme";

const THEME_OPTIONS = [
  {key: "dark", label: "Dark", icon: "🌙", hint: "Midnight blue"},
  {key: "light", label: "Light", icon: "☀️", hint: "Bright and clean"},
];

export default function SettingsModal({visible, onClose}) {
  const {
    user,
    hasPasswordProvider,
    signOut,
    updateDisplayName,
    changePassword,
  } = useAuth();
  const {colors, mode, setMode} = useTheme();
  const styles = useThemedStyles(createStyles);

  const [name, setName] = useState("");
  const [nameStatus, setNameStatus] = useState(null); // {ok, text}
  const [savingName, setSavingName] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordStatus, setPasswordStatus] = useState(null);
  const [savingPassword, setSavingPassword] = useState(false);

  // Same overlay/scale animation as the itineraries modal
  const modalScale = useRef(new Animated.Value(0.8)).current;
  const modalOpacity = useRef(new Animated.Value(0)).current;
  const [renderModal, setRenderModal] = useState(false);

  useEffect(() => {
    if (visible) {
      setName(user?.displayName || "");
      setNameStatus(null);
      setCurrentPassword("");
      setNewPassword("");
      setPasswordStatus(null);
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

  const providerLabel = hasPasswordProvider
    ? "Email account"
    : "Signed in with Google";

  const handleSaveName = async () => {
    if (savingName) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setNameStatus({ok: false, text: "Please enter a name."});
      return;
    }
    setSavingName(true);
    setNameStatus(null);
    try {
      await updateDisplayName(trimmed);
      setNameStatus({ok: true, text: "Name updated."});
    } catch (err) {
      setNameStatus({ok: false, text: getAuthErrorMessage(err)});
    } finally {
      setSavingName(false);
    }
  };

  const handleChangePassword = async () => {
    if (savingPassword) return;
    if (!currentPassword) {
      setPasswordStatus({ok: false, text: "Enter your current password."});
      return;
    }
    if (newPassword.length < 6) {
      setPasswordStatus({
        ok: false,
        text: "New password must be at least 6 characters.",
      });
      return;
    }
    setSavingPassword(true);
    setPasswordStatus(null);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setPasswordStatus({ok: true, text: "Password changed."});
    } catch (err) {
      setPasswordStatus({ok: false, text: getAuthErrorMessage(err)});
    } finally {
      setSavingPassword(false);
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
              <Text style={styles.title}>Account</Text>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Feather name="x" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.content}
              contentContainerStyle={styles.contentContainer}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.identityCard}>
                <Text style={styles.identityEmail} numberOfLines={1}>
                  {user?.email || ""}
                </Text>
                <Text style={styles.identityProvider}>{providerLabel}</Text>
              </View>

              <Text style={styles.label}>Appearance</Text>
              <View style={styles.themeRow}>
                {THEME_OPTIONS.map((option) => {
                  const isActive = mode === option.key;
                  return (
                    <TouchableOpacity
                      key={option.key}
                      style={[
                        styles.themeCard,
                        isActive && styles.themeCardActive,
                      ]}
                      onPress={() => setMode(option.key)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.themeCardIcon}>{option.icon}</Text>
                      <Text
                        style={[
                          styles.themeCardTitle,
                          isActive && styles.themeCardTitleActive,
                        ]}
                      >
                        {option.label}
                      </Text>
                      <Text style={styles.themeCardHint}>{option.hint}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.divider} />

              <Text style={styles.label}>Display name</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Your name"
                placeholderTextColor={colors.textMuted}
                editable={!savingName}
              />
              {nameStatus ? (
                <Text
                  style={[
                    styles.statusText,
                    nameStatus.ok ? styles.statusOk : styles.statusError,
                  ]}
                >
                  {nameStatus.text}
                </Text>
              ) : null}
              <Button
                label={savingName ? "Saving..." : "Save Name"}
                variant="neutral"
                onPress={handleSaveName}
                disabled={savingName}
                style={styles.sectionButton}
              />

              {hasPasswordProvider && (
                <>
                  <View style={styles.divider} />
                  <Text style={styles.label}>Change password</Text>
                  <TextInput
                    style={styles.input}
                    value={currentPassword}
                    onChangeText={setCurrentPassword}
                    placeholder="Current password"
                    placeholderTextColor={colors.textMuted}
                    secureTextEntry
                    autoComplete="current-password"
                    editable={!savingPassword}
                  />
                  <TextInput
                    style={styles.input}
                    value={newPassword}
                    onChangeText={setNewPassword}
                    placeholder="New password (min. 6 characters)"
                    placeholderTextColor={colors.textMuted}
                    secureTextEntry
                    autoComplete="new-password"
                    editable={!savingPassword}
                  />
                  {passwordStatus ? (
                    <Text
                      style={[
                        styles.statusText,
                        passwordStatus.ok ? styles.statusOk : styles.statusError,
                      ]}
                    >
                      {passwordStatus.text}
                    </Text>
                  ) : null}
                  <Button
                    label={savingPassword ? "Changing..." : "Change Password"}
                    variant="neutral"
                    onPress={handleChangePassword}
                    disabled={savingPassword}
                    style={styles.sectionButton}
                  />
                </>
              )}

              <View style={styles.divider} />
              <Button
                label="Sign Out"
                variant="danger"
                onPress={signOut}
                style={styles.sectionButton}
              />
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
    maxHeight: "80%",
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 24,
    paddingBottom: 12,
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
    flexGrow: 0,
  },
  contentContainer: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  identityCard: {
    backgroundColor: c.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border,
    padding: 14,
    marginBottom: 20,
  },
  identityEmail: {
    fontSize: 15,
    fontWeight: "600",
    color: c.text,
  },
  identityProvider: {
    fontSize: 12,
    color: c.textSecondary,
    marginTop: 4,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: c.textSecondary,
    marginBottom: 8,
  },
  themeRow: {
    flexDirection: "row",
    gap: 10,
  },
  themeCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
    padding: 12,
    alignItems: "center",
  },
  themeCardActive: {
    borderColor: c.accent,
    backgroundColor: c.accentSoft,
  },
  themeCardIcon: {
    ...EMOJI_FONT,
    fontSize: 22,
    marginBottom: 6,
  },
  themeCardTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: c.textSecondary,
  },
  themeCardTitleActive: {
    color: c.accent,
  },
  themeCardHint: {
    fontSize: 11,
    color: c.textMuted,
    marginTop: 2,
  },
  input: {
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    marginBottom: 10,
    backgroundColor: c.surface,
    color: c.text,
  },
  statusText: {
    fontSize: 13,
    marginBottom: 8,
  },
  statusOk: {
    color: c.success,
  },
  statusError: {
    color: c.danger,
  },
  sectionButton: {
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: c.border,
    marginVertical: 20,
  },
});
