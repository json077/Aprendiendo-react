import AsyncStorage from "@react-native-async-storage/async-storage";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { createContext, ReactNode, useEffect, useState } from "react";

type Theme = "light" | "dark";

export const ThemeContext = createContext<any>(null);
const THEME_STORAGE_KEY = "app_theme";

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [theme, setTheme] = useState<Theme>("light");

  const toggleTheme = () => {
    setTheme((prev: Theme) => {
      const nextTheme = prev === "light" ? "dark" : "light";
      AsyncStorage.setItem(THEME_STORAGE_KEY, nextTheme).catch(() => {});
      return nextTheme;
    });
  };

  const colors =
    theme === "light"
      ? {
          background: "#F5F7FB",
          card: "#FFFFFF",
          text: "#1C1C1E",
          subText: "#6B7280",
          primary: "#2F80ED",
          gradientTop: "#2F80ED",
          gradientBottom: "#56CCF2",
        }
      : {
          background: "#0B1220",
          card: "#1E293B",
          text: "#E5E7EB",
          subText: "#9CA3AF",
          primary: "#1D4ED8",
          gradientTop: "#1E3A8A",
          gradientBottom: "#0B1220",
        };

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.background).catch(() => {});
  }, [colors.background]);

  useEffect(() => {
    const loadTheme = async () => {
      try {
        const storedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (storedTheme === "light" || storedTheme === "dark") {
          setTheme(storedTheme);
        }
      } catch {
        // ignore read errors and keep light as default
      }
    };

    loadTheme();
  }, []);

  return (
    <>
      <StatusBar style={theme === "dark" ? "light" : "dark"} />
      <ThemeContext.Provider value={{ theme, toggleTheme, colors }}>
        {children}
      </ThemeContext.Provider>
    </>
  );
};
