import React from "react";
import {TouchableOpacity, Text, StyleSheet} from "react-native";

const styles = StyleSheet.create({
  button: {
    position: "absolute",
    bottom: 20,
    right: 20,
    width: 50,
    height: 50,
    backgroundColor: "rgba(23, 26, 39, 0.92)",
    borderRadius: 25,
    borderWidth: 1,
    borderColor: "rgba(93, 118, 203, 0.3)",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 100, // Lower than itinerary menu (999) so it appears below
  },
  icon: {
    fontSize: 24,
  },
});

export default function LocationButton({onPress}) {
  return (
    <TouchableOpacity
      style={styles.button}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <Text style={styles.icon}>📍</Text>
    </TouchableOpacity>
  );
}
