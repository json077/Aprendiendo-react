import type { ComponentProps } from "react";
import Ionicons from "@expo/vector-icons/Ionicons";

export const TOOTH_SURFACES = [
  "oclusal",
  "mesial",
  "distal",
  "vestibular",
  "lingual",
] as const;

export type ToothSurface = (typeof TOOTH_SURFACES)[number];

export const TREATMENT_TYPES = [
  "caries",
  "resina",
  "corona",
  "endodoncia",
  "extraccion",
  "implante",
  "protesis",
] as const;

export type TreatmentType = (typeof TREATMENT_TYPES)[number];

export const CLINICAL_TOOTH_STATES = [
  "sano",
  "ausente",
  "erupcionado",
  "retenido",
  "fracturado",
] as const;

export type ClinicalToothState = (typeof CLINICAL_TOOTH_STATES)[number];

export type TreatmentCatalogEntry = {
  label: string;
  description: string;
  color: string;
  icon: ComponentProps<typeof Ionicons>["name"];
};

export const TREATMENT_CATALOG: Record<TreatmentType, TreatmentCatalogEntry> = {
  caries: {
    label: "Caries",
    description: "Lesión cariosa activa o cavitaria.",
    color: "#1E293B",
    icon: "alert-circle",
  },
  resina: {
    label: "Resina",
    description: "Restauración en resina compuesta.",
    color: "#2563EB",
    icon: "color-fill",
  },
  corona: {
    label: "Corona",
    description: "Corona protésica (metal-cerámica, zirconio, etc.).",
    color: "#CA8A04",
    icon: "disc",
  },
  endodoncia: {
    label: "Endodoncia",
    description: "Tratamiento de conducto radicular.",
    color: "#7C3AED",
    icon: "git-branch",
  },
  extraccion: {
    label: "Extracción",
    description: "Pieza extraída o indicada para exodoncia.",
    color: "#DC2626",
    icon: "remove-circle",
  },
  implante: {
    label: "Implante",
    description: "Implante osteointegrado.",
    color: "#0D9488",
    icon: "medical",
  },
  protesis: {
    label: "Prótesis",
    description: "Prótesis fija, removible o sobre implantes.",
    color: "#EA580C",
    icon: "construct",
  },
};

/** Prioridad visual cuando hay varias caras con capas (un solo mesh por diente). */
const TREATMENT_PRIORITY: TreatmentType[] = [
  "extraccion",
  "implante",
  "protesis",
  "corona",
  "endodoncia",
  "caries",
  "resina",
];

export type HistoryEntry = {
  id: string;
  tooth: string;
  surface: ToothSurface;
  type: TreatmentType;
  date: string;
  doctor: string;
  layersAfter: TreatmentType[];
};

export type ToothClinicalRecord = {
  clinicalState: ClinicalToothState;
  surfaces: Record<ToothSurface, TreatmentType[]>;
};

export type OdontogramState = {
  patientId?: string;
  teeth: Record<string, ToothClinicalRecord>;
  history: HistoryEntry[];
};

export function emptySurfaces(): Record<ToothSurface, TreatmentType[]> {
  return {
    oclusal: [],
    mesial: [],
    distal: [],
    vestibular: [],
    lingual: [],
  };
}

export function defaultToothRecord(): ToothClinicalRecord {
  return {
    clinicalState: "sano",
    surfaces: emptySurfaces(),
  };
}

export function createEmptyOdontogram(patientId?: string): OdontogramState {
  return {
    patientId,
    teeth: {},
    history: [],
  };
}

export function isUpperFdi(fdi: string): boolean {
  const n = Number(fdi);
  const q = Math.floor(n / 10);
  return q === 1 || q === 2;
}

export function surfaceLabel(
  surface: ToothSurface,
  fdi: string | null,
): string {
  if (surface !== "lingual") {
    const labels: Record<Exclude<ToothSurface, "lingual">, string> = {
      oclusal: "Oclusal",
      mesial: "Mesial",
      distal: "Distal",
      vestibular: "Vestibular",
    };
    return labels[surface];
  }
  if (fdi && isUpperFdi(fdi)) return "Palatino";
  return "Lingual";
}

export function pickPriorityTreatment(
  layersBySurface: Record<ToothSurface, TreatmentType[]>,
): TreatmentType | null {
  const tops: TreatmentType[] = [];
  for (const s of TOOTH_SURFACES) {
    const L = layersBySurface[s];
    if (L?.length) tops.push(L[L.length - 1]!);
  }
  if (!tops.length) return null;
  for (const t of TREATMENT_PRIORITY) {
    if (tops.includes(t)) return t;
  }
  return tops[0] ?? null;
}

export function toothEnamelBase(
  record: ToothClinicalRecord | undefined,
): string {
  if (!record) return "#E5E7EB";
  switch (record.clinicalState) {
    case "fracturado":
      return "#FED7AA";
    case "erupcionado":
      return "#DBEAFE";
    case "retenido":
      return "#E9D5FF";
    default:
      return "#E5E7EB";
  }
}

export function displayColorForTooth(
  record: ToothClinicalRecord | undefined,
): string {
  if (!record || record.clinicalState === "ausente") return "#94A3B8";
  const t = pickPriorityTreatment(record.surfaces);
  if (!t) return toothEnamelBase(record);
  return TREATMENT_CATALOG[t].color;
}

export function newHistoryId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
