import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useItineraries } from '../ItineraryContext';
import ItineraryListModal from '../ItineraryListModal';

const BUTTON_STYLE = {
  position: 'absolute',
  bottom: 20,
  left: 20,
  width: 50,
  height: 50,
  backgroundColor: '#2C2C2C',
  borderRadius: 25,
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

export default function ItineraryButton({ onPress }) {
  const { currentItinerary } = useItineraries();
  const [showListModal, setShowListModal] = useState(false);

  const handleMenuPress = () => {
    setShowListModal(true);
  };

  return (
    <>
      <TouchableOpacity
        style={BUTTON_STYLE}
        onPress={onPress}
      >
        <Text style={ICON_STYLE}>{currentItinerary?.icon || '📋'}</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[BUTTON_STYLE, { bottom: 80 }]}
        onPress={handleMenuPress}
        activeOpacity={0.8}
      >
        <Text style={ICON_STYLE}>☰</Text>
      </TouchableOpacity>

      <ItineraryListModal
        visible={showListModal}
        onClose={() => setShowListModal(false)}
      />
    </>
  );
}

