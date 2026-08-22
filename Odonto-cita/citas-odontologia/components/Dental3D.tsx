/* eslint-disable @typescript-eslint/no-require-imports --
   Metro/Expo solo empaqueta modelos .glb como assets estáticos con require(). */
/* eslint-disable react/no-unknown-property --
   react-three-fiber (<primitive>, <color>, luces) expone props de Three.js no estándar en DOM. */

import { Ionicons } from "@expo/vector-icons";
import { OrbitControls, useGLTF } from "@react-three/drei";
import { Canvas, ThreeEvent } from "@react-three/fiber";
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Mesh, MeshStandardMaterial, Object3D } from "three";
import { GLTF } from "three-stdlib";
import {
  CLINICAL_TOOTH_STATES,
  ClinicalToothState,
  HistoryEntry,
  OdontogramState,
  TOOTH_SURFACES,
  TREATMENT_CATALOG,
  ToothSurface,
  TreatmentType,
  createEmptyOdontogram,
  defaultToothRecord,
  displayColorForTooth,
  newHistoryId,
  surfaceLabel,
} from "./odontogramClinical";

export type SelectedTooth = {
  name: string;
  number: string;
  surface: ToothSurface | null;
};

export type OdontogramChangePayload = {
  odontogram: OdontogramState;
  lastEvent?: HistoryEntry;
};

type Dental3DProps = {
  patientId?: string;
  patientName?: string;
  doctorName?: string;
  initialOdontogram?: OdontogramState;
  onSelect?: (selected: SelectedTooth | null) => void;
  onOdontogramChange?: (payload: OdontogramChangePayload) => void;
};

/** Los 17 .glb viven en assets/dientes/ */
const TOOTH_ASSETS = {
  maxillary_canine: require("../assets/dientes/maxillary_canine.glb"),
  maxillary_first_premolar: require("../assets/dientes/maxillary_first_premolar.glb"),
  maxillary_lateral_incisor: require("../assets/dientes/maxillary_lateral_incisor.glb"),
  maxillary_second_premolar: require("../assets/dientes/maxillary_second_premolar.glb"),
  maxillaryleftcentralincisor: require("../assets/dientes/maxillaryleftcentralincisor.glb"),
  maxillary_first_molar: require("../assets/dientes/maxillary_first_molar.glb"),
  maxillary_first_molar_carabelli: require(
    "../assets/dientes/maxillary_first_molar_with_cusp_of_carabelli.glb",
  ),
  maxillary_second_molar: require("../assets/dientes/maxillary_second_molar.glb"),
  maxillary_third_molar: require("../assets/dientes/maxillary_third_molar.glb"),
  mandibular_first_premolar: require("../assets/dientes/mandibular_first_premolar.glb"),
  mandibular_left_canine: require("../assets/dientes/mandibular_left_canine.glb"),
  mandibular_left_lateral_incisor: require(
    "../assets/dientes/mandibular_left_lateral_incisor.glb",
  ),
  mandibularleftcentralincisor: require(
    "../assets/dientes/mandibularleftcentralincisor.glb",
  ),
  mandibular_left_second_premolar: require(
    "../assets/dientes/mandibular_left_second_premolar.glb",
  ),
  mandibular_first_molar: require("../assets/dientes/mandibular_first_molar.glb"),
  mandibular_second_molar: require("../assets/dientes/mandibular_second_molar.glb"),
  mandibular_third_molar: require("../assets/dientes/mandibular_third_molar.glb"),
} as const;

/** Modelo único de encías (un solo GLB para todo el arco). */
const ENCIA_ASSET = require("../assets/dientes/encias.glb");

type ToothAssetKey = keyof typeof TOOTH_ASSETS;

const ALL_ADULT_FDI: number[] = (() => {
  const list: number[] = [];
  for (let q = 1; q <= 4; q++) {
    for (let p = 1; p <= 8; p++) {
      list.push(q * 10 + p);
    }
  }
  return list;
})();

const TOOTH_SCENE_SCALE = 0.022;

/** Escala del GLB de encía; ajústala si tu encia.glb viene en otras unidades que los dientes. */
const GINGIVA_MODEL_SCALE = 0.32;

/** Lleva las piezas un poco hacia la cámara para que queden por delante de la encía al hacer clic. */
const TOOTH_FORWARD_Z_OFFSET = 0.02;

const asMesh = (object: Object3D): Mesh | null => {
  let current: Object3D | null = object;
  while (current) {
    if ((current as Mesh).isMesh) {
      return current as Mesh;
    }
    current = current.parent;
  }
  return null;
};

function upperAssetKey(position: number, quadrant: number): ToothAssetKey {
  switch (position) {
    case 1:
      return "maxillaryleftcentralincisor";
    case 2:
      return "maxillary_lateral_incisor";
    case 3:
      return "maxillary_canine";
    case 4:
      return "maxillary_first_premolar";
    case 5:
      return "maxillary_second_premolar";
    case 6:
      return quadrant === 2
        ? "maxillary_first_molar_carabelli"
        : "maxillary_first_molar";
    case 7:
      return "maxillary_second_molar";
    case 8:
      return "maxillary_third_molar";
    default:
      return "maxillary_first_molar";
  }
}

function lowerAssetKey(position: number): ToothAssetKey {
  switch (position) {
    case 1:
      return "mandibularleftcentralincisor";
    case 2:
      return "mandibular_left_lateral_incisor";
    case 3:
      return "mandibular_left_canine";
    case 4:
      return "mandibular_first_premolar";
    case 5:
      return "mandibular_left_second_premolar";
    case 6:
      return "mandibular_first_molar";
    case 7:
      return "mandibular_second_molar";
    case 8:
      return "mandibular_third_molar";
    default:
      return "mandibular_first_molar";
  }
}

function upperArchPlacement(quadrant: 1 | 2, position: number) {
  const t = (position - 1) / 7;
  const angleMin = 0.1;
  const angleMax = 1.12;
  const a = angleMin + t * (angleMax - angleMin);
  const rx = 0.46;
  const rz = 0.41;
  const y = 0.11;
  if (quadrant === 1) {
    return {
      x: -rx * Math.sin(a),
      y,
      z: -rz * Math.cos(a) + 0.04 + TOOTH_FORWARD_Z_OFFSET,
      rotY: -a + Math.PI / 2,
    };
  }
  return {
    x: rx * Math.sin(a),
    y,
    z: -rz * Math.cos(a) + 0.04 + TOOTH_FORWARD_Z_OFFSET,
    rotY: a - Math.PI / 2,
  };
}

function lowerArchPlacement(quadrant: 3 | 4, position: number) {
  const t = (position - 1) / 7;
  const angleMin = 0.14;
  const angleMax = 1.02;
  const a = angleMin + t * (angleMax - angleMin);
  const rx = 0.43;
  const rz = 0.36;
  const y = -0.09;
  const baseZ = -rz * Math.cos(a) - 0.02 + TOOTH_FORWARD_Z_OFFSET;
  if (quadrant === 4) {
    return {
      x: -rx * Math.sin(a),
      y,
      z: baseZ,
      rotY: -a + Math.PI / 2 + 0.06,
    };
  }
  return {
    x: rx * Math.sin(a),
    y,
    z: baseZ,
    rotY: a - Math.PI / 2 - 0.06,
  };
}

function getToothSpec(fdi: number): {
  assetKey: ToothAssetKey;
  mirrorX: boolean;
  position: [number, number, number];
  rotY: number;
} {
  const quadrant = Math.floor(fdi / 10);
  const position = fdi % 10;
  const mirrorX = quadrant === 1 || quadrant === 4;

  if (quadrant === 1 || quadrant === 2) {
    const p = upperArchPlacement(quadrant as 1 | 2, position);
    return {
      assetKey: upperAssetKey(position, quadrant),
      mirrorX,
      position: [p.x, p.y, p.z],
      rotY: p.rotY,
    };
  }

  const p = lowerArchPlacement(quadrant as 3 | 4, position);
  return {
    assetKey: lowerAssetKey(position),
    mirrorX,
    position: [p.x, p.y, p.z],
    rotY: p.rotY,
  };
}

/** Una sola malla de encías; se dibuja antes que los dientes y queda más atrás en Z. */
function EnciaModel() {
  const gltf = useGLTF(ENCIA_ASSET) as GLTF;

  const scene = useMemo(() => {
    const root = gltf.scene.clone(true);
    root.traverse((child: any) => {
      if (child.isMesh) {
        child.raycast = () => {};
        const mats = Array.isArray(child.material)
          ? child.material
          : [child.material];
        child.material = mats.map((m: any) => {
          const mat = m.clone();
          if (mat.color) mat.color.set("#E89CA5");
          return mat;
        });
      }
    });
    return root;
  }, [gltf]);

  return (
    <primitive
      object={scene}
      position={[0, 0, -0.025]}
      scale={GINGIVA_MODEL_SCALE}
    />
  );
}

function ToothInstance({
  gltf,
  fdi,
  mirrorX,
  position,
  rotY,
  scale,
  visible,
  displayColor,
  selected,
  onToothPress,
}: {
  gltf: GLTF;
  fdi: string;
  mirrorX: boolean;
  position: [number, number, number];
  rotY: number;
  scale: number;
  visible: boolean;
  displayColor: string;
  selected: boolean;
  onToothPress: (mesh: Mesh, fdi: string) => void;
}) {
  const root = useMemo(() => {
    const cloned = gltf.scene.clone(true);
    cloned.traverse((child: any) => {
      if (child.isMesh) {
        if (Array.isArray(child.material)) {
          child.material = child.material.map((m: any) => m.clone());
        } else if (child.material) {
          child.material = child.material.clone();
        }
        child.name = `Tooth_${fdi}`;
      }
    });
    return cloned;
  }, [gltf, fdi]);

  useLayoutEffect(() => {
    if (!visible) return;
    root.traverse((child: any) => {
      if (!child.isMesh || !child.material) return;
      const mats = Array.isArray(child.material)
        ? child.material
        : [child.material];
      mats.forEach((mat: MeshStandardMaterial) => {
        if (mat.color) mat.color.set(displayColor);
        if (mat.emissive) {
          if (selected) {
            mat.emissive.set("#FBBF24");
            mat.emissiveIntensity = 0.45;
          } else {
            mat.emissive.set("#000000");
            mat.emissiveIntensity = 0;
          }
        }
      });
    });
  }, [root, displayColor, selected, visible]);

  const sx = (mirrorX ? -1 : 1) * scale;
  if (!visible) return null;

  return (
    <primitive
      object={root}
      position={position}
      rotation={[0, rotY, 0]}
      scale={[sx, scale, scale]}
      onClick={(event: ThreeEvent<MouseEvent>) => {
        event.stopPropagation();
        const target = asMesh(event.object);
        if (target) {
          onToothPress(target, fdi);
        }
      }}
    />
  );
}

function ArchTeethFromParts({
  odontogram,
  selectedFdi,
  onToothPress,
}: {
  odontogram: OdontogramState;
  selectedFdi: string | null;
  onToothPress: (mesh: Mesh, fdi: string) => void;
}) {
  const maxillary_canine = useGLTF(TOOTH_ASSETS.maxillary_canine) as GLTF;
  const maxillary_first_premolar = useGLTF(
    TOOTH_ASSETS.maxillary_first_premolar,
  ) as GLTF;
  const maxillary_lateral_incisor = useGLTF(
    TOOTH_ASSETS.maxillary_lateral_incisor,
  ) as GLTF;
  const maxillary_second_premolar = useGLTF(
    TOOTH_ASSETS.maxillary_second_premolar,
  ) as GLTF;
  const maxillaryleftcentralincisor = useGLTF(
    TOOTH_ASSETS.maxillaryleftcentralincisor,
  ) as GLTF;
  const maxillary_first_molar = useGLTF(
    TOOTH_ASSETS.maxillary_first_molar,
  ) as GLTF;
  const maxillary_first_molar_carabelli = useGLTF(
    TOOTH_ASSETS.maxillary_first_molar_carabelli,
  ) as GLTF;
  const maxillary_second_molar = useGLTF(
    TOOTH_ASSETS.maxillary_second_molar,
  ) as GLTF;
  const maxillary_third_molar = useGLTF(
    TOOTH_ASSETS.maxillary_third_molar,
  ) as GLTF;
  const mandibular_first_premolar = useGLTF(
    TOOTH_ASSETS.mandibular_first_premolar,
  ) as GLTF;
  const mandibular_left_canine = useGLTF(
    TOOTH_ASSETS.mandibular_left_canine,
  ) as GLTF;
  const mandibular_left_lateral_incisor = useGLTF(
    TOOTH_ASSETS.mandibular_left_lateral_incisor,
  ) as GLTF;
  const mandibularleftcentralincisor = useGLTF(
    TOOTH_ASSETS.mandibularleftcentralincisor,
  ) as GLTF;
  const mandibular_left_second_premolar = useGLTF(
    TOOTH_ASSETS.mandibular_left_second_premolar,
  ) as GLTF;
  const mandibular_first_molar = useGLTF(
    TOOTH_ASSETS.mandibular_first_molar,
  ) as GLTF;
  const mandibular_second_molar = useGLTF(
    TOOTH_ASSETS.mandibular_second_molar,
  ) as GLTF;
  const mandibular_third_molar = useGLTF(
    TOOTH_ASSETS.mandibular_third_molar,
  ) as GLTF;

  const gltfByKey: Record<ToothAssetKey, GLTF> = useMemo(
    () => ({
      maxillary_canine,
      maxillary_first_premolar,
      maxillary_lateral_incisor,
      maxillary_second_premolar,
      maxillaryleftcentralincisor,
      maxillary_first_molar,
      maxillary_first_molar_carabelli,
      maxillary_second_molar,
      maxillary_third_molar,
      mandibular_first_premolar,
      mandibular_left_canine,
      mandibular_left_lateral_incisor,
      mandibularleftcentralincisor,
      mandibular_left_second_premolar,
      mandibular_first_molar,
      mandibular_second_molar,
      mandibular_third_molar,
    }),
    [
      maxillary_canine,
      maxillary_first_premolar,
      maxillary_lateral_incisor,
      maxillary_second_premolar,
      maxillaryleftcentralincisor,
      maxillary_first_molar,
      maxillary_first_molar_carabelli,
      maxillary_second_molar,
      maxillary_third_molar,
      mandibular_first_premolar,
      mandibular_left_canine,
      mandibular_left_lateral_incisor,
      mandibularleftcentralincisor,
      mandibular_left_second_premolar,
      mandibular_first_molar,
      mandibular_second_molar,
      mandibular_third_molar,
    ],
  );

  return (
    <group scale={1.5}>
      <EnciaModel />
      {ALL_ADULT_FDI.map((fdiNum) => {
        const fdi = String(fdiNum);
        const spec = getToothSpec(fdiNum);
        const record = odontogram.teeth[fdi] ?? defaultToothRecord();
        const visible = record.clinicalState !== "ausente";
        const displayColor = visible
          ? displayColorForTooth(record)
          : "#94A3B8";

        return (
          <ToothInstance
            key={fdiNum}
            gltf={gltfByKey[spec.assetKey]}
            fdi={fdi}
            mirrorX={spec.mirrorX}
            position={spec.position}
            rotY={spec.rotY}
            scale={TOOTH_SCENE_SCALE}
            visible={visible}
            displayColor={displayColor}
            selected={selectedFdi === fdi}
            onToothPress={onToothPress}
          />
        );
      })}
    </group>
  );
}

Object.values(TOOTH_ASSETS).forEach((uri) => {
  useGLTF.preload(uri);
});
useGLTF.preload(ENCIA_ASSET);

export default function Dental3D({
  patientId,
  patientName: _patientName,
  doctorName = "Dr. a cargo",
  initialOdontogram,
  onSelect,
  onOdontogramChange,
}: Dental3DProps) {
  void _patientName;

  const [odontogram, setOdontogram] = useState<OdontogramState>(() => {
    const base = initialOdontogram ?? createEmptyOdontogram(patientId);
    return { ...base, patientId: patientId ?? base.patientId };
  });

  useEffect(() => {
    if (initialOdontogram) {
      setOdontogram({ ...initialOdontogram, patientId: patientId ?? initialOdontogram.patientId });
    }
  }, [initialOdontogram, patientId]);

  const [selectedFdi, setSelectedFdi] = useState<string | null>(null);
  const [selectedSurface, setSelectedSurface] = useState<ToothSurface | null>(
    "oclusal",
  );
  const [cameraDistance, setCameraDistance] = useState(1.25);

  const odontogramRef = useRef(odontogram);
  odontogramRef.current = odontogram;

  const ensureTooth = useCallback((fdi: string, data: OdontogramState) => {
    return data.teeth[fdi] ?? defaultToothRecord();
  }, []);

  const handleToothPress = useCallback(
    (mesh: Mesh, fdi: string) => {
      setSelectedFdi(fdi);
      const name = mesh.name || `Tooth_${fdi}`;
      const selected: SelectedTooth = {
        name,
        number: fdi,
        surface: selectedSurface,
      };
      onSelect?.(selected);
    },
    [onSelect, selectedSurface],
  );

  useEffect(() => {
    if (!selectedFdi) return;
    onSelect?.({
      name: `Tooth_${selectedFdi}`,
      number: selectedFdi,
      surface: selectedSurface,
    });
  }, [selectedSurface, selectedFdi, onSelect]);

  const applyTreatment = useCallback(
    (type: TreatmentType) => {
      if (!selectedFdi || !selectedSurface) return;
      const fdi = selectedFdi;
      const surface = selectedSurface;
      const prevAll = odontogramRef.current;
      const prevRecord = ensureTooth(fdi, prevAll);
      if (prevRecord.clinicalState === "ausente" && type !== "implante") {
        return;
      }

      const surfaces = { ...prevRecord.surfaces };
      let clinicalState = prevRecord.clinicalState;

      if (type === "extraccion") {
        clinicalState = "ausente";
        for (const s of TOOTH_SURFACES) {
          surfaces[s] = [];
        }
      } else if (type === "implante" && prevRecord.clinicalState === "ausente") {
        clinicalState = "sano";
        for (const s of TOOTH_SURFACES) {
          surfaces[s] = [];
        }
        surfaces[surface] = ["implante"];
      } else {
        const prevLayers = [...(surfaces[surface] ?? [])];
        surfaces[surface] = [...prevLayers, type];
      }

      const entry: HistoryEntry = {
        id: newHistoryId(),
        tooth: fdi,
        surface,
        type,
        date: new Date().toISOString().slice(0, 10),
        doctor: doctorName,
        layersAfter: surfaces[surface] ?? [],
      };

      const next: OdontogramState = {
        ...prevAll,
        teeth: {
          ...prevAll.teeth,
          [fdi]: { clinicalState, surfaces },
        },
        history: [...prevAll.history, entry],
      };
      setOdontogram(next);
      onOdontogramChange?.({ odontogram: next, lastEvent: entry });
    },
    [selectedFdi, selectedSurface, ensureTooth, doctorName, onOdontogramChange],
  );

  const popLayerOnSurface = useCallback(() => {
    if (!selectedFdi || !selectedSurface) return;
    const prevAll = odontogramRef.current;
    const prevRecord = ensureTooth(selectedFdi, prevAll);
    const surfaces = { ...prevRecord.surfaces };
    const L = [...(surfaces[selectedSurface] ?? [])];
    L.pop();
    surfaces[selectedSurface] = L;
    const next: OdontogramState = {
      ...prevAll,
      teeth: {
        ...prevAll.teeth,
        [selectedFdi]: { ...prevRecord, surfaces },
      },
    };
    setOdontogram(next);
    onOdontogramChange?.({ odontogram: next });
  }, [selectedFdi, selectedSurface, ensureTooth, onOdontogramChange]);

  const setClinicalState = useCallback(
    (state: ClinicalToothState) => {
      if (!selectedFdi) return;
      const prevAll = odontogramRef.current;
      const prev = ensureTooth(selectedFdi, prevAll);
      const surfaces =
        state === "ausente"
          ? {
              oclusal: [],
              mesial: [],
              distal: [],
              vestibular: [],
              lingual: [],
            }
          : { ...prev.surfaces };

      const next: OdontogramState = {
        ...prevAll,
        teeth: {
          ...prevAll.teeth,
          [selectedFdi]: { clinicalState: state, surfaces },
        },
      };
      setOdontogram(next);
      onOdontogramChange?.({ odontogram: next });
    },
    [selectedFdi, ensureTooth, onOdontogramChange],
  );

  const clearSelection = useCallback(() => {
    setSelectedFdi(null);
    setSelectedSurface("oclusal");
    onSelect?.(null);
  }, [onSelect]);

  const zoomIn = useCallback(() => {
    setCameraDistance((prev) =>
      Math.max(0.68, Number((prev - 0.18).toFixed(2))),
    );
  }, []);

  const zoomOut = useCallback(() => {
    setCameraDistance((prev) =>
      Math.min(2.8, Number((prev + 0.18).toFixed(2))),
    );
  }, []);

  const record = selectedFdi ? ensureTooth(selectedFdi, odontogram) : null;
  const historyTail = useMemo(
    () => odontogram.history.slice(-6).reverse(),
    [odontogram.history],
  );

  return (
    <View style={styles.container}>
      <View style={styles.canvasContainer}>
        <Canvas
          key={`camera-${cameraDistance}`}
          camera={{ position: [0, 0.14, cameraDistance], fov: 26 }}
        >
          <color attach="background" args={["#E2E8F0"]} />
          <ambientLight intensity={1.2} />
          <directionalLight position={[6, 7, 6]} intensity={1.2} />
          <pointLight position={[-5, 2, 3]} intensity={0.7} />
          <ArchTeethFromParts
            odontogram={odontogram}
            selectedFdi={selectedFdi}
            onToothPress={handleToothPress}
          />
          <OrbitControls
            minDistance={0.68}
            maxDistance={2.8}
            enableZoom
            zoomSpeed={1.25}
            enablePan={false}
            maxPolarAngle={Math.PI / 1.8}
            minPolarAngle={Math.PI / 3.5}
          />
        </Canvas>
      </View>

      <ScrollView
        style={styles.panelScroll}
        contentContainerStyle={styles.panelContent}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Odontograma clínico</Text>
        <Text style={styles.subtitle}>
          {selectedFdi
            ? `Pieza FDI ${selectedFdi}${
                selectedSurface
                  ? ` · ${surfaceLabel(selectedSurface, selectedFdi)}`
                  : ""
              }`
            : "Toca un diente. Luego elige cara y tratamiento."}
        </Text>
        <Text style={styles.hint}>
          Con un solo mesh por pieza, el color en 3D resume todas las caras (por
          prioridad clínica). El detalle por cara está en el panel.
        </Text>

        <View style={styles.zoomRow}>
          <Pressable style={styles.zoomBtn} onPress={zoomIn}>
            <Text style={styles.zoomText}>+ Acercar</Text>
          </Pressable>
          <Pressable style={styles.zoomBtn} onPress={zoomOut}>
            <Text style={styles.zoomText}>- Alejar</Text>
          </Pressable>
        </View>

        {selectedFdi && record && (
          <>
            <Text style={styles.sectionLabel}>Estado clínico</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.chipRow}>
                {CLINICAL_TOOTH_STATES.map((st) => (
                  <Pressable
                    key={st}
                    style={[
                      styles.chip,
                      record.clinicalState === st && styles.chipActive,
                    ]}
                    onPress={() => setClinicalState(st)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        record.clinicalState === st && styles.chipTextActive,
                      ]}
                    >
                      {st}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>

            <Text style={styles.sectionLabel}>Cara</Text>
            <View style={styles.surfaceGrid}>
              {TOOTH_SURFACES.map((s) => {
                const layers = record.surfaces[s] ?? [];
                const top = layers[layers.length - 1];
                return (
                  <Pressable
                    key={s}
                    style={[
                      styles.surfaceBtn,
                      selectedSurface === s && styles.surfaceBtnActive,
                    ]}
                    onPress={() => setSelectedSurface(s)}
                  >
                    <Text style={styles.surfaceBtnTitle}>
                      {surfaceLabel(s, selectedFdi)}
                    </Text>
                    <Text style={styles.surfaceBtnMeta} numberOfLines={1}>
                      {layers.length
                        ? `${layers.length} capa(s) · ${top ? TREATMENT_CATALOG[top].label : ""}`
                        : "—"}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable style={styles.popLayerBtn} onPress={popLayerOnSurface}>
              <Text style={styles.popLayerText}>
                Quitar última capa (cara activa)
              </Text>
            </Pressable>
          </>
        )}

        <Text style={styles.sectionLabel}>Tratamientos</Text>
        <View style={styles.treatmentGrid}>
          {(Object.keys(TREATMENT_CATALOG) as TreatmentType[]).map((t) => {
            const meta = TREATMENT_CATALOG[t];
            return (
              <Pressable
                key={t}
                style={[styles.treatmentBtn, { borderColor: meta.color }]}
                onPress={() => applyTreatment(t)}
              >
                <Ionicons name={meta.icon} size={20} color={meta.color} />
                <Text style={styles.treatmentLabel}>{meta.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.sectionLabel}>Historial reciente</Text>
        {historyTail.length === 0 ? (
          <Text style={styles.historyEmpty}>Sin eventos aún</Text>
        ) : (
          historyTail.map((h) => (
            <View key={h.id} style={styles.historyRow}>
              <View
                style={[
                  styles.historyDot,
                  { backgroundColor: TREATMENT_CATALOG[h.type].color },
                ]}
              />
              <Text style={styles.historyText}>
                {h.date} · {h.tooth} · {surfaceLabel(h.surface, h.tooth)} ·{" "}
                {TREATMENT_CATALOG[h.type].label} · {h.doctor}
              </Text>
            </View>
          ))
        )}

        <Pressable style={styles.clearBtn} onPress={clearSelection}>
          <Text style={styles.clearText}>Limpiar selección</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  canvasContainer: {
    flex: 1,
    minHeight: 220,
    borderRadius: 14,
    overflow: "hidden",
  },
  panelScroll: {
    maxHeight: 340,
    backgroundColor: "#0F172A",
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
  },
  panelContent: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 16,
  },
  title: {
    color: "#F8FAFC",
    fontSize: 16,
    fontWeight: "700",
  },
  subtitle: {
    color: "#CBD5E1",
    marginTop: 4,
    fontSize: 13,
  },
  hint: {
    color: "#64748B",
    fontSize: 11,
    marginTop: 6,
    lineHeight: 15,
  },
  sectionLabel: {
    color: "#94A3B8",
    fontSize: 12,
    fontWeight: "600",
    marginTop: 14,
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  zoomRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 10,
  },
  zoomBtn: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#334155",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#1E293B",
  },
  zoomText: {
    color: "#E2E8F0",
    fontWeight: "600",
    fontSize: 12,
  },
  chipRow: {
    flexDirection: "row",
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#1E293B",
    borderWidth: 1,
    borderColor: "#334155",
  },
  chipActive: {
    borderColor: "#FBBF24",
    backgroundColor: "#422006",
  },
  chipText: {
    color: "#94A3B8",
    fontSize: 12,
    textTransform: "capitalize",
  },
  chipTextActive: {
    color: "#FEF3C7",
    fontWeight: "600",
  },
  surfaceGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  surfaceBtn: {
    width: "30%",
    flexGrow: 1,
    minWidth: "28%",
    padding: 10,
    borderRadius: 10,
    backgroundColor: "#1E293B",
    borderWidth: 1,
    borderColor: "#334155",
  },
  surfaceBtnActive: {
    borderColor: "#FBBF24",
  },
  surfaceBtnTitle: {
    color: "#F1F5F9",
    fontWeight: "700",
    fontSize: 12,
  },
  surfaceBtnMeta: {
    color: "#94A3B8",
    fontSize: 10,
    marginTop: 4,
  },
  popLayerBtn: {
    marginTop: 10,
    alignSelf: "flex-start",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#475569",
  },
  popLayerText: {
    color: "#CBD5E1",
    fontSize: 12,
  },
  treatmentGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  treatmentBtn: {
    width: "47%",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: "#1E293B",
    borderWidth: 1,
  },
  treatmentLabel: {
    color: "#F8FAFC",
    fontSize: 12,
    fontWeight: "600",
    flex: 1,
  },
  historyEmpty: {
    color: "#64748B",
    fontSize: 12,
  },
  historyRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginBottom: 8,
  },
  historyDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 4,
  },
  historyText: {
    color: "#CBD5E1",
    fontSize: 11,
    flex: 1,
    lineHeight: 16,
  },
  clearBtn: {
    marginTop: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#334155",
    paddingVertical: 9,
    alignItems: "center",
  },
  clearText: {
    color: "#E2E8F0",
    fontWeight: "600",
  },
});
