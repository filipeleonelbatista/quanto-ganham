"use client";

import { useMemo } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { X } from "lucide-react";
import type { FiltroValores, FiltrosAtivos } from "@/types";

interface FilterContentProps {
  filtros: FiltrosAtivos;
  onFilterChange: (filtros: FiltrosAtivos) => void;
  filtroValores: Record<string, FiltroValores[]>;
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: FiltroValores[];
}) {
  const labelMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const opt of options) {
      m.set(opt.codigo, opt.descricao);
    }
    return m;
  }, [options]);

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium">{label}</label>
      <Select value={value} onValueChange={(v) => v && onChange(v)}>
        <SelectTrigger>
          <SelectValue placeholder={`Selecione ${label.toLowerCase()}`}>
            {(v: string | null) => (v ? labelMap.get(v) ?? v : null)}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {options.map((opt) => (
            <SelectItem key={opt.codigo} value={opt.codigo}>
              {opt.descricao}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function ActiveFilters({
  filtros,
  onRemove,
}: {
  filtros: FiltrosAtivos;
  onRemove: (key: keyof FiltrosAtivos) => void;
}) {
  const activeEntries = Object.entries(filtros).filter(
    ([, v]) => v !== undefined && v !== "todos"
  );

  if (activeEntries.length === 0) return null;

  const labels: Record<string, string> = {
    setor: "Setor",
    escolaridade: "Escolaridade",
    genero: "Gênero",
    faixa_etaria: "Idade",
    ano: "Ano",
  };

  return (
    <div className="flex flex-wrap gap-2">
      {activeEntries.map(([key, val]) => (
        <Badge key={key} variant="secondary" className="gap-1">
          {labels[key]}: {val}
          <button
            onClick={() => onRemove(key as keyof FiltrosAtivos)}
            className="ml-1 hover:text-destructive"
          >
            <X className="w-3 h-3" />
          </button>
        </Badge>
      ))}
    </div>
  );
}

export default function FilterContent({
  filtros,
  onFilterChange,
  filtroValores,
}: FilterContentProps) {
  const updateFilter = (key: keyof FiltrosAtivos, value: string) => {
    onFilterChange({ ...filtros, [key]: value === "todos" ? undefined : value });
  };

  const removeFilter = (key: keyof FiltrosAtivos) => {
    const newFiltros = { ...filtros };
    delete newFiltros[key];
    onFilterChange(newFiltros);
  };

  const clearAll = () => {
    onFilterChange({});
  };

  const hasActiveFilters = Object.values(filtros).some(
    (v) => v !== undefined && v !== "todos"
  );

  return (
    <div className="space-y-4">
      <ActiveFilters filtros={filtros} onRemove={removeFilter} />

      <Separator />

      <FilterSelect
        label="Setor Econômico"
        value={filtros.setor || "todos"}
        onChange={(v) => updateFilter("setor", v)}
        options={filtroValores.setor || []}
      />

      <FilterSelect
        label="Escolaridade"
        value={filtros.escolaridade || "todos"}
        onChange={(v) => updateFilter("escolaridade", v)}
        options={filtroValores.escolaridade || []}
      />

      <FilterSelect
        label="Gênero"
        value={filtros.genero || "todos"}
        onChange={(v) => updateFilter("genero", v)}
        options={filtroValores.genero || []}
      />

      <FilterSelect
        label="Faixa Etária"
        value={filtros.faixa_etaria || "todos"}
        onChange={(v) => updateFilter("faixa_etaria", v)}
        options={filtroValores.faixa_etaria || []}
      />

      <Separator />

      {hasActiveFilters && (
        <Button variant="outline" size="sm" onClick={clearAll} className="w-full">
          <X className="w-4 h-4 mr-2" />
          Limpar todos os filtros
        </Button>
      )}
    </div>
  );
}
