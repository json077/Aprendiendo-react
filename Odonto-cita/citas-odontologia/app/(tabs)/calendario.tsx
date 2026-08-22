import { LinearGradient } from "expo-linear-gradient";
import { useContext, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { Calendar } from "react-native-calendars";
import { AppointmentContext } from "../../context/AppointmentContext";
import { ThemeContext } from "../../context/ThemeContext";

export default function Calendario() {
  const context = useContext(AppointmentContext) || {};
  const { colors, theme } = useContext(ThemeContext);
  const isDark = theme === "dark";
  const { appointments = [] } = context;
  const [selectedDate, setSelectedDate] = useState("");

  // Agrupar citas por fecha y contar cuántas hay por día
  const appointmentsByDate = appointments.reduce((acc: any, apt: any) => {
    if (!acc[apt.date]) {
      acc[apt.date] = [];
    }
    acc[apt.date].push(apt);
    return acc;
  }, {});

  // Mejorar marcación de fechas con múltiples citas
  const markedDates = Object.keys(appointmentsByDate).reduce(
    (acc: { [key: string]: any }, date: string) => {
      const dayAppointments = appointmentsByDate[date];
      const hasMultiple = dayAppointments.length > 1;

      acc[date] = {
        marked: true,
        dotColor: "#007AFF",
        selectedColor: selectedDate === date ? "#007AFF" : undefined,
        selected: selectedDate === date,
        // Mostrar número de citas si hay más de una
        ...(hasMultiple && {
          customStyles: {
            container: {
              backgroundColor: selectedDate === date ? "#007AFF" : "#E3F2FD",
              borderRadius: 8,
            },
            text: {
              color: selectedDate === date ? "#fff" : "#007AFF",
              fontWeight: "bold",
            },
          },
        }),
      };
      return acc;
    },
    {} as { [key: string]: any },
  );

  // Filtrar citas para la fecha seleccionada
  const selectedDateAppointments = appointments.filter(
    (apt: any) => apt.date === selectedDate,
  );

  // Renderizar cada cita
  const renderAppointment = ({ item }: { item: any }) => (
    <View
      style={[
        styles.appointmentCard,
        {
          backgroundColor: isDark ? "#0F172A" : "#f8f9fa",
          borderLeftColor: colors.primary,
        },
      ]}
    >
      <View style={styles.appointmentHeader}>
        <Text style={[styles.appointmentName, { color: colors.text }]}>
          {item.name}
        </Text>
        <Text style={[styles.appointmentTime, { color: colors.primary }]}>
          {item.time}
        </Text>
      </View>
      <Text style={[styles.appointmentProcedure, { color: colors.text }]}>
        {item.procedure}
      </Text>
      {item.phone && (
        <Text style={[styles.appointmentPhone, { color: colors.subText }]}>
          +505 {item.phone}
        </Text>
      )}
      <View style={styles.appointmentFooter}>
        <Text
          style={[
            styles.statusBadge,
            {
              backgroundColor: item.paid ? "#34C759" : "#FF9500",
              color: "#fff",
            },
          ]}
        >
          {item.paid ? "Pagado" : "Pendiente"}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={[colors.gradientTop, colors.gradientBottom]}
        style={styles.header}
      >
        <Text style={styles.title}>📅 Calendario de Citas</Text>
      </LinearGradient>

      <View style={[styles.calendarCard, { backgroundColor: colors.card }]}>
        <Calendar
          key={`calendar-${theme}`}
          style={{ backgroundColor: colors.card }}
          onDayPress={(day) => setSelectedDate(day.dateString)}
          markedDates={markedDates}
          theme={{
            backgroundColor: colors.card,
            calendarBackground: colors.card,
            textSectionTitleColor: colors.subText,
            selectedDayBackgroundColor: colors.primary,
            selectedDayTextColor: "#ffffff",
            todayTextColor: colors.primary,
            dayTextColor: colors.text,
            textDisabledColor: "#d9e1e8",
            dotColor: colors.primary,
            selectedDotColor: "#ffffff",
            arrowColor: colors.primary,
            monthTextColor: colors.text,
            textDayFontWeight: "300",
            textMonthFontWeight: "bold",
            textDayHeaderFontWeight: "300",
          }}
        />
      </View>

      {selectedDate && (
        <View
          style={[styles.appointmentsSection, { backgroundColor: colors.card }]}
        >
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Citas para {selectedDate}
            </Text>
            <Text
              style={[
                styles.appointmentCount,
                {
                  color: colors.primary,
                  backgroundColor: isDark
                    ? "rgba(29, 78, 216, 0.22)"
                    : "#E3F2FD",
                },
              ]}
            >
              {selectedDateAppointments.length}{" "}
              {selectedDateAppointments.length === 1 ? "cita" : "citas"}
            </Text>
          </View>

          {selectedDateAppointments.length === 0 ? (
            <Text style={[styles.noAppointments, { color: colors.subText }]}>
              No hay citas para esta fecha
            </Text>
          ) : (
            <FlatList
              data={selectedDateAppointments}
              renderItem={renderAppointment}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.appointmentsList}
            />
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8f9fa",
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
    textAlign: "center",
    color: "#fff",
  },
  calendarCard: {
    marginTop: 110,
    marginHorizontal: 20,
    borderRadius: 12,
    padding: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  appointmentsSection: {
    flex: 1,
    padding: 20,
    backgroundColor: "#ffffff",
    margin: 20,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#2d4150",
    flex: 1,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  appointmentCount: {
    fontSize: 14,
    fontWeight: "500",
    color: "#007AFF",
    backgroundColor: "#E3F2FD",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  appointmentsList: {
    paddingBottom: 10,
  },
  noAppointments: {
    textAlign: "center",
    color: "#8e8e93",
    fontStyle: "italic",
    marginTop: 20,
  },
  appointmentCard: {
    backgroundColor: "#f8f9fa",
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    borderLeftWidth: 4,
    borderLeftColor: "#007AFF",
  },
  appointmentHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  appointmentFooter: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 8,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 12,
    fontWeight: "600",
  },
  appointmentName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#2d4150",
    marginBottom: 5,
  },
  appointmentTime: {
    fontSize: 14,
    color: "#007AFF",
    fontWeight: "500",
    marginBottom: 5,
  },
  appointmentProcedure: {
    fontSize: 14,
    color: "#3c3c43",
    marginBottom: 5,
  },
  appointmentPhone: {
    fontSize: 12,
    color: "#8e8e93",
  },
});
