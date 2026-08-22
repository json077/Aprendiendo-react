import { LinearGradient } from "expo-linear-gradient";
import { Stack, useRouter } from "expo-router";
import React, { useContext, useState } from "react";
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import AppPressable from "../components/AppPressable";
import { Calendar } from "react-native-calendars";
import {
  AppointmentContext,
  type Procedure,
} from "../context/AppointmentContext";
import { ThemeContext } from "../context/ThemeContext";

export default function Create() {
  const router = useRouter();
  const { colors } = useContext(ThemeContext);
  const [tab, setTab] = useState<"expediente" | "ortodoncia">("expediente");

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <LinearGradient
          colors={[colors.gradientTop, colors.gradientBottom]}
          style={styles.header}
        >
          <AppPressable
            style={[styles.backButton, { borderColor: colors.subText }]}
            onPress={() => router.replace("/" as never)}
          >
            <Text style={[styles.backButtonText, { color: colors.text }]}>
              ←
            </Text>
          </AppPressable>

          <Text style={[styles.title, { color: colors.text }]}>Crear cita</Text>
        </LinearGradient>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* TABS */}
          <View style={[styles.tabs, { backgroundColor: colors.card }]}>
            <AppPressable
              style={[
                styles.tab,
                { backgroundColor: colors.card },
                tab === "expediente" && [
                  styles.activeTab,
                  { backgroundColor: colors.primary },
                ],
              ]}
              onPress={() => setTab("expediente")}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: tab === "expediente" ? "#fff" : colors.text },
                ]}
              >
                📋 Expediente
              </Text>
            </AppPressable>

            <AppPressable
              style={[
                styles.tab,
                { backgroundColor: colors.card },
                tab === "ortodoncia" && [
                  styles.activeTab,
                  { backgroundColor: colors.primary },
                ],
              ]}
              onPress={() => setTab("ortodoncia")}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: tab === "ortodoncia" ? "#fff" : colors.text },
                ]}
              >
                🦷 Ortodoncia
              </Text>
            </AppPressable>
          </View>

          {tab === "expediente" ? <Expediente /> : <Ortodoncia />}
        </ScrollView>
      </View>
    </>
  );
}

//////////////////////////
// 📋 EXPEDIENTE
//////////////////////////
function Expediente() {
  const router = useRouter();
  const { colors, theme } = useContext(ThemeContext);
  const isDark = theme === "dark";
  const { procedures, addAppointment, appointments } =
    useContext(AppointmentContext);
  const [genero, setGenero] = useState("femenino");
  const [alergia, setAlergia] = useState("no");
  const [condicion, setCondicion] = useState("no");

  // Form
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [procedureId, setProcedureId] = useState<string | null>(null);
  const [procedureName, setProcedureName] = useState("");
  const [price, setPrice] = useState(0);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [reminder, setReminder] = useState("Ahora");

  const normalizePhone = (value: string) => {
    return value.replace(/[^\d+]/g, "");
  };

  // Pickers / modals
  const [showProcedureModal, setShowProcedureModal] = useState(false);
  const [showDateTimeModal, setShowDateTimeModal] = useState(false);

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

  const resetForm = () => {
    setName("");
    setPhone("");
    setProcedureId(null);
    setProcedureName("");
    setPrice(0);
    setDate("");
    setTime("");
    setReminder("Ahora");
    setGenero("femenino");
    setAlergia("no");
    setCondicion("no");
  };

  const handleSave = () => {
    const cleanName = name.trim();
    const cleanPhone = normalizePhone(phone.trim());
    if (!cleanName) {
      Alert.alert("Error", "El nombre es obligatorio");
      return;
    }
    if (!cleanPhone) {
      Alert.alert("Error", "El teléfono es obligatorio");
      return;
    }
    if (!procedureName) {
      Alert.alert("Error", "Selecciona un procedimiento");
      return;
    }
    if (!date) {
      Alert.alert("Error", "Selecciona una fecha");
      return;
    }
    if (!time) {
      Alert.alert("Error", "Selecciona una hora");
      return;
    }

    const appointment = {
      id: Date.now().toString(),
      name: cleanName,
      phone: cleanPhone,
      procedure: procedureName,
      date,
      time,
      reminder,
      payment: price,
      paid: false,
      status: "pending" as const,
      avatar: genero === "femenino" ? "mujer.png" : "hombre.png",
      gender: genero,
      hasAllergies: alergia === "si",
      hasMedicalCondition: condicion === "si",
    };

    // 1) Previene duplicados exactos (mismo teléfono + fecha + hora)
    const isExactDuplicate = appointments.some(
      (a) => a.phone === cleanPhone && a.date === date && a.time === time,
    );

    if (isExactDuplicate) {
      Alert.alert(
        "Duplicado",
        "Ya existe una cita para este teléfono en la misma fecha y hora.",
      );
      return;
    }

    // 2) Si existe expediente (mismo teléfono) avisar antes de agregar
    const expedienteExists = appointments.some((a) => a.phone === cleanPhone);

    if (expedienteExists) {
      Alert.alert(
        "Expediente existente",
        "Ya existe un expediente para este teléfono. ¿Deseas agregar la cita al expediente existente?",
        [
          { text: "Cancelar", style: "cancel" },
          {
            text: "Continuar",
            onPress: () => {
              addAppointment(appointment as any);
              resetForm();
              router.push("/?success=true" as never);
            },
          },
        ],
      );
      return;
    }

    // Caso normal: crear nuevo registro de cita
    addAppointment(appointment as any);
    resetForm();
    router.push("/?success=true" as never);
  };

  return (
    <View style={styles.form}>
      <Input
        label="Nombre *"
        placeholder="Ingrese el nombre completo"
        value={name}
        onChangeText={setName}
      />
      <Input
        label="Teléfono *"
        placeholder="+505 8888 8888"
        value={phone}
        onChangeText={setPhone}
      />

      <Text style={[styles.label, { color: colors.subText }]}>Género *</Text>
      <View style={styles.row}>
        <ButtonToggle
          text="Femenino"
          active={genero === "femenino"}
          onPress={() => setGenero("femenino")}
        />
        <ButtonToggle
          text="Masculino"
          active={genero === "masculino"}
          onPress={() => setGenero("masculino")}
        />
      </View>

      <Text style={[styles.label, { color: colors.subText }]}>Alergias</Text>
      <View style={styles.row}>
        <ButtonToggle
          text="Sí"
          active={alergia === "si"}
          onPress={() => setAlergia("si")}
        />
        <ButtonToggle
          text="No"
          active={alergia === "no"}
          onPress={() => setAlergia("no")}
        />
      </View>

      <Input placeholder="Detalle de alergias (opcional)" />

      <Text style={[styles.label, { color: colors.subText }]}>
        Condición Médica
      </Text>
      <View style={styles.row}>
        <ButtonToggle
          text="Sí"
          active={condicion === "si"}
          onPress={() => setCondicion("si")}
        />
        <ButtonToggle
          text="No"
          active={condicion === "no"}
          onPress={() => setCondicion("no")}
        />
      </View>

      <Input placeholder="Detalle condición médica (opcional)" />

      <AppPressable onPress={() => setShowProcedureModal(true)}>
        <Input
          label="Procedimiento *"
          placeholder="Seleccionar procedimiento"
          value={procedureName || ""}
          editable={false}
        />
      </AppPressable>

      <Input
        label="Precio *"
        placeholder="$ 0.00"
        value={price ? `$ ${price}` : ""}
        editable={false}
      />

      <AppPressable onPress={() => setShowDateTimeModal(true)}>
        <Input
          label="Fecha *"
          placeholder="Seleccionar fecha"
          value={date}
          editable={false}
        />
      </AppPressable>

      <AppPressable onPress={() => setShowDateTimeModal(true)}>
        <Input
          label="Hora *"
          placeholder="Seleccionar hora"
          value={time}
          editable={false}
        />
      </AppPressable>

      {/* Date & Time modal */}
      <Modal
        visible={showDateTimeModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDateTimeModal(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.45)",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <View
            style={{
              backgroundColor: colors.card,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: isDark ? "rgba(255,255,255,0.08)" : "#E2E8F0",
              padding: 12,
              maxHeight: "85%",
            }}
          >
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 8,
              }}
            >
              <Text
                style={{ fontWeight: "700", fontSize: 16, color: colors.text }}
              >
                Seleccionar fecha y hora
              </Text>
              <AppPressable onPress={() => setShowDateTimeModal(false)}>
                <Text style={{ color: colors.subText }}>✕</Text>
              </AppPressable>
            </View>

            <Calendar
              onDayPress={(day) => setDate(day.dateString)}
              markedDates={{
                [date]: { selected: true, selectedColor: colors.primary },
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

            <ScrollView
              style={{ marginTop: 10, maxHeight: 200 }}
              contentContainerStyle={{
                flexDirection: "row",
                flexWrap: "wrap",
                gap: 8,
              }}
            >
              {generateTimes().map((t) => (
                <AppPressable
                  key={t}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 8,
                    backgroundColor:
                      t === time ? colors.primary : colors.background,
                    marginRight: 8,
                    marginBottom: 8,
                    borderWidth: 1,
                    borderColor: isDark ? "rgba(255,255,255,0.04)" : "#E6EAF2",
                  }}
                  onPress={() => setTime(t)}
                >
                  <Text style={{ color: t === time ? "#fff" : colors.text }}>
                    {t}
                  </Text>
                </AppPressable>
              ))}
            </ScrollView>

            <View
              style={{
                flexDirection: "row",
                justifyContent: "flex-end",
                gap: 12,
                marginTop: 12,
              }}
            >
              <AppPressable onPress={() => setShowDateTimeModal(false)}>
                <Text style={{ color: colors.subText }}>Cancelar</Text>
              </AppPressable>
              <AppPressable onPress={() => setShowDateTimeModal(false)}>
                <Text style={{ color: colors.primary, fontWeight: "700" }}>
                  Listo
                </Text>
              </AppPressable>
            </View>
          </View>
        </View>
      </Modal>

      <Text style={[styles.label, { color: colors.subText }]}>
        Recordatorio
      </Text>
      <View style={styles.row}>
        {["Ahora", "5m", "15m", "30m", "60m"].map((item) => (
          <AppPressable
            key={item}
            style={[
              styles.reminder,
              {
                backgroundColor:
                  reminder === item ? colors.primary : colors.card,
                borderColor: reminder === item ? colors.primary : "transparent",
              },
            ]}
            onPress={() => setReminder(item)}
          >
            <Text
              style={[
                styles.reminderText,
                { color: reminder === item ? "#fff" : colors.text },
              ]}
            >
              {item}
            </Text>
          </AppPressable>
        ))}
      </View>

      <AppPressable style={styles.saveButton} onPress={handleSave}>
        <Text style={styles.saveText}>💾 Guardar Cita</Text>
      </AppPressable>

      {/* Procedure modal */}
      <Modal
        visible={showProcedureModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowProcedureModal(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.4)",
            justifyContent: "flex-end",
          }}
        >
          <View
            style={{
              backgroundColor: colors.card,
              padding: 16,
              borderTopLeftRadius: 12,
              borderTopRightRadius: 12,
              maxHeight: "60%",
            }}
          >
            <Text
              style={{
                fontWeight: "700",
                fontSize: 16,
                marginBottom: 8,
                color: colors.text,
              }}
            >
              Seleccionar procedimiento
            </Text>
            <ScrollView>
              {procedures.map((p: Procedure) => (
                <AppPressable
                  key={p.id}
                  style={{
                    padding: 12,
                    borderRadius: 8,
                    marginBottom: 8,
                    backgroundColor:
                      p.id === procedureId ? colors.primary : colors.background,
                  }}
                  onPress={() => {
                    setProcedureId(p.id);
                    setProcedureName(p.name);
                    setPrice(p.price);
                    setShowProcedureModal(false);
                  }}
                >
                  <Text
                    style={{
                      color: p.id === procedureId ? "#fff" : colors.text,
                      fontWeight: "700",
                    }}
                  >
                    {p.name}
                  </Text>
                  <Text
                    style={{
                      color: p.id === procedureId ? "#fff" : colors.subText,
                    }}
                  >
                    ${p.price}
                  </Text>
                </AppPressable>
              ))}
            </ScrollView>
            <AppPressable
              onPress={() => setShowProcedureModal(false)}
              style={{ marginTop: 8, alignItems: "center" }}
            >
              <Text style={{ color: colors.primary }}>Cerrar</Text>
            </AppPressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

//////////////////////////
// 🦷 ORTODONCIA
//////////////////////////
function Ortodoncia() {
  const { colors } = useContext(ThemeContext);
  const [examenRadiografico, setExamenRadiografico] = useState<string[]>([]);
  const [habitos, setHabitos] = useState<string[]>([]);

  const examenItems = [
    "Edad dental",
    "Supernumerarios",
    "Ausencia de germen",
    "Dientes incluidos",
    "Pérdida prematura",
    "Otras anomalías",
  ];

  const habitosItems = [
    "Deglución atípica",
    "Respiración bucal",
    "Bruxismo",
    "Onicofagia",
    "Succión digital",
    "Queilofagia",
    "Chupete",
    "Atrapamiento lingual",
    "Protrusión lingual",
  ];

  const toggleExamen = (item: string) => {
    setExamenRadiografico((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item],
    );
  };

  const toggleHabitos = (item: string) => {
    setHabitos((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item],
    );
  };

  return (
    <View style={styles.form}>
      <Text style={[styles.section, { color: colors.text }]}>
        Examen Radiográfico
      </Text>

      <CheckGrid
        items={examenItems}
        selectedItems={examenRadiografico}
        onToggle={toggleExamen}
      />

      <Text style={[styles.section, { color: colors.text }]}>Hábitos</Text>

      <CheckGrid
        items={habitosItems}
        selectedItems={habitos}
        onToggle={toggleHabitos}
      />

      <Input label="Diagnóstico Dentario" />
      <Input label="Diagnóstico Cefalométrico" />
      <Input label="Lista de Problemas" />
      <Input label="Objetivos del Tratamiento" />
      <Input label="Plan de Tratamiento" />
      <Input label="Interconsultas Realizadas" />

      <AppPressable style={styles.saveButton}>
        <Text style={styles.saveText}>💾 Guardar Ortodoncia</Text>
      </AppPressable>
    </View>
  );
}

//////////////////////////
// 🔧 COMPONENTES
//////////////////////////
function Input({
  label,
  placeholder,
  value,
  onChangeText,
  editable = true,
}: any) {
  const { colors } = useContext(ThemeContext);

  return (
    <View style={{ marginBottom: 12 }}>
      {label && (
        <Text style={[styles.label, { color: colors.subText }]}>{label}</Text>
      )}
      <TextInput
        placeholder={placeholder}
        placeholderTextColor={colors.subText}
        style={[
          styles.input,
          { backgroundColor: colors.card, color: colors.text },
        ]}
        value={value}
        onChangeText={onChangeText}
        editable={editable}
      />
    </View>
  );
}

function ButtonToggle({ text, active, onPress }: any) {
  const { colors } = useContext(ThemeContext);

  return (
    <AppPressable
      style={[
        styles.toggle,
        { backgroundColor: active ? colors.primary : colors.card },
      ]}
      onPress={onPress}
    >
      <Text
        style={[styles.toggleText, { color: active ? "#fff" : colors.text }]}
      >
        {text}
      </Text>
    </AppPressable>
  );
}

function CheckGrid({ items, selectedItems = [], onToggle }: any) {
  const { colors } = useContext(ThemeContext);

  return (
    <View style={styles.grid}>
      {items.map((item: string) => {
        const isSelected = selectedItems.includes(item);
        return (
          <AppPressable
            key={item}
            style={[
              styles.check,
              {
                backgroundColor: isSelected ? colors.primary : colors.card,
                borderWidth: isSelected ? 0 : 1,
                borderColor: colors.subText,
              },
            ]}
            onPress={() => onToggle && onToggle(item)}
          >
            {isSelected && <Text style={styles.checkmark}>✓</Text>}
            <Text
              style={[
                styles.checkText,
                { color: isSelected ? "#fff" : colors.text },
              ]}
            >
              {item}
            </Text>
          </AppPressable>
        );
      })}
    </View>
  );
}

//////////////////////////
// 🎨 ESTILOS
//////////////////////////
const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },

  scrollView: {
    flex: 1,
  },

  scrollContent: {
    paddingTop: 20,
    paddingHorizontal: 0,
    paddingBottom: 40,
  },

  container: {
    flex: 1,
    backgroundColor: "#0b0f1a",
  },

  header: {
    paddingTop: 36,
    paddingBottom: 32,
    paddingHorizontal: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    marginBottom: 8,
    position: "relative",
    zIndex: 1,
  },

  title: {
    fontSize: 32,
    color: "#fff",
    fontWeight: "bold",
    textAlign: "center",
  },

  backButton: {
    width: 44,
    height: 44,
    borderWidth: 1,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    position: "absolute",
    left: 16,
    top: 22,
  },

  backButtonText: {
    fontSize: 20,
    fontWeight: "600",
  },

  tabs: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginVertical: 10,
    backgroundColor: "#111827",
    borderRadius: 12,
  },

  tab: {
    flex: 1,
    padding: 12,
    alignItems: "center",
  },

  activeTab: {
    backgroundColor: "#2563eb",
    borderRadius: 12,
  },

  tabText: {
    color: "#fff",
  },

  form: {
    paddingHorizontal: 16,
    paddingVertical: 0,
  },

  label: {
    color: "#ccc",
    marginBottom: 5,
  },

  input: {
    backgroundColor: "#111827",
    padding: 12,
    borderRadius: 10,
    color: "#fff",
  },

  row: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 10,
  },

  toggle: {
    flex: 1,
    padding: 12,
    backgroundColor: "#111827",
    borderRadius: 10,
    alignItems: "center",
  },

  toggleActive: {
    backgroundColor: "#2563eb",
  },

  toggleText: {
    color: "#fff",
  },

  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 15,
  },

  check: {
    backgroundColor: "#111827",
    padding: 10,
    borderRadius: 10,
    width: "48%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },

  checkmark: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#fff",
  },

  checkText: {
    color: "#fff",
    fontSize: 12,
    flex: 1,
    textAlign: "center",
  },

  section: {
    color: "#fff",
    fontSize: 16,
    marginBottom: 10,
    marginTop: 10,
  },

  reminder: {
    backgroundColor: "#111827",
    padding: 10,
    borderRadius: 8,
  },

  reminderText: {
    color: "#fff",
  },

  saveButton: {
    backgroundColor: "#2563eb",
    padding: 15,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 20,
  },

  saveText: {
    color: "#fff",
    fontWeight: "bold",
  },
});
