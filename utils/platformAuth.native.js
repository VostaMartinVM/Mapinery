import {
  initializeAuth,
  getReactNativePersistence,
  GoogleAuthProvider,
  signInWithCredential,
} from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {GoogleSignin} from '@react-native-google-signin/google-signin';

// Native: AsyncStorage persistence so login survives app restarts. Metro
// resolves 'firebase/auth' to the react-native build in .native files, which
// is the entry point that exports getReactNativePersistence — no mixing with
// '@firebase/auth' (see the note in utils/auth.js).
export const createAuth = (app) =>
  initializeAuth(app, {persistence: getReactNativePersistence(AsyncStorage)});

const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

// The device account picker yields a Google idToken (issued against the WEB
// client id — the Android OAuth client only registers our signing key), which
// Firebase then verifies like any other credential.
export const googleSignIn = async (auth) => {
  if (!WEB_CLIENT_ID) {
    throw new Error(
      'Google sign-in is not configured (EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID is missing).'
    );
  }
  GoogleSignin.configure({webClientId: WEB_CLIENT_ID});
  await GoogleSignin.hasPlayServices({showPlayServicesUpdateDialog: true});
  const response = await GoogleSignin.signIn();
  if (response.type === 'cancelled') return null;
  const idToken = response.data?.idToken;
  if (!idToken) {
    throw new Error('Google sign-in did not return a token. Please try again.');
  }
  const credential = GoogleAuthProvider.credential(idToken);
  const result = await signInWithCredential(auth, credential);
  return result.user;
};

// Drop the Google session too, so the account picker shows on next sign-in.
export const googleSignOut = async () => {
  try {
    await GoogleSignin.signOut();
  } catch {
    // best-effort; the Firebase sign-out is what matters
  }
};
