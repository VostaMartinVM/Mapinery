import { initializeApp } from 'firebase/app';
import { getFirestore, collection, collectionGroup, doc, getDoc, getDocs, setDoc, deleteDoc, onSnapshot, query, where, orderBy, writeBatch, updateDoc, arrayUnion, arrayRemove, deleteField } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || "",
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || "",
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || "",
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || "",
  ...(process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID && {
    measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID,
  }),
};

let app;
let db;
let isInitialized = false;

// Utility function to remove undefined values from objects (recursively)
// Firestore doesn't allow undefined values
const removeUndefined = (obj) => {
  if (obj === null || obj === undefined) {
    return null;
  }
  
  if (Array.isArray(obj)) {
    return obj.map(item => removeUndefined(item));
  }
  
  if (typeof obj === 'object' && obj.constructor === Object) {
    const cleaned = {};
    for (const [key, value] of Object.entries(obj)) {
      if (value !== undefined) {
        cleaned[key] = removeUndefined(value);
      }
    }
    return cleaned;
  }
  
  return obj;
};

try {
  if (firebaseConfig.apiKey && firebaseConfig.projectId) {
    app = initializeApp(firebaseConfig);
    db = getFirestore(app);
    isInitialized = true;
  } else {
    console.warn('Firebase config is missing. Please add Firebase configuration to your .env file.');
  }
} catch (error) {
  console.error('Firebase initialization error:', error);
}

// All app data lives under users/{uid}/... — the uid comes from the signed-in
// user at call time. Lazy require avoids a module cycle (utils/auth imports
// `app` from this file).
const getScopeUid = () => {
  const { auth } = require('./auth');
  return auth?.currentUser?.uid || null;
};

const scopedCollectionRef = (collectionName) => {
  const uid = getScopeUid();
  if (!uid) {
    throw new Error('No signed-in user. Data can only be accessed after login.');
  }
  return collection(db, 'users', uid, collectionName);
};

const scopedDocRef = (collectionName, docId) => {
  const uid = getScopeUid();
  if (!uid) {
    throw new Error('No signed-in user. Data can only be accessed after login.');
  }
  return doc(db, 'users', uid, collectionName, docId);
};

export const firestoreService = {
  isInitialized() {
    return isInitialized && db !== undefined;
  },

  async getDocument(collectionName, docId) {
    if (!this.isInitialized()) {
      throw new Error('Firebase is not initialized. Please configure Firebase in your .env file.');
    }
    try {
      const docRef = scopedDocRef(collectionName, docId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() };
      }
      return null;
    } catch (error) {
      console.error(`Error getting document from ${collectionName}:`, error);
      throw error;
    }
  },

  async getCollection(collectionName, filters = []) {
    if (!this.isInitialized()) {
      throw new Error('Firebase is not initialized. Please configure Firebase in your .env file.');
    }
    try {
      let q = query(scopedCollectionRef(collectionName));

      filters.forEach(filter => {
        q = query(q, where(filter.field, filter.operator, filter.value));
      });

      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      }));
    } catch (error) {
      console.error(`Error getting collection ${collectionName}:`, error);
      throw error;
    }
  },

  async setDocument(collectionName, docId, data) {
    if (!this.isInitialized()) {
      throw new Error('Firebase is not initialized. Please configure Firebase in your .env file.');
    }
    try {
      // Remove undefined values before saving (Firestore doesn't allow undefined)
      const cleanedData = removeUndefined({
        ...data,
        updatedAt: new Date().toISOString(),
      });
      
      const docRef = scopedDocRef(collectionName, docId);
      await setDoc(docRef, cleanedData, { merge: true });
      return { id: docId, ...data };
    } catch (error) {
      console.error(`Error setting document in ${collectionName}:`, error);
      throw error;
    }
  },

  async deleteDocument(collectionName, docId) {
    if (!this.isInitialized()) {
      throw new Error('Firebase is not initialized. Please configure Firebase in your .env file.');
    }
    try {
      const docRef = scopedDocRef(collectionName, docId);
      await deleteDoc(docRef);
    } catch (error) {
      console.error(`Error deleting document from ${collectionName}:`, error);
      throw error;
    }
  },

  subscribeToCollection(collectionName, callback, filters = []) {
    if (!this.isInitialized()) {
      console.warn('Firebase is not initialized. Real-time updates will not work.');
      callback([]);
      return () => {};
    }
    try {
      let q = query(scopedCollectionRef(collectionName));

      filters.forEach(filter => {
        q = query(q, where(filter.field, filter.operator, filter.value));
      });

      return onSnapshot(q, (querySnapshot) => {
        const data = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        }));
        callback(data);
      }, (error) => {
        console.error(`Error subscribing to ${collectionName}:`, error);
      });
    } catch (error) {
      console.error(`Error setting up subscription to ${collectionName}:`, error);
      return () => {};
    }
  },

  // ---- Shared itinerary model ----
  // Itineraries are top-level docs (itineraries/{id}) with ownerId, memberIds
  // and roles; their places live in itineraries/{id}/places/{placeId}, each
  // carrying a denormalized copy of memberIds so a single collectionGroup
  // query returns every place the signed-in user can see.

  subscribeToMyItineraries(callback) {
    if (!this.isInitialized()) {
      console.warn('Firebase is not initialized. Real-time updates will not work.');
      callback([]);
      return () => {};
    }
    const uid = getScopeUid();
    if (!uid) {
      callback([]);
      return () => {};
    }
    const q = query(
      collection(db, 'itineraries'),
      where('memberIds', 'array-contains', uid)
    );
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map((d) => ({id: d.id, ...d.data()})));
    }, (error) => {
      console.error('Error subscribing to itineraries:', error);
      callback([]);
    });
  },

  subscribeToMyPlaces(callback) {
    if (!this.isInitialized()) {
      console.warn('Firebase is not initialized. Real-time updates will not work.');
      callback([]);
      return () => {};
    }
    const uid = getScopeUid();
    if (!uid) {
      callback([]);
      return () => {};
    }
    const q = query(
      collectionGroup(db, 'places'),
      where('memberIds', 'array-contains', uid)
    );
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map((d) => ({id: d.id, ...d.data()})));
    }, (error) => {
      console.error('Error subscribing to places:', error);
      callback([]);
    });
  },

  async setItinerary(itineraryId, data) {
    if (!this.isInitialized()) {
      throw new Error('Firebase is not initialized. Please configure Firebase in your .env file.');
    }
    const cleaned = removeUndefined({...data, updatedAt: new Date().toISOString()});
    await setDoc(doc(db, 'itineraries', itineraryId), cleaned, {merge: true});
    return {id: itineraryId, ...data};
  },

  // Deleting an itinerary also deletes its places subcollection (Firestore
  // doesn't cascade deletes on its own).
  async deleteItineraryCascade(itineraryId) {
    if (!this.isInitialized()) {
      throw new Error('Firebase is not initialized. Please configure Firebase in your .env file.');
    }
    const placesSnap = await getDocs(collection(db, 'itineraries', itineraryId, 'places'));
    const docs = placesSnap.docs;
    for (let i = 0; i < docs.length; i += 400) {
      const batch = writeBatch(db);
      docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
    await deleteDoc(doc(db, 'itineraries', itineraryId));
  },

  async setPlace(itineraryId, placeId, data) {
    if (!this.isInitialized()) {
      throw new Error('Firebase is not initialized. Please configure Firebase in your .env file.');
    }
    const cleaned = removeUndefined({...data, updatedAt: new Date().toISOString()});
    await setDoc(doc(db, 'itineraries', itineraryId, 'places', placeId), cleaned, {merge: true});
    return {id: placeId, ...data};
  },

  async deletePlaceDoc(itineraryId, placeId) {
    if (!this.isInitialized()) {
      throw new Error('Firebase is not initialized. Please configure Firebase in your .env file.');
    }
    await deleteDoc(doc(db, 'itineraries', itineraryId, 'places', placeId));
  },

  // When membership changes, the denormalized memberIds on every place of
  // that itinerary must be updated to match. A user who just LEFT can no
  // longer list the places plainly (rules prove list queries against the
  // parent's member list), but may still query the docs that carry their own
  // uid in the stale memberIds — pass staleUid in that case.
  async fanOutMemberIds(itineraryId, memberIds, staleUid = null) {
    if (!this.isInitialized()) {
      throw new Error('Firebase is not initialized. Please configure Firebase in your .env file.');
    }
    const placesRef = collection(db, 'itineraries', itineraryId, 'places');
    const placesSnap = await getDocs(
      staleUid
        ? query(placesRef, where('memberIds', 'array-contains', staleUid))
        : placesRef
    );
    const docs = placesSnap.docs;
    for (let i = 0; i < docs.length; i += 400) {
      const batch = writeBatch(db);
      docs.slice(i, i + 400).forEach((d) => batch.set(d.ref, {memberIds}, {merge: true}));
      await batch.commit();
    }
  },

  // ---- Sharing ----
  // Invites are addressed by email; the doc id "<itineraryId>_<email>" lets
  // the security rules find the invite while validating an acceptance.

  async createInvite(itinerary, email, role, inviterName) {
    if (!this.isInitialized()) {
      throw new Error('Firebase is not initialized. Please configure Firebase in your .env file.');
    }
    const uid = getScopeUid();
    const cleanEmail = email.trim().toLowerCase();
    const inviteId = `${itinerary.id}_${cleanEmail}`;
    await setDoc(doc(db, 'invites', inviteId), removeUndefined({
      itineraryId: itinerary.id,
      ownerId: uid,
      email: cleanEmail,
      role,
      itineraryName: itinerary.name || '',
      itineraryIcon: itinerary.icon || '',
      inviterName: inviterName || '',
      createdAt: new Date().toISOString(),
    }));
    return inviteId;
  },

  // Invites addressed to me (shown as in-app notifications)
  subscribeToMyInvites(email, callback) {
    if (!this.isInitialized() || !email) {
      callback([]);
      return () => {};
    }
    const q = query(
      collection(db, 'invites'),
      where('email', '==', email.toLowerCase())
    );
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map((d) => ({id: d.id, ...d.data()})));
    }, (error) => {
      console.error('Error subscribing to invites:', error);
      callback([]);
    });
  },

  // Pending invites of one of my itineraries (owner view)
  subscribeToItineraryInvites(itineraryId, callback) {
    const uid = getScopeUid();
    if (!this.isInitialized() || !uid) {
      callback([]);
      return () => {};
    }
    const q = query(
      collection(db, 'invites'),
      where('ownerId', '==', uid),
      where('itineraryId', '==', itineraryId)
    );
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map((d) => ({id: d.id, ...d.data()})));
    }, (error) => {
      console.error('Error subscribing to itinerary invites:', error);
      callback([]);
    });
  },

  async deleteInvite(inviteId) {
    if (!this.isInitialized()) return;
    await deleteDoc(doc(db, 'invites', inviteId));
  },

  // Accept: add myself to the itinerary (rules validate against the invite),
  // fan my membership out to its places, then clear the invite.
  async acceptInvite(invite) {
    if (!this.isInitialized()) {
      throw new Error('Firebase is not initialized. Please configure Firebase in your .env file.');
    }
    const uid = getScopeUid();
    const itineraryRef = doc(db, 'itineraries', invite.itineraryId);
    await updateDoc(itineraryRef, {
      memberIds: arrayUnion(uid),
      [`roles.${uid}`]: invite.role,
      [`memberEmails.${uid}`]: invite.email,
      updatedAt: new Date().toISOString(),
    });
    const snap = await getDoc(itineraryRef);
    await this.fanOutMemberIds(invite.itineraryId, snap.data()?.memberIds || []);
    await deleteDoc(doc(db, 'invites', invite.id));
  },

  // Leave a shared itinerary (self-removal; owners delete instead)
  async leaveItinerary(itinerary) {
    if (!this.isInitialized()) {
      throw new Error('Firebase is not initialized. Please configure Firebase in your .env file.');
    }
    const uid = getScopeUid();
    const newMemberIds = (itinerary.memberIds || []).filter((m) => m !== uid);
    await updateDoc(doc(db, 'itineraries', itinerary.id), {
      memberIds: arrayRemove(uid),
      [`roles.${uid}`]: deleteField(),
      [`memberEmails.${uid}`]: deleteField(),
      updatedAt: new Date().toISOString(),
    });
    await this.fanOutMemberIds(itinerary.id, newMemberIds, uid);
  },

  // Owner removes a member
  async removeMember(itinerary, memberUid) {
    if (!this.isInitialized()) {
      throw new Error('Firebase is not initialized. Please configure Firebase in your .env file.');
    }
    const newMemberIds = (itinerary.memberIds || []).filter((m) => m !== memberUid);
    await updateDoc(doc(db, 'itineraries', itinerary.id), {
      memberIds: arrayRemove(memberUid),
      [`roles.${memberUid}`]: deleteField(),
      [`memberEmails.${memberUid}`]: deleteField(),
      updatedAt: new Date().toISOString(),
    });
    await this.fanOutMemberIds(itinerary.id, newMemberIds);
  },

  subscribeToDocument(collectionName, docId, callback) {
    if (!this.isInitialized()) {
      console.warn('Firebase is not initialized. Real-time updates will not work.');
      callback(null);
      return () => {};
    }
    try {
      const docRef = scopedDocRef(collectionName, docId);
      return onSnapshot(docRef, (docSnap) => {
        if (docSnap.exists()) {
          callback({ id: docSnap.id, ...docSnap.data() });
        } else {
          callback(null);
        }
      }, (error) => {
        console.error(`Error subscribing to document from ${collectionName}:`, error);
      });
    } catch (error) {
      console.error(`Error setting up document subscription:`, error);
      return () => {};
    }
  },
};

export { db, app };
export default firestoreService;

