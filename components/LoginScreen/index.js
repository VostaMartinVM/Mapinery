import React, {useState} from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  KeyboardAvoidingView,
  ActivityIndicator,
} from "react-native";
import {useAuth} from "../AuthContext";
import {getAuthErrorMessage} from "../../utils/auth";
import Button from "../Button";
import {useTheme, useThemedStyles} from "../ThemeContext";
import {EMOJI_FONT} from "../../constants/theme";

export default function LoginScreen() {
  const {signIn, signUp, signInWithGoogle, isConfigured} = useAuth();
  const {colors} = useTheme();
  const styles = useThemedStyles(createStyles);
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (submitting) return;
    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }
    if (!password) {
      setError("Please enter a password.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      if (isRegister) {
        await signUp(email, password);
      } else {
        await signIn(email, password);
      }
      // Success: AuthContext picks up the user and unmounts this screen.
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const message = getAuthErrorMessage(err);
      if (message) setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleMode = () => {
    setIsRegister(!isRegister);
    setError(null);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.card}>
        <Text style={styles.logo}>🗺️</Text>
        <Text style={styles.title}>Mapinery</Text>
        <Text style={styles.subtitle}>
          {isRegister
            ? "Create an account to save your places"
            : "Sign in to your travel map"}
        </Text>

        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          placeholder="Email"
          placeholderTextColor={colors.textMuted}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          editable={!submitting}
        />
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          placeholder="Password"
          placeholderTextColor={colors.textMuted}
          secureTextEntry
          autoComplete={isRegister ? "new-password" : "current-password"}
          onSubmitEditing={handleSubmit}
          editable={!submitting}
        />

        {error ? <Text style={styles.errorText}>{error}</Text> : null}
        {!isConfigured ? (
          <Text style={styles.errorText}>
            Firebase is not configured — check your .env file.
          </Text>
        ) : null}

        {submitting ? (
          <View style={styles.submitButton}>
            <ActivityIndicator color={colors.textOnAccent} />
          </View>
        ) : (
          <Button
            label={isRegister ? "Create Account" : "Sign In"}
            variant="primary"
            onPress={handleSubmit}
            style={styles.submitButton}
          />
        )}

        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>or</Text>
          <View style={styles.dividerLine} />
        </View>
        <TouchableOpacity
          style={styles.googleButton}
          onPress={handleGoogle}
          disabled={submitting}
          activeOpacity={0.8}
        >
          <Text style={styles.googleG}>G</Text>
          <Text style={styles.googleLabel}>Continue with Google</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={toggleMode} style={styles.toggleRow}>
          <Text style={styles.toggleText}>
            {isRegister
              ? "Already have an account? "
              : "Don't have an account? "}
            <Text style={styles.toggleLink}>
              {isRegister ? "Sign in" : "Create one"}
            </Text>
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const createStyles = (c) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: c.bg,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  card: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: c.sheetBgSolid,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: c.border,
    padding: 28,
    alignItems: "stretch",
  },
  logo: {
    ...EMOJI_FONT,
    fontSize: 44,
    textAlign: "center",
    marginBottom: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: c.text,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 14,
    color: c.textSecondary,
    textAlign: "center",
    marginTop: 6,
    marginBottom: 24,
  },
  input: {
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    marginBottom: 12,
    backgroundColor: c.surface,
    color: c.text,
  },
  errorText: {
    color: c.danger,
    fontSize: 13,
    marginBottom: 12,
    textAlign: "center",
  },
  submitButton: {
    marginTop: 4,
    height: 44,
    borderRadius: 22,
    backgroundColor: c.accent,
    justifyContent: "center",
    alignItems: "center",
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 16,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: c.border,
  },
  dividerText: {
    color: c.textMuted,
    fontSize: 13,
    marginHorizontal: 12,
  },
  googleButton: {
    height: 44,
    borderRadius: 22,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: c.border,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  googleG: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#4285F4",
    marginRight: 8,
  },
  googleLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1F1F1F",
  },
  toggleRow: {
    marginTop: 20,
    alignItems: "center",
  },
  toggleText: {
    color: c.textSecondary,
    fontSize: 14,
  },
  toggleLink: {
    color: c.accent,
    fontWeight: "600",
  },
});
