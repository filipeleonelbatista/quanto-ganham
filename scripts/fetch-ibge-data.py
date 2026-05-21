#!/usr/bin/env python3
"""
Fetch real IBGE Censo 2022 data from SIDRA API and populate the database.

This script:
1. Fetches all 5570 Brazilian municípios from the IBGE localidades API
2. Fetches rendimento médio mensal do trabalho (Table 10280) for all municípios
3. Populates the `municipios` and `renda_municipio` tables

Usage:
    python3 scripts/fetch-ibge-data.py [db_path]
    
    db_path: path to SQLite database (default: data/sqlite/ibge.db)
"""

import json
import sqlite3
import sys
import os
import urllib.request
import ssl
from typing import Any

# Add project root to path
PROJECT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# API endpoints
LOCALIDADES_API = "https://servicodados.ibge.gov.br/api/v3/localidades"
SIDRA_API_V3 = "https://servicodados.ibge.gov.br/api/v3/agregados"

# SIDRA: Table 10280 - Pessoas ocupadas com rendimento de trabalho
# Variable 13535: Pessoas de 14 anos+ ocupadas com rendimento (populacao_amostra)
# Variable 13536: Valor do rendimento nominal médio mensal (renda_media)
# Variable 13537: Valor do rendimento nominal mediano mensal
TABLE_RENDIMENTO = "10280"
VAR_PESSOAS = "13535"
VAR_MEDIA = "13536"


def fetch_json(url: str, timeout: int = 30) -> Any:
    """Fetch JSON from a URL with error handling and gzip support."""
    ctx = ssl.create_default_context()
    req = urllib.request.Request(url, headers={
        "User-Agent": "Mozilla/5.0",
        "Accept-Encoding": "gzip, deflate"
    })
    try:
        with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
            raw = resp.read()
            # Handle gzip compression
            if raw[:2] == b'\x1f\x8b':
                import gzip, io
                buf = io.BytesIO(raw)
                with gzip.GzipFile(fileobj=buf) as f:
                    content = f.read().decode("utf-8")
            else:
                content = raw.decode("utf-8")
            return json.loads(content)
    except Exception as e:
        print(f"  ⚠ Erro ao acessar {url}: {e}")
        return None


def fetch_municipios(conn: sqlite3.Connection) -> int:
    """Fetch all 5570 municípios from IBGE localidades API."""
    print("  Baixando lista de municípios da API IBGE...")
    data = fetch_json(f"{LOCALIDADES_API}/municipios")
    # v3 API may return 503; try v1 as fallback
    if not data:
        data = fetch_json(f"{LOCALIDADES_API.replace('/v3/', '/v1/')}/municipios")
    if not data:
        print("  ✗ Falha ao baixar municípios da API")
        return 0

    # Ensure estados exist
    cursor = conn.cursor()
    cursor.execute("SELECT COUNT(*) FROM estados")
    if cursor.fetchone()[0] == 0:
        print("  ⚠ Nenhum estado encontrado. Popule estados primeiro.")
        return 0

    # Build estado name map
    cursor.execute("SELECT code, name FROM estados")
    estado_map = {row[0]: row[1] for row in cursor.fetchall()}

    count = 0
    for mun in data:
        ibge_code = str(mun["id"])
        state_code = ibge_code[:2]
        name = mun.get("nome", "")
        state_name = estado_map.get(state_code, "Desconhecido")

        try:
            cursor.execute(
                """INSERT OR REPLACE INTO municipios 
                   (ibge_code, name, state_code, state_name, population, latitude, longitude) 
                   VALUES (?, ?, ?, ?, ?, ?, ?)""",
                (ibge_code, name, state_code, state_name, None, None, None),
            )
            count += 1
        except sqlite3.IntegrityError as e:
            print(f"    ⚠ Erro ao inserir {ibge_code} ({name}): {e}")

    conn.commit()
    print(f"  ✓ {count} municípios inseridos/atualizados")
    return count


def fetch_renda_municipios(conn: sqlite3.Connection) -> int:
    """
    Fetch rendimento médio for all municípios from SIDRA Table 10280.
    
    Uses the servicodados.ibge.gov.br API v3 which supports N6[all] for
    all municípios in a single request.
    """
    print("  Baixando rendimento médio dos municípios (Tabela 10280)...")
    
    # Fetch variable 13536 - rendimento médio
    url = f"{SIDRA_API_V3}/{TABLE_RENDIMENTO}/periodos/2022/variaveis/{VAR_MEDIA}?localidades=N6[all]"
    data = fetch_json(url, timeout=120)
    
    if not data:
        print("  ✗ Falha ao baixar dados de rendimento")
        return 0
    
    # Parse the response
    # Structure: [{id, variavel, unidade, resultados: [{classificacoes, series}]}]
    renda_map = {}  # ibge_code -> renda_media
    for var_entry in data:
        for resultado in var_entry.get("resultados", []):
            for series_entry in resultado.get("series", []):
                localidade = series_entry.get("localidade", {})
                serie = series_entry.get("serie", {})
                ibge_code = localidade.get("id", "")
                renda_val = serie.get("2022")
                if ibge_code and renda_val and renda_val != "...":
                    renda_map[ibge_code] = float(renda_val)
    
    print(f"  ✓ Dados de rendimento obtidos para {len(renda_map)} municípios")
    return insert_renda_data(conn, renda_map)


def insert_renda_data(conn: sqlite3.Connection, renda_map: dict) -> int:
    """Insert rendimento data into renda_municipio table."""
    cursor = conn.cursor()
    
    # Get all municipios in database
    cursor.execute("SELECT ibge_code FROM municipios")
    existing = {row[0] for row in cursor.fetchall()}
    
    # Prepare filter values
    total_count = 0
    insert_count = 0
    
    inserts = []
    for ibge_code in existing:
        renda = renda_map.get(ibge_code)
        if renda is None:
            continue
        
        inserts.append((
            ibge_code, 2022, "Total", "Total", "Total", "Total", renda, 0
        ))
        total_count += 1
        
        # Batch insert every 500 rows
        if len(inserts) >= 500:
            cursor.executemany(
                """INSERT OR REPLACE INTO renda_municipio 
                   (municipio_code, ano, setor, escolaridade, genero, faixa_etaria, renda_media, populacao_amostra) 
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
                inserts
            )
            insert_count += len(inserts)
            inserts = []
            conn.commit()
    
    # Insert remaining
    if inserts:
        cursor.executemany(
            """INSERT OR REPLACE INTO renda_municipio 
               (municipio_code, ano, setor, escolaridade, genero, faixa_etaria, renda_media, populacao_amostra) 
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            inserts
        )
        insert_count += len(inserts)
        conn.commit()
    
    print(f"  ✓ {insert_count} registros de renda por município inseridos")
    return insert_count


def main():
    db_path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(
        PROJECT_DIR, "data", "sqlite", "ibge.db"
    )
    
    print(f"Conectando ao banco: {db_path}")
    if not os.path.exists(db_path):
        print(f"  ✗ Banco não encontrado: {db_path}")
        print(f"    Execute scripts/setup-database.sh primeiro ou verifique o caminho.")
        sys.exit(1)
    
    conn = sqlite3.connect(db_path)
    
    # Step 1: Fetch all municipios
    mun_count = fetch_municipios(conn)
    if mun_count == 0:
        print("  ✗ Nenhum município inserido. Abortando.")
        conn.close()
        sys.exit(1)
    
    # Step 2: Fetch renda data
    renda_count = fetch_renda_municipios(conn)
    print(f"\nResumo:")
    print(f"  Municípios no banco: {mun_count}")
    print(f"  Municípios com dados de renda: {renda_count}")
    
    conn.close()
    print("Concluído!")


if __name__ == "__main__":
    main()
