import React from "react";
import {Text, Linking} from "react-native";
import {useTheme} from "../ThemeContext";

// Split on URLs with a capturing group: odd indices are the matched links
const URL_REGEX = /((?:https?:\/\/|www\.)[^\s]+)/gi;

const openLink = (url) => {
  const target = url.startsWith("http") ? url : `https://${url}`;
  Linking.openURL(target).catch(() => {});
};

// Text that renders any URLs inside it as tappable links.
export default function LinkedText({children, style, numberOfLines}) {
  const {colors} = useTheme();
  const text = typeof children === "string" ? children : String(children ?? "");
  const parts = text.split(URL_REGEX);

  return (
    <Text style={style} numberOfLines={numberOfLines}>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <Text
            key={index}
            style={{color: colors.accent, textDecorationLine: "underline"}}
            onPress={() => openLink(part)}
          >
            {part}
          </Text>
        ) : (
          part
        )
      )}
    </Text>
  );
}
