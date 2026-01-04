import React, {useState} from "react";
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
} from "react-native";
import {useItineraries} from "../ItineraryContext";
import styles from "./styles";

const ITINERARY_ICONS = [
  "📋",
  "🗺️",
  "✈️",
  "🏖️",
  "🏔️",
  "🏙️",
  "🌆",
  "🎯",
  "🎨",
  "🍽️",
  "☕",
  "🏨",
  "🛍️",
  "🎭",
  "🏛️",
  "🌉",
  "🌴",
  "❄️",
  "🌸",
  "🍂",
  "⭐",
  "❤️",
  "💙",
  "💚",
];

export default function ItineraryCreateForm({onClose}) {
  const {addItinerary} = useItineraries();
  const [formData, setFormData] = useState({
    name: "",
    icon: ITINERARY_ICONS[0],
  });

  const handleCreate = () => {
    if (!formData.name.trim()) {
      Alert.alert("Error", "Please enter an itinerary name");
      return;
    }
    addItinerary({
      name: formData.name.trim(),
      icon: formData.icon,
    });
    setFormData({name: "", icon: ITINERARY_ICONS[0]});
    onClose();
  };

  const handleCancel = () => {
    setFormData({name: "", icon: ITINERARY_ICONS[0]});
    onClose();
  };

  return (
    <View style={styles.container}>
      <View style={styles.handle} />
      <View style={styles.header}>
        <View style={styles.itineraryBadge}>
          <Text style={styles.itineraryIcon}>{formData.icon}</Text>
        </View>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Create New Itinerary</Text>
          <Text style={styles.headerSubtitle}>Add a new itinerary to your list</Text>
        </View>
        <TouchableOpacity
          style={styles.closeButton}
          onPress={handleCancel}
        >
          <Text style={styles.closeButtonText}>✕</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.label}>Name</Text>
        <TextInput
          style={styles.input}
          value={formData.name}
          onChangeText={(text) => setFormData({...formData, name: text})}
          placeholder="Enter itinerary name"
          placeholderTextColor="#666"
          autoFocus
        />

        <Text style={styles.label}>Icon</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.iconContainer}
        >
          {ITINERARY_ICONS.map((icon, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.iconOption,
                formData.icon === icon && styles.iconOptionSelected,
              ]}
              onPress={() => setFormData({...formData, icon})}
            >
              <Text style={styles.iconText}>{icon}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.button, styles.cancelButton]}
            onPress={handleCancel}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.button, styles.createButton]}
            onPress={handleCreate}
          >
            <Text style={styles.createButtonText}>Create</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

