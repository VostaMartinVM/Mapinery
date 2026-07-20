import React, {
  useState,
  useEffect,
  useRef,
  useImperativeHandle,
  forwardRef,
} from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Keyboard,
  Platform,
} from "react-native";
import {SafeAreaView} from "react-native-safe-area-context";
import {Feather} from "@expo/vector-icons";
import {searchPlaces, getPlaceDetails} from "../../utils/placesApi";
import {useTheme, useThemedStyles} from "../ThemeContext";
import createStyles from "./styles";

const PlacesSearch = forwardRef(({onPlaceSelect, onClose, mapRegion}, ref) => {
  const {colors} = useTheme();
  const styles = useThemedStyles(createStyles);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const searchTimeoutRef = useRef(null);
  const initialMapRegionRef = useRef(mapRegion);
  const inputRef = useRef(null);

  useImperativeHandle(ref, () => ({
    blur: () => {
      if (inputRef.current) {
        inputRef.current.blur();
      }
    },
  }));

  useEffect(() => {
    if (!initialMapRegionRef.current && mapRegion) {
      initialMapRegionRef.current = mapRegion;
    }
  }, [mapRegion]);

  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (query.trim().length < 3) {
      setResults([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const location =
          initialMapRegionRef.current || mapRegion
            ? {
                latitude: (initialMapRegionRef.current || mapRegion).latitude,
                longitude: (initialMapRegionRef.current || mapRegion).longitude,
              }
            : null;

        const predictions = await searchPlaces(query, location);
        setResults(predictions);
      } catch (error) {
        console.error("Search error:", error);
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 500);

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [query]); // Only depend on query, not mapRegion

  const handlePlaceSelect = async (prediction) => {
    if (loadingDetails) return; // Prevent multiple clicks

    setLoadingDetails(true);
    setQuery(prediction.description);

    // On web, delay hiding results to ensure click completes
    if (Platform.OS === "web") {
      // Don't hide immediately - let click complete first
      setTimeout(() => {
        setIsFocused(false);
        if (inputRef.current) {
          inputRef.current.blur();
        }
      }, 100);
    } else {
      setIsFocused(false);
      if (inputRef.current) {
        inputRef.current.blur();
      }
    }

    try {
      const placeDetails = await getPlaceDetails(prediction.place_id);

      if (placeDetails) {
        setSelectedPlace(placeDetails);
        setLoadingDetails(false); // Reset loading state
        if (onPlaceSelect) {
          onPlaceSelect(placeDetails);
        }
      } else {
        alert("Could not load place details. Please try again.");
        setLoadingDetails(false);
      }
    } catch (error) {
      console.error("Error loading place details:", error);
      alert("Error loading place details. Please try again.");
      setLoadingDetails(false);
    }
  };

  const renderItem = ({item}) => {
    const handleClick = () => {
      console.log("Item clicked:", item.description);
      if (!loadingDetails) {
        handlePlaceSelect(item);
      }
    };

    return (
      <TouchableOpacity
        style={[styles.resultItem, loadingDetails && styles.resultItemDisabled]}
        onPress={handleClick}
        activeOpacity={0.7}
        disabled={loadingDetails}
      >
        <View style={{flex: 1}}>
          <Text
            style={styles.resultMainText}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {item.description}
          </Text>
          {item.structured_formatting?.secondary_text && (
            <Text
              style={styles.resultSecondaryText}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {item.structured_formatting.secondary_text}
            </Text>
          )}
        </View>
        {loadingDetails && (
          <ActivityIndicator
            size="small"
            color={colors.accent}
            style={styles.itemLoading}
          />
        )}
      </TouchableOpacity>
    );
  };

  const handleInputFocus = () => {
    setIsFocused(true);
  };

  const handleInputBlur = () => {
    // On web, delay hiding results slightly to allow clicks to complete
    if (Platform.OS === "web") {
      setTimeout(() => {
        if (!loadingDetails) {
          setIsFocused(false);
        }
      }, 150);
    } else {
      setIsFocused(false);
    }
  };

  const handleClose = () => {
    setQuery("");
    setIsFocused(false);
    if (inputRef.current) {
      inputRef.current.blur();
    }
    if (onClose) {
      onClose();
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <View style={[styles.inputWrapper, isFocused && styles.inputWrapperFocused]}>
          <TextInput
            ref={inputRef}
            style={styles.searchInput}
            placeholder="Search for places..."
            value={query}
            onChangeText={setQuery}
            onFocus={handleInputFocus}
            onBlur={handleInputBlur}
            placeholderTextColor={colors.textMuted}
          />
          {query.length > 0 && (
            <TouchableOpacity
              style={styles.closeButton}
              onPress={handleClose}
              hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}
            >
              <Feather name="x" size={15} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {isFocused && loading && query.length >= 3 && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator
            size="small"
            color={colors.accent}
          />
          <Text style={styles.loadingText}>Searching...</Text>
        </View>
      )}

      {isFocused && !loading && results.length > 0 && (
        <FlatList
          data={results}
          renderItem={renderItem}
          keyExtractor={(item) => item.place_id}
          style={styles.resultsList}
          keyboardShouldPersistTaps="always"
          removeClippedSubviews={false}
          nestedScrollEnabled={true}
          scrollEnabled={!loadingDetails}
          showsVerticalScrollIndicator={false}
        />
      )}

      {isFocused && !loading && query.length >= 3 && results.length === 0 && (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No places found</Text>
        </View>
      )}
    </View>
  );
});

export default PlacesSearch;
