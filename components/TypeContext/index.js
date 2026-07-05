import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
} from "react";
import firestoreService from "../../utils/firebase";
import {PLACE_TYPES as DEFAULT_PLACE_TYPES} from "../../constants/placeTypes";

const COLLECTION_NAME = "types";
const DOCUMENT_ID = "allTypes";
const TypeContext = createContext();

export const useTypes = () => {
  const context = useContext(TypeContext);
  if (!context) {
    throw new Error("useTypes must be used within a TypeProvider");
  }
  return context;
};

export const TypeProvider = ({children}) => {
  const [customTypes, setCustomTypes] = useState({});
  const [allTypes, setAllTypes] = useState(DEFAULT_PLACE_TYPES);
  const [isLoading, setIsLoading] = useState(true);
  const unsubscribeRef = useRef(null);
  const isInitializedRef = useRef(false);

  const saveAllTypes = async (types) => {
    try {
      if (firestoreService.isInitialized()) {
        await firestoreService.setDocument(COLLECTION_NAME, DOCUMENT_ID, {
          types,
          updatedAt: new Date().toISOString(),
        });
      }
    } catch (error) {
      console.error("Error saving types:", error);
      throw error;
    }
  };

  useEffect(() => {
    const initializeTypes = async () => {
      try {
        if (firestoreService.isInitialized()) {
          const existingData = await firestoreService.getDocument(
            COLLECTION_NAME,
            DOCUMENT_ID
          );
          if (!existingData || !existingData.types) {
            setAllTypes(DEFAULT_PLACE_TYPES);
            setCustomTypes({});
            try {
              await saveAllTypes(DEFAULT_PLACE_TYPES);
            } catch (error) {
              console.error("Error saving default types:", error);
            }
            isInitializedRef.current = true;
            setIsLoading(false);
          }
        } else {
          setAllTypes(DEFAULT_PLACE_TYPES);
          setCustomTypes({});
          isInitializedRef.current = true;
          setIsLoading(false);
        }

        if (firestoreService.isInitialized()) {
          unsubscribeRef.current = firestoreService.subscribeToDocument(
            COLLECTION_NAME,
            DOCUMENT_ID,
            (data) => {
              try {
                if (data && data.types) {
                  setAllTypes(data.types);
                  const customOnly = {};
                  Object.keys(data.types).forEach((key) => {
                    if (!DEFAULT_PLACE_TYPES[key]) {
                      customOnly[key] = data.types[key];
                    }
                  });
                  setCustomTypes(customOnly);
                } else {
                  setAllTypes(DEFAULT_PLACE_TYPES);
                  setCustomTypes({});
                }
                isInitializedRef.current = true;
                setIsLoading(false);
              } catch (error) {
                console.error("Error processing types data:", error);
                setAllTypes(DEFAULT_PLACE_TYPES);
                setCustomTypes({});
                setIsLoading(false);
              }
            }
          );
        }
      } catch (error) {
        console.error("Error initializing types:", error);
        setAllTypes(DEFAULT_PLACE_TYPES);
        setCustomTypes({});
        setIsLoading(false);
      }
    };

    initializeTypes();

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
      }
    };
  }, []);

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
      setCustomTypes(customTypes);
      setAllTypes(allTypes);
      throw error;
    }
  };

  const updateCustomType = async (typeKey, updates) => {
    const newAllTypes = {
      ...allTypes,
      [typeKey]: {...allTypes[typeKey], ...updates},
    };
    const newCustomTypes = {
      ...customTypes,
      [typeKey]: {...customTypes[typeKey], ...updates},
    };
    setCustomTypes(newCustomTypes);
    setAllTypes(newAllTypes);
    try {
      await saveAllTypes(newAllTypes);
    } catch (error) {
      setCustomTypes(customTypes);
      setAllTypes(allTypes);
      throw error;
    }
  };

  const deleteCustomType = async (typeKey) => {
    if (DEFAULT_PLACE_TYPES[typeKey]) {
      throw new Error("Cannot delete default types");
    }
    const newAllTypes = {...allTypes};
    const newCustomTypes = {...customTypes};
    delete newAllTypes[typeKey];
    delete newCustomTypes[typeKey];
    setCustomTypes(newCustomTypes);
    setAllTypes(newAllTypes);
    try {
      await saveAllTypes(newAllTypes);
    } catch (error) {
      setCustomTypes(customTypes);
      setAllTypes(allTypes);
      throw error;
    }
  };

  // Pin/unpin a type (works for default and custom types alike — the whole
  // types map is persisted, so the flag survives on default types too)
  const toggleTypePinned = async (typeKey) => {
    const current = allTypes[typeKey];
    if (!current) return;
    const newAllTypes = {
      ...allTypes,
      [typeKey]: {...current, pinned: !current.pinned},
    };
    setAllTypes(newAllTypes);
    try {
      await saveAllTypes(newAllTypes);
    } catch (error) {
      setAllTypes(allTypes);
      throw error;
    }
  };

  const getAllTypes = () => {
    return Object.keys(allTypes).length > 0 ? allTypes : DEFAULT_PLACE_TYPES;
  };

  return (
    <TypeContext.Provider
      value={{
        customTypes,
        addCustomType,
        updateCustomType,
        deleteCustomType,
        toggleTypePinned,
        getAllTypes,
        isLoading,
      }}
    >
      {children}
    </TypeContext.Provider>
  );
};
