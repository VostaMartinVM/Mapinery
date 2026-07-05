import React from "react";
import {View, Text, TouchableOpacity, StyleSheet} from "react-native";
import {useFilter} from "../FilterContext";
import {COLORS, BLUR_BACKDROP} from "../../constants/theme";

const OPTIONS = [
  {key: "all", label: "All"},
  {key: "unvisited", label: "Planned"},
  {key: "visited", label: "Visited"},
];

// Floating segmented control on the map to switch between all / planned /
// visited places. Shares FilterContext with the itinerary menu, so both stay in sync.
export default function VisitedFilterBar() {
  const {visitedFilter, setVisitedFilter} = useFilter();

  return (
    <View style={styles.wrapper} pointerEvents="box-none">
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

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    bottom: 25,
    left: 80,
    right: 80,
    alignItems: "center",
    zIndex: 100,
  },
  bar: {
    flexDirection: "row",
    backgroundColor: "rgba(23, 26, 39, 0.92)",
    ...BLUR_BACKDROP,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(93, 118, 203, 0.3)",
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
    backgroundColor: COLORS.accent,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.textSecondary,
  },
  segmentTextActive: {
    color: "#FFF",
  },
});
