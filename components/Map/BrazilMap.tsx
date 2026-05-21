"use client";

import "leaflet/dist/leaflet.css";

import { useEffect, useMemo, useRef, useCallback, type RefObject } from "react";
import {
  MapContainer,
  TileLayer,
  GeoJSON,
  useMap,
} from "react-leaflet";
import type {
  GeoJSON as GeoJSONType,
  RendaData,
  Recorte,
} from "@/types";
import {
  getCorFaixaDinamica,
  formatValorRecorte,
  getValorRecorteParaMapa,
  getEffectiveRecorteForFormat,
} from "@/lib/colors";
import { useTheme } from "next-themes";
import StateLabels from "./StateLabels";

interface BrazilMapProps {
  geoData: GeoJSONType | null;
  rendaData: RendaData[];
  /** Min/max of values shown on the map (same slice as `rendaData`). */
  valueRange: { min: number; max: number } | null;
  onEstadoClick?: (sigla: string) => void;
  /** When set, highlights the municipality and can be used to fly the map. */
  selectedMunicipioCode?: string | null;
  onMunicipioClick?: (ibgeCode: string) => void;
  viewMode: "estados" | "municipios";
  selectedEstado?: string;
  recorte: Recorte;
}

// Rótulos descritivos para cada recorte nos popups
const POPUP_LABELS: Record<Recorte, string> = {
  percentil95: "Top 5% (P95)",
  media: "Renda média",
  gini: "Índice de Gini",
};

function MapController({
  viewMode,
  selectedEstado,
}: {
  viewMode: "estados" | "municipios";
  selectedEstado?: string;
}) {
  const map = useMap();

  useEffect(() => {
    if (viewMode === "estados") {
      map.setView([-14.235, -51.9253], 4);
    } else if (selectedEstado) {
      const estadoCenters: Record<string, [number, number]> = {
        AC: [-9.02, -70.81], AL: [-9.57, -36.78], AP: [0.9, -52.0],
        AM: [-3.47, -65.1], BA: [-12.97, -38.51], CE: [-3.71, -38.54],
        DF: [-15.78, -47.93], ES: [-20.31, -40.33], GO: [-16.68, -49.25],
        MA: [-2.55, -44.3], MG: [-19.91, -43.93], MS: [-20.46, -54.62],
        MT: [-15.6, -56.09], PA: [-1.45, -48.48], PB: [-7.11, -34.86],
        PE: [-8.04, -34.87], PI: [-5.08, -42.8], PR: [-25.42, -49.27],
        RJ: [-22.9, -43.17], RN: [-5.79, -35.2], RO: [-8.76, -63.9],
        RR: [2.82, -60.67], RS: [-30.03, -51.22], SC: [-27.59, -48.54],
        SE: [-10.9, -37.07], SP: [-23.55, -46.63], TO: [-10.17, -48.33],
      };
      const center = estadoCenters[selectedEstado];
      if (center) {
        map.setView(center, 7);
      }
    }
  }, [viewMode, selectedEstado, map]);

  return null;
}

/** Fit map to selected municipality bounds and open its popup. */
function MunicipioFlyTo({
  geoRef,
  selectedMunicipioCode,
  viewMode,
  mapRevision,
}: {
  geoRef: RefObject<{ eachLayer: (fn: (layer: unknown) => void) => void } | null>;
  selectedMunicipioCode: string | null | undefined;
  viewMode: "estados" | "municipios";
  /** Bumps when GeoJSON layer is replaced so we can re-run after data load. */
  mapRevision: number;
}) {
  const map = useMap();

  useEffect(() => {
    if (
      viewMode !== "municipios" ||
      !selectedMunicipioCode ||
      !geoRef.current
    ) {
      return;
    }
    const handle = requestAnimationFrame(() => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let target: any = null;
      geoRef.current?.eachLayer?.((ly: unknown) => {
        const layer = ly as {
          feature?: { properties?: { id?: string } };
          getBounds?: () => { isValid: () => boolean };
          openPopup?: () => void;
        };
        const id = String(layer.feature?.properties?.id ?? "");
        if (id === String(selectedMunicipioCode)) target = layer;
      });
      if (target?.getBounds) {
        const b = target.getBounds();
        if (b && typeof b.isValid === "function" && b.isValid()) {
          map.fitBounds(b, { padding: [48, 48], maxZoom: 12 });
        }
      }
      target?.openPopup?.();
    });
    return () => cancelAnimationFrame(handle);
  }, [map, geoRef, selectedMunicipioCode, viewMode, mapRevision]);

  return null;
}

const NO_DATA_FILL = { light: "#e5e7eb", dark: "#4b5563" } as const;

export default function BrazilMap({
  geoData,
  rendaData,
  valueRange,
  onEstadoClick,
  selectedMunicipioCode,
  onMunicipioClick,
  viewMode,
  selectedEstado,
  recorte,
}: BrazilMapProps) {
  // Fix para ícones do Leaflet no Next.js (paths absolutos; CSS é import estático no topo)
  useEffect(() => {
    void import("leaflet").then((mod) => {
      const L = mod.default;
      if (L?.Icon?.Default) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        delete (L.Icon.Default.prototype as any)._getIconUrl;
        L.Icon.Default.mergeOptions({
          iconRetinaUrl:
            "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
          iconUrl:
            "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
          shadowUrl:
            "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
        });
      }
    });
  }, []);

  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  // Refs para valores estáveis — usados nos handlers Leaflet que fecham sobre eles
  const valorMapRef = useRef(new Map<string, number>());
  const recorteRef = useRef(recorte);
  const isDarkRef = useRef(isDark);
  const geoRef = useRef<any | null>(null); // Use 'any' to avoid L.GeoJSON type issue
  const rendaByCodeRef = useRef(new Map<string, RendaData>());
  const valueRangeRef = useRef(valueRange);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const getFeatureStyleRef = useRef<((feature: any) => Record<string, unknown>) | null>(
    null,
  );

  // Sincroniza refs com os valores mais recentes em effects (não durante render)
  useEffect(() => { recorteRef.current = recorte; }, [recorte]);
  useEffect(() => { isDarkRef.current = isDark; }, [isDark]);
  useEffect(() => {
    valueRangeRef.current = valueRange;
  }, [valueRange]);

  const rendaByCode = useMemo(() => {
    const m = new Map<string, RendaData>();
    for (const d of rendaData) {
      m.set(d.location_code, d);
    }
    return m;
  }, [rendaData]);

  // Mapa de valor por código de localização, baseado no recorte ativo
  const valorMap = useMemo(() => {
    const m = new Map<string, number>();
    for (const d of rendaData) {
      const val = getValorRecorteParaMapa(d, recorte);
      if (val !== undefined && val > 0) {
        m.set(d.location_code, val);
      }
    }
    return m;
  }, [rendaData, recorte]);

  // Função de estilo — lê diretamente de props/valores reativos para renderização inicial perfeita,
  // mas o useEffect ainda sincroniza atualizações dinâmicas
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const getFeatureStyle = useCallback((feature: any) => {
    const sigla = feature.properties?.sigla || "";
    const munId = feature.properties?.id || "";
    const key = viewMode === "estados" ? sigla : munId;
    const row = rendaByCode.get(key);
    const valor =
      row != null
        ? getValorRecorteParaMapa(row, recorte) ?? 0
        : valorMap.get(key) || 0;

    const fillColor =
      valueRange && valor > 0
        ? getCorFaixaDinamica(valor, valueRange.min, valueRange.max, isDark)
        : isDark
          ? NO_DATA_FILL.dark
          : NO_DATA_FILL.light;

    const isSelected =
      viewMode === "municipios" &&
      selectedMunicipioCode != null &&
      String(munId) === String(selectedMunicipioCode);

    return {
      fillColor,
      weight: isSelected ? 2.5 : 1,
      opacity: 1,
      color: isSelected
        ? isDark
          ? "#fbbf24"
          : "#a16207"
        : isDark
          ? "#e5e7eb"
          : "#374151",
      fillOpacity: 0.7,
    };
  }, [
    viewMode,
    valorMap,
    rendaByCode,
    recorte,
    isDark,
    valueRange,
    selectedMunicipioCode,
  ]);

  useEffect(() => {
    getFeatureStyleRef.current = getFeatureStyle;
  }, [getFeatureStyle]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const onEachFeature = useCallback((feature: any, layer: any) => {
    const sigla = feature.properties?.sigla || "";
    const munId = feature.properties?.id || "";
    const name = feature.properties?.name || "";

    layer.on({
      mouseover: () => {
        const base = getFeatureStyleRef.current?.(feature);
        if (base) {
          const w = typeof base.weight === "number" ? base.weight : 1;
          layer.setStyle({
            ...base,
            weight: Math.max(4, w),
            fillOpacity: 0.92,
          });
        }
        layer.bringToFront();
      },
      mouseout: () => {
        const base = getFeatureStyleRef.current?.(feature);
        if (base) layer.setStyle(base);
      },
      click: () => {
        if (viewMode === "estados" && sigla && onEstadoClick) {
          onEstadoClick(sigla);
        } else if (viewMode === "municipios" && munId && onMunicipioClick) {
          onMunicipioClick(String(munId));
        }
      },
    });

    const locKey = viewMode === "estados" ? sigla : munId;
    const row = rendaByCode.get(locKey);
    const valor =
      row != null
        ? getValorRecorteParaMapa(row, recorte) ?? 0
        : valorMap.get(locKey) || 0;
    if (valor > 0) {
      const fmtRecorte = row
        ? getEffectiveRecorteForFormat(row, recorte)
        : recorte;
      const popupLabel = POPUP_LABELS[fmtRecorte];
      layer.bindPopup(
        `<div style="font-family: sans-serif; min-width: 150px;">
          <strong>${name}${sigla ? ` (${sigla})` : ""}</strong><br/>
          ${popupLabel}: ${formatValorRecorte(valor, fmtRecorte)}
        </div>`
      );
    }
  }, [onEstadoClick, onMunicipioClick, viewMode, rendaByCode, valorMap, recorte, valueRange]);

  // Quando o valorMap muda (dados de renda chegaram), reaplica o estilo no GeoJSON
  useEffect(() => {
    valorMapRef.current = valorMap;
    rendaByCodeRef.current = rendaByCode;
    valueRangeRef.current = valueRange;
    if (geoRef.current) {
      geoRef.current.setStyle(getFeatureStyle);
    }
  }, [valorMap, rendaByCode, getFeatureStyle, valueRange, selectedMunicipioCode]);

  const mapRevision = geoData?.features?.length ?? 0;

  // Só renderizar o mapa quando o dado geo estiver disponível
  if (!geoData) {
    return (
      <div className="flex items-center justify-center h-full bg-muted/50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Carregando mapa...</p>
        </div>
      </div>
    );
  }

  return (
    <MapContainer
      center={[-14.235, -51.9253]}
      zoom={4}
      className="h-full w-full z-0"
      zoomControl={false}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url={
          isDark
            ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            : "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        }
      />
      <MapController viewMode={viewMode} selectedEstado={selectedEstado} />
      <GeoJSON
        key={viewMode === "estados" ? "estados" : `municipios-${selectedEstado}`}
        ref={geoRef}
        data={geoData}
        style={getFeatureStyle}
        onEachFeature={onEachFeature}
      />
      <MunicipioFlyTo
        geoRef={geoRef}
        selectedMunicipioCode={selectedMunicipioCode ?? null}
        viewMode={viewMode}
        mapRevision={mapRevision}
      />
      <StateLabels
        geoData={geoData}
        rendaData={rendaData}
        recorte={recorte}
        viewMode={viewMode}
        valueRange={valueRange}
      />
    </MapContainer>
  );
}
