export interface Estado {
  code: string;
  name: string;
  sigla: string;
  region: string;
  population?: number;
}

export interface Municipio {
  ibge_code: string;
  name: string;
  state_code: string;
  state_name: string;
  population?: number;
  latitude?: number;
  longitude?: number;
}

export interface RendaData {
  location_code: string;
  location_name: string;
  location_type: "estado" | "municipio";
  state_code?: string;
  ano: number;
  setor: string;
  escolaridade: string;
  genero: string;
  faixa_etaria: string;
  renda_media: number;
  renda_percentil_95?: number;
  indice_gini?: number;
  populacao_amostra: number;
}

export interface FiltroValores {
  tipo: "setor" | "escolaridade" | "genero" | "faixa_etaria";
  codigo: string;
  descricao: string;
}

export interface FiltrosAtivos {
  setor?: string;
  escolaridade?: string;
  genero?: string;
  faixa_etaria?: string;
  ano?: number;
}

export interface GeoFeature {
  type: "Feature";
  properties: Record<string, unknown>;
  geometry: {
    type: string;
    coordinates: unknown;
  };
}

export interface GeoJSON {
  type: "FeatureCollection";
  features: GeoFeature[];
}

export type Recorte = "percentil95" | "media" | "gini";

export interface CorFaixa {
  min: number;
  max: number;
  label: string;
  color: string;
  darkColor: string;
}
