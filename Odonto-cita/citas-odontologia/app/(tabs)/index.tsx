import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useContext, useEffect, useMemo, useState } from "react";
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Calendar } from "react-native-calendars";
import Animated, {
  FadeInDown,
  FadeOutUp,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
  runOnJS,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AppLink from "../../components/AppLink";
import AppPressable from "../../components/AppPressable";
import {
  AppointmentContext,
  fontPresets,
} from "../../context/AppointmentContext";
import { ThemeContext } from "../../context/ThemeContext";
import { useClientReady } from "../../hooks/useClientReady";

type Appointment = {
  id: string;
  name: string;
  phone: string;
  procedure: string;
  date: string;
  time: string;
  payment: number;
  paid: boolean;
  reminder?: string;
  gender?: string;
  avatar?: string;
};

type GroupedAppointments = {
  day: string;
  appointments: Appointment[];
};

export default function Home() {
  const { width } = useWindowDimensions();
  const drawerWidth = width * 0.5;
  const router = useRouter();
  const isClientReady = useClientReady();
  const {
    success,
    filter: filterParam,
    menu,
  } = useLocalSearchParams<{
    success?: string;
    filter?: string;
    menu?: string;
  }>();
  const insets = useSafeAreaInsets();

  const [showToast, setShowToast] = useState(false);
  const [filterWeb, setFilterWeb] = useState<"week" | "all">(
    filterParam === "all" ? "all" : "week",
  );
  const [isOpenWeb, setIsOpenWeb] = useState(menu === "open");
  const [isOpenNative, setIsOpenNative] = useState(false);
  const [isDrawerMounted, setIsDrawerMounted] = useState(Platform.OS === "web" ? menu === "open" : false);

  const filter =
    Platform.OS === "web" ? filterWeb : filterParam === "all" ? "all" : "week";
  const isOpen = Platform.OS === "web" ? isOpenWeb : isOpenNative;

  const setFilter = (next: "week" | "all") => {
    if (Platform.OS === "web") {
      setFilterWeb(next);
      return;
    }
    router.setParams({ filter: next, menu: undefined });
  };
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);
  const [showFontModal, setShowFontModal] = useState(false);
  const translateX = useSharedValue(-drawerWidth);
  const themeToggleScale = useSharedValue(1);

  // Modal
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] =
    useState<Appointment | null>(null);
  const [showCalendar, setShowCalendar] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [newDate, setNewDate] = useState("");
  const [newTime, setNewTime] = useState("");

  const normalizeTimeTo12Hour = (rawTime: string) => {
    if (!rawTime) return "";
    if (rawTime.includes("AM") || rawTime.includes("PM")) return rawTime;

    const [hoursStr, minutesStr = "00"] = rawTime.split(":");
    const hours = Number(hoursStr);
    const minutes = Number(minutesStr);

    if (Number.isNaN(hours) || Number.isNaN(minutes)) {
      return rawTime;
    }

    const period = hours >= 12 ? "PM" : "AM";
    const hour12 = hours % 12 === 0 ? 12 : hours % 12;
    return `${hour12}:${minutes.toString().padStart(2, "0")} ${period}`;
  };

  const generateTimes = () => {
    const times: string[] = [];

    [8, 9, 10, 11, 14, 15, 16, 17, 18].forEach((hour24) => {
      const period = hour24 >= 12 ? "PM" : "AM";
      const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
      times.push(`${hour12}:00 ${period}`);
      times.push(`${hour12}:30 ${period}`);
    });

    return times;
  };

  const context = useContext(AppointmentContext);
  const { colors, toggleTheme, theme } = useContext(ThemeContext);
  const isDark = theme === "dark";
  const {
    appointments = [],
    deleteAppointment,
    updateAppointment,
    selectedFontPreset = "poppins-inter",
    selectedFontConfig = fontPresets[0],
    setFontPreset = () => {},
  } = context || {};

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          flex: 1,
          backgroundColor: "transparent",
        },

        body: {
          paddingHorizontal: 16,
        },

        header: {
          borderBottomLeftRadius: 30,
          borderBottomRightRadius: 30,
          paddingBottom: 25,
          marginBottom: 15,
          marginHorizontal: 0,
        },

        headerContent: {
          alignItems: "center",
        },

        toothIcon: {
          backgroundColor: "#f2f2f233",
          padding: 10,
          borderRadius: 50,
          marginBottom: 10,
        },

        toothEmoji: {
          fontSize: 30,
        },

        title: {
          fontSize: 22,
          fontWeight: "700",
          color: "#fff",
        },

        subtitle: {
          color: "#e0e7ff",
          fontSize: 14,
        },

        buttonContainer: {
          marginBottom: 10,
        },

        primaryButton: {
          backgroundColor: "#2F80ED",
          paddingVertical: 14,
          paddingHorizontal: 16,
          borderRadius: 14,
          alignItems: "center",
          width: "100%",
        },

        primaryButtonText: {
          color: "#fff",
          fontWeight: "600",
        },

        filterContainer: {
          flexDirection: "row",
          gap: 10,
          marginVertical: 10,
        },

        filterButton: {
          flex: 1,
          backgroundColor: "#F1F5F9",
          paddingVertical: 8,
          paddingHorizontal: 12,
          borderRadius: 20,
          alignItems: "center",
        },

        activeFilter: {
          backgroundColor: "#2F80ED",
        },

        filterText: {
          color: "#64748B",
          fontWeight: "600",
          fontSize: 13,
        },

        activeFilterText: {
          color: "#fff",
        },

        sectionTitle: {
          fontSize: 17,
          fontWeight: "700",
          marginTop: 6,
          marginBottom: 8,
          color: "#1E293B",
        },

        card: {
          backgroundColor: "#fff",
          marginBottom: 12,
          paddingVertical: 14,
          paddingLeft: 16,
          paddingRight: 76,
          borderRadius: 18,
          shadowColor: "#000",
          shadowOpacity: 0.1,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 4 },
          elevation: 5,
          position: "relative",
        },

        name: {
          color: "#1E293B",
          fontSize: 16,
          fontWeight: "700",
        },

        cardSub: {
          fontSize: 14,
          color: "#64748B",
          marginTop: 4,
          lineHeight: 18,
        },

        cardMeta: {
          fontSize: 13,
          color: "#64748B",
          marginTop: 6,
        },

        cardActions: {
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginTop: 10,
        },

        delete: {
          position: "absolute",
          right: 12,
          top: 14,
          zIndex: 10,
          padding: 6,
        },

        rescheduleButton: {
          position: "absolute",
          right: 48,
          top: 14,
          zIndex: 10,
          padding: 6,
        },

        rescheduleText: {
          color: "#fff",
          fontSize: 12,
          fontWeight: "600",
        },

        day: {
          marginTop: 14,
          marginBottom: 6,
          fontSize: 16,
          fontWeight: "700",
          color: "#1E293B",
        },

        emptyContainer: {
          alignItems: "center",
          marginTop: 40,
        },

        image: {
          width: 120,
          height: 120,
          marginBottom: 10,
        },

        empty: {
          fontSize: 18,
          fontWeight: "600",
          color: "#1E293B",
        },

        emptySub: {
          color: "#64748B",
        },

        toast: {
          position: "absolute",
          top: 15,
          left: 16,
          right: 16,
          backgroundColor: "#fff",
          borderRadius: 14,
          paddingVertical: 10,
          paddingHorizontal: 14,
          flexDirection: "row",
          alignItems: "center",
          zIndex: 999,
          shadowColor: "#000",
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 6,
        },

        toastIcon: {
          width: 24,
          height: 24,
          borderRadius: 12,
          backgroundColor: "#22C55E",
          justifyContent: "center",
          alignItems: "center",
          marginRight: 10,
        },

        toastCheck: {
          color: "#fff",
          fontWeight: "bold",
          fontSize: 14,
        },

        toastText: {
          fontSize: 14,
          fontWeight: "600",
          color: "#1E293B",
        },

        emptyText: {
          fontSize: 16,
          color: "#64748B",
        },

        drawer: {
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: "50%",
          backgroundColor: "#F5F7FB",
          zIndex: 20,
          elevation: 10,
          borderTopRightRadius: 25,
          borderBottomRightRadius: 25,
          overflow: "hidden",
        },

        drawerHeader: {
          paddingTop: 60,
          paddingBottom: 25,
          alignItems: "center",
          borderBottomLeftRadius: 25,
          borderBottomRightRadius: 25,
        },

        avatar: {
          width: 70,
          height: 70,
          borderRadius: 35,
          backgroundColor: "rgba(255,255,255,0.3)",
          justifyContent: "center",
          alignItems: "center",
          marginBottom: 10,
        },

        drawerName: {
          color: "#fff",
          fontSize: 18,
          fontWeight: "bold",
        },

        drawerSub: {
          color: "#E0E0E0",
          fontSize: 13,
        },

        drawerContent: {
          padding: 15,
        },

        drawerItem: {
          flexDirection: "row",
          alignItems: "center",
          paddingVertical: 14,
          paddingHorizontal: 10,
          borderRadius: 12,
          marginBottom: 8,
        },

        activeItem: {
          backgroundColor: "#E6ECFF",
        },

        drawerText: {
          fontSize: 15,
          marginLeft: 10,
        },

        icon: {
          fontSize: 18,
        },

        drawerArrow: {
          color: "#1E293B",
          fontSize: 20,
          fontWeight: "bold",
          marginLeft: "auto",
          marginRight: 10,
        },

        overlay: {
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: "rgba(0,0,0,0.25)",
        },

        miniMenu: {
          backgroundColor: "#fff",
          borderRadius: 12,
          borderWidth: 1,
          padding: 15,
          marginBottom: 15,
          shadowColor: "#000",
          shadowOpacity: 0.1,
          shadowRadius: 4,
          elevation: 3,
        },

        miniMenuTitle: {
          fontSize: 16,
          fontWeight: "700",
          color: "#1E293B",
          marginBottom: 10,
        },

        miniMenuItem: {
          flexDirection: "row",
          alignItems: "center",
          paddingVertical: 8,
        },

        miniMenuText: {
          color: "#1E293B",
          fontSize: 13,
          fontWeight: "600",
        },

        fontModalSheetWrap: {
          width: "100%",
          zIndex: 2,
        },

        fontModalContainer: {
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: 8,
          width: "100%",
        },

        fontModalHandle: {
          width: 40,
          height: 4,
          borderRadius: 2,
          backgroundColor: "#CBD5E1",
          alignSelf: "center",
          marginBottom: 14,
        },

        fontModalList: {
          maxHeight: 340,
        },

        fontModalTitle: {
          fontSize: 20,
          marginBottom: 12,
          textAlign: "center",
        },

        fontOption: {
          borderRadius: 12,
          borderWidth: 1,
          padding: 15,
          marginBottom: 10,
        },

        fontOptionTitle: {
          fontSize: 16,
          marginBottom: 4,
        },

        fontOptionSub: {
          fontSize: 13,
        },

        fontModalClose: {
          marginTop: 6,
          backgroundColor: "#2F80ED",
          borderRadius: 12,
          padding: 15,
          alignItems: "center",
        },

        fontModalCloseText: {
          color: "#fff",
          fontSize: 15,
          fontWeight: "700",
        },

        // Estilos del modal de reprogramación
        modalOverlay: {
          flex: 1,
          backgroundColor: "rgba(0, 0, 0, 0.5)",
          justifyContent: "flex-end",
        },

        modalBackdrop: {
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: "rgba(0, 0, 0, 0.5)",
          zIndex: 1,
        },

        modalContainer: {
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          zIndex: 2,
        },

        modalContent: {
          backgroundColor: "#fff",
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
          padding: 20,
          width: "90%",
          maxWidth: 400,
          borderRadius: 20,
          elevation: 0,
          shadowOpacity: 0,
          shadowRadius: 0,
        },

        modalHeaderRow: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 8,
        },

        modalCloseButton: {
          width: 36,
          height: 36,
          borderRadius: 18,
          alignItems: "center",
          justifyContent: "center",
        },

        modalCloseText: {
          fontSize: 18,
          fontWeight: "800",
        },

        modalTitle: {
          fontSize: 20,
          fontWeight: "bold",
          color: "#1E293B",
          marginBottom: 0,
          textAlign: "center",
        },

        modalSummaryCard: {
          borderRadius: 14,
          padding: 10,
          marginBottom: 12,
          borderWidth: 1,
          borderColor: "#E2E8F0",
          shadowOpacity: 0,
          shadowRadius: 0,
          elevation: 0,
        },

        modalSummaryName: {
          fontSize: 15,
          fontWeight: "800",
          marginBottom: 1,
        },

        modalSummarySub: {
          fontSize: 12,
          fontWeight: "600",
          opacity: 0.9,
        },

        modalSummaryMeta: {
          fontSize: 11,
          opacity: 0.75,
          marginTop: 4,
        },

        resetButton: {
          alignSelf: "flex-start",
          marginTop: 8,
          paddingVertical: 5,
          paddingHorizontal: 8,
          borderRadius: 10,
          backgroundColor: "#EEF4FF",
        },

        resetButtonText: {
          fontSize: 11,
          fontWeight: "700",
        },

        modalField: {
          marginBottom: 15,
        },

        modalLabel: {
          fontSize: 16,
          fontWeight: "600",
          color: "#64748B",
          marginBottom: 8,
        },

        dateButton: {
          backgroundColor: "#F4F7FE",
          padding: 15,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: "#E0E7FF",
        },

        dateButtonText: {
          fontSize: 16,
          color: "#1E293B",
        },

        modalButtons: {
          flexDirection: "row",
          justifyContent: "space-between",
          marginTop: 20,
        },

        cancelButton: {
          backgroundColor: "#FEE2E2",
          padding: 15,
          borderRadius: 10,
          flex: 1,
          marginRight: 10,
        },

        cancelButtonText: {
          fontSize: 16,
          fontWeight: "600",
          color: "#DC2626",
          textAlign: "center",
        },

        saveButton: {
          backgroundColor: "#22C55E",
          padding: 15,
          borderRadius: 10,
          flex: 1,
        },

        saveButtonText: {
          fontSize: 16,
          fontWeight: "600",
          color: "#fff",
          textAlign: "center",
        },

        headerWrapper: {
          position: "relative",
          marginBottom: 15,
        },

        menuButton: {
          alignSelf: "flex-start",
          marginLeft: 16,
          marginBottom: 4,
          paddingVertical: 4,
          paddingHorizontal: 4,
        },

        menuButtonWeb: {
          position: "absolute",
          left: 16,
          zIndex: 10,
          marginLeft: 0,
          marginBottom: 0,
        },

        menuButtonSpacer: {
          height: 36,
        },

        menuIcon: {
          fontSize: 26,
          color: "#fff",
          fontWeight: "700",
        },

        pickerContainer: {
          backgroundColor: "#F4F7FE",
          borderRadius: 10,
          padding: 15,
          borderWidth: 1,
          borderColor: "#E0E7FF",
        },

        timeList: {
          maxHeight: 200,
        },

        timeListContent: {
          paddingVertical: 6,
          flexDirection: "row",
          flexWrap: "wrap",
        },

        timeChip: {
          backgroundColor: "#E0E7FF",
          borderRadius: 20,
          paddingHorizontal: 12,
          paddingVertical: 6,
          marginRight: 8,
          marginBottom: 8,
        },

        timeChipActive: {
          backgroundColor: "#2F80ED",
        },

        timeChipText: {
          fontSize: 13,
          fontWeight: "600",
          color: "#1E293B",
        },

        timeChipTextActive: {
          color: "#fff",
        },

        modalHint: {
          fontSize: 12,
          opacity: 0.75,
          marginTop: -4,
          marginBottom: 10,
          textAlign: "center",
        },
      }),
    [],
  );

  useEffect(() => {
    if (success === "true") {
      setShowToast(true);
      const timer = setTimeout(() => setShowToast(false), 2200);
      return () => clearTimeout(timer);
    }
  }, [success]);

  const handleReschedule = (appointment: Appointment) => {
    setSelectedAppointment(appointment);
    setNewDate(appointment.date);
    setNewTime(normalizeTimeTo12Hour(appointment.time));
    setShowCalendar(false);
    setShowTimePicker(false);
    setShowRescheduleModal(true);
  };

  const canSaveReschedule = Boolean(selectedAppointment && newDate && newTime);

  const handleSaveReschedule = () => {
    if (selectedAppointment && newDate && newTime) {
      updateAppointment(selectedAppointment.id, {
        ...selectedAppointment,
        date: newDate,
        time: newTime,
      });

      setShowRescheduleModal(false);
      setSelectedAppointment(null);
      setShowCalendar(false);
      setShowTimePicker(false);
      setNewDate("");
      setNewTime("");
    }
  };

  const openDrawer = () => {
    console.log("[DEBUG] openDrawer called, Platform.OS =", Platform.OS);
    if (Platform.OS === "web") {
      setIsOpenWeb(true);
    } else {
      setIsOpenNative(true);
    }
  };

  const closeDrawer = () => {
    console.log("[DEBUG] closeDrawer called, Platform.OS =", Platform.OS);
    if (Platform.OS === "web") {
      setIsOpenWeb(false);
    } else {
      setIsOpenNative(false);
    }
    setShowSettingsMenu(false);
  };

  useEffect(() => {
    console.log("[DEBUG] useEffect running, isOpen =", isOpen, "drawerWidth =", drawerWidth, "isDrawerMounted =", isDrawerMounted);
    if (isOpen) {
      setIsDrawerMounted(true);
      translateX.value = withTiming(0, { duration: 250 });
    } else {
      translateX.value = withTiming(-drawerWidth, { duration: 250 }, (finished) => {
        if (finished) {
          runOnJS(setIsDrawerMounted)(false);
        }
      });
    }
  }, [isOpen, translateX, drawerWidth]);

  const drawerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const themeToggleAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: themeToggleScale.value }],
  }));

  const sortedAppointments = useMemo(() => {
    if (!Array.isArray(appointments)) return [];

    if (filter === "all") {
      return [...appointments].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
      );
    }

    const today = new Date();
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 0 ? -6 : 1);

    const firstDay = new Date(today);
    firstDay.setDate(diff);
    firstDay.setHours(0, 0, 0, 0);

    const lastDay = new Date(firstDay);
    lastDay.setDate(firstDay.getDate() + 6);
    lastDay.setHours(23, 59, 59, 999);

    const weekAppointments = appointments.filter((item: Appointment) => {
      const itemDate = new Date(item.date + "T00:00:00");
      return itemDate >= firstDay && itemDate <= lastDay;
    });

    const grouped: Record<string, Appointment[]> = {
      lunes: [],
      martes: [],
      miércoles: [],
      jueves: [],
      viernes: [],
      sábado: [],
      domingo: [],
    };

    weekAppointments.forEach((apt: Appointment) => {
      const itemDate = new Date(apt.date + "T00:00:00");
      const dayName = itemDate
        .toLocaleDateString("es-ES", { weekday: "long" })
        .toLowerCase();

      if (grouped[dayName]) {
        grouped[dayName].push(apt);
      }
    });

    return Object.entries(grouped)
      .filter(([_, arr]) => arr.length > 0)
      .map(([day, arr]) => ({
        day: day.charAt(0).toUpperCase() + day.slice(1),
        appointments: arr.sort(
          (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
        ),
      }));
  }, [appointments, filter]);

  const drawerPanel = (
    <>
      <LinearGradient
        colors={["#2F80ED", "#56CCF2"]}
        style={styles.drawerHeader}
      >
        <AppLink
          href="/perfil"
          style={{ alignItems: "center" }}
          onPress={closeDrawer}
        >
          <View style={styles.avatar}>
            <Text style={{ fontSize: 28 }}>🦷</Text>
          </View>

          <Text
            style={[
              styles.drawerName,
              { fontFamily: selectedFontConfig.titleFont },
            ]}
          >
            Dr. Morales
          </Text>
          <Text
            style={[
              styles.drawerSub,
              { fontFamily: selectedFontConfig.bodyFont },
            ]}
          >
            Perfil
          </Text>
        </AppLink>
      </LinearGradient>

      <View style={styles.drawerContent}>
        <AppPressable
          style={[
            styles.drawerItem,
            styles.activeItem,
            isDark && { backgroundColor: "rgba(29, 78, 216, 0.22)" },
          ]}
        >
          <Text style={styles.icon}>🏠</Text>
          <Text
            style={[
              styles.drawerText,
              { fontFamily: selectedFontConfig.bodyFont, color: colors.text },
            ]}
          >
            Inicio
          </Text>
        </AppPressable>

        <AppLink
          href="/procedures"
          style={styles.drawerItem}
          onPress={closeDrawer}
        >
          <Text style={styles.icon}>📋</Text>
          <Text
            style={[
              styles.drawerText,
              { fontFamily: selectedFontConfig.bodyFont, color: colors.text },
            ]}
          >
            Procedimientos
          </Text>
        </AppLink>

        <AppPressable
          style={styles.drawerItem}
          onPress={() => setShowSettingsMenu((prev) => !prev)}
        >
          <Text style={styles.icon}>⚙️</Text>
          <Text
            style={[
              styles.drawerText,
              { fontFamily: selectedFontConfig.bodyFont, color: colors.text },
            ]}
          >
            Configuración
          </Text>
          <Text
            style={[
              styles.drawerArrow,
              { fontFamily: selectedFontConfig.bodyFont, color: colors.text },
            ]}
          >
            {showSettingsMenu ? "▴" : "▾"}
          </Text>
        </AppPressable>
        {showSettingsMenu && (
          <Animated.View
            entering={FadeInDown.duration(180)}
            style={[
              styles.miniMenu,
              {
                backgroundColor: isDark ? "#0F172A" : "#fff",
                borderColor: isDark ? "#334155" : "transparent",
              },
            ]}
          >
            <AppPressable
              style={styles.miniMenuItem}
              onPress={() => {
                setShowSettingsMenu(false);
                closeDrawer();
                setShowFontModal(true);
              }}
            >
              <Text
                style={[
                  styles.miniMenuText,
                  {
                    fontFamily: selectedFontConfig.bodyFont,
                    color: colors.text,
                  },
                ]}
              >
                Fuente
              </Text>
            </AppPressable>
            <AppPressable
              style={[
                styles.miniMenuItem,
                isDark && {
                  backgroundColor: "rgba(29, 78, 216, 0.18)",
                  borderRadius: 8,
                  paddingHorizontal: 8,
                },
              ]}
              onPress={() => {
                themeToggleScale.value = withSequence(
                  withTiming(0.92, { duration: 110 }),
                  withTiming(1, { duration: 150 }),
                );
                toggleTheme();
              }}
            >
              <Animated.View style={themeToggleAnimatedStyle}>
                <Text
                  style={[
                    styles.miniMenuText,
                    {
                      fontFamily: selectedFontConfig.bodyFont,
                      color: colors.text,
                    },
                  ]}
                >
                  {theme === "dark" ? "Modo Claro" : "Modo Oscuro"}
                </Text>
              </Animated.View>
            </AppPressable>
            <AppLink
              href="/perfil"
              style={styles.miniMenuItem}
              onPress={() => {
                setShowSettingsMenu(false);
                closeDrawer();
              }}
            >
              <Text
                style={[
                  styles.miniMenuText,
                  {
                    fontFamily: selectedFontConfig.bodyFont,
                    color: colors.text,
                  },
                ]}
              >
                App info
              </Text>
            </AppLink>
          </Animated.View>
        )}

        <AppPressable style={styles.drawerItem}>
          <Text style={styles.icon}>🚪</Text>
          <Text
            style={[
              styles.drawerText,
              { fontFamily: selectedFontConfig.bodyFont, color: colors.text },
            ]}
          >
            Cerrar sesión
          </Text>
        </AppPressable>
      </View>
    </>
  );

  return (
    <>
      {/* TOAST */}
      {showToast && (
        <Animated.View
          entering={FadeInDown.duration(400)}
          exiting={FadeOutUp.duration(400)}
          style={styles.toast}
        >
          <View style={styles.toastIcon}>
            <Text style={styles.toastCheck}>✓</Text>
          </View>
          <Text
            style={[
              styles.toastText,
              { fontFamily: selectedFontConfig.bodyFont },
            ]}
          >
            Cita creada
          </Text>
        </Animated.View>
      )}

      <View
        style={{
          flex: 1,
          backgroundColor: isDark ? colors.background : "#FFFFFF",
        }}
      >
        <View style={styles.container} key={isClientReady ? "ready" : "ssr"}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ flexGrow: 1 }}
          >
            {/* HEADER */}
            <View style={styles.headerWrapper}>
              <LinearGradient
                colors={["#2F80ED", "#56CCF2"]}
                style={[
                  styles.header,
                  {
                    paddingTop: insets.top + 8,
                    marginBottom: 0,
                  },
                ]}
              >
                {Platform.OS !== "web" && (
                  <AppPressable
                    onPress={openDrawer}
                    style={styles.menuButton}
                    accessibilityLabel="Abrir menú"
                  >
                    <Text style={styles.menuIcon}>≡</Text>
                  </AppPressable>
                )}
                {Platform.OS === "web" && (
                  <View style={styles.menuButtonSpacer} />
                )}
                <View style={styles.headerContent}>
                  <View style={styles.toothIcon}>
                    <Text style={styles.toothEmoji}>🦷</Text>
                  </View>

                  <Text
                    style={[
                      styles.title,
                      { fontFamily: selectedFontConfig.titleFont },
                    ]}
                  >
                    Citas Odontológicas
                  </Text>
                  <Text
                    style={[
                      styles.subtitle,
                      {
                        color: "#e0e7ff",
                        fontFamily: selectedFontConfig.bodyFont,
                      },
                    ]}
                  >
                    Gestiona tus pacientes
                  </Text>
                </View>
              </LinearGradient>
              {Platform.OS === "web" && (
                <AppPressable
                  onPress={openDrawer}
                  style={[
                    styles.menuButton,
                    styles.menuButtonWeb,
                    { top: insets.top + 8 },
                  ]}
                  accessibilityLabel="Abrir menú"
                >
                  <Text style={styles.menuIcon}>≡</Text>
                </AppPressable>
              )}
            </View>

            <View style={styles.body}>
              {/* BOTÓN */}
              <View style={styles.buttonContainer}>
                <AppLink
                  href="/create"
                  style={[
                    styles.primaryButton,
                    isDark && { backgroundColor: "#1D4ED8" },
                  ]}
                >
                  <Text
                    style={[
                      styles.primaryButtonText,
                      { fontFamily: selectedFontConfig.bodyFont },
                    ]}
                  >
                    + Crear Cita
                  </Text>
                </AppLink>
              </View>

              {/* FILTRO */}
              <View style={styles.filterContainer}>
                <AppPressable
                  onPress={() => setFilter("all")}
                  style={[
                    styles.filterButton,
                    !isDark && filter === "all" && styles.activeFilter,
                    isDark &&
                      filter === "all" && { backgroundColor: "#1E293B" },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterText,
                      { fontFamily: selectedFontConfig.bodyFont },
                      !isDark && filter === "all" && styles.activeFilterText,
                      isDark && { color: "#9CA3AF" },
                      isDark && filter === "all" && { color: "#fff" },
                    ]}
                  >
                    Todas
                  </Text>
                </AppPressable>

                <AppPressable
                  onPress={() => setFilter("week")}
                  style={[
                    styles.filterButton,
                    !isDark && filter === "week" && styles.activeFilter,
                    isDark &&
                      filter === "week" && { backgroundColor: "#1E293B" },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterText,
                      { fontFamily: selectedFontConfig.bodyFont },
                      !isDark && filter === "week" && styles.activeFilterText,
                      isDark && { color: "#9CA3AF" },
                      isDark && filter === "week" && { color: "#fff" },
                    ]}
                  >
                    Semana
                  </Text>
                </AppPressable>
              </View>

              <Text
                style={[
                  styles.sectionTitle,
                  {
                    fontFamily: selectedFontConfig.titleFont,
                    color: colors.text,
                  },
                ]}
              >
                Próximas citas
              </Text>

              {/* LISTA */}
              {!sortedAppointments.length ? (
                <View style={styles.emptyContainer}>
                  <Image
                    source={{
                      uri: "https://cdn-icons-png.flaticon.com/512/2966/2966489.png",
                    }}
                    style={styles.image}
                  />
                  <Text
                    style={[
                      styles.empty,
                      {
                        color: isDark ? "#E5E7EB" : "#1E293B",
                        fontFamily: selectedFontConfig.bodyFont,
                      },
                    ]}
                  >
                    No hay citas
                  </Text>
                  <Text
                    style={[
                      styles.emptySub,
                      {
                        color: isDark ? "#9CA3AF" : "#64748B",
                        fontFamily: selectedFontConfig.bodyFont,
                      },
                    ]}
                  >
                    Agrega tu primera cita
                  </Text>
                </View>
              ) : filter === "all" ? (
                (sortedAppointments as Appointment[]).map((item, index) => (
                  <Animated.View
                    key={item.id}
                    entering={FadeInDown.duration(200).delay(index * 30)}
                    style={[
                      styles.card,
                      isDark
                        ? {
                            backgroundColor: "rgba(30, 41, 59, 0.9)",
                            borderWidth: 1,
                            borderColor: "rgba(255,255,255,0.05)",
                            shadowOpacity: 0,
                            elevation: 0,
                          }
                        : { backgroundColor: "#FFFFFF" },
                    ]}
                  >
                    <AppPressable
                      style={styles.delete}
                      onPress={() => deleteAppointment(item.id)}
                    >
                      <Image
                        source={require("./icons/basura.png")}
                        style={{
                          width: 22,
                          height: 22,
                          tintColor: isDark ? "#FFFFFF" : undefined,
                        }}
                      />
                    </AppPressable>

                    <AppPressable
                      style={styles.rescheduleButton}
                      onPress={() => handleReschedule(item)}
                    >
                      <Image
                        source={require("./icons/reprogramacion.png")}
                        style={{
                          width: 20,
                          height: 20,
                          tintColor: isDark ? "#FFFFFF" : undefined,
                        }}
                      />
                    </AppPressable>

                    <Text
                      style={[
                        styles.name,
                        {
                          color: colors.text,
                          fontFamily: selectedFontConfig.titleFont,
                        },
                      ]}
                    >
                      {item.name}
                    </Text>
                    <Text
                      style={[
                        styles.cardSub,
                        {
                          color: isDark ? "#9CA3AF" : "#64748B",
                          fontFamily: selectedFontConfig.bodyFont,
                        },
                      ]}
                    >
                      {item.procedure}
                    </Text>
                    {item.gender && (
                      <Text
                        style={[
                          styles.cardMeta,
                          {
                            color: isDark ? "#9CA3AF" : "#64748B",
                            fontFamily: selectedFontConfig.bodyFont,
                          },
                        ]}
                      >
                        {item.gender === "femenino" ? "👩" : "👨"}{" "}
                        {item.gender === "femenino" ? "Femenino" : "Masculino"}
                      </Text>
                    )}
                    <Text
                      style={[
                        styles.cardMeta,
                        {
                          color: isDark ? "#9CA3AF" : "#64748B",
                          fontFamily: selectedFontConfig.bodyFont,
                        },
                      ]}
                    >
                      {item.date} - {item.time}
                    </Text>
                    {item.reminder && (
                      <Text
                        style={[
                          styles.cardMeta,
                          {
                            color: isDark ? "#9CA3AF" : "#64748B",
                            fontFamily: selectedFontConfig.bodyFont,
                          },
                        ]}
                      >
                        Recordatorio: {item.reminder}
                      </Text>
                    )}
                  </Animated.View>
                ))
              ) : (
                (sortedAppointments as GroupedAppointments[]).map((group) => (
                  <View key={group.day}>
                    <Text
                      style={[
                        styles.day,
                        {
                          color: colors.text,
                          fontFamily: selectedFontConfig.titleFont,
                        },
                      ]}
                    >
                      {group.day}
                    </Text>

                    {group.appointments.map((item, index) => (
                      <Animated.View
                        key={item.id}
                        entering={FadeInDown.duration(200).delay(index * 30)}
                        style={[
                          styles.card,
                          isDark
                            ? {
                                backgroundColor: "rgba(30, 41, 59, 0.9)",
                                borderWidth: 1,
                                borderColor: "rgba(255,255,255,0.05)",
                                shadowOpacity: 0,
                                elevation: 0,
                              }
                            : { backgroundColor: "#FFFFFF" },
                        ]}
                      >
                        <AppPressable
                          style={styles.delete}
                          onPress={() => deleteAppointment(item.id)}
                        >
                          <Image
                            source={require("./icons/basura.png")}
                            style={{
                              width: 22,
                              height: 22,
                              tintColor: isDark ? "#FFFFFF" : undefined,
                            }}
                          />
                        </AppPressable>

                        <AppPressable
                          style={styles.rescheduleButton}
                          onPress={() => handleReschedule(item)}
                        >
                          <Image
                            source={require("./icons/reprogramacion.png")}
                            style={{
                              width: 20,
                              height: 20,
                              tintColor: isDark ? "#FFFFFF" : undefined,
                            }}
                          />
                        </AppPressable>

                        <Text
                          style={[
                            styles.name,
                            {
                              color: colors.text,
                              fontFamily: selectedFontConfig.titleFont,
                            },
                          ]}
                        >
                          {item.name}
                        </Text>
                        <Text
                          style={[
                            styles.cardSub,
                            {
                              color: isDark ? "#9CA3AF" : "#64748B",
                              fontFamily: selectedFontConfig.bodyFont,
                            },
                          ]}
                        >
                          {item.procedure}
                        </Text>
                        {item.gender && (
                          <Text
                            style={[
                              styles.cardMeta,
                              {
                                color: isDark ? "#9CA3AF" : "#64748B",
                                fontFamily: selectedFontConfig.bodyFont,
                              },
                            ]}
                          >
                            {item.gender === "femenino" ? "👩" : "👨"}{" "}
                            {item.gender === "femenino"
                              ? "Femenino"
                              : "Masculino"}
                          </Text>
                        )}
                        <Text
                          style={[
                            styles.cardMeta,
                            {
                              color: isDark ? "#9CA3AF" : "#64748B",
                              fontFamily: selectedFontConfig.bodyFont,
                            },
                          ]}
                        >
                          {item.date} - {item.time}
                        </Text>
                        {item.reminder && (
                          <Text
                            style={[
                              styles.cardMeta,
                              {
                                color: isDark ? "#9CA3AF" : "#64748B",
                                fontFamily: selectedFontConfig.bodyFont,
                              },
                            ]}
                          >
                            Recordatorio: {item.reminder}
                          </Text>
                        )}
                      </Animated.View>
                    ))}
                  </View>
                ))
              )}
            </View>
          </ScrollView>
        </View>
      </View>

      {isDrawerMounted && (
        <>
          {isOpen && (
            <AppPressable
              style={styles.overlay}
              onPress={closeDrawer}
              accessibilityLabel="Cerrar menú"
            />
          )}

          <Animated.View
            pointerEvents={isOpen ? "auto" : "none"}
            style={[
              styles.drawer,
              { backgroundColor: colors.background },
              drawerStyle,
            ]}
          >
            {drawerPanel}
          </Animated.View>
        </>
      )}

      <Modal
        visible={showFontModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowFontModal(false)}
      >
        <View
          style={[
            styles.modalOverlay,
            { paddingBottom: Math.max(insets.bottom, 14) },
          ]}
        >
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setShowFontModal(false)}
            accessibilityLabel="Cerrar"
          />
          <View style={styles.fontModalSheetWrap}>
            <Animated.View
              entering={FadeInDown.duration(250)}
              style={[
                styles.fontModalContainer,
                {
                  backgroundColor: isDark ? colors.card : "#FFFFFF",
                },
              ]}
            >
              <View style={styles.fontModalHandle} />
              <Text
                style={[
                  styles.fontModalTitle,
                  {
                    fontFamily: selectedFontConfig.titleFont,
                    color: colors.text,
                  },
                ]}
              >
                Seleccionar fuente
              </Text>
              <ScrollView
                style={styles.fontModalList}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {fontPresets.map((preset) => {
                  const isActive = preset.key === selectedFontPreset;
                  return (
                    <AppPressable
                      key={preset.key}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isActive }}
                      accessibilityLabel={`Fuente ${preset.title}`}
                      style={[
                        styles.fontOption,
                        {
                          backgroundColor: isDark
                            ? "rgba(255,255,255,0.06)"
                            : "#F8FAFC",
                          borderColor: isDark
                            ? "rgba(255,255,255,0.12)"
                            : "#E2E8F0",
                        },
                        isActive && {
                          borderColor: colors.primary,
                          backgroundColor: isDark
                            ? "rgba(29, 78, 216, 0.22)"
                            : "#EEF4FF",
                        },
                      ]}
                      onPress={() => setFontPreset(preset.key)}
                    >
                      <Text
                        style={[
                          styles.fontOptionTitle,
                          { fontFamily: preset.titleFont, color: colors.text },
                        ]}
                      >
                        {preset.title}
                      </Text>
                      <Text
                        style={[
                          styles.fontOptionSub,
                          {
                            fontFamily: preset.bodyFont,
                            color: isDark ? colors.subText : "#64748B",
                          },
                        ]}
                      >
                        {preset.subtitle}
                      </Text>
                    </AppPressable>
                  );
                })}
              </ScrollView>
              <AppPressable
                style={[
                  styles.fontModalClose,
                  { backgroundColor: colors.primary },
                ]}
                onPress={() => setShowFontModal(false)}
                accessibilityRole="button"
                accessibilityLabel="Cerrar selector de fuente"
              >
                <Text
                  style={[
                    styles.fontModalCloseText,
                    { fontFamily: selectedFontConfig.bodyFont },
                  ]}
                >
                  Listo
                </Text>
              </AppPressable>
            </Animated.View>
          </View>
        </View>
      </Modal>

      {/* MODAL */}
      <Modal
        visible={showRescheduleModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowRescheduleModal(false)}
      >
        <View
          style={[
            styles.modalOverlay,
            { paddingBottom: Math.max(insets.bottom, 12) },
          ]}
        >
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => {
              setShowRescheduleModal(false);
              setShowCalendar(false);
              setShowTimePicker(false);
            }}
          />
          <View style={styles.modalContainer}>
            <Animated.View
              entering={FadeInDown.duration(350)}
              style={[
                styles.modalContent,
                {
                  backgroundColor: isDark ? colors.card : "#fff",
                  borderWidth: isDark ? 1 : 0,
                  borderColor: isDark
                    ? "rgba(255,255,255,0.08)"
                    : "transparent",
                },
              ]}
            >
              <View style={styles.modalHeaderRow}>
                <Text style={[styles.modalTitle, { color: colors.text }]}>
                  Reagendar cita
                </Text>
                <AppPressable
                  accessibilityRole="button"
                  accessibilityLabel="Cerrar modal"
                  style={styles.modalCloseButton}
                  onPress={() => {
                    setShowRescheduleModal(false);
                    setShowCalendar(false);
                    setShowTimePicker(false);
                  }}
                >
                  <Text style={[styles.modalCloseText, { color: colors.text }]}>
                    ✕
                  </Text>
                </AppPressable>
              </View>

              {!!selectedAppointment && (
                <View
                  style={[
                    styles.modalSummaryCard,
                    {
                      backgroundColor: isDark
                        ? "rgba(255,255,255,0.04)"
                        : colors.card,
                      borderColor: isDark
                        ? "rgba(255,255,255,0.12)"
                        : "#E2E8F0",
                    },
                  ]}
                >
                  <Text
                    style={[styles.modalSummaryName, { color: colors.text }]}
                  >
                    {selectedAppointment.name}
                  </Text>
                  <Text
                    style={[styles.modalSummarySub, { color: colors.text }]}
                  >
                    {selectedAppointment.procedure}
                  </Text>
                  <Text
                    style={[styles.modalSummaryMeta, { color: colors.text }]}
                  >
                    Actual: {selectedAppointment.date} •{" "}
                    {normalizeTimeTo12Hour(selectedAppointment.time)}
                  </Text>
                  <AppPressable
                    style={styles.resetButton}
                    onPress={() => {
                      setNewDate(selectedAppointment.date);
                      setNewTime(
                        normalizeTimeTo12Hour(selectedAppointment.time),
                      );
                      setShowCalendar(false);
                      setShowTimePicker(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.resetButtonText,
                        { color: colors.primary },
                      ]}
                    >
                      Restablecer a la hora actual
                    </Text>
                  </AppPressable>
                </View>
              )}

              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.text }]}>
                  Fecha nueva
                </Text>
                <AppPressable
                  style={[
                    styles.dateButton,
                    {
                      backgroundColor: isDark
                        ? "rgba(255,255,255,0.04)"
                        : colors.background,
                      borderColor: isDark
                        ? "rgba(255,255,255,0.12)"
                        : "#E0E7FF",
                    },
                  ]}
                  onPress={() => {
                    setShowCalendar((prev) => !prev);
                    setShowTimePicker(false);
                  }}
                >
                  <Text style={[styles.dateButtonText, { color: colors.text }]}>
                    {newDate || "Seleccionar fecha"}
                  </Text>
                </AppPressable>
                {showCalendar && (
                  <Animated.View
                    entering={FadeInDown.duration(250)}
                    style={[
                      styles.pickerContainer,
                      {
                        backgroundColor: isDark
                          ? "rgba(255,255,255,0.04)"
                          : colors.card,
                        borderColor: isDark
                          ? "rgba(255,255,255,0.12)"
                          : "#E0E7FF",
                      },
                    ]}
                  >
                    <Calendar
                      onDayPress={(day) => {
                        setNewDate(day.dateString);
                        setShowCalendar(false);
                      }}
                      markedDates={{
                        [newDate]: { selected: true, selectedColor: "#2F80ED" },
                      }}
                      theme={{
                        backgroundColor: colors.card,
                        calendarBackground: colors.card,
                        textSectionTitleColor: colors.text,
                        dayTextColor: colors.text,
                        monthTextColor: colors.text,
                        arrowColor: colors.primary,
                        todayTextColor: colors.primary,
                        selectedDayBackgroundColor: colors.primary,
                        selectedDayTextColor: "#fff",
                      }}
                    />
                  </Animated.View>
                )}
              </View>

              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.text }]}>
                  Hora nueva
                </Text>
                <AppPressable
                  style={[
                    styles.dateButton,
                    {
                      backgroundColor: isDark
                        ? "rgba(255,255,255,0.04)"
                        : colors.background,
                      borderColor: isDark
                        ? "rgba(255,255,255,0.12)"
                        : "#E0E7FF",
                    },
                  ]}
                  onPress={() => {
                    setShowTimePicker((prev) => !prev);
                    setShowCalendar(false);
                  }}
                >
                  <Text style={[styles.dateButtonText, { color: colors.text }]}>
                    {newTime || "Seleccionar hora"}
                  </Text>
                </AppPressable>
                {showTimePicker && (
                  <Animated.View
                    entering={FadeInDown.duration(250)}
                    style={[
                      styles.pickerContainer,
                      {
                        backgroundColor: isDark
                          ? "rgba(255,255,255,0.04)"
                          : colors.card,
                        borderColor: isDark
                          ? "rgba(255,255,255,0.12)"
                          : "#E0E7FF",
                      },
                    ]}
                  >
                    <ScrollView
                      style={styles.timeList}
                      contentContainerStyle={styles.timeListContent}
                      showsVerticalScrollIndicator={false}
                    >
                      {generateTimes().map((timeOption) => (
                        <AppPressable
                          key={timeOption}
                          style={[
                            styles.timeChip,
                            { backgroundColor: colors.background },
                            newTime === timeOption && {
                              backgroundColor: colors.primary,
                            },
                          ]}
                          onPress={() => {
                            setNewTime(timeOption);
                            setShowTimePicker(false);
                          }}
                        >
                          <Text
                            style={[
                              styles.timeChipText,
                              { color: colors.text },
                              newTime === timeOption && { color: "#fff" },
                            ]}
                          >
                            {timeOption}
                          </Text>
                        </AppPressable>
                      ))}
                    </ScrollView>
                  </Animated.View>
                )}
              </View>

              <Text style={[styles.modalHint, { color: colors.subText }]}>
                Selecciona fecha y hora para habilitar “Guardar”.
              </Text>

              <View style={styles.modalButtons}>
                <AppPressable
                  style={[
                    styles.cancelButton,
                    { backgroundColor: isDark ? "#3F1D1D" : "#FEE2E2" },
                  ]}
                  onPress={() => {
                    setShowRescheduleModal(false);
                    setShowCalendar(false);
                    setShowTimePicker(false);
                  }}
                >
                  <Text
                    style={[
                      styles.cancelButtonText,
                      { color: isDark ? "#FCA5A5" : "#DC2626" },
                    ]}
                  >
                    Cancelar
                  </Text>
                </AppPressable>

                <AppPressable
                  style={[
                    styles.saveButton,
                    { backgroundColor: colors.primary },
                    !canSaveReschedule && { opacity: 0.45 },
                  ]}
                  onPress={handleSaveReschedule}
                  disabled={!canSaveReschedule}
                >
                  <Text style={styles.saveButtonText}>Guardar</Text>
                </AppPressable>
              </View>
            </Animated.View>
          </View>
        </View>
      </Modal>
    </>
  );
}
