// Google Places API utilities
// In Expo, EXPO_PUBLIC_ variables are available at build time via process.env
// They get embedded into the JavaScript bundle
const GOOGLE_PLACES_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || '';

if (!GOOGLE_PLACES_API_KEY) {
  console.warn('Warning: EXPO_PUBLIC_GOOGLE_MAPS_API_KEY is not set. Places API will not work.');
  console.warn('Make sure your .env file exists and contains: EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your_key');
}

export const searchPlaces = async (query, location = null) => {
  try {
    if (!GOOGLE_PLACES_API_KEY) {
      console.error('Google Places API key is not set');
      alert('API key not configured. Please check your .env file.');
      return [];
    }

    let url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(query)}&key=${GOOGLE_PLACES_API_KEY}`;
    
    if (location) {
      url += `&location=${location.latitude},${location.longitude}&radius=50000`;
    }

    const response = await fetch(url);
    const data = await response.json();
    
    if (data.status === 'OK' || data.status === 'ZERO_RESULTS') {
      return data.predictions || [];
    }
    
    // Better error messages
    let errorMsg = `Places API error: ${data.status}`;
    if (data.error_message) {
      errorMsg += ` - ${data.error_message}`;
    }
    console.error(errorMsg);
    
    // Show user-friendly error
    if (data.status === 'REQUEST_DENIED') {
      alert('API request denied. Please check:\n1. Places API is enabled in Google Cloud Console\n2. API key has Places API access\n3. API key restrictions allow this app');
    }
    
    return [];
  } catch (error) {
    console.error('Error searching places:', error);
    alert(`Error searching places: ${error.message}`);
    return [];
  }
};

export const getPlaceDetails = async (placeId) => {
  try {
    const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=place_id,name,formatted_address,geometry,types,rating,formatted_phone_number,website,photos&key=${GOOGLE_PLACES_API_KEY}`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.status === 'OK' && data.result) {
      return data.result;
    }
    
    console.error('Place details API error:', data.status);
    return null;
  } catch (error) {
    console.error('Error getting place details:', error);
    return null;
  }
};

export const reverseGeocode = async (latitude, longitude) => {
  try {
    const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${GOOGLE_PLACES_API_KEY}`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.status === 'OK' && data.results.length > 0) {
      return data.results[0];
    }
    
    return null;
  } catch (error) {
    console.error('Error reverse geocoding:', error);
    return null;
  }
};

export const findNearbyPlaces = async (latitude, longitude, radius = 50) => {
  try {
    if (!GOOGLE_PLACES_API_KEY) {
      return null;
    }

    // Use Places API Nearby Search to find POIs (points of interest) at this location
    // Filter for actual POIs, not just addresses
    const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${latitude},${longitude}&radius=${radius}&key=${GOOGLE_PLACES_API_KEY}`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.status === 'OK' && data.results && data.results.length > 0) {
      // Filter out generic addresses and find actual POIs
      // Prioritize places with business types (restaurant, cafe, etc.)
      const pois = data.results.filter(place => {
        if (!place.types) return false;
        // Exclude generic types
        const excludeTypes = ['street_address', 'route', 'political', 'sublocality', 'locality'];
        const hasExcludedType = place.types.some(type => excludeTypes.includes(type));
        // Prefer places with business/point_of_interest types
        const hasPoiType = place.types.some(type => 
          type.includes('restaurant') || 
          type.includes('cafe') || 
          type.includes('store') ||
          type.includes('establishment') ||
          type === 'point_of_interest'
        );
        return !hasExcludedType || hasPoiType;
      });
      
      // Use filtered POIs or fallback to first result
      const closestPlace = pois.length > 0 ? pois[0] : data.results[0];
      
      // Get full details
      const placeDetails = await getPlaceDetails(closestPlace.place_id);
      return placeDetails;
    }
    
    return null;
  } catch (error) {
    console.error('Error finding nearby places:', error);
    return null;
  }
};

