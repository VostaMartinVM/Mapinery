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

export const usePlaces = () => {
  const context = useContext(PlaceContext);
  if (!context) {
    throw new Error("usePlaces must be used within a PlaceProvider");
  }
  return context;
};

export const PlaceProvider = ({children}) => {
  const {itineraries} = useItineraries();
  const [places, setPlaces] = useState([]);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const unsubscribeRef = useRef(null);

  useEffect(() => {
    try {
      unsubscribeRef.current = firestoreService.subscribeToMyPlaces((data) => {
        setPlaces(data || []);
        setIsLoading(false);
      });
    } catch (error) {
      console.error("Error initializing places:", error);
      setPlaces([]);
      setIsLoading(false);
    }

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
      }
    };
  }, []);

  // Places carry a denormalized copy of their itinerary's memberIds so the
  // collectionGroup subscription above can find them.
  const memberIdsFor = (itineraryId) => {
    const itinerary = itineraries.find((it) => it.id === itineraryId);
    return itinerary?.memberIds || [];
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
      memberIds: memberIdsFor(finalItineraryId),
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
        selectPlace,
        clearSelection,
        isLoading,
      }}
    >
      {children}
    </PlaceContext.Provider>
  );
};
