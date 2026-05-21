import { FiltrosAtivos } from "@/types";

const SIDRA_API = "https://apisidra.ibge.gov.br/values";
const IBGE_API = "https://servicodados.ibge.gov.br/api/v3";

// Tabelas SIDRA relevantes para Censo 2022 - Trabalho e Rendimento
// Tabela 10280, var 13535: Pessoas de 14 anos+ ocupadas com rendimento (populacao_amostra)
// Tabela 10280, var 13536: Valor do rendimento nominal médio mensal de todos os trabalhos (renda_media)
// Tabela 10280, var 13537: Valor do rendimento nominal mediano mensal de todos os trabalhos
// Tabela 7435, var 10681: Índice de Gini do rendimento domiciliar per capita (N3 - estados apenas, não disponível para municípios)
// As tabelas 9884, 9885 são sobre domicílios (favelas), não sobre rendimento do trabalho.

export async function fetchSidraTable(
  tableCode: string,
  params: Record<string, string> = {}
): Promise<unknown[]> {
  const searchParams = new URLSearchParams({
    t: tableCode,
    n1: "all",
    format: "json",
    ...params,
  });

  const url = `${SIDRA_API}/${searchParams.toString()}`;
  const res = await fetch(url, { next: { revalidate: 86400 } });

  if (!res.ok) {
    throw new Error(`SIDRA API error: ${res.status} ${res.statusText}`);
  }

  const data = await res.json();
  // SIDRA returns array where first element is metadata
  return Array.isArray(data) ? data.slice(1) : [];
}

export async function fetchGeoEstados(): Promise<unknown> {
  const url = `${IBGE_API}/malhas/paises/BR?formato=application/vnd.geo+json&resolucao=2&qualidade=3`;
  const res = await fetch(url, { next: { revalidate: 604800 } });

  if (!res.ok) {
    throw new Error(`IBGE Geo API error: ${res.status}`);
  }

  return res.json();
}

export async function fetchGeoMunicipios(estadoSigla: string): Promise<unknown> {
  const url = `${IBGE_API}/malhas/estados/${estadoSigla}?formato=application/vnd.geo+json&resolucao=5&qualidade=3`;
  const res = await fetch(url, { next: { revalidate: 604800 } });

  if (!res.ok) {
    throw new Error(`IBGE Geo API error: ${res.status}`);
  }

  return res.json();
}

export async function fetchMunicipios(): Promise<unknown> {
  const url = `${IBGE_API}/localidades/municipios`;
  const res = await fetch(url, { next: { revalidate: 604800 } });

  if (!res.ok) {
    throw new Error(`IBGE Localidades API error: ${res.status}`);
  }

  return res.json();
}

export async function fetchEstados(): Promise<unknown> {
  const url = `${IBGE_API}/localidades/estados`;
  const res = await fetch(url, { next: { revalidate: 604800 } });

  if (!res.ok) {
    throw new Error(`IBGE Localidades API error: ${res.status}`);
  }

  return res.json();
}

// Helper para construir query SQL com filtros
export function buildRendaQuery(
  table: "renda_estado" | "renda_municipio",
  filtros: FiltrosAtivos
): { sql: string; params: unknown[] } {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filtros.setor && filtros.setor !== "todos") {
    conditions.push("setor = ?");
    params.push(filtros.setor);
  }
  if (filtros.escolaridade && filtros.escolaridade !== "todos") {
    conditions.push("escolaridade = ?");
    params.push(filtros.escolaridade);
  }
  if (filtros.genero && filtros.genero !== "todos") {
    conditions.push("genero = ?");
    params.push(filtros.genero);
  }
  if (filtros.faixa_etaria && filtros.faixa_etaria !== "todos") {
    conditions.push("faixa_etaria = ?");
    params.push(filtros.faixa_etaria);
  }
  if (filtros.ano) {
    conditions.push("ano = ?");
    params.push(filtros.ano);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  return {
    sql: `SELECT * FROM ${table} ${whereClause}`,
    params,
  };
}
