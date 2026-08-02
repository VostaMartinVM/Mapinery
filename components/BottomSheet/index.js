import React, {useState, useEffect, useRef} from "react";
import {View, TouchableOpacity, Animated, Dimensions, BackHandler} from "react-native";
import {PanGestureHandler, State} from "react-native-gesture-handler";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {useThemedStyles} from "../ThemeContext";
import createStyles from "./styles";

const SCREEN_HEIGHT = Dimensions.get("window").height;
// Default "peek" height or, from there, a small upward drag away from
// expanding to fill the screen — the handle affords both directions.
const HALF_HEIGHT = SCREEN_HEIGHT * 0.65;
const DISMISS_DISTANCE = HALF_HEIGHT * 0.25;
const EXPAND_DISTANCE = HALF_HEIGHT * 0.2;
const COLLAPSE_DISTANCE = 80;
const FLICK_VELOCITY = 800;

export default function BottomSheet({visible, onClose, children}) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const [rendered, setRendered] = useState(false);
  // Which of the three snap points the sheet is currently resting at
  // (or animating toward) once a gesture ends.
  const [sheetState, setSheetState] = useState("closed");
  const isFull = sheetState === "full";

  // Fully expanded means the whole screen, edge to edge (including over the
  // search bar/settings button, which otherwise float above everything
  // else).
  const restY = {
    closed: SCREEN_HEIGHT,
    half: SCREEN_HEIGHT - HALF_HEIGHT,
    full: 0,
  };
  // How much of the sheet is actually visible right now. The outer box is
  // always SCREEN_HEIGHT tall so translateY can slide it all the way to the
  // top, but its content must be sized to only the visible portion —
  // otherwise a flex:1 child (e.g. content that pins something to its own
  // bottom edge) lays out against the full, mostly off-screen box instead
  // of what's actually on screen.
  const visibleHeight = isFull ? SCREEN_HEIGHT : HALF_HEIGHT;

  // Current rest position; only changes via the open/close effect or at
  // the end of a drag gesture (see handleGestureStateChange).
  const translateY = useRef(new Animated.Value(restY.closed)).current;
  // Raw in-progress drag offset, added on top of translateY live so the
  // sheet follows the finger directly in both directions.
  const dragY = useRef(new Animated.Value(0)).current;

  // Note: this can't be `Animated.event(...)` passed directly — with
  // useNativeDriver that returns a raw event object rather than a function,
  // and this version of react-native-gesture-handler requires
  // onGestureEvent to literally be a function (it throws "Expected
  // onGestureHandlerEvent listener to be a function" otherwise). A plain
  // callback calling setValue() is the supported way to feed it here.
  const handleGestureEvent = (event) => {
    dragY.setValue(event.nativeEvent.translationY);
  };

  useEffect(() => {
    if (visible) {
      setRendered(true);
      setSheetState("half");
      dragY.setValue(0);
      Animated.spring(translateY, {
        toValue: restY.half,
        useNativeDriver: true,
        tension: 65,
        friction: 11,
      }).start();
    } else if (rendered) {
      setSheetState("closed");
      Animated.timing(translateY, {
        toValue: restY.closed,
        duration: 220,
        useNativeDriver: true,
      }).start(() => {
        setRendered(false);
      });
    }
  }, [visible, rendered]);

  // The Android back button/gesture would otherwise back all the way out of
  // the app (this sheet isn't a react-navigation screen, so there's nothing
  // else for it to pop). Full screen backs off to half; half closes the
  // sheet, same as tapping the backdrop.
  useEffect(() => {
    if (!rendered) return;
    const onBackPress = () => {
      if (sheetState === "full") {
        setSheetState("half");
        Animated.spring(translateY, {
          toValue: restY.half,
          useNativeDriver: true,
          tension: 65,
          friction: 11,
        }).start();
      } else {
        onClose?.();
      }
      return true;
    };
    const subscription = BackHandler.addEventListener("hardwareBackPress", onBackPress);
    return () => subscription.remove();
  }, [rendered, sheetState, onClose]);

  const handleGestureStateChange = (event) => {
    const {state, translationY, velocityY} = event.nativeEvent;
    if (state !== State.END && state !== State.CANCELLED) return;

    let nextState = sheetState;
    if (sheetState === "half") {
      if (translationY > DISMISS_DISTANCE || velocityY > FLICK_VELOCITY) {
        nextState = "closed";
      } else if (translationY < -EXPAND_DISTANCE || velocityY < -FLICK_VELOCITY) {
        nextState = "full";
      }
    } else if (sheetState === "full") {
      if (translationY > COLLAPSE_DISTANCE || velocityY > FLICK_VELOCITY) {
        nextState = "half";
      }
    }

    // Bake the current (rest + live drag) position into translateY so the
    // snap animation continues smoothly from wherever the finger let go,
    // instead of jumping back to the pre-gesture rest position first.
    translateY.setValue(restY[sheetState] + translationY);
    dragY.setValue(0);
    setSheetState(nextState);

    if (nextState === "closed") {
      Animated.timing(translateY, {
        toValue: restY.closed,
        duration: 220,
        useNativeDriver: true,
      }).start(() => {
        setRendered(false);
        onClose?.();
      });
    } else {
      Animated.spring(translateY, {
        toValue: restY[nextState],
        useNativeDriver: true,
        tension: 65,
        friction: 11,
      }).start();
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
        style={[
          styles.sheet,
          isFull && styles.sheetFull,
          {
            height: SCREEN_HEIGHT,
            transform: [{translateY: Animated.add(translateY, dragY)}],
          },
        ]}
      >
        <View style={{height: visibleHeight}}>
          <PanGestureHandler
            onGestureEvent={handleGestureEvent}
            onHandlerStateChange={handleGestureStateChange}
            activeOffsetY={[-10, 10]}
            hitSlop={{top: 10, bottom: 10, left: 24, right: 24}}
          >
            <View
              style={[
                styles.dragZone,
                isFull ? {paddingTop: insets.top} : null,
              ]}
            >
              {!isFull && <View style={styles.handle} />}
            </View>
          </PanGestureHandler>
          <View style={styles.content}>{children}</View>
        </View>
      </Animated.View>
    </>
  );
}
