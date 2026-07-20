import {getAuth, GoogleAuthProvider, signInWithPopup} from 'firebase/auth';

// Web: default (indexedDB) persistence and the standard popup flow.
export const createAuth = (app) => getAuth(app);

export const googleSignIn = async (auth) => {
  const provider = new GoogleAuthProvider();
  const result = await signInWithPopup(auth, provider);
  return result.user;
};

// No separate Google session to clear on web.
export const googleSignOut = async () => {};
