import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    const db = getDb();
    const estados = db
      .prepare("SELECT code, name, sigla, region, population FROM estados ORDER BY sigla")
      .all();

    return NextResponse.json(estados);
  } catch (error) {
    console.error("Erro ao buscar estados:", error);
    return NextResponse.json(
      { error: "Erro ao buscar estados" },
      { status: 500 }
    );
  }
}
