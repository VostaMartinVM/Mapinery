import React from "react";
import {Text, TouchableOpacity, Linking} from "react-native";
import {Ionicons} from "@expo/vector-icons";
import {getLinkTypeInfo} from "../../constants/socialLinks";
import {hexToRgba} from "../../constants/theme";
import DraggableScrollView from "../DraggableScrollView";
import {useTheme, useThemedStyles} from "../ThemeContext";
import createStyles from "./styles";

const openLink = (url) => {
  if (!url) return;
  const target = url.startsWith("http") ? url : `https://${url}`;
  Linking.openURL(target).catch(() => {});
};

// Read-only row of a place's links, each rendered as a tappable icon+label
// chip colored by platform. Renders nothing when there are no links.
export default function PlaceLinksDisplay({links}) {
  const {colors} = useTheme();
  const styles = useThemedStyles(createStyles);
  const list = (links || []).filter((link) => link?.url);

  if (list.length === 0) return null;

  return (
    <DraggableScrollView contentContainerStyle={styles.row}>
      {list.map((link) => {
        const typeInfo = getLinkTypeInfo(link.type);
        return (
          <TouchableOpacity
            key={link.id}
            style={[
              styles.chip,
              {
                backgroundColor: hexToRgba(typeInfo.color, 0.14),
                borderColor: hexToRgba(typeInfo.color, 0.5),
              },
            ]}
            onPress={() => openLink(link.url)}
          >
            <Ionicons name={typeInfo.icon} size={16} color={typeInfo.color} />
            <Text style={[styles.chipText, {color: colors.text}]} numberOfLines={1}>
              {link.label?.trim() || typeInfo.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </DraggableScrollView>
  );
}
