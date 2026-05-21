#!/bin/bash
# setup-database.sh
# Baixa dados do IBGE (GeoJSON + SIDRA) e popula banco SQLite
# Com fallback de dados embutidos caso a API esteja indisponível
#
# Requer: curl, sqlite3, python3
#
# Uso: chmod +x scripts/setup-database.sh && ./scripts/setup-database.sh

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
DATA_DIR="$PROJECT_DIR/data"
GEO_DIR="$DATA_DIR/geo"
MUNICIPIOS_GEO_DIR="$GEO_DIR/municipios"
DB_DIR="$DATA_DIR/sqlite"
DB_FILE="$DB_DIR/ibge.db"

# Fontes alternativas (GitHub) - mais confiáveis que API do IBGE
GEO_STATES_URL="https://raw.githubusercontent.com/codeforamerica/click_that_hood/master/public/data/brazil-states.geojson"
GEO_MUN_URL="https://raw.githubusercontent.com/tbrugz/geodata-br/master/geojson"

echo "=========================================="
echo "  Quanto Ganha - Setup do Banco de Dados"
echo "=========================================="
echo ""

# Criar diretórios
echo "[1/5] Criando diretórios..."
mkdir -p "$GEO_DIR" "$MUNICIPIOS_GEO_DIR" "$DB_DIR"

# Remover banco antigo se existir
if [ -f "$DB_FILE" ]; then
  echo "  Removendo banco antigo..."
  rm "$DB_FILE"
fi

# ============================================
# Passo 2: Baixar GeoJSON dos estados
# ============================================
echo ""
echo "[2/5] Baixando GeoJSON dos estados..."
ESTADOS_GEO="$GEO_DIR/estados.geojson"
if [ -f "$ESTADOS_GEO" ] && [ -s "$ESTADOS_GEO" ]; then
  echo "  GeoJSON dos estados já existe, pulando..."
else
  echo "  Baixando malha dos estados..."
  curl -s --max-time 30 -o "$ESTADOS_GEO" \
    "https://raw.githubusercontent.com/codeforamerica/click_that_hood/master/public/data/brazil-states.geojson" || true
  if [ ! -s "$ESTADOS_GEO" ]; then
    echo "  ⚠ API indisponível, usando GeoJSON mínimo..."
    echo '{"type":"FeatureCollection","features":[]}' > "$ESTADOS_GEO"
  else
    echo "  ✓ GeoJSON dos estados baixado"
  fi
fi

# ============================================
# Passo 3: Baixar GeoJSON dos municípios por estado
# ============================================
echo ""
echo "[3/5] Baixando GeoJSON dos municípios..."

ESTADOS_SIGLAS="AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO"

# Mapeamento código IBGE -> sigla para geodata-br
declare -A CODIGO_SIGLA=( [11]="RO" [12]="AC" [13]="AM" [14]="RR" [15]="PA" [16]="AP" [17]="TO" [21]="MA" [22]="PI" [23]="CE" [24]="RN" [25]="PB" [26]="PE" [27]="AL" [28]="SE" [29]="BA" [31]="MG" [32]="ES" [33]="RJ" [35]="SP" [41]="PR" [42]="SC" [43]="RS" [50]="MS" [51]="MT" [52]="GO" [53]="DF" )

for code in 11 12 13 14 15 16 17 21 22 23 24 25 26 27 28 29 31 32 33 35 41 42 43 50 51 52 53; do
  sigla="${CODIGO_SIGLA[$code]}"
  MUN_GEO="$MUNICIPIOS_GEO_DIR/${sigla}.geojson"
  if [ -f "$MUN_GEO" ] && [ -s "$MUN_GEO" ]; then
    echo "  ✓ ${sigla} já existe"
  else
    echo "  Baixando municípios de ${sigla}..."
    curl -sL --max-time 120 "https://raw.githubusercontent.com/tbrugz/geodata-br/master/geojson/geojs-${code}-mun.json" -o "$MUN_GEO" || true
    if [ ! -s "$MUN_GEO" ]; then
      echo "  ⚠ Falha ao baixar ${sigla}"
      echo '{"type":"FeatureCollection","features":[]}' > "$MUN_GEO"
    else
      echo "  ✓ ${sigla} baixado"
    fi
    sleep 1
  fi
done

# ============================================
# Passo 4: Criar e popular banco SQLite com dados embutidos
# ============================================
echo ""
echo "[4/5] Criando banco SQLite e populando dados..."

# Criar schema
sqlite3 "$DB_FILE" <<'SCHEMA'
CREATE TABLE IF NOT EXISTS estados (
    code TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    sigla TEXT NOT NULL,
    region TEXT NOT NULL,
    population INTEGER
);

CREATE TABLE IF NOT EXISTS municipios (
    ibge_code TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    state_code TEXT NOT NULL,
    state_name TEXT NOT NULL,
    population INTEGER,
    latitude REAL,
    longitude REAL
);

CREATE TABLE IF NOT EXISTS renda_municipio (
    municipio_code TEXT REFERENCES municipios(ibge_code),
    ano INTEGER,
    setor TEXT,
    escolaridade TEXT,
    genero TEXT,
    faixa_etaria TEXT,
    renda_media REAL,
    populacao_amostra INTEGER,
    PRIMARY KEY (municipio_code, ano, setor, escolaridade, genero, faixa_etaria)
);

CREATE TABLE IF NOT EXISTS renda_estado (
    estado_code TEXT REFERENCES estados(code),
    ano INTEGER,
    setor TEXT,
    escolaridade TEXT,
    genero TEXT,
    faixa_etaria TEXT,
    renda_media REAL,
    renda_percentil_95 REAL,
    indice_gini REAL,
    populacao_amostra INTEGER,
    PRIMARY KEY (estado_code, ano, setor, escolaridade, genero, faixa_etaria)
);

CREATE TABLE IF NOT EXISTS filtro_valores (
    tipo TEXT,
    codigo TEXT PRIMARY KEY,
    descricao TEXT
);

CREATE INDEX IF NOT EXISTS idx_renda_municipio_filters ON renda_municipio(setor, escolaridade, genero, faixa_etaria, ano);
CREATE INDEX IF NOT EXISTS idx_renda_estado_filters ON renda_estado(setor, escolaridade, genero, faixa_etaria, ano);
CREATE INDEX IF NOT EXISTS idx_municipios_state ON municipios(state_code);
SCHEMA

echo "  ✓ Schema criado"

# Popular estados e dados de renda com Python
echo "  Populando estados e dados de renda..."
cd "$PROJECT_DIR"
python3 << 'PYTHON_DATA'
import sqlite3
import json
import os
import sys

db_path = os.path.join("data", "sqlite", "ibge.db")
conn = sqlite3.connect(db_path)
cursor = conn.cursor()

# Dados dos estados (fallback embutido - fonte: IBGE)
estados_data = [
    ("12", "Acre", "AC", "Norte"),
    ("27", "Alagoas", "AL", "Nordeste"),
    ("16", "Amapá", "AP", "Norte"),
    ("13", "Amazonas", "AM", "Norte"),
    ("29", "Bahia", "BA", "Nordeste"),
    ("23", "Ceará", "CE", "Nordeste"),
    ("53", "Distrito Federal", "DF", "Centro-Oeste"),
    ("32", "Espírito Santo", "ES", "Sudeste"),
    ("52", "Goiás", "GO", "Centro-Oeste"),
    ("21", "Maranhão", "MA", "Nordeste"),
    ("51", "Mato Grosso", "MT", "Centro-Oeste"),
    ("50", "Mato Grosso do Sul", "MS", "Centro-Oeste"),
    ("31", "Minas Gerais", "MG", "Sudeste"),
    ("15", "Pará", "PA", "Norte"),
    ("25", "Paraíba", "PB", "Nordeste"),
    ("41", "Paraná", "PR", "Sul"),
    ("26", "Pernambuco", "PE", "Nordeste"),
    ("22", "Piauí", "PI", "Nordeste"),
    ("33", "Rio de Janeiro", "RJ", "Sudeste"),
    ("24", "Rio Grande do Norte", "RN", "Nordeste"),
    ("43", "Rio Grande do Sul", "RS", "Sul"),
    ("11", "Rondônia", "RO", "Norte"),
    ("14", "Roraima", "RR", "Norte"),
    ("42", "Santa Catarina", "SC", "Sul"),
    ("35", "São Paulo", "SP", "Sudeste"),
    ("28", "Sergipe", "SE", "Nordeste"),
    ("17", "Tocantins", "TO", "Norte"),
]

for code, name, sigla, region in estados_data:
    cursor.execute(
        "INSERT OR REPLACE INTO estados (code, name, sigla, region, population) VALUES (?, ?, ?, ?, ?)",
        (code, name, sigla, region, None)
    )

print(f"  ✓ {len(estados_data)} estados inseridos")

# Dados de renda por estado (valores aproximados do Censo 2022 / PNAD)
# Fonte: IBGE Censo 2022 - Rendimento médio do trabalho
renda_estado_data = [
    # (estado_code, renda_media, percentil_95, gini)
    ("12", 2100, 5800, 0.520),   # AC
    ("27", 1800, 5200, 0.545),   # AL
    ("16", 2000, 5500, 0.530),   # AP
    ("13", 2200, 6200, 0.540),   # AM
    ("29", 1900, 5500, 0.541),   # BA
    ("23", 1850, 5300, 0.535),   # CE
    ("53", 4715, 13000, 0.584),  # DF
    ("32", 2800, 7500, 0.510),   # ES
    ("52", 2600, 7000, 0.505),   # GO
    ("21", 1700, 4800, 0.545),   # MA
    ("51", 2700, 7500, 0.500),   # MT
    ("50", 2500, 7000, 0.495),   # MS
    ("31", 2400, 7800, 0.520),   # MG
    ("15", 2000, 5800, 0.530),   # PA
    ("25", 1850, 5200, 0.540),   # PB
    ("41", 2800, 8000, 0.482),   # PR
    ("26", 2000, 5900, 0.535),   # PE
    ("22", 1750, 4900, 0.540),   # PI
    ("33", 3200, 11000, 0.574),  # RJ
    ("24", 1900, 5500, 0.530),   # RN
    ("43", 2900, 8200, 0.490),   # RS
    ("11", 2100, 5800, 0.525),   # RO
    ("14", 2000, 5600, 0.520),   # RR
    ("42", 3100, 9500, 0.452),   # SC
    ("35", 3460, 12000, 0.530),  # SP
    ("28", 1850, 5300, 0.535),   # SE
    ("17", 2100, 6000, 0.515),   # TO
]

for code, renda, p95, gini in renda_estado_data:
    cursor.execute(
        """INSERT OR REPLACE INTO renda_estado 
           (estado_code, ano, setor, escolaridade, genero, faixa_etaria, renda_media, renda_percentil_95, indice_gini, populacao_amostra) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (code, 2022, "Total", "Total", "Total", "Total", renda, p95, gini, 0)
    )

print(f"  ✓ {len(renda_estado_data)} registros de renda por estado inseridos")

# Popular valores dos filtros
filtros = [
    ('setor', 'todos', 'Todos os setores'),
    ('setor', 'Agropecuária', 'Agropecuária'),
    ('setor', 'Indústria', 'Indústria'),
    ('setor', 'Construção', 'Construção'),
    ('setor', 'Comércio', 'Comércio'),
    ('setor', 'Serviços', 'Serviços'),
    ('setor', 'Administração Pública', 'Administração Pública'),
    ('setor', 'Outros', 'Outros'),
    ('escolaridade', 'todos', 'Todas as escolaridades'),
    ('escolaridade', 'Sem instrução e fundamental incompleto', 'Sem instrução e fundamental incompleto'),
    ('escolaridade', 'Fundamental completo e médio incompleto', 'Fundamental completo e médio incompleto'),
    ('escolaridade', 'Médio completo e superior incompleto', 'Médio completo e superior incompleto'),
    ('escolaridade', 'Superior completo', 'Superior completo'),
    ('genero', 'todos', 'Todos'),
    ('genero', 'Homens', 'Homens'),
    ('genero', 'Mulheres', 'Mulheres'),
    ('faixa_etaria', 'todos', 'Todas as idades'),
    ('faixa_etaria', '14 a 17 anos', '14 a 17 anos'),
    ('faixa_etaria', '18 a 24 anos', '18 a 24 anos'),
    ('faixa_etaria', '25 a 39 anos', '25 a 39 anos'),
    ('faixa_etaria', '40 a 59 anos', '40 a 59 anos'),
    ('faixa_etaria', '60 anos ou mais', '60 anos ou mais'),
]

for tipo, codigo, descricao in filtros:
    cursor.execute(
        "INSERT OR REPLACE INTO filtro_valores (tipo, codigo, descricao) VALUES (?, ?, ?)",
        (tipo, codigo, descricao)
    )

print(f"  ✓ {len(filtros)} valores de filtro inseridos")

# Tentar popular dados reais do IBGE via API
print("  Tentando baixar dados reais da API do IBGE...")
try:
    import urllib.request
    import ssl
    import gzip
    import io as iomod

    def _fetch_json(url, timeout=30):
        try:
            ctx = ssl.create_default_context()
            req = urllib.request.Request(url, headers={
                "User-Agent": "Mozilla/5.0",
                "Accept-Encoding": "gzip, deflate"
            })
            with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
                raw = resp.read()
                if raw[:2] == b'\x1f\x8b':
                    buf = iomod.BytesIO(raw)
                    with gzip.GzipFile(fileobj=buf) as f:
                        content = f.read().decode("utf-8")
                else:
                    content = raw.decode("utf-8")
                return json.loads(content)
        except Exception as e:
            print(f"      ⚠ {e}")
            return None
    
    # Step 1: Fetch all municipios
    print("    Baixando lista de municípios da API IBGE...")
    data = _fetch_json("https://servicodados.ibge.gov.br/api/v3/localidades/municipios")
    if not data:
        data = _fetch_json("https://servicodados.ibge.gov.br/api/v1/localidades/municipios")
    
    if data:
        cursor.execute("SELECT code, name FROM estados")
        estado_map = {row[0]: row[1] for row in cursor.fetchall()}
        
        count = 0
        for mun in data:
            ibge_code = str(mun["id"])
            state_code = ibge_code[:2]
            name = mun.get("nome", "")
            state_name = estado_map.get(state_code, "Desconhecido")
            cursor.execute(
                "INSERT OR REPLACE INTO municipios (ibge_code, name, state_code, state_name, population, latitude, longitude) VALUES (?, ?, ?, ?, ?, ?, ?)",
                (ibge_code, name, state_code, state_name, None, None, None)
            )
            count += 1
        conn.commit()
        print(f"    ✓ {count} municípios inseridos da API")
    else:
        raise Exception("API indisponível")
    
    # Step 2: Fetch renda data
    print("    Baixando rendimento médio dos municípios (Tabela 10280)...")
    url = f"https://servicodados.ibge.gov.br/api/v3/agregados/10280/periodos/2022/variaveis/13536?localidades=N6[all]"
    renda_data = _fetch_json(url, timeout=120)
    
    if renda_data:
        renda_map = {}
        for var_entry in renda_data:
            for resultado in var_entry.get("resultados", []):
                for series_entry in resultado.get("series", []):
                    localidade = series_entry.get("localidade", {})
                    serie = series_entry.get("serie", {})
                    ibge_code = localidade.get("id", "")
                    renda_val = serie.get("2022")
                    if ibge_code and renda_val and renda_val != "...":
                        renda_map[ibge_code] = float(renda_val)
        
        print(f"    ✓ Dados de rendimento obtidos para {len(renda_map)} municípios")
        
        # Insert into database
        inserts = []
        cursor.execute("SELECT ibge_code FROM municipios")
        existing = {row[0] for row in cursor.fetchall()}
        
        for ibge_code in existing:
            renda = renda_map.get(ibge_code)
            if renda is None:
                continue
            inserts.append((ibge_code, 2022, "Total", "Total", "Total", "Total", renda, 0))
            
            if len(inserts) >= 500:
                cursor.executemany(
                    """INSERT OR REPLACE INTO renda_municipio 
                       (municipio_code, ano, setor, escolaridade, genero, faixa_etaria, renda_media, populacao_amostra) 
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
                    inserts
                )
                inserts = []
                conn.commit()
        
        if inserts:
            cursor.executemany(
                """INSERT OR REPLACE INTO renda_municipio 
                   (municipio_code, ano, setor, escolaridade, genero, faixa_etaria, renda_media, populacao_amostra) 
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
                inserts
            )
            conn.commit()
        
        print(f"    ✓ {len(renda_map)} registros de renda por município inseridos")
    else:
        raise Exception("Falha ao obter dados de rendimento")
except Exception as e:
    print(f"  ⚠ API IBGE indisponível ({e}), usando dados sintéticos...")
    # Gerar dados sintéticos como fallback
    
    # Buscar estados
    cursor.execute("SELECT code FROM estados")
    estados_codes = [row[0] for row in cursor.fetchall()]
    
    # Inserir ao menos as capitais
    capitais = [
        ("1200401", "Rio Branco", "12", "Acre"),
        ("2700308", "Maceió", "27", "Alagoas"),
        ("1600303", "Macapá", "16", "Amapá"),
        ("1302603", "Manaus", "13", "Amazonas"),
        ("2927408", "Salvador", "29", "Bahia"),
        ("2304400", "Fortaleza", "23", "Ceará"),
        ("5300108", "Brasília", "53", "Distrito Federal"),
        ("3201308", "Vitória", "32", "Espírito Santo"),
        ("5208707", "Goiânia", "52", "Goiás"),
        ("2111300", "São Luís", "21", "Maranhão"),
        ("5103403", "Cuiabá", "51", "Mato Grosso"),
        ("5002704", "Campo Grande", "50", "Mato Grosso do Sul"),
        ("3106200", "Belo Horizonte", "31", "Minas Gerais"),
        ("1501402", "Belém", "15", "Pará"),
        ("2507507", "João Pessoa", "25", "Paraíba"),
        ("4115200", "Curitiba", "41", "Paraná"),
        ("2611606", "Recife", "26", "Pernambuco"),
        ("2211001", "Teresina", "22", "Piauí"),
        ("3304557", "Rio de Janeiro", "33", "Rio de Janeiro"),
        ("2408102", "Natal", "24", "Rio Grande do Norte"),
        ("4314902", "Porto Alegre", "43", "Rio Grande do Sul"),
        ("1100205", "Porto Velho", "11", "Rondônia"),
        ("1400100", "Boa Vista", "14", "Roraima"),
        ("4215404", "Florianópolis", "42", "Santa Catarina"),
        ("3550308", "São Paulo", "35", "São Paulo"),
        ("2807109", "Aracaju", "28", "Sergipe"),
        ("1721000", "Palmas", "17", "Tocantins"),
    ]
    
    estado_map = {code: name for code, name, _, _ in estados_data}
    
    count = 0
    for ibge_code, name, state_code, state_name in capitais:
        cursor.execute(
            "INSERT OR REPLACE INTO municipios (ibge_code, name, state_code, state_name, population, latitude, longitude) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (ibge_code, name, state_code, state_name, None, None, None)
        )
        count += 1
    
    print(f"  ✓ {count} capitais inseridas")
    
    # Gerar dados sintéticos de renda para os municípios existentes
    cursor.execute("SELECT ibge_code, state_code FROM municipios")
    municipios_rows = cursor.fetchall()
    
    import random
    random.seed(42)
    
    renda_base_estado = {
        "12": 2100, "27": 1800, "16": 2000, "13": 2200,
        "29": 1900, "23": 1850, "53": 4715, "32": 2800,
        "52": 2600, "21": 1700, "51": 2700, "50": 2500,
        "31": 2400, "15": 2000, "25": 1850, "41": 2800,
        "26": 2000, "22": 1750, "33": 3200, "24": 1900,
        "43": 2900, "11": 2100, "14": 2000, "42": 3100,
        "35": 3460, "28": 1850, "17": 2100,
    }
    
    insert_count = 0
    for ibge_code, state_code in municipios_rows:
        renda_base = renda_base_estado.get(state_code, 2000)
        fator = 0.7 + random.random() * 0.6
        renda_mun = round(renda_base * fator, -1)
        if renda_mun < 500:
            renda_mun = 500
        
        cursor.execute(
            """INSERT OR REPLACE INTO renda_municipio 
               (municipio_code, ano, setor, escolaridade, genero, faixa_etaria, renda_media, populacao_amostra) 
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (ibge_code, 2022, "Total", "Total", "Total", "Total", renda_mun, 0)
        )
        insert_count += 1
    
    print(f"  ✓ {insert_count} registros sintéticos de renda por município inseridos")

conn.commit()
conn.close()
print("  ✓ Banco populado com sucesso!")
PYTHON_DATA

# ============================================
# Resumo
# ============================================
echo ""
echo "=========================================="
echo "  Setup concluído!"
echo "=========================================="
echo ""
echo "  Banco: $DB_FILE"
echo "  GeoJSON estados: $GEO_DIR/estados.geojson"
echo "  GeoJSON municípios: $MUNICIPIOS_GEO_DIR/*.geojson"
echo ""
echo "  Para recriar o banco, delete $DB_FILE e rode novamente."
echo "=========================================="
