import React, {useState, useEffect, useRef} from "react";
import {View, TouchableOpacity, Animated, Dimensions} from "react-native";
import {PanGestureHandler, State} from "react-native-gesture-handler";
import {useThemedStyles} from "../ThemeContext";
import createStyles from "./styles";

const SCREEN_HEIGHT = Dimensions.get("window").height;
const SHEET_HEIGHT = SCREEN_HEIGHT * 0.65;
const DISMISS_DISTANCE = SHEET_HEIGHT * 0.25;
const DISMISS_VELOCITY = 800;

export default function BottomSheet({visible, onClose, children}) {
  const styles = useThemedStyles(createStyles);
  const [rendered, setRendered] = useState(false);
  const translateY = useRef(new Animated.Value(SHEET_HEIGHT)).current;
  const dragStartRef = useRef(0);

  useEffect(() => {
    if (visible) {
      setRendered(true);
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        tension: 65,
        friction: 11,
      }).start();
    } else if (rendered) {
      Animated.timing(translateY, {
        toValue: SHEET_HEIGHT,
        duration: 220,
        useNativeDriver: true,
      }).start(() => {
        setRendered(false);
      });
    }
  }, [visible, rendered, translateY]);

  const handleGestureEvent = (event) => {
    const {translationY} = event.nativeEvent;
    // Follow the finger downwards; resist upward drags
    translateY.setValue(translationY > 0 ? translationY : translationY * 0.1);
  };

  const handleGestureStateChange = (event) => {
    const {state, translationY, velocityY} = event.nativeEvent;
    if (state === State.END || state === State.CANCELLED) {
      if (translationY > DISMISS_DISTANCE || velocityY > DISMISS_VELOCITY) {
        onClose?.();
      } else {
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          tension: 65,
          friction: 11,
        }).start();
      }
    }
  };

  if (!rendered) return null;

  return (
    <>
      {visible && (
        <TouchableOpacity
          style={styles.overlay}
          activeOpacity={1}
          onPress={onClose}
        />
      )}
      <Animated.View
        style={[styles.sheet, {transform: [{translateY}]}]}
      >
        <PanGestureHandler
          onGestureEvent={handleGestureEvent}
          onHandlerStateChange={handleGestureStateChange}
          activeOffsetY={[-10, 10]}
        >
          <View style={styles.dragZone}>
            <View style={styles.handle} />
          </View>
        </PanGestureHandler>
        <View style={styles.content}>{children}</View>
      </Animated.View>
    </>
  );
}
