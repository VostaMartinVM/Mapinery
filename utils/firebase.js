import { initializeApp } from 'firebase/app';
import { getFirestore, collection, doc, getDoc, getDocs, setDoc, deleteDoc, onSnapshot, query, where, orderBy, writeBatch, updateDoc, arrayUnion, arrayRemove, deleteField } from 'firebase/firestore';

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
  // and roles; their places live in itineraries/{id}/places/{placeId}. Rules
  // prove read access straight off the parent itinerary's memberIds, so
  // callers subscribe per-itinerary rather than through one fan-in query.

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

  subscribeToItineraryPlaces(itineraryId, callback) {
    if (!this.isInitialized()) {
      console.warn('Firebase is not initialized. Real-time updates will not work.');
      callback([]);
      return () => {};
    }
    return onSnapshot(collection(db, 'itineraries', itineraryId, 'places'), (snap) => {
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

  // ---- Itinerary types (subcollection) ----
  // itineraries/{id}/types/{typeKey}, one doc per type — same shape and
  // per-itinerary subscription pattern as places above.

  subscribeToItineraryTypes(itineraryId, callback) {
    if (!this.isInitialized()) {
      console.warn('Firebase is not initialized. Real-time updates will not work.');
      callback([]);
      return () => {};
    }
    return onSnapshot(collection(db, 'itineraries', itineraryId, 'types'), (snap) => {
      callback(snap.docs.map((d) => ({id: d.id, ...d.data()})));
    }, (error) => {
      console.error('Error subscribing to types:', error);
      callback([]);
    });
  },

  async setItineraryType(itineraryId, typeKey, data) {
    if (!this.isInitialized()) {
      throw new Error('Firebase is not initialized. Please configure Firebase in your .env file.');
    }
    await setDoc(doc(db, 'itineraries', itineraryId, 'types', typeKey), removeUndefined(data));
  },

  async updateItineraryType(itineraryId, typeKey, updates) {
    if (!this.isInitialized()) {
      throw new Error('Firebase is not initialized. Please configure Firebase in your .env file.');
    }
    await updateDoc(doc(db, 'itineraries', itineraryId, 'types', typeKey), removeUndefined(updates));
  },

  async deleteItineraryType(itineraryId, typeKey) {
    if (!this.isInitialized()) {
      throw new Error('Firebase is not initialized. Please configure Firebase in your .env file.');
    }
    await deleteDoc(doc(db, 'itineraries', itineraryId, 'types', typeKey));
  },

  // Deleting an itinerary also deletes its places and types subcollections
  // (Firestore doesn't cascade deletes on its own).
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
    const typesSnap = await getDocs(collection(db, 'itineraries', itineraryId, 'types'));
    const typeDocs = typesSnap.docs;
    for (let i = 0; i < typeDocs.length; i += 400) {
      const batch = writeBatch(db);
      typeDocs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
    await deleteDoc(doc(db, 'itineraries', itineraryId));
  },

  // Duplicate a shared itinerary into a real, independent copy owned by
  // newOwnerUid — a deep copy of its types and places, batched the same way
  // deleteItineraryCascade batches deletes. Read access to the source's
  // places/types is already covered by the itinerary membership the
  // duplicator already has; write access to the new itinerary/places/types
  // is covered by the normal owner-create rules once ownerId/memberIds point
  // at newOwnerUid.
  async duplicateItinerary(sourceItinerary, newOwnerUid) {
    if (!this.isInitialized()) {
      throw new Error('Firebase is not initialized. Please configure Firebase in your .env file.');
    }
    const newId = Date.now().toString();
    const newItinerary = removeUndefined({
      id: newId,
      name: `${sourceItinerary.name || 'Itinerary'} (Copy)`,
      icon: sourceItinerary.icon || '📋',
      color: sourceItinerary.color,
      ownerId: newOwnerUid,
      memberIds: [newOwnerUid],
      roles: {},
      createdAt: new Date().toISOString(),
    });
    await setDoc(doc(db, 'itineraries', newId), newItinerary);

    const typesSnap = await getDocs(collection(db, 'itineraries', sourceItinerary.id, 'types'));
    const typeDocs = typesSnap.docs;
    for (let i = 0; i < typeDocs.length; i += 400) {
      const batch = writeBatch(db);
      typeDocs.slice(i, i + 400).forEach((d) => {
        const newTypeRef = doc(db, 'itineraries', newId, 'types', d.id);
        batch.set(newTypeRef, d.data());
      });
      await batch.commit();
    }

    const placesSnap = await getDocs(collection(db, 'itineraries', sourceItinerary.id, 'places'));
    const docs = placesSnap.docs;
    for (let i = 0; i < docs.length; i += 400) {
      const batch = writeBatch(db);
      docs.slice(i, i + 400).forEach((d) => {
        const place = d.data();
        const newPlaceRef = doc(db, 'itineraries', newId, 'places', d.id);
        batch.set(newPlaceRef, removeUndefined({
          id: d.id,
          name: place.name,
          description: place.description,
          latitude: place.latitude,
          longitude: place.longitude,
          types: place.types || (place.type ? [place.type] : ['other']),
          priorityType: place.priorityType,
          visited: place.visited,
          pinned: place.pinned,
          links: place.links,
          googlePlaceId: place.googlePlaceId,
          itineraryId: newId,
          createdAt: place.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }));
      });
      await batch.commit();
    }
    return newItinerary;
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

  // Accept: add myself to the itinerary (rules validate against the
  // invite), then clear the invite.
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
    await deleteDoc(doc(db, 'invites', invite.id));
  },

  // Leave a shared itinerary (self-removal; owners delete instead)
  async leaveItinerary(itinerary) {
    if (!this.isInitialized()) {
      throw new Error('Firebase is not initialized. Please configure Firebase in your .env file.');
    }
    const uid = getScopeUid();
    await updateDoc(doc(db, 'itineraries', itinerary.id), {
      memberIds: arrayRemove(uid),
      [`roles.${uid}`]: deleteField(),
      [`memberEmails.${uid}`]: deleteField(),
      updatedAt: new Date().toISOString(),
    });
  },

  // Owner removes a member
  async removeMember(itinerary, memberUid) {
    if (!this.isInitialized()) {
      throw new Error('Firebase is not initialized. Please configure Firebase in your .env file.');
    }
    await updateDoc(doc(db, 'itineraries', itinerary.id), {
      memberIds: arrayRemove(memberUid),
      [`roles.${memberUid}`]: deleteField(),
      [`memberEmails.${memberUid}`]: deleteField(),
      updatedAt: new Date().toISOString(),
    });
  },

  // ---- Type requests ----
  // An editor asks the itinerary owner to add a type, since only the owner
  // can write an itinerary's types directly. Doc id "<itineraryId>_<uid>"
  // mirrors invites — same anti-spoofing trick, and caps one open request
  // per editor per itinerary (a second request while one is pending just
  // overwrites it).

  // Requests are capped per requester per day, tracked in the requester's
  // own prefs — a good-faith, client-enforced limit against accidental spam
  // (repeatedly requesting/getting-rejected/re-requesting), not a
  // tamper-proof one; a modified client could reset its own counter, same
  // trust model as every other doc under this user's own prefs.
  TYPE_REQUEST_DAILY_LIMIT: 5,

  async getTypeRequestUsageToday() {
    const today = new Date().toISOString().slice(0, 10);
    if (!this.isInitialized()) return {count: 0, date: today, limit: this.TYPE_REQUEST_DAILY_LIMIT};
    const usage = await this.getDocument('prefs', 'typeRequestUsage');
    const count = usage?.date === today ? (usage.count || 0) : 0;
    return {count, date: today, limit: this.TYPE_REQUEST_DAILY_LIMIT};
  },

  async createTypeRequest(itinerary, typeData, requesterEmail, requesterName) {
    if (!this.isInitialized()) {
      throw new Error('Firebase is not initialized. Please configure Firebase in your .env file.');
    }
    const {count, date} = await this.getTypeRequestUsageToday();
    if (count >= this.TYPE_REQUEST_DAILY_LIMIT) {
      throw new Error(
        `You've reached today's limit of ${this.TYPE_REQUEST_DAILY_LIMIT} type requests. Try again tomorrow.`
      );
    }
    const uid = getScopeUid();
    const requestId = `${itinerary.id}_${uid}`;
    await setDoc(doc(db, 'typeRequests', requestId), removeUndefined({
      itineraryId: itinerary.id,
      itineraryName: itinerary.name || '',
      itineraryIcon: itinerary.icon || '',
      ownerId: itinerary.ownerId,
      requesterUid: uid,
      requesterEmail: requesterEmail || '',
      requesterName: requesterName || '',
      label: typeData.label,
      icon: typeData.icon,
      color: typeData.color,
      status: 'pending',
      responseMessage: null,
      acknowledged: false,
      createdAt: new Date().toISOString(),
    }));
    await this.setDocument('prefs', 'typeRequestUsage', {date, count: count + 1});
    return requestId;
  },

  // Requests waiting on me as an itinerary owner
  subscribeToIncomingTypeRequests(callback) {
    const uid = getScopeUid();
    if (!this.isInitialized() || !uid) {
      callback([]);
      return () => {};
    }
    const q = query(
      collection(db, 'typeRequests'),
      where('ownerId', '==', uid),
      where('status', '==', 'pending')
    );
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map((d) => ({id: d.id, ...d.data()})));
    }, (error) => {
      console.error('Error subscribing to incoming type requests:', error);
      callback([]);
    });
  },

  // Requests I sent as an editor, resolved but not yet acknowledged by me
  subscribeToMyResolvedTypeRequests(callback) {
    const uid = getScopeUid();
    if (!this.isInitialized() || !uid) {
      callback([]);
      return () => {};
    }
    const q = query(
      collection(db, 'typeRequests'),
      where('requesterUid', '==', uid),
      where('acknowledged', '==', false)
    );
    return onSnapshot(q, (snap) => {
      callback(
        snap.docs
          .map((d) => ({id: d.id, ...d.data()}))
          .filter((r) => r.status !== 'pending')
      );
    }, (error) => {
      console.error('Error subscribing to my type requests:', error);
      callback([]);
    });
  },

  async resolveTypeRequest(requestId, status, responseMessage) {
    if (!this.isInitialized()) {
      throw new Error('Firebase is not initialized. Please configure Firebase in your .env file.');
    }
    await updateDoc(doc(db, 'typeRequests', requestId), removeUndefined({
      status,
      responseMessage: responseMessage || null,
      respondedAt: new Date().toISOString(),
    }));
  },

  async acknowledgeTypeRequest(requestId) {
    if (!this.isInitialized()) return;
    await deleteDoc(doc(db, 'typeRequests', requestId));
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

