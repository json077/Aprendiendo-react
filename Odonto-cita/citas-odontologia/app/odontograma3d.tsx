import { Ionicons } from "@expo/vector-icons";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import { Pressable, SafeAreaView, StyleSheet, Text, View } from "react-native";
import Dental3D, { OdontogramChangePayload } from "../components/Dental3D";
import type { OdontogramState } from "../components/odontogramClinical";

export default function Odontograma3DScreen() {
  const router = useRouter();
  const { patientId } = useLocalSearchParams<{ patientId?: string }>();

  const [last, setLast] = useState<OdontogramChangePayload | null>(null);

  const title = useMemo(() => {
    if (!patientId) return "Odontograma 3D";
    return `Odontograma 3D · ${patientId}`;
  }, [patientId]);

  return (
    <SafeAreaView style={styles.safe}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={20} color="#E2E8F0" />
          <Text style={styles.backText}>Volver</Text>
        </Pressable>

        <View style={styles.headerCenter}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {last?.lastEvent
              ? `Último: ${last.lastEvent.tooth} · ${last.lastEvent.surface} · ${last.lastEvent.type}`
              : "Selecciona un diente para registrar tratamientos"}
          </Text>
        </View>
      </View>

      <View style={styles.body}>
        <Dental3D
          patientId={patientId}
          doctorName="Dr. a cargo"
          initialOdontogram={(last?.odontogram ?? undefined) as OdontogramState | undefined}
          onOdontogramChange={(payload) => {
            setLast(payload);
          }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0B1220" },
  header: {
    height: 54,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(148,163,184,0.18)",
    backgroundColor: "#0B1220",
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.22)",
  },
  backText: { color: "#E2E8F0", fontWeight: "700", fontSize: 12 },
  headerCenter: { flex: 1 },
  title: { color: "#F8FAFC", fontWeight: "800", fontSize: 14 },
  subtitle: { color: "#94A3B8", fontSize: 11, marginTop: 2 },
  body: { flex: 1 },
});

