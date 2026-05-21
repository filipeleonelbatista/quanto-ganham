# Recortes de Visualização por Estado — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Adicionar 3 recortes de visualização (Top 5% mais ricos, Média salarial, Estado que paga menos) com escala vermelho→verde, labels com leader lines, i18n pt-BR/en/es via Context API, botão de dúvida, filtro no header, e novo logo.

**Architecture:** Componentes modulares (RecorteSelector, StateLabels, FiltroHeader, SobreModal) que se comunicam via props compartilhadas em page.tsx. i18n via React Context. Escala de cores dinâmica baseada no recorte ativo.

**Tech Stack:** Next.js 16, React 19, Leaflet/react-leaflet, Tailwind v4, shadcn/ui, TypeScript

---

### Task 1: i18n — types, translations, context

**Files:**
- Create: `lib/i18n/types.ts`
- Create: `lib/i18n/translations.ts`
- Create: `lib/i18n/context.tsx`

- [ ] **Step 1: Create i18n types**

Write `lib/i18n/types.ts`:
```ts
export type Locale = "pt-BR" | "en" | "es";

export type TranslationKey =
  | "recorte.top5"
  | "recorte.media"
  | "recorte.gini"
  | "recorte.selectLabel"
  | "filtros.title"
  | "filtros.setor"
  | "filtros.escolaridade"
  | "filtros.genero"
  | "filtros.faixa_etaria"
  | "filtros.clear"
  | "filtros.active"
  | "mapa.legenda_titulo_media"
  | "mapa.legenda_titulo_percentil95"
  | "mapa.legenda_titulo_gini"
  | "mapa.popup_renda_media"
  | "sobre.title"
  | "sobre.fonte_titulo"
  | "sobre.fonte_descricao"
  | "sobre.metodologia_titulo"
  | "sobre.metodologia_renda_media"
  | "sobre.metodologia_top5"
  | "sobre.metodologia_gini"
  | "sobre.tratamento_titulo"
  | "sobre.tratamento_descricao"
  | "sobre.limitacoes_titulo"
  | "sobre.limitacoes_descricao"
  | "header.voltar"
  | "header.filtros"
  | "stateDetail.renda_media"
  | "stateDetail.top5"
  | "stateDetail.gini"
  | "stateDetail.clique_municipio"
  | "stateDetail.nota_percentil"
  | "footer.fonte"
  | "footer.revisao";

export type Translations = Record<Locale, Record<TranslationKey, string>>;
```

- [ ] **Step 2: Create translations data**

Write `lib/i18n/translations.ts`:
```ts
import { Translations } from "./types";

export const translations: Translations = {
  "pt-BR": {
    "recorte.top5": "Top 5% mais ricos",
    "recorte.media": "Média salarial",
    "recorte.gini": "Estado que paga menos",
    "recorte.selectLabel": "Recorte:",
    "filtros.title": "Filtros",
    "filtros.setor": "Setor Econômico",
    "filtros.escolaridade": "Escolaridade",
    "filtros.genero": "Gênero",
    "filtros.faixa_etaria": "Faixa Etária",
    "filtros.clear": "Limpar todos os filtros",
    "filtros.active": "Filtros ativos",
    "mapa.legenda_titulo_media": "Renda Média (R$)",
    "mapa.legenda_titulo_percentil95": "Top 5% (R$)",
    "mapa.legenda_titulo_gini": "Índice de Gini",
    "mapa.popup_renda_media": "Renda média:",
    "sobre.title": "Sobre os dados",
    "sobre.fonte_titulo": "Fonte dos Dados",
    "sobre.fonte_descricao": "Instituto Brasileiro de Geografia e Estatística (IBGE) — Censo Demográfico 2022 / PNAD Contínua.",
    "sobre.metodologia_titulo": "Metodologia",
    "sobre.metodologia_renda_media": "Renda média: rendimento médio mensal do trabalho principal da população ocupada.",
    "sobre.metodologia_top5": "Top 5%: valor mínimo de renda para estar entre os 5% mais ricos do estado.",
    "sobre.metodologia_gini": "Gini: índice de desigualdade de renda, onde 0 = igualdade total e 1 = desigualdade máxima.",
    "sobre.tratamento_titulo": "Tratamento dos Dados",
    "sobre.tratamento_descricao": "Dados agregados por Unidade da Federação. Valores aproximados para fins de visualização. Atualizado com base na última divulgação disponível do IBGE.",
    "sobre.limitacoes_titulo": "Limitações",
    "sobre.limitacoes_descricao": "Estes dados representam médias estaduais e podem ocultar variações internas significativas entre municípios e regiões.",
    "header.voltar": "Voltar",
    "header.filtros": "Filtros",
    "stateDetail.renda_media": "Renda média",
    "stateDetail.top5": "Top 5% (5% mais ricos)",
    "stateDetail.gini": "Índice de Gini",
    "stateDetail.clique_municipio": "Clique em um município no mapa para ver detalhes específicos da localidade.",
    "stateDetail.nota_percentil": "Nota: Dados de percentil 95 por município estarão disponíveis quando o IBGE liberar os microdados do Censo 2022 (previsto para 2026).",
    "footer.fonte": "Fontes: IBGE - Censo 2022 / PNAD Contínua",
    "footer.revisao": "Dados sujeitos a revisão pelo IBGE",
  },
  en: {
    "recorte.top5": "Top 5% richest",
    "recorte.media": "Average salary",
    "recorte.gini": "Lowest paying state",
    "recorte.selectLabel": "View:",
    "filtros.title": "Filters",
    "filtros.setor": "Economic Sector",
    "filtros.escolaridade": "Education",
    "filtros.genero": "Gender",
    "filtros.faixa_etaria": "Age Group",
    "filtros.clear": "Clear all filters",
    "filtros.active": "Active filters",
    "mapa.legenda_titulo_media": "Average Income (R$)",
    "mapa.legenda_titulo_percentil95": "Top 5% (R$)",
    "mapa.legenda_titulo_gini": "Gini Index",
    "mapa.popup_renda_media": "Average income:",
    "sobre.title": "About the data",
    "sobre.fonte_titulo": "Data Source",
    "sobre.fonte_descricao": "Brazilian Institute of Geography and Statistics (IBGE) — 2022 Census / Continuous PNAD.",
    "sobre.metodologia_titulo": "Methodology",
    "sobre.metodologia_renda_media": "Average income: mean monthly income from the main job of the employed population.",
    "sobre.metodologia_top5": "Top 5%: minimum income threshold to be among the richest 5% in the state.",
    "sobre.metodologia_gini": "Gini: income inequality index, where 0 = perfect equality and 1 = maximum inequality.",
    "sobre.tratamento_titulo": "Data Treatment",
    "sobre.tratamento_descricao": "Data aggregated by state. Approximate values for visualization purposes. Updated based on the latest available IBGE release.",
    "sobre.limitacoes_titulo": "Limitations",
    "sobre.limitacoes_descricao": "These data represent state averages and may hide significant internal variation between municipalities and regions.",
    "header.voltar": "Back",
    "header.filtros": "Filters",
    "stateDetail.renda_media": "Average income",
    "stateDetail.top5": "Top 5% (richest 5%)",
    "stateDetail.gini": "Gini Index",
    "stateDetail.clique_municipio": "Click on a municipality on the map to see location-specific details.",
    "stateDetail.nota_percentil": "Note: Municipality-level percentile 95 data will be available when IBGE releases the 2022 Census microdata (expected 2026).",
    "footer.fonte": "Sources: IBGE - 2022 Census / Continuous PNAD",
    "footer.revisao": "Data subject to revision by IBGE",
  },
  es: {
    "recorte.top5": "Top 5% más ricos",
    "recorte.media": "Salario medio",
    "recorte.gini": "Estado que paga menos",
    "recorte.selectLabel": "Vista:",
    "filtros.title": "Filtros",
    "filtros.setor": "Sector Económico",
    "filtros.escolaridade": "Educación",
    "filtros.genero": "Género",
    "filtros.faixa_etaria": "Grupo de Edad",
    "filtros.clear": "Limpiar todos los filtros",
    "filtros.active": "Filtros activos",
    "mapa.legenda_titulo_media": "Ingreso Medio (R$)",
    "mapa.legenda_titulo_percentil95": "Top 5% (R$)",
    "mapa.legenda_titulo_gini": "Índice de Gini",
    "mapa.popup_renda_media": "Ingreso medio:",
    "sobre.title": "Sobre los datos",
    "sobre.fonte_titulo": "Fuente de Datos",
    "sobre.fonte_descricao": "Instituto Brasileño de Geografía y Estadística (IBGE) — Censo Demográfico 2022 / PNAD Contínua.",
    "sobre.metodologia_titulo": "Metodología",
    "sobre.metodologia_renda_media": "Ingreso medio: ingreso mensual promedio del trabajo principal de la población ocupada.",
    "sobre.metodologia_top5": "Top 5%: ingreso mínimo para estar entre el 5% más rico del estado.",
    "sobre.metodologia_gini": "Gini: índice de desigualdad de ingresos, donde 0 = igualdad total y 1 = desigualdad máxima.",
    "sobre.tratamento_titulo": "Tratamiento de Datos",
    "sobre.tratamento_descricao": "Datos agregados por estado. Valores aproximados para fines de visualización. Actualizado según la última divulgación disponible del IBGE.",
    "sobre.limitacoes_titulo": "Limitaciones",
    "sobre.limitacoes_descricao": "Estos datos representan promedios estatales y pueden ocultar variaciones internas significativas entre municipios y regiones.",
    "header.voltar": "Volver",
    "header.filtros": "Filtros",
    "stateDetail.renda_media": "Ingreso medio",
    "stateDetail.top5": "Top 5% (5% más ricos)",
    "stateDetail.gini": "Índice de Gini",
    "stateDetail.clique_municipio": "Haga clic en un municipio en el mapa para ver detalles específicos de la localidad.",
    "stateDetail.nota_percentil": "Nota: Los datos del percentil 95 por municipio estarán disponibles cuando el IBGE publique los microdatos del Censo 2022 (previsto para 2026).",
    "footer.fonte": "Fuentes: IBGE - Censo 2022 / PNAD Contínua",
    "footer.revisao": "Datos sujetos a revisión por IBGE",
  },
};
```

- [ ] **Step 3: Create i18n context**

Write `lib/i18n/context.tsx`:
```tsx
"use client";

import { createContext, useContext, useState, useCallback, ReactNode } from "react";
import type { Locale, TranslationKey } from "./types";
import { translations } from "./translations";

interface I18nContextType {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: TranslationKey) => string;
}

const I18nContext = createContext<I18nContextType | null>(null);

function getInitialLocale(): Locale {
  if (typeof window === "undefined") return "pt-BR";
  const stored = localStorage.getItem("locale") as Locale | null;
  if (stored && ["pt-BR", "en", "es"].includes(stored)) return stored;
  return "pt-BR";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(getInitialLocale);

  const setLocale = useCallback((newLocale: Locale) => {
    setLocaleState(newLocale);
    localStorage.setItem("locale", newLocale);
  }, []);

  const t = useCallback(
    (key: TranslationKey): string => {
      return translations[locale][key] || key;
    },
    [locale]
  );

  return (
    <I18nContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextType {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}
```

- [ ] **Step 4: Verify files compile**

Run: `npx tsc --noEmit` in project root. Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add lib/i18n/ && git commit -m "feat: add i18n infrastructure (pt-BR, en, es)"
```

---

### Task 2: Types — Recorte type

**Files:**
- Modify: `types/index.ts`

- [ ] **Step 1: Add Recorte type**

Add after the `FiltrosAtivos` interface:
```ts
export type Recorte = "percentil95" | "media" | "gini";
```

- [ ] **Step 2: Verify**

Run: `npx tsc --noEmit`. Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add types/index.ts && git commit -m "feat: add Recorte type"
```

---

### Task 3: Colors — escala vermelho→verde por recorte

**Files:**
- Modify: `lib/colors.ts`

- [ ] **Step 1: Rewrite colors.ts with dynamic palette**

Replace content of `lib/colors.ts`:
```ts
import { CorFaixa, Recorte } from "@/types";

type Paleta = CorFaixa[];

const PALETA_VERMELHO_VERDE: Omit<CorFaixa, "min" | "max">[] = [
  { label: "Muito baixo", color: "#dc2626", darkColor: "#7f1d1d" },
  { label: "Baixo", color: "#ea580c", darkColor: "#9a3412" },
  { label: "Médio-baixo", color: "#eab308", darkColor: "#854d0e" },
  { label: "Médio", color: "#84cc16", darkColor: "#3f6212" },
  { label: "Alto", color: "#22c55e", darkColor: "#14532d" },
  { label: "Muito alto", color: "#16a34a", darkColor: "#052e16" },
];

const FAIXAS_MEDIA: Paleta = [
  { min: 0, max: 1800, ...PALETA_VERMELHO_VERDE[0] },
  { min: 1800, max: 2200, ...PALETA_VERMELHO_VERDE[1] },
  { min: 2200, max: 2600, ...PALETA_VERMELHO_VERDE[2] },
  { min: 2600, max: 3100, ...PALETA_VERMELHO_VERDE[3] },
  { min: 3100, max: 3600, ...PALETA_VERMELHO_VERDE[4] },
  { min: 3600, max: Infinity, ...PALETA_VERMELHO_VERDE[5] },
];

const FAIXAS_PERCENTIL95: Paleta = [
  { min: 0, max: 5500, ...PALETA_VERMELHO_VERDE[0] },
  { min: 5500, max: 6500, ...PALETA_VERMELHO_VERDE[1] },
  { min: 6500, max: 7500, ...PALETA_VERMELHO_VERDE[2] },
  { min: 7500, max: 9500, ...PALETA_VERMELHO_VERDE[3] },
  { min: 9500, max: 11000, ...PALETA_VERMELHO_VERDE[4] },
  { min: 11000, max: Infinity, ...PALETA_VERMELHO_VERDE[5] },
];

const FAIXAS_GINI: Paleta = [
  { min: 0, max: 0.475, ...PALETA_VERMELHO_VERDE[0] },
  { min: 0.475, max: 0.500, ...PALETA_VERMELHO_VERDE[1] },
  { min: 0.500, max: 0.525, ...PALETA_VERMELHO_VERDE[2] },
  { min: 0.525, max: 0.550, ...PALETA_VERMELHO_VERDE[3] },
  { min: 0.550, max: 0.575, ...PALETA_VERMELHO_VERDE[4] },
  { min: 0.575, max: Infinity, ...PALETA_VERMELHO_VERDE[5] },
];

const PALETAS: Record<Recorte, Paleta> = {
  media: FAIXAS_MEDIA,
  percentil95: FAIXAS_PERCENTIL95,
  gini: FAIXAS_GINI,
};

export function getFaixas(recorte: Recorte): Paleta {
  return PALETAS[recorte];
}

export function getCorFaixa(
  valor: number,
  recorte: Recorte,
  isDark: boolean = false
): string {
  const faixas = PALETAS[recorte];
  const faixa = faixas.find((f) => valor >= f.min && valor < f.max);
  if (!faixa) {
    const last = faixas[faixas.length - 1];
    return isDark ? last.darkColor : last.color;
  }
  return isDark ? faixa.darkColor : faixa.color;
}

export function formatRenda(valor: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(valor);
}

export function formatValorRecorte(valor: number, recorte: Recorte): string {
  if (recorte === "gini") return `Gini ${valor.toFixed(3)}`;
  return formatRenda(valor);
}
```

- [ ] **Step 2: Run TypeScript check**

Run: `npx tsc --noEmit`. Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add lib/colors.ts && git commit -m "feat: add red-green color palette per recorte"
```

---

### Task 4: FilterPanel refactoring — extrair FilterContent

**Files:**
- Modify: `components/Filters/FilterPanel.tsx`

- [ ] **Step 1: Refactor FilterPanel to export FilterContent**

Replace the entire file. New version keeps `FilterSelect`, `ActiveFilters`, and `filterContent` as before, but exports a standalone `FilterContent` component, and `FilterPanel` itself becomes the mobile-only Sheet entry. Remove the desktop Card sidebar.

Write `components/Filters/FilterPanel.tsx`:
```tsx
"use client";

import { useState } from "react";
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
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Filter, X } from "lucide-react";
import type { FiltroValores, FiltrosAtivos } from "@/types";

interface FilterPanelProps {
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
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium">{label}</label>
      <Select value={value} onValueChange={(v) => v && onChange(v)}>
        <SelectTrigger>
          <SelectValue placeholder={`Selecione ${label.toLowerCase()}`} />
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

export function FilterContent({
  filtros,
  onFilterChange,
  filtroValores,
}: FilterPanelProps) {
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

// Mobile-only: Sheet trigger. Desktop uses FiltroHeader popover instead.
export default function FilterPanel(props: FilterPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { filtros, onFilterChange, filtroValores } = props;

  const hasActiveFilters = Object.values(filtros).some(
    (v) => v !== undefined && v !== "todos"
  );

  const activeCount = Object.values(filtros).filter(
    (v) => v !== undefined && v !== "todos"
  ).length;

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Filter className="w-4 h-4" />
          Filtros
          {hasActiveFilters && (
            <Badge variant="secondary" className="ml-1 px-1.5 py-0 text-xs">
              {activeCount}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-80">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Filter className="w-4 h-4" />
            Filtros
          </SheetTitle>
        </SheetHeader>
        <ScrollArea className="h-[calc(100vh-8rem)] mt-4">
          <FilterContent
            filtros={filtros}
            onFilterChange={onFilterChange}
            filtroValores={filtroValores}
          />
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
```

- [ ] **Step 2: Run TypeScript check**

Run: `npx tsc --noEmit`. Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add components/Filters/FilterPanel.tsx && git commit -m "refactor: extract FilterContent, remove desktop sidebar"
```

---

### Task 5: FiltroHeader — botão de filtros no header

**Files:**
- Create: `components/Filters/FiltroHeader.tsx`

- [ ] **Step 1: Create FiltroHeader component**

Write `components/Filters/FiltroHeader.tsx`:
```tsx
"use client";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Filter } from "lucide-react";
import { FilterContent } from "./FilterPanel";
import type { FiltroValores, FiltrosAtivos } from "@/types";

interface FiltroHeaderProps {
  filtros: FiltrosAtivos;
  onFilterChange: (filtros: FiltrosAtivos) => void;
  filtroValores: Record<string, FiltroValores[]>;
}

export default function FiltroHeader({
  filtros,
  onFilterChange,
  filtroValores,
}: FiltroHeaderProps) {
  const hasActiveFilters = Object.values(filtros).some(
    (v) => v !== undefined && v !== "todos"
  );

  const activeCount = Object.values(filtros).filter(
    (v) => v !== undefined && v !== "todos"
  ).length;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Filter className="w-4 h-4" />
          <span className="hidden sm:inline">Filtros</span>
          {hasActiveFilters && (
            <Badge variant="secondary" className="ml-1 px-1.5 py-0 text-xs">
              {activeCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80" align="end">
        <FilterContent
          filtros={filtros}
          onFilterChange={onFilterChange}
          filtroValores={filtroValores}
        />
      </PopoverContent>
    </Popover>
  );
}
```

- [ ] **Step 2: Run TypeScript check**

Run: `npx tsc --noEmit`. Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add components/Filters/FiltroHeader.tsx && git commit -m "feat: add FiltroHeader component for desktop popover"
```

---

### Task 6: SobreModal — botão de dúvida

**Files:**
- Create: `components/SobreModal.tsx`

- [ ] **Step 1: Create SobreModal component**

Write `components/SobreModal.tsx`:
```tsx
"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { HelpCircle } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useI18n } from "@/lib/i18n/context";

export default function SobreModal() {
  const { t } = useI18n();

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="w-8 h-8" title={t("sobre.title")}>
          <HelpCircle className="w-4 h-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-primary" />
            {t("sobre.title")}
          </DialogTitle>
        </DialogHeader>
        <ScrollArea className="max-h-[70vh] pr-4">
          <div className="space-y-6">
            <section>
              <h3 className="font-semibold text-sm mb-1">{t("sobre.fonte_titulo")}</h3>
              <p className="text-sm text-muted-foreground">{t("sobre.fonte_descricao")}</p>
            </section>
            <Separator />
            <section>
              <h3 className="font-semibold text-sm mb-2">{t("sobre.metodologia_titulo")}</h3>
              <ul className="space-y-2 text-sm text-muted-foreground list-disc list-inside">
                <li>{t("sobre.metodologia_renda_media")}</li>
                <li>{t("sobre.metodologia_top5")}</li>
                <li>{t("sobre.metodologia_gini")}</li>
              </ul>
            </section>
            <Separator />
            <section>
              <h3 className="font-semibold text-sm mb-1">{t("sobre.tratamento_titulo")}</h3>
              <p className="text-sm text-muted-foreground">{t("sobre.tratamento_descricao")}</p>
            </section>
            <Separator />
            <section>
              <h3 className="font-semibold text-sm mb-1">{t("sobre.limitacoes_titulo")}</h3>
              <p className="text-sm text-muted-foreground">{t("sobre.limitacoes_descricao")}</p>
            </section>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 2: Run TypeScript check**

Run: `npx tsc --noEmit`. Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add components/SobreModal.tsx && git commit -m "feat: add SobreModal with data source info"
```

---

### Task 7: Legend — título e escala dinâmicos

**Files:**
- Modify: `components/Map/Legend.tsx`

- [ ] **Step 1: Update Legend to accept recorte prop**

Write `components/Map/Legend.tsx`:
```tsx
"use client";

import { getFaixas, formatRenda, formatValorRecorte } from "@/lib/colors";
import { useTheme } from "next-themes";
import { Card, CardContent } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n/context";
import type { Recorte } from "@/types";

interface LegendProps {
  recorte: Recorte;
}

const TITULOS: Record<Recorte, string> = {
  media: "mapa.legenda_titulo_media",
  percentil95: "mapa.legenda_titulo_percentil95",
  gini: "mapa.legenda_titulo_gini",
};

export default function Legend({ recorte }: LegendProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const { t } = useI18n();
  const faixas = getFaixas(recorte);

  return (
    <Card className="absolute bottom-4 left-4 z-[1000] w-56">
      <CardContent className="p-3">
        <p className="text-xs font-semibold mb-2 text-muted-foreground">
          {t(TITULOS[recorte])}
        </p>
        <div className="space-y-1">
          {faixas.map((faixa, i) => (
            <div key={i} className="flex items-center gap-2">
              <div
                className="w-4 h-4 rounded shrink-0 border border-border"
                style={{
                  backgroundColor: isDark ? faixa.darkColor : faixa.color,
                }}
              />
              <span className="text-xs text-muted-foreground">
                {recorte === "gini"
                  ? faixa.label
                  : `${formatRenda(faixa.min)} - ${faixa.max === Infinity ? "+" : formatRenda(faixa.max)}`}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 2: Run TypeScript check**

Run: `npx tsc --noEmit`. Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add components/Map/Legend.tsx && git commit -m "feat: Legend dynamic title and colors per recorte"
```

---

### Task 8: StateDetail — destaque do recorte ativo

**Files:**
- Modify: `components/Map/StateDetail.tsx`

- [ ] **Step 1: Update StateDetail with recorte prop**

Write `components/Map/StateDetail.tsx`:
```tsx
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { formatRenda, formatValorRecorte } from "@/lib/colors";
import { useI18n } from "@/lib/i18n/context";
import { MapPin, TrendingUp, Users } from "lucide-react";
import type { Recorte } from "@/types";

interface StateDetailProps {
  sigla: string;
  nome: string;
  rendaMedia?: number;
  percentil95?: number;
  indiceGini?: number;
  recorte: Recorte;
  onClose: () => void;
}

export default function StateDetail({
  sigla,
  nome,
  rendaMedia,
  percentil95,
  indiceGini,
  recorte,
  onClose,
}: StateDetailProps) {
  const { t } = useI18n();

  const getActiveRecorteValue = (): string | null => {
    if (recorte === "percentil95" && percentil95) return formatValorRecorte(percentil95, recorte);
    if (recorte === "media" && rendaMedia) return formatValorRecorte(rendaMedia, recorte);
    if (recorte === "gini" && indiceGini) return formatValorRecorte(indiceGini, recorte);
    return null;
  };

  return (
    <Card className="w-80 shadow-xl">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">
            {nome} ({sigla})
          </CardTitle>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            ✕
          </button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {rendaMedia !== undefined && (
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-full ${recorte === "media" ? "bg-primary/20 ring-2 ring-primary" : "bg-primary/10"}`}>
              <TrendingUp className={`w-4 h-4 ${recorte === "media" ? "text-primary" : "text-muted-foreground"}`} />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{t("stateDetail.renda_media")}</p>
              <p className={`text-lg font-semibold ${recorte === "media" ? "text-foreground" : "text-muted-foreground"}`}>
                {formatRenda(rendaMedia)}
              </p>
            </div>
          </div>
        )}

        {percentil95 !== undefined && percentil95 > 0 && (
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-full ${recorte === "percentil95" ? "bg-amber-500/20 ring-2 ring-amber-500" : "bg-amber-500/10"}`}>
              <Users className={`w-4 h-4 ${recorte === "percentil95" ? "text-amber-500" : "text-amber-500/60"}`} />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{t("stateDetail.top5")}</p>
              <p className={`text-lg font-semibold ${recorte === "percentil95" ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground"}`}>
                {formatRenda(percentil95)}
              </p>
            </div>
          </div>
        )}

        {indiceGini !== undefined && indiceGini > 0 && (
          <div>
            <p className="text-xs text-muted-foreground mb-1">{t("stateDetail.gini")}</p>
            <div className="flex items-center gap-2">
              <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className={`h-full rounded-full ${recorte === "gini" ? "bg-gradient-to-r from-red-500 via-yellow-500 to-green-500" : "bg-gradient-to-r from-green-500 via-yellow-500 to-red-500"}`}
                  style={{ width: `${(indiceGini || 0) * 100}%` }}
                />
              </div>
              <Badge variant={recorte === "gini" ? "default" : "outline"} className="text-xs">
                {indiceGini.toFixed(3)}
              </Badge>
            </div>
          </div>
        )}

        <Separator />

        <div className="flex items-start gap-2 text-xs text-muted-foreground">
          <MapPin className="w-3 h-3 mt-0.5 shrink-0" />
          <span>{t("stateDetail.clique_municipio")}</span>
        </div>

        {percentil95 === undefined || percentil95 === 0 ? (
          <div className="text-xs text-muted-foreground bg-muted/50 rounded-lg p-2">
            <strong>{t("stateDetail.nota_percentil")}</strong>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 2: Run TypeScript check**

Run: `npx tsc --noEmit`. Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add components/Map/StateDetail.tsx && git commit -m "feat: StateDetail highlights active recorte, uses i18n"
```

---

### Task 9: RecorteSelector — seletor de recorte

**Files:**
- Create: `components/Map/RecorteSelector.tsx`

- [ ] **Step 1: Create RecorteSelector component**

Write `components/Map/RecorteSelector.tsx`:
```tsx
"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n/context";
import type { Recorte } from "@/types";

interface RecorteSelectorProps {
  value: Recorte;
  onChange: (recorte: Recorte) => void;
}

export default function RecorteSelector({ value, onChange }: RecorteSelectorProps) {
  const { t } = useI18n();

  return (
    <Card className="absolute top-3 right-3 z-[1000]">
      <CardContent className="p-2">
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground whitespace-nowrap">
            {t("recorte.selectLabel")}
          </span>
          <Select value={value} onValueChange={(v) => v && onChange(v as Recorte)}>
            <SelectTrigger className="w-44 h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="percentil95" className="text-xs">
                {t("recorte.top5")}
              </SelectItem>
              <SelectItem value="media" className="text-xs">
                {t("recorte.media")}
              </SelectItem>
              <SelectItem value="gini" className="text-xs">
                {t("recorte.gini")}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 2: Run TypeScript check**

Run: `npx tsc --noEmit`. Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add components/Map/RecorteSelector.tsx && git commit -m "feat: add RecorteSelector component"
```

---

### Task 10: StateLabels — labels com leader lines no mapa

**Files:**
- Create: `components/Map/StateLabels.tsx`

- [ ] **Step 1: Create StateLabels component**

Write `components/Map/StateLabels.tsx`:
```tsx
"use client";

import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";
import type { GeoJSON as GeoJSONType, RendaData, Recorte } from "@/types";
import { getCorFaixa, formatValorRecorte } from "@/lib/colors";

interface StateLabelsProps {
  geoData: GeoJSONType | null;
  rendaData: RendaData[];
  recorte: Recorte;
  viewMode: "estados" | "municipios";
  isDark: boolean;
}

// Estados pequenos que sempre precisam de leader line no zoom 4
const SMALL_STATES = new Set(["DF", "SE", "AL", "RN", "PB", "ES", "RJ", "RR", "AP", "AC", "SC"]);

function getLabelOffset(
  sigla: string,
  bounds: L.LatLngBounds,
  map: L.Map
): { lat: number; lng: number; direction: "left" | "right" } {
  const center = bounds.getCenter();
  const ne = bounds.getNorthEast();
  const sw = bounds.getSouthWest();
  const widthPx = Math.abs(
    map.latLngToContainerPoint(ne).x - map.latLngToContainerPoint(sw).x
  );

  // States on the left side of the map go right, right side go left
  // Use the center longitude to decide
  if (center.lng < -50) {
    // Left side states (AM, PA, etc.) - label to the right
    return { lat: center.lat, lng: center.lng + 1.5, direction: "right" };
  } else {
    // Right side states - label to the left
    return { lat: center.lat, lng: center.lng - 1.5, direction: "left" };
  }
}

export default function StateLabels({
  geoData,
  rendaData,
  recorte,
  viewMode,
  isDark,
}: StateLabelsProps) {
  const map = useMap();
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!geoData || viewMode !== "estados") return;

    // Build renda map based on recorte
    const rendaMap = new Map<string, number>();
    for (const d of rendaData) {
      let valor = 0;
      if (recorte === "media") valor = d.renda_media;
      else if (recorte === "percentil95") valor = d.renda_percentil_95 || 0;
      else if (recorte === "gini") valor = d.indice_gini || 0;
      rendaMap.set(d.location_code, valor);
    }

    // Clean up previous labels
    if (layerGroupRef.current) {
      map.removeLayer(layerGroupRef.current);
    }
    const layerGroup = L.layerGroup().addTo(map);
    layerGroupRef.current = layerGroup;

    const zoom = map.getZoom();

    // Only show labels at state zoom level
    if (zoom < 3) return;

    for (const feature of geoData.features) {
      const sigla = feature.properties?.sigla as string || "";
      if (!sigla) continue;

      const valor = rendaMap.get(sigla) || 0;
      if (valor === 0) continue;

      const name = feature.properties?.name as string || sigla;

      // Create a temporary layer to get bounds
      const tempLayer = L.geoJSON(feature as any);
      const bounds = tempLayer.getBounds();
      const center = bounds.getCenter();

      // Determine if label needs leader line
      const pointCenter = map.latLngToContainerPoint(center);
      const pointNE = map.latLngToContainerPoint(bounds.getNorthEast());
      const pointSW = map.latLngToContainerPoint(bounds.getSouthWest());
      const areaPx = Math.abs((pointNE.x - pointSW.x) * (pointNE.y - pointSW.y));

      const needsLeader = SMALL_STATES.has(sigla) || areaPx < 20000;

      if (needsLeader) {
        const offset = getLabelOffset(sigla, bounds, map);
        const offsetPoint = L.latLng(offset.lat, offset.lng);

        // Leader line
        const line = L.polyline([center, offsetPoint], {
          color: "#6b7280",
          weight: 1,
          dashArray: "4, 4",
          opacity: 0.6,
        });
        layerGroup.addLayer(line);

        // Label
        const icon = L.divIcon({
          className: "state-label-icon",
          html: `<div style="
            font-family: Geist, sans-serif;
            font-size: 11px;
            font-weight: 600;
            color: ${isDark ? "#e5e7eb" : "#1f2937"};
            background: ${isDark ? "rgba(17,24,39,0.85)" : "rgba(255,255,255,0.9)"};
            padding: 2px 6px;
            border-radius: 4px;
            border: 1px solid ${isDark ? "#374151" : "#d1d5db"};
            white-space: nowrap;
            text-align: center;
            pointer-events: none;
          ">${name}<br/>${formatValorRecorte(valor, recorte)}</div>`,
          iconSize: [0, 0],
          iconAnchor: offset.direction === "right" ? [0, 0] : [0, 0],
        });

        const marker = L.marker(offsetPoint, { icon });
        layerGroup.addLayer(marker);
      } else {
        // Label inside state
        const tooltip = L.tooltip({
          permanent: true,
          direction: "center",
          className: "state-label-inner",
          content: `<div style="
            font-family: Geist, sans-serif;
            font-size: 12px;
            font-weight: 600;
            text-shadow: 0 0 4px ${isDark ? "rgba(0,0,0,0.8)" : "rgba(255,255,255,0.8)"};
            text-align: center;
            pointer-events: none;
            color: ${isDark ? "#f3f4f6" : "#111827"};
          ">${name}<br/>${formatValorRecorte(valor, recorte)}</div>`,
        });

        // Add tooltip via a temporary marker at center
        const tempMarker = L.marker(center, {
          opacity: 0,
          interactive: false,
        });
        tempMarker.bindTooltip(tooltip).openTooltip();
        layerGroup.addLayer(tempMarker);
      }
    }

    return () => {
      if (layerGroupRef.current) {
        map.removeLayer(layerGroupRef.current);
        layerGroupRef.current = null;
      }
    };
  }, [geoData, rendaData, recorte, viewMode, map, isDark]);

  // Re-render on map move end (zoom/pan)
  useEffect(() => {
    const handleMoveEnd = () => {
      // Force re-render by triggering the main effect
      // We do this by dispatching a custom event or using a workaround
      // Actually, since the effect depends on geoData, rendaData, etc.,
      // and these don't change on move, we need a different approach.
      // We'll listen to moveend and update a counter to force re-render.
    };

    // We rely on the main effect's dependencies.
    // For moveend, we need a simpler approach: recreate on moveend.
    const moveEndHandler = () => {
      // Remove and re-add layer group
      if (layerGroupRef.current) {
        map.removeLayer(layerGroupRef.current);
        layerGroupRef.current = null;
      }
    };

    map.on("moveend", moveEndHandler);
    return () => {
      map.off("moveend", moveEndHandler);
    };
  }, [map]);

  return null;
}
```

**Note:** The moveend handler above just clears labels without re-adding them. A simpler approach: make labels re-creation depend on `map.getZoom()` by passing zoom as state. Let's fix the approach below.

- [ ] **Step 2: Fix the StateLabels for zoom reactivity**

Replace `StateLabels.tsx` with a version that tracks zoom and re-renders properly:

```tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";
import type { GeoJSON as GeoJSONType, RendaData, Recorte } from "@/types";
import { formatValorRecorte } from "@/lib/colors";

interface StateLabelsProps {
  geoData: GeoJSONType | null;
  rendaData: RendaData[];
  recorte: Recorte;
  viewMode: "estados" | "municipios";
  isDark: boolean;
}

const SMALL_STATES = new Set(["DF", "SE", "AL", "RN", "PB", "ES", "RJ", "RR", "AP", "AC", "SC"]);

function getRendaPorRecorte(d: RendaData, recorte: Recorte): number {
  if (recorte === "media") return d.renda_media;
  if (recorte === "percentil95") return d.renda_percentil_95 || 0;
  return d.indice_gini || 0;
}

export default function StateLabels({
  geoData,
  rendaData,
  recorte,
  viewMode,
  isDark,
}: StateLabelsProps) {
  const map = useMap();
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const [zoom, setZoom] = useState(map.getZoom());

  // Track zoom and map moves
  useEffect(() => {
    const handleMoveEnd = () => setZoom(map.getZoom());
    map.on("moveend", handleMoveEnd);
    return () => {
      map.off("moveend", handleMoveEnd);
    };
  }, [map]);

  useEffect(() => {
    if (!geoData || viewMode !== "estados" || zoom < 3) {
      if (layerGroupRef.current) {
        map.removeLayer(layerGroupRef.current);
        layerGroupRef.current = null;
      }
      return;
    }

    // Build renda map
    const rendaMap = new Map<string, number>();
    for (const d of rendaData) {
      rendaMap.set(d.location_code, getRendaPorRecorte(d, recorte));
    }

    // Clean previous
    if (layerGroupRef.current) {
      map.removeLayer(layerGroupRef.current);
    }
    const layerGroup = L.layerGroup().addTo(map);
    layerGroupRef.current = layerGroup;

    for (const feature of geoData.features) {
      const sigla = feature.properties?.sigla as string || "";
      if (!sigla) continue;

      const valor = rendaMap.get(sigla) || 0;
      if (valor === 0) continue;

      const name = feature.properties?.name as string || sigla;
      const tempLayer = L.geoJSON(feature as any);
      const bounds = tempLayer.getBounds();
      const center = bounds.getCenter();

      const pointCenter = map.latLngToContainerPoint(center);
      const pointNE = map.latLngToContainerPoint(bounds.getNorthEast());
      const pointSW = map.latLngToContainerPoint(bounds.getSouthWest());
      const areaPx = Math.abs((pointNE.x - pointSW.x) * (pointNE.y - pointSW.y));

      const needsLeader = SMALL_STATES.has(sigla) || areaPx < 20000;

      const labelHtml = `<div style="
        font-family: Geist, sans-serif;
        font-size: 11px;
        font-weight: 600;
        color: ${isDark ? "#e5e7eb" : "#1f2937"};
        white-space: nowrap;
        text-align: center;
        pointer-events: none;
      ">${formatValorRecorte(valor, recorte)}</div>`;

      if (needsLeader) {
        // Offset label to the right of the state
        const boundsWidth = bounds.getEast() - bounds.getWest();
        const offsetLng = center.lng + boundsWidth * 1.2;
        const offsetPoint = L.latLng(center.lat, offsetLng);

        // Leader line (dashed, from center to label)
        const line = L.polyline([center, offsetPoint], {
          color: "#6b7280",
          weight: 1,
          dashArray: "3, 5",
          opacity: 0.5,
        });
        layerGroup.addLayer(line);

        // Label marker
        const icon = L.divIcon({
          className: "",
          html: `<div style="
            font-family: Geist, sans-serif;
            font-size: 11px;
            font-weight: 600;
            color: ${isDark ? "#e5e7eb" : "#1f2937"};
            background: ${isDark ? "rgba(17,24,39,0.85)" : "rgba(255,255,255,0.9)"};
            padding: 2px 6px;
            border-radius: 4px;
            border: 1px solid ${isDark ? "#374151" : "#d1d5db"};
            white-space: nowrap;
            text-align: center;
            pointer-events: none;
          ">${name}<br/>${formatValorRecorte(valor, recorte)}</div>`,
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        });

        const marker = L.marker(offsetPoint, { icon, interactive: false });
        layerGroup.addLayer(marker);
      } else {
        // Tooltip inside state
        const labelMarker = L.marker(center, {
          icon: L.divIcon({
            className: "",
            html: `<div style="
              font-family: Geist, sans-serif;
              font-size: 12px;
              font-weight: 700;
              text-shadow: 0 0 4px ${isDark ? "rgba(0,0,0,0.9)" : "rgba(255,255,255,0.9)"};
              color: ${isDark ? "#f3f4f6" : "#111827"};
              text-align: center;
              pointer-events: none;
            ">${formatValorRecorte(valor, recorte)}</div>`,
            iconSize: [0, 0],
            iconAnchor: [0, 0],
          }),
          interactive: false,
        });
        layerGroup.addLayer(labelMarker);
      }
    }

    return () => {
      if (layerGroupRef.current) {
        map.removeLayer(layerGroupRef.current);
        layerGroupRef.current = null;
      }
    };
  }, [geoData, rendaData, recorte, viewMode, map, zoom, isDark]);

  return null;
}
```

- [ ] **Step 3: Run TypeScript check**

Run: `npx tsc --noEmit`. Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add components/Map/StateLabels.tsx && git commit -m "feat: add StateLabels with leader lines"
```

---

### Task 11: BrazilMap — integrar labels e recorte

**Files:**
- Modify: `components/Map/BrazilMap.tsx`

- [ ] **Step 1: Update BrazilMap with recorte prop and StateLabels**

Replace content of `BrazilMap.tsx`:
```tsx
"use client";

import { useEffect, useState } from "react";
import { MapContainer, TileLayer, GeoJSON, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { GeoJSON as GeoJSONType, FiltrosAtivos, RendaData, Recorte } from "@/types";
import { getCorFaixa, formatRenda, getFaixas } from "@/lib/colors";
import { useTheme } from "next-themes";
import StateLabels from "./StateLabels";

// Fix para ícones do Leaflet no Next.js
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

interface BrazilMapProps {
  geoData: GeoJSONType | null;
  rendaData: RendaData[];
  filtros: FiltrosAtivos;
  onEstadoClick?: (sigla: string) => void;
  viewMode: "estados" | "municipios";
  selectedEstado?: string;
  recorte: Recorte;
}

function MapController({
  viewMode,
  selectedEstado,
}: {
  viewMode: "estados" | "municipios";
  selectedEstado?: string;
}) {
  const map = useMap();

  useEffect(() => {
    if (viewMode === "estados") {
      map.setView([-14.235, -51.9253], 4);
    } else if (selectedEstado) {
      const estadoCenters: Record<string, [number, number]> = {
        AC: [-9.02, -70.81], AL: [-9.57, -36.78], AP: [0.9, -52.0],
        AM: [-3.47, -65.1], BA: [-12.97, -38.51], CE: [-3.71, -38.54],
        DF: [-15.78, -47.93], ES: [-20.31, -40.33], GO: [-16.68, -49.25],
        MA: [-2.55, -44.3], MG: [-19.91, -43.93], MS: [-20.46, -54.62],
        MT: [-15.6, -56.09], PA: [-1.45, -48.48], PB: [-7.11, -34.86],
        PE: [-8.04, -34.87], PI: [-5.08, -42.8], PR: [-25.42, -49.27],
        RJ: [-22.9, -43.17], RN: [-5.79, -35.2], RO: [-8.76, -63.9],
        RR: [2.82, -60.67], RS: [-30.03, -51.22], SC: [-27.59, -48.54],
        SE: [-10.9, -37.07], SP: [-23.55, -46.63], TO: [-10.17, -48.33],
      };
      const center = estadoCenters[selectedEstado];
      if (center) {
        map.setView(center, 7);
      }
    }
  }, [viewMode, selectedEstado, map]);

  return null;
}

export default function BrazilMap({
  geoData,
  rendaData,
  filtros,
  onEstadoClick,
  viewMode,
  selectedEstado,
  recorte,
}: BrazilMapProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const [hoveredFeature, setHoveredFeature] = useState<string | null>(null);

  // Criar mapa de renda por código de localização (usando a métrica do recorte)
  const rendaMap = new Map<string, number>();
  for (const d of rendaData) {
    let valor = 0;
    if (recorte === "media") valor = d.renda_media;
    else if (recorte === "percentil95") valor = d.renda_percentil_95 || 0;
    else if (recorte === "gini") valor = d.indice_gini || 0;
    rendaMap.set(d.location_code, valor);
  }

  const getFeatureStyle = (feature: any) => {
    const sigla = feature.properties?.sigla || "";
    const munId = feature.properties?.id || "";
    const key = viewMode === "estados" ? sigla : munId;
    const valor = rendaMap.get(key) || 0;
    const isHovered = hoveredFeature === key;

    return {
      fillColor: getCorFaixa(valor, recorte, isDark),
      weight: isHovered ? 3 : 1,
      opacity: 1,
      color: isDark ? "#e5e7eb" : "#374151",
      fillOpacity: isHovered ? 0.9 : 0.7,
    };
  };

  const onEachFeature = (feature: any, layer: any) => {
    const sigla = feature.properties?.sigla || "";
    const munId = feature.properties?.id || "";
    const name = feature.properties?.name || "";
    const key = viewMode === "estados" ? sigla : munId;
    const valor = rendaMap.get(key) || 0;

    layer.on({
      mouseover: () => {
        setHoveredFeature(key);
        layer.setStyle({ weight: 3, fillOpacity: 0.9 });
        layer.bringToFront();
      },
      mouseout: () => {
        setHoveredFeature(null);
        layer.setStyle(getFeatureStyle(feature));
      },
      click: () => {
        if (viewMode === "estados" && sigla && onEstadoClick) {
          onEstadoClick(sigla);
        }
      },
    });

    if (valor > 0) {
      const label = recorte === "gini" ? valor.toFixed(3) : formatRenda(valor);
      layer.bindPopup(
        `<div style="font-family: sans-serif; min-width: 150px;">
          <strong>${name}${sigla ? ` (${sigla})` : ""}</strong><br/>
          R$: ${label}
        </div>`
      );
    }
  };

  if (!geoData) {
    return (
      <div className="flex items-center justify-center h-full bg-muted/50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Carregando mapa...</p>
        </div>
      </div>
    );
  }

  return (
    <MapContainer
      center={[-14.235, -51.9253]}
      zoom={4}
      className="h-full w-full z-0"
      zoomControl={false}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url={
          isDark
            ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            : "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        }
      />
      <MapController viewMode={viewMode} selectedEstado={selectedEstado} />
      <GeoJSON
        data={geoData}
        style={getFeatureStyle}
        onEachFeature={onEachFeature}
      />
      <StateLabels
        geoData={geoData}
        rendaData={rendaData}
        recorte={recorte}
        viewMode={viewMode}
        isDark={isDark}
      />
    </MapContainer>
  );
}
```

- [ ] **Step 2: Run TypeScript check**

Run: `npx tsc --noEmit`. Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add components/Map/BrazilMap.tsx && git commit -m "feat: BrazilMap uses dynamic recorte and StateLabels"
```

---

### Task 12: Header e layout — logo, i18n, layout.tsx, page.tsx

**Files:**
- Modify: `app/layout.tsx`
- Modify: `app/page.tsx`

- [ ] **Step 1: Add I18nProvider to layout.tsx**

Wrap children with I18nProvider:
```tsx
import { I18nProvider } from "@/lib/i18n/context";
// ...
<I18nProvider>
  <TooltipProvider>{children}</TooltipProvider>
</I18nProvider>
```

- [ ] **Step 2: Update page.tsx — header with logo, recorte state, filtro header, sobre modal**

Replace `app/page.tsx` completely with the updated version. Key changes:
1. Add Recorte state: `const [recorte, setRecorte] = useState<Recorte>("percentil95");`
2. Replace MapPin logo with new gradient logo square
3. Remove subtitle `<p>`
4. Add FiltroHeader and SobreModal to header controls
5. Add RecorteSelector to map
6. Pass recorte to BrazilMap, Legend, StateDetail
7. Remove FilterPanel from sidebar (it was already removed in Task 4)
8. Use FilterPanel only for mobile (Sheet)
9. Remove footer (we'll keep it but translated via i18n)

Write `app/page.tsx`:
```tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import ThemeToggle from "@/components/ThemeToggle";
import FilterPanel from "@/components/Filters/FilterPanel";
import FiltroHeader from "@/components/Filters/FiltroHeader";
import Legend from "@/components/Map/Legend";
import StateDetail from "@/components/Map/StateDetail";
import RecorteSelector from "@/components/Map/RecorteSelector";
import SobreModal from "@/components/SobreModal";
import { useI18n } from "@/lib/i18n/context";
import { ArrowLeft, Loader2 } from "lucide-react";
import type {
  GeoJSON as GeoJSONType,
  FiltrosAtivos,
  FiltroValores,
  RendaData,
  Estado,
  Recorte,
} from "@/types";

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

function LocaleSelector() {
  const { locale, setLocale } = useI18n();
  return (
    <select
      value={locale}
      onChange={(e) => setLocale(e.target.value as any)}
      className="h-8 text-xs bg-background border border-input rounded-md px-2 cursor-pointer focus:outline-none focus:ring-2 focus:ring-ring"
    >
      <option value="pt-BR">🇧🇷 PT</option>
      <option value="en">🇺🇸 EN</option>
      <option value="es">🇪🇸 ES</option>
    </select>
  );
}

export default function HomePage() {
  const { t } = useI18n();
  const [geoEstados, setGeoEstados] = useState<GeoJSONType | null>(null);
  const [geoMunicipios, setGeoMunicipios] = useState<GeoJSONType | null>(null);
  const [rendaEstados, setRendaEstados] = useState<RendaData[]>([]);
  const [rendaMunicipios, setRendaMunicipios] = useState<RendaData[]>([]);
  const [filtroValores, setFiltroValores] = useState<Record<string, FiltroValores[]>>({});
  const [estados, setEstados] = useState<Estado[]>([]);
  const [filtros, setFiltros] = useState<FiltrosAtivos>({});
  const [viewMode, setViewMode] = useState<"estados" | "municipios">("estados");
  const [selectedEstado, setSelectedEstado] = useState<string | null>(null);
  const [selectedEstadoDetail, setSelectedEstadoDetail] = useState<{
    sigla: string;
    nome: string;
    rendaMedia?: number;
    percentil95?: number;
    indiceGini?: number;
  } | null>(null);
  const [recorte, setRecorte] = useState<Recorte>("percentil95");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Carregar dados iniciais
  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [geoRes, filtrosRes, estadosRes] = await Promise.all([
          fetch("/api/geo-estados"),
          fetch("/api/filtros"),
          fetch("/api/estados"),
        ]);

        if (!geoRes.ok) throw new Error("Erro ao carregar GeoJSON dos estados");
        if (!filtrosRes.ok) throw new Error("Erro ao carregar filtros");
        if (!estadosRes.ok) throw new Error("Erro ao carregar estados");

        const geoData = await geoRes.json();
        const filtrosData = await filtrosRes.json();
        const estadosData = await estadosRes.json();

        setGeoEstados(geoData);
        setFiltroValores(filtrosData);
        setEstados(estadosData);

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

  // Carregar dados de renda com filtros
  useEffect(() => {
    async function loadRendaEstados() {
      const params = new URLSearchParams();
      if (filtros.setor) params.set("setor", filtros.setor);
      if (filtros.escolaridade) params.set("escolaridade", filtros.escolaridade);
      if (filtros.genero) params.set("genero", filtros.genero);
      if (filtros.faixa_etaria) params.set("faixa_etaria", filtros.faixa_etaria);
      if (filtros.ano) params.set("ano", String(filtros.ano));

      const res = await fetch(`/api/dados/estados?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setRendaEstados(data);
      }
    }

    if (viewMode === "estados") {
      loadRendaEstados();
    }
  }, [filtros, viewMode]);

  // Carregar dados de municípios quando um estado é selecionado
  const loadMunicipios = useCallback(
    async (estadoSigla: string) => {
      try {
        setLoading(true);
        const params = new URLSearchParams({ estado: estadoSigla });
        if (filtros.setor) params.set("setor", filtros.setor);
        if (filtros.escolaridade) params.set("escolaridade", filtros.escolaridade);
        if (filtros.genero) params.set("genero", filtros.genero);
        if (filtros.faixa_etaria) params.set("faixa_etaria", filtros.faixa_etaria);
        if (filtros.ano) params.set("ano", String(filtros.ano));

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
    [filtros, estados, rendaEstados]
  );

  const handleEstadoClick = (sigla: string) => {
    loadMunicipios(sigla);
  };

  const handleBackToEstados = () => {
    setViewMode("estados");
    setSelectedEstado(null);
    setSelectedEstadoDetail(null);
    setGeoMunicipios(null);
    setRendaMunicipios([]);
  };

  const transformRendaData = (
    data: unknown[],
    codeField: string
  ): RendaData[] => {
    return data.map((item: any) => {
      const locationCode = codeField === "estado_code" 
        ? (item.sigla || item.estado_code || "") 
        : (item.ibge_code || item.municipio_code || "");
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
  const currentRendaData =
    viewMode === "estados"
      ? transformRendaData(rendaEstados, "estado_code")
      : transformRendaData(rendaMunicipios, "municipio_code");

  if (error) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="text-center space-y-4">
          <div className="text-4xl">⚠️</div>
          <h2 className="text-xl font-semibold">Erro ao carregar dados</h2>
          <p className="text-muted-foreground max-w-md">{error}</p>
          <p className="text-sm text-muted-foreground">
            Execute <code className="bg-muted px-2 py-1 rounded">scripts/setup-database.sh</code> para baixar os dados do IBGE.
          </p>
          <Button onClick={() => window.location.reload()}>Tentar novamente</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 border-b bg-card shrink-0">
        <div className="flex items-center gap-3">
          {viewMode === "municipios" && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleBackToEstados}
              className="gap-1"
            >
              <ArrowLeft className="w-4 h-4" />
              {t("header.voltar")}
            </Button>
          )}
          {/* Logo + Title */}
          <div className="flex items-center gap-2">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
              style={{
                background: "linear-gradient(135deg, #009739, #FFD700)",
              }}
            >
              <span className="text-white font-bold text-sm">R$</span>
            </div>
            <h1 className="text-lg font-bold">Quanto Ganha</h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* Desktop filter */}
          <div className="hidden md:block">
            <FiltroHeader
              filtros={filtros}
              onFilterChange={setFiltros}
              filtroValores={filtroValores}
            />
          </div>
          {/* Mobile filter */}
          <div className="md:hidden">
            <FilterPanel
              filtros={filtros}
              onFilterChange={setFiltros}
              filtroValores={filtroValores}
            />
          </div>
          <LocaleSelector />
          <ThemeToggle />
          <SobreModal />
        </div>
      </header>

      {/* Main content */}
      <div className="flex-1 relative">
        {/* Recorte selector */}
        {viewMode === "estados" && (
          <RecorteSelector value={recorte} onChange={setRecorte} />
        )}

        {/* State detail panel */}
        {selectedEstadoDetail && viewMode === "municipios" && (
          <div className="absolute top-3 right-3 z-[1000] hidden lg:block">
            <StateDetail
              sigla={selectedEstadoDetail.sigla}
              nome={selectedEstadoDetail.nome}
              rendaMedia={selectedEstadoDetail.rendaMedia}
              percentil95={selectedEstadoDetail.percentil95}
              indiceGini={selectedEstadoDetail.indiceGini}
              recorte={recorte}
              onClose={() => setSelectedEstadoDetail(null)}
            />
          </div>
        )}

        {/* Legend */}
        {viewMode === "estados" && <Legend recorte={recorte} />}

        {/* Map */}
        <BrazilMap
          geoData={currentGeoData}
          rendaData={currentRendaData}
          filtros={filtros}
          onEstadoClick={handleEstadoClick}
          viewMode={viewMode}
          selectedEstado={selectedEstado || undefined}
          recorte={recorte}
        />

        {/* Loading overlay */}
        {loading && (
          <div className="absolute inset-0 bg-background/80 flex items-center justify-center z-[1000]">
            <div className="text-center">
              <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-primary" />
              <p className="text-sm text-muted-foreground">
                Carregando dados...
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="px-4 py-2 border-t bg-card text-xs text-muted-foreground flex items-center justify-between shrink-0">
        <span>{t("footer.fonte")}</span>
        <span>{t("footer.revisao")}</span>
      </footer>
    </div>
  );
}
```

- [ ] **Step 3: Run TypeScript check**

Run: `npx tsc --noEmit`. Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add app/layout.tsx app/page.tsx && git commit -m "feat: logo, recorte state, i18n, filtro header, sobre modal"
```

---

### Task 13: Verificação final

- [ ] **Step 1: Full type check**

Run: `npx tsc --noEmit`. Expected: no errors.

- [ ] **Step 2: Build**

Run: `npm run build`. Expected: successful build.

- [ ] **Step 3: Commit any final fixes**

```bash
git add -A && git commit -m "fix: final adjustments after build verification"
```
