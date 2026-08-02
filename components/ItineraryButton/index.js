import React, { useState, useRef, useEffect } from 'react';
import { TouchableOpacity, Animated, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useItineraries } from '../ItineraryContext';
import { useTheme, useThemedStyles } from '../ThemeContext';
import { EMOJI_FONT, hexToRgba } from '../../constants/theme';
import ItineraryListModal from '../ItineraryListModal';
import EmojiGlyph from '../EmojiGlyph';

const SWITCHER_BOTTOM = 80;

const createStyles = (c) => StyleSheet.create({
  button: {
    position: 'absolute',
    left: 20,
    width: 50,
    height: 50,
    backgroundColor: c.panelBg,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: c.panelBorder,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 5,
  },
  icon: {
    ...EMOJI_FONT,
    fontSize: 24,
    color: c.text,
  },
  switcherTouchable: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default function ItineraryButton({ onPress, menuOpen = false }) {
  const { currentItinerary } = useItineraries();
  const [showListModal, setShowListModal] = useState(false);
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  // On devices with a classic 3-button nav bar (as opposed to gesture nav),
  // that bar sits on top of our absolutely-positioned buttons unless we push
  // them up by its height.
  const insets = useSafeAreaInsets();
  // The switcher hides while the bottom sheet is open — the itinerary icon
  // in the sheet header opens the same picker, so a raised copy is redundant.
  const switcherOpacity = useRef(
    new Animated.Value(menuOpen ? 0 : 1)
  ).current;

  useEffect(() => {
    Animated.timing(switcherOpacity, {
      toValue: menuOpen ? 0 : 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [menuOpen, switcherOpacity]);

  return (
    <>
      <TouchableOpacity
        style={[
          styles.button,
          { bottom: 20 + insets.bottom },
          currentItinerary?.color && {
            borderColor: hexToRgba(currentItinerary.color, 0.6),
          },
        ]}
        onPress={onPress}
      >
        <EmojiGlyph emoji={currentItinerary?.icon || '📋'} size={24} textStyle={styles.icon} />
      </TouchableOpacity>

      <Animated.View
        style={[styles.button, { bottom: SWITCHER_BOTTOM + insets.bottom, opacity: switcherOpacity }]}
        pointerEvents={menuOpen ? 'none' : 'auto'}
      >
        <TouchableOpacity
          style={styles.switcherTouchable}
          onPress={() => setShowListModal(true)}
          activeOpacity={0.8}
        >
          <Feather name="list" size={22} color={colors.text} />
        </TouchableOpacity>
      </Animated.View>

      <ItineraryListModal
        visible={showListModal}
        onClose={() => setShowListModal(false)}
      />
    </>
  );
}
