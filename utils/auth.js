import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
} from 'firebase/auth';
import { app } from './firebase';
import { createAuth, googleSignIn, googleSignOut } from './platformAuth';

// Everything must come from the same 'firebase/*' entry points the rest of
// the app uses: mixing `firebase/auth` with a require of `@firebase/auth`
// loads a second copy of the SDK whose component registry doesn't know about
// our `app` instance ("Component auth has not been registered yet").
//
// Platform differences (persistence, Google sign-in flow) live in
// platformAuth.web.js / platformAuth.native.js.
let auth = null;

if (app) {
  try {
    auth = createAuth(app);
  } catch (error) {
    console.error('Firebase Auth initialization error:', error);
  }
}

const NOT_INITIALIZED_ERROR =
  'Firebase is not initialized. Please configure Firebase in your .env file.';

// Map Firebase error codes to messages worth showing on the login screen.
const ERROR_MESSAGES = {
  'auth/invalid-email': 'That email address is not valid.',
  'auth/user-disabled': 'This account has been disabled.',
  'auth/user-not-found': 'No account found with this email.',
  'auth/wrong-password': 'Incorrect email or password.',
  'auth/invalid-credential': 'Incorrect email or password.',
  'auth/email-already-in-use': 'An account with this email already exists.',
  'auth/weak-password': 'Password must be at least 6 characters.',
  'auth/missing-password': 'Please enter a password.',
  'auth/too-many-requests':
    'Too many failed attempts. Please try again later.',
  'auth/requires-recent-login':
    'For security, please sign out and sign in again before this change.',
  'auth/network-request-failed':
    'Network error. Check your connection and try again.',
  'auth/popup-closed-by-user': null, // user dismissed the popup; not an error
  'auth/cancelled-popup-request': null,
  'auth/popup-blocked':
    'The sign-in popup was blocked by the browser. Allow popups and try again.',
};

export const getAuthErrorMessage = (error) => {
  if (error?.code && error.code in ERROR_MESSAGES) {
    return ERROR_MESSAGES[error.code];
  }
  return error?.message || 'Something went wrong. Please try again.';
};

export const authService = {
  isInitialized() {
    return auth !== null;
  },

  // Calls back with the Firebase user (or null) now and on every change;
  // returns an unsubscribe function.
  subscribe(callback) {
    if (!auth) {
      callback(null);
      return () => {};
    }
    return onAuthStateChanged(auth, callback);
  },

  async signUp(email, password) {
    if (!auth) throw new Error(NOT_INITIALIZED_ERROR);
    const result = await createUserWithEmailAndPassword(
      auth,
      email.trim(),
      password
    );
    return result.user;
  },

  async signIn(email, password) {
    if (!auth) throw new Error(NOT_INITIALIZED_ERROR);
    const result = await signInWithEmailAndPassword(
      auth,
      email.trim(),
      password
    );
    return result.user;
  },

  // Resolves to the Firebase user, or null if the user cancelled the flow.
  async signInWithGoogle() {
    if (!auth) throw new Error(NOT_INITIALIZED_ERROR);
    return googleSignIn(auth);
  },

  async signOut() {
    if (!auth) return;
    await googleSignOut();
    await firebaseSignOut(auth);
  },

  // True when the account has an email/password credential (as opposed to
  // being Google-only) — password change is only offered in that case.
  hasPasswordProvider() {
    return !!auth?.currentUser?.providerData?.some(
      (p) => p.providerId === 'password'
    );
  },

  async updateDisplayName(name) {
    if (!auth?.currentUser) throw new Error(NOT_INITIALIZED_ERROR);
    await updateProfile(auth.currentUser, {displayName: name.trim()});
  },

  async changePassword(currentPassword, newPassword) {
    const user = auth?.currentUser;
    if (!user?.email) throw new Error(NOT_INITIALIZED_ERROR);
    // Firebase requires a recent login for password changes; re-verify the
    // current password so the user never hits requires-recent-login.
    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, credential);
    await updatePassword(user, newPassword);
  },
};

export { auth };
export default authService;
