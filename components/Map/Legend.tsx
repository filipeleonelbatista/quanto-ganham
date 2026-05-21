"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { formatValorRecorte, getChoroplethGradientCss } from "@/lib/colors";
import { useI18n } from "@/lib/i18n/context";
import { useTheme } from "next-themes";
import type { Recorte } from "@/types";
import type { TranslationKey } from "@/lib/i18n/types";

interface LegendProps {
  recorte: Recorte;
  valueRange: { min: number; max: number } | null;
}

const METRIC_KEYS: Record<Recorte, TranslationKey> = {
  percentil95: "legend.metric.percentil95",
  media: "legend.metric.media",
  gini: "legend.metric.gini",
};

export default function Legend({ recorte, valueRange }: LegendProps) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  const isDark = mounted && resolvedTheme === "dark";
  const { t } = useI18n();

  const gradient = getChoroplethGradientCss(isDark);

  return (
    <Card className="absolute bottom-4 left-4 z-[1000] w-64 max-w-[calc(100vw-2rem)] shadow-md">
      <CardContent className="p-4">
        <p className="text-sm font-semibold mb-1.5 text-foreground">
          {t("legend.title")}
        </p>
        <p className="text-xs text-muted-foreground mb-3 leading-snug">
          {t(METRIC_KEYS[recorte])}
        </p>
        {valueRange ? (
          <>
            <div
              className="h-3.5 w-full rounded-md border border-border mb-3"
              style={{ background: gradient }}
            />
            <div className="flex justify-between gap-3 text-xs text-muted-foreground leading-snug">
              <div className="min-w-0">
                <span className="block text-sm font-medium text-foreground">
                  {t("legend.scaleLow")}
                </span>
                <span className="tabular-nums text-sm text-foreground">
                  {formatValorRecorte(valueRange.min, recorte)}
                </span>
              </div>
              <div className="min-w-0 text-right">
                <span className="block text-sm font-medium text-foreground">
                  {t("legend.scaleHigh")}
                </span>
                <span className="tabular-nums text-sm text-foreground">
                  {formatValorRecorte(valueRange.max, recorte)}
                </span>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-3 leading-relaxed">
              {t("legend.scaleHint")}
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">{t("legend.scaleEmpty")}</p>
        )}
      </CardContent>
    </Card>
  );
}
