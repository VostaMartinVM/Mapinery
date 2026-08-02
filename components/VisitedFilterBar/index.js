import React from "react";
import {View, Text, TouchableOpacity, StyleSheet} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {useFilter} from "../FilterContext";
import {useThemedStyles} from "../ThemeContext";
import {BLUR_BACKDROP} from "../../constants/theme";

const OPTIONS = [
  {key: "all", label: "All"},
  {key: "unvisited", label: "Planned"},
  {key: "visited", label: "Visited"},
];

// Floating segmented control on the map to switch between all / planned /
// visited places. Shares FilterContext with the itinerary menu, so both stay in sync.
export default function VisitedFilterBar() {
  const {visitedFilter, setVisitedFilter} = useFilter();
  const styles = useThemedStyles(createStyles);
  // On devices with a classic 3-button nav bar (as opposed to gesture nav),
  // that bar sits on top of this absolutely-positioned bar unless we push it
  // up by its height.
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[styles.wrapper, {bottom: 25 + insets.bottom}]}
      pointerEvents="box-none"
    >
      <View style={styles.bar}>
        {OPTIONS.map((option) => {
          const isActive = visitedFilter === option.key;
          return (
            <TouchableOpacity
              key={option.key}
              style={[styles.segment, isActive && styles.segmentActive]}
              onPress={() => setVisitedFilter(option.key)}
            >
              <Text style={[styles.segmentText, isActive && styles.segmentTextActive]}>
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const createStyles = (c) => StyleSheet.create({
  wrapper: {
    position: "absolute",
    left: 80,
    right: 80,
    alignItems: "center",
    zIndex: 100,
  },
  bar: {
    flexDirection: "row",
    backgroundColor: c.panelBg,
    ...BLUR_BACKDROP,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: c.panelBorder,
    padding: 3,
    shadowColor: "#000",
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 5,
  },
  segment: {
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentActive: {
    backgroundColor: c.accent,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: "600",
    color: c.textSecondary,
  },
  segmentTextActive: {
    color: c.textOnAccent,
  },
});
