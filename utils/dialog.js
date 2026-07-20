import {Alert, Platform} from "react-native";

// Native uses the platform Alert; on web (where RN's Alert is a silent no-op
// and window.alert looks foreign) dialogs render through the in-app AppDialog
// component, which registers itself here at app start.

let webDialogHandler = null;
export const registerWebDialogHandler = (handler) => {
  webDialogHandler = handler;
};

export const showAlert = (title, message) => {
  if (Platform.OS === "web") {
    if (webDialogHandler) {
      webDialogHandler({type: "alert", title, message});
    } else {
      window.alert(message ? `${title}\n\n${message}` : title);
    }
    return;
  }
  Alert.alert(title, message);
};

// Confirmation with Cancel; onConfirm only runs if the user accepts.
export const showConfirm = (
  title,
  message,
  onConfirm,
  {confirmText = "OK", destructive = false} = {}
) => {
  if (Platform.OS === "web") {
    if (webDialogHandler) {
      webDialogHandler({
        type: "confirm",
        title,
        message,
        onConfirm,
        confirmText,
        destructive,
      });
    } else if (window.confirm(message ? `${title}\n\n${message}` : title)) {
      onConfirm();
    }
    return;
  }
  Alert.alert(title, message, [
    {text: "Cancel", style: "cancel"},
    {
      text: confirmText,
      style: destructive ? "destructive" : "default",
      onPress: onConfirm,
    },
  ]);
};
