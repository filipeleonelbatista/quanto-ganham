"use client";

import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  formatRenda,
  getCorFaixaDinamica,
  getValorRecorteParaMapa,
  getEffectiveRecorteForFormat,
  formatValorRecorte,
} from "@/lib/colors";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n/context";
import { useTheme } from "next-themes";
import { MapPin, TrendingUp, Users, Scale } from "lucide-react";
import type { Recorte, RendaData } from "@/types";

interface StateDetailProps {
  sigla: string;
  nome: string;
  rendaMedia?: number;
  percentil95?: number;
  indiceGini?: number;
  recorte: Recorte;
  onClose: () => void;
  /** Same min/max as map choropleth for the current slice. */
  valueRange?: { min: number; max: number } | null;
  /** Municipality rows for the open state (map slice). */
  municipiosRenda: RendaData[];
  selectedMunicipioIbge: string | null;
  onSelectMunicipio: (ibgeCode: string) => void;
}

export default function StateDetail({
  sigla,
  nome,
  rendaMedia,
  percentil95,
  indiceGini,
  recorte,
  onClose,
  valueRange,
  municipiosRenda,
  selectedMunicipioIbge,
  onSelectMunicipio,
}: StateDetailProps) {
  const { t } = useI18n();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const [showHighest, setShowHighest] = useState(true);

  const topMunicipios = useMemo(() => {
    const rows = municipiosRenda
      .map((d) => {
        const valor = getValorRecorteParaMapa(d, recorte);
        return {
          code: d.location_code,
          name: (d.location_name || "").trim() || d.location_code,
          valor: valor ?? 0,
          row: d,
        };
      })
      .filter((x) => x.valor > 0 && x.code)
      .sort((a, b) =>
        showHighest ? b.valor - a.valor : a.valor - b.valor,
      )
      .slice(0, 10);
    return rows;
  }, [municipiosRenda, recorte, showHighest]);

  const activeValue = useMemo(() => {
    if (recorte === "percentil95" && percentil95 && percentil95 > 0)
      return percentil95;
    if (recorte === "gini" && indiceGini && indiceGini > 0) return indiceGini;
    if (rendaMedia && rendaMedia > 0) return rendaMedia;
    return 0;
  }, [recorte, rendaMedia, percentil95, indiceGini]);

  const stateColor = useMemo(() => {
    if (!activeValue || activeValue <= 0) {
      return isDark ? "#4b5563" : "#d1d5db";
    }
    if (valueRange && valueRange.max >= valueRange.min) {
      return getCorFaixaDinamica(
        activeValue,
        valueRange.min,
        valueRange.max,
        isDark,
      );
    }
    return isDark ? "#4b5563" : "#d1d5db";
  }, [activeValue, valueRange, isDark]);

  return (
    <Card
      className="flex min-h-0 w-96 max-w-[min(24rem,calc(100vw-1.5rem))] max-h-[min(88vh,36rem)] flex-col overflow-hidden shadow-xl"
      style={{ borderTop: `4px solid ${stateColor}` }}
    >
      <CardHeader className="pb-2 pt-4 px-4 shrink-0 space-y-0">
        <div className="flex items-start justify-between gap-3">
          <CardTitle className="text-base sm:text-lg font-semibold leading-snug pr-1">
            {nome} ({sigla})
          </CardTitle>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            aria-label="Fechar"
          >
            ✕
          </button>
        </div>
      </CardHeader>
      <CardContent className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden px-4 pb-4 pt-0">
        {rendaMedia !== undefined && (
          <div
            className={cn(
              "flex items-center gap-3 rounded-lg p-2 -mx-2 shrink-0",
              recorte === "media" && "bg-primary/5 ring-1 ring-primary/20",
            )}
          >
            <div className="p-2 rounded-full bg-primary/10">
              <TrendingUp className="w-4 h-4 text-primary" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">
                {t("stateDetail.rendaMedia")}
              </p>
              <p className="text-base font-semibold tabular-nums">
                {formatRenda(rendaMedia)}
              </p>
            </div>
            {recorte === "media" && (
              <Badge variant="outline" className="ml-auto text-xs shrink-0">
                Ativo
              </Badge>
            )}
          </div>
        )}

        {percentil95 !== undefined && percentil95 > 0 && (
          <div
            className={cn(
              "flex items-center gap-3 rounded-lg p-2 -mx-2 shrink-0",
              recorte === "percentil95" &&
                "bg-amber-500/5 ring-1 ring-amber-500/20",
            )}
          >
            <div className="p-2 rounded-full bg-amber-500/10">
              <Users className="w-4 h-4 text-amber-500" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">
                {t("stateDetail.top5")}
              </p>
              <p className="text-base font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                {formatRenda(percentil95)}
              </p>
            </div>
            {recorte === "percentil95" && (
              <Badge variant="outline" className="ml-auto text-xs shrink-0">
                Ativo
              </Badge>
            )}
          </div>
        )}

        {indiceGini !== undefined && indiceGini > 0 && (
          <div
            className={cn(
              "rounded-lg p-2 -mx-2 shrink-0",
              recorte === "gini" && "bg-red-500/5 ring-1 ring-red-500/20",
            )}
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 rounded-full bg-red-500/10">
                <Scale className="w-4 h-4 text-red-500" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-muted-foreground">
                  {t("stateDetail.gini")}
                </p>
                <p className="text-base font-semibold tabular-nums">
                  {indiceGini.toFixed(3)}
                </p>
              </div>
              {recorte === "gini" && (
                <Badge variant="outline" className="text-xs shrink-0">
                  Ativo
                </Badge>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{t("stateDetail.giniLow")}</span>
                <span>{t("stateDetail.giniHigh")}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full",
                      recorte === "gini"
                        ? "bg-gradient-to-r from-red-500 via-yellow-500 to-green-500"
                        : "bg-gradient-to-r from-green-500 via-yellow-500 to-red-500",
                    )}
                    style={{ width: `${Math.min(indiceGini * 100, 100)}%` }}
                  />
                </div>
                <Badge variant="outline" className="text-xs shrink-0">
                  {indiceGini.toFixed(3)}
                </Badge>
              </div>
            </div>
          </div>
        )}

        {topMunicipios.length > 0 && (
          <>
            <Separator className="shrink-0" />
            {/* flex-1 + min-h-0: table scrolls; footer (hint/note) stays below without overlap */}
            <div className="flex min-h-0 flex-1 flex-col gap-2">
              <p className="shrink-0 text-sm font-semibold text-foreground">
                {t("stateDetail.topMunicipiosTitle")}
              </p>
              <div
                className="flex h-8 shrink-0 rounded-md bg-muted p-px"
                role="group"
                aria-label={t("stateDetail.topMunicipiosTitle")}
              >
                <button
                  type="button"
                  onClick={() => setShowHighest(true)}
                  className={cn(
                    "flex flex-1 items-center justify-center rounded-sm px-2 text-xs font-medium leading-tight transition-colors",
                    showHighest
                      ? "bg-background text-foreground shadow-sm ring-1 ring-border"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                  aria-pressed={showHighest}
                >
                  {t("stateDetail.topMunicipiosHighest")}
                </button>
                <button
                  type="button"
                  onClick={() => setShowHighest(false)}
                  className={cn(
                    "flex flex-1 items-center justify-center rounded-sm px-2 text-xs font-medium leading-tight transition-colors",
                    !showHighest
                      ? "bg-background text-foreground shadow-sm ring-1 ring-border"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                  aria-pressed={!showHighest}
                >
                  {t("stateDetail.topMunicipiosLowest")}
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden rounded-md border border-border">
                <table className="w-full caption-bottom text-sm">
                  <thead className="sticky top-0 z-[1] bg-muted/95 backdrop-blur-sm">
                    <tr className="border-b border-border text-left">
                      <th className="w-9 px-2.5 py-2 text-xs font-semibold text-foreground">
                        {t("stateDetail.colRank")}
                      </th>
                      <th className="px-2.5 py-2 text-xs font-semibold text-foreground">
                        {t("stateDetail.colMunicipio")}
                      </th>
                      <th className="whitespace-nowrap px-2.5 py-2 text-right text-xs font-semibold text-foreground">
                        {t("stateDetail.colValue")}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {topMunicipios.map((m, idx) => {
                      const fmt = getEffectiveRecorteForFormat(m.row, recorte);
                      const selected =
                        selectedMunicipioIbge != null &&
                        String(selectedMunicipioIbge) === String(m.code);
                      return (
                        <tr
                          key={m.code}
                          className={cn(
                            "cursor-pointer border-b border-border/60 transition-colors last:border-0",
                            selected
                              ? "bg-primary/15 hover:bg-primary/20"
                              : "hover:bg-muted/60",
                          )}
                          onClick={() => onSelectMunicipio(m.code)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              onSelectMunicipio(m.code);
                            }
                          }}
                          tabIndex={0}
                          role="button"
                        >
                          <td className="px-2.5 py-2 tabular-nums text-muted-foreground">
                            {idx + 1}
                          </td>
                          <td className="max-w-[11rem] truncate px-2.5 py-2 font-medium text-foreground">
                            {m.name}
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2 text-right tabular-nums">
                            {formatValorRecorte(m.valor, fmt)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        <div className="flex shrink-0 items-start gap-2 border-t border-border/60 pt-3 text-sm leading-snug text-muted-foreground">
          <MapPin className="mt-0.5 size-4 shrink-0 opacity-80" />
          <span>{t("stateDetail.clickHint")}</span>
        </div>

        {percentil95 === undefined || percentil95 === 0 ? (
          <div className="text-sm text-muted-foreground bg-muted/50 rounded-lg px-3 py-2.5 shrink-0 leading-snug">
            <strong className="text-foreground">Nota:</strong>{" "}
            {t("stateDetail.notePercentil95")}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
