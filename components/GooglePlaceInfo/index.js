import React from 'react';
import {View, Text, Image, Linking, StyleSheet} from 'react-native';
import DraggableScrollView from '../DraggableScrollView';
import {getPlacePhotoUrl} from '../../utils/placesApi';
import {COLORS} from '../../constants/theme';

// Renders the rich Google place details (photos, rating, hours, summary...)
// from a normalized place object. Used by the add-place sheet (live data)
// and the place window (live data with stored snapshot as fallback).
export default function GooglePlaceInfo({place}) {
  if (!place) return null;

  const photoUrls = (place.photos || [])
    .map((name) => getPlacePhotoUrl(name, 800))
    .filter(Boolean);
  const openNow = place.opening_hours?.open_now;
  // weekday_text starts on Monday; JS getDay() starts on Sunday
  const todayHours =
    place.opening_hours?.weekday_text?.[(new Date().getDay() + 6) % 7];
  const isClosedDown =
    place.business_status === 'CLOSED_TEMPORARILY' ||
    place.business_status === 'CLOSED_PERMANENTLY';

  return (
    <>
      {photoUrls.length > 0 && (
        <DraggableScrollView contentContainerStyle={styles.photoStrip}>
          {photoUrls.map((uri, index) => (
            <Image key={index} source={{uri}} style={styles.photo} />
          ))}
        </DraggableScrollView>
      )}

      <View style={styles.section}>
        {isClosedDown && (
          <Text style={styles.closedWarning}>
            ⚠️ {place.business_status === 'CLOSED_PERMANENTLY'
              ? 'Permanently closed'
              : 'Temporarily closed'}
          </Text>
        )}
        {place.rating != null && (
          <Text style={styles.infoText}>
            ⭐ {place.rating}
            {place.user_ratings_total != null
              ? ` (${place.user_ratings_total} reviews)`
              : ''}
            {place.price_level ? `  ·  ${place.price_level}` : ''}
          </Text>
        )}
        {openNow != null && !isClosedDown && (
          <Text style={styles.infoText}>
            <Text style={openNow ? styles.openText : styles.closedText}>
              ● {openNow ? 'Open now' : 'Closed now'}
            </Text>
            {todayHours ? `  ·  ${todayHours.replace(/^[^:]+:\s*/, '')}` : ''}
          </Text>
        )}
        {place.formatted_address && (
          <Text style={styles.infoText}>📍 {place.formatted_address}</Text>
        )}
        {place.formatted_phone_number && (
          <Text style={styles.infoText}>
            📞{' '}
            <Text
              style={styles.infoLink}
              onPress={() => {
                Linking.openURL(
                  `tel:${place.formatted_phone_number.replace(/\s+/g, '')}`
                ).catch(() => {});
              }}
            >
              {place.formatted_phone_number}
            </Text>
          </Text>
        )}
        {place.website && (
          <Text style={styles.infoText}>
            🌐{' '}
            <Text
              style={styles.infoLink}
              onPress={() => {
                Linking.openURL(place.website).catch(() => {});
              }}
            >
              {place.website}
            </Text>
          </Text>
        )}
      </View>

      {place.editorial_summary && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <Text style={styles.infoText}>{place.editorial_summary}</Text>
        </View>
      )}

      {place.opening_hours?.weekday_text?.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Opening Hours</Text>
          {place.opening_hours.weekday_text.map((line, index) => (
            <Text key={index} style={styles.hoursText}>{line}</Text>
          ))}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#C9D0E3',
    marginBottom: 8,
    lineHeight: 20,
  },
  infoLink: {
    color: COLORS.accent,
    textDecorationLine: 'underline',
  },
  photoStrip: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  photo: {
    width: 170,
    height: 115,
    borderRadius: 12,
    marginRight: 10,
    backgroundColor: COLORS.surface,
  },
  openText: {
    color: COLORS.success,
    fontWeight: '600',
  },
  closedText: {
    color: COLORS.danger,
    fontWeight: '600',
  },
  closedWarning: {
    fontSize: 14,
    color: COLORS.danger,
    fontWeight: '600',
    marginBottom: 8,
  },
  hoursText: {
    fontSize: 13,
    color: '#AEB6CC',
    marginBottom: 4,
  },
});
