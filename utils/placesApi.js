// Google Places API (New) — https://places.googleapis.com/v1
// The new API supports CORS, so web and native share the same fetch-based
// implementation. Responses are normalized to the legacy field names the
// components were built against (place_id, description, geometry.location...).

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

const PLACES_BASE_URL = "https://places.googleapis.com/v1";

const DETAILS_FIELD_MASK = [
  "id",
  "displayName",
  "formattedAddress",
  "location",
  "viewport",
  "types",
  "rating",
  "userRatingCount",
  "priceLevel",
  "nationalPhoneNumber",
  "websiteUri",
  "googleMapsUri",
  "regularOpeningHours",
  "editorialSummary",
  "businessStatus",
  "photos",
].join(",");

const PRICE_LEVELS = {
  PRICE_LEVEL_INEXPENSIVE: "$",
  PRICE_LEVEL_MODERATE: "$$",
  PRICE_LEVEL_EXPENSIVE: "$$$",
  PRICE_LEVEL_VERY_EXPENSIVE: "$$$$",
};

// Build a displayable image URL for a new-API photo resource name
export const getPlacePhotoUrl = (photoName, maxWidthPx = 800) => {
  const apiKey = getGooglePlacesApiKey();
  if (!photoName || !apiKey) return null;
  return `${PLACES_BASE_URL}/${photoName}/media?maxWidthPx=${maxWidthPx}&key=${apiKey}`;
};

// Convert a new-API place object to the legacy shape used across the app
const normalizePlace = (place) => {
  if (!place || !place.location) return null;
  return {
    place_id: place.id,
    name: place.displayName?.text || "",
    formatted_address: place.formattedAddress || "",
    geometry: {
      location: {
        lat: place.location.latitude,
        lng: place.location.longitude,
      },
      viewport: place.viewport || null,
    },
    types: place.types || [],
    rating: place.rating,
    user_ratings_total: place.userRatingCount,
    price_level: PRICE_LEVELS[place.priceLevel] || null,
    formatted_phone_number: place.nationalPhoneNumber,
    website: place.websiteUri,
    google_maps_uri: place.googleMapsUri,
    opening_hours: place.regularOpeningHours
      ? {
          open_now: place.regularOpeningHours.openNow,
          weekday_text: place.regularOpeningHours.weekdayDescriptions || [],
        }
      : null,
    editorial_summary: place.editorialSummary?.text || null,
    business_status: place.businessStatus,
    photos: (place.photos || []).slice(0, 6).map((p) => p.name),
  };
};

export const searchPlaces = async (query, location = null) => {
  try {
    const apiKey = getGooglePlacesApiKey();
    if (!apiKey) {
      console.error("Google Places API key is not set");
      return [];
    }

    const body = {input: query};
    if (location) {
      body.locationBias = {
        circle: {
          center: {
            latitude: location.latitude,
            longitude: location.longitude,
          },
          radius: 50000,
        },
      };
    }

    const response = await fetch(`${PLACES_BASE_URL}/places:autocomplete`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
      },
      body: JSON.stringify(body),
    });
    const data = await response.json();

    if (!response.ok) {
      console.error("Places autocomplete error:", data.error?.message || response.status);
      return [];
    }

    return (data.suggestions || [])
      .map((s) => s.placePrediction)
      .filter(Boolean)
      .map((pred) => ({
        place_id: pred.placeId,
        description: pred.text?.text || "",
        structured_formatting: {
          main_text: pred.structuredFormat?.mainText?.text || "",
          secondary_text: pred.structuredFormat?.secondaryText?.text || "",
        },
        types: pred.types || [],
      }));
  } catch (error) {
    console.error("Error searching places:", error);
    return [];
  }
};

// Session cache so reopening the same place doesn't re-hit the API
const detailsCache = new Map();

export const getPlaceDetails = async (placeId) => {
  try {
    if (detailsCache.has(placeId)) {
      return detailsCache.get(placeId);
    }

    const apiKey = getGooglePlacesApiKey();
    if (!apiKey) {
      console.error("Google Places API key is not set");
      return null;
    }

    const response = await fetch(
      `${PLACES_BASE_URL}/places/${encodeURIComponent(placeId)}`,
      {
        headers: {
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask": DETAILS_FIELD_MASK,
        },
      }
    );
    const data = await response.json();

    if (!response.ok) {
      console.error("Place details error:", data.error?.message || response.status);
      return null;
    }

    const normalized = normalizePlace(data);
    if (normalized) {
      detailsCache.set(placeId, normalized);
    }
    return normalized;
  } catch (error) {
    console.error("Error getting place details:", error);
    return null;
  }
};

export const findNearbyPlaces = async (latitude, longitude, radius = 50) => {
  try {
    const apiKey = getGooglePlacesApiKey();
    if (!apiKey) {
      return null;
    }

    const fieldMask = DETAILS_FIELD_MASK.split(",")
      .map((f) => `places.${f}`)
      .join(",");

    const response = await fetch(`${PLACES_BASE_URL}/places:searchNearby`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": fieldMask,
      },
      body: JSON.stringify({
        locationRestriction: {
          circle: {
            center: {latitude, longitude},
            radius,
          },
        },
        maxResultCount: 5,
        rankPreference: "DISTANCE",
      }),
    });
    const data = await response.json();

    if (!response.ok) {
      console.error("Nearby search error:", data.error?.message || response.status);
      return null;
    }

    const results = data.places || [];
    if (results.length === 0) return null;

    // Prefer an actual point of interest over addresses/areas
    const excludeTypes = [
      "street_address",
      "route",
      "political",
      "sublocality",
      "locality",
    ];
    const pois = results.filter((place) => {
      const types = place.types || [];
      const hasExcludedType = types.some((type) => excludeTypes.includes(type));
      const hasPoiType = types.some(
        (type) =>
          type.includes("restaurant") ||
          type.includes("cafe") ||
          type.includes("store") ||
          type.includes("establishment") ||
          type === "point_of_interest"
      );
      return !hasExcludedType || hasPoiType;
    });

    const closestPlace = pois.length > 0 ? pois[0] : results[0];
    const normalized = normalizePlace(closestPlace);
    if (normalized?.place_id) {
      detailsCache.set(normalized.place_id, normalized);
    }
    return normalized;
  } catch (error) {
    console.error("Error finding nearby places:", error);
    return null;
  }
};
