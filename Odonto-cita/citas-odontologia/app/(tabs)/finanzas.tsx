import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { useContext, useEffect, useMemo, useState } from "react";
import {
    FlatList,
    Image,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import AppPressable from "../../components/AppPressable";
import Animated, {
    FadeInDown,
    FadeInRight,
    FadeOutLeft,
    LinearTransition,
    useAnimatedProps,
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from "react-native-reanimated";
import Svg, { Circle, G } from "react-native-svg";
import { AppointmentContext } from "../../context/AppointmentContext";
import { ThemeContext } from "../../context/ThemeContext";

type FilterType = "day" | "week" | "month" | "year";
type Gasto = {
  id: string;
  nombre: string;
  monto: number;
  fecha: string;
  categoria: "Fijo" | "Variable" | "Insumos" | "Otros";
};
const EMPTY_APPOINTMENTS: any[] = [];
const GASTOS_STORAGE_KEY = "finanzas_gastos";
const CATEGORIAS_GASTO: Gasto["categoria"][] = [
  "Fijo",
  "Variable",
  "Insumos",
  "Otros",
];
const WEEK_DAY_LABELS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const WEEKDAY_LABELS = ["Lun", "Mar", "Mié", "Jue", "Vie"];
const YEAR_MONTH_LABELS = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];
const PIE_RADIUS = 46;
const PIE_STROKE = 18;
const PIE_CIRCUMFERENCE = 2 * Math.PI * PIE_RADIUS;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const toStartOfDay = (date: Date) => {
  const normalized = new Date(date);
  normalized.setHours(0, 0, 0, 0);
  return normalized;
};

const parseAppointmentDate = (value: string) => {
  const parts = value.split("-");
  return toStartOfDay(
    new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])),
  );
};

const getWeekStart = (baseDate: Date) => {
  const monday = toStartOfDay(baseDate);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return monday;
};

const isDateInsideFilter = (date: Date, filter: FilterType, baseDate: Date) => {
  const normalizedDate = toStartOfDay(date);
  const base = toStartOfDay(baseDate);

  if (filter === "day") {
    return normalizedDate.getTime() === base.getTime();
  }

  if (filter === "week") {
    const weekStart = getWeekStart(base);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    return normalizedDate >= weekStart && normalizedDate <= weekEnd;
  }

  if (filter === "month") {
    return (
      normalizedDate.getMonth() === base.getMonth() &&
      normalizedDate.getFullYear() === base.getFullYear()
    );
  }

  return normalizedDate.getFullYear() === base.getFullYear();
};

export default function Finanzas() {
  const context = useContext(AppointmentContext);
  const { colors, theme } = useContext(ThemeContext);
  const isDark = theme === "dark";
  const [filter, setFilter] = useState<FilterType>("week");
  const [selectedBar, setSelectedBar] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<"ganancias" | "gastos">("ganancias");
  const [gastos, setGastos] = useState<Gasto[]>([]);
  const [nuevoGasto, setNuevoGasto] = useState({
    nombre: "",
    monto: "",
    categoria: "Otros" as Gasto["categoria"],
  });
  const [editingGasto, setEditingGasto] = useState<Gasto | null>(null);
  const [editGastoForm, setEditGastoForm] = useState({
    nombre: "",
    monto: "",
    categoria: "Otros" as Gasto["categoria"],
  });
  const [showEditModal, setShowEditModal] = useState(false);
  const appointments = context?.appointments ?? EMPTY_APPOINTMENTS;
  const updatePaymentStatus = context?.updatePaymentStatus ?? (() => {});
  const selectedFontConfig = context?.selectedFontConfig ?? {
    titleFont: "Poppins-Bold",
    bodyFont: "Inter-Regular",
  };

  const chartData = useMemo(() => {
    const baseDate = new Date();
    const grouped: Record<string, number> = {};

    if (filter === "day") {
      grouped["Hoy"] = 0;
    } else if (filter === "week") {
      WEEKDAY_LABELS.forEach((d) => (grouped[d] = 0));
    } else if (filter === "month") {
      for (let i = 1; i <= 5; i++) grouped[`Sem ${i}`] = 0;
    } else if (filter === "year") {
      YEAR_MONTH_LABELS.forEach((m) => (grouped[m] = 0));
    }

    appointments.forEach((a: any) => {
      if (!a.paid) return;

      const cleanDate = parseAppointmentDate(a.date);
      if (!isDateInsideFilter(cleanDate, filter, baseDate)) return;
      let key = "";

      if (filter === "day") {
        key = "Hoy";
      } else if (filter === "week") {
        const dayOfWeek = cleanDate.getDay(); // 0 = Domingo, 6 = Sábado
        if (dayOfWeek >= 1 && dayOfWeek <= 5) {
          // Lunes (1) a Viernes (5)
          const weekIndex = dayOfWeek - 1; // 0 = Lunes, 4 = Viernes
          key = WEEKDAY_LABELS[weekIndex];
        } else {
          return; // Ignorar fines de semana
        }
      } else if (filter === "month") {
        let week = Math.ceil(cleanDate.getDate() / 7);
        if (week > 5) week = 5;
        key = `Sem ${week}`;
      } else if (filter === "year") {
        key = YEAR_MONTH_LABELS[cleanDate.getMonth()];
      }

      grouped[key] += a.payment;
    });

    return {
      labels: Object.keys(grouped),
      data: Object.values(grouped),
    };
  }, [appointments, filter]);

  const pendingAppointments = appointments.filter((a: any) => !a.paid);

  const total = appointments
    .filter((a: any) => a.paid)
    .reduce((sum: number, a: any) => sum + a.payment, 0);

  const max = Math.max(...(chartData.data as number[]), 1);
  const dynamicTotal = useMemo(() => {
    const baseDate = new Date();
    return appointments.reduce((sum: number, a: any) => {
      if (!a.paid) return sum;
      const appointmentDate = parseAppointmentDate(a.date);
      if (!isDateInsideFilter(appointmentDate, filter, baseDate)) return sum;
      return sum + a.payment;
    }, 0);
  }, [appointments, filter]);

  const gastosFiltrados = useMemo(() => {
    const baseDate = new Date();
    return gastos.filter((gasto) => {
      const gastoDate = toStartOfDay(new Date(gasto.fecha));
      return isDateInsideFilter(gastoDate, filter, baseDate);
    });
  }, [gastos, filter]);
  const totalGastos = gastosFiltrados.reduce((sum, g) => sum + g.monto, 0);
  const totalGeneral = dynamicTotal - totalGastos;
  const baseTotal = dynamicTotal + totalGastos;
  const porcentajeGastos = baseTotal ? (totalGastos / baseTotal) * 100 : 0;
  const porcentajeIngresos = baseTotal ? (dynamicTotal / baseTotal) * 100 : 0;
  const gastoStatsPorCategoria = useMemo(() => {
    const map = CATEGORIAS_GASTO.reduce(
      (acc, categoria) => {
        acc[categoria] = 0;
        return acc;
      },
      {} as Record<Gasto["categoria"], number>,
    );
    gastosFiltrados.forEach((gasto) => {
      map[gasto.categoria] += gasto.monto;
    });
    return map;
  }, [gastosFiltrados]);
  const categoriaPrincipal = useMemo(() => {
    return CATEGORIAS_GASTO.reduce(
      (top, categoria) => {
        return gastoStatsPorCategoria[categoria] > gastoStatsPorCategoria[top]
          ? categoria
          : top;
      },
      "Otros" as Gasto["categoria"],
    );
  }, [gastoStatsPorCategoria]);
  const promedioGasto = gastosFiltrados.length
    ? totalGastos / gastosFiltrados.length
    : 0;

  const pieScale = useSharedValue(0.9);
  const gastoProgress = useSharedValue(
    Math.max(0, Math.min(1, porcentajeGastos / 100)),
  );
  const pieAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pieScale.value }],
  }));
  const gastoArcAnimatedProps = useAnimatedProps(() => ({
    strokeDashoffset: PIE_CIRCUMFERENCE * (1 - gastoProgress.value),
  }));

  useEffect(() => {
    pieScale.value = 0.9;
    pieScale.value = withTiming(1, { duration: 350 });
    gastoProgress.value = withTiming(
      Math.max(0, Math.min(1, porcentajeGastos / 100)),
      { duration: 600 },
    );
  }, [
    gastoProgress,
    pieScale,
    porcentajeGastos,
    totalGastos,
    dynamicTotal,
    viewMode,
  ]);

  useEffect(() => {
    const loadGastos = async () => {
      try {
        const raw = await AsyncStorage.getItem(GASTOS_STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const normalized = parsed.map((item) => ({
            ...item,
            categoria: CATEGORIAS_GASTO.includes(item.categoria)
              ? item.categoria
              : "Otros",
          }));
          setGastos(normalized);
        }
      } catch {
        // ignore load errors
      }
    };
    loadGastos();
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(GASTOS_STORAGE_KEY, JSON.stringify(gastos)).catch(
      () => {},
    );
  }, [gastos]);

  const agregarGasto = () => {
    const montoNormalizado = Number(nuevoGasto.monto.replace(",", "."));
    if (
      !nuevoGasto.nombre.trim() ||
      !Number.isFinite(montoNormalizado) ||
      montoNormalizado <= 0
    )
      return;

    setGastos([
      ...gastos,
      {
        id: Date.now().toString(),
        nombre: nuevoGasto.nombre.trim(),
        monto: montoNormalizado,
        fecha: new Date().toISOString(),
        categoria: nuevoGasto.categoria,
      },
    ]);

    setNuevoGasto({ nombre: "", monto: "", categoria: "Otros" });
  };

  const editarGasto = () => {
    const montoNormalizado = Number(editGastoForm.monto.replace(",", "."));
    if (
      !editingGasto ||
      !editGastoForm.nombre.trim() ||
      !Number.isFinite(montoNormalizado) ||
      montoNormalizado <= 0
    )
      return;

    setGastos(
      gastos.map((gasto) =>
        gasto.id === editingGasto.id
          ? {
              ...gasto,
              nombre: editGastoForm.nombre.trim(),
              monto: montoNormalizado,
              categoria: editGastoForm.categoria,
            }
          : gasto,
      ),
    );

    setShowEditModal(false);
    setEditingGasto(null);
    setEditGastoForm({ nombre: "", monto: "", categoria: "Otros" });
  };

  const eliminarGasto = (id: string) => {
    setGastos(gastos.filter((gasto) => gasto.id !== id));
  };

  const openEditModal = (gasto: Gasto) => {
    setEditingGasto(gasto);
    setEditGastoForm({
      nombre: gasto.nombre,
      monto: gasto.monto.toString(),
      categoria: gasto.categoria,
    });
    setShowEditModal(true);
  };

  const AnimatedBar = ({ value, label, index }: any) => {
    const height = useSharedValue(0);

    useEffect(() => {
      height.value = withTiming((value / max) * 140, { duration: 700 });
    });

    const animatedStyle = useAnimatedStyle(() => ({
      height: height.value,
    }));

    const isActive = selectedBar === index;

    return (
      <AppPressable
        onPress={() => setSelectedBar(index)}
        style={styles.barWrapper}
      >
        {isActive && (
          <View style={[styles.tooltip, { backgroundColor: colors.card }]}>
            <Text style={[styles.tooltipText, { color: colors.text }]}>
              {label}: ${value.toFixed(2)}
            </Text>
          </View>
        )}

        {value > 0 && <Text style={styles.topValue}>${value}</Text>}

        <Animated.View
          style={[
            styles.bar,
            animatedStyle,
            {
              backgroundColor:
                value === max ? "#22C55E" : value > 0 ? "#F59E0B" : "#D1D5DB",
            },
          ]}
        />

        <Text style={[styles.label, { color: colors.subText }]}>{label}</Text>
      </AppPressable>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={[colors.gradientTop, colors.gradientBottom]}
        style={styles.header}
      >
        <Text
          style={[styles.title, { fontFamily: selectedFontConfig.titleFont }]}
        >
          Finanzas
        </Text>
      </LinearGradient>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.toggleContainer}>
          <AppPressable
            style={[
              styles.toggleBtn,
              { backgroundColor: isDark ? "#1E293B" : "#CBD5E1" },
              viewMode === "ganancias" && styles.activeToggle,
            ]}
            onPress={() => setViewMode("ganancias")}
          >
            <Text style={styles.toggleText}>Ganancias</Text>
          </AppPressable>

          <AppPressable
            style={[
              styles.toggleBtn,
              { backgroundColor: isDark ? "#1E293B" : "#CBD5E1" },
              viewMode === "gastos" && styles.activeToggle,
            ]}
            onPress={() => setViewMode("gastos")}
          >
            <Text style={styles.toggleText}>Gastos</Text>
          </AppPressable>
        </View>

        {viewMode === "ganancias" ? (
          <>
            <Animated.View
              entering={FadeInDown}
              style={[styles.totalCard, { backgroundColor: colors.card }]}
            >
              <Text style={[styles.totalLabel, { color: colors.subText }]}>
                Total Ganado
              </Text>
              <Text style={styles.totalAmount}>${total.toFixed(2)}</Text>
            </Animated.View>

            <View
              style={[styles.chartContainer, { backgroundColor: colors.card }]}
            >
              <View style={styles.chartHeader} />
              <View style={styles.chartBox}>
                <View style={styles.grid}>
                  {[...Array(5)].map((_, i) => (
                    <View
                      key={i}
                      style={[
                        styles.gridLine,
                        { backgroundColor: isDark ? "#334155" : "#E5E7EB" },
                      ]}
                    />
                  ))}
                </View>

                <View style={styles.barsRow}>
                  {chartData.labels.map((label: string, index: number) => (
                    <AnimatedBar
                      key={index}
                      label={label}
                      value={(chartData.data as number[])[index]}
                      index={index}
                    />
                  ))}
                </View>
              </View>
            </View>

            <View
              style={[
                styles.earningsContainer,
                { backgroundColor: colors.card },
              ]}
            >
              <Text
                style={[
                  styles.earningsText,
                  { fontFamily: selectedFontConfig.titleFont },
                ]}
              >
                Ganancia:{" "}
                {filter === "day"
                  ? "Hoy"
                  : filter === "week"
                    ? "Semana"
                    : filter === "month"
                      ? "Mes"
                      : "Año"}
                : ${dynamicTotal.toFixed(2)}
              </Text>
            </View>

            <View style={styles.filters}>
              {["day", "week", "month", "year"].map((f) => (
                <AppPressable
                  key={f}
                  onPress={() => setFilter(f as FilterType)}
                  style={[
                    styles.filterBtn,
                    { backgroundColor: isDark ? "#1E293B" : "#E0E7FF" },
                    filter === f && styles.activeFilter,
                  ]}
                >
                  <Text
                    style={[
                      filter === f ? styles.activeText : styles.text,
                      filter !== f && {
                        color: isDark ? colors.subText : "#111827",
                      },
                    ]}
                  >
                    {f === "day"
                      ? "Día"
                      : f === "week"
                        ? "Semana"
                        : f === "month"
                          ? "Mes"
                          : "Año"}
                  </Text>
                </AppPressable>
              ))}
            </View>

            {pendingAppointments.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={[styles.emptyText, { color: colors.subText }]}>
                  No hay pagos pendientes
                </Text>
              </View>
            ) : (
              <FlatList
                data={pendingAppointments}
                scrollEnabled={false}
                keyExtractor={(item) => item.id}
                renderItem={({ item, index }) => (
                  <Animated.View
                    entering={FadeInDown.delay(index * 60)}
                    style={[styles.row, { backgroundColor: colors.card }]}
                  >
                    <View>
                      <Text style={[styles.name, { color: colors.text }]}>
                        {item.name}
                      </Text>
                      <Text style={[styles.date, { color: colors.subText }]}>
                        {item.date}
                      </Text>
                    </View>

                    <View style={{ alignItems: "flex-end" }}>
                      <Text style={styles.amount}>
                        ${item.payment.toFixed(2)}
                      </Text>

                      <AppPressable
                        style={styles.payButton}
                        onPress={() => {
                          updatePaymentStatus(item.id, true);
                        }}
                      >
                        <Text style={styles.payButtonText}>Pagar</Text>
                      </AppPressable>
                    </View>
                  </Animated.View>
                )}
              />
            )}
          </>
        ) : (
          <>
            <View style={[styles.statsCard, { backgroundColor: colors.card }]}>
              <View style={styles.statCol}>
                <Text style={[styles.statLabel, { color: colors.subText }]}>
                  Gastos
                </Text>
                <Text style={styles.statExpense}>
                  ${totalGastos.toFixed(2)}
                </Text>
              </View>
              <View
                style={[
                  styles.statDivider,
                  { backgroundColor: isDark ? "#334155" : "#E2E8F0" },
                ]}
              />
              <View style={styles.statCol}>
                <Text style={[styles.statLabel, { color: colors.subText }]}>
                  Ingresos
                </Text>
                <Text style={styles.statIncome}>
                  ${dynamicTotal.toFixed(2)}
                </Text>
              </View>
              <View
                style={[
                  styles.statDivider,
                  { backgroundColor: isDark ? "#334155" : "#E2E8F0" },
                ]}
              />
              <View style={styles.statCol}>
                <Text style={[styles.statLabel, { color: colors.subText }]}>
                  Total
                </Text>
                <Text style={styles.statTotal}>${totalGeneral.toFixed(2)}</Text>
              </View>
            </View>

            <View style={[styles.card, { backgroundColor: colors.card }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Resumen Financiero
              </Text>

              <View style={styles.pieRow}>
                <Animated.View style={[styles.pieContainer, pieAnimatedStyle]}>
                  <Svg width={120} height={120}>
                    <G rotation="-90" origin="60,60">
                      <Circle
                        cx="60"
                        cy="60"
                        r={PIE_RADIUS}
                        stroke={isDark ? "#334155" : "#E2E8F0"}
                        strokeWidth={PIE_STROKE}
                        fill="none"
                      />
                      <Circle
                        cx="60"
                        cy="60"
                        r={PIE_RADIUS}
                        stroke="#F59E0B"
                        strokeWidth={PIE_STROKE}
                        fill="none"
                        strokeDasharray={PIE_CIRCUMFERENCE}
                        strokeDashoffset={0}
                        strokeLinecap="round"
                      />
                      <AnimatedCircle
                        cx="60"
                        cy="60"
                        r={PIE_RADIUS}
                        stroke="#EF4444"
                        strokeWidth={PIE_STROKE}
                        fill="none"
                        strokeDasharray={PIE_CIRCUMFERENCE}
                        animatedProps={gastoArcAnimatedProps}
                        strokeLinecap="round"
                      />
                    </G>
                  </Svg>
                  <View
                    style={[styles.pieHole, { backgroundColor: colors.card }]}
                  >
                    <Text style={{ color: "#22C55E", fontWeight: "700" }}>
                      {porcentajeIngresos.toFixed(1)}%
                    </Text>
                  </View>
                </Animated.View>

                <View style={styles.legendCol}>
                  <View style={styles.legendRow}>
                    <View
                      style={[styles.legendDot, { backgroundColor: "#EF4444" }]}
                    />
                    <Text style={{ color: colors.subText, flex: 1 }}>
                      Gastos
                    </Text>
                    <Text style={{ color: colors.text }}>
                      ${totalGastos.toFixed(2)}
                    </Text>
                  </View>
                  <View style={styles.legendRow}>
                    <View
                      style={[styles.legendDot, { backgroundColor: "#F59E0B" }]}
                    />
                    <Text style={{ color: colors.subText, flex: 1 }}>
                      Ingresos
                    </Text>
                    <Text style={{ color: colors.text }}>
                      ${dynamicTotal.toFixed(2)}
                    </Text>
                  </View>
                  <View style={styles.legendRow}>
                    <View
                      style={[styles.legendDot, { backgroundColor: "#22C55E" }]}
                    />
                    <Text style={{ color: colors.subText, flex: 1 }}>
                      Total
                    </Text>
                    <Text style={{ color: colors.text }}>
                      ${totalGeneral.toFixed(2)}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            <View style={[styles.card, { backgroundColor: colors.card }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Agregar Gasto
              </Text>

              <View style={{ marginTop: 15 }} />
              <TextInput
                placeholder="Nombre del gasto"
                placeholderTextColor="#9CA3AF"
                style={[
                  styles.input,
                  {
                    color: colors.text,
                    backgroundColor: isDark ? "#0F172A" : "#F8FAFC",
                    borderColor: isDark ? "#334155" : "#E2E8F0",
                  },
                ]}
                value={nuevoGasto.nombre}
                onChangeText={(t) =>
                  setNuevoGasto({ ...nuevoGasto, nombre: t })
                }
              />

              <TextInput
                placeholder="Monto"
                placeholderTextColor="#9CA3AF"
                keyboardType="numeric"
                style={[
                  styles.input,
                  {
                    color: colors.text,
                    backgroundColor: isDark ? "#0F172A" : "#F8FAFC",
                    borderColor: isDark ? "#334155" : "#E2E8F0",
                  },
                ]}
                value={nuevoGasto.monto}
                onChangeText={(t) => setNuevoGasto({ ...nuevoGasto, monto: t })}
              />
              <Text style={[styles.categoryLabel, { color: colors.subText }]}>
                Categoría
              </Text>
              <View style={styles.categoryRow}>
                {CATEGORIAS_GASTO.map((categoria) => {
                  const active = nuevoGasto.categoria === categoria;
                  return (
                    <AppPressable
                      key={categoria}
                      onPress={() =>
                        setNuevoGasto({ ...nuevoGasto, categoria })
                      }
                      style={[
                        styles.categoryChip,
                        {
                          backgroundColor: active
                            ? "#2563EB"
                            : isDark
                              ? "#0F172A"
                              : "#EEF2FF",
                          borderColor: active
                            ? "#2563EB"
                            : isDark
                              ? "#334155"
                              : "#C7D2FE",
                        },
                      ]}
                    >
                      <Text
                        style={{
                          color: active ? "#fff" : colors.text,
                          fontSize: 12,
                          fontWeight: "600",
                        }}
                      >
                        {categoria}
                      </Text>
                    </AppPressable>
                  );
                })}
              </View>

              <AppPressable style={styles.addBtn} onPress={agregarGasto}>
                <Text style={{ color: "#fff" }}>Agregar</Text>
              </AppPressable>
            </View>

            <View style={[styles.card, { backgroundColor: colors.card }]}>
              <View style={styles.filters}>
                {["day", "week", "month", "year"].map((f) => (
                  <AppPressable
                    key={f}
                    onPress={() => setFilter(f as FilterType)}
                    style={[
                      styles.filterBtn,
                      { backgroundColor: isDark ? "#1E293B" : "#E0E7FF" },
                      filter === f && styles.activeFilter,
                    ]}
                  >
                    <Text
                      style={[
                        filter === f ? styles.activeText : styles.text,
                        filter !== f && {
                          color: isDark ? colors.subText : "#111827",
                        },
                      ]}
                    >
                      {f === "day"
                        ? "Día"
                        : f === "week"
                          ? "Semana"
                          : f === "month"
                            ? "Mes"
                            : "Año"}
                    </Text>
                  </AppPressable>
                ))}
              </View>
            </View>

            <View style={[styles.card, { backgroundColor: colors.card }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Resumen de Gastos
              </Text>
              <View style={styles.insightRow}>
                <Text style={{ color: colors.subText }}>
                  Categoría principal
                </Text>
                <Text style={{ color: colors.text, fontWeight: "700" }}>
                  {categoriaPrincipal}
                </Text>
              </View>
              <View style={styles.insightRow}>
                <Text style={{ color: colors.subText }}>
                  Promedio por gasto
                </Text>
                <Text style={{ color: "#EF4444", fontWeight: "700" }}>
                  ${promedioGasto.toFixed(2)}
                </Text>
              </View>
              {CATEGORIAS_GASTO.map((categoria) => {
                const montoCategoria = gastoStatsPorCategoria[categoria];
                const percent =
                  totalGastos > 0 ? (montoCategoria / totalGastos) * 100 : 0;
                return (
                  <View key={categoria} style={styles.categoryStatBlock}>
                    <View style={styles.insightRow}>
                      <Text style={{ color: colors.text, fontSize: 12 }}>
                        {categoria}
                      </Text>
                      <Text style={{ color: colors.subText, fontSize: 12 }}>
                        ${montoCategoria.toFixed(2)} ({percent.toFixed(0)}%)
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.progressBg,
                        { backgroundColor: isDark ? "#1E293B" : "#E2E8F0" },
                      ]}
                    >
                      <View
                        style={[styles.progressFill, { width: `${percent}%` }]}
                      />
                    </View>
                  </View>
                );
              })}
            </View>

            <Text
              style={[
                styles.sectionTitle,
                { color: colors.text, marginBottom: 8 },
              ]}
            >
              Lista de Gastos
            </Text>
            <FlatList
              data={gastosFiltrados}
              scrollEnabled={false}
              keyExtractor={(item) => item.id}
              renderItem={({ item, index }) => (
                <Animated.View
                  entering={FadeInRight.delay(index * 50).springify()}
                  exiting={FadeOutLeft.duration(200)}
                  layout={LinearTransition.springify().damping(14)}
                  style={[
                    styles.row,
                    styles.expenseRow,
                    { backgroundColor: colors.card },
                  ]}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 10,
                      flex: 1,
                    }}
                  >
                    <View style={styles.expenseIconWrap}>
                      <Text style={{ color: "#fff", fontSize: 14 }}>G</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.text, fontWeight: "600" }}>
                        {item.nombre}
                      </Text>
                      <Text style={{ color: colors.subText, fontSize: 12 }}>
                        {new Date(item.fecha).toISOString().split("T")[0]}
                      </Text>
                      <View style={styles.expenseMetaRow}>
                        <View
                          style={[
                            styles.expenseCategoryPill,
                            { backgroundColor: isDark ? "#172554" : "#DBEAFE" },
                          ]}
                        >
                          <Text
                            style={{
                              color: isDark ? "#BFDBFE" : "#1D4ED8",
                              fontSize: 11,
                              fontWeight: "700",
                            }}
                          >
                            {item.categoria}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <Text
                      style={{
                        color: "#EF4444",
                        fontWeight: "700",
                        marginRight: 8,
                      }}
                    >
                      -${item.monto.toFixed(2)}
                    </Text>
                    <AppPressable
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        backgroundColor: isDark ? "#334155" : "#E2E8F0",
                        justifyContent: "center",
                        alignItems: "center",
                      }}
                      onPress={() => openEditModal(item)}
                    >
                      <Text style={{ fontSize: 16 }}>{"\u270f\ufe0f"}</Text>
                    </AppPressable>
                    <AppPressable
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        backgroundColor: isDark ? "#334155" : "#E2E8F0",
                        justifyContent: "center",
                        alignItems: "center",
                      }}
                      onPress={() => eliminarGasto(item.id)}
                    >
                      <Image
                        source={require("./icons/basura.png")}
                        style={{
                          width: 16,
                          height: 16,
                          tintColor: isDark ? "#FFFFFF" : undefined,
                        }}
                      />
                    </AppPressable>
                  </View>
                </Animated.View>
              )}
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <Text style={[styles.emptyText, { color: colors.subText }]}>
                    No hay gastos registrados
                  </Text>
                </View>
              }
            />
          </>
        )}
      </ScrollView>

      {/* MODAL EDITAR GASTO */}
      <Modal visible={showEditModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              Editar Gasto
            </Text>

            <TextInput
              style={[
                styles.modalInput,
                {
                  color: colors.text,
                  borderColor: isDark ? "#334155" : "#CBD5F5",
                },
              ]}
              value={editGastoForm.nombre}
              onChangeText={(t) =>
                setEditGastoForm({ ...editGastoForm, nombre: t })
              }
              placeholder="Nombre del gasto"
              placeholderTextColor={colors.subText}
            />

            <TextInput
              style={[
                styles.modalInput,
                {
                  color: colors.text,
                  borderColor: isDark ? "#334155" : "#CBD5F5",
                },
              ]}
              value={editGastoForm.monto}
              onChangeText={(t) =>
                setEditGastoForm({ ...editGastoForm, monto: t })
              }
              placeholder="Monto"
              keyboardType="numeric"
              placeholderTextColor={colors.subText}
            />
            <Text style={[styles.categoryLabel, { color: colors.subText }]}>
              Categoría
            </Text>
            <View style={styles.categoryRow}>
              {CATEGORIAS_GASTO.map((categoria) => {
                const active = editGastoForm.categoria === categoria;
                return (
                  <AppPressable
                    key={categoria}
                    onPress={() =>
                      setEditGastoForm({ ...editGastoForm, categoria })
                    }
                    style={[
                      styles.categoryChip,
                      {
                        backgroundColor: active
                          ? "#2563EB"
                          : isDark
                            ? "#0F172A"
                            : "#EEF2FF",
                        borderColor: active
                          ? "#2563EB"
                          : isDark
                            ? "#334155"
                            : "#C7D2FE",
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: active ? "#fff" : colors.text,
                        fontSize: 12,
                        fontWeight: "600",
                      }}
                    >
                      {categoria}
                    </Text>
                  </AppPressable>
                );
              })}
            </View>

            <View style={styles.modalActions}>
              <AppPressable
                style={[
                  styles.cancelBtn,
                  { backgroundColor: isDark ? "#334155" : "#E5E7EB" },
                ]}
                onPress={() => {
                  setShowEditModal(false);
                  setEditingGasto(null);
                  setEditGastoForm({
                    nombre: "",
                    monto: "",
                    categoria: "Otros",
                  });
                }}
              >
                <Text style={{ color: isDark ? "#E5E7EB" : "#1E293B" }}>
                  Cancelar
                </Text>
              </AppPressable>

              <AppPressable
                style={[styles.saveBtn, { backgroundColor: "#22C55E" }]}
                onPress={editarGasto}
              >
                <Text style={{ color: "#fff" }}>Guardar</Text>
              </AppPressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: "#F4F7FE" },
  scrollContent: {
    paddingBottom: 24,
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
    marginHorizontal: -20,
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
  totalCard: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 16,
    alignItems: "center",
    marginVertical: 15,
    marginTop: 10,
  },
  totalLabel: { color: "#64748B" },
  totalAmount: { fontSize: 28, fontWeight: "bold", color: "#22C55E" },
  chartContainer: {
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 16,
  },
  chartHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  chartTotal: { fontSize: 14, fontWeight: "600", color: "#22C55E" },
  sectionTitle: { fontWeight: "700" },
  chartBox: { height: 160, justifyContent: "flex-end" },
  grid: {
    position: "absolute",
    width: "100%",
    height: 140,
    justifyContent: "space-between",
  },
  gridLine: { height: 1, backgroundColor: "#E5E7EB" },
  barsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    height: 140,
  },
  barWrapper: { flex: 1, alignItems: "center" },
  bar: { width: 18, borderRadius: 10 },
  label: { marginTop: 6, fontSize: 11, color: "#64748B" },
  topValue: {
    fontSize: 11,
    fontWeight: "600",
    marginBottom: 4,
    color: "#22C55E",
  },
  tooltip: {
    position: "absolute",
    top: -45,
    left: "50%",
    transform: [{ translateX: -40 }],
    backgroundColor: "#fff",
    padding: 8,
    borderRadius: 8,
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    zIndex: 1000,
    minWidth: 80,
    alignItems: "center",
  },
  tooltipText: { fontSize: 11, fontWeight: "600" },
  filters: { flexDirection: "row", marginVertical: 10 },
  filterBtn: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 0,
    borderRadius: 10,
    backgroundColor: "#E0E7FF",
    marginHorizontal: 4,
    alignItems: "center",
    height: 40,
    justifyContent: "center",
  },
  activeFilter: {
    backgroundColor: "#2F80ED",
    height: 40,
  },
  text: { fontSize: 12, fontWeight: "600", textAlign: "center" },
  activeText: { color: "#fff", fontWeight: "600", textAlign: "center" },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 12,
    marginBottom: 10,
  },
  name: { fontWeight: "600" },
  date: { fontSize: 12, color: "#64748B" },
  amount: { fontWeight: "bold", color: "#22C55E" },
  payButton: {
    marginTop: 6,
    backgroundColor: "#22C55E",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  payButtonText: { color: "#fff", fontSize: 12, fontWeight: "600" },
  emptyContainer: { marginTop: 40, alignItems: "center" },
  emptyText: { fontSize: 16, color: "#64748B" },
  earningsContainer: {
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 16,
    marginVertical: 10,
    alignItems: "center",
  },
  earningsText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#22C55E",
  },
  toggleContainer: {
    flexDirection: "row",
    marginTop: 100,
    marginBottom: 10,
  },
  toggleBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    marginHorizontal: 5,
    alignItems: "center",
  },
  activeToggle: {
    backgroundColor: "#2F80ED",
  },
  toggleText: {
    color: "#fff",
    fontWeight: "600",
  },
  card: {
    borderRadius: 16,
    padding: 15,
    marginBottom: 12,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  addBtn: {
    backgroundColor: "#22C55E",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  categoryLabel: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 8,
  },
  categoryRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 10,
  },
  categoryChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  pieContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 8,
    width: 120,
    height: 120,
  },
  pie: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 20,
  },
  statsCard: {
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 8,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
  },
  statCol: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  statDivider: {
    width: 1,
    height: 36,
  },
  statLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  statExpense: {
    color: "#EF4444",
    fontWeight: "700",
    fontSize: 18,
  },
  statIncome: {
    color: "#F59E0B",
    fontWeight: "700",
    fontSize: 18,
  },
  statTotal: {
    color: "#22C55E",
    fontWeight: "700",
    fontSize: 18,
  },
  pieRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
  },
  pieTrack: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#EF4444",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  pieFill: {
    position: "absolute",
    width: 120,
    height: 120,
    borderRadius: 60,
    borderTopWidth: 60,
    borderRightWidth: 60,
    borderBottomWidth: 60,
    borderLeftWidth: 60,
    borderTopColor: "#F59E0B",
    borderRightColor: "transparent",
    borderBottomColor: "transparent",
    borderLeftColor: "transparent",
  },
  pieHole: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    position: "absolute",
  },
  legendCol: {
    flex: 1,
    marginLeft: 14,
    gap: 8,
  },
  legendRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  expenseIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#DC2626",
    alignItems: "center",
    justifyContent: "center",
  },
  expenseRow: {
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.18)",
  },
  expenseMetaRow: {
    marginTop: 6,
    flexDirection: "row",
  },
  expenseCategoryPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  insightRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
  },
  categoryStatBlock: {
    marginTop: 10,
  },
  progressBg: {
    width: "100%",
    height: 8,
    borderRadius: 999,
    marginTop: 5,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#EF4444",
    borderRadius: 999,
    minWidth: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 16,
    width: "90%",
    maxWidth: 320,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
    textAlign: "center",
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    fontSize: 16,
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },
  cancelBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    marginRight: 8,
  },
  saveBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    marginLeft: 8,
  },
});
