"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { Languages } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";

/** Header controls: language only (recorte / filters removed from UI). */
export default function FiltroHeader() {
  const { locale, setLocale, t } = useI18n();

  return (
    <div className="flex items-center gap-2">
      <Select
        value={locale}
        onValueChange={(v) => setLocale(v as typeof locale)}
      >
        <SelectTrigger
          size="sm"
          className="h-9 w-auto shrink-0 gap-1.5 px-2.5 py-0 text-sm font-medium border-input [&_svg]:size-4"
          title={t("locale.selectLabel")}
        >
          <Languages className="size-4 shrink-0" />
        </SelectTrigger>
        <SelectContent align="end">
          <SelectItem value="pt-BR">Português</SelectItem>
          <SelectItem value="en">English</SelectItem>
          <SelectItem value="es">Español</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
