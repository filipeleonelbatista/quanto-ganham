import type { Recorte, CorFaixa, RendaData } from "@/types";

// ---------------------------------------------------------------------------
// Paleta do mapa e da legenda: amarelo bandeira (menor) → verde (maior)
// Tons inspirados na bandeira do Brasil (amarelo #FFDF00 / verde #009C3B)
// ---------------------------------------------------------------------------

const PALETA_MAPA_LIGHT = [
  "#FFDF00", // amarelo bandeira (menor valor)
  "#65a30d", // verde-amarelo
  "#059669",
  "#047857",
  "#064e3b", // verde escuro (maior valor)
];

const PALETA_MAPA_DARK = [
  "#facc15", // amarelo legível em fundo escuro (menor)
  "#4d7c0f", // limão escuro
  "#047857",
  "#064e3b",
  "#022c22", // verde muito escuro (maior)
];

/** Faixas para Top 5% (P95) — valores típicos: R$ 1.500 ~ R$ 15.000 */
const FAIXAS_PERCENTIL95: CorFaixa[] = [
  { min: 0, max: 2000, label: "Até R$ 2.000", color: PALETA_MAPA_LIGHT[0], darkColor: PALETA_MAPA_DARK[0] },
  { min: 2000, max: 4000, label: "R$ 2.000 - 4.000", color: PALETA_MAPA_LIGHT[1], darkColor: PALETA_MAPA_DARK[1] },
  { min: 4000, max: 6000, label: "R$ 4.000 - 6.000", color: PALETA_MAPA_LIGHT[2], darkColor: PALETA_MAPA_DARK[2] },
  { min: 6000, max: 10000, label: "R$ 6.000 - 10.000", color: PALETA_MAPA_LIGHT[3], darkColor: PALETA_MAPA_DARK[3] },
  { min: 10000, max: Infinity, label: "Acima de R$ 10.000", color: PALETA_MAPA_LIGHT[4], darkColor: PALETA_MAPA_DARK[4] },
];

/** Faixas para Média Salarial — valores típicos: R$ 1.000 ~ R$ 8.000 */
const FAIXAS_MEDIA: CorFaixa[] = [
  { min: 0, max: 1500, label: "Até R$ 1.500", color: PALETA_MAPA_LIGHT[0], darkColor: PALETA_MAPA_DARK[0] },
  { min: 1500, max: 2500, label: "R$ 1.500 - 2.500", color: PALETA_MAPA_LIGHT[1], darkColor: PALETA_MAPA_DARK[1] },
  { min: 2500, max: 3500, label: "R$ 2.500 - 3.500", color: PALETA_MAPA_LIGHT[2], darkColor: PALETA_MAPA_DARK[2] },
  { min: 3500, max: 5000, label: "R$ 3.500 - 5.000", color: PALETA_MAPA_LIGHT[3], darkColor: PALETA_MAPA_DARK[3] },
  { min: 5000, max: Infinity, label: "Acima de R$ 5.000", color: PALETA_MAPA_LIGHT[4], darkColor: PALETA_MAPA_DARK[4] },
];

/** Faixas para Gini — valores típicos: 0,40 ~ 0,60 */
const FAIXAS_GINI: CorFaixa[] = [
  { min: 0, max: 0.45, label: "Até 0,45", color: PALETA_MAPA_LIGHT[0], darkColor: PALETA_MAPA_DARK[0] },
  { min: 0.45, max: 0.50, label: "0,45 - 0,50", color: PALETA_MAPA_LIGHT[1], darkColor: PALETA_MAPA_DARK[1] },
  { min: 0.50, max: 0.55, label: "0,50 - 0,55", color: PALETA_MAPA_LIGHT[2], darkColor: PALETA_MAPA_DARK[2] },
  { min: 0.55, max: 0.60, label: "0,55 - 0,60", color: PALETA_MAPA_LIGHT[3], darkColor: PALETA_MAPA_DARK[3] },
  { min: 0.60, max: Infinity, label: "Acima de 0,60", color: PALETA_MAPA_LIGHT[4], darkColor: PALETA_MAPA_DARK[4] },
];

// ---------------------------------------------------------------------------
// API pública
// ---------------------------------------------------------------------------

const FAIXAS_MAP: Record<Recorte, CorFaixa[]> = {
  percentil95: FAIXAS_PERCENTIL95,
  media: FAIXAS_MEDIA,
  gini: FAIXAS_GINI,
};

/** Retorna as faixas de cor para um recorte específico. */
export function getFaixas(recorte: Recorte): CorFaixa[] {
  return FAIXAS_MAP[recorte];
}

/**
 * Retorna a cor de preenchimento para um valor dentro de um recorte.
 * Fallback para a faixa mais alta se o valor exceder todas as faixas.
 */
export function getCorFaixa(
  valor: number,
  recorte: Recorte = "percentil95",
  isDark: boolean = false,
): string {
  const faixas = FAIXAS_MAP[recorte];
  const faixa = faixas.find((f) => valor >= f.min && valor < f.max);
  if (!faixa) {
    const last = faixas[faixas.length - 1];
    return isDark ? last.darkColor : last.color;
  }
  return isDark ? faixa.darkColor : faixa.color;
}

/**
 * Value used to paint the map for the active recorte. Municipality rows often
 * only include `renda_media`; P95 is missing until microdata exists — then
 * we fall back to average income so choropleth still varies.
 */
export function getValorRecorteParaMapa(
  d: RendaData,
  recorte: Recorte,
): number | undefined {
  if (recorte === "percentil95") {
    if (d.renda_percentil_95 != null && d.renda_percentil_95 > 0) {
      return d.renda_percentil_95;
    }
    if (d.renda_media > 0) return d.renda_media;
    return undefined;
  }
  if (recorte === "gini") {
    if (d.indice_gini != null && d.indice_gini > 0) return d.indice_gini;
    return undefined;
  }
  if (d.renda_media > 0) return d.renda_media;
  return undefined;
}

/**
 * Recorte used with `formatValorRecorte` when the primary field is absent.
 */
export function getEffectiveRecorteForFormat(
  d: RendaData,
  recorte: Recorte,
): Recorte {
  if (
    recorte === "percentil95" &&
    (d.renda_percentil_95 == null || d.renda_percentil_95 <= 0) &&
    d.renda_media > 0
  ) {
    return "media";
  }
  return recorte;
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (x: number) =>
    Math.max(0, Math.min(255, Math.round(x)));
  return `#${[clamp(r), clamp(g), clamp(b)]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("")}`;
}

function mixHex(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbToHex(
    r1 + (r2 - r1) * t,
    g1 + (g2 - g1) * t,
    b1 + (b2 - b1) * t,
  );
}

/**
 * Min/max of map values for the active recorte (same rules as `getValorRecorteParaMapa`).
 */
export function getRendaValueRange(
  rendaData: RendaData[],
  recorte: Recorte,
): { min: number; max: number } | null {
  const vals: number[] = [];
  for (const d of rendaData) {
    const v = getValorRecorteParaMapa(d, recorte);
    if (v !== undefined && Number.isFinite(v)) vals.push(v);
  }
  if (vals.length === 0) return null;
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  return { min, max };
}

/**
 * Choropleth color: flag yellow = lowest in range, dark green = highest.
 */
export function getCorFaixaDinamica(
  valor: number,
  min: number,
  max: number,
  isDark: boolean,
): string {
  const palette = isDark ? PALETA_MAPA_DARK : PALETA_MAPA_LIGHT;
  if (!Number.isFinite(valor) || max < min) {
    return isDark ? "#4b5563" : "#d1d5db";
  }
  if (max === min) {
    return palette[Math.floor((palette.length - 1) / 2)];
  }
  const t = Math.min(1, Math.max(0, (valor - min) / (max - min)));
  const n = palette.length;
  const pos = t * (n - 1);
  const i = Math.min(Math.floor(pos), n - 2);
  const frac = pos - i;
  return mixHex(palette[i], palette[i + 1], frac);
}

/** CSS `linear-gradient` for legend / UI (matches choropleth palette). */
export function getChoroplethGradientCss(isDark: boolean): string {
  const p = isDark ? PALETA_MAPA_DARK : PALETA_MAPA_LIGHT;
  return `linear-gradient(to right, ${p.join(", ")})`;
}

/**
 * Formata um valor conforme o recorte.
 * - percentil95 / media: moeda BRL
 * - gini: decimal com 3 casas
 */
export function formatValorRecorte(valor: number, recorte: Recorte): string {
  if (recorte === "gini") {
    return valor.toFixed(3);
  }
  return formatRenda(valor);
}

/** Formata um valor como moeda BRL (sem casas decimais). */
export function formatRenda(valor: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(valor);
}

// ---------------------------------------------------------------------------
// Compatibilidade retroativa (remover após migração completa)
// ---------------------------------------------------------------------------

/** @deprecated Use getFaixas(recorte) ou getCorFaixa(valor, recorte, isDark) */
export const COR_FAIXAS: CorFaixa[] = FAIXAS_MEDIA;
