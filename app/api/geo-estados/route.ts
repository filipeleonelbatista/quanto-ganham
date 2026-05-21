import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export async function GET() {
  try {
    const geoPath = path.join(process.cwd(), "data", "geo", "estados.geojson");

    if (!fs.existsSync(geoPath)) {
      return NextResponse.json(
        { error: "GeoJSON dos estados não encontrado. Execute scripts/setup-database.sh" },
        { status: 404 }
      );
    }

    const geoData = fs.readFileSync(geoPath, "utf-8");
    const geoJson = JSON.parse(geoData);

    return NextResponse.json(geoJson, {
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=604800", // 7 dias
      },
    });
  } catch (error) {
    console.error("Erro ao buscar GeoJSON dos estados:", error);
    return NextResponse.json(
      { error: "Erro ao buscar GeoJSON dos estados" },
      { status: 500 }
    );
  }
}
