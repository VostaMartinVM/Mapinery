import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
} from "react";
import firestoreService from "../../utils/firebase";
import {useItineraries} from "../ItineraryContext";

const PlaceContext = createContext();

// Favorite star and list-pin state used to live as fields on the shared
// place document, which meant starring/pinning a place in a shared
// itinerary did it for every member. Both are personal, so they're stored
// in the user's own space instead (like itinerary/type pins) — favorites as
// a flat set of place ids, pins per viewing context (an itinerary id; the
// Favorites list is itself a real itinerary id, so it naturally gets its
// own pin bucket with no special-casing needed).
const FAVORITES_COLLECTION_NAME = "prefs";
const FAVORITES_DOCUMENT_ID = "placeFavorites";
const PINS_COLLECTION_NAME = "prefs";
const PINS_DOCUMENT_ID = "placePins";

export const usePlaces = () => {
  const context = useContext(PlaceContext);
  if (!context) {
    throw new Error("usePlaces must be used within a PlaceProvider");
  }
  return context;
};

export const PlaceProvider = ({children}) => {
  const {itineraries, isLoading: itinerariesLoading} = useItineraries();
  const [places, setPlaces] = useState([]);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [favoriteIds, setFavoriteIds] = useState({});
  const [pinsByItinerary, setPinsByItinerary] = useState({});
  // itineraryId -> {unsubscribe, places}. One listener per itinerary the
  // user is a member of (rules prove read access straight off the parent's
  // memberIds, so there's no fan-in query to subscribe to instead).
  const bucketsRef = useRef(new Map());
  const favoritesUnsubscribeRef = useRef(null);
  const pinsUnsubscribeRef = useRef(null);

  useEffect(() => {
    const buckets = bucketsRef.current;
    const recomputePlaces = () => {
      const merged = [];
      for (const bucket of buckets.values()) {
        merged.push(...bucket.places);
      }
      setPlaces(merged);
    };

    try {
      const currentIds = new Set(itineraries.map((it) => it.id));

      for (const id of currentIds) {
        if (buckets.has(id)) continue;
        const bucket = {unsubscribe: null, places: []};
        buckets.set(id, bucket);
        bucket.unsubscribe = firestoreService.subscribeToItineraryPlaces(id, (data) => {
          bucket.places = data || [];
          recomputePlaces();
        });
      }

      for (const id of Array.from(buckets.keys())) {
        if (currentIds.has(id)) continue;
        buckets.get(id).unsubscribe?.();
        buckets.delete(id);
      }

      recomputePlaces();
      if (!itinerariesLoading) {
        setIsLoading(false);
      }
    } catch (error) {
      console.error("Error initializing places:", error);
      setPlaces([]);
      setIsLoading(false);
    }
  }, [itineraries, itinerariesLoading]);

  useEffect(() => {
    return () => {
      bucketsRef.current.forEach((bucket) => bucket.unsubscribe?.());
      bucketsRef.current.clear();
    };
  }, []);

  useEffect(() => {
    if (!firestoreService.isInitialized()) return;
    favoritesUnsubscribeRef.current = firestoreService.subscribeToDocument(
      FAVORITES_COLLECTION_NAME,
      FAVORITES_DOCUMENT_ID,
      (data) => {
        setFavoriteIds(data?.favorites || {});
      }
    );
    return () => {
      if (favoritesUnsubscribeRef.current) {
        favoritesUnsubscribeRef.current();
      }
    };
  }, []);

  useEffect(() => {
    if (!firestoreService.isInitialized()) return;
    pinsUnsubscribeRef.current = firestoreService.subscribeToDocument(
      PINS_COLLECTION_NAME,
      PINS_DOCUMENT_ID,
      (data) => {
        setPinsByItinerary(data?.pins || {});
      }
    );
    return () => {
      if (pinsUnsubscribeRef.current) {
        pinsUnsubscribeRef.current();
      }
    };
  }, []);

  // Self-healing cleanup: if a favorite points at a place we can no longer
  // read — we were removed from its itinerary, we left it, or it/the
  // itinerary was deleted — drop the now-meaningless flag. Nobody else can
  // do this for us: writes to our own prefs only ever succeed from our own
  // signed-in session (an owner removing us has no permission to touch our
  // data), so this runs whenever our place list changes and quietly
  // reconciles itself the next time we're actually online to see it.
  useEffect(() => {
    if (isLoading) return;
    const orphaned = Object.keys(favoriteIds).filter(
      (id) => favoriteIds[id] && !places.some((p) => p.id === id)
    );
    if (orphaned.length === 0) return;
    const next = {...favoriteIds};
    orphaned.forEach((id) => delete next[id]);
    setFavoriteIds(next);
    firestoreService
      .setDocument(FAVORITES_COLLECTION_NAME, FAVORITES_DOCUMENT_ID, {favorites: next})
      .catch((error) => {
        console.error("Error cleaning up orphaned favorites:", error);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [places, favoriteIds, isLoading]);

  const isFavorite = (placeId) => !!favoriteIds[placeId];

  const setFavorite = async (placeId, value) => {
    const next = {...favoriteIds, [placeId]: value};
    if (!value) delete next[placeId];
    setFavoriteIds(next);
    try {
      await firestoreService.setDocument(FAVORITES_COLLECTION_NAME, FAVORITES_DOCUMENT_ID, {
        favorites: next,
      });
    } catch (error) {
      setFavoriteIds(favoriteIds);
      console.error("Error saving favorite:", error);
      throw error;
    }
  };

  const toggleFavorite = (placeId) => setFavorite(placeId, !isFavorite(placeId));

  const isPlacePinned = (itineraryId, placeId) =>
    !!pinsByItinerary[itineraryId || "__unscoped__"]?.[placeId];

  const togglePlacePinned = async (itineraryId, placeId) => {
    const scope = itineraryId || "__unscoped__";
    const scopePins = pinsByItinerary[scope] || {};
    const nowPinned = !scopePins[placeId];
    const newScopePins = {...scopePins, [placeId]: nowPinned};
    if (!nowPinned) delete newScopePins[placeId];
    const newPinsByItinerary = {...pinsByItinerary, [scope]: newScopePins};
    setPinsByItinerary(newPinsByItinerary);
    try {
      await firestoreService.setDocument(PINS_COLLECTION_NAME, PINS_DOCUMENT_ID, {
        pins: newPinsByItinerary,
      });
    } catch (error) {
      setPinsByItinerary(pinsByItinerary);
      console.error("Error saving place pin:", error);
      throw error;
    }
  };

  const addPlace = async (place, itineraryId = null) => {
    const finalItineraryId = itineraryId || place.itineraryId;
    if (!finalItineraryId) {
      const error = new Error(
        "Cannot add place without itineraryId. Please select or create an itinerary first."
      );
      console.error("Cannot add place without itineraryId");
      throw error;
    }

    const newPlace = {
      id: Date.now().toString(),
      types: place.types || (place.type ? [place.type] : ["other"]),
      ...place,
      itineraryId: finalItineraryId,
      createdAt: new Date().toISOString(),
    };

    try {
      await firestoreService.setPlace(finalItineraryId, newPlace.id, newPlace);
      return newPlace;
    } catch (error) {
      console.error("Error adding place:", error);
      throw error;
    }
  };

  const updatePlace = async (id, updates) => {
    try {
      const existingPlace = places.find((p) => p.id === id);
      if (existingPlace) {
        await firestoreService.setPlace(existingPlace.itineraryId, id, {
          ...existingPlace,
          ...updates,
        });
        if (selectedPlace?.id === id) {
          setSelectedPlace({...selectedPlace, ...updates});
        }
      }
    } catch (error) {
      console.error("Error updating place:", error);
      throw error;
    }
  };

  const deletePlace = async (id) => {
    try {
      const existingPlace = places.find((p) => p.id === id);
      if (existingPlace) {
        await firestoreService.deletePlaceDoc(existingPlace.itineraryId, id);
      }
      if (selectedPlace?.id === id) {
        setSelectedPlace(null);
      }
    } catch (error) {
      console.error("Error deleting place:", error);
      throw error;
    }
  };

  // When a type is removed from an itinerary, places that used it must keep
  // some type rather than silently pointing at a dead key (previously only
  // patched over visually with a fallback at render time). Drops the key
  // from each affected place's `types`, falling back to the real `other`
  // type if that was its only one, and repoints `priorityType`/legacy `type`
  // if either was pointing at the removed key.
  const reassignTypeToOther = async (itineraryId, typeKey) => {
    const affected = places.filter((place) => {
      if (place.itineraryId !== itineraryId) return false;
      const types = place.types || (place.type ? [place.type] : ["other"]);
      return types.includes(typeKey);
    });
    await Promise.all(
      affected.map((place) => {
        const types = place.types || (place.type ? [place.type] : ["other"]);
        const remaining = types.filter((t) => t !== typeKey);
        const finalTypes = remaining.length > 0 ? remaining : ["other"];
        const updates = {types: finalTypes};
        if (place.priorityType === typeKey) {
          updates.priorityType = finalTypes[0];
        }
        if (place.type === typeKey) {
          updates.type = finalTypes[0];
        }
        return updatePlace(place.id, updates);
      })
    );
  };

  const selectPlace = (place) => {
    setSelectedPlace(place);
  };

  const clearSelection = () => {
    setSelectedPlace(null);
  };

  return (
    <PlaceContext.Provider
      value={{
        places,
        selectedPlace,
        addPlace,
        updatePlace,
        deletePlace,
        reassignTypeToOther,
        selectPlace,
        clearSelection,
        isLoading,
        isFavorite,
        setFavorite,
        toggleFavorite,
        isPlacePinned,
        togglePlacePinned,
      }}
    >
      {children}
    </PlaceContext.Provider>
  );
};
