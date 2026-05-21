import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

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

    const db = getDb();
    const municipios = db
      .prepare(
        "SELECT ibge_code, name, state_code, state_name, population, latitude, longitude FROM municipios WHERE state_code = ? ORDER BY name"
      )
      .all(estado);

    return NextResponse.json(municipios);
  } catch (error) {
    console.error("Erro ao buscar municípios:", error);
    return NextResponse.json(
      { error: "Erro ao buscar municípios" },
      { status: 500 }
    );
  }
}
