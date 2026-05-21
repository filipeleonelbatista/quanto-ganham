"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import ThemeToggle from "@/components/ThemeToggle";
import Legend from "@/components/Map/Legend";
import StateDetail from "@/components/Map/StateDetail";
import FiltroHeader from "@/components/Filters/FiltroHeader";
import SobreModal from "@/components/SobreModal";
import { AppLogo } from "@/components/AppLogo";
import { ArrowLeft, Loader2, Info } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { getRendaValueRange } from "@/lib/colors";
import type {
  GeoJSON as GeoJSONType,
  RendaData,
  Estado,
  Recorte,
} from "@/types";

/** Fixed metric for map / legend (recorte UI removed). */
const RECORTE_ATIVO: Recorte = "percentil95";

// Dynamic import do mapa para evitar SSR issues com Leaflet
const BrazilMap = dynamic(() => import("@/components/Map/BrazilMap"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-full bg-muted/50">
      <div className="text-center">
        <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Carregando mapa...</p>
      </div>
    </div>
  ),
});

export default function HomePage() {
  const { t, locale } = useI18n();

  // --- Estado global ---
  const [geoEstados, setGeoEstados] = useState<GeoJSONType | null>(null);
  const [geoMunicipios, setGeoMunicipios] = useState<GeoJSONType | null>(null);
  const [rendaEstados, setRendaEstados] = useState<RendaData[]>([]);
  const [rendaMunicipios, setRendaMunicipios] = useState<RendaData[]>([]);
  const [estados, setEstados] = useState<Estado[]>([]);
  const [viewMode, setViewMode] = useState<"estados" | "municipios">("estados");
  const [selectedEstado, setSelectedEstado] = useState<string | null>(null);
  const [selectedEstadoDetail, setSelectedEstadoDetail] = useState<{
    sigla: string;
    nome: string;
    rendaMedia?: number;
    percentil95?: number;
    indiceGini?: number;
  } | null>(null);
  const [sobreOpen, setSobreOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMunicipioIbge, setSelectedMunicipioIbge] = useState<string | null>(null);

  // --- Carregar dados iniciais ---
  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);

        const [geoRes, estadosRes] = await Promise.all([
          fetch("/api/geo-estados"),
          fetch("/api/estados"),
        ]);

        if (!geoRes.ok) throw new Error("Erro ao carregar GeoJSON dos estados");
        if (!estadosRes.ok) throw new Error("Erro ao carregar estados");

        const geoData = await geoRes.json();
        const estadosData = await estadosRes.json();

        setGeoEstados(geoData);
        setEstados(estadosData);

        // Carregar dados de renda dos estados
        const rendaRes = await fetch("/api/dados/estados");
        if (rendaRes.ok) {
          const rendaData = await rendaRes.json();
          setRendaEstados(rendaData);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erro ao carregar dados");
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  useEffect(() => {
    async function loadRendaEstados() {
      const res = await fetch("/api/dados/estados");
      if (res.ok) {
        const data = await res.json();
        setRendaEstados(data);
      }
    }

    if (viewMode === "estados") {
      loadRendaEstados();
    }
  }, [viewMode]);

  // --- Carregar municípios quando um estado é selecionado ---
  const loadMunicipios = useCallback(
    async (estadoSigla: string) => {
      try {
        setLoading(true);
        setSelectedMunicipioIbge(null);

        const params = new URLSearchParams({ estado: estadoSigla });

        const [geoRes, rendaRes] = await Promise.all([
          fetch(`/api/geo-municipios?estado=${estadoSigla}`),
          fetch(`/api/dados/municipios?${params.toString()}`),
        ]);

        if (geoRes.ok) {
          const geoData = await geoRes.json();
          setGeoMunicipios(geoData);
        }

        if (rendaRes.ok) {
          const rendaData = await rendaRes.json();
          setRendaMunicipios(rendaData);
        }

        setViewMode("municipios");
        setSelectedEstado(estadoSigla);

        // Encontrar detalhes do estado
        const estado = estados.find((e) => e.sigla === estadoSigla);
        const rendaEstado = rendaEstados.find(
          (r) => r.location_code === estadoSigla
        );

        setSelectedEstadoDetail({
          sigla: estadoSigla,
          nome: estado?.name || estadoSigla,
          rendaMedia: rendaEstado?.renda_media,
          percentil95: rendaEstado?.renda_percentil_95,
          indiceGini: rendaEstado?.indice_gini,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erro ao carregar municípios");
      } finally {
        setLoading(false);
      }
    },
    [estados, rendaEstados]
  );

  const handleEstadoClick = (sigla: string) => {
    loadMunicipios(sigla);
  };

  const closeStateDetail = useCallback(() => {
    setSelectedEstadoDetail(null);
    setSelectedMunicipioIbge(null);
  }, []);

  const handleBackToEstados = () => {
    setViewMode("estados");
    setSelectedEstado(null);
    setSelectedEstadoDetail(null);
    setSelectedMunicipioIbge(null);
    setGeoMunicipios(null);
    setRendaMunicipios([]);
  };

  // --- Transformar dados da API ---
  const transformRendaData = (
    data: unknown[],
    codeField: string
  ): RendaData[] => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return data.map((item: any) => {
      const locationCode =
        codeField === "estado_code"
          ? item.sigla || item.estado_code || ""
          : item.ibge_code || item.municipio_code || "";

      return {
        location_code: locationCode,
        location_name: item.name || item.municipio_name || "",
        location_type: codeField === "estado_code" ? "estado" : "municipio",
        state_code: item.state_code,
        ano: item.ano || 2022,
        setor: item.setor || "Total",
        escolaridade: item.escolaridade || "Total",
        genero: item.genero || "Total",
        faixa_etaria: item.faixa_etaria || "Total",
        renda_media: item.renda_media || 0,
        renda_percentil_95: item.renda_percentil_95 || undefined,
        indice_gini: item.indice_gini || undefined,
        populacao_amostra: item.populacao_amostra || 0,
      };
    });
  };

  const currentGeoData = viewMode === "estados" ? geoEstados : geoMunicipios;
  const currentRendaData = useMemo(
    () =>
      viewMode === "estados"
        ? transformRendaData(rendaEstados, "estado_code")
        : transformRendaData(rendaMunicipios, "municipio_code"),
    [viewMode, rendaEstados, rendaMunicipios],
  );

  const valueRange = useMemo(
    () => getRendaValueRange(currentRendaData, RECORTE_ATIVO),
    [currentRendaData],
  );

  useEffect(() => {
    const desc = {
      "pt-BR":
        "Mapa interativo de renda no Brasil: média salarial, limiar do Top 5% (P95), Índice de Gini e municípios por estado. Dados oficiais do IBGE — Censo 2022 e PNAD Contínua.",
      en: "Interactive income map of Brazil: average pay, top 5% threshold (P95), Gini index, and municipalities by state. Official IBGE data — 2022 Census and PNAD Contínua.",
      es: "Mapa interactivo de ingresos en Brasil: salario promedio, umbral del top 5% (P95), índice de Gini y municipios por estado. Datos oficiales del IBGE — Censo 2022 y PNAD Contínua.",
    }[locale];
    const meta = document.querySelector('meta[name="description"]');
    if (meta && desc) {
      meta.setAttribute("content", desc);
    }
  }, [locale]);

  // --- Render ---
  if (error) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="text-center space-y-4">
          <div className="text-4xl">⚠️</div>
          <h2 className="text-xl font-semibold">{t("map.error")}</h2>
          <p className="text-muted-foreground max-w-md">{error}</p>
          <p className="text-sm text-muted-foreground">
            Execute{" "}
            <code className="bg-muted px-2 py-1 rounded">
              scripts/setup-database.sh
            </code>{" "}
            para baixar os dados do IBGE.
          </p>
          <Button onClick={() => window.location.reload()}>
            {t("map.retry")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-2.5 border-b bg-card shrink-0 gap-2">
        {/* Left: logo + title */}
        <div className="flex items-center gap-3 min-w-0">
          {viewMode === "municipios" && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleBackToEstados}
              className="h-9 gap-1.5 shrink-0 px-2.5"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">{t("header.back")}</span>
            </Button>
          )}

          <AppLogo ariaLabel={t("app.logoAriaLabel")} />

          <h1 className="truncate text-base font-bold tracking-tight text-foreground sm:text-lg">
            {t("app.title")}
          </h1>
        </div>

        {/* Right: controls */}
        <div className="flex items-center gap-2 shrink-0">
          <FiltroHeader />

          {/* Sobre button */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSobreOpen(true)}
            title={t("header.about")}
            className="w-9 h-9"
          >
            <Info className="w-4 h-4" />
          </Button>

          <ThemeToggle />
        </div>
      </header>

      {/* Main content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Map area */}
        <div className="flex-1 relative">
          {/* State detail panel */}
          {selectedEstadoDetail && viewMode === "municipios" && (
            <div className="absolute top-3 right-3 z-[1000] hidden lg:block">
              <StateDetail
                sigla={selectedEstadoDetail.sigla}
                nome={selectedEstadoDetail.nome}
                rendaMedia={selectedEstadoDetail.rendaMedia}
                percentil95={selectedEstadoDetail.percentil95}
                indiceGini={selectedEstadoDetail.indiceGini}
                recorte={RECORTE_ATIVO}
                valueRange={valueRange}
                municipiosRenda={currentRendaData}
                selectedMunicipioIbge={selectedMunicipioIbge}
                onSelectMunicipio={setSelectedMunicipioIbge}
                onClose={closeStateDetail}
              />
            </div>
          )}

          {/* Mobile state detail */}
          {selectedEstadoDetail && viewMode === "municipios" && (
            <div className="absolute bottom-4 left-4 right-4 z-[1000] lg:hidden">
              <StateDetail
                sigla={selectedEstadoDetail.sigla}
                nome={selectedEstadoDetail.nome}
                rendaMedia={selectedEstadoDetail.rendaMedia}
                percentil95={selectedEstadoDetail.percentil95}
                indiceGini={selectedEstadoDetail.indiceGini}
                recorte={RECORTE_ATIVO}
                valueRange={valueRange}
                municipiosRenda={currentRendaData}
                selectedMunicipioIbge={selectedMunicipioIbge}
                onSelectMunicipio={setSelectedMunicipioIbge}
                onClose={closeStateDetail}
              />
            </div>
          )}

          {/* Legend */}
          <Legend recorte={RECORTE_ATIVO} valueRange={valueRange} />

          {/* Map */}
          <BrazilMap
            geoData={currentGeoData}
            rendaData={currentRendaData}
            valueRange={valueRange}
            onEstadoClick={handleEstadoClick}
            selectedMunicipioCode={
              viewMode === "municipios" ? selectedMunicipioIbge : null
            }
            onMunicipioClick={setSelectedMunicipioIbge}
            viewMode={viewMode}
            selectedEstado={selectedEstado || undefined}
            recorte={RECORTE_ATIVO}
          />

          {/* Loading overlay */}
          {loading && (
            <div className="absolute inset-0 bg-background/80 flex items-center justify-center z-[1000]">
              <div className="text-center">
                <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-primary" />
                <p className="text-sm text-muted-foreground">
                  {t("map.loading")}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="px-4 py-2.5 border-t bg-card text-sm text-muted-foreground flex flex-wrap items-center justify-between gap-x-4 gap-y-1 shrink-0">
        <span>{t("footer.source")}</span>
        <span>{t("footer.revision")}</span>
      </footer>

      {/* Sobre Modal */}
      <SobreModal open={sobreOpen} onOpenChange={setSobreOpen} />
    </div>
  );
}
