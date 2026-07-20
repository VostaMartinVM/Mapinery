import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useRef,
} from "react";
import firestoreService from "../../utils/firebase";
import {auth} from "../../utils/auth";

const ItineraryContext = createContext();

// Virtual "show everything" selection: not a real itinerary, never persisted.
// Selecting it shows places from every itinerary combined.
export const ALL_ITINERARIES_ID = "__all__";
export const ALL_ITINERARY = {
  id: ALL_ITINERARIES_ID,
  name: "All Itineraries",
  icon: "🌍",
  color: "#4C8DFF",
  isAll: true,
};

// Favorites' color is fixed gold — not user-customizable (see sortedItineraries)
const FAVORITES_DEFAULT_COLOR = "#FFD700";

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
  const [pinnedIds, setPinnedIds] = useState({});
  const [currentItineraryId, setCurrentItineraryId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const unsubscribeRef = useRef(null);
  const isInitializedRef = useRef(false);

  const uid = auth?.currentUser?.uid || null;

  useEffect(() => {
    const initializeItineraries = async () => {
      try {
        unsubscribeRef.current = firestoreService.subscribeToMyItineraries(
          (data) => {
            try {
              const sorted = sortItineraries(data || []);
              setItineraries(sorted);

              if (!isInitializedRef.current) {
                // Ensure the user's own Favorites list always exists.
                // (Shared itineraries can appear in the list, but Favorites
                // is personal and never shared.)
                const favorites = sorted.find(
                  (it) => it.isFavorites && it.ownerId === uid
                );
                if (!favorites && firestoreService.isInitialized() && uid) {
                  const favoritesItinerary = {
                    id: `favorites-${uid}`,
                    name: "Favorites",
                    icon: "⭐",
                    isFavorites: true,
                    ownerId: uid,
                    memberIds: [uid],
                    roles: {},
                    createdAt: new Date(0).toISOString(),
                  };
                  firestoreService
                    .setItinerary(favoritesItinerary.id, favoritesItinerary)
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
                    ownerId: uid,
                    memberIds: uid ? [uid] : [],
                    roles: {},
                    createdAt: new Date().toISOString(),
                  };
                  if (firestoreService.isInitialized() && uid) {
                    firestoreService
                      .setItinerary(defaultItinerary.id, defaultItinerary)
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

  // Per-user itinerary pins, stored in the user's own space so pinning a
  // shared itinerary never affects other members
  useEffect(() => {
    if (!firestoreService.isInitialized()) return;
    return firestoreService.subscribeToDocument(
      "prefs",
      "itineraryPins",
      (data) => {
        setPinnedIds(data?.pinned || {});
      }
    );
  }, []);

  const isItineraryPinned = (id) => !!pinnedIds[id];

  const toggleItineraryPinned = async (id) => {
    // The store merges maps, so unpinning writes false instead of deleting
    const next = {...pinnedIds, [id]: !pinnedIds[id]};
    setPinnedIds(next);
    try {
      await firestoreService.setDocument("prefs", "itineraryPins", {
        pinned: next,
      });
    } catch (error) {
      setPinnedIds(pinnedIds);
      console.error("Error saving itinerary pin:", error);
      throw error;
    }
  };

  // If the current itinerary vanishes (deleted elsewhere, left, or the owner
  // removed us), fall back to the first available one. The virtual "All"
  // selection is never in the list and must survive this check.
  useEffect(() => {
    if (
      !isLoading &&
      currentItineraryId &&
      currentItineraryId !== ALL_ITINERARIES_ID &&
      itineraries.length > 0 &&
      !itineraries.some((it) => it.id === currentItineraryId)
    ) {
      setCurrentItineraryId(itineraries[0].id);
    }
  }, [itineraries, currentItineraryId, isLoading]);

  const addItinerary = async (itinerary) => {
    const newItinerary = {
      id: Date.now().toString(),
      ...itinerary,
      ownerId: uid,
      memberIds: uid ? [uid] : [],
      roles: {},
      createdAt: new Date().toISOString(),
    };
    try {
      await firestoreService.setItinerary(newItinerary.id, newItinerary);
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
        await firestoreService.setItinerary(id, {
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
    if (target && target.ownerId !== uid) {
      throw new Error("Only the owner can delete an itinerary");
    }
    try {
      await firestoreService.deleteItineraryCascade(id);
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

  // 'owner' | 'editor' | 'guest' for the signed-in user on an itinerary
  const getRole = (itinerary) => {
    if (!itinerary || itinerary.isAll || !uid) return null;
    if (itinerary.ownerId === uid) return "owner";
    return itinerary.roles?.[uid] || "guest";
  };

  // Favorites first, then pinned lists, then creation order. Favorites'
  // name/icon/color are fixed (not user-editable — see ItineraryListModal's
  // canEdit) so they're always forced here rather than only defaulted when
  // unset; that also self-heals any stray value a past edit may have saved.
  const sortedItineraries = useMemo(
    () =>
      itineraries
        .map((it) =>
          it.isFavorites
            ? {...it, name: "Favorites", icon: "⭐", color: FAVORITES_DEFAULT_COLOR}
            : it
        )
        .sort(
        (a, b) =>
          (b.isFavorites ? 1 : 0) - (a.isFavorites ? 1 : 0) ||
          (pinnedIds[b.id] ? 1 : 0) - (pinnedIds[a.id] ? 1 : 0) ||
          (a.createdAt || "").localeCompare(b.createdAt || "")
      ),
    [itineraries, pinnedIds]
  );

  const currentItinerary =
    currentItineraryId === ALL_ITINERARIES_ID
      ? ALL_ITINERARY
      : sortedItineraries.find((it) => it.id === currentItineraryId);

  return (
    <ItineraryContext.Provider
      value={{
        itineraries: sortedItineraries,
        currentItinerary,
        currentItineraryId,
        addItinerary,
        updateItinerary,
        deleteItinerary,
        setCurrentItinerary,
        getRole,
        isItineraryPinned,
        toggleItineraryPinned,
        isLoading,
      }}
    >
      {children}
    </ItineraryContext.Provider>
  );
};
