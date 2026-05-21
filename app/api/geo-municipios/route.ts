import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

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

    const geoPath = path.join(
      process.cwd(),
      "data",
      "geo",
      "municipios",
      `${estado.toUpperCase()}.geojson`
    );

    if (!fs.existsSync(geoPath)) {
      return NextResponse.json(
        { error: `GeoJSON do estado ${estado} não encontrado. Execute scripts/setup-database.sh` },
        { status: 404 }
      );
    }

    const geoData = fs.readFileSync(geoPath, "utf-8");
    const geoJson = JSON.parse(geoData);

    return NextResponse.json(geoJson, {
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=604800",
      },
    });
  } catch (error) {
    console.error("Erro ao buscar GeoJSON dos municípios:", error);
    return NextResponse.json(
      { error: "Erro ao buscar GeoJSON dos municípios" },
      { status: 500 }
    );
  }
}
