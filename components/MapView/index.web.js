import React, {useState, useEffect, useRef, useCallback} from "react";
import {View, Text, StyleSheet} from "react-native";
import {GoogleMap, Marker, useJsApiLoader} from "@react-google-maps/api";
import {MarkerClusterer} from "@googlemaps/markerclusterer";
import * as Location from "expo-location";
import {usePlaces} from "../PlaceContext";
import {useItineraries} from "../ItineraryContext";
import {useTypes} from "../TypeContext";
import {useFilter} from "../FilterContext";
import Constants from "expo-constants";
import {NIGHT_MAP_STYLE} from "../../constants/mapStyle";
import {useTheme} from "../ThemeContext";

const GOOGLE_MAPS_API_KEY =
  typeof window !== "undefined" && window.EXPO_PUBLIC_FIREBASE_API_KEY
    ? window.EXPO_PUBLIC_FIREBASE_API_KEY
    : Constants.expoConfig?.extra?.googleMapsApiKey ||
      process.env.EXPO_PUBLIC_FIREBASE_API_KEY ||
      "";

const containerStyle = {
  width: "100%",
  height: "100%",
};

// Static libraries array to prevent LoadScript re-render warning.
// Places lookups go through the Places API (New) REST endpoints in
// utils/placesApi.js, so the legacy "places" JS library is no longer loaded.
const LIBRARIES = [];

export default function MapViewWeb({
  onMarkerPress,
  onRegionChange,
  initialRegion,
  onMapPress,
  onPoiClick,
  mapRegion,
}) {
  const {colors, isDark} = useTheme();
  const {places: allPlaces, selectedPlace, isFavorite} = usePlaces();
  const {currentItineraryId, currentItinerary} = useItineraries();
  const {getAllTypes} = useTypes();
  const {selectedFilters, visitedFilter} = useFilter();
  const allTypes = getAllTypes();

  let places = currentItinerary?.isAll
    ? allPlaces
    : currentItinerary?.isFavorites
      ? allPlaces.filter((place) => isFavorite(place.id))
      : currentItineraryId
        ? allPlaces.filter((place) => place.itineraryId === currentItineraryId)
        : [];

  if (selectedFilters.length > 0) {
    places = places.filter((place) => {
      const placeTypes = place.types || (place.type ? [place.type] : ["other"]);
      return selectedFilters.every((f) => placeTypes.includes(f));
    });
  }

  if (visitedFilter !== "all") {
    places = places.filter((place) =>
      visitedFilter === "visited" ? !!place.visited : !place.visited,
    );
  }

  const validPlaces = places.filter(
    (place) => place.latitude != null && place.longitude != null,
  );

  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const clustererRef = useRef(null);
  const isProgrammaticUpdateRef = useRef(false);
  const [center, setCenter] = useState({
    lat: initialRegion?.latitude || 37.78825,
    lng: initialRegion?.longitude || -122.4324,
  });
  const [zoom, setZoom] = useState(13);
  const [userLocation, setUserLocation] = useState(null);

  const {isLoaded, loadError} = useJsApiLoader({
    id: "google-map-script",
    googleMapsApiKey: GOOGLE_MAPS_API_KEY,
    libraries: LIBRARIES,
  });

  useEffect(() => {
    if (loadError) {
      console.error("Google Maps API load error:", loadError);
    }
  }, [loadError]);

  useEffect(() => {
    (async () => {
      try {
        let {status} = await Location.requestForegroundPermissionsAsync();
        if (status === "granted") {
          let currentLocation = await Location.getCurrentPositionAsync({});
          const {latitude, longitude} = currentLocation.coords;
          setCenter({lat: latitude, lng: longitude});
          setUserLocation({lat: latitude, lng: longitude});
        }
      } catch (error) {
        console.log("Error getting location:", error);
      }
    })();
  }, []);

  useEffect(() => {
    if (mapRegion && mapRegion.latitude && mapRegion.longitude) {
      // Mark that we're doing a programmatic update to prevent infinite loop
      isProgrammaticUpdateRef.current = true;
      setCenter({
        lat: mapRegion.latitude,
        lng: mapRegion.longitude,
      });
      if (mapRef.current) {
        mapRef.current.panTo({
          lat: mapRegion.latitude,
          lng: mapRegion.longitude,
        });
      }
      // Reset flag after a short delay to allow panTo to complete
      setTimeout(() => {
        isProgrammaticUpdateRef.current = false;
      }, 100);
    }
  }, [mapRegion]);

  const clickListenerRef = useRef(null);
  const onPoiClickRef = useRef(onPoiClick);
  const onMapPressRef = useRef(onMapPress);

  // Update refs when callbacks change
  useEffect(() => {
    onPoiClickRef.current = onPoiClick;
    onMapPressRef.current = onMapPress;
  }, [onPoiClick, onMapPress]);

  const onLoad = useCallback((map) => {
    mapRef.current = map;

    // Remove existing listener if any
    if (
      clickListenerRef.current &&
      typeof window !== "undefined" &&
      window.google &&
      window.google.maps
    ) {
      window.google.maps.event.removeListener(clickListenerRef.current);
      clickListenerRef.current = null;
    }

    // Attach click listener directly to map to intercept POI clicks
    // This allows us to detect event.placeId when clicking on POIs
    // The onClick prop from @react-google-maps/api doesn't expose placeId, so we need a direct listener
    // Use refs to access latest callbacks without recreating listener
    if (
      map &&
      typeof window !== "undefined" &&
      window.google &&
      window.google.maps
    ) {
      clickListenerRef.current = window.google.maps.event.addListener(
        map,
        "click",
        (event) => {
          if (event.placeId && onPoiClickRef.current) {
            // This is a POI click - prevent default popup
            if (event.stop && typeof event.stop === "function") {
              event.stop();
            }

            const coordinate = {
              latitude: event.latLng.lat(),
              longitude: event.latLng.lng(),
            };

            // Trigger onPoiClick with the placeId directly
            // handlePoiClick will get full details and show the add-to-itinerary dialogue
            onPoiClickRef.current(coordinate, event.placeId);
          } else if (!event.placeId && onMapPressRef.current && event.latLng) {
            // Regular map click (not on POI)
            onMapPressRef.current({
              latitude: event.latLng.lat(),
              longitude: event.latLng.lng(),
            });
          }
        },
      );
    }
  }, []);

  const onUnmount = useCallback(() => {
    // Clean up click listener
    if (
      clickListenerRef.current &&
      typeof window !== "undefined" &&
      window.google &&
      window.google.maps
    ) {
      window.google.maps.event.removeListener(clickListenerRef.current);
      clickListenerRef.current = null;
    }
    mapRef.current = null;
  }, []);

  const handleIdle = useCallback(() => {
    // Skip if we're in the middle of a programmatic update to prevent infinite loop
    if (isProgrammaticUpdateRef.current) {
      return;
    }
    if (mapRef.current && onRegionChange) {
      const bounds = mapRef.current.getBounds();
      const center = mapRef.current.getCenter();
      if (bounds && center) {
        const ne = bounds.getNorthEast();
        const sw = bounds.getSouthWest();
        const newRegion = {
          latitude: center.lat(),
          longitude: center.lng(),
          latitudeDelta: Math.abs(ne.lat() - sw.lat()),
          longitudeDelta: Math.abs(ne.lng() - sw.lng()),
        };
        onRegionChange(newRegion);
      }
    }
  }, [onRegionChange]);

  // Helper function to create a circular marker icon as SVG data URL,
  // matching the native markers and the cluster badges.
  const createMarkerIcon = useCallback(
    (color, icon, isSelected = false, isVisited = false) => {
      const fillColor = isVisited ? colors.visitedFill : color;
      const ringColor = isSelected
        ? colors.gold
        : isVisited
          ? colors.visitedBorder
          : "#FFFFFF";
      const borderWidth = isSelected ? 2.5 : 1.5;
      const size = 30;

      const svg = `
      <svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
        <g opacity="${isVisited ? 0.8 : 1}">
          <circle cx="${size / 2}" cy="${size / 2}" r="${
            size / 2 - borderWidth / 2
          }"
                  fill="${fillColor}"
                  stroke="${ringColor}"
                  stroke-width="${borderWidth}"/>
          <text x="50%" y="50%"
                text-anchor="middle"
                dominant-baseline="central"
                opacity="${isVisited ? 0.6 : 1}"
                font-size="16">${icon}</text>
        </g>
      </svg>
    `;

      const iconUrl = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(
        svg,
      )}`;

      // Create icon object - Google Maps API should be loaded when this is called
      // since we only render markers when isLoaded is true
      if (
        typeof window !== "undefined" &&
        window.google &&
        window.google.maps
      ) {
        return {
          url: iconUrl,
          scaledSize: new window.google.maps.Size(size, size),
          anchor: new window.google.maps.Point(size / 2, size / 2),
        };
      }

      // Fallback - should not happen since we check isLoaded before rendering
      return iconUrl;
    },
    [colors],
  );

  // Helper function to create cluster icon (matching native version)
  const createClusterIcon = useCallback(
    (count) => {
      const displayCount = count > 99 ? "99+" : count.toString();
      const size = 30;
      const borderWidth = 1.5;
      const backgroundColor = colors.accent;
      const borderColor = "#FFFFFF";
      const textColor = "#FFFFFF";

      const svg = `
      <svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <filter id="shadow-${count}" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="2"/>
            <feOffset dx="0" dy="2" result="offsetblur"/>
            <feComponentTransfer>
              <feFuncA type="linear" slope="0.4"/>
            </feComponentTransfer>
            <feMerge>
              <feMergeNode/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>
        <circle cx="${size / 2}" cy="${size / 2}" r="${
          size / 2 - borderWidth / 2
        }" 
                fill="${backgroundColor}" 
                stroke="${borderColor}" 
                stroke-width="${borderWidth}"
                filter="url(#shadow-${count})"/>
        <text x="50%" y="50%"
              text-anchor="middle"
              dominant-baseline="central"
              font-size="12"
              font-weight="bold"
              fill="${textColor}">${displayCount}</text>
      </svg>
    `;

      const iconUrl = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(
        svg,
      )}`;

      // Create icon object for cluster
      if (
        typeof window !== "undefined" &&
        window.google &&
        window.google.maps
      ) {
        return {
          url: iconUrl,
          scaledSize: new window.google.maps.Size(size, size),
          anchor: new window.google.maps.Point(size / 2, size / 2),
        };
      }

      return iconUrl;
    },
    [colors],
  );

  // Setup clustering - matching native version
  useEffect(() => {
    if (
      !isLoaded ||
      !mapRef.current ||
      validPlaces.length === 0 ||
      !window.google
    )
      return;

    // Clear existing
    if (clustererRef.current) {
      clustererRef.current.clearMarkers();
      clustererRef.current = null;
    }
    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];

    // Create markers
    const markers = validPlaces.map((place) => {
      const placeTypes = place.types || (place.type ? [place.type] : ["other"]);
      const displayType =
        selectedFilters.length === 1
          ? selectedFilters[0]
          : place.priorityType || placeTypes[0];
      const placeType = (displayType && allTypes[displayType]) ||
        allTypes.other || {color: "#95A5A6", icon: "📍"};
      const isSelected = selectedPlace?.id === place.id;
      const marker = new window.google.maps.Marker({
        position: {lat: Number(place.latitude), lng: Number(place.longitude)},
        icon: createMarkerIcon(
          placeType.color || "#95A5A6",
          placeType.icon || "📍",
          isSelected,
          !!place.visited,
        ),
      });
      marker.addListener("click", () => onMarkerPress?.(place));
      markersRef.current.push(marker);
      return marker;
    });

    // Custom renderer for clusters (matching native blue circle)
    const renderer = {
      render: ({count, position, markers: clusterMarkers}) => {
        const clusterCount = count || clusterMarkers?.length || 0;
        if (!position || clusterCount < 2) return null;

        const icon = createClusterIcon(clusterCount);
        return new window.google.maps.Marker({
          position: position || clusterMarkers?.[0]?.position,
          icon,
          label: {
            text: clusterCount > 99 ? "99+" : clusterCount.toString(),
            color: "#FFFFFF",
            fontSize: "12px",
            fontWeight: "bold",
          },
          zIndex: Number(window.google.maps.Marker.MAX_ZINDEX) + clusterCount,
        });
      },
    };

    // Create clusterer
    if (MarkerClusterer) {
      clustererRef.current = new MarkerClusterer({
        map: mapRef.current,
        markers,
        renderer,
        // Default fitBounds animates small jumps but teleports large ones;
        // a pan + fixed 2-level zoom stays consistently smooth.
        onClusterClick: (event, cluster, map) => {
          if (cluster.position) {
            map.panTo(cluster.position);
          }
          map.setZoom((map.getZoom() || 13) + 2);
        },
      });
    }

    return () => {
      markersRef.current.forEach((m) => m.setMap(null));
      markersRef.current = [];
      clustererRef.current?.clearMarkers();
      clustererRef.current = null;
    };
  }, [
    isLoaded,
    validPlaces,
    selectedFilters,
    selectedPlace,
    allTypes,
    createMarkerIcon,
    createClusterIcon,
    onMarkerPress,
  ]);

  if (loadError) {
    return (
      <View
        style={[
          containerStyle,
          {
            justifyContent: "center",
            alignItems: "center",
            backgroundColor: colors.bg,
          },
        ]}
      >
        <Text style={{color: colors.text, textAlign: "center", padding: 20}}>
          Error loading Google Maps: {loadError.message || "Unknown error"}
        </Text>
      </View>
    );
  }

  if (!isLoaded || !GOOGLE_MAPS_API_KEY) {
    return (
      <View
        style={[
          containerStyle,
          {
            justifyContent: "center",
            alignItems: "center",
            backgroundColor: colors.bg,
          },
        ]}
      >
        <Text style={{color: colors.text}}>
          {!GOOGLE_MAPS_API_KEY
            ? "Google Maps API key not configured"
            : "Loading map..."}
        </Text>
      </View>
    );
  }

  return (
    <View style={containerStyle}>
      <GoogleMap
        mapContainerStyle={containerStyle}
        center={center}
        zoom={zoom}
        onLoad={onLoad}
        onUnmount={onUnmount}
        onIdle={handleIdle}
        options={{
          styles: isDark ? NIGHT_MAP_STYLE : [],
          disableDefaultUI: true,
          zoomControl: false,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          rotateControl: false,
          scaleControl: false,
          clickableIcons: true, // Enable POI clicks so we can intercept them and show our add-to-itinerary dialogue
          // Mercator projection isn't defined past ~85° latitude, so without
          // this the map would happily let you drag/zoom into blank white
          // space above the north pole or below the south pole. The bounds
          // clamp north/south to that limit but leave west/east absurdly
          // wide (many world-widths) so longitude is effectively
          // unrestricted — the map can still zoom out past a single world
          // width and wrap, showing repeated copies on the left/right.
          restriction: {
            latLngBounds: {north: 85, south: -85, west: -100000, east: 100000},
            strictBounds: true,
          },
        }}
      >
        {userLocation && (
          <Marker
            position={userLocation}
            icon={{
              path: "M 0,0 m -5,0 a 5,5 0 1,0 10,0 a 5,5 0 1,0 -10,0",
              fillColor: "#4285F4",
              fillOpacity: 1,
              strokeColor: "#fff",
              strokeWeight: 2,
              scale: 1,
            }}
          />
        )}
      </GoogleMap>
    </View>
  );
}
