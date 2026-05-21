import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { buildRendaQuery } from "@/lib/ibge-api";
import type { FiltrosAtivos } from "@/types";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const estado = searchParams.get("estado");

    if (!estado) {
      return NextResponse.json(
        { error: "Parâmetro 'estado' é obrigatório" },
        { status: 400 }
      );
    }

    const filtros: FiltrosAtivos = {
      setor: searchParams.get("setor") || undefined,
      escolaridade: searchParams.get("escolaridade") || undefined,
      genero: searchParams.get("genero") || undefined,
      faixa_etaria: searchParams.get("faixa_etaria") || undefined,
      ano: searchParams.get("ano") ? parseInt(searchParams.get("ano")!) : undefined,
    };

    const db = getDb();

    // Converter sigla (SP) para código IBGE (35) para filtrar municipio_code
    const estadoRow = db.prepare("SELECT code FROM estados WHERE sigla = ?").get(estado) as { code: string } | undefined;
    if (!estadoRow) {
      return NextResponse.json(
        { error: "Estado não encontrado" },
        { status: 404 }
      );
    }

    const query = buildRendaQuery("renda_municipio", filtros);
    let sql = query.sql.replace(
      /SELECT \* FROM renda_municipio\s*/i,
      "SELECT renda_municipio.*, municipios.name AS municipio_name FROM renda_municipio LEFT JOIN municipios ON municipios.ibge_code = renda_municipio.municipio_code ",
    );
    const params = query.params;

    // Adicionar filtro de estado (código IBGE do estado = prefixo do município)
    sql +=
      (params.length > 0 ? " AND " : "WHERE ") +
      "renda_municipio.municipio_code LIKE ?";
    params.push(`${estadoRow.code}%`);

    const dados = db.prepare(sql).all(...params) as Array<{
      municipio_code: string;
      municipio_name?: string | null;
      ano: number;
      setor: string;
      escolaridade: string;
      genero: string;
      faixa_etaria: string;
      renda_media: number;
      populacao_amostra: number;
    }>;

    // Agrupar por município
    const grouped: Record<string, (typeof dados)[0]> = {};
    for (const d of dados) {
      if (!grouped[d.municipio_code] || d.ano > grouped[d.municipio_code].ano) {
        grouped[d.municipio_code] = d;
      }
    }

    return NextResponse.json(Object.values(grouped));
  } catch (error) {
    console.error("Erro ao buscar dados de municípios:", error);
    return NextResponse.json(
      { error: "Erro ao buscar dados de municípios" },
      { status: 500 }
    );
  }
}
