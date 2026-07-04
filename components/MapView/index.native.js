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

  let places = currentItineraryId
    ? allPlaces.filter((place) => place.itineraryId === currentItineraryId)
    : [];

  if (selectedFilter !== "all") {
    places = places.filter((place) => {
      const placeTypes = place.types || (place.type ? [place.type] : ["other"]);
      return placeTypes.includes(selectedFilter);
    });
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

  const handleMarkerPress = (place) => {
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

  const renderCluster = (cluster, onPress) => {
    const {id, geometry, properties} = cluster;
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
        onPress={onPress}
      >
        <View
          style={{
            backgroundColor: "#007AFF",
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
        customMapStyle={mapDarkStyle}
        onPoiClick={(e) => {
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
            selectedFilter === "all"
              ? place.priorityType || placeTypes[0]
              : selectedFilter;
          const placeType = (displayType && allTypes[displayType]) ||
            allTypes.other || {color: "#95A5A6", icon: "📍", label: "Other"};
          const safePlaceType = placeType?.icon
            ? placeType
            : {color: "#95A5A6", icon: "📍", label: "Other"};
          const isSelected = selectedPlace?.id === place.id;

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
                  backgroundColor: safePlaceType.color,
                  borderRadius: 15,
                  borderWidth: isSelected ? 2.5 : 1.5,
                  borderColor: isSelected ? "#FFD700" : "#FFFFFF",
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
                <Text style={{fontSize: 16}}>{safePlaceType.icon}</Text>
              </View>
            </Marker>
          );
        })}
      </ClusteredMapView>
    </View>
  );
}
