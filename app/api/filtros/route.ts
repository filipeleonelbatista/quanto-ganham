import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { FiltroValores } from "@/types";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const tipo = searchParams.get("tipo");

    const db = getDb();

    if (tipo) {
      const valores = db
        .prepare("SELECT tipo, codigo, descricao FROM filtro_valores WHERE tipo = ? ORDER BY codigo")
        .all(tipo) as FiltroValores[];
      return NextResponse.json(valores);
    }

    // Retornar todos os filtros agrupados por tipo
    const todos = db
      .prepare("SELECT tipo, codigo, descricao FROM filtro_valores ORDER BY tipo, codigo")
      .all() as FiltroValores[];

    const agrupado: Record<string, FiltroValores[]> = {};
    for (const v of todos) {
      if (!agrupado[v.tipo]) {
        agrupado[v.tipo] = [];
      }
      agrupado[v.tipo].push(v);
    }

    return NextResponse.json(agrupado);
  } catch (error) {
    console.error("Erro ao buscar filtros:", error);
    return NextResponse.json(
      { error: "Erro ao buscar filtros" },
      { status: 500 }
    );
  }
}
