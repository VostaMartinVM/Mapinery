import React from "react";
import {View, Text, TextInput, TouchableOpacity} from "react-native";
import {Ionicons, Feather} from "@expo/vector-icons";
import {LINK_TYPES, getLinkTypeInfo} from "../../constants/socialLinks";
import {hexToRgba} from "../../constants/theme";
import DraggableScrollView from "../DraggableScrollView";
import {useTheme, useThemedStyles} from "../ThemeContext";
import createStyles from "./styles";

const makeLink = () => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  type: "website",
  label: "",
  url: "",
});

// Editable list of a place's social/website links: each row picks a platform
// icon, an optional label, and a URL. Used both when first adding a place
// and when editing one — always fully controlled by the parent's form state.
export default function PlaceLinksEditor({links, onChange}) {
  const {colors} = useTheme();
  const styles = useThemedStyles(createStyles);
  const list = links || [];

  const updateLink = (id, updates) => {
    onChange(list.map((link) => (link.id === id ? {...link, ...updates} : link)));
  };

  const removeLink = (id) => {
    onChange(list.filter((link) => link.id !== id));
  };

  const addLink = () => {
    onChange([...list, makeLink()]);
  };

  return (
    <View>
      {list.map((link) => {
        const typeInfo = getLinkTypeInfo(link.type);
        return (
          <View key={link.id} style={styles.row}>
            <View style={styles.rowHeader}>
              <DraggableScrollView contentContainerStyle={styles.typeRow}>
                {LINK_TYPES.map((t) => {
                  const isSelected = link.type === t.key;
                  return (
                    <TouchableOpacity
                      key={t.key}
                      style={[
                        styles.typeChip,
                        {borderColor: isSelected ? t.color : colors.border},
                        isSelected && {backgroundColor: hexToRgba(t.color, 0.16)},
                      ]}
                      onPress={() => updateLink(link.id, {type: t.key})}
                    >
                      <Ionicons
                        name={t.icon}
                        size={16}
                        color={isSelected ? t.color : colors.textSecondary}
                      />
                    </TouchableOpacity>
                  );
                })}
              </DraggableScrollView>
              <TouchableOpacity
                style={styles.removeButton}
                onPress={() => removeLink(link.id)}
                hitSlop={{top: 6, bottom: 6, left: 6, right: 6}}
              >
                <Feather name="trash-2" size={14} color={colors.danger} />
              </TouchableOpacity>
            </View>
            <TextInput
              style={styles.input}
              value={link.label}
              onChangeText={(text) => updateLink(link.id, {label: text})}
              placeholder={`Label (e.g. ${typeInfo.label})`}
              placeholderTextColor={colors.textMuted}
            />
            <TextInput
              style={styles.input}
              value={link.url}
              onChangeText={(text) => updateLink(link.id, {url: text})}
              placeholder="https://..."
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />
          </View>
        );
      })}
      <TouchableOpacity style={styles.addButton} onPress={addLink}>
        <Feather name="plus" size={16} color={colors.accent} />
        <Text style={styles.addButtonText}>Add Link</Text>
      </TouchableOpacity>
    </View>
  );
}
