import React, { useState, useRef, useEffect } from 'react';
import { Text, TouchableOpacity, Animated, Dimensions } from 'react-native';
import { useItineraries } from '../ItineraryContext';
import ItineraryListModal from '../ItineraryListModal';

const BUTTON_BASE = {
  position: 'absolute',
  left: 20,
  width: 50,
  height: 50,
  backgroundColor: 'rgba(23, 26, 39, 0.92)',
  borderRadius: 25,
  borderWidth: 1,
  borderColor: 'rgba(93, 118, 203, 0.3)',
  justifyContent: 'center',
  alignItems: 'center',
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.4,
  shadowRadius: 4,
  elevation: 5,
};

const ICON_STYLE = {
  fontSize: 24,
};

// Resting position of the switcher button, and its raised position just
// above the bottom sheet (which covers 65% of the screen) so it stays
// clickable while the itinerary menu is open.
const SWITCHER_BOTTOM = 80;
const RAISED_BOTTOM = Dimensions.get('window').height * 0.65 + 16;

export default function ItineraryButton({ onPress, menuOpen = false }) {
  const { currentItinerary } = useItineraries();
  const [showListModal, setShowListModal] = useState(false);
  const switcherBottom = useRef(
    new Animated.Value(menuOpen ? RAISED_BOTTOM : SWITCHER_BOTTOM)
  ).current;

  useEffect(() => {
    Animated.timing(switcherBottom, {
      toValue: menuOpen ? RAISED_BOTTOM : SWITCHER_BOTTOM,
      duration: 250,
      useNativeDriver: false,
    }).start();
  }, [menuOpen, switcherBottom]);

  return (
    <>
      <TouchableOpacity
        style={[BUTTON_BASE, { bottom: 20 }]}
        onPress={onPress}
      >
        <Text style={ICON_STYLE}>{currentItinerary?.icon || '📋'}</Text>
      </TouchableOpacity>

      <Animated.View
        style={[BUTTON_BASE, { bottom: switcherBottom, zIndex: 1000, elevation: 13 }]}
      >
        <TouchableOpacity
          style={{
            width: '100%',
            height: '100%',
            justifyContent: 'center',
            alignItems: 'center',
          }}
          onPress={() => setShowListModal(true)}
          activeOpacity={0.8}
        >
          <Text style={ICON_STYLE}>☰</Text>
        </TouchableOpacity>
      </Animated.View>

      <ItineraryListModal
        visible={showListModal}
        onClose={() => setShowListModal(false)}
      />
    </>
  );
}
