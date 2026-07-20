import React, {useCallback, useEffect, useMemo, useState} from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  FlatList,
  Platform,
  StyleSheet,
} from "react-native";
import {Feather} from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import emojiByGroup from "unicode-emoji-json/data-by-group.json";
import {lastEmoji} from "../../utils/emoji";
import {useTheme, useThemedStyles} from "../ThemeContext";
import {EMOJI_FONT} from "../../constants/theme";
import EmojiGlyph from "../EmojiGlyph";

const RECENT_STORAGE_KEY = "mapinery_recent_emoji";
const MAX_RECENTS = 21;
const NUM_COLUMNS = 7;

// The tap-to-pick grid is web-only. On a phone the OS keyboard's own emoji
// picker is already one tap away and more familiar — this custom grid only
// earns its keep where there's no convenient native picker (desktop web).
// Native still gets the plain, fixed text field below.
const SHOW_PICKER = Platform.OS === "web";

// Self-built rather than a third-party emoji-keyboard library: we tried one
// (rn-emoji-keyboard) and hit real react-native-web bugs — categories that
// rendered permanently blank after switching tabs, and hundreds of emoji
// mounted at once (not virtualized), which is what made it laggy. A plain
// FlatList over a static JSON dataset is a few dozen lines and fully in our
// control.
const CATEGORIES = Object.values(emojiByGroup);

function EmojiCell({emoji, onPress, styles}) {
  return (
    <TouchableOpacity style={styles.cell} onPress={() => onPress(emoji)}>
      <EmojiGlyph emoji={emoji} textStyle={styles.cellEmoji} imageStyle={styles.flagImage} />
    </TouchableOpacity>
  );
}

function useRecentEmoji() {
  const [recents, setRecents] = useState([]);

  useEffect(() => {
    AsyncStorage.getItem(RECENT_STORAGE_KEY)
      .then((raw) => {
        if (raw) setRecents(JSON.parse(raw));
      })
      .catch(() => {});
  }, []);

  const record = useCallback((emoji) => {
    setRecents((prev) => {
      const next = [emoji, ...prev.filter((e) => e !== emoji)].slice(0, MAX_RECENTS);
      AsyncStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  return [recents, record];
}

export default function IconPicker({value, onChange}) {
  const {colors} = useTheme();
  const styles = useThemedStyles(createStyles);
  const [showPicker, setShowPicker] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [search, setSearch] = useState("");
  const [recents, recordRecent] = useRecentEmoji();

  const handleTextChange = (text) => {
    if (text === "") {
      onChange("");
      return;
    }
    const emoji = lastEmoji(text);
    if (emoji) {
      onChange(emoji);
      recordRecent(emoji);
    }
  };

  const handlePick = (emoji) => {
    onChange(emoji);
    recordRecent(emoji);
    setShowPicker(false);
  };

  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return null;
    const results = [];
    for (const group of CATEGORIES) {
      for (const item of group.emojis) {
        if (item.name.toLowerCase().includes(q)) results.push(item);
      }
    }
    return results;
  }, [search]);

  const gridData = searchResults
    ? searchResults
    : activeTab === "recents"
    ? recents.map((emoji) => ({emoji, slug: emoji}))
    : CATEGORIES[activeTab].emojis;

  return (
    <View>
      <View style={styles.row}>
        <View style={styles.preview}>
          <EmojiGlyph
            emoji={value}
            textStyle={styles.previewEmoji}
            imageStyle={styles.previewFlagImage}
          />
        </View>
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={handleTextChange}
          placeholder="📍"
          placeholderTextColor={colors.textMuted}
        />
        {SHOW_PICKER && (
          <TouchableOpacity
            style={[styles.toggle, showPicker && styles.toggleActive]}
            onPress={() => setShowPicker((v) => !v)}
          >
            <Feather
              name="grid"
              size={18}
              color={showPicker ? colors.textOnAccent : colors.textSecondary}
            />
          </TouchableOpacity>
        )}
      </View>

      {SHOW_PICKER && showPicker && (
        <View style={styles.panel}>
          <TextInput
            style={styles.search}
            value={search}
            onChangeText={setSearch}
            placeholder="Search emoji"
            placeholderTextColor={colors.textMuted}
          />

          {!search && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.tabs}
              contentContainerStyle={styles.tabsContent}
            >
              {recents.length > 0 && (
                <TouchableOpacity
                  onPress={() => setActiveTab("recents")}
                  style={[styles.tab, activeTab === "recents" && styles.tabActive]}
                >
                  <Feather
                    name="clock"
                    size={16}
                    color={activeTab === "recents" ? colors.accent : colors.textSecondary}
                  />
                </TouchableOpacity>
              )}
              {CATEGORIES.map((group, i) => (
                <TouchableOpacity
                  key={group.slug}
                  onPress={() => setActiveTab(i)}
                  style={[styles.tab, activeTab === i && styles.tabActive]}
                >
                  <Text style={styles.tabEmoji}>{group.emojis[0].emoji}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}

          {gridData.length === 0 ? (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No emoji found</Text>
            </View>
          ) : (
            <FlatList
              data={gridData}
              keyExtractor={(item, i) => item.slug || item.emoji + i}
              numColumns={NUM_COLUMNS}
              initialNumToRender={42}
              maxToRenderPerBatch={42}
              windowSize={4}
              removeClippedSubviews
              style={styles.grid}
              contentContainerStyle={styles.gridContent}
              renderItem={({item}) => (
                <EmojiCell emoji={item.emoji} onPress={handlePick} styles={styles} />
              )}
            />
          )}
        </View>
      )}
    </View>
  );
}

const createStyles = (c) => StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  preview: {
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
    justifyContent: "center",
    alignItems: "center",
  },
  previewEmoji: {
    fontSize: 22,
    ...EMOJI_FONT,
  },
  previewFlagImage: {
    width: 30,
    height: 22,
    borderRadius: 3,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    backgroundColor: c.surface,
    color: c.text,
    ...EMOJI_FONT,
  },
  toggle: {
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
    justifyContent: "center",
    alignItems: "center",
  },
  toggleActive: {
    backgroundColor: c.accent,
    borderColor: c.accent,
  },
  panel: {
    marginTop: 10,
    height: 340,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 10,
    backgroundColor: c.surface,
    padding: 10,
  },
  search: {
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    fontSize: 14,
    color: c.text,
    backgroundColor: c.surfaceActive,
    marginBottom: 8,
  },
  tabs: {
    flexGrow: 0,
    marginBottom: 6,
  },
  tabsContent: {
    gap: 4,
  },
  tab: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  tabActive: {
    backgroundColor: c.accentSoft,
  },
  tabEmoji: {
    fontSize: 16,
    ...EMOJI_FONT,
  },
  grid: {
    flex: 1,
  },
  gridContent: {
    paddingBottom: 4,
  },
  cell: {
    width: `${100 / NUM_COLUMNS}%`,
    aspectRatio: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  cellEmoji: {
    fontSize: 24,
    ...EMOJI_FONT,
  },
  flagImage: {
    width: 28,
    height: 20,
    borderRadius: 2,
  },
  empty: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyText: {
    fontSize: 13,
    color: c.textMuted,
  },
});
