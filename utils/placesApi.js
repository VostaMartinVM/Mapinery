// Function to get API key dynamically for both web and native environments
const getGooglePlacesApiKey = () => {
  // Check window first (for web at runtime) - most reliable for web
  if (typeof window !== "undefined" && window.EXPO_PUBLIC_FIREBASE_API_KEY) {
    return window.EXPO_PUBLIC_FIREBASE_API_KEY;
  }

  // Check process.env (for build time / Node.js environment / native)
  if (
    typeof process !== "undefined" &&
    process.env &&
    process.env.EXPO_PUBLIC_FIREBASE_API_KEY
  ) {
    return process.env.EXPO_PUBLIC_FIREBASE_API_KEY;
  }

  return "";
};

export const searchPlaces = async (query, location = null) => {
  try {
    // On web, use Google Places JavaScript API (no CORS issues)
    if (
      typeof window !== "undefined" &&
      window.google &&
      window.google.maps &&
      window.google.maps.places
    ) {
      return new Promise((resolve, reject) => {
        const service = new window.google.maps.places.AutocompleteService();
        const request = {
          input: query,
        };

        if (location) {
          request.location = new window.google.maps.LatLng(
            location.latitude,
            location.longitude,
          );
          request.radius = 50000;
        }

        service.getPlacePredictions(request, (predictions, status) => {
          if (
            status === window.google.maps.places.PlacesServiceStatus.OK ||
            status ===
              window.google.maps.places.PlacesServiceStatus.ZERO_RESULTS
          ) {
            // Convert to format expected by the component
            const formatted = (predictions || []).map((pred) => ({
              place_id: pred.place_id,
              description: pred.description,
              structured_formatting: pred.structured_formatting,
              terms: pred.terms,
              types: pred.types,
            }));
            resolve(formatted);
          } else {
            console.error("Places API error:", status);
            if (
              status ===
              window.google.maps.places.PlacesServiceStatus.REQUEST_DENIED
            ) {
              alert(
                "API request denied. Please check:\n1. Places API is enabled in Google Cloud Console\n2. API key has Places API access\n3. API key restrictions allow this app",
              );
            }
            resolve([]);
          }
        });
      });
    }

    // Fallback to REST API for native (React Native environment)
    const apiKey = getGooglePlacesApiKey();
    if (!apiKey) {
      console.error("Google Places API key is not set");
      console.error(
        "Checked: window.EXPO_PUBLIC_FIREBASE_API_KEY, process.env.EXPO_PUBLIC_FIREBASE_API_KEY",
      );
      alert(
        "API key not configured. Please check your .env file or window.EXPO_PUBLIC_FIREBASE_API_KEY.",
      );
      return [];
    }

    let url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(query)}&key=${apiKey}`;

    if (location) {
      url += `&location=${location.latitude},${location.longitude}&radius=50000`;
    }

    console.log("Searching places with REST API (native)");
    const response = await fetch(url);
    const data = await response.json();

    if (data.status === "OK" || data.status === "ZERO_RESULTS") {
      return data.predictions || [];
    }

    let errorMsg = `Places API error: ${data.status}`;
    if (data.error_message) {
      errorMsg += ` - ${data.error_message}`;
    }
    console.error(errorMsg);

    if (data.status === "REQUEST_DENIED") {
      alert(
        "API request denied. Please check:\n1. Places API is enabled in Google Cloud Console\n2. API key has Places API access\n3. API key restrictions allow this app",
      );
    }

    return [];
  } catch (error) {
    console.error("Error searching places:", error);
    alert(`Error searching places: ${error.message}`);
    return [];
  }
};

export const getPlaceDetails = async (placeId) => {
  try {
    // On web, use Google Places JavaScript API (no CORS issues)
    if (
      typeof window !== "undefined" &&
      window.google &&
      window.google.maps &&
      window.google.maps.places
    ) {
      // Create a dummy div for PlacesService (it needs a DOM element)
      // Append to body temporarily if needed, but it should work without it
      const dummyDiv = document.createElement("div");
      // Append to body temporarily (some browsers require it)
      document.body.appendChild(dummyDiv);
      const service = new window.google.maps.places.PlacesService(dummyDiv);

      return new Promise((resolve, reject) => {
        const request = {
          placeId: placeId,
          fields: [
            "place_id",
            "name",
            "formatted_address",
            "geometry",
            "types",
            "rating",
            "formatted_phone_number",
            "website",
            "photos",
          ],
        };

        service.getDetails(request, (place, status) => {
          if (
            status === window.google.maps.places.PlacesServiceStatus.OK &&
            place
          ) {
            try {
              // Convert to format expected by the component (same as REST API format)
              // The JavaScript API returns geometry.location as a LatLng object with .lat() and .lng() methods
              let geometryLocation = null;
              if (place.geometry && place.geometry.location) {
                const location = place.geometry.location;
                // Google Maps JavaScript API always returns LatLng object with .lat() and .lng() methods
                try {
                  // Check if it's a LatLng object (has methods) or already a plain object
                  let lat, lng;
                  if (location && typeof location.lat === "function") {
                    // It's a LatLng object, call the methods
                    lat = location.lat();
                    lng = location.lng();
                  } else if (
                    location &&
                    typeof location.lat === "number" &&
                    typeof location.lng === "number"
                  ) {
                    // It's already a plain object with lat/lng properties
                    lat = location.lat;
                    lng = location.lng;
                  } else {
                    console.warn("Unexpected location format:", location);
                    throw new Error("Unexpected location format");
                  }

                  if (
                    typeof lat === "number" &&
                    typeof lng === "number" &&
                    !isNaN(lat) &&
                    !isNaN(lng)
                  ) {
                    geometryLocation = {lat, lng};
                  } else {
                    console.error("Invalid lat/lng values:", {lat, lng});
                    throw new Error("Invalid location coordinates");
                  }
                } catch (error) {
                  console.error(
                    "Error extracting location coordinates:",
                    error,
                    "Location object:",
                    location,
                  );
                  geometryLocation = null;
                }
              } else {
                console.error("Place geometry or location is missing:", {
                  hasGeometry: !!place.geometry,
                  geometry: place.geometry,
                });
              }

              if (!geometryLocation) {
                console.error(
                  "Could not extract location from place details. Place:",
                  {
                    place_id: place.place_id,
                    name: place.name,
                    geometry: place.geometry,
                  },
                );
                // Clean up the dummy div
                if (dummyDiv.parentNode) {
                  dummyDiv.parentNode.removeChild(dummyDiv);
                }
                resolve(null);
                return;
              }

              const result = {
                place_id: place.place_id,
                name: place.name,
                formatted_address: place.formatted_address,
                geometry: {
                  location: geometryLocation,
                  viewport: place.geometry?.viewport || null,
                },
                types: place.types || [],
                rating: place.rating,
                formatted_phone_number: place.formatted_phone_number,
                website: place.website,
                photos: place.photos,
              };

              console.log("Place details retrieved successfully:", {
                place_id: result.place_id,
                name: result.name,
                location: result.geometry.location,
              });
              // Clean up the dummy div
              if (dummyDiv.parentNode) {
                dummyDiv.parentNode.removeChild(dummyDiv);
              }
              resolve(result);
            } catch (error) {
              console.error("Error converting place details:", error);
              // Clean up the dummy div
              if (dummyDiv.parentNode) {
                dummyDiv.parentNode.removeChild(dummyDiv);
              }
              resolve(null);
            }
          } else {
            console.error("Place details API error:", status);
            // Clean up the dummy div
            if (dummyDiv.parentNode) {
              dummyDiv.parentNode.removeChild(dummyDiv);
            }
            resolve(null);
          }
        });
      });
    }

    // Fallback to REST API for native
    const apiKey = getGooglePlacesApiKey();
    if (!apiKey) {
      console.error("Google Places API key is not set");
      return null;
    }

    const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=place_id,name,formatted_address,geometry,types,rating,formatted_phone_number,website,photos&key=${apiKey}`;

    console.log("Getting place details with REST API (native)");
    const response = await fetch(url);
    const data = await response.json();

    if (data.status === "OK" && data.result) {
      // REST API returns geometry.location as {lat: number, lng: number}
      // which is the format we need, so return as-is
      return data.result;
    }

    console.error("Place details API error:", data.status);
    return null;
  } catch (error) {
    console.error("Error getting place details:", error);
    return null;
  }
};

export const reverseGeocode = async (latitude, longitude) => {
  try {
    const apiKey = getGooglePlacesApiKey();
    if (!apiKey) {
      console.error("Google Places API key is not set");
      return null;
    }

    const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${apiKey}`;

    const response = await fetch(url);
    const data = await response.json();

    if (data.status === "OK" && data.results.length > 0) {
      return data.results[0];
    }

    return null;
  } catch (error) {
    console.error("Error reverse geocoding:", error);
    return null;
  }
};

export const findNearbyPlaces = async (latitude, longitude, radius = 50) => {
  try {
    const apiKey = getGooglePlacesApiKey();
    if (!apiKey) {
      return null;
    }

    const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${latitude},${longitude}&radius=${radius}&key=${apiKey}`;

    const response = await fetch(url);
    const data = await response.json();

    if (data.status === "OK" && data.results && data.results.length > 0) {
      const pois = data.results.filter((place) => {
        if (!place.types) return false;
        const excludeTypes = [
          "street_address",
          "route",
          "political",
          "sublocality",
          "locality",
        ];
        const hasExcludedType = place.types.some((type) =>
          excludeTypes.includes(type),
        );
        const hasPoiType = place.types.some(
          (type) =>
            type.includes("restaurant") ||
            type.includes("cafe") ||
            type.includes("store") ||
            type.includes("establishment") ||
            type === "point_of_interest",
        );
        return !hasExcludedType || hasPoiType;
      });

      const closestPlace = pois.length > 0 ? pois[0] : data.results[0];

      const placeDetails = await getPlaceDetails(closestPlace.place_id);
      return placeDetails;
    }

    return null;
  } catch (error) {
    console.error("Error finding nearby places:", error);
    return null;
  }
};
