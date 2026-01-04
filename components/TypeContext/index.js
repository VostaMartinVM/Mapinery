import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import firestoreService from '../../utils/firebase';
import { PLACE_TYPES as DEFAULT_PLACE_TYPES } from '../../constants/placeTypes';

const COLLECTION_NAME = 'types';
const DOCUMENT_ID = 'allTypes';
const TypeContext = createContext();

export const useTypes = () => {
  const context = useContext(TypeContext);
  if (!context) {
    throw new Error('useTypes must be used within a TypeProvider');
  }
  return context;
};

export const TypeProvider = ({ children }) => {
  const [customTypes, setCustomTypes] = useState({});
  const [allTypes, setAllTypes] = useState(DEFAULT_PLACE_TYPES);
  const [isLoading, setIsLoading] = useState(true);
  const unsubscribeRef = useRef(null);
  const isInitializedRef = useRef(false);

  // Load all types from Firebase on mount and subscribe to real-time updates
  useEffect(() => {
    const initializeTypes = async () => {
      try {
        // First, check if document exists
        const existingData = await firestoreService.getDocument(COLLECTION_NAME, DOCUMENT_ID);
        if (!existingData || !existingData.types) {
          // No saved types, initialize with default types and save to Firebase
          setAllTypes(DEFAULT_PLACE_TYPES);
          setCustomTypes({});
          await saveAllTypes(DEFAULT_PLACE_TYPES);
          isInitializedRef.current = true;
          setIsLoading(false);
        }

        // Set up real-time subscription to the document
        unsubscribeRef.current = firestoreService.subscribeToDocument(
          COLLECTION_NAME,
          DOCUMENT_ID,
          (data) => {
            if (data && data.types) {
              // Use types from DB (which includes all types: default + custom)
              setAllTypes(data.types);
              // Extract only custom types (types not in default)
              const customOnly = {};
              Object.keys(data.types).forEach(key => {
                if (!DEFAULT_PLACE_TYPES[key]) {
                  customOnly[key] = data.types[key];
                }
              });
              setCustomTypes(customOnly);
            } else {
              // Fallback to defaults
              setAllTypes(DEFAULT_PLACE_TYPES);
              setCustomTypes({});
            }
            isInitializedRef.current = true;
            setIsLoading(false);
          }
        );
      } catch (error) {
        console.error('Error initializing types:', error);
        setAllTypes(DEFAULT_PLACE_TYPES);
        setCustomTypes({});
        setIsLoading(false);
      }
    };
    
    initializeTypes();

    // Cleanup subscription on unmount
    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
      }
    };
  }, []);

  const saveAllTypes = async (types) => {
    try {
      await firestoreService.setDocument(COLLECTION_NAME, DOCUMENT_ID, {
        types,
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error saving types:', error);
      throw error;
    }
  };

  const addCustomType = async (typeKey, typeData) => {
    const newTypeData = {
      ...typeData,
      createdAt: new Date().toISOString(),
    };
    const newAllTypes = {
      ...allTypes,
      [typeKey]: newTypeData,
    };
    const newCustomTypes = {
      ...customTypes,
      [typeKey]: newTypeData,
    };
    setCustomTypes(newCustomTypes);
    setAllTypes(newAllTypes);
    try {
      await saveAllTypes(newAllTypes);
    } catch (error) {
      // Revert on error
      setCustomTypes(customTypes);
      setAllTypes(allTypes);
      throw error;
    }
  };

  const updateCustomType = async (typeKey, updates) => {
    const newAllTypes = {
      ...allTypes,
      [typeKey]: { ...allTypes[typeKey], ...updates },
    };
    const newCustomTypes = {
      ...customTypes,
      [typeKey]: { ...customTypes[typeKey], ...updates },
    };
    setCustomTypes(newCustomTypes);
    setAllTypes(newAllTypes);
    try {
      await saveAllTypes(newAllTypes);
    } catch (error) {
      // Revert on error
      setCustomTypes(customTypes);
      setAllTypes(allTypes);
      throw error;
    }
  };

  const deleteCustomType = async (typeKey) => {
    // Don't allow deleting default types
    if (DEFAULT_PLACE_TYPES[typeKey]) {
      throw new Error('Cannot delete default types');
    }
    const newAllTypes = { ...allTypes };
    const newCustomTypes = { ...customTypes };
    delete newAllTypes[typeKey];
    delete newCustomTypes[typeKey];
    setCustomTypes(newCustomTypes);
    setAllTypes(newAllTypes);
    try {
      await saveAllTypes(newAllTypes);
    } catch (error) {
      // Revert on error
      setCustomTypes(customTypes);
      setAllTypes(allTypes);
      throw error;
    }
  };

  // Get all types (default + custom)
  const getAllTypes = () => {
    // Ensure we always return at least the default types
    return Object.keys(allTypes).length > 0 ? allTypes : DEFAULT_PLACE_TYPES;
  };

  return (
    <TypeContext.Provider
      value={{
        customTypes,
        addCustomType,
        updateCustomType,
        deleteCustomType,
        getAllTypes,
        isLoading,
      }}
    >
      {children}
    </TypeContext.Provider>
  );
};

