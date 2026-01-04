import React, {useState, useEffect, useRef} from "react";
import {View, TouchableOpacity, Text} from "react-native";
import MapView, {Marker, PROVIDER_GOOGLE} from "react-native-maps";
import * as Location from "expo-location";
import {usePlaces} from "../PlaceContext";
import {useItineraries} from "../ItineraryContext";
import {useTypes} from "../TypeContext";
import {useFilter} from "../FilterContext";
import styles from "./styles";

// Dark mode map style
const mapDarkStyle = [
  {
    elementType: "geometry",
    stylers: [{color: "#212121"}],
  },
  {
    elementType: "labels.icon",
    stylers: [{visibility: "off"}],
  },
  {
    elementType: "labels.text.fill",
    stylers: [{color: "#757575"}],
  },
  {
    elementType: "labels.text.stroke",
    stylers: [{color: "#212121"}],
  },
  {
    featureType: "administrative",
    elementType: "geometry",
    stylers: [{color: "#757575"}],
  },
  {
    featureType: "administrative.country",
    elementType: "labels.text.fill",
    stylers: [{color: "#9e9e9e"}],
  },
  {
    featureType: "administrative.land_parcel",
    stylers: [{visibility: "off"}],
  },
  {
    featureType: "administrative.locality",
    elementType: "labels.text.fill",
    stylers: [{color: "#bdbdbd"}],
  },
  {
    featureType: "poi",
    elementType: "geometry",
    stylers: [{visibility: "on"}],
  },
  {
    featureType: "poi",
    elementType: "labels.icon",
    stylers: [{visibility: "on"}],
  },
  {
    featureType: "poi",
    elementType: "labels.text.fill",
    stylers: [{color: "#757575"}],
  },
  {
    featureType: "poi.park",
    elementType: "geometry",
    stylers: [{color: "#181818"}],
  },
  {
    featureType: "poi.park",
    elementType: "labels.text.fill",
    stylers: [{color: "#616161"}],
  },
  {
    featureType: "poi.park",
    elementType: "labels.text.stroke",
    stylers: [{color: "#1b1b1b"}],
  },
  {
    featureType: "road",
    elementType: "geometry.fill",
    stylers: [{color: "#2c2c2c"}],
  },
  {
    featureType: "road",
    elementType: "labels.text.fill",
    stylers: [{color: "#8a8a8a"}],
  },
  {
    featureType: "road.arterial",
    elementType: "geometry",
    stylers: [{color: "#373737"}],
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{color: "#3c3c3c"}],
  },
  {
    featureType: "road.highway.controlled_access",
    elementType: "geometry",
    stylers: [{color: "#4e4e4e"}],
  },
  {
    featureType: "road.local",
    elementType: "labels.text.fill",
    stylers: [{color: "#616161"}],
  },
  {
    featureType: "transit",
    elementType: "labels.text.fill",
    stylers: [{color: "#757575"}],
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{color: "#000000"}],
  },
  {
    featureType: "water",
    elementType: "labels.text.fill",
    stylers: [{color: "#3d3d3d"}],
  },
];

export default function MapViewComponent({
  onMarkerPress,
  onRegionChange,
  initialRegion,
  onMapPress,
  onPoiClick,
  mapRegion,
}) {
  const {places: allPlaces, selectedPlace} = usePlaces();
  const {currentItineraryId} = useItineraries();
  const {getAllTypes} = useTypes();
  const {selectedFilter} = useFilter();
  const allTypes = getAllTypes();

  // Filter places for current itinerary - only show places that belong to this itinerary
  let places = allPlaces.filter(
    (place) => place.itineraryId === currentItineraryId
  );

  // Filter by selected type if not "all"
  if (selectedFilter !== "all") {
    places = places.filter((place) => {
      const placeTypes = place.types || (place.type ? [place.type] : ["other"]);
      return placeTypes.includes(selectedFilter);
    });
  }
  const mapRef = useRef(null);
  const [region, setRegion] = useState({
    latitude: 37.78825,
    longitude: -122.4324,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  });
  const [location, setLocation] = useState(null);
  const [userLocation, setUserLocation] = useState(null);

  useEffect(() => {
    (async () => {
      let {status} = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        console.log("Permission to access location was denied");
        return;
      }

      let currentLocation = await Location.getCurrentPositionAsync({});
      const {latitude, longitude} = currentLocation.coords;
      setLocation({latitude, longitude});
      setUserLocation({latitude, longitude});
      const initialRegion = {
        latitude,
        longitude,
        latitudeDelta: 0.0922,
        longitudeDelta: 0.0421,
      };
      setRegion(initialRegion);
    })();
  }, []);

  useEffect(() => {
    if (
      mapRegion &&
      mapRef.current &&
      mapRegion.latitude &&
      mapRegion.longitude
    ) {
      mapRef.current.animateToRegion(mapRegion, 1000);
      setRegion(mapRegion);
    }
  }, [mapRegion]);

  const handleMarkerPress = (place) => {
    if (onMarkerPress) {
      onMarkerPress(place);
    }
  };

  const handleRegionChangeComplete = (newRegion) => {
    setRegion(newRegion);
    if (onRegionChange) {
      onRegionChange(newRegion);
    }
  };

  // Calculate distance between two coordinates in degrees
  const getDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Earth's radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Distance in km
  };

  // Cluster markers based on zoom level
  const clusterMarkers = (markers, zoomLevel) => {
    // Clustering threshold based on zoom level
    // When zoomed out (large latitudeDelta), use larger threshold
    // When zoomed in (small latitudeDelta), use smaller threshold
    const threshold = zoomLevel * 0.5; // km - adjust this multiplier to control clustering sensitivity

    const clusters = [];
    const processed = new Set();

    markers.forEach((marker, index) => {
      if (processed.has(index)) return;

      const cluster = {
        places: [marker],
        latitude: Number(marker.latitude),
        longitude: Number(marker.longitude),
        id: `cluster-${index}`,
      };

      // Find nearby markers to cluster
      markers.forEach((otherMarker, otherIndex) => {
        if (
          otherIndex !== index &&
          !processed.has(otherIndex) &&
          !processed.has(index)
        ) {
          const distance = getDistance(
            Number(marker.latitude),
            Number(marker.longitude),
            Number(otherMarker.latitude),
            Number(otherMarker.longitude)
          );

          if (distance < threshold) {
            cluster.places.push(otherMarker);
            processed.add(otherIndex);
            // Update cluster center (average of all places)
            cluster.latitude =
              cluster.places.reduce((sum, p) => sum + Number(p.latitude), 0) /
              cluster.places.length;
            cluster.longitude =
              cluster.places.reduce((sum, p) => sum + Number(p.longitude), 0) /
              cluster.places.length;
          }
        }
      });

      processed.add(index);
      clusters.push(cluster);
    });

    return clusters;
  };

  // Get markers to display (clustered or individual)
  const getMarkersToDisplay = () => {
    const validPlaces = places.filter(
      (place) => place.latitude != null && place.longitude != null
    );

    if (validPlaces.length === 0) return [];

    // Use latitudeDelta as a proxy for zoom level
    // Larger delta = more zoomed out = more clustering
    const zoomLevel = region.latitudeDelta || 0.0922;

    // Only cluster if zoomed out enough (latitudeDelta > 0.01)
    // Below this threshold, show individual markers
    if (zoomLevel > 0.01) {
      const clusters = clusterMarkers(validPlaces, zoomLevel);
      return clusters.map((cluster) => ({
        ...cluster,
        isCluster: cluster.places.length > 1,
      }));
    }

    // Show individual markers when zoomed in
    return validPlaces.map((place) => ({
      places: [place],
      latitude: Number(place.latitude),
      longitude: Number(place.longitude),
      id: place.id,
      isCluster: false,
    }));
  };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        region={region}
        onRegionChangeComplete={handleRegionChangeComplete}
        showsUserLocation={true}
        showsMyLocationButton={false}
        showsPointsOfInterest={true}
        mapType="standard"
        customMapStyle={mapDarkStyle}
        onPress={(e) => {
          // Only handle map presses (not POI or marker clicks)
          // POI clicks are handled by onPoiClick
          // Marker clicks are handled by Marker onPress
          if (e && e.nativeEvent && e.nativeEvent.coordinate && onMapPress) {
            const coordinate = e.nativeEvent.coordinate;
            // Small delay to avoid conflicts with marker presses
            setTimeout(() => {
              onMapPress(coordinate);
            }, 150);
          }
        }}
        onPoiClick={(e) => {
          // Handle clicks on Google POI markers directly (this is the native Google Maps POI click)
          if (e && e.nativeEvent) {
            const coordinate = e.nativeEvent.coordinate;
            // Note: placeId may not be available in onPoiClick, but we can try to get it from the coordinate
            // For now, pass null and let handleMapPress find the place
            if (onPoiClick) {
              onPoiClick(coordinate, null);
            }
          }
        }}
      >
        {getMarkersToDisplay().map((markerData) => {
          if (markerData.isCluster) {
            // Render cluster marker
            return (
              <Marker
                key={markerData.id}
                coordinate={{
                  latitude: markerData.latitude,
                  longitude: markerData.longitude,
                }}
                onPress={() => {
                  // Zoom in when cluster is clicked
                  const newRegion = {
                    latitude: markerData.latitude,
                    longitude: markerData.longitude,
                    latitudeDelta: region.latitudeDelta * 0.5,
                    longitudeDelta: region.longitudeDelta * 0.5,
                  };
                  mapRef.current?.animateToRegion(newRegion, 500);
                  setRegion(newRegion);
                }}
                tracksViewChanges={true}
                anchor={{x: 0.5, y: 0.5}}
                zIndex={1500}
                flat={false}
              >
                <View
                  style={styles.clusterContainer}
                  pointerEvents="none"
                >
                  <Text style={styles.clusterText}>
                    {markerData.places.length}
                  </Text>
                </View>
              </Marker>
            );
          } else {
            // Render individual marker
            const place = markerData.places[0];
            const placeTypes =
              place.types || (place.type ? [place.type] : ["other"]);
            const displayType =
              selectedFilter === "all" ? (place.priorityType || placeTypes[0]) : selectedFilter;
            const placeType = (displayType && allTypes[displayType]) || allTypes.other || { color: '#95A5A6', icon: '📍', label: 'Other' };
            const safePlaceType = placeType?.icon ? placeType : { color: '#95A5A6', icon: '📍', label: 'Other' };
            const isSelected = selectedPlace?.id === place.id;

            return (
              <Marker
                key={place.id}
                coordinate={{
                  latitude: markerData.latitude,
                  longitude: markerData.longitude,
                }}
                onPress={() => handleMarkerPress(place)}
                tracksViewChanges={true}
                anchor={{x: 0.5, y: 0.5}}
                zIndex={isSelected ? 2000 : 1000}
                flat={false}
              >
                <View
                  style={[
                    styles.markerContainer,
                    {backgroundColor: safePlaceType.color},
                    isSelected && styles.selectedMarker,
                  ]}
                  pointerEvents="none"
                >
                  <Text
                    style={styles.markerIcon}
                    allowFontScaling={false}
                  >
                    {safePlaceType.icon}
                  </Text>
                </View>
              </Marker>
            );
          }
        })}
      </MapView>
      {userLocation && (
        <TouchableOpacity
          style={styles.locationButton}
          onPress={async () => {
            try {
              const currentLocation = await Location.getCurrentPositionAsync(
                {}
              );
              const {latitude, longitude} = currentLocation.coords;
              const newRegion = {
                latitude,
                longitude,
                latitudeDelta: 0.01,
                longitudeDelta: 0.01,
              };
              mapRef.current?.animateToRegion(newRegion, 1000);
              setRegion(newRegion);
              setUserLocation({latitude, longitude});
            } catch (error) {
              console.error("Error getting location:", error);
            }
          }}
        >
          <Text style={styles.locationButtonIcon}>📍</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
