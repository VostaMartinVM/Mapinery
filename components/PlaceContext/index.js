import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import firestoreService from '../../utils/firebase';

const COLLECTION_NAME = 'places';
const PlaceContext = createContext();

export const usePlaces = () => {
  const context = useContext(PlaceContext);
  if (!context) {
    throw new Error('usePlaces must be used within a PlaceProvider');
  }
  return context;
};

export const PlaceProvider = ({ children }) => {
  const [places, setPlaces] = useState([]);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const unsubscribeRef = useRef(null);

  // Migrate places without itineraryId to a default itinerary
  const migratePlacesToItinerary = async (defaultItineraryId) => {
    if (!defaultItineraryId) return;
    
    const unassignedPlaces = places.filter(place => !place.itineraryId);
    if (unassignedPlaces.length === 0) return;
    
    // Update each unassigned place in Firebase
    for (const place of unassignedPlaces) {
      try {
        await firestoreService.setDocument(COLLECTION_NAME, place.id, {
          ...place,
          itineraryId: defaultItineraryId,
        });
      } catch (error) {
        console.error('Error migrating place:', error);
      }
    }
  };

  // Load places from Firebase on mount and subscribe to real-time updates
  useEffect(() => {
    const initializePlaces = () => {
      try {
        // Set up real-time subscription
        unsubscribeRef.current = firestoreService.subscribeToCollection(
          COLLECTION_NAME,
          (data) => {
            setPlaces(data);
            setIsLoading(false);
          }
        );
      } catch (error) {
        console.error('Error initializing places:', error);
        setIsLoading(false);
      }
    };
    
    initializePlaces();

    // Cleanup subscription on unmount
    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
      }
    };
  }, []);

  const addPlace = async (place, itineraryId = null) => {
    // Require itineraryId - places must belong to an itinerary
    const finalItineraryId = itineraryId || place.itineraryId;
    if (!finalItineraryId) {
      console.error('Cannot add place without itineraryId');
      return null;
    }
    
    const newPlace = {
      id: Date.now().toString(),
      itineraryId: finalItineraryId,
      // Support both old single type and new types array format
      types: place.types || (place.type ? [place.type] : ['other']),
      ...place,
      createdAt: new Date().toISOString(),
    };
    
    try {
      await firestoreService.setDocument(COLLECTION_NAME, newPlace.id, newPlace);
      return newPlace;
    } catch (error) {
      console.error('Error adding place:', error);
      throw error;
    }
  };

  const updatePlace = async (id, updates) => {
    try {
      const existingPlace = places.find(p => p.id === id);
      if (existingPlace) {
        await firestoreService.setDocument(COLLECTION_NAME, id, {
          ...existingPlace,
          ...updates,
        });
        // Update selected place if it's the one being updated
        if (selectedPlace?.id === id) {
          setSelectedPlace({ ...selectedPlace, ...updates });
        }
      }
    } catch (error) {
      console.error('Error updating place:', error);
      throw error;
    }
  };

  const deletePlace = async (id) => {
    try {
      await firestoreService.deleteDocument(COLLECTION_NAME, id);
      if (selectedPlace?.id === id) {
        setSelectedPlace(null);
      }
    } catch (error) {
      console.error('Error deleting place:', error);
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
        migratePlacesToItinerary,
        isLoading,
      }}
    >
      {children}
    </PlaceContext.Provider>
  );
};


