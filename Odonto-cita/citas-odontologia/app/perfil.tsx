import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { Stack, useRouter } from "expo-router";
import React, { useContext, useState } from "react";
import {
    Alert,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import AppPressable from "../components/AppPressable";
import { AppointmentContext } from "../context/AppointmentContext";
import { ThemeContext } from "../context/ThemeContext";

export default function ProfileScreen() {
  const router = useRouter();
  const { colors, theme } = useContext(ThemeContext);
  const isDark = theme === "dark";
  const context = useContext(AppointmentContext);
  const selectedFontConfig = context?.selectedFontConfig || {
    titleFont: "Poppins-Bold",
    bodyFont: "Inter-Regular",
  };

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [username, setUsername] = useState("");
  const [image, setImage] = useState<string | null>(null);

  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permiso requerido", "Necesitamos acceso a tus fotos");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 1,
      allowsEditing: true,
      aspect: [1, 1],
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const saveProfile = () => {
    Alert.alert("Guardado", "Perfil actualizado correctamente");
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ headerShown: false }} />

      <LinearGradient
        colors={[colors.gradientTop, colors.gradientBottom]}
        style={styles.header}
      >
        <AppPressable
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backIcon}>{"<"}</Text>
        </AppPressable>
        <Text
          style={[
            styles.headerTitle,
            { fontFamily: selectedFontConfig.titleFont },
          ]}
        >
          Perfil
        </Text>
      </LinearGradient>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <AppPressable onPress={pickImage} style={styles.imageContainer}>
          {image ? (
            <Image source={{ uri: image }} style={styles.image} />
          ) : (
            <View
              style={[
                styles.placeholder,
                { backgroundColor: isDark ? "#334155" : "#E2E8F0" },
              ]}
            >
              <Text style={[styles.placeholderText, { color: colors.subText }]}>
                +
              </Text>
            </View>
          )}
        </AppPressable>

        <Text
          style={[
            styles.changePhoto,
            { color: colors.primary, fontFamily: selectedFontConfig.bodyFont },
          ]}
        >
          Cambiar foto
        </Text>

        <View style={styles.form}>
          <TextInput
            placeholder="Nombre"
            placeholderTextColor={colors.subText}
            style={[
              styles.input,
              {
                backgroundColor: colors.card,
                borderColor: isDark ? "#334155" : "#E2E8F0",
                color: colors.text,
                fontFamily: selectedFontConfig.bodyFont,
              },
            ]}
            value={name}
            onChangeText={setName}
          />
          <TextInput
            placeholder="Correo"
            placeholderTextColor={colors.subText}
            style={[
              styles.input,
              {
                backgroundColor: colors.card,
                borderColor: isDark ? "#334155" : "#E2E8F0",
                color: colors.text,
                fontFamily: selectedFontConfig.bodyFont,
              },
            ]}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
          />
          <TextInput
            placeholder="Telefono"
            placeholderTextColor={colors.subText}
            style={[
              styles.input,
              {
                backgroundColor: colors.card,
                borderColor: isDark ? "#334155" : "#E2E8F0",
                color: colors.text,
                fontFamily: selectedFontConfig.bodyFont,
              },
            ]}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />
          <TextInput
            placeholder="Usuario"
            placeholderTextColor={colors.subText}
            style={[
              styles.input,
              {
                backgroundColor: colors.card,
                borderColor: isDark ? "#334155" : "#E2E8F0",
                color: colors.text,
                fontFamily: selectedFontConfig.bodyFont,
              },
            ]}
            value={username}
            onChangeText={setUsername}
          />
        </View>

        <AppPressable
          style={[styles.button, { backgroundColor: colors.primary }]}
          onPress={saveProfile}
        >
          <Text
            style={[
              styles.buttonText,
              { fontFamily: selectedFontConfig.bodyFont },
            ]}
          >
            Guardar
          </Text>
        </AppPressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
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
    top: 38,
    zIndex: 2,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(255,255,255,0.22)",
    alignItems: "center",
    justifyContent: "center",
  },
  backIcon: {
    fontSize: 22,
    color: "#fff",
    fontWeight: "700",
    marginTop: -1,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#fff",
    textAlign: "center",
  },
  content: {
    padding: 20,
    alignItems: "center",
    paddingBottom: 40,
  },
  imageContainer: {
    marginTop: 6,
    marginBottom: 10,
  },
  image: { width: 120, height: 120, borderRadius: 60 },
  placeholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: "center",
    alignItems: "center",
  },
  placeholderText: { fontSize: 40 },
  changePhoto: { marginBottom: 20 },
  form: { width: "100%", marginTop: 10 },
  input: {
    padding: 14,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
  },
  button: {
    marginTop: 20,
    padding: 15,
    borderRadius: 12,
    width: "100%",
    alignItems: "center",
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
  },
});
