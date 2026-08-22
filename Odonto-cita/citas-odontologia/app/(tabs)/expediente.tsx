import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useContext, useState } from "react";
import {
    FlatList,
    Image,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import AppPressable from "../../components/AppPressable";
import { AppointmentContext } from "../../context/AppointmentContext";
import { ThemeContext } from "../../context/ThemeContext";

export default function PatientsScreen() {
  const { appointments } = useContext(AppointmentContext);
  const { colors, theme } = useContext(ThemeContext);
  const isDark = theme === "dark";
  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState<"cita" | "ortodoncia">("cita");
  const router = useRouter();

  // 🔥 AGRUPAR PACIENTES
  const patientsMap: any = {};

  appointments.forEach((apt: any) => {
    if (!patientsMap[apt.phone]) {
      patientsMap[apt.phone] = {
        name: apt.name,
        phone: apt.phone,
        appointments: [],
      };
    }
    patientsMap[apt.phone].appointments.push(apt);
  });

  const patients = Object.values(patientsMap);

  // 🔍 FILTRO
  const filtered = patients.filter((p: any) =>
    p.name.toLowerCase().includes(search.toLowerCase()),
  );

  const filteredByType = filtered.filter((p: any) =>
    filterMode === "cita"
      ? p.appointments.some((a: any) => !a.isOrthodontics)
      : p.appointments.some((a: any) => a.isOrthodontics),
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={[colors.gradientTop, colors.gradientBottom]}
        style={styles.header}
      >
        <Text style={styles.title}>Expediente</Text>
      </LinearGradient>

      {/* 🔍 BUSCADOR */}
      <TextInput
        placeholder="Buscar paciente..."
        placeholderTextColor={isDark ? "#9CA3AF" : "#94A3B8"}
        value={search}
        onChangeText={setSearch}
        style={[
          styles.input,
          {
            backgroundColor: colors.card,
            color: colors.text,
            borderColor: isDark ? "#334155" : "#E0E7FF",
          },
        ]}
      />

      <View style={styles.filterRow}>
        <AppPressable
          style={[
            styles.filterButton,
            filterMode === "cita" && styles.filterButtonActive,
          ]}
          onPress={() => setFilterMode("cita")}
        >
          <Text
            style={[
              styles.filterText,
              filterMode === "cita" && styles.filterTextActive,
            ]}
          >
            Citas
          </Text>
        </AppPressable>
        <AppPressable
          style={[
            styles.filterButton,
            filterMode === "ortodoncia" && styles.filterButtonActive,
          ]}
          onPress={() => setFilterMode("ortodoncia")}
        >
          <Text
            style={[
              styles.filterText,
              filterMode === "ortodoncia" && styles.filterTextActive,
            ]}
          >
            Ortodoncia
          </Text>
        </AppPressable>
      </View>

      {/* 📋 LISTA */}
      <FlatList
        data={filteredByType}
        keyExtractor={(item: any) => item.phone}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }: any) => {
          const relevantAppointments = item.appointments.filter((a: any) =>
            filterMode === "cita" ? !a.isOrthodontics : a.isOrthodontics,
          );

          const upcoming = relevantAppointments.filter(
            (a: any) => !a.paid,
          ).length;
          const previous = relevantAppointments.filter(
            (a: any) => a.paid,
          ).length;

          const pendingAmount = relevantAppointments.reduce(
            (sum: number, a: any) => (!a.paid ? sum + a.payment : sum),
            0,
          );

          // Obtener género y avatar de la primera cita del paciente
          const firstAppointment = item.appointments[0];
          const gender = firstAppointment?.gender || "";
          const avatar = firstAppointment?.avatar || "";
          const allergiesLabel = firstAppointment?.hasAllergies
            ? `Si - ${firstAppointment?.allergiesDetail || "Sin detalle"}`
            : "No";
          const conditionLabel = firstAppointment?.hasMedicalCondition
            ? `Si - ${firstAppointment?.medicalConditionDetail || "Sin detalle"}`
            : "No";

          return (
            <AppPressable
              style={[
                styles.card,
                {
                  backgroundColor: colors.card,
                  shadowOpacity: isDark ? 0 : 0.05,
                  elevation: isDark ? 0 : 3,
                  borderWidth: isDark ? 1 : 0,
                  borderColor: isDark ? "#334155" : "transparent",
                },
              ]}
              onPress={() =>
                router.push({
                  pathname: "/patientDetail",
                  params: { phone: item.phone, mode: filterMode },
                })
              }
            >
              {/* HEADER */}
              <View style={styles.headerRow}>
                {/* AVATAR REAL SEGÚN GÉNERO */}
                {avatar ? (
                  <Image
                    source={
                      avatar === "mujer.png"
                        ? require("./icons/mujer.png")
                        : require("./icons/hombre.png")
                    }
                    style={styles.avatarImage}
                  />
                ) : (
                  <View
                    style={[
                      styles.avatar,
                      { backgroundColor: isDark ? "#334155" : "#E0E7FF" },
                    ]}
                  />
                )}

                <View style={{ flex: 1 }}>
                  <Text style={[styles.name, { color: colors.text }]}>
                    {item.name}
                  </Text>
                  <Text style={[styles.phone, { color: colors.subText }]}>
                    {item.phone}
                  </Text>
                  {gender && (
                    <Text
                      style={[styles.genderText, { color: colors.subText }]}
                    >
                      {gender === "femenino" ? "Femenino" : "Masculino"}
                    </Text>
                  )}
                  <Text style={[styles.healthText, { color: colors.subText }]}>
                    Alergias: {allergiesLabel}
                  </Text>
                  <Text style={[styles.healthText, { color: colors.subText }]}>
                    Condicion medica: {conditionLabel}
                  </Text>
                </View>

                <Text style={[styles.arrow, { color: colors.subText }]}>
                  {">"}
                </Text>
              </View>

              {/* CITAS */}
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.subText }]}>
                  📅{" "}
                  {filterMode === "cita"
                    ? "Citas Registradas"
                    : "Ortodoncia Registradas"}
                </Text>

                <View style={styles.rowBetween}>
                  <Text style={[styles.boldText, { color: colors.text }]}>
                    {upcoming} Cita Próxima
                  </Text>

                  <Text
                    style={[
                      styles.divider,
                      { color: isDark ? "#475569" : "#CBD5F5" },
                    ]}
                  >
                    |
                  </Text>

                  <Text style={[styles.boldText, { color: colors.text }]}>
                    {previous} Citas Previas
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.line,
                  { backgroundColor: isDark ? "#334155" : "#E5E7EB" },
                ]}
              />

              {/* PAGOS */}
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.subText }]}>
                  💲 Pagos Pendientes
                </Text>

                <View style={styles.rowBetween}>
                  <Text style={styles.money}>${pendingAmount.toFixed(2)}</Text>

                  <Text
                    style={[
                      styles.divider,
                      { color: isDark ? "#475569" : "#CBD5F5" },
                    ]}
                  >
                    |
                  </Text>

                  <Text style={[styles.boldText, { color: colors.text }]}>
                    {pendingAmount > 0 ? "1" : "0"} Cita por pagar
                  </Text>
                </View>
              </View>
            </AppPressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: "#F4F7FE",
  },

  header: {
    paddingTop: 40,
    paddingBottom: 25,
    paddingHorizontal: 16,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    marginHorizontal: -16,
    marginBottom: 20,
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1,
  },

  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#fff",
    textAlign: "center",
  },

  input: {
    backgroundColor: "#FFFFFF",
    padding: 14,
    borderRadius: 14,
    color: "#1E293B",
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#E0E7FF",
    marginTop: 100,
  },

  card: {
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 18,
    marginBottom: 14,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },

  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },

  avatar: {
    width: 45,
    height: 45,
    borderRadius: 50,
    backgroundColor: "#E0E7FF",
    marginRight: 10,
  },

  name: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1E293B",
  },

  phone: {
    color: "#64748B",
  },

  arrow: {
    fontSize: 22,
    color: "#94A3B8",
  },

  section: {
    marginTop: 8,
  },

  sectionTitle: {
    color: "#64748B",
    marginBottom: 5,
  },

  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  boldText: {
    fontWeight: "600",
    color: "#1E293B",
  },

  money: {
    color: "#22C55E",
    fontWeight: "bold",
    fontSize: 18,
  },

  divider: {
    color: "#CBD5F5",
  },

  filterRow: {
    flexDirection: "row",
    marginBottom: 16,
    gap: 10,
  },

  filterButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E0E7FF",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
  },

  filterButtonActive: {
    backgroundColor: "#3B82F6",
    borderColor: "#3B82F6",
  },

  filterText: {
    color: "#1E293B",
    fontWeight: "600",
  },

  filterTextActive: {
    color: "#fff",
  },

  line: {
    height: 1,
    backgroundColor: "#E5E7EB",
    marginVertical: 10,
  },

  //  AVATAR Y GÉNERO
  avatarImage: {
    width: 45,
    height: 45,
    borderRadius: 50,
  },

  genderText: {
    color: "#64748B",
    fontSize: 12,
    marginTop: 2,
  },
  healthText: {
    color: "#64748B",
    fontSize: 12,
    marginTop: 2,
  },
});
