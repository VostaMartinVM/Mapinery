import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
} from "react";
import firestoreService from "../../utils/firebase";

const COLLECTION_NAME = "itineraries";
const ItineraryContext = createContext();

// Favorites always comes first, the rest keep creation order
const sortItineraries = (list) =>
  [...list].sort(
    (a, b) =>
      (b.isFavorites ? 1 : 0) - (a.isFavorites ? 1 : 0) ||
      (a.createdAt || "").localeCompare(b.createdAt || "")
  );

export const useItineraries = () => {
  const context = useContext(ItineraryContext);
  if (!context) {
    throw new Error("useItineraries must be used within an ItineraryProvider");
  }
  return context;
};

export const ItineraryProvider = ({children}) => {
  const [itineraries, setItineraries] = useState([]);
  const [currentItineraryId, setCurrentItineraryId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const unsubscribeRef = useRef(null);
  const isInitializedRef = useRef(false);

  useEffect(() => {
    const initializeItineraries = async () => {
      try {
        unsubscribeRef.current = firestoreService.subscribeToCollection(
          COLLECTION_NAME,
          (data) => {
            try {
              const sorted = sortItineraries(data || []);
              setItineraries(sorted);

              if (!isInitializedRef.current) {
                // Ensure the special Favorites list always exists and is first
                const favorites = sorted.find((it) => it.isFavorites);
                if (!favorites && firestoreService.isInitialized()) {
                  const favoritesItinerary = {
                    id: `favorites-${Date.now()}`,
                    name: "Favorites",
                    icon: "⭐",
                    isFavorites: true,
                    createdAt: new Date(0).toISOString(),
                  };
                  firestoreService
                    .setDocument(
                      COLLECTION_NAME,
                      favoritesItinerary.id,
                      favoritesItinerary
                    )
                    .catch((err) => {
                      console.error("Error creating Favorites list:", err);
                    });
                  if (!currentItineraryId) {
                    setCurrentItineraryId(favoritesItinerary.id);
                  }
                } else if (!currentItineraryId && sorted.length > 0) {
                  setCurrentItineraryId(sorted[0].id);
                }

                if (!data || data.length === 0) {
                  const defaultItinerary = {
                    id: Date.now().toString(),
                    name: "My Itinerary",
                    icon: "📋",
                    createdAt: new Date().toISOString(),
                  };
                  if (firestoreService.isInitialized()) {
                    firestoreService
                      .setDocument(
                        COLLECTION_NAME,
                        defaultItinerary.id,
                        defaultItinerary
                      )
                      .catch((err) => {
                        console.error("Error creating default itinerary:", err);
                      });
                  }
                }
              }

              isInitializedRef.current = true;
              setIsLoading(false);
            } catch (error) {
              console.error("Error processing itineraries data:", error);
              setIsLoading(false);
            }
          }
        );
      } catch (error) {
        console.error("Error initializing itineraries:", error);
        setItineraries([]);
        setIsLoading(false);
      }
    };

    initializeItineraries();

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
      }
    };
  }, []);

  const addItinerary = async (itinerary) => {
    const newItinerary = {
      id: Date.now().toString(),
      ...itinerary,
      createdAt: new Date().toISOString(),
    };
    try {
      await firestoreService.setDocument(
        COLLECTION_NAME,
        newItinerary.id,
        newItinerary
      );
      setCurrentItineraryId(newItinerary.id);
      return newItinerary;
    } catch (error) {
      console.error("Error adding itinerary:", error);
      throw error;
    }
  };

  const updateItinerary = async (id, updates) => {
    try {
      const existingItinerary = itineraries.find((it) => it.id === id);
      if (existingItinerary) {
        await firestoreService.setDocument(COLLECTION_NAME, id, {
          ...existingItinerary,
          ...updates,
        });
      }
    } catch (error) {
      console.error("Error updating itinerary:", error);
      throw error;
    }
  };

  const deleteItinerary = async (id) => {
    const target = itineraries.find((it) => it.id === id);
    if (target?.isFavorites) {
      throw new Error("The Favorites list cannot be deleted");
    }
    try {
      await firestoreService.deleteDocument(COLLECTION_NAME, id);
      const remainingItineraries = itineraries.filter((it) => it.id !== id);
      if (currentItineraryId === id && remainingItineraries.length > 0) {
        setCurrentItineraryId(remainingItineraries[0].id);
      } else if (remainingItineraries.length === 0) {
        setCurrentItineraryId(null);
      }
    } catch (error) {
      console.error("Error deleting itinerary:", error);
      throw error;
    }
  };

  const setCurrentItinerary = (id) => {
    setCurrentItineraryId(id);
  };

  const currentItinerary = itineraries.find(
    (it) => it.id === currentItineraryId
  );

  return (
    <ItineraryContext.Provider
      value={{
        itineraries,
        currentItinerary,
        currentItineraryId,
        addItinerary,
        updateItinerary,
        deleteItinerary,
        setCurrentItinerary,
        isLoading,
      }}
    >
      {children}
    </ItineraryContext.Provider>
  );
};
