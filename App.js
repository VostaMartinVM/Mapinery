import React, {useState, useCallback, useRef, useEffect} from "react";
import {
  View,
  StatusBar,
  TouchableOpacity,
  Text,
  Dimensions,
  Animated,
} from "react-native";
import {GestureHandlerRootView} from "react-native-gesture-handler";
import {SafeAreaProvider} from "react-native-safe-area-context";
import {ItineraryProvider, useItineraries} from "./components/ItineraryContext";
import {TypeProvider, useTypes} from "./components/TypeContext";
import {FilterProvider} from "./components/FilterContext";
import {PlaceProvider, usePlaces} from "./components/PlaceContext";
import MapViewComponent from "./components/MapView";
import PlaceDetail from "./components/PlaceDetail";
import PlacesSearch from "./components/PlacesSearch";
import GooglePlaceAdder from "./components/GooglePlaceAdder";
import ItineraryMenu from "./components/ItineraryMenu";
import ItineraryButton from "./components/ItineraryButton";
import LocationButton from "./components/LocationButton";
import ErrorBoundary from "./components/ErrorBoundary";
import * as Location from "expo-location";
import {findNearbyPlaces, getPlaceDetails} from "./utils/placesApi";
import styles from "./App/styles";

function AppContent() {
  const placesContext = usePlaces();
  const itinerariesContext = useItineraries();
  useTypes();

  const allPlaces = placesContext?.places || [];
  const migratePlacesToItinerary = placesContext?.migratePlacesToItinerary;
  const currentItineraryId = itinerariesContext?.currentItineraryId;
  const itineraries = itinerariesContext?.itineraries || [];
  const places = React.useMemo(() => {
    try {
      if (!allPlaces || !Array.isArray(allPlaces) || !currentItineraryId)
        return [];
      return allPlaces.filter(
        (place) => place && place.itineraryId === currentItineraryId
      );
    } catch (error) {
      console.error("Error filtering places:", error);
      return [];
    }
  }, [allPlaces, currentItineraryId]);

  const migrationDoneRef = React.useRef(false);

  React.useEffect(() => {
    try {
      if (
        !migrationDoneRef.current &&
        itineraries &&
        Array.isArray(itineraries) &&
        itineraries.length > 0 &&
        allPlaces &&
        Array.isArray(allPlaces) &&
        allPlaces.length > 0
      ) {
        const hasUnassignedPlaces = allPlaces.some(
          (place) => place && !place.itineraryId
        );
        if (
          hasUnassignedPlaces &&
          migratePlacesToItinerary &&
          itineraries[0]?.id
        ) {
          migratePlacesToItinerary(itineraries[0].id);
          migrationDoneRef.current = true;
        }
      }
    } catch (error) {
      console.error("Error in migration effect:", error);
    }
  }, [itineraries, allPlaces, migratePlacesToItinerary]);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [mapRegion, setMapRegion] = useState(null);
  const [showSearch, setShowSearch] = useState(false);
  const [selectedGooglePlace, setSelectedGooglePlace] = useState(null);
  const [showItineraryMenu, setShowItineraryMenu] = useState(false);
  const [renderItineraryMenu, setRenderItineraryMenu] = useState(false);
  const [renderGooglePlaceMenu, setRenderGooglePlaceMenu] = useState(false);
  const screenHeight = Dimensions.get("window").height;
  
  // Animation values for menu containers (overlays appear instantly, no animation)
  const menuTranslateY = useRef(new Animated.Value(screenHeight * 0.65)).current;
  const googlePlaceMenuTranslateY = useRef(new Animated.Value(screenHeight * 0.65)).current;
  
  // Handle itinerary menu animation
  useEffect(() => {
    if (showItineraryMenu) {
      // Start rendering the menu (overlay appears instantly)
      setRenderItineraryMenu(true);
      // Menu slides up with animation
      Animated.spring(menuTranslateY, {
        toValue: 0,
        useNativeDriver: true,
        tension: 65,
        friction: 11,
      }).start();
    } else if (renderItineraryMenu) {
      // When closing, overlay disappears instantly (handled by conditional render)
      // Only animate menu container down, then remove from render
      Animated.timing(menuTranslateY, {
        toValue: screenHeight * 0.65,
        duration: 250,
        useNativeDriver: true,
      }).start(() => {
        setRenderItineraryMenu(false);
      });
    }
  }, [showItineraryMenu, screenHeight, menuTranslateY, renderItineraryMenu]);
  
  // Handle GooglePlaceAdder menu animation
  useEffect(() => {
    if (selectedGooglePlace) {
      // Start rendering the menu (overlay appears instantly)
      setRenderGooglePlaceMenu(true);
      // Menu slides up with animation
      Animated.spring(googlePlaceMenuTranslateY, {
        toValue: 0,
        useNativeDriver: true,
        tension: 65,
        friction: 11,
      }).start();
    } else if (renderGooglePlaceMenu) {
      // When closing, overlay disappears instantly (handled by conditional render)
      // Only animate menu container down, then remove from render
      Animated.timing(googlePlaceMenuTranslateY, {
        toValue: screenHeight * 0.65,
        duration: 250,
        useNativeDriver: true,
      }).start(() => {
        setRenderGooglePlaceMenu(false);
      });
    }
  }, [selectedGooglePlace, screenHeight, googlePlaceMenuTranslateY, renderGooglePlaceMenu]);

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

  const handlePlaceSelect = useCallback((place) => {
    if (!place || !place.latitude || !place.longitude) {
      return;
    }

    setSelectedPlace(place);
    setShowItineraryMenu(true);

    const newRegion = {
      latitude: Number(place.latitude),
      longitude: Number(place.longitude),
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    };

    setMapRegion(newRegion);
  }, []);

  const handleCloseDetail = useCallback(() => {
    setSelectedPlace(null);
  }, []);

  const handleRegionChange = useCallback((region) => {
    setMapRegion(region);
  }, []);

  const searchInputRef = useRef(null);

  const handlePlaceSearchSelect = useCallback(
    (googlePlace) => {
      if (googlePlace.geometry?.location) {
        setMapRegion({
          latitude: googlePlace.geometry.location.lat,
          longitude: googlePlace.geometry.location.lng,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        });
      }

      const existingPlace = places.find(
        (place) =>
          place.googlePlaceId === googlePlace.place_id ||
          (Math.abs(place.latitude - googlePlace.geometry.location.lat) <
            0.0001 &&
            Math.abs(place.longitude - googlePlace.geometry.location.lng) <
              0.0001)
      );

      if (existingPlace) {
        setSelectedPlace(existingPlace);
        setShowItineraryMenu(true);
      } else {
        setSelectedGooglePlace(googlePlace);
      }
    },
    [places]
  );

  const handleMapPress = useCallback(
    async (coordinate, placeId = null) => {
      if (searchInputRef.current) {
        searchInputRef.current.blur();
      }
    },
    [places]
  );

  const handlePoiClick = useCallback(
    async (coordinate, placeId = null) => {
      if (searchInputRef.current) {
        searchInputRef.current.blur();
      }

      try {
        let placeDetails = null;

        if (placeId) {
          placeDetails = await getPlaceDetails(placeId);
        } else {
          placeDetails = await findNearbyPlaces(
            coordinate.latitude,
            coordinate.longitude,
            50
          );
        }

        if (placeDetails) {
          handlePlaceSearchSelect(placeDetails);
        } else {
          console.log("Could not find place details for POI at:", coordinate);
        }
      } catch (error) {
        console.error("Error handling POI click:", error);
      }
    },
    [handlePlaceSearchSelect]
  );

  const handleCloseSearch = useCallback(() => {
    setShowSearch(false);
  }, []);

  const handleCloseGooglePlace = useCallback(() => {
    setSelectedGooglePlace(null);
  }, []);

  const handleGooglePlaceAdded = useCallback((place) => {
    setSelectedGooglePlace(null);
    if (place.latitude && place.longitude) {
      setMapRegion({
        latitude: place.latitude,
        longitude: place.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
    }
  }, []);

  const handleGoToMyLocation = useCallback(async () => {
    try {
      let {status} = await Location.requestForegroundPermissionsAsync();
      if (status === "granted") {
        let currentLocation = await Location.getCurrentPositionAsync({});
        const {latitude, longitude} = currentLocation.coords;
        setMapRegion({
          latitude,
          longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        });
      } else {
        console.warn("Location permission not granted");
      }
    } catch (error) {
      console.error("Error getting location:", error);
    }
  }, []);
  const isLoading = placesContext?.isLoading || itinerariesContext?.isLoading;

  if (isLoading) {
    return (
      <View
        style={[
          styles.mapContainer,
          {justifyContent: "center", alignItems: "center"},
        ]}
      >
        <StatusBar barStyle="light-content" />
        <Text style={{color: "#fff", fontSize: 18}}>Loading Mapinery...</Text>
      </View>
    );
  }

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
        <LocationButton onPress={handleGoToMyLocation} />

        <ItineraryButton
          onPress={() => {
            setShowItineraryMenu(true);
          }}
        />

        {renderItineraryMenu && (
          <>
            {/* Overlay appears instantly when opening, disappears instantly when closing */}
            {showItineraryMenu && (
              <TouchableOpacity
                style={styles.itineraryMenuOverlay}
                activeOpacity={1}
                onPress={() => {
                  setShowItineraryMenu(false);
                  setSelectedPlace(null);
                }}
              />
            )}
            {/* Menu container slides up with animation */}
            <Animated.View
              style={[
                styles.itineraryMenuContainer,
                {
                  transform: [{ translateY: menuTranslateY }],
                },
              ]}
            >
              {selectedPlace ? (
                <PlaceDetail
                  place={selectedPlace}
                  onClose={handleCloseDetail}
                />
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
            </Animated.View>
          </>
        )}
        {renderGooglePlaceMenu && (
          <>
            {/* Overlay appears instantly when opening, disappears instantly when closing */}
            {selectedGooglePlace && (
              <TouchableOpacity
                style={styles.itineraryMenuOverlay}
                activeOpacity={1}
                onPress={handleCloseGooglePlace}
              />
            )}
            {/* Menu container slides up with animation */}
            <Animated.View
              style={[
                styles.itineraryMenuContainer,
                {
                  transform: [{ translateY: googlePlaceMenuTranslateY }],
                },
              ]}
            >
              {selectedGooglePlace && (
                <GooglePlaceAdder
                  googlePlace={selectedGooglePlace}
                  onClose={handleCloseGooglePlace}
                  onAdd={handleGooglePlaceAdded}
                />
              )}
            </Animated.View>
          </>
        )}
      </View>
    </>
  );
}

export default function App() {
  React.useEffect(() => {
    if (typeof ErrorUtils !== "undefined") {
      const errorHandler = (error, isFatal) => {
        console.error("Global error:", error, "Fatal:", isFatal);
      };

      const originalErrorHandler = ErrorUtils.getGlobalHandler();
      ErrorUtils.setGlobalHandler((error, isFatal) => {
        errorHandler(error, isFatal);
        if (originalErrorHandler) {
          originalErrorHandler(error, isFatal);
        }
      });

      return () => {
        if (originalErrorHandler) {
          ErrorUtils.setGlobalHandler(originalErrorHandler);
        }
      };
    }
  }, []);

  return (
    <ErrorBoundary>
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
    </ErrorBoundary>
  );
}
