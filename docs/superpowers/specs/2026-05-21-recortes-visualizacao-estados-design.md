# Design: Recortes de Visualização por Estado

## Data: 2026-05-21

## Visão Geral

Adicionar 3 recortes de visualização no mapa de estados (Top 5% mais ricos, Média salarial, Estado que paga menos), escala de cores vermelho→verde bandeira, labels com leader lines para valores nos estados, internacionalização (pt-BR, en, es) via Context API, botão de dúvida/modal sobre fontes, e filtro no header em dropdown (desktop) / sheet (mobile).

---

## 1. Seletor de Recorte (RecorteSelector)

### Posição
Canto superior direito do mapa, dentro de um Card (shadcn).

### Comportamento
- `<select>` com 3 opções: "Top 5% mais ricos", "Média salarial", "Estado que paga menos"
- Default: "Top 5% mais ricos" (`renda_percentil_95`)
- Ao trocar, o mapa atualiza: cores dos polígonos, labels, legenda, StateDetail

### Opções e Métricas

| Rótulo | Coluna no DB | Tipo | Faixa atual |
|--------|-------------|------|-------------|
| Top 5% mais ricos | `renda_percentil_95` | R$ | 4.800 – 13.000 |
| Média salarial | `renda_media` | R$ | 1.700 – 4.715 |
| Estado que paga menos | `indice_gini` | Índice (0-1) | 0.452 – 0.584 |

Todas as 3 colunas já existem em `renda_estado` para os 27 estados.

---

## 2. Escala de Cores (Vermelho → Verde Bandeira)

### Paletas por Recorte

#### Média Salarial e Top 5% — 6 faixas:

| Faixa | Cor (light) | Cor (dark) |
|-------|-------------|------------|
| Muito baixo | `#dc2626` (red-600) | `#7f1d1d` (red-900) |
| Baixo | `#ea580c` (orange-600) | `#9a3412` (orange-900) |
| Médio-baixo | `#eab308` (yellow-500) | `#854d0e` (yellow-900) |
| Médio | `#84cc16` (lime-500) | `#3f6212` (lime-900) |
| Alto | `#22c55e` (green-500) | `#14532d` (green-900) |
| Muito alto | `#16a34a` (green-600) | `#052e16` (green-950) |

#### Gini (Estado que paga menos):

| Faixa | Cor | Interpretação |
|-------|-----|--------------|
| 0.450 – 0.475 | `#dc2626` | Baixa desigualdade |
| 0.475 – 0.500 | `#ea580c` | |
| 0.500 – 0.525 | `#eab308` | |
| 0.525 – 0.550 | `#84cc16` | |
| 0.550 – 0.575 | `#22c55e` | |
| 0.575 – 0.600 | `#16a34a` | Alta desigualdade |

### Implementação
Função `getCorFaixa(valor, recorte)` em `lib/colors.ts`:
- `recorte = "percentil95" | "media" | "gini"`
- Define os breaks e paleta com base no recorte e tema (light/dark)
- Retorna a cor hex

---

## 3. Labels nos Estados com Leader Lines

### Estratégia
- Zoom de estados (4-5): exibe labels permanentes em todos os estados
- Área mínima do polígono na tela para label interno: ~20.000 px²
- Estados maiores (AM, PA, BA, MG, MT, GO, PI, PE, etc.): label via `L.tooltip({ permanent: true, direction: "center" })`
- Estados menores (DF, SE, AL, RN, PB, ES, RJ, RR, AP, AC, SC, etc.): leader line + label externa

### Leader Line
- `L.polyline` de 1px, cor `#6b7280` (gray-500), com dash array opcional
- Conecta o centroide do polígono à posição da label
- Label: `L.marker` com `divIcon` customizado (texto com fundo semi-transparente)
- Direção padrão: direita (ângulo 0°). Para evitar colisões próximas (ex: SE, AL, PB, RN), alternar entre direita e esquerda baseado na ordem de renderização

### Conteúdo da Label
- Formato: `"R$ 3.460"` (média e percentil) ou `"Gini 0,530"` (gini)
- Arredondamento: média → inteiro, percentil → inteiro, gini → 3 casas decimais

### Atualização
- Labels recriadas no evento `moveend` do mapa (zoom/pan)
- `LayerGroup` separado para labels, removido e recriado a cada atualização

---

## 4. Internacionalização (Context API)

### Estrutura

```
lib/i18n/
├── context.tsx       ← I18nProvider + useI18n hook
├── translations.ts   ← objeto aninhado por locale + chave
└── types.ts          ← Locale, TranslationKeys
```

### Tipos

```ts
type Locale = "pt-BR" | "en" | "es";
```

### Provider

```tsx
<I18nProvider defaultLocale="pt-BR">
  {children}
</I18nProvider>
```

Provider lê `localStorage.getItem("locale")` como fallback. Persiste mudanças via `setLocale`.

### Hook

```ts
const { t, locale, setLocale } = useI18n();
// t("recorte.top5") → "Top 5% mais ricos" | "Top 5% richest" | "Top 5% más ricos"
```

### Chaves de Tradução (parcial)

```
recorte:
  top5: "Top 5% mais ricos" | "Top 5% richest" | "Top 5% más ricos"
  media: "Média salarial" | "Average salary" | "Salario medio"
  gini: "Estado que paga menos" | "Lowest paying state" | "Estado que paga menos"
filtros:
  title: "Filtros" | "Filters" | "Filtros"
  setor: "Setor Econômico" | "Economic Sector" | "Sector Económico"
  escolaridade: "Escolaridade" | "Education" | "Educación"
  genero: "Gênero" | "Gender" | "Género"
  faixa_etaria: "Faixa Etária" | "Age Group" | "Grupo de Edad"
  limpar: "Limpar todos os filtros" | "Clear all filters" | "Limpiar todos los filtros"
mapa:
  legenda_titulo_media: "Renda Média (R$)" | "Average Income (R$)" | "Ingreso Medio (R$)"
  legenda_titulo_percentil95: "Top 5% (R$)" | "Top 5% (R$)" | "Top 5% (R$)"
  legenda_titulo_gini: "Índice de Gini" | "Gini Index" | "Índice de Gini"
sobre:
  title: "Sobre os dados" | "About the data" | "Sobre los datos"
  ...
```

### Seletor de Idioma
- `<select>` no header com 3 opções: "🇧🇷 PT", "🇺🇸 EN", "🇪🇸 ES"
- Persiste em `localStorage`
- Atualiza via `setLocale` do Context

---

## 5. Botão de Dúvida (SobreModal)

### Posição
Header, ao lado do seletor de idioma: ícone `ⓘ` ou `HelpCircle` (Lucide).

### Modal
- `Dialog` (shadcn) ao clicar
- Seções roláveis:
  1. **Fonte dos Dados**: IBGE — Censo Demográfico 2022 / PNAD Contínua
  2. **Metodologia**: definição de renda média, percentil 95, índice de Gini
  3. **Tratamento dos Dados**: agregação por UF, valores aproximados para visualização
  4. **Limitações**: médias estaduais ocultam variações internas
- Conteúdo traduzido via `useI18n()`

---

## 6. Filtro no Header (FiltroDropdown)

### Posição
Header, botão "🔽 Filtros" entre o título e o seletor de idioma.

### Comportamento
- **Desktop**: `Popover` (shadcn) com os 4 selects de filtro + botão "Limpar todos"
- **Mobile**: `Sheet` (shadcn) deslizando da direita com os mesmos controles
- **Responsivo**: detectado via `useMediaQuery` (Tailwind `md:` breakpoint)

### Estado
- Compartilhado com o estado `filtros` em `page.tsx`
- Ações disparem refetch dos dados via `useEffect` existente

### Remoção da Sidebar
- O Card fixo (`w-72`) com FilterPanel é removido em desktop
- `FilterPanel.tsx` é refatorado: o conteúdo dos filtros (selects + badges + limpar) vira um subcomponente reutilizável `FilterContent`
- **Desktop**: `FilterContent` renderizado dentro de `Popover` no header
- **Mobile**: `FilterContent` renderizado dentro de `Sheet` no header
- Único ponto de entrada para filtros: o botão no header

---

## 7. StateDetail (Card ao Clicar no Estado)

- Mantém o card existente no canto superior direito
- O título do card muda conforme o recorte ativo
- Exibe as 3 métricas: o valor do recorte ativo em destaque + as outras 2 abaixo

---

## 8. Legenda

- Mantida no canto inferior esquerdo
- Título dinâmico conforme recorte ativo
- Escala de 6 cores (vermelho → verde bandeira)
- Atualizada sempre que o recorte muda

---

## 9. Header / Logo

### Logo
- Quadrado de ~36×36px com `border-radius: 8px` (rounded-lg)
- Gradiente diagonal: `linear-gradient(135deg, #009739, #FFD700)`
  - #009739 = verde bandeira do Brasil
  - #FFD700 = amarelo canário (ouro)
- Dentro do quadrado: cifrão `R$` em branco (peso bold)
- `flex-shrink: 0` para não encolher em telas pequenas

### Título
- "Quanto Ganha" alinhado verticalmente ao centro com o logo
- Fonte Geist Sans, peso bold, tamanho `text-lg`
- Sem subtítulo (substitui o `<p>` que mostrava "Renda média por estado")

### Layout do Header
```
┌──────────────────────────────────────────────────────────┐
│  [⟵] [🏳️ R$] Quanto Ganha   [🔽 Filtros] [🇧🇷] [🌙] [ⓘ] │
└──────────────────────────────────────────────────────────┘
```
- Botão "Voltar" (`ArrowLeft`) aparece apenas no modo municípios
- Logo + título sempre à esquerda
- Controles à direita (filtros, idioma, tema, sobre)

---

## 10. Responsividade

| Componente | Desktop (≥ md) | Mobile (< md) |
|-----------|----------------|---------------|
| Filtros | Popover no header | Sheet da direita |
| Seletor de recorte | Card no mapa | Card no mapa |
| Legenda | Card no mapa | Card no mapa |
| StateDetail | Card no mapa | Card no mapa |
| Header | Todos os botões | Botões compactados |
| Labels | Visíveis, leader lines | Ocultas (zoom menor) |
| Logo | Visível | Visível (tamanho reduzido) |

---

## 11. Arquivos a Modificar / Criar

### Criar
- `lib/i18n/context.tsx`
- `lib/i18n/translations.ts`
- `lib/i18n/types.ts`
- `components/Map/RecorteSelector.tsx`
- `components/Map/StateLabels.tsx`
- `components/Filters/FiltroHeader.tsx`
- `components/SobreModal.tsx`

### Modificar
- `lib/colors.ts` — escala vermelho→verde, função por recorte
- `components/Map/BrazilMap.tsx` — integrar labels, cores dinâmicas, recorte
- `components/Map/Legend.tsx` — título e escala dinâmicos
- `components/Map/StateDetail.tsx` — destaque do recorte ativo
- `components/Filters/FilterPanel.tsx` — remover sidebar em desktop
- `app/layout.tsx` — adicionar I18nProvider
- `app/page.tsx` — logo, remover subtítulo, estado de recorte, filtro header
- `types/index.ts` — tipagem de recorte

---

## 12. Dados

Nenhuma alteração no banco de dados ou schema. As 3 colunas (`renda_media`, `renda_percentil_95`, `indice_gini`) já existem em `renda_estado` para todos os 27 estados.

---

## 13. Testes

- Testar seletor de recorte alterna cor/label/legenda
- Testar labels em estados grandes e pequenos
- Testar leader lines em estados pequenos
- Testar i18n: trocar idioma, verificar textos
- Testar responsivo: filtro header popover/sheet
- Testar modal "Sobre" abre/fecha, conteúdo traduzido
- Testar persistência do idioma em localStorage
