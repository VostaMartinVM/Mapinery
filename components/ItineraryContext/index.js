import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import firestoreService from '../../utils/firebase';

const COLLECTION_NAME = 'itineraries';
const ItineraryContext = createContext();

export const useItineraries = () => {
  const context = useContext(ItineraryContext);
  if (!context) {
    throw new Error('useItineraries must be used within an ItineraryProvider');
  }
  return context;
};

export const ItineraryProvider = ({ children }) => {
  const [itineraries, setItineraries] = useState([]);
  const [currentItineraryId, setCurrentItineraryId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const unsubscribeRef = useRef(null);
  const isInitializedRef = useRef(false);

  // Load itineraries from Firebase on mount and subscribe to real-time updates
  useEffect(() => {
    const initializeItineraries = async () => {
      try {
        // Set up real-time subscription
        unsubscribeRef.current = firestoreService.subscribeToCollection(
          COLLECTION_NAME,
          (data) => {
            setItineraries(data);
            
            // Set first itinerary as current if none selected and this is initial load
            if (!isInitializedRef.current && data.length > 0 && !currentItineraryId) {
              setCurrentItineraryId(data[0].id);
            }
            
            // Create default itinerary if none exist
            if (!isInitializedRef.current && data.length === 0) {
              const defaultItinerary = {
                id: Date.now().toString(),
                name: 'My Itinerary',
                icon: '📋',
                createdAt: new Date().toISOString(),
              };
              firestoreService.setDocument(COLLECTION_NAME, defaultItinerary.id, defaultItinerary);
              setCurrentItineraryId(defaultItinerary.id);
            }
            
            isInitializedRef.current = true;
            setIsLoading(false);
          }
        );
      } catch (error) {
        console.error('Error initializing itineraries:', error);
        setIsLoading(false);
      }
    };
    
    initializeItineraries();

    // Cleanup subscription on unmount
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
      await firestoreService.setDocument(COLLECTION_NAME, newItinerary.id, newItinerary);
      setCurrentItineraryId(newItinerary.id);
      return newItinerary;
    } catch (error) {
      console.error('Error adding itinerary:', error);
      throw error;
    }
  };

  const updateItinerary = async (id, updates) => {
    try {
      const existingItinerary = itineraries.find(it => it.id === id);
      if (existingItinerary) {
        await firestoreService.setDocument(COLLECTION_NAME, id, {
          ...existingItinerary,
          ...updates,
        });
      }
    } catch (error) {
      console.error('Error updating itinerary:', error);
      throw error;
    }
  };

  const deleteItinerary = async (id) => {
    try {
      await firestoreService.deleteDocument(COLLECTION_NAME, id);
      // If deleted itinerary was current, switch to first available
      const remainingItineraries = itineraries.filter(it => it.id !== id);
      if (currentItineraryId === id && remainingItineraries.length > 0) {
        setCurrentItineraryId(remainingItineraries[0].id);
      } else if (remainingItineraries.length === 0) {
        setCurrentItineraryId(null);
      }
    } catch (error) {
      console.error('Error deleting itinerary:', error);
      throw error;
    }
  };

  const setCurrentItinerary = (id) => {
    setCurrentItineraryId(id);
  };

  const currentItinerary = itineraries.find(it => it.id === currentItineraryId);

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

