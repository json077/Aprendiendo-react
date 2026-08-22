import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useContext, useEffect } from "react";
import { Platform, View } from "react-native";

if (Platform.OS !== "web") {
  require("react-native-gesture-handler");
}
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppointmentProvider } from "../context/AppointmentContext";
import { ThemeContext, ThemeProvider } from "../context/ThemeContext";
import {
  useFonts,
  Inter_400Regular,
  Inter_600SemiBold,
  Inter_700Bold,
} from "@expo-google-fonts/inter";
import {
  Poppins_400Regular,
  Poppins_700Bold,
} from "@expo-google-fonts/poppins";
import {
  Roboto_400Regular,
  Roboto_700Bold,
} from "@expo-google-fonts/roboto";
import { Montserrat_700Bold } from "@expo-google-fonts/montserrat";

if (Platform.OS !== "web") {
  SplashScreen.preventAutoHideAsync().catch(() => {});
}

function AppNavigation() {
  const { colors } = useContext(ThemeContext);

  return (
    <AppointmentProvider>
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: colors.background },
          headerStyle: { backgroundColor: colors.card },
          headerTintColor: colors.primary,
          headerTitleStyle: { color: colors.text },
          headerShadowVisible: false,
          animation: Platform.OS === "web" ? "fade" : "default",
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="create" options={{ title: "Crear Cita" }} />
        <Stack.Screen name="procedures" options={{ title: "Procedimientos" }} />
        <Stack.Screen name="perfil" options={{ headerShown: false }} />
        <Stack.Screen name="patientDetail" options={{ title: "Expediente" }} />
        <Stack.Screen name="odontograma3d" options={{ headerShown: false }} />
      </Stack>
    </AppointmentProvider>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    "Inter-Regular": Inter_400Regular,
    "Inter-SemiBold": Inter_600SemiBold,
    "Inter-Bold": Inter_700Bold,
    "Poppins-Regular": Poppins_400Regular,
    "Poppins-Bold": Poppins_700Bold,
    "Roboto-Regular": Roboto_400Regular,
    "Roboto-Bold": Roboto_700Bold,
    "Montserrat-Bold": Montserrat_700Bold,
  });

  useEffect(() => {
    if (Platform.OS === "web") return;
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  const RootWrapper = Platform.OS === "web" ? View : GestureHandlerRootView;

  return (
    <RootWrapper style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AppNavigation />
        </ThemeProvider>
      </SafeAreaProvider>
    </RootWrapper>
  );
}
