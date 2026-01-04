import React, { useState, useCallback, useRef } from 'react';
import { View, StatusBar, TouchableOpacity, Text, Dimensions } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ItineraryProvider, useItineraries } from './components/ItineraryContext';
import { TypeProvider } from './components/TypeContext';
import { FilterProvider } from './components/FilterContext';
import { PlaceProvider, usePlaces } from './components/PlaceContext';
import MapViewComponent from './components/MapView';
import PlaceDetail from './components/PlaceDetail';
import PlacesSearch from './components/PlacesSearch';
import GooglePlaceAdder from './components/GooglePlaceAdder';
import ItineraryMenu from './components/ItineraryMenu';
import ItineraryButton from './components/ItineraryButton';
import { findNearbyPlaces, getPlaceDetails } from './utils/placesApi';
import styles from './App/styles';

function AppContent() {
  const { places: allPlaces, migratePlacesToItinerary } = usePlaces();
  const { currentItineraryId, itineraries } = useItineraries();
  const places = allPlaces.filter(place => place.itineraryId === currentItineraryId);
  const migrationDoneRef = React.useRef(false);

  // Migrate places without itineraryId to the first itinerary (backward compatibility)
  React.useEffect(() => {
    if (!migrationDoneRef.current && itineraries.length > 0 && allPlaces.length > 0) {
      const hasUnassignedPlaces = allPlaces.some(place => !place.itineraryId);
      if (hasUnassignedPlaces && migratePlacesToItinerary) {
        migratePlacesToItinerary(itineraries[0].id);
        migrationDoneRef.current = true;
      }
    }
  }, [itineraries, allPlaces, migratePlacesToItinerary]);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [mapRegion, setMapRegion] = useState(null);
  const [showSearch, setShowSearch] = useState(false);
  const [selectedGooglePlace, setSelectedGooglePlace] = useState(null);
  const [showItineraryMenu, setShowItineraryMenu] = useState(false);
  const screenHeight = Dimensions.get('window').height;

  // Handle marker press - opens place details in itinerary menu
  const handleMarkerPress = useCallback((place) => {
    setSelectedPlace(place);
    setShowItineraryMenu(true);
    if (place) {
      setMapRegion({
        latitude: place.latitude,
        longitude: place.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
    }
  }, []);

  // Handle place selection from list - shows place details and animates map
  const handlePlaceSelect = useCallback((place) => {
    if (!place || !place.latitude || !place.longitude) {
      return;
    }
    
    // Set selected place and show menu first
    setSelectedPlace(place);
    setShowItineraryMenu(true);
    
    // Then move map to the place location
    const newRegion = {
      latitude: Number(place.latitude),
      longitude: Number(place.longitude),
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    };
    
    // Set map region - this will trigger the useEffect in MapView
    setMapRegion(newRegion);
  }, []);

  // Handle close detail - closes place detail and shows list
  const handleCloseDetail = useCallback(() => {
    setSelectedPlace(null);
  }, []);


  const handleRegionChange = useCallback((region) => {
    setMapRegion(region);
  }, []);

  const searchInputRef = useRef(null);

  // TODO: Handle map press - should detect if clicked on existing place or find new Google Place
  const handleMapPress = useCallback(async (coordinate, placeId = null) => {
    // Blur search input when map is pressed
    if (searchInputRef.current) {
      searchInputRef.current.blur();
    }
    // Check if clicked on existing place marker (within tolerance)
    // If yes, show its details
    // If no, try to find Google Place at that location
    // If found and exists in itinerary, show details
    // If found and not in itinerary, show add dialog
  }, [places]);

  // Handle POI click - find the place and trigger add flow (same as search)
  const handlePoiClick = useCallback(async (coordinate, placeId = null) => {
    // Blur search input when POI is clicked
    if (searchInputRef.current) {
      searchInputRef.current.blur();
    }

    try {
      let placeDetails = null;
      
      // If we have a placeId (though onPoiClick usually doesn't provide it), use it directly
      if (placeId) {
        placeDetails = await getPlaceDetails(placeId);
      } else {
        // Otherwise, use nearby search to find the place at this coordinate
        placeDetails = await findNearbyPlaces(coordinate.latitude, coordinate.longitude, 50);
      }

      if (placeDetails) {
        // Use the same flow as search - this will check if place exists and show add dialog or details
        handlePlaceSearchSelect(placeDetails);
      } else {
        // Could not find place details - might want to show an error or just ignore
        console.log('Could not find place details for POI at:', coordinate);
      }
    } catch (error) {
      console.error('Error handling POI click:', error);
    }
  }, [handlePlaceSearchSelect]);

  // Handle place selection from search - check if exists, show details or add dialog
  const handlePlaceSearchSelect = useCallback((googlePlace) => {
    // Move map to the place location first
    if (googlePlace.geometry?.location) {
      setMapRegion({
        latitude: googlePlace.geometry.location.lat,
        longitude: googlePlace.geometry.location.lng,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
    }
    
    // Check if place already exists in itinerary (by googlePlaceId or coordinates)
    const existingPlace = places.find(place => 
      place.googlePlaceId === googlePlace.place_id ||
      (Math.abs(place.latitude - googlePlace.geometry.location.lat) < 0.0001 &&
       Math.abs(place.longitude - googlePlace.geometry.location.lng) < 0.0001)
    );
    
    if (existingPlace) {
      // Place already exists, show its details
      setSelectedPlace(existingPlace);
      setShowItineraryMenu(true);
    } else {
      // New place, show add dialog
      setSelectedGooglePlace(googlePlace);
    }
  }, [places]);

  // Handle close search - hide search overlay
  const handleCloseSearch = useCallback(() => {
    setShowSearch(false);
  }, []);

  // Handle close Google Place - hide add place dialog
  const handleCloseGooglePlace = useCallback(() => {
    setSelectedGooglePlace(null);
  }, []);

  // Handle Google Place added - close add dialog, don't show place details
  const handleGooglePlaceAdded = useCallback((place) => {
    setSelectedGooglePlace(null);
    // Don't open place details, just close the dialog
    // Animate map to the new place location
    if (place.latitude && place.longitude) {
      setMapRegion({
        latitude: place.latitude,
        longitude: place.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
    }
  }, []);



  return (
    <>
      <StatusBar barStyle="light-content" />
          <View style={styles.mapContainer}>
            <MapViewComponent 
              onMarkerPress={handleMarkerPress} 
              onRegionChange={handleRegionChange}
              initialRegion={mapRegion}
              onMapPress={handleMapPress}
              onPoiClick={handlePoiClick}
              mapRegion={mapRegion}
            />
            <PlacesSearch
              ref={searchInputRef}
              onPlaceSelect={handlePlaceSearchSelect}
              onClose={handleCloseSearch}
              mapRegion={mapRegion}
            />
            {/* Itinerary Button - Opens the itinerary menu */}
            <ItineraryButton
              onPress={() => {
                setShowItineraryMenu(true);
              }}
            />
            
            {showItineraryMenu && (
              <>
                <TouchableOpacity
                  style={styles.itineraryMenuOverlay}
                  activeOpacity={1}
                  onPress={() => {
                    setShowItineraryMenu(false);
                    setSelectedPlace(null);
                  }}
                />
                <View style={styles.itineraryMenuContainer}>
                  {selectedPlace ? (
                    <PlaceDetail place={selectedPlace} onClose={handleCloseDetail} />
                  ) : (
                    <ItineraryMenu 
                      onPlaceSelect={handlePlaceSelect}
                      onClose={() => {
                        setShowItineraryMenu(false);
                        setSelectedPlace(null);
                      }}
                      mapRegion={mapRegion}
                    />
                  )}
                </View>
              </>
            )}
            {selectedGooglePlace && (
              <>
                <TouchableOpacity
                  style={styles.itineraryMenuOverlay}
                  activeOpacity={1}
                  onPress={handleCloseGooglePlace}
                />
                <View style={styles.itineraryMenuContainer}>
                  <GooglePlaceAdder
                    googlePlace={selectedGooglePlace}
                    onClose={handleCloseGooglePlace}
                    onAdd={handleGooglePlaceAdded}
                  />
                </View>
              </>
            )}
          </View>
    </>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={styles.container}>
      <SafeAreaProvider>
        <ItineraryProvider>
          <TypeProvider>
            <FilterProvider>
              <PlaceProvider>
                <AppContent />
              </PlaceProvider>
            </FilterProvider>
          </TypeProvider>
        </ItineraryProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
