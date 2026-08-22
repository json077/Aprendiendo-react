import { useNavigation } from "@react-navigation/native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import React, { useContext, useLayoutEffect, useState } from "react";
import {
  FlatList,
  Image,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import AppPressable from "../components/AppPressable";
import { AppointmentContext } from "../context/AppointmentContext";
import { ThemeContext } from "../context/ThemeContext";

export default function PatientDetail() {
  const navigation = useNavigation();
  const router = useRouter();
  const { phone } = useLocalSearchParams<{ phone: string }>();
  const { appointments, updateComment, selectedFontConfig } = useContext(AppointmentContext);
  const { colors, theme } = useContext(ThemeContext);
  const isDark = theme === "dark";

  useLayoutEffect(() => {
  navigation.setOptions({
    headerTitle: "Expediente",
    headerTransparent: true,
    headerShadowVisible: false,
    headerTintColor: "#fff",

    headerStyle: {
      backgroundColor: "transparent",
      height: 140, // 🔥 más grande
    },

    headerTitleStyle: {
      fontFamily: selectedFontConfig?.titleFont || "Poppins-Bold",
      fontSize: 28,
      fontWeight: "bold",
      color: "#fff",
      textAlign: "center",
      alignSelf: "center", // ✅ centra correctamente
    },

    headerTitleAlign: "center", // 🔥 clave para centrar

    headerLeft: () => (
      <AppPressable
        style={{
          width: 44,
          height: 44,
          borderRadius: 22,
          backgroundColor: "rgba(255,255,255,0.15)",
          justifyContent: "center",
          alignItems: "center",
          borderWidth: 1,
          borderColor: "rgba(255,255,255,0.3)",
          marginLeft: 10,
        }}
        onPress={() => navigation.goBack()}
      >
        <Text
          style={{
            fontSize: 20,
            fontWeight: "600",
            color: "#fff",
          }}
        >
          {"<"}
        </Text>
      </AppPressable>
    ),

    headerRight: () => <View style={{ width: 44 }} />, // 🔥 balancea para centrar perfecto
  });
}, [navigation, selectedFontConfig]);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [comment, setComment] = useState("");
  const [showCommentModal, setShowCommentModal] = useState(false);
  const [selectedComment, setSelectedComment] = useState("");

  const patientAppointments = appointments.filter(
    (a: any) => a.phone === phone,
  );

  const total = patientAppointments.reduce(
    (sum: number, a: any) => (a.paid ? sum + a.payment : sum),
    0,
  );

  const patientName = patientAppointments[0]?.name || "Paciente";
  const firstAppointment = patientAppointments[0];
  const gender = firstAppointment?.gender || "";
  const avatar = firstAppointment?.avatar || "";

  return (
    <>
      <Stack.Screen
        options={{
          title: "",
          headerTransparent: true,
          headerShadowVisible: false,
          headerTintColor: "#fff",
          headerStyle: {
            backgroundColor: "transparent",
          },
        }}
      />

      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.topBackground, { backgroundColor: colors.gradientTop }]}>
          <Text style={[styles.title, { fontFamily: selectedFontConfig?.titleFont || "Poppins-Bold" }]}>
            Expediente
          </Text>
        </View>

        {/* PACIENTE */}
        <View style={[styles.patientCard, { backgroundColor: colors.card }]}>
          <View style={styles.headerRow}>
            {avatar ? (
              <Image
                source={
                  avatar === "mujer.png"
                    ? require("./(tabs)/icons/mujer.png")
                    : require("./(tabs)/icons/hombre.png")
                }
                style={styles.avatarImage}
              />
            ) : (
              <View style={[styles.avatar, { backgroundColor: colors.background }]} />
            )}

            <View>
              <Text style={[styles.name, { color: colors.text }]}>{patientName}</Text>
              <Text style={[styles.phone, { color: colors.subText }]}>{phone}</Text>
              {gender && (
                <Text style={[styles.genderText, { color: colors.subText }]}>
                  {gender === "femenino" ? "Femenino" : "Masculino"}
                </Text>
              )}
            </View>
          </View>

          <View style={[styles.totalBox, { backgroundColor: isDark ? "#0F172A" : "#1E293B" }]}>
            <Text style={styles.totalLabel}>RESUMEN FINANCIERO</Text>
            <Text style={[styles.totalText, { color: isDark ? "#94A3B8" : "#CBD5F5" }]}>Total generado</Text>
            <Text style={styles.total}>${total.toFixed(2)}</Text>
          </View>

          <AppPressable 
            style={[styles.dental3dBtn, { backgroundColor: isDark ? "#1E293B" : "#3B82F6" }]}
            onPress={() =>
              router.push({
                pathname: "/odontograma3d",
                params: { patientId: phone ?? "" },
              })
            }
          >
            <Text style={styles.dental3dBtnText}>Vista 3D Dental</Text>
            <Text style={styles.dental3dHintText}>Toca para abrir el odontograma interactivo</Text>
          </AppPressable>
        </View>

      {/* LISTA */}
      <FlatList
        data={patientAppointments}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
        renderItem={({ item, index }) => (
          <Animated.View
            entering={FadeInDown.duration(400).delay(index * 50)}
            style={{ marginBottom: 12 }}
          >
            <View
              style={[
                styles.card,
                {
                  backgroundColor: colors.card,
                  borderWidth: isDark ? 1 : 0,
                  borderColor: isDark ? "#334155" : "transparent",
                },
              ]}
            >
              <View style={styles.row}>
                <Text style={[styles.procedure, { color: colors.text }]}>{item.procedure}</Text>

                <View
                  style={[
                    styles.badge,
                    {
                      backgroundColor: item.paid ? "#22C55E" : "#F59E0B",
                    },
                  ]}
                >
                  <Text style={styles.badgeText}>
                    {item.paid ? "Pagado" : "Pendiente"}
                  </Text>
                </View>
              </View>

              <View style={styles.infoRow}>
                <Text>📅</Text>
                <Text style={[styles.infoText, { color: colors.subText }]}>{item.date}</Text>
              </View>

              <View style={styles.infoRow}>
                <Text>⏰</Text>
                <Text style={[styles.infoText, { color: colors.subText }]}>{item.time}</Text>
              </View>

              <View style={styles.infoRow}>
                <Text>💲</Text>
                <Text style={styles.money}>${item.payment.toFixed(2)}</Text>
              </View>

              <View style={styles.infoRow}>
                <Text>🧬</Text>
                <Text style={[styles.infoText, { color: colors.subText }]}>
                  Alergias:{" "}
                  {item.hasAllergies
                    ? `Si - ${item.allergiesDetail || "Sin detalle"}`
                    : "No"}
                </Text>
              </View>

              <View style={styles.infoRow}>
                <Text>🏥</Text>
                <Text style={[styles.infoText, { color: colors.subText }]}>
                  Condicion medica:{" "}
                  {item.hasMedicalCondition
                    ? `Si - ${item.medicalConditionDetail || "Sin detalle"}`
                    : "No"}
                </Text>
              </View>

              {item.comment && (
                <AppPressable
                  onPress={() => {
                    setSelectedComment(item.comment || "");
                    setShowCommentModal(true);
                  }}
                >
                  <Text style={styles.comment} numberOfLines={2}>
                    💬 {item.comment}
                  </Text>
                </AppPressable>
              )}

              <View style={styles.actions}>
                {item.comment && (
                  <AppPressable
                    style={[styles.viewCommentBtn, { backgroundColor: isDark ? "#334155" : "#E2E8F0" }]}
                    onPress={() => {
                      setSelectedComment(item.comment || "");
                      setShowCommentModal(true);
                    }}
                  >
                  <Text style={[styles.actionText, { color: colors.text }]}>👁 Ver</Text>
                  </AppPressable>
                )}

                <AppPressable
                  style={[styles.commentBtn, { backgroundColor: isDark ? "#334155" : "#E2E8F0" }]}
                  onPress={() => {
                    setEditingId(item.id);
                    setComment(item.comment || "");
                  }}
                >
                  <Text style={[styles.actionText, { color: colors.text }]}>
                    {item.comment ? "✏️ Editar" : "💬 Comentar"}
                  </Text>
                </AppPressable>
              </View>
            </View>
          </Animated.View>
        )}
      />

      {/* 🔥 MODAL EDITAR (ARREGLADO) */}
      <Modal visible={!!editingId} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Editar Comentario</Text>

            <TextInput
              style={[
                styles.modalInput,
                { color: colors.text, borderColor: isDark ? "#334155" : "#CBD5F5" },
              ]}
              value={comment}
              onChangeText={setComment}
              multiline
              placeholderTextColor={colors.subText}
            />

            <View style={styles.modalActions}>
              <AppPressable
                style={[
                  styles.cancelBtn,
                  { backgroundColor: isDark ? "#334155" : "#E5E7EB" },
                ]}
                onPress={() => {
                  setEditingId(null);
                  setComment("");
                }}
              >
                <Text style={{ color: isDark ? "#E5E7EB" : "#1E293B" }}>Cancelar</Text>
              </AppPressable>

              <AppPressable
                style={styles.saveBtn}
                onPress={() => {
                  updateComment(editingId!, comment);
                  setEditingId(null);
                  setComment("");
                }}
              >
                <Text style={{ color: "#fff" }}>Guardar</Text>
              </AppPressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL VER */}
      <Modal visible={showCommentModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Comentario</Text>

            <Text style={[styles.commentText, { color: colors.subText }]}>{selectedComment}</Text>

            <AppPressable
              style={styles.closeBtn}
              onPress={() => setShowCommentModal(false)}
            >
              <Text style={styles.closeText}>Cerrar</Text>
            </AppPressable>
          </View>
        </View>
      </Modal>

      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F4F7FE",
  },

  scrollView: {
    flex: 1,
  },

  listContainer: {
    padding: 20,
    paddingBottom: 40,
  },

  // Header mejorado
  headerGradient: {
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    paddingBottom: 25,
    marginBottom: 15,
  },

  topBackground: {
    backgroundColor: "#16233B",
    paddingTop: 70,
    paddingBottom: 25,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },

  headerContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
  },

  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.15)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },

  backIcon: {
    fontSize: 20,
    fontWeight: "600",
    color: "#fff",
    textShadowColor: "rgba(0,0,0,0.3)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },

  headerSpacer: {
    width: 40,
  },

  headerCenter: {
    flex: 1,
    alignItems: "center",
  },

  headerTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 2,
  },

  headerSubtitle: {
    fontSize: 13,
    color: "rgba(255,255,255,0.8)",
  },

  headerRight: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },

  toothIcon: {
    fontSize: 24,
  },

  title: {
    fontSize: 32,
    fontWeight: "bold",
    textAlign: "center",
    color: "#fff",
    flex: 1,
  },

  patientCard: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 20,
    margin: 20,
    marginTop: 10,
    marginBottom: 16,
    elevation: 6,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },

  headerRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  avatar: {
    width: 50,
    height: 50,
    borderRadius: 50,
    backgroundColor: "#E0E7FF",
    marginRight: 10,
  },

  avatarImage: {
    width: 50,
    height: 50,
    borderRadius: 50,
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

  genderText: {
    fontSize: 12,
    color: "#64748B",
  },

  totalBox: {
    marginTop: 10,
    padding: 16,
    borderRadius: 14,
    backgroundColor: "#1E293B",
  },

  totalLabel: {
    color: "#94A3B8",
    fontSize: 12,
  },

  totalText: {
    color: "#CBD5F5",
  },

  total: {
    color: "#22C55E",
    fontSize: 24,
    fontWeight: "bold",
  },

  card: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 15,
    elevation: 5,
  },

  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  procedure: {
    fontWeight: "600",
    color: "#1E293B",
  },

  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },

  badgeText: {
    color: "#fff",
    fontSize: 12,
  },

  infoRow: {
    flexDirection: "row",
    marginTop: 6,
    gap: 6,
    alignItems: "center",
  },

  infoText: {
    color: "#64748B",
  },

  money: {
    color: "#22C55E",
    fontWeight: "bold",
  },

  comment: {
    marginTop: 8,
    fontStyle: "italic",
    color: "#475569",
  },

  actions: {
    flexDirection: "row",
    marginTop: 12,
    gap: 10,
  },

  commentBtn: {
    flex: 1,
    backgroundColor: "#E2E8F0",
    padding: 12,
    borderRadius: 12,
    alignItems: "center",
  },

  viewCommentBtn: {
    flex: 1,
    backgroundColor: "#E2E8F0",
    padding: 12,
    borderRadius: 12,
    alignItems: "center",
  },

  actionText: {
    fontWeight: "600",
    color: "#1E293B",
  },

  /* 🔥 MODALES CORREGIDOS */
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },

  modalContent: {
    width: "85%",
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 20,
    elevation: 10,
  },

  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1E293B",
    marginBottom: 10,
  },

  modalInput: {
    borderWidth: 1,
    borderColor: "#CBD5F5",
    borderRadius: 10,
    padding: 10,
    minHeight: 80,
    textAlignVertical: "top",
  },

  modalActions: {
    flexDirection: "row",
    marginTop: 15,
    gap: 10,
  },

  cancelBtn: {
    flex: 1,
    backgroundColor: "#E5E7EB",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
  },

  saveBtn: {
    flex: 1,
    backgroundColor: "#2F80ED",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
  },

  commentText: {
    fontSize: 14,
    color: "#475569",
    lineHeight: 20,
    marginBottom: 20,
  },

  closeBtn: {
    backgroundColor: "#2F80ED",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
  },

  closeText: {
    color: "#fff",
    fontWeight: "600",
  },

  dental3dBtn: {
    marginTop: 15,
    padding: 15,
    borderRadius: 12,
    alignItems: "center",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },

  dental3dBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    fontFamily: "Inter-SemiBold",
  },
  dental3dHintText: {
    color: "rgba(255,255,255,0.85)",
    marginTop: 4,
    fontSize: 12,
    fontWeight: "500",
  },

  dental3dModal: {
    flex: 1,
    backgroundColor: "rgba(2, 6, 23, 0.72)",
    justifyContent: "center",
    paddingHorizontal: 12,
    paddingVertical: 16,
  },

  dental3dModalContent: {
    flex: 0.95,
    borderRadius: 24,
    overflow: "hidden",
    elevation: 10,
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 14,
  },
  dental3dHeader: {
    minHeight: 72,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
  },
  dental3dHeaderTitle: {
    fontSize: 19,
    fontWeight: "700",
  },
  dental3dHeaderSubtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  dental3dBody: {
    flex: 1,
  },

  dental3dCloseBtn: {
    backgroundColor: "rgba(148,163,184,0.22)",
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
});
