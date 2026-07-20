import React, {useState, useEffect} from "react";
import {View, Text, Modal, TouchableOpacity, StyleSheet} from "react-native";
import Button from "../Button";
import {useThemedStyles} from "../ThemeContext";
import {registerWebDialogHandler} from "../../utils/dialog";
import {BLUR_BACKDROP} from "../../constants/theme";

// In-app replacement for browser alert/confirm popups on web, styled like the
// rest of the app's modals. Mounted once at the app root; utils/dialog.js
// routes web dialogs here. The Modal only mounts while a dialog is showing so
// its portal lands on top of any modal that triggered it.
export default function AppDialog() {
  const styles = useThemedStyles(createStyles);
  const [dialog, setDialog] = useState(null);

  useEffect(() => {
    registerWebDialogHandler(setDialog);
    return () => registerWebDialogHandler(null);
  }, []);

  if (!dialog) return null;

  const isConfirm = dialog.type === "confirm";
  const close = () => setDialog(null);
  const handleConfirm = () => {
    close();
    dialog.onConfirm?.();
  };

  return (
    <Modal
      visible
      transparent
      animationType="none"
      onRequestClose={close}
      statusBarTranslucent
    >
      <View style={styles.overlayContainer}>
        <TouchableOpacity
          style={styles.overlay}
          activeOpacity={1}
          onPress={close}
        />
        <View style={styles.card}>
          <Text style={styles.title}>{dialog.title}</Text>
          {dialog.message ? (
            <Text style={styles.message}>{dialog.message}</Text>
          ) : null}
          <View style={styles.actions}>
            {isConfirm && (
              <Button
                label="Cancel"
                variant="neutral"
                onPress={close}
                style={styles.actionButton}
              />
            )}
            <Button
              label={isConfirm ? dialog.confirmText : "OK"}
              variant={isConfirm && dialog.destructive ? "danger" : "primary"}
              onPress={isConfirm ? handleConfirm : close}
              style={styles.actionButton}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (c) => StyleSheet.create({
  overlayContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: c.overlay,
  },
  card: {
    backgroundColor: c.modalBg,
    ...BLUR_BACKDROP,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: c.modalBorder,
    padding: 24,
    width: "100%",
    maxWidth: 340,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: c.text,
    textAlign: "center",
  },
  message: {
    fontSize: 14,
    color: c.textSecondary,
    lineHeight: 20,
    textAlign: "center",
    marginTop: 10,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 20,
  },
  actionButton: {
    flex: 1,
  },
});
