import React, {useState, useCallback, useRef} from "react";
import {View, StatusBar, Text} from "react-native";
import {GestureHandlerRootView} from "react-native-gesture-handler";
import {SafeAreaProvider} from "react-native-safe-area-context";
import {AuthProvider, useAuth} from "./components/AuthContext";
import {
  ThemeProvider,
  useTheme,
  useThemedStyles,
} from "./components/ThemeContext";
import {ItineraryProvider, useItineraries} from "./components/ItineraryContext";
import {TypeProvider, useTypes} from "./components/TypeContext";
import {FilterProvider} from "./components/FilterContext";
import {PlaceProvider, usePlaces} from "./components/PlaceContext";
import LoginScreen from "./components/LoginScreen";
import MapViewComponent from "./components/MapView";
import PlaceDetail from "./components/PlaceDetail";
import PlacesSearch from "./components/PlacesSearch";
import GooglePlaceAdder from "./components/GooglePlaceAdder";
import ItineraryMenu from "./components/ItineraryMenu";
import ItineraryButton from "./components/ItineraryButton";
import LocationButton from "./components/LocationButton";
import SettingsButton from "./components/SettingsButton";
import InviteNotifications from "./components/InviteNotifications";
import VisitedFilterBar from "./components/VisitedFilterBar";
import BottomSheet from "./components/BottomSheet";
import ErrorBoundary from "./components/ErrorBoundary";
import AppDialog from "./components/AppDialog";
import * as Location from "expo-location";
import {findNearbyPlaces, getPlaceDetails} from "./utils/placesApi";
import createStyles from "./App/styles";

function AppContent() {
  const styles = useThemedStyles(createStyles);
  const {isDark} = useTheme();
  const placesContext = usePlaces();
  const isFavoritePlace = placesContext?.isFavorite || (() => false);
  const itinerariesContext = useItineraries();
  useTypes();

  const allPlaces = placesContext?.places || [];
  const currentItineraryId = itinerariesContext?.currentItineraryId;
  const currentItinerary = itinerariesContext?.currentItinerary;
  const places = React.useMemo(() => {
    if (!Array.isArray(allPlaces)) return [];
    if (currentItinerary?.isAll) {
      return allPlaces.filter((place) => place);
    }
    if (currentItinerary?.isFavorites) {
      return allPlaces.filter((place) => place && isFavoritePlace(place.id));
    }
    if (!currentItineraryId) return [];
    return allPlaces.filter(
      (place) => place && place.itineraryId === currentItineraryId
    );
  }, [allPlaces, currentItineraryId, currentItinerary, isFavoritePlace]);

  const [selectedPlace, setSelectedPlace] = useState(null);
  const [mapRegion, setMapRegion] = useState(null);
  const [selectedGooglePlace, setSelectedGooglePlace] = useState(null);
  const [showItineraryMenu, setShowItineraryMenu] = useState(false);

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

    setMapRegion({
      latitude: Number(place.latitude),
      longitude: Number(place.longitude),
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    });
  }, []);

  const handleCloseDetail = useCallback(() => {
    setSelectedPlace(null);
  }, []);

  const handleCloseItineraryMenu = useCallback(() => {
    setShowItineraryMenu(false);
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

  const handleMapPress = useCallback(() => {
    if (searchInputRef.current) {
      searchInputRef.current.blur();
    }
  }, []);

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
        }
      } catch (error) {
        console.error("Error handling POI click:", error);
      }
    },
    [handlePlaceSearchSelect]
  );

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
      <View style={styles.loadingContainer}>
        <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
        <Text style={styles.loadingText}>Loading Mapinery...</Text>
      </View>
    );
  }

  return (
    <>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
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
          mapRegion={mapRegion}
        />
        <LocationButton onPress={handleGoToMyLocation} />
        <SettingsButton />
        <InviteNotifications />
        <VisitedFilterBar />

        <ItineraryButton
          onPress={() => {
            setShowItineraryMenu(true);
          }}
          menuOpen={showItineraryMenu || !!selectedGooglePlace}
        />

        <BottomSheet
          visible={showItineraryMenu}
          onClose={handleCloseItineraryMenu}
        >
          {selectedPlace ? (
            <PlaceDetail place={selectedPlace} onClose={handleCloseDetail} />
          ) : (
            <ItineraryMenu
              onPlaceSelect={handlePlaceSelect}
              onClose={handleCloseItineraryMenu}
            />
          )}
        </BottomSheet>

        <BottomSheet
          visible={!!selectedGooglePlace}
          onClose={handleCloseGooglePlace}
        >
          {selectedGooglePlace && (
            <GooglePlaceAdder
              googlePlace={selectedGooglePlace}
              onClose={handleCloseGooglePlace}
              onAdd={handleGooglePlaceAdded}
            />
          )}
        </BottomSheet>
      </View>
    </>
  );
}

// Gate the whole app behind auth: the data providers only mount once a user
// is signed in, and are keyed by uid so switching accounts remounts them
// with fresh subscriptions.
function AuthGate() {
  const {user, isLoading} = useAuth();
  const styles = useThemedStyles(createStyles);
  const {isDark} = useTheme();

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
        <Text style={styles.loadingText}>Loading Mapinery...</Text>
      </View>
    );
  }

  if (!user) {
    return (
      <>
        <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
        <LoginScreen />
      </>
    );
  }

  return (
    <ItineraryProvider key={user.uid}>
      <TypeProvider>
        <FilterProvider>
          <PlaceProvider>
            <AppContent />
          </PlaceProvider>
        </FilterProvider>
      </TypeProvider>
    </ItineraryProvider>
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
      <ThemeProvider>
        <AppRoot />
      </ThemeProvider>
    </ErrorBoundary>
  );
}

// Below ThemeProvider so the root container background can follow the theme
function AppRoot() {
  const styles = useThemedStyles(createStyles);

  return (
    <GestureHandlerRootView style={styles.container}>
      <SafeAreaProvider>
        <AuthProvider>
          <AuthGate />
        </AuthProvider>
        <AppDialog />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
