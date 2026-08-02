import React, {useState, useEffect, useRef} from "react";
import {View, TouchableOpacity, Text} from "react-native";
import * as Location from "expo-location";
import MapView from "react-native-maps";
import {Marker, PROVIDER_GOOGLE} from "react-native-maps";
import {default as ClusteredMapView} from "react-native-map-clustering";
import {usePlaces} from "../PlaceContext";
import {useItineraries} from "../ItineraryContext";
import {useTypes} from "../TypeContext";
import {useFilter} from "../FilterContext";
import styles from "./styles";
import {NIGHT_MAP_STYLE} from "../../constants/mapStyle";
import {useTheme} from "../ThemeContext";


export default function MapViewComponent({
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
      visitedFilter === "visited" ? !!place.visited : !place.visited
    );
  }

  const mapRef = useRef(null);
  const [region, setRegion] = useState(
    initialRegion || {
      latitude: 37.78825,
      longitude: -122.4324,
      latitudeDelta: 0.0922,
      longitudeDelta: 0.0421,
    }
  );

  useEffect(() => {
    (async () => {
      try {
        let {status} = await Location.requestForegroundPermissionsAsync();
        if (status === "granted") {
          let currentLocation = await Location.getCurrentPositionAsync({});
          const {latitude, longitude} = currentLocation.coords;
          setRegion({
            latitude,
            longitude,
            latitudeDelta: 0.0922,
            longitudeDelta: 0.0421,
          });
          if (mapRef.current) {
            mapRef.current.animateToRegion(
              {
                latitude,
                longitude,
                latitudeDelta: 0.0922,
                longitudeDelta: 0.0421,
              },
              1000
            );
          }
        }
      } catch (error) {
        console.log("Error getting location:", error);
      }
    })();
  }, []);

  const isProgrammaticUpdateRef = useRef(false);

  useEffect(() => {
    if (mapRegion) {
      isProgrammaticUpdateRef.current = true;
      setRegion(mapRegion);
      if (mapRef.current) {
        mapRef.current.animateToRegion(mapRegion, 1000);
      }
      setTimeout(() => {
        isProgrammaticUpdateRef.current = false;
      }, 1000);
    }
  }, [mapRegion]);

  const handleRegionChangeComplete = (newRegion) => {
    if (isProgrammaticUpdateRef.current) {
      return;
    }
    setRegion(newRegion);
    if (onRegionChange) {
      onRegionChange(newRegion);
    }
  };

  // On Android a tap on a marker/cluster can also fall through to the map's
  // POI layer (e.g. a city label underneath) — track marker presses so the
  // POI click that arrives right after can be ignored.
  const lastMarkerPressRef = useRef(0);

  const handleMarkerPress = (place) => {
    lastMarkerPressRef.current = Date.now();
    if (onMarkerPress) {
      onMarkerPress(place);
    }
  };

  const handleMapPress = (event) => {
    if (onMapPress && event.nativeEvent) {
      onMapPress({
        latitude: event.nativeEvent.coordinate.latitude,
        longitude: event.nativeEvent.coordinate.longitude,
      });
    }
  };

  const renderCluster = (cluster, onPressArg) => {
    // The library provides the zoom-to-cluster handler as cluster.onPress;
    // without it the tap falls through to the default "center on marker".
    const {id, geometry, properties, onPress} = cluster;
    const count =
      properties.point_count || properties.pointCount || cluster.count || 1;
    const displayCount = count > 99 ? "99+" : count.toString();

    return (
      <Marker
        key={`cluster-${id}`}
        coordinate={{
          latitude: geometry.coordinates[1] || geometry.coordinates.latitude,
          longitude: geometry.coordinates[0] || geometry.coordinates.longitude,
        }}
        onPress={(event) => {
          lastMarkerPressRef.current = Date.now();
          (onPress || onPressArg)?.(event);
        }}
      >
        <View
          style={{
            backgroundColor: colors.accent,
            borderRadius: 15,
            borderWidth: 1.5,
            borderColor: "#FFFFFF",
            width: 30,
            height: 30,
            justifyContent: "center",
            alignItems: "center",
            shadowColor: "#000",
            shadowOffset: {width: 0, height: 2},
            shadowOpacity: 0.4,
            shadowRadius: 4,
            elevation: 5,
          }}
        >
          <Text style={{fontSize: 12, fontWeight: "bold", color: "#FFFFFF"}}>
            {displayCount}
          </Text>
        </View>
      </Marker>
    );
  };

  return (
    <View style={styles.mapContainer}>
      <ClusteredMapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        initialRegion={region}
        region={region}
        onRegionChangeComplete={handleRegionChangeComplete}
        onPress={handleMapPress}
        customMapStyle={isDark ? NIGHT_MAP_STYLE : []}
        onPoiClick={(e) => {
          // Ignore POI clicks that are just the fall-through of a marker tap
          if (Date.now() - lastMarkerPressRef.current < 600) {
            return;
          }
          if (onPoiClick) {
            onPoiClick(
              {
                latitude: e.nativeEvent.coordinate.latitude,
                longitude: e.nativeEvent.coordinate.longitude,
              },
              e.nativeEvent.placeId
            );
          }
        }}
        showsUserLocation={true}
        showsMyLocationButton={false}
        showsCompass={false}
        showsScale={false}
        showsBuildings={false}
        showsTraffic={false}
        showsIndoors={false}
        mapPadding={{top: 0, right: 0, bottom: 0, left: 0}}
        radius={60}
        minZoom={0}
        maxZoom={15}
        extent={512}
        nodeSize={64}
        edgePadding={{top: 50, right: 50, bottom: 50, left: 50}}
        renderCluster={renderCluster}
      >
        {places.map((place) => {
          const placeTypes =
            place.types || (place.type ? [place.type] : ["other"]);
          const displayType =
            selectedFilters.length === 1
              ? selectedFilters[0]
              : place.priorityType || placeTypes[0];
          const placeType = (displayType && allTypes[displayType]) ||
            allTypes.other || {color: "#95A5A6", icon: "📍", label: "Other"};
          const safePlaceType = placeType?.icon
            ? placeType
            : {color: "#95A5A6", icon: "📍", label: "Other"};
          const isSelected = selectedPlace?.id === place.id;
          const isVisited = !!place.visited;
          const fillColor = isVisited ? colors.visitedFill : safePlaceType.color;
          const ringColor = isSelected
            ? colors.gold
            : isVisited
            ? colors.visitedBorder
            : "#FFFFFF";

          return (
            <Marker
              key={place.id}
              coordinate={{
                latitude: Number(place.latitude),
                longitude: Number(place.longitude),
              }}
              onPress={() => handleMarkerPress(place)}
            >
              <View
                style={{
                  backgroundColor: fillColor,
                  borderRadius: 15,
                  borderWidth: isSelected ? 2.5 : 1.5,
                  borderColor: ringColor,
                  width: 30,
                  height: 30,
                  justifyContent: "center",
                  alignItems: "center",
                  shadowColor: "#000",
                  shadowOffset: {width: 0, height: 2},
                  shadowOpacity: 0.4,
                  shadowRadius: 4,
                  elevation: 5,
                  opacity: isVisited ? 0.8 : 1,
                }}
              >
                <Text style={{fontSize: 16, opacity: isVisited ? 0.6 : 1}}>
                  {safePlaceType.icon}
                </Text>
              </View>
            </Marker>
          );
        })}
      </ClusteredMapView>
    </View>
  );
}
