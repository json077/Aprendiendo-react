import { LinearGradient } from "expo-linear-gradient";
import { Stack, useRouter } from "expo-router";
import { useContext, useMemo, useState } from "react";
import {
    Alert,
    KeyboardAvoidingView,
    Platform,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import AppPressable from "../components/AppPressable";
import { AppointmentContext, Procedure } from "../context/AppointmentContext";
import { ThemeContext } from "../context/ThemeContext";

export default function ProceduresScreen() {
  const router = useRouter();
  const { colors, theme } = useContext(ThemeContext);
  const isDark = theme === "dark";
  const {
    procedures,
    appointments,
    addProcedure,
    updateProcedure,
    deleteProcedure,
    selectedFontConfig = {
      titleFont: "Poppins-Bold",
      bodyFont: "Inter-Regular",
    },
  } = useContext(AppointmentContext);

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [editingProcedure, setEditingProcedure] = useState<Procedure | null>(
    null,
  );

  const isEditing = useMemo(
    () => Boolean(editingProcedure),
    [editingProcedure],
  );

  const clearForm = () => {
    setName("");
    setPrice("");
    setEditingProcedure(null);
  };

  const validate = () => {
    const cleanName = name.trim();
    const parsedPrice = Number(price);

    if (!cleanName) {
      Alert.alert("Error", "El nombre del procedimiento es obligatorio");
      return null;
    }

    if (Number.isNaN(parsedPrice) || parsedPrice <= 0) {
      Alert.alert("Error", "El precio debe ser un numero mayor a 0");
      return null;
    }

    return { cleanName, parsedPrice };
  };

  const handleSave = () => {
    const parsed = validate();
    if (!parsed) return;

    if (editingProcedure) {
      updateProcedure(editingProcedure.id, {
        name: parsed.cleanName,
        price: parsed.parsedPrice,
      });
      Alert.alert("Actualizado", "Procedimiento actualizado correctamente");
    } else {
      addProcedure({
        name: parsed.cleanName,
        price: parsed.parsedPrice,
      });
      Alert.alert("Agregado", "Procedimiento creado correctamente");
    }

    clearForm();
  };

  const handleEdit = (procedure: Procedure) => {
    setEditingProcedure(procedure);
    setName(procedure.name);
    setPrice(procedure.price.toString());
  };

  const handleDelete = (procedure: Procedure) => {
    const isProcedureUsed = appointments.some(
      (appointment) => appointment.procedure === procedure.name,
    );

    if (isProcedureUsed) {
      Alert.alert(
        "No se puede eliminar",
        "Este procedimiento esta siendo usado en citas existentes. Cambialo o elimina esas citas primero.",
      );
      return;
    }

    Alert.alert(
      "Eliminar procedimiento",
      `¿Seguro que deseas eliminar "${procedure.name}"?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: () => {
            deleteProcedure(procedure.id);
            if (editingProcedure?.id === procedure.id) {
              clearForm();
            }
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <Stack.Screen options={{ title: "", headerShown: false }} />
      <KeyboardAvoidingView
        style={[styles.container, { backgroundColor: colors.background }]}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <LinearGradient
          colors={[colors.gradientTop, colors.gradientBottom]}
          style={styles.header}
        >
          <AppPressable
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backIcon}>←</Text>
          </AppPressable>
          <Text
            style={[styles.title, { fontFamily: selectedFontConfig.titleFont }]}
          >
            Procedimientos
          </Text>
        </LinearGradient>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <View style={[styles.formCard, { backgroundColor: colors.card }]}>
            <Text
              style={[
                styles.formTitle,
                {
                  fontFamily: selectedFontConfig.titleFont,
                  color: colors.text,
                },
              ]}
            >
              {isEditing ? "Editar procedimiento" : "Nuevo procedimiento"}
            </Text>

            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: isDark ? "#0F172A" : "#F8FAFC",
                  color: colors.text,
                  borderColor: isDark ? "#334155" : "#E2E8F0",
                },
              ]}
              placeholder="Nombre del procedimiento"
              placeholderTextColor={colors.subText}
              value={name}
              onChangeText={setName}
            />
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: isDark ? "#0F172A" : "#F8FAFC",
                  color: colors.text,
                  borderColor: isDark ? "#334155" : "#E2E8F0",
                },
              ]}
              placeholder="Precio"
              placeholderTextColor={colors.subText}
              keyboardType="numeric"
              value={price}
              onChangeText={setPrice}
            />

            <View style={styles.row}>
              <AppPressable
                style={styles.primaryButton}
                onPress={handleSave}
              >
                <Text style={styles.primaryButtonText}>
                  {isEditing ? "Guardar cambios" : "Agregar"}
                </Text>
              </AppPressable>
              {isEditing && (
                <AppPressable
                  style={styles.secondaryButton}
                  onPress={clearForm}
                >
                  <Text
                    style={[
                      styles.secondaryButtonText,
                      { color: isDark ? colors.text : "#334155" },
                    ]}
                  >
                    Cancelar
                  </Text>
                </AppPressable>
              )}
            </View>
          </View>

          <View style={styles.listContent}>
            {procedures.length === 0 ? (
              <Text style={[styles.emptyText, { color: colors.subText }]}>
                No hay procedimientos creados
              </Text>
            ) : (
              procedures.map((item) => (
                <View
                  key={item.id}
                  style={[styles.itemCard, { backgroundColor: colors.card }]}
                >
                  <View>
                    <Text style={[styles.itemName, { color: colors.text }]}>
                      {item.name}
                    </Text>
                    <Text style={[styles.itemPrice, { color: colors.subText }]}>
                      ${item.price}
                    </Text>
                  </View>
                  <View style={styles.itemActions}>
                    <AppPressable
                      style={[styles.actionButton, styles.editButton]}
                      onPress={() => handleEdit(item)}
                    >
                      <Text style={styles.actionText}>Editar</Text>
                    </AppPressable>
                    <AppPressable
                      style={[styles.actionButton, styles.deleteButton]}
                      onPress={() => handleDelete(item)}
                    >
                      <Text style={styles.actionText}>Eliminar</Text>
                    </AppPressable>
                  </View>
                </View>
              ))
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
    marginBottom: 20,
  },
  backButton: {
    position: "absolute",
    left: 16,
    top: 40,
    zIndex: 2,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(255,255,255,0.22)",
    alignItems: "center",
    justifyContent: "center",
  },
  backIcon: {
    fontSize: 24,
    color: "#fff",
    fontWeight: "700",
    marginTop: -1,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#fff",
    textAlign: "center",
  },
  scrollContent: {
    paddingBottom: 24,
  },
  formCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    margin: 16,
    padding: 16,
    elevation: 2,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1E293B",
    marginBottom: 12,
  },
  input: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
    color: "#1E293B",
  },
  row: {
    flexDirection: "row",
    gap: 10,
  },
  primaryButton: {
    backgroundColor: "#2F80ED",
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flex: 1,
    alignItems: "center",
  },
  primaryButtonText: {
    color: "#fff",
    fontWeight: "700",
  },
  secondaryButton: {
    backgroundColor: "#E2E8F0",
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: "center",
  },
  secondaryButtonText: {
    color: "#334155",
    fontWeight: "700",
  },
  listContent: {
    paddingHorizontal: 16,
    gap: 10,
  },
  itemCard: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  itemName: {
    fontSize: 15,
    color: "#0F172A",
    fontWeight: "700",
    marginBottom: 2,
  },
  itemPrice: {
    fontSize: 14,
    color: "#334155",
  },
  itemActions: {
    flexDirection: "row",
    gap: 8,
  },
  actionButton: {
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  editButton: {
    backgroundColor: "#2563EB",
  },
  deleteButton: {
    backgroundColor: "#DC2626",
  },
  actionText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
  },
  emptyText: {
    textAlign: "center",
    marginTop: 32,
    color: "#64748B",
  },
});
