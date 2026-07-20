import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
} from "react";
import {Platform} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {PALETTES, DARK_COLORS} from "../../constants/theme";

const STORAGE_KEY = "mapinery_theme_mode";
const WEB_CHROME_STYLE_ID = "mapinery-web-chrome-style";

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

  // Two browser-chrome defaults that clash with the app's custom-styled
  // surfaces, only reachable via a real <style> tag (these aren't
  // expressible as RN style objects). Re-injected whenever the theme
  // changes so both track dark/light mode.
  //   1. Scrollbars render with raw OS chrome by default.
  //   2. Every TextInput is a real <input>/<textarea> on web, and the
  //      browser's default focus outline is a sharp-cornered rectangle
  //      that ignores border-radius — it visibly clips outside our rounded
  //      inputs. A box-shadow ring does follow border-radius, so it
  //      replaces the outline instead of just removing it.
  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined") return;
    const themeColors = PALETTES[mode] || DARK_COLORS;
    let styleEl = document.getElementById(WEB_CHROME_STYLE_ID);
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = WEB_CHROME_STYLE_ID;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = `
      * { scrollbar-width: thin; scrollbar-color: ${themeColors.borderLight} transparent; }
      *::-webkit-scrollbar { width: 9px; height: 9px; }
      *::-webkit-scrollbar-track { background: transparent; }
      *::-webkit-scrollbar-corner { background: transparent; }
      *::-webkit-scrollbar-thumb {
        background-color: ${themeColors.borderLight};
        border-radius: 8px;
        border: 2px solid transparent;
        background-clip: padding-box;
      }
      *::-webkit-scrollbar-thumb:hover { background-color: ${themeColors.textMuted}; }

      /* :where() keeps this at zero specificity so a component's own
         react-native-web style (e.g. boxShadow: "none" for an input that
         already has its own wrapper-based focus treatment, like
         PlacesSearch) always wins even though it's "just" a class.
         inset, not an outward ring: fields inside a ScrollView (several
         modals wrap their fields in one to fit the taller color/icon
         pickers) sit flush against its edges, and ScrollView is
         overflow-x:hidden on web — an *outward* ring got clipped flat on
         the sides there. Inset never extends past the input's own box, so
         it can't be clipped by any ancestor. */
      :where(input:focus), :where(textarea:focus) {
        outline: none;
        box-shadow: inset 0 0 0 2px ${themeColors.accent};
      }
    `;
  }, [mode]);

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
