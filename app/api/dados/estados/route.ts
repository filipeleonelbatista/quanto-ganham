import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { buildRendaQuery } from "@/lib/ibge-api";
import type { FiltrosAtivos } from "@/types";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    const filtros: FiltrosAtivos = {
      setor: searchParams.get("setor") || undefined,
      escolaridade: searchParams.get("escolaridade") || undefined,
      genero: searchParams.get("genero") || undefined,
      faixa_etaria: searchParams.get("faixa_etaria") || undefined,
      ano: searchParams.get("ano") ? parseInt(searchParams.get("ano")!) : undefined,
    };

    const db = getDb();
    const { sql, params } = buildRendaQuery("renda_estado", filtros);
    
    // Join with estados table to get sigla
    const joinSql = sql.replace(
      "SELECT * FROM renda_estado",
      "SELECT re.*, e.sigla, e.name as estado_name FROM renda_estado re JOIN estados e ON re.estado_code = e.code"
    );
    
    const dados = db.prepare(joinSql).all(...params) as Array<{
      estado_code: string;
      sigla: string;
      estado_name: string;
      ano: number;
      setor: string;
      escolaridade: string;
      genero: string;
      faixa_etaria: string;
      renda_media: number;
      renda_percentil_95: number | null;
      indice_gini: number | null;
      populacao_amostra: number;
    }>;

    // Agrupar por estado (pegar o registro mais recente/completo)
    const grouped: Record<string, (typeof dados)[0]> = {};
    for (const d of dados) {
      if (!grouped[d.estado_code] || d.ano > grouped[d.estado_code].ano) {
        grouped[d.estado_code] = d;
      }
    }

    return NextResponse.json(Object.values(grouped));
  } catch (error) {
    console.error("Erro ao buscar dados de estados:", error);
    return NextResponse.json(
      { error: "Erro ao buscar dados de estados" },
      { status: 500 }
    );
  }
}
