import { Href, Tabs } from "expo-router";
import { useContext, useMemo } from "react";
import { Image, Platform, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ThemeContext } from "../../context/ThemeContext";

function TabIcon({
  source,
  focused,
  tint,
}: {
  source: number;
  focused: boolean;
  tint: string;
}) {
  return (
    <Image
      source={source}
      tintColor={tint}
      style={styles.tabIcon}
      resizeMode="contain"
    />
  );
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const { theme, colors } = useContext(ThemeContext);
  const isDark = theme === "dark";

  const screenOptions = useMemo(
    () => ({
      headerShown: false,
      lazy: true,
      unmountOnBlur: Platform.OS === "web",
      tabBarStyle: {
        backgroundColor: isDark ? colors.card : "#f3f4f7",
        paddingBottom: insets.bottom,
        paddingTop: 2,
        height: 50 + insets.bottom,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: isDark ? "rgba(255,255,255,0.1)" : "#e2e8f0",
      },
      tabBarItemStyle: {
        flex: 1,
      },
      tabBarActiveTintColor: colors.primary,
      tabBarInactiveTintColor: isDark ? colors.subText : "#94a3b8",
      tabBarShowLabel: false,
      sceneStyle: {
        backgroundColor: colors.background,
        ...(Platform.OS === "web" ? { flex: 1 } : null),
      },
    }),
    [colors.background, colors.card, colors.primary, colors.subText, insets.bottom, isDark],
  );

  const iconTint = (focused: boolean) =>
    focused
      ? isDark
        ? colors.text
        : "#334155"
      : isDark
        ? colors.subText
        : "#94a3b8";

  return (
    <Tabs screenOptions={screenOptions}>
      <Tabs.Screen
        name="index"
        options={{
          href: "/" as Href,
          tabBarIcon: ({ focused }: { focused: boolean }) => (
            <TabIcon
              source={require("./icons/hogar.png")}
              focused={focused}
              tint={iconTint(focused)}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="expediente"
        options={{
          href: "/expediente",
          tabBarIcon: ({ focused }: { focused: boolean }) => (
            <TabIcon
              source={require("./icons/libro-alt.png")}
              focused={focused}
              tint={iconTint(focused)}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="finanzas"
        options={{
          href: "/finanzas",
          tabBarIcon: ({ focused }: { focused: boolean }) => (
            <TabIcon
              source={require("./icons/usd-circulo.png")}
              focused={focused}
              tint={iconTint(focused)}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="calendario"
        options={{
          href: "/calendario",
          tabBarIcon: ({ focused }: { focused: boolean }) => (
            <TabIcon
              source={require("./icons/consultar-calendario.png")}
              focused={focused}
              tint={iconTint(focused)}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabIcon: {
    width: 24,
    height: 24,
  },
});
