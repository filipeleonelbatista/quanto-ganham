"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import { useMap } from "react-leaflet";
import { getCorFaixaDinamica, formatValorRecorte, getValorRecorteParaMapa } from "@/lib/colors";
import { useTheme } from "next-themes";
import type { Recorte, GeoJSON as GeoJSONType, RendaData } from "@/types";

interface StateLabelsProps {
  geoData: GeoJSONType | null;
  rendaData: RendaData[];
  recorte: Recorte;
  viewMode: "estados" | "municipios";
  valueRange: { min: number; max: number } | null;
}

interface Label {
  sigla: string;
  x: number;
  y: number;
  leaderX: number;
  leaderY: number;
  renda: number;
  useLeader: boolean;
}

// Estados pequenos que sempre usam leader line
const SMALL_STATES = new Set([
  "DF", "SE", "AL", "RN", "PB", "ES", "RJ",
  "RR", "AP", "AC", "SC",
]);

/**
 * Computa o centro aproximado de um feature GeoJSON a partir
 * do bounding box do primeiro polígono.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function computeCentroid(feature: any): { lat: number; lng: number } | null {
  const geom = feature.geometry;
  if (!geom) return null;

  function avgCoords(coords: number[][]): { lat: number; lng: number } {
    let lat = 0, lng = 0, count = 0;
    for (const c of coords) {
      lng += c[0];
      lat += c[1];
      count++;
    }
    return { lat: lat / count, lng: lng / count };
  }

  try {
    if (geom.type === "Polygon") {
      return avgCoords(geom.coordinates[0]);
    }
    if (geom.type === "MultiPolygon") {
      // Usa o polígono com mais pontos (maior área aproximada)
      let best: { lat: number; lng: number } | null = null;
      let bestLen = 0;
      for (const poly of geom.coordinates) {
        const c = avgCoords(poly[0]);
        const len = poly[0].length;
        if (len > bestLen) {
          bestLen = len;
          best = c;
        }
      }
      return best;
    }
  } catch {
    return null;
  }
  return null;
}

export default function StateLabels({
  geoData,
  rendaData,
  recorte,
  viewMode,
  valueRange,
}: StateLabelsProps) {
  const map = useMap();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const [labels, setLabels] = useState<Label[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  // Cache de centroids (calculado uma vez)
  const centroids = useMemo(() => {
    if (!geoData) return new Map<string, { lat: number; lng: number }>();
    const map_ = new Map<string, { lat: number; lng: number }>();
    for (const feature of geoData.features) {
      const sigla = feature.properties?.sigla as string | undefined;
      if (!sigla) continue;
      const center = computeCentroid(feature);
      if (center) map_.set(sigla, center);
    }
    return map_;
  }, [geoData]);

  // Mapa de renda (mesma regra que o choropleth principal)
  const rendaMap = useMemo(() => {
    const m = new Map<string, number>();
    for (const d of rendaData) {
      const val = getValorRecorteParaMapa(d, recorte);
      if (val !== undefined && val > 0) {
        m.set(d.location_code, val);
      }
    }
    return m;
  }, [rendaData, recorte]);

  // Atualizar posições dos labels no movimento/zoom do mapa
  useEffect(() => {
    if (!geoData || viewMode !== "estados") return;

    function update() {
      const zoom = map.getZoom();
      const bounds = map.getBounds();
      const newLabels: Label[] = [];

      for (const [sigla, center] of centroids) {
        // Verificar se está dentro da viewport (com margem)
        const margin = 0.5; // degrees
        if (
          center.lat < bounds.getSouth() - margin ||
          center.lat > bounds.getNorth() + margin ||
          center.lng < bounds.getWest() - margin ||
          center.lng > bounds.getEast() + margin
        )
          continue;

        const pixel = map.latLngToContainerPoint([center.lat, center.lng]);

        // Calcular se usa leader line
        // Em zoom < 5, praticamente todos usam leader line
        // Em zoom >= 5, só os pequenos
        const useLeader =
          zoom < 5 || SMALL_STATES.has(sigla);

        let leaderX = pixel.x;
        let leaderY = pixel.y;

        if (useLeader) {
          // Offset para posicionar o label fora do polígono
          // Direção baseada na posição relativa ao centro do mapa
          const mapCenter = map.getCenter();
          const dLat = center.lat - mapCenter.lat;
          const dLng = center.lng - mapCenter.lng;

          // O label fica 40px offsetado na direção do centro do mapa
          // (para fora do estado)
          const dist = Math.sqrt(dLat * dLat + dLng * dLng);
          if (dist > 0.01) {
            const offsetX = -(dLng / dist) * 40;
            const offsetY = -(dLat / dist) * 40;
            leaderX = pixel.x + offsetX;
            leaderY = pixel.y + offsetY;
          }
        }

        const renda = rendaMap.get(sigla) ?? 0;

        newLabels.push({
          sigla,
          x: pixel.x,
          y: pixel.y,
          leaderX,
          leaderY,
          renda,
          useLeader,
        });
      }

      setLabels(newLabels);
    }

    map.on("move", update);
    map.on("zoom", update);
    map.on("resize", update);
    update();

    return () => {
      map.off("move", update);
      map.off("zoom", update);
      map.off("resize", update);
    };
  }, [map, geoData, viewMode, centroids, rendaMap]);

  if (viewMode !== "estados" || labels.length === 0) return null;

  return (
    <div
      ref={containerRef}
      className="leaflet-label-overlay"
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: 500,
      }}
    >
      <svg width="100%" height="100%" style={{ overflow: "visible" }}>
        {labels.map((label) => {
          const bgColor =
            valueRange && label.renda > 0
              ? getCorFaixaDinamica(
                  label.renda,
                  valueRange.min,
                  valueRange.max,
                  isDark,
                )
              : isDark
                ? "#4b5563"
                : "#d1d5db";
          const textColor = isDark ? "#f9fafb" : "#111827";
          const formatted = formatValorRecorte(label.renda, recorte);
          const lineColor = isDark ? "rgba(255,255,255,0.3)" : "rgba(0,0,0,0.25)";

          return (
            <g key={label.sigla}>
              {/* Leader line */}
              {label.useLeader && (
                <>
                  <line
                    x1={label.x}
                    y1={label.y}
                    x2={label.leaderX}
                    y2={label.leaderY}
                    stroke={lineColor}
                    strokeWidth={1}
                    strokeDasharray="3,2"
                  />
                  {/* Círculo na ponta do polígono */}
                  <circle
                    cx={label.x}
                    cy={label.y}
                    r={2}
                    fill={lineColor}
                  />
                </>
              )}

              {/* Label background rect */}
              <rect
                x={label.useLeader ? label.leaderX - 28 : label.x - 28}
                y={
                  label.useLeader
                    ? label.leaderY - 22
                    : label.y - 22
                }
                width={56}
                height={44}
                rx={6}
                fill={bgColor}
                opacity={0.92}
              />

              {/* Sigla text */}
              <text
                x={label.useLeader ? label.leaderX : label.x}
                y={label.useLeader ? label.leaderY - 4 : label.y - 4}
                textAnchor="middle"
                fill={textColor}
                fontSize={13}
                fontWeight={700}
                fontFamily="sans-serif"
              >
                {label.sigla}
              </text>

              {/* Renda text */}
              <text
                x={label.useLeader ? label.leaderX : label.x}
                y={label.useLeader ? label.leaderY + 13 : label.y + 13}
                textAnchor="middle"
                fill={textColor}
                fontSize={10}
                fontFamily="sans-serif"
                opacity={0.9}
              >
                {formatted.length > 12
                  ? formatted.slice(0, 10) + "…"
                  : formatted}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
