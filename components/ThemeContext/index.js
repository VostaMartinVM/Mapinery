import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {PALETTES, DARK_COLORS} from "../../constants/theme";

const STORAGE_KEY = "mapinery_theme_mode";

const ThemeContext = createContext();

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};

// Memoized themed StyleSheet: pass a module-level factory
// (colors) => StyleSheet.create({...}) so styles rebuild only on theme change.
export const useThemedStyles = (factory) => {
  const {colors} = useTheme();
  return useMemo(() => factory(colors), [factory, colors]);
};

// mode: 'dark' (default) | 'light', persisted across sessions
export const ThemeProvider = ({children}) => {
  const [mode, setModeState] = useState("dark");

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (saved === "light" || saved === "dark") {
          setModeState(saved);
        }
      })
      .catch(() => {});
  }, []);

  const setMode = useCallback((next) => {
    if (next !== "light" && next !== "dark") return;
    setModeState(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
  }, []);

  const value = useMemo(
    () => ({
      mode,
      setMode,
      isDark: mode === "dark",
      colors: PALETTES[mode] || DARK_COLORS,
    }),
    [mode, setMode]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};
