import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
    createContext,
    ReactNode,
    useCallback,
    useEffect,
    useState,
} from "react";

type Appointment = {
  id: string;
  name: string;
  phone: string;
  procedure: string;
  date: string;
  time: string;
  reminder?: string;
  payment: number;
  paid: boolean;
  status: "paid" | "pending" | "cancelled";
  comment?: string;
  gender?: string;
  avatar?: string;
  isOrthodontics?: boolean;
  examenRadiografico?: string[];
  habitos?: string[];
  diagnosticoDentario?: string;
  diagnosticoCefalometrico?: string;
  listaProblemas?: string;
  objetivosTratamiento?: string;
  planTratamiento?: string;
  interconsultasRealizadas?: string;
  hasAllergies?: boolean;
  allergiesDetail?: string;
  hasMedicalCondition?: boolean;
  medicalConditionDetail?: string;
};

export type Procedure = {
  id: string;
  name: string;
  price: number;
};

export type FontPresetKey =
  | "poppins-inter"
  | "montserrat-roboto"
  | "inter-inter"
  | "montserrat-poppins";

export type FontPreset = {
  key: FontPresetKey;
  title: string;
  subtitle: string;
  titleFont: string;
  bodyFont: string;
};

export const fontPresets: FontPreset[] = [
  {
    key: "poppins-inter",
    title: "Poppins + Inter",
    subtitle: "Moderna + Profesional (recomendada)",
    titleFont: "Poppins-Bold",
    bodyFont: "Inter-Regular",
  },
  {
    key: "montserrat-roboto",
    title: "Montserrat + Roboto",
    subtitle: "Profesional tipo clinica",
    titleFont: "Montserrat-Bold",
    bodyFont: "Roboto-Regular",
  },
  {
    key: "inter-inter",
    title: "Inter + Inter",
    subtitle: "Minimalista moderno",
    titleFont: "Inter-Bold",
    bodyFont: "Inter-Regular",
  },
  {
    key: "montserrat-poppins",
    title: "Montserrat + Poppins",
    subtitle: "Elegante + diferenciada",
    titleFont: "Montserrat-Bold",
    bodyFont: "Poppins-Regular",
  },
];

type ContextType = {
  appointments: Appointment[];
  procedures: Procedure[];
  selectedFontPreset: FontPresetKey;
  selectedFontConfig: FontPreset;
  setFontPreset: (preset: FontPresetKey) => void;
  addAppointment: (appointment: Appointment) => void;
  deleteAppointment: (id: string) => void;
  updateAppointment: (id: string, updates: Partial<Appointment>) => void;
  updatePaymentStatus: (id: string, paid: boolean) => void;
  cancelPayment: (id: string) => void;
  markAsPaid: (id: string) => void;
  updateComment: (id: string, comment: string) => void;
  addProcedure: (procedure: Omit<Procedure, "id">) => void;
  updateProcedure: (id: string, updates: Omit<Procedure, "id">) => void;
  deleteProcedure: (id: string) => void;
  total: number;
  dailyStats: any;
};

const defaultProcedures: Procedure[] = [
  { id: "1", name: "Consulta inicial", price: 20 },
  { id: "2", name: "Limpieza dental", price: 30 },
  { id: "3", name: "Brackets metálicos", price: 600 },
  { id: "4", name: "Brackets estéticos", price: 800 },
  { id: "5", name: "Ajuste mensual", price: 25 },
  { id: "6", name: "Retenedores", price: 150 },
  { id: "7", name: "Blanqueamiento", price: 120 },
];

export const AppointmentContext = createContext<ContextType>({
  appointments: [],
  procedures: defaultProcedures,
  selectedFontPreset: "poppins-inter",
  selectedFontConfig: fontPresets[0],
  setFontPreset: () => {},
  addAppointment: () => {},
  deleteAppointment: () => {},
  updateAppointment: () => {},
  updatePaymentStatus: () => {},
  cancelPayment: () => {},
  markAsPaid: () => {},
  updateComment: () => {},
  addProcedure: () => {},
  updateProcedure: () => {},
  deleteProcedure: () => {},
  total: 0,
  dailyStats: {},
});

export const AppointmentProvider = ({ children }: { children: ReactNode }) => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [procedures, setProcedures] = useState<Procedure[]>(defaultProcedures);
  const [selectedFontPreset, setSelectedFontPreset] =
    useState<FontPresetKey>("poppins-inter");
  const [total, setTotal] = useState(0);
  const [dailyStats, setDailyStats] = useState({});
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        const data = await AsyncStorage.getItem("appointments");
        if (data !== null) {
          const parsed = JSON.parse(data);
          const typedAppointments = parsed.map((apt: any) => ({
            ...apt,
            status: apt.status || ("pending" as const),
          }));
          setAppointments(typedAppointments);
        }

        const savedProcedures = await AsyncStorage.getItem("procedures");
        if (savedProcedures !== null) {
          setProcedures(JSON.parse(savedProcedures));
        }

        const savedFontPreset = await AsyncStorage.getItem("fontPreset");
        if (savedFontPreset !== null) {
          const preset = savedFontPreset as FontPresetKey;
          const exists = fontPresets.some((item) => item.key === preset);
          if (exists) {
            setSelectedFontPreset(preset);
          }
        }
      } catch (error) {
        console.log("Error cargando:", error);
      } finally {
        setIsLoaded(true);
      }
    };

    loadData();
  }, []);

  const calculateStats = useCallback(() => {
    let totalMoney = 0;
    let daily: any = {};

    appointments.forEach((item: Appointment) => {
      if (item.paid) {
        totalMoney += item.payment;
      }

      if (!daily[item.date]) {
        daily[item.date] = {
          count: 0,
          money: 0,
        };
      }

      daily[item.date].count += 1;
      if (item.paid) {
        daily[item.date].money += item.payment;
      }
    });

    setTotal(totalMoney);
    setDailyStats(daily);
  }, [appointments]);

  useEffect(() => {
    if (!isLoaded) return;

    const saveData = async () => {
      try {
        await AsyncStorage.setItem(
          "appointments",
          JSON.stringify(appointments),
        );
        await AsyncStorage.setItem("procedures", JSON.stringify(procedures));
        await AsyncStorage.setItem("fontPreset", selectedFontPreset);
      } catch (error) {
        console.log("Error guardando:", error);
      }
    };

    saveData();
    calculateStats();
  }, [appointments, procedures, selectedFontPreset, isLoaded, calculateStats]);

  const selectedFontConfig =
    fontPresets.find((item) => item.key === selectedFontPreset) ||
    fontPresets[0];

  const addAppointment = (appointment: Appointment) => {
    setAppointments((prev) => [...prev, appointment]);
  };

  const deleteAppointment = (id: string) => {
    setAppointments((prev) => prev.filter((a) => a.id !== id));
  };

  const updatePaymentStatus = (id: string, paid: boolean) => {
    setAppointments((prev) =>
      prev.map((apt) =>
        apt.id === id
          ? {
              ...apt,
              paid,
              status: paid ? ("paid" as const) : ("pending" as const),
            }
          : apt,
      ),
    );
  };

  const cancelPayment = (id: string) => {
    setAppointments((prev) =>
      prev.map((apt) =>
        apt.id === id
          ? {
              ...apt,
              status: "cancelled" as const,
            }
          : apt,
      ),
    );
  };

  const markAsPaid = (id: string) => {
    setAppointments((prev) =>
      prev.map((apt) =>
        apt.id === id
          ? {
              ...apt,
              paid: true,
              status: "paid" as const,
            }
          : apt,
      ),
    );
  };

  const updateAppointment = (id: string, updated: Partial<Appointment>) => {
    setAppointments((prev) =>
      prev.map((a) => (a.id === id ? { ...a, ...updated } : a)),
    );
  };

  const updateComment = (id: string, comment: string) => {
    setAppointments((prev) =>
      prev.map((apt) => (apt.id === id ? { ...apt, comment } : apt)),
    );
  };

  const addProcedure = (procedure: Omit<Procedure, "id">) => {
    setProcedures((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        name: procedure.name,
        price: procedure.price,
      },
    ]);
  };

  const updateProcedure = (id: string, updates: Omit<Procedure, "id">) => {
    setProcedures((prev) =>
      prev.map((procedure) =>
        procedure.id === id ? { ...procedure, ...updates } : procedure,
      ),
    );
  };

  const deleteProcedure = (id: string) => {
    setProcedures((prev) => prev.filter((procedure) => procedure.id !== id));
  };

  const setFontPreset = (preset: FontPresetKey) => {
    setSelectedFontPreset(preset);
  };

  return (
    <AppointmentContext.Provider
      value={{
        appointments,
        procedures,
        selectedFontPreset,
        selectedFontConfig,
        setFontPreset,
        addAppointment,
        deleteAppointment,
        updatePaymentStatus,
        cancelPayment,
        markAsPaid,
        updateComment,
        addProcedure,
        updateProcedure,
        deleteProcedure,
        updateAppointment,
        total,
        dailyStats,
      }}
    >
      {children}
    </AppointmentContext.Provider>
  );
};
