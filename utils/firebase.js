import { initializeApp } from 'firebase/app';
import { getFirestore, collection, doc, getDoc, getDocs, setDoc, deleteDoc, onSnapshot, query, where, orderBy } from 'firebase/firestore';

// Firebase configuration
// You'll need to add your Firebase config here
// Get this from Firebase Console > Project Settings > General > Your apps
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || "",
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || "",
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || "",
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || "",
  // measurementId is optional - only needed if using Google Analytics
  ...(process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID && {
    measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID,
  }),
};

// Initialize Firebase
let app;
let db;
let isInitialized = false;

try {
  // Only initialize if we have required config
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

// Helper functions for Firestore operations
export const firestoreService = {
  // Check if Firebase is initialized
  isInitialized() {
    return isInitialized && db !== undefined;
  },

  // Get a document
  async getDocument(collectionName, docId) {
    if (!this.isInitialized()) {
      throw new Error('Firebase is not initialized. Please configure Firebase in your .env file.');
    }
    try {
      const docRef = doc(db, collectionName, docId);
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

  // Get all documents in a collection
  async getCollection(collectionName, filters = []) {
    if (!this.isInitialized()) {
      throw new Error('Firebase is not initialized. Please configure Firebase in your .env file.');
    }
    try {
      let q = query(collection(db, collectionName));
      
      // Apply filters if provided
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

  // Set/Update a document
  async setDocument(collectionName, docId, data) {
    if (!this.isInitialized()) {
      throw new Error('Firebase is not initialized. Please configure Firebase in your .env file.');
    }
    try {
      const docRef = doc(db, collectionName, docId);
      await setDoc(docRef, {
        ...data,
        updatedAt: new Date().toISOString(),
      }, { merge: true });
      return { id: docId, ...data };
    } catch (error) {
      console.error(`Error setting document in ${collectionName}:`, error);
      throw error;
    }
  },

  // Delete a document
  async deleteDocument(collectionName, docId) {
    if (!this.isInitialized()) {
      throw new Error('Firebase is not initialized. Please configure Firebase in your .env file.');
    }
    try {
      const docRef = doc(db, collectionName, docId);
      await deleteDoc(docRef);
    } catch (error) {
      console.error(`Error deleting document from ${collectionName}:`, error);
      throw error;
    }
  },

  // Subscribe to a collection (real-time updates)
  subscribeToCollection(collectionName, callback, filters = []) {
    if (!this.isInitialized()) {
      console.warn('Firebase is not initialized. Real-time updates will not work.');
      // Return a no-op unsubscribe function
      return () => {};
    }
    try {
      let q = query(collection(db, collectionName));
      
      // Apply filters if provided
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

  // Subscribe to a single document (real-time updates)
  subscribeToDocument(collectionName, docId, callback) {
    if (!this.isInitialized()) {
      console.warn('Firebase is not initialized. Real-time updates will not work.');
      // Return a no-op unsubscribe function
      return () => {};
    }
    try {
      const docRef = doc(db, collectionName, docId);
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

