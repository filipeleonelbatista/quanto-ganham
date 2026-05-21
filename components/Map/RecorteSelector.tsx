"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useI18n } from "@/lib/i18n/context";
import type { Recorte } from "@/types";

interface RecorteSelectorProps {
  value: Recorte;
  onChange: (recorte: Recorte) => void;
}

export default function RecorteSelector({
  value,
  onChange,
}: RecorteSelectorProps) {
  const { t } = useI18n();

  const recorteLabels: Record<Recorte, string> = {
    percentil95: t("recorte.top5"),
    media: t("recorte.media"),
    gini: t("recorte.gini"),
  };

  return (
    <Select value={value} onValueChange={(v) => onChange(v as Recorte)}>
      <SelectTrigger className="w-[180px]">
        <SelectValue placeholder={t("recorte.selectLabel")}>
          {(v: string | null) =>
            v ? recorteLabels[v as Recorte] ?? v : null
          }
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="percentil95">{t("recorte.top5")}</SelectItem>
        <SelectItem value="media">{t("recorte.media")}</SelectItem>
        <SelectItem value="gini">{t("recorte.gini")}</SelectItem>
      </SelectContent>
    </Select>
  );
}
