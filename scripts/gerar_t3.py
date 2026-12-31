#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Gera a PREVISÃO DA T3 EM DOIS CENÁRIOS e as exportações correspondentes.

Fontes:
  - data/classificacao_unificada.json (base de 2.571 candidatos; não é alterada)
  - Listas/T1 Oficial_Nomeação.pdf e Listas/T2 Oficial_Convocação .pdf (conferência do replay)
  - Listas/Edital_SEAS.pdf e Listas/Classificação_Geral.pdf (regras e ordem; não alterados)

Saídas:
  - js/t3_data.js
  - exportacoes/t3_cenario1_aplicacao_edital.csv/.json
  - exportacoes/t3_cenario2_metodo_observado_seas.csv/.json
  - exportacoes/t3_comparacao_cenarios.csv/.json
  - exportacoes/t3_indicadores_por_municipio.csv
  - Reordenação (somente ordem de linhas, sem alterar dados) das exportações
    existentes de candidatos para a ordem de exibição AD -> NEG -> PcD (FORA ao final).

Uso:
  py -X utf8 scripts/gerar_t3.py            # gera tudo e reordena exportações existentes
  py -X utf8 scripts/gerar_t3.py --sem-reordenar
"""
from __future__ import annotations

import csv
import io
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_PATH = ROOT / "data" / "classificacao_unificada.json"
LISTAS = ROOT / "Listas"
EXPORT = ROOT / "exportacoes"
JS = ROOT / "js"

MUNS = ["FORTALEZA", "JUAZEIRO DO NORTE", "SOBRAL"]
MUN_LABEL = {"FORTALEZA": "Fortaleza", "JUAZEIRO DO NORTE": "Juazeiro do Norte", "SOBRAL": "Sobral"}
BLOCOS = ["AMPLA", "NEGRO", "PCD"]
ORDEM_BLOCO = {"AMPLA": 1, "NEGRO": 2, "PCD": 3, "FORA": 4}
BLOCO_LABEL = {"AMPLA": "Ampla concorrência (AD)", "NEGRO": "Negros (NEG)", "PCD": "Pessoas com deficiência (PcD)", "FORA": "Fora da alocação"}
DATA_GERACAO = "2026-12-30"

CENARIOS = {
    "C1": {
        "nome": "T3 — Aplicação correta do edital",
        "subtitulo": "Cenário 1 • item 74 respeitado",
        "titulo": "Previsão da T3 — Cenário 1 — Aplicação correta do edital",
        "arquivo": "t3_cenario1_aplicacao_edital",
        "resumo_metodologia": (
            "Aplica a Classificação Geral oficial de cada município e o item 74 do edital: candidato negro "
            "aprovado dentro do número de vagas da ampla concorrência ocupa vaga da ampla e não é computado "
            "no preenchimento da reserva de negros. As reservas de negros e PcD são preenchidas pelos "
            "candidatos elegíveis seguintes, na ordem de classificação, até completar cada cota municipal. "
            "A T3 prevista é formada pelos candidatos dentro das vagas da alocação correta que não constam em T1/T2."
        ),
        "regras": [
            "Base: reconstrução de referência já existente no projeto (modelo Ampla → Negro → PcD; hipótese metodológica declarada para duais PcD + Negro).",
            "Item 74: candidato negro com classificação geral dentro do corte da ampla (Fortaleza ≤ 510; Juazeiro do Norte ≤ 107; Sobral ≤ 107) ocupa vaga de AMPLA e não consome a reserva de negros.",
            "Candidato PcD dentro do corte da ampla ocupa vaga de AMPLA na reconstrução de referência (mesma lógica de não consumir a reserva PcD).",
            "Cotas independentes por município: Fortaleza 510 ampla / 136 negros / 34 PcD; Juazeiro do Norte 107 / 28 / 7; Sobral 107 / 28 / 7. O total de 964 vagas nunca é usado como limite individual.",
            "T3 prevista = candidatos com dentro_vagas = verdadeiro e não contemplados em T1/T2; a posição na modalidade é a posição na alocação correta (1..cota).",
            "Duais PcD + Negro: nenhuma precedência é inventada; mantém-se a hipótese Ampla → Negro → PcD e preserva-se o cenário alternativo Ampla → PcD → Negro (exportacoes/sensibilidade_duais_pcd_primeiro.csv).",
            "Chamados de T1/T2 preservam o status oficial (T1 = nomeação; T2 = convocação para documentação, não é nomeação nem posse). Em Juazeiro do Norte, os 2 chamados de T2 no bloco AMPLA (CG 108 e 109) ficam como chamados excedentes fora da alocação das 107 vagas de ampla e não entram na T3.",
            "Ordem de exibição: AMPLA (AD) → NEGRO (NEG) → PCD (PcD), com nota decrescente dentro de cada bloco (desempate pela CG); chamados excedentes FORA ao final. A ordem de exibição não é critério de alocação.",
        ],
        "premissas": [
            "Os 8 candidatos marcados como desistentes apenas no projeto auxiliar (sem prova documental oficial) NÃO são excluídos da alocação correta: permanecem elegíveis e aparecem entre os previstos da T3 do Cenário 1 (Fortaleza: pedidos 418, 13219, 1577, 19466, 20416, 6640 e 16945; Sobral: pedido 4559).",
            "A ausência em T1/T2 não é tratada como desistência.",
            "A ocupação projetada é uma simulação; não representa nomeação, posse ou ocupação efetiva ou definitiva.",
            "A previsão supõe que os chamados T1/T2 ocupam as vagas das modalidades indicadas na alocação correta e que não há novas desistências, remanejamentos ou decisões judiciais além das registradas na base.",
        ],
        "incertezas": [
            "A precedência entre as reservas para candidatos duais PcD + Negro não é inequívoca no edital; ver o cenário alternativo preservado.",
            "A situação de quem foi convocado em T2 ainda depende de confirmação de nomeação; o T2 não comprova nomeação nem posse.",
            "A data e o número efetivos de uma futura T3 não são conhecidos; a previsão apenas indica quem seria necessário chamar para completar as vagas de cada município.",
        ],
    },
    "C2": {
        "nome": "T3 — Método observado da SEAS",
        "subtitulo": "Cenário 2 • continuidade das filas/blocos observados em T1/T2",
        "titulo": "Previsão da T3 — Cenário 2 — Método observado da SEAS",
        "arquivo": "t3_cenario2_metodo_observado_seas",
        "resumo_metodologia": (
            "Reproduz o padrão de distribuição observado nos atos oficiais T1/T2: filas paralelas e independentes "
            "por Classificação Geral — AMPLA (todos os habilitados), NEGRO (inscritos negros, inclusive duais) e "
            "PCD (inscritos PcD, inclusive duais) —, processadas na ordem AMPLA → NEGRO → PCD em cada ato, saltando "
            "quem já foi chamado em outro bloco. Não aplica o item 74: negros e PcD dentro do corte da ampla "
            "permanecem nas filas reservadas e podem ocupar a reserva. Para a T3, cada fila continua a partir do "
            "último chamado oficial do bloco (após T2) até completar a cota restante (cota − chamados do bloco em T1/T2)."
        ),
        "regras": [
            "Validação do método: a mesma regra reproduziu exatamente os 494 nomes de T1 e os 248 nomes de T2, com blocos, classes e ordem idênticos aos PDFs oficiais (0 divergências).",
            "Ordem de processamento observada por ato: AMPLA → NEGRO → PCD. Em T1, a fila NEGRO alcançou duais PcD + Negro antes de a fila PCD chegar às suas classes (Fortaleza: pedidos 9151 e 8970 chamados em NEGRO; classes 16 e 18 da lista PCD foram puladas).",
            "Candidatos negros e PcD dentro do corte da ampla não são removidos das filas reservadas (Grupos A e B): 41 negros e 3 PcD com nota de ampla foram chamados em blocos reservados em T1.",
            "Cada fila continua após o último chamado oficial do bloco (ponteiro após T2 — Fortaleza: AMPLA 425, NEGRO 144, PCD 39; Juazeiro do Norte: 109/25/8; Sobral: 67/19/4), saltando chamados em outros blocos e candidatos ausentes reproduzidos como omissão.",
            "T3 prevista = próximos da fila de cada bloco até completar a cota do município (cota − chamados do bloco em T1/T2). Não há limite arbitrário de número de candidatos.",
            "Ordem de exibição: AMPLA (AD) → NEGRO (NEG) → PCD (PcD), com nota decrescente dentro de cada bloco (desempate pela CG). A ordem de exibição não é critério de alocação.",
        ],
        "premissas": [
            "Premissa explícita sobre ausências: os 8 candidatos marcados como desistentes apenas no projeto auxiliar (sem prova documental oficial) são saltados nas filas do Cenário 2, pois os PDFs de T1/T2 mostram lacunas exatamente nesses pontos (ex.: Fortaleza, AMPLA, CG 444, pedido 20416). A causa da ausência não é comprovada; a omissão é reproduzida como padrão observado.",
            "Demais candidatos não chamados em T1/T2 são tratados como elegíveis e disponíveis; a ausência em T1/T2 não é tratada como desistência.",
            "A fila NEGRO inclui inscritos negros e duais PcD + Negro; a fila PCD inclui inscritos PcD e duais, ambos por ordem de CG.",
            "Não há reordenação, remanejamento nem aplicação do item 74 nesta projeção.",
            "A projeção não afirma que a Administração adotará esse procedimento; é uma continuação do comportamento observado em T1/T2.",
        ],
        "incertezas": [
            "O edital e os atos não explicitam o algoritmo interno da SEAS; a fila por CG dentro de cada bloco/lista especial é a leitura que reproduz integralmente T1/T2, mas outras implementações equivalentes nos atos observados não podem ser descartadas.",
            "O tratamento futuro dos 8 ausentes e de eventuais desistências não é conhecido.",
            "Não há garantia de que a SEAS manterá o mesmo padrão na T3.",
        ],
    },
}

COLUNAS_LISTA = [
    "cenario", "cenario_nome", "municipio", "codigo", "ordem_exibicao", "pedido", "nome",
    "posicao_geral", "nota", "segmento_inscricao", "e_negro", "e_pcd", "concorrencia_dupla",
    "classe_especial_negra", "classe_especial_pcd", "situacao", "situacao_detalhe",
    "foi_t1", "foi_t2", "previsto_t3", "origem_ato", "bloco_oficial", "classe_no_bloco_oficial",
    "modalidade_ocupacao", "posicao_modalidade", "total_modalidade", "ordem_bloco", "ordem_t3",
    "ordem_t3_modalidade", "regra_aplicada", "justificativa", "detalhe_posicao", "observacao_auxiliar",
]

COLUNAS_BOOL_LISTA = {"e_negro", "e_pcd", "concorrencia_dupla", "foi_t1", "foi_t2", "previsto_t3"}

COLUNAS_COMPARACAO = [
    "municipio", "codigo", "pedido", "nome", "posicao_geral", "nota", "segmento_inscricao",
    "e_negro", "e_pcd", "concorrencia_dupla", "situacao_oficial", "status_oficial", "chamado_t1",
    "chamado_t2", "chamado_excedente_c1", "c1_situacao", "c1_previsto_t3", "c1_modalidade_ocupacao",
    "c1_posicao_modalidade", "c1_ordem_t3", "c1_ordem_t3_modalidade", "c2_situacao", "c2_previsto_t3",
    "c2_modalidade_ocupacao", "c2_posicao_modalidade", "c2_ordem_t3", "c2_ordem_t3_modalidade",
    "ambos_t3", "somente_c1", "somente_c2", "muda_modalidade", "muda_modalidade_ocupando_ambos",
    "ganha_oportunidade_reserva", "perde_oportunidade_reserva", "ganha_vaga_t3", "perde_vaga_t3",
    "difere_ordem_t3", "difere_ordem_modalidade_t3", "chamado_modalidade_alterada", "delta_ordem_t3",
    "c1_regra_aplicada", "c2_regra_aplicada", "resumo_diferenca", "diferenca_objetiva",
    "c1_justificativa", "c2_justificativa",
]

COLUNAS_BOOL_COMP = {
    "e_negro", "e_pcd", "concorrencia_dupla", "chamado_t1", "chamado_t2", "chamado_excedente_c1",
    "c1_previsto_t3", "c2_previsto_t3", "ambos_t3", "somente_c1", "somente_c2", "muda_modalidade",
    "muda_modalidade_ocupando_ambos", "ganha_oportunidade_reserva", "perde_oportunidade_reserva",
    "ganha_vaga_t3", "perde_vaga_t3", "difere_ordem_t3", "difere_ordem_modalidade_t3",
    "chamado_modalidade_alterada",
}

GRUPOS_COMPARACAO = [
    ("todos", "Todos os comparados", "Candidatos com previsão na T3 em pelo menos um cenário ou chamados T1/T2 com modalidade de ocupação alterada entre os cenários."),
    ("ambos", "Previstos nos dois cenários", "Candidatos previstos para a T3 tanto na aplicação correta do edital (Cenário 1) quanto no método observado da SEAS (Cenário 2)."),
    ("somente_c1", "Somente no Cenário 1", "Previstos para a T3 apenas na aplicação correta do edital; no Cenário 2 não são alcançados pelas filas/blocos até o preenchimento das cotas (ficam FORA)."),
    ("somente_c2", "Somente no Cenário 2", "Previstos para a T3 apenas no método observado da SEAS; no Cenário 1 não ficam dentro das vagas (FORA)."),
    ("muda_modalidade", "Modalidade alterada (C1 ≠ C2)", "Candidatos cuja modalidade de ocupação difere entre os cenários, considerando FORA quando não alocados. Inclui previstos exclusivos de cada cenário e chamados T1/T2 com bloco de ocupação diferente."),
    ("perde_reserva", "Perdem oportunidade em reserva", "Previstos na T3 no Cenário 1 em vaga reservada (NEGRO ou PcD) que não ocupam vaga reservada no Cenário 2 (ficam FORA ou vão para ampla)."),
    ("ganha_reserva", "Ganham oportunidade em reserva", "Não previstos no Cenário 1 (ou previstos em ampla) que passam a ocupar vaga reservada (NEGRO ou PcD) na T3 do Cenário 2."),
    ("difere_ordem", "Diferença na ordem de chamada da T3", "Previstos nos dois cenários cuja posição na sequência da T3 (blocos AD → NEG → PcD) difere entre o Cenário 1 e o Cenário 2."),
    ("chamados_alt", "Chamados T1/T2 com modalidade alterada", "Candidatos já chamados em T1/T2 que ocupam modalidade diferente conforme o cenário (ex.: negros dentro do corte da ampla chamados em bloco reservado)."),
]

# ---------------------------------------------------------------------------
# Utilidades
# ---------------------------------------------------------------------------

def is_desistente_auxiliar(c):
    return "desistente" in (c.get("observacao") or "").lower()


def chamado(c):
    return bool(c.get("foi_t1") or c.get("foi_t2"))


def fmt_nota(v):
    return f"{float(v):.1f}"


def csv_bytes(header, rows):
    buf = io.StringIO(newline="")
    w = csv.writer(buf, delimiter=";", quotechar='"', quoting=csv.QUOTE_MINIMAL, lineterminator="\r\n")
    w.writerow(header)
    w.writerows(rows)
    return b"\xef\xbb\xbf" + buf.getvalue().encode("utf-8")


def csv_val(v, col):
    if v is None:
        return ""
    if isinstance(v, bool):
        return "SIM" if v else "NAO"
    if col == "nota":
        return fmt_nota(v)
    return str(v)


def json_crlf(obj):
    return (json.dumps(obj, ensure_ascii=False, indent=1) + "\n").replace("\n", "\r\n").encode("utf-8")


def carregar_base():
    d = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    assert len(d["candidatos"]) == 2571, len(d["candidatos"])
    for c in d["candidatos"]:
        c["_desist_aux"] = is_desistente_auxiliar(c)
    return d


LINE_ATO = re.compile("^(\\d+)\\s+(.+?)\\s+(\\d+)\\s*[\\u00ba\\u00b0o]\\s*Class\\s+(AMPLA|NEGRO|PCD)\\s*$")
CARGO_ATO = re.compile(r"Cargo:\s*SOCIOEDUCADOR\s*/\s*(.+?)\s*$")


def parse_pdf_ato(path):
    import pdfplumber  # importação tardia para permitir modo offline sem PDFs, se necessário

    with pdfplumber.open(path) as pdf:
        texto = "\n".join((pg.extract_text() or "") for pg in pdf.pages)
    mun = None
    out = []
    ruins = 0
    for linha in texto.splitlines():
        m = CARGO_ATO.search(linha)
        if m:
            mun = m.group(1).strip()
            continue
        m = LINE_ATO.match(linha.strip())
        if m and mun:
            out.append({
                "municipio": mun,
                "pedido": m.group(1),
                "nome_pdf": m.group(2).strip(),
                "classe": int(m.group(3)),
                "bloco": m.group(4),
            })
        elif re.search(r"Class\s+(AMPLA|NEGRO|PCD)", linha):
            ruins += 1
    assert ruins == 0, (path.name, ruins)
    return out


# ---------------------------------------------------------------------------
# Cenário 1 — aplicação correta do edital (reconstrução de referência já existente)
# ---------------------------------------------------------------------------

def construir_alocacao_c1(base, m, quotas):
    alloc = {}
    for c in base:
        if c["municipio"] != m:
            continue
        if c["dentro_vagas"]:
            bloco = c["modalidade_ocupacao"]
            assert bloco in BLOCOS, (m, c["pedido"], bloco)
            pos = c["posicao_modalidade"]
            assert isinstance(pos, int)
            if c["nao_contemplado"]:
                assert not chamado(c), (m, c["pedido"], "T3 mas chamado")
                sit = "T3"
            else:
                assert chamado(c), (m, c["pedido"], "dentro das vagas sem T3 e sem chamado")
                sit = c["origem_ato"]
                assert sit in ("T1", "T2")
            alloc[c["pedido"]] = {"bloco": bloco, "pos": pos, "situacao": sit, "origem": "base_referencia"}
        else:
            assert not c["nao_contemplado"] or not chamado(c)
            sit = c["origem_ato"] if chamado(c) else "FORA"
            alloc[c["pedido"]] = {"bloco": "FORA", "pos": None, "situacao": sit, "origem": "fora"}
    # integridade das cotas
    cnt = Counter(v["bloco"] for v in alloc.values() if v["bloco"] in BLOCOS)
    for b in BLOCOS:
        assert cnt[b] == quotas[b], (m, b, cnt[b], quotas[b])
    for b in BLOCOS:
        ps = sorted(v["pos"] for v in alloc.values() if v["bloco"] == b)
        assert ps == list(range(1, quotas[b] + 1)), (m, b, "posições")
    return alloc


# ---------------------------------------------------------------------------
# Cenário 2 — método observado da SEAS (filas paralelas por CG)
# ---------------------------------------------------------------------------

def construir_alocacao_c2(base, m, quotas, oficiais_t1, oficiais_t2):
    cm = [c for c in base if c["municipio"] == m]
    filas = {
        "AMPLA": sorted(cm, key=lambda c: c["posicao_geral"]),
        "NEGRO": sorted([c for c in cm if c["e_negro"]], key=lambda c: c["posicao_geral"]),
        "PCD": sorted([c for c in cm if c["e_pcd"]], key=lambda c: c["posicao_geral"]),
    }
    rank = {b: {c["pedido"]: i + 1 for i, c in enumerate(filas[b])} for b in BLOCOS}
    alloc = {}
    escolhidos = set()
    ptr = {b: 0 for b in BLOCOS}
    pulado_em = defaultdict(list)  # pedido -> lista de (ato, bloco, rank)

    # Conferência com os PDFs oficiais: mesmos pedidos/blocos/classes por município.
    for ato, oficiais in (("T1", oficiais_t1), ("T2", oficiais_t2)):
        esperado_pdf = sorted(
            (x["pedido"], x["bloco"], x["classe"]) for x in oficiais if x["municipio"] == m
        )
        esperado_base = sorted(
            (c["pedido"], c["bloco_oficial"], c["classe_no_bloco_oficial"])
            for c in cm
            if c["origem_ato"] == ato
        )
        assert esperado_pdf == esperado_base, (m, ato, "PDF x base")

    for ato in ("T1", "T2"):
        for b in BLOCOS:
            ofs = sorted(
                [c for c in cm if c["origem_ato"] == ato and c["bloco_oficial"] == b],
                key=lambda c: c["classe_no_bloco_oficial"],
            )
            # classes oficiais estritamente crescentes e coerentes com a ordem da fila
            classes = [c["classe_no_bloco_oficial"] for c in ofs]
            assert classes == sorted(classes) and len(set(classes)) == len(classes), (m, ato, b, classes)
            q = filas[b]
            idx = ptr[b]
            picked = []
            while len(picked) < len(ofs):
                assert idx < len(q), (m, ato, b, "fila esgotada")
                c = q[idx]
                idx += 1
                if c["pedido"] in escolhidos:
                    inj = alloc[c["pedido"]]
                    pulado_em[c["pedido"]].append((ato, b, rank[b][c["pedido"]], inj["situacao"], inj["bloco"]))
                    continue
                if c["_desist_aux"]:
                    continue
                picked.append(c)
            ptr[b] = idx
            assert [c["pedido"] for c in picked] == [c["pedido"] for c in ofs], (m, ato, b, "ordem divergente")
            ja_no_bloco = sum(1 for v in alloc.values() if v["bloco"] == b)
            for i, c in enumerate(picked):
                escolhidos.add(c["pedido"])
                alloc[c["pedido"]] = {
                    "bloco": b,
                    "pos": ja_no_bloco + i + 1,
                    "situacao": ato,
                    "rank": rank[b][c["pedido"]],
                    "classe_oficial": c["classe_no_bloco_oficial"],
                    "pulado_em": [],
                }
    ptr_apos_t2 = dict(ptr)
    for p, lst in pulado_em.items():
        alloc[p]["pulado_em"] = lst

    # T3: continuação de cada fila até completar a cota restante
    t3_info_ptr = {}
    for b in BLOCOS:
        k = sum(1 for v in alloc.values() if v["bloco"] == b)
        need = quotas[b] - k
        assert need >= 0, (m, b, need)
        q = filas[b]
        idx = ptr[b]
        picked = []
        saltos = []
        while len(picked) < need:
            assert idx < len(q), (m, b, "fila esgotada na T3")
            c = q[idx]
            idx += 1
            if c["pedido"] in escolhidos:
                inj = alloc[c["pedido"]]
                saltos.append({
                    "rank": rank[b][c["pedido"]],
                    "posicao_geral": c["posicao_geral"],
                    "pedido": c["pedido"],
                    "nome": c["nome"],
                    "motivo": f"já chamado em {inj['situacao']} no bloco {inj['bloco']}",
                })
                continue
            if c["_desist_aux"]:
                saltos.append({
                    "rank": rank[b][c["pedido"]],
                    "posicao_geral": c["posicao_geral"],
                    "pedido": c["pedido"],
                    "nome": c["nome"],
                    "motivo": "ausente dos atos oficiais; desistência marcada apenas no projeto auxiliar (premissa de omissão reproduzida)",
                })
                continue
            picked.append((c, list(saltos)))
            saltos = []
        t3_info_ptr[b] = {"ponteiro_apos_t2": ptr_apos_t2[b], "ponteiro_apos_t3": idx, "selecionados_t3": len(picked), "saltos_totais": 0}
        ptr[b] = idx
        for i, (c, sk) in enumerate(picked):
            escolhidos.add(c["pedido"])
            alloc[c["pedido"]] = {
                "bloco": b,
                "pos": k + i + 1,
                "situacao": "T3",
                "rank": rank[b][c["pedido"]],
                "classe_oficial": None,
                "pulado_em": [],
                "ptr_apos_t2": ptr_apos_t2[b],
                "saltos": sk,
            }
    # integridade
    assert len(alloc) == quotas["AMPLA"] + quotas["NEGRO"] + quotas["PCD"], (m, len(alloc))
    cnt = Counter(v["bloco"] for v in alloc.values())
    for b in BLOCOS:
        assert cnt[b] == quotas[b], (m, b, cnt[b], quotas[b])
        ps = sorted(v["pos"] for v in alloc.values() if v["bloco"] == b)
        assert ps == list(range(1, quotas[b] + 1)), (m, b, "posições C2")
    ctx = {
        "filas": filas,
        "rank": rank,
        "ptr_apos_t2": ptr_apos_t2,
        "t3_info_ptr": t3_info_ptr,
        "ultimo_rank_oficial": ptr_apos_t2,  # o último examinado em T1/T2 foi o último chamado de cada bloco
        "chamados_por_bloco": {b: sum(1 for v in alloc.values() if v["bloco"] == b and v["situacao"] in ("T1", "T2")) for b in BLOCOS},
    }
    return alloc, ctx


# ---------------------------------------------------------------------------
# Textos de rastreabilidade
# ---------------------------------------------------------------------------

def situacao_detalhe(sit):
    return {
        "T1": "Nomeado em T1",
        "T2": "Convocado em T2 — entrega de documentos (não é nomeação nem posse)",
        "T3": "Previsto para a T3 — previsão não publicada",
        "FORA": "Chamado excedente em T2 — fora da alocação das vagas",
    }[sit]


def nome_ato(sit):
    return "T1 (nomeação)" if sit == "T1" else "T2 (convocação para documentação)"


def ident(c):
    return {
        "municipio": c["municipio"], "codigo": c["codigo"], "pedido": c["pedido"], "nome": c["nome"],
        "posicao_geral": c["posicao_geral"], "nota": c["nota"], "segmento_inscricao": c["segmento_inscricao"],
        "e_negro": bool(c["e_negro"]), "e_pcd": bool(c["e_pcd"]), "concorrencia_dupla": bool(c["concorrencia_dupla"]),
        "classe_especial_negra": c["classe_especial_negra"], "classe_especial_pcd": c["classe_especial_pcd"],
    }


def montar_row(c, cenario, sit, bloco, pos, quota, ordem_exibicao, ordem_t3, ordem_t3_mod, regra, just, detalhe):
    r = {
        "cenario": cenario, "cenario_nome": CENARIOS[cenario]["nome"],
        "municipio": c["municipio"], "codigo": c["codigo"],
        "ordem_exibicao": ordem_exibicao, "pedido": c["pedido"], "nome": c["nome"],
        "posicao_geral": c["posicao_geral"], "nota": c["nota"], "segmento_inscricao": c["segmento_inscricao"],
        "e_negro": bool(c["e_negro"]), "e_pcd": bool(c["e_pcd"]), "concorrencia_dupla": bool(c["concorrencia_dupla"]),
        "classe_especial_negra": c["classe_especial_negra"], "classe_especial_pcd": c["classe_especial_pcd"],
        "situacao": sit, "situacao_detalhe": situacao_detalhe(sit),
        "foi_t1": bool(c["foi_t1"]), "foi_t2": bool(c["foi_t2"]), "previsto_t3": sit == "T3",
        "origem_ato": c["origem_ato"], "bloco_oficial": c["bloco_oficial"] if c["bloco_oficial"] else None,
        "classe_no_bloco_oficial": c["classe_no_bloco_oficial"],
        "modalidade_ocupacao": bloco, "posicao_modalidade": pos,
        "total_modalidade": quota if bloco != "FORA" else None,
        "ordem_bloco": pos, "ordem_t3": ordem_t3, "ordem_t3_modalidade": ordem_t3_mod,
        "regra_aplicada": regra, "justificativa": just, "detalhe_posicao": detalhe,
        "observacao_auxiliar": c.get("observacao") or "",
    }
    assert list(r.keys()) == COLUNAS_LISTA, (list(r.keys()), COLUNAS_LISTA)
    return r


def texto_item_salto(s):
    return f"rank {s['rank']} • CG {s['posicao_geral']}º • pedido {s['pedido']} ({s['motivo']})"


def construir_c1(base, m, quotas, alloc1):
    q = quotas
    cut = q["AMPLA"]
    ocup_antes = {b: sum(1 for v in alloc1.values() if v["bloco"] == b and v["situacao"] in ("T1", "T2")) for b in BLOCOS}
    # ordem de exibição: blocos AD -> NEG -> PcD (posição na modalidade) e FORA (CG) ao final
    itens = [(p, v) for p, v in alloc1.items()]
    itens.sort(key=lambda kv: (
        ORDEM_BLOCO[kv[1]["bloco"]],
        kv[1]["pos"] if kv[1]["pos"] is not None else 10 ** 9,
        base_by_ped[kv[0]]["posicao_geral"],
    ))
    t3_rows = [(p, v) for p, v in itens if v["situacao"] == "T3"]
    # ordens da T3 (sequência geral e dentro do bloco)
    ordem_t3 = {}
    ordem_t3_mod = {}
    for i, (p, v) in enumerate(t3_rows, 1):
        ordem_t3[p] = i
        ordem_t3_mod[p] = sum(1 for pp, vv in t3_rows[:i] if vv["bloco"] == v["bloco"])

    rows = []
    for p, v in itens:
        c = base_by_ped[p]
        bloco, pos, sit = v["bloco"], v["pos"], v["situacao"]
        if bloco == "FORA":
            # somente chamados excedentes entram na lista
            if not chamado(c):
                continue
        cg = c["posicao_geral"]
        bloco_of = c["bloco_oficial"]
        classe_of = c["classe_no_bloco_oficial"]
        if bloco == "FORA":
            assert chamado(c) and bloco_of and c["origem_ato"] == sit
            regra = f"Chamado em {sit} no bloco {bloco_of} ({classe_of}) — excedente fora da alocação das {q['AMPLA']} vagas de AMPLA"
            just = (
                f"Chamado em {nome_ato(sit)} no bloco oficial {bloco_of}, classe {classe_of} (CG {cg}º, nota {fmt_nota(c['nota'])}). "
                f"É chamado excedente: na alocação correta do Cenário 1, as {q['AMPLA']} vagas de ampla concorrência do município "
                f"já estão preenchidas e a posição na CG/AMPLA ultrapassa esse limite. Permanece como chamado oficial fora da "
                f"alocação das vagas municipais; não ocupa vaga e não entra na T3."
            )
            detalhe = (
                f"Fora da alocação das {q['AMPLA']} vagas de AMPLA • chamado excedente em {sit} no bloco {bloco_of}, "
                f"classe {classe_of} • CG {cg}º • não entra na T3."
            )
        elif sit in ("T1", "T2"):
            assert chamado(c) and c["origem_ato"] == sit
            if bloco == bloco_of:
                regra = f"Já chamado em {sit} — bloco oficial {bloco_of}; ocupa {bloco} ({pos}/{q[bloco]})"
                just = (
                    f"Chamado em {nome_ato(sit)} no bloco oficial {bloco_of}, classe {classe_of}. "
                    f"Na alocação correta do Cenário 1, ocupa a vaga {bloco} nº {pos} de {q[bloco]} (posição {pos}/{q[bloco]}) — "
                    f"CG {cg}º, nota {fmt_nota(c['nota'])}. Não entra novamente na T3."
                )
            elif bloco == "AMPLA":
                if c["e_negro"] and cg <= cut:
                    regra = f"Já chamado em {sit} ({bloco_of}); item 74 — ocupa AMPLA ({pos}/{q['AMPLA']}) e não consome a reserva negra"
                    just = (
                        f"Chamado em {nome_ato(sit)} no bloco oficial {bloco_of}, classe {classe_of}. "
                        f"Negro dentro do corte da ampla (CG {cg}º ≤ {cut}): pelo item 74, ocupa vaga de ampla concorrência "
                        f"e não é computado no preenchimento da reserva de negros. Na alocação correta do Cenário 1, ocupa "
                        f"AMPLA nº {pos} de {q['AMPLA']} (posição {pos}/{q['AMPLA']}); o chamado oficial em {bloco_of} é preservado. "
                        f"Não entra novamente na T3."
                    )
                elif c["e_pcd"] and cg <= cut:
                    regra = f"Já chamado em {sit} ({bloco_of}); PcD dentro do corte da ampla — ocupa AMPLA ({pos}/{q['AMPLA']})"
                    just = (
                        f"Chamado em {nome_ato(sit)} no bloco oficial {bloco_of}, classe {classe_of}. "
                        f"PcD dentro do corte da ampla (CG {cg}º ≤ {cut}): na alocação correta do Cenário 1, ocupa vaga de "
                        f"ampla concorrência (AMPLA nº {pos} de {q['AMPLA']}; posição {pos}/{q['AMPLA']}) e não consome a reserva PcD. "
                        f"O chamado oficial em {bloco_of} é preservado. Não entra novamente na T3."
                    )
                else:
                    raise AssertionError(("C1 chamado em bloco diferente sem enquadramento", m, c["pedido"], bloco_of, cg))
            elif bloco in ("NEGRO", "PCD") and c["concorrencia_dupla"] and bloco_of != bloco:
                regra = f"Já chamado em {sit} ({bloco_of}); dual PcD + Negro alocado em {bloco} ({pos}/{q[bloco]}) na hipótese Ampla → Negro → PcD"
                just = (
                    f"Chamado em {nome_ato(sit)} no bloco oficial {bloco_of}, classe {classe_of}. Candidato dual PcD + Negro "
                    f"fora do corte da ampla (CG {cg}º > {cut}): na hipótese declarada Ampla → Negro → PcD, ocupa {bloco} "
                    f"({pos}/{q[bloco]}). O edital não fixa precedência entre as reservas; o cenário alternativo "
                    f"Ampla → PcD → Negro está preservado nas exportações. Não entra novamente na T3."
                )
            elif bloco == "NEGRO" and c["e_negro"]:
                regra = f"Já chamado em {sit} ({bloco_of}); negro fora do corte da ampla — ocupa NEGRO ({pos}/{q['NEGRO']})"
                just = (
                    f"Chamado em {nome_ato(sit)} no bloco oficial {bloco_of}, classe {classe_of}. Negro fora do corte da ampla "
                    f"(CG {cg}º > {cut}): ocupa a reserva NEGRO ({pos}/{q['NEGRO']}) na alocação correta do Cenário 1. "
                    f"Não entra novamente na T3."
                )
            elif bloco == "PCD" and c["e_pcd"]:
                regra = f"Já chamado em {sit} ({bloco_of}); PcD fora do corte da ampla — ocupa PCD ({pos}/{q['PCD']})"
                just = (
                    f"Chamado em {nome_ato(sit)} no bloco oficial {bloco_of}, classe {classe_of}. PcD fora do corte da ampla "
                    f"(CG {cg}º > {cut}): ocupa a reserva PcD ({pos}/{q['PCD']}) na alocação correta do Cenário 1. "
                    f"Não entra novamente na T3."
                )
            else:
                raise AssertionError(("C1 caso de chamado não previsto", m, c["pedido"], bloco, bloco_of))
            detalhe = (
                f"Bloco {bloco} • posição {pos}/{q[bloco]} na alocação do Cenário 1 • CG {cg}º • "
                f"chamado oficial: {sit} no bloco {bloco_of}, classe {classe_of} • não entra na T3."
            )
        elif sit == "T3":
            assert bloco in BLOCOS and not chamado(c)
            if bloco == "AMPLA":
                if c["e_negro"] and cg <= cut:
                    regra = "T3 (item 74): negro dentro do corte da ampla ocupa AMPLA e não consome a reserva negra"
                    just = (
                        f"Previsto para a T3. Negro dentro do corte da ampla (CG {cg}º ≤ {cut}): pelo item 74, ocupa vaga de "
                        f"ampla concorrência e não é computado no preenchimento da reserva de negros. Na alocação correta do "
                        f"Cenário 1, ocupa AMPLA nº {pos} de {q['AMPLA']} (posição {pos}/{q['AMPLA']}); não consta em T1/T2."
                    )
                elif c["e_pcd"] and cg <= cut:
                    regra = "T3: PcD dentro do corte da ampla ocupa AMPLA e não consome a reserva PcD"
                    just = (
                        f"Previsto para a T3. PcD dentro do corte da ampla (CG {cg}º ≤ {cut}): na alocação correta do Cenário 1, "
                        f"ocupa vaga de ampla concorrência e não consome a reserva PcD. Ocupa AMPLA nº {pos} de {q['AMPLA']} "
                        f"(posição {pos}/{q['AMPLA']}); não consta em T1/T2."
                    )
                else:
                    regra = f"T3: dentro do corte da ampla — ocupa AMPLA ({pos}/{q['AMPLA']})"
                    just = (
                        f"Previsto para a T3. Candidato de ampla concorrência dentro do corte de {q['AMPLA']} vagas da ampla "
                        f"(CG {cg}º ≤ {q['AMPLA']}): na alocação correta do Cenário 1, ocupa AMPLA nº {pos} de {q['AMPLA']} "
                        f"(posição {pos}/{q['AMPLA']}). Não consta em T1/T2."
                    )
            elif bloco == "NEGRO":
                assert c["e_negro"] and cg > cut
                regra = f"T3: negro fora do corte da ampla — ocupa a reserva NEGRO ({pos}/{q['NEGRO']})"
                just = (
                    f"Previsto para a T3. Negro fora do corte da ampla (CG {cg}º > {cut}), não consta em T1/T2. A reserva NEGRO "
                    f"tem {q['NEGRO']} vagas; {ocup_antes['NEGRO']} já são ocupadas por chamados de T1/T2 na alocação correta do "
                    f"Cenário 1, e esta é a {pos}ª vaga da reserva (posição {pos}/{q['NEGRO']}). Critério: ordem de classificação "
                    f"entre os candidatos negros elegíveis fora do corte da ampla, sem computar os negros dentro do corte (item 74)."
                )
            else:  # PCD
                assert c["e_pcd"] and cg > cut
                if c["concorrencia_dupla"]:
                    regra = f"T3: dual PcD + Negro fora do corte — ocupa PCD ({pos}/{q['PCD']}) na hipótese Ampla → Negro → PcD"
                    just = (
                        f"Previsto para a T3. Candidato dual PcD + Negro fora do corte da ampla (CG {cg}º > {cut}), não consta em "
                        f"T1/T2. Na hipótese declarada Ampla → Negro → PcD, ocupa PCD nº {pos} de {q['PCD']} (posição {pos}/{q['PCD']}). "
                        f"O edital não fixa precedência entre as reservas; o cenário alternativo Ampla → PcD → Negro está preservado."
                    )
                else:
                    regra = f"T3: PcD fora do corte da ampla — ocupa a reserva PcD ({pos}/{q['PCD']})"
                    just = (
                        f"Previsto para a T3. PcD fora do corte da ampla (CG {cg}º > {cut}), não consta em T1/T2. A reserva PcD "
                        f"tem {q['PCD']} vagas; {ocup_antes['PCD']} já são ocupadas por chamados de T1/T2 na alocação correta do "
                        f"Cenário 1, e esta é a {pos}ª vaga da reserva (posição {pos}/{q['PCD']})."
                    )
            ordm = ordem_t3_mod[p]
            detalhe = (
                f"Bloco {bloco} • posição {pos}/{q[bloco]} na alocação do Cenário 1 • ordem T3 nº {ordem_t3[p]} "
                f"(nº {ordm} dentro do bloco {bloco} na T3) • CG {cg}º • critério: dentro das {q[bloco]} vagas de {bloco} "
                f"na alocação correta e não contemplado em T1/T2."
            )
        else:
            raise AssertionError(("situação inesperada", m, p, sit))
        rows.append(montar_row(
            c, "C1", sit, bloco, pos, (q[bloco] if bloco != "FORA" else None),
            len(rows) + 1, ordem_t3.get(p), ordem_t3_mod.get(p), regra, just, detalhe,
        ))
    return rows, {"ordem_t3": ordem_t3, "ordem_t3_mod": ordem_t3_mod}


def construir_c2(base, m, quotas, alloc2, ctx):
    q = quotas
    cut = q["AMPLA"]
    filas, rank, ptr2, t3ptr = ctx["filas"], ctx["rank"], ctx["ptr_apos_t2"], ctx["t3_info_ptr"]
    itens = sorted(
        alloc2.items(),
        key=lambda kv: (ORDEM_BLOCO[kv[1]["bloco"]], kv[1]["pos"], base_by_ped[kv[0]]["posicao_geral"]),
    )
    t3_rows = [(p, v) for p, v in itens if v["situacao"] == "T3"]
    ordem_t3, ordem_t3_mod = {}, {}
    cont_bloco = Counter()
    for i, (p, v) in enumerate(t3_rows, 1):
        ordem_t3[p] = i
        cont_bloco[v["bloco"]] += 1
        ordem_t3_mod[p] = cont_bloco[v["bloco"]]

    rows = []
    for p, v in itens:
        c = base_by_ped[p]
        bloco, pos, sit = v["bloco"], v["pos"], v["situacao"]
        assert bloco in BLOCOS and isinstance(pos, int)
        cg = c["posicao_geral"]
        bloco_of = c["bloco_oficial"]
        classe_of = c["classe_no_bloco_oficial"]
        if sit in ("T1", "T2"):
            assert chamado(c) and c["origem_ato"] == sit and bloco == bloco_of
            just = (
                f"Chamado em {nome_ato(sit)} no bloco oficial {bloco_of}, classe {classe_of}. No método observado da SEAS, "
                f"ocupa a vaga {bloco} nº {pos} de {q[bloco]} (posição {pos}/{q[bloco]}), na ordem da fila {bloco} por Classificação "
                f"Geral (rank {v['rank']} na fila {bloco}). Não entra novamente na T3."
            )
            if c["concorrencia_dupla"]:
                outra = "PCD" if bloco == "NEGRO" else ("NEGRO" if bloco == "PCD" else None)
                if bloco == "AMPLA":
                    just += (
                        f" Candidato dual PcD + Negro chamado na fila AMPLA (CG {cg}º), que é processada antes das filas reservadas; "
                        f"ocupa AMPLA ({pos}/{q['AMPLA']})."
                    )
                elif outra:
                    r_out = rank[outra][p]
                    p_out = ptr2[outra]
                    just += (
                        f" Candidato dual PcD + Negro: ocupa {bloco} na fila {bloco} (rank {v['rank']}); a fila {outra} tem rank "
                        f"{r_out} para ele e ponteiro após T2 em {p_out}."
                    )
                    pulos = [x for x in v.get("pulado_em", []) if x[1] == outra]
                    if pulos:
                        just += (
                            f" Na fila {outra}, ele foi efetivamente pulado em {pulos[0][0]} (rank {pulos[0][2]}) por já estar chamado em {pulos[0][3]} no bloco {pulos[0][4]}."
                        )
                    else:
                        just += f" A fila {outra} não o chamou em T1/T2."
            if bloco == "NEGRO" and cg <= cut:
                just += (
                    f" O candidato é negro dentro do corte da ampla (CG {cg}º ≤ {cut}); o método observado NÃO aplica o item 74 e o "
                    f"mantém na fila/bloco NEGRO (Grupo A da auditoria)."
                )
            elif bloco == "PCD" and cg <= cut:
                just += (
                    f" O candidato é PcD dentro do corte da ampla (CG {cg}º ≤ {cut}); o método observado NÃO aplica o item 74 e o "
                    f"mantém na fila/bloco PCD (Grupo B da auditoria)."
                )
            # comparação com a alocação do Cenário 1
            a1 = aloc_c1_global[m][p]
            if a1["bloco"] == "FORA":
                just += (
                    f" No Cenário 1 (aplicação correta do edital), este chamado fica FORA da alocação das {q['AMPLA']} vagas de AMPLA "
                    f"(chamado excedente)."
                )
            elif a1["bloco"] != bloco:
                just += (
                    f" No Cenário 1 (aplicação correta do edital), este chamado é alocado em {a1['bloco']} "
                    f"({a1['pos']}/{q[a1['bloco']]})."
                )
            regra = f"Já chamado em {sit} — bloco oficial {bloco}; ocupa {bloco} ({pos}/{q[bloco]}) no método observado"
            if c["concorrencia_dupla"] and bloco in ("NEGRO", "PCD"):
                regra = f"Já chamado em {sit} — dual PcD + Negro no bloco {bloco} ({pos}/{q[bloco]}); precedência observada AD → NEGRO → PCD"
            elif bloco != a1["bloco"] or a1["bloco"] == "FORA":
                regra = f"Já chamado em {sit} ({bloco_of}); método observado mantém o bloco oficial {bloco} ({pos}/{q[bloco]})"
            detalhe = (
                f"Bloco {bloco} • posição {pos}/{q[bloco]} (classe oficial {classe_of} em {sit}) • CG {cg}º • "
                f"fila {bloco}: rank {v['rank']} • chamado oficial preservado; não entra na T3."
            )
        elif sit == "T3":
            assert not chamado(c)
            info = t3ptr[bloco]
            p2 = info["ponteiro_apos_t2"]
            saltos = v.get("saltos", [])
            saltos_txt = ""
            if saltos:
                saltos_txt = " Saltos na fila antes desta posição: " + "; ".join(texto_item_salto(s) for s in saltos) + "."
            if bloco == "AMPLA":
                just = (
                    f"Previsto para a T3 pelo método observado da SEAS. A fila AMPLA segue a Classificação Geral (todos os "
                    f"habilitados) e continua a partir do último chamado oficial do bloco (ponteiro após T2: rank {p2}; o último "
                    f"chamado oficial do bloco AMPLA ocupa o rank {p2} da fila). O candidato tem CG {cg}º, nota {fmt_nota(c['nota'])}, "
                    f"e ocupa AMPLA nº {pos} de {q['AMPLA']} (posição {pos}/{q['AMPLA']}). Critério: ordem de CG na fila AMPLA, "
                    f"saltando candidatos já chamados em T1/T2 (em qualquer bloco) e ausentes dos atos oficiais reproduzidos como "
                    f"omissão. Não consta em T1/T2."
                )
                if cg > cut:
                    just += (
                        f" CG {cg}º > {cut} (fora do corte nominal da ampla): é alcançado porque, no método observado, candidatos "
                        f"negros e PcD dentro do corte foram chamados nos blocos reservados e não consumiram vagas de ampla, "
                        f"deixando mais vagas de AMPLA para a T3."
                    )
                regra = f"T3 (método observado): continuação da fila AMPLA por CG — posição {pos}/{q['AMPLA']}, CG {cg}º"
            elif bloco == "NEGRO":
                assert c["e_negro"] and cg > cut
                just = (
                    f"Previsto para a T3 pelo método observado da SEAS. A fila NEGRO reúne os inscritos negros (inclusive duais "
                    f"PcD + Negro) por Classificação Geral e continua a partir do último chamado oficial do bloco NEGRO (ponteiro "
                    f"após T2: rank {p2}). O candidato ocupa NEGRO nº {pos} de {q['NEGRO']} (posição {pos}/{q['NEGRO']}); rank "
                    f"{v['rank']} na fila NEGRO (CG {cg}º, nota {fmt_nota(c['nota'])}). Critério: ordem de CG na fila NEGRO, "
                    f"saltando chamados em outros blocos e ausentes reproduzidos. Não consta em T1/T2."
                )
                regra = f"T3 (método observado): continuação da fila NEGRO por CG — rank {v['rank']} na fila, posição {pos}/{q['NEGRO']}"
            else:  # PCD
                assert c["e_pcd"] and cg > cut
                just = (
                    f"Previsto para a T3 pelo método observado da SEAS. A fila PCD reúne os inscritos PcD (inclusive duais "
                    f"PcD + Negro) por Classificação Geral e continua a partir do último chamado oficial do bloco PCD (ponteiro "
                    f"após T2: rank {p2}). O candidato ocupa PCD nº {pos} de {q['PCD']} (posição {pos}/{q['PCD']}); rank "
                    f"{v['rank']} na fila PCD (CG {cg}º, nota {fmt_nota(c['nota'])}). Critério: ordem de CG na fila PCD, "
                    f"saltando chamados em outros blocos e ausentes reproduzidos. Não consta em T1/T2."
                )
                if c["concorrencia_dupla"]:
                    r_neg = rank["NEGRO"][p]
                    p_neg = ptr2["NEGRO"]
                    just += (
                        f" Candidato dual PcD + Negro: está na fila PCD (rank {v['rank']}) e não foi alcançado pela fila NEGRO, cujo "
                        f"ponteiro após T2 está em {p_neg} (rank {r_neg} na fila NEGRO > {p_neg}); por isso é previsto em PCD."
                    )
                regra = f"T3 (método observado): continuação da fila PCD por CG — rank {v['rank']} na fila, posição {pos}/{q['PCD']}"
            just += saltos_txt
            ordem = ordem_t3[p]
            ordm = ordem_t3_mod[p]
            saltos_det = (" • saltos antes desta posição: " + "; ".join(f"rank {s['rank']} CG {s['posicao_geral']}º ped {s['pedido']} ({s['motivo']})" for s in saltos)) if saltos else " • sem saltos entre o ponteiro e esta posição"
            detalhe = (
                f"Fila {bloco}: rank {v['rank']} (ponteiro após T2 = {p2}) • posição {pos}/{q[bloco]} no bloco {bloco} • "
                f"ordem T3 nº {ordem} (nº {ordm} dentro do bloco {bloco} na T3) • CG {cg}º{saltos_det}."
            )
        else:
            raise AssertionError(("situação inesperada C2", m, p, sit))
        rows.append(montar_row(
            c, "C2", sit, bloco, pos, q[bloco], len(rows) + 1, ordem_t3.get(p), ordem_t3_mod.get(p),
            regra, just, detalhe,
        ))
    return rows, {"ordem_t3": ordem_t3, "ordem_t3_mod": ordem_t3_mod}


# ---------------------------------------------------------------------------
# Indicadores
# ---------------------------------------------------------------------------

def montar_indicadores(cenario, m, rows, quotas):
    def bloco_counts(pred):
        c = Counter(r["modalidade_ocupacao"] for r in rows if pred(r))
        return {b: c.get(b, 0) for b in BLOCOS}

    ocupadas = bloco_counts(lambda r: r["situacao"] in ("T1", "T2") and r["modalidade_ocupacao"] in BLOCOS)
    previstas = bloco_counts(lambda r: r["situacao"] == "T3")
    restantes = {b: quotas[b] - ocupadas[b] for b in BLOCOS}
    final = {b: ocupadas[b] + previstas[b] for b in BLOCOS}
    nao_preench = {b: quotas[b] - final[b] for b in BLOCOS}
    vagas = {b: quotas[b] for b in BLOCOS}
    chamados_t1 = sum(1 for r in rows if r["situacao"] == "T1")
    chamados_t2 = sum(1 for r in rows if r["situacao"] == "T2")
    excedentes = sum(1 for r in rows if r["situacao"] in ("T1", "T2") and r["modalidade_ocupacao"] == "FORA")
    for b in BLOCOS:
        assert final[b] == quotas[b], (cenario, m, b, final[b], quotas[b])
        assert previstas[b] == restantes[b], (cenario, m, b, previstas[b], restantes[b])
    motivos = {}
    for b in BLOCOS:
        if nao_preench[b] == 0:
            motivos[b] = f"Preenchida: {ocupadas[b]} vaga(s) ocupada(s) por chamados T1/T2 + {previstas[b]} prevista(s) na T3 = {vagas[b]}/{vagas[b]}."
        else:
            motivos[b] = f"Não preenchida: faltam {nao_preench[b]} vaga(s) — não há candidatos habilitados elegíveis suficientes na fila/bloco {b}."
    ind = {
        "municipio": m,
        "vagas": {**vagas, "TOTAL": sum(vagas.values())},
        "ocupadas_antes_t3": {**ocupadas, "TOTAL": sum(ocupadas.values())},
        "restantes_t3": {**restantes, "TOTAL": sum(restantes.values())},
        "previstas_t3": {**previstas, "TOTAL": sum(previstas.values())},
        "total_final": {**final, "TOTAL": sum(final.values())},
        "nao_preenchidas": {**nao_preench, "TOTAL": sum(nao_preench.values())},
        "motivo_por_modalidade": motivos,
        "motivo_nao_preenchidas": (
            "Todas as vagas do município estão preenchidas (ocupadas antes da T3 + previstas na T3 = total de vagas)."
            if sum(nao_preench.values()) == 0
            else "Há vagas não preenchidas; ver motivo por modalidade."
        ),
        "chamados_t1": chamados_t1,
        "chamados_t2": chamados_t2,
        "chamados_total": chamados_t1 + chamados_t2,
        "chamados_ocupando_vagas": chamados_t1 + chamados_t2 - excedentes,
        "chamados_excedentes": excedentes,
        "lista_total": len(rows),
    }
    return ind


def somar_indicadores(cenario, inds, quotas_total):
    keys = ["vagas", "ocupadas_antes_t3", "restantes_t3", "previstas_t3", "total_final", "nao_preenchidas"]
    out = {"municipio": "TOTAL (3 cidades — soma consolidada, não é limite individual)"}
    for k in keys:
        out[k] = {b: sum(i[k][b] for i in inds) for b in BLOCOS + ["TOTAL"]}
    out["chamados_t1"] = sum(i["chamados_t1"] for i in inds)
    out["chamados_t2"] = sum(i["chamados_t2"] for i in inds)
    out["chamados_total"] = sum(i["chamados_total"] for i in inds)
    out["chamados_ocupando_vagas"] = sum(i["chamados_ocupando_vagas"] for i in inds)
    out["chamados_excedentes"] = sum(i["chamados_excedentes"] for i in inds)
    out["lista_total"] = sum(i["lista_total"] for i in inds)
    out["motivo_nao_preenchidas"] = "Todas as vagas das três cidades estão preenchidas (964 = 740 ou 742 ocupadas antes da T3 + 224 ou 222 previstas na T3)."
    out["motivo_por_modalidade"] = {
        b: f"Soma das três cidades: {out['total_final'][b]}/{out['vagas'][b]} vagas preenchidas." for b in BLOCOS
    }
    assert out["vagas"]["TOTAL"] == sum(sum(v.values()) for v in quotas_total.values()) == 964
    return out


# ---------------------------------------------------------------------------
# Comparação individual
# ---------------------------------------------------------------------------

def construir_comparacao(base, alloc1_global, alloc2_global, ord1, ord2, rows1_idx, rows2_idx):
    res = []
    for c in base:
        m, p = c["municipio"], c["pedido"]
        a1 = alloc1_global[m][p]
        a2 = alloc2_global[m].get(p, {"bloco": "FORA", "pos": None, "situacao": "FORA"})
        called = chamado(c)
        c1_prev = a1["situacao"] == "T3"
        c2_prev = a2["situacao"] == "T3"
        mod1 = a1["bloco"] if a1["bloco"] != "FORA" else "FORA"
        mod2 = a2["bloco"]
        if not (c1_prev or c2_prev or (called and mod1 != mod2)):
            continue
        o1 = ord1[m]["ordem_t3"].get(p) if c1_prev else None
        o1m = ord1[m]["ordem_t3_mod"].get(p) if c1_prev else None
        o2 = ord2[m]["ordem_t3"].get(p) if c2_prev else None
        o2m = ord2[m]["ordem_t3_mod"].get(p) if c2_prev else None
        pos_aloc1 = a1["pos"] if a1["bloco"] != "FORA" else None
        pos_aloc2 = a2["pos"]
        flags = {
            "ambos_t3": c1_prev and c2_prev,
            "somente_c1": c1_prev and not c2_prev,
            "somente_c2": (not c1_prev) and c2_prev,
            "muda_modalidade": mod1 != mod2,
            "muda_modalidade_ocupando_ambos": (mod1 != "FORA" and mod2 != "FORA" and mod1 != mod2),
            "ganha_oportunidade_reserva": (not called) and (not c1_prev) and c2_prev and mod2 in ("NEGRO", "PCD"),
            "perde_oportunidade_reserva": (not called) and c1_prev and (not c2_prev) and mod1 in ("NEGRO", "PCD"),
            "ganha_vaga_t3": (not called) and (not c1_prev) and c2_prev,
            "perde_vaga_t3": (not called) and c1_prev and (not c2_prev),
            "difere_ordem_t3": bool(c1_prev and c2_prev and o1 != o2),
            "difere_ordem_modalidade_t3": bool(c1_prev and c2_prev and o1m != o2m),
            "chamado_modalidade_alterada": called and mod1 != mod2,
            "chamado_excedente_c1": called and mod1 == "FORA",
        }
        delta = (o2 - o1) if (o1 is not None and o2 is not None) else None
        r1 = rows1_idx.get((m, p))
        r2 = rows2_idx.get((m, p))
        c1_sit = a1["situacao"] if a1["bloco"] != "FORA" else ("FORA" if called else "FORA")
        c2_sit = a2["situacao"]
        if c1_prev and c2_prev:
            if flags["muda_modalidade"]:
                resumo = f"Previsto na T3 nos dois cenários; modalidade muda de {mod1} (C1) para {mod2} (C2)."
            else:
                resumo = f"Previsto na T3 nos dois cenários em {mod1}; ordem de chamada na T3 difere: C1 nº {o1}, C2 nº {o2} (variação de {delta:+d} posição/posições)."
            dif = (
                f"Mesma modalidade ({mod1}) e mesma posição dentro do bloco ({o1m}º na T3 de {mod1} em ambos). A diferença é a ordem "
                f"global da T3: no Cenário 1 o candidato é o {o1}º previsto e, no Cenário 2, o {o2}º, porque o número de previstos "
                f"em cada bloco antes do dele muda entre os cenários."
            )
        elif flags["somente_c1"]:
            if flags["perde_oportunidade_reserva"]:
                resumo = f"Previsto na T3 somente no Cenário 1 ({mod1}, posição {pos_aloc1}); no Cenário 2 fica FORA — perde oportunidade em vaga reservada ({mod1})."
                dif = (
                    f"No Cenário 1 (aplicação do edital), ocupa {mod1} ({pos_aloc1}/{quota_de(m, mod1)}). No Cenário 2 (método observado), "
                    f"chamados em blocos reservados de candidatos com nota de ampla reduzem as vagas reservadas restantes para a T3, e a "
                    f"fila {mod1} se esgota antes de alcançá-lo: fica FORA. Diferença objetiva; não há classificação automática de prejuízo."
                )
            else:
                resumo = f"Previsto na T3 somente no Cenário 1 ({mod1}, posição {pos_aloc1}); no Cenário 2 fica FORA — perde a vaga prevista em ampla concorrência."
                dif = (
                    f"No Cenário 1, ocupa {mod1} ({pos_aloc1}/{quota_de(m, mod1)}). No Cenário 2, a fila AMPLA continua a partir do último "
                    f"chamado oficial e a cota de ampla se completa antes de alcançar sua CG: fica FORA. Diferença objetiva."
                )
        elif flags["somente_c2"]:
            if flags["ganha_oportunidade_reserva"]:
                resumo = f"Previsto na T3 somente no Cenário 2 ({mod2}, posição {pos_aloc2}); ganha oportunidade em vaga reservada ({mod2})."
                dif = f"No Cenário 1 fica FORA; no Cenário 2 ocupa vaga reservada {mod2} ({pos_aloc2}/{quota_de(m, mod2)}). Diferença objetiva."
            else:
                resumo = f"Previsto na T3 somente no Cenário 2 ({mod2}, posição {pos_aloc2}); ganha vaga prevista em ampla concorrência (no Cenário 1 fica FORA)."
                dif = (
                    f"No Cenário 1 fica FORA da alocação. No Cenário 2, como os candidatos negros/PcD dentro do corte foram chamados nos "
                    f"blocos reservados e não consumiram vagas de ampla, a fila AMPLA avança além do corte nominal (CG {c['posicao_geral']}º) "
                    f"e o alcança: ocupa AMPLA ({pos_aloc2}/{quota_de(m, 'AMPLA')}). Diferença objetiva; não é oportunidade em reserva."
                )
        else:
            # chamado T1/T2 com modalidade alterada ou chamado excedente C1
            if mod1 == "FORA":
                resumo = f"Chamado em {c['origem_ato']} no bloco oficial {c['bloco_oficial']} (classe {c['classe_no_bloco_oficial']}): no Cenário 1 fica FORA da alocação; no Cenário 2 ocupa {mod2} ({pos_aloc2}/{quota_de(m, mod2)})."
                dif = (
                    f"Chamado em {nome_ato(c['origem_ato'])} no bloco oficial {c['bloco_oficial']}, classe {c['classe_no_bloco_oficial']}. "
                    f"No Cenário 1 (item 74), as {quota_de(m, 'AMPLA')} vagas de ampla já estão preenchidas e o chamado é excedente (FORA). "
                    f"No Cenário 2 (método observado), o chamado oficial ocupa a vaga {mod2} ({pos_aloc2}/{quota_de(m, mod2)}). Diferença objetiva."
                )
            else:
                resumo = f"Já chamado em {c['origem_ato']} (bloco oficial {c['bloco_oficial']}): ocupa {mod1} ({pos_aloc1}/{quota_de(m, mod1)}) no Cenário 1 e {mod2} ({pos_aloc2}/{quota_de(m, mod2)}) no Cenário 2."
                dif = (
                    f"Chamado em {nome_ato(c['origem_ato'])} no bloco oficial {c['bloco_oficial']}, classe {c['classe_no_bloco_oficial']}. "
                    f"No Cenário 1 (aplicação correta do edital), é alocado em {mod1} ({pos_aloc1}/{quota_de(m, mod1)}). "
                    f"No Cenário 2 (método observado), permanece no bloco oficial {mod2} ({pos_aloc2}/{quota_de(m, mod2)}). "
                    f"Em ambos os cenários o chamado oficial é preservado; muda a cota que ocupa. Diferença objetiva."
                )
        c1_just = r1["justificativa"] if r1 else (
            "No Cenário 1 (aplicação correta do edital), o candidato não está entre os ocupantes das vagas do município: fica FORA da "
            "alocação (não consta em T1/T2 e sua posição não alcança as cotas preenchidas)."
        )
        c2_just = r2["justificativa"] if r2 else (
            "No Cenário 2 (método observado da SEAS), o candidato não é alcançado pelas filas/blocos até o preenchimento integral das "
            "vagas do município: fica FORA. Não consta em T1/T2."
        )
        row = {
            "municipio": m, "codigo": c["codigo"], "pedido": p, "nome": c["nome"],
            "posicao_geral": c["posicao_geral"], "nota": c["nota"], "segmento_inscricao": c["segmento_inscricao"],
            "e_negro": bool(c["e_negro"]), "e_pcd": bool(c["e_pcd"]), "concorrencia_dupla": bool(c["concorrencia_dupla"]),
            "situacao_oficial": c["origem_ato"] if called else "—", "status_oficial": c["status_oficial"],
            "chamado_t1": bool(c["foi_t1"]), "chamado_t2": bool(c["foi_t2"]),
            "chamado_excedente_c1": flags["chamado_excedente_c1"],
            "c1_situacao": c1_sit, "c1_previsto_t3": c1_prev, "c1_modalidade_ocupacao": mod1,
            "c1_posicao_modalidade": pos_aloc1, "c1_ordem_t3": o1, "c1_ordem_t3_modalidade": o1m,
            "c2_situacao": c2_sit, "c2_previsto_t3": c2_prev, "c2_modalidade_ocupacao": mod2,
            "c2_posicao_modalidade": pos_aloc2, "c2_ordem_t3": o2, "c2_ordem_t3_modalidade": o2m,
            "ambos_t3": flags["ambos_t3"], "somente_c1": flags["somente_c1"], "somente_c2": flags["somente_c2"],
            "muda_modalidade": flags["muda_modalidade"],
            "muda_modalidade_ocupando_ambos": flags["muda_modalidade_ocupando_ambos"],
            "ganha_oportunidade_reserva": flags["ganha_oportunidade_reserva"],
            "perde_oportunidade_reserva": flags["perde_oportunidade_reserva"],
            "ganha_vaga_t3": flags["ganha_vaga_t3"], "perde_vaga_t3": flags["perde_vaga_t3"],
            "difere_ordem_t3": flags["difere_ordem_t3"],
            "difere_ordem_modalidade_t3": flags["difere_ordem_modalidade_t3"],
            "chamado_modalidade_alterada": flags["chamado_modalidade_alterada"],
            "delta_ordem_t3": delta,
            "c1_regra_aplicada": r1["regra_aplicada"] if r1 else "Fora da alocação das vagas no Cenário 1",
            "c2_regra_aplicada": r2["regra_aplicada"] if r2 else "Fora da alocação das vagas no Cenário 2",
            "resumo_diferenca": resumo, "diferenca_objetiva": dif,
            "c1_justificativa": c1_just, "c2_justificativa": c2_just,
        }
        assert list(row.keys()) == COLUNAS_COMPARACAO, (list(row.keys()), COLUNAS_COMPARACAO)
        res.append(row)
    # Ordem de exibição da comparação: município; bloco no Cenário 1 (AD → NEG → PcD → FORA); posição no bloco/CG.
    pos_mun = {m: i for i, m in enumerate(MUNS)}
    res.sort(key=lambda r: (
        pos_mun[r["municipio"]], ORDEM_BLOCO[r["c1_modalidade_ocupacao"]],
        (r["c1_posicao_modalidade"] if r["c1_modalidade_ocupacao"] != "FORA" else r["posicao_geral"]),
        r["posicao_geral"],
    ))
    return res


def quota_de(m, b):
    return QUOTAS[m][b]


def resumo_grupos(lista):
    g = {k: 0 for k, _, _ in GRUPOS_COMPARACAO}
    g["todos"] = len(lista)
    for r in lista:
        if r["ambos_t3"]: g["ambos"] += 1
        if r["somente_c1"]: g["somente_c1"] += 1
        if r["somente_c2"]: g["somente_c2"] += 1
        if r["muda_modalidade"]: g["muda_modalidade"] += 1
        if r["perde_oportunidade_reserva"]: g["perde_reserva"] += 1
        if r["ganha_oportunidade_reserva"]: g["ganha_reserva"] += 1
        if r["difere_ordem_t3"]: g["difere_ordem"] += 1
        if r["chamado_modalidade_alterada"]: g["chamados_alt"] += 1
    return g


# ---------------------------------------------------------------------------
# Reordenação das exportações existentes (somente ordem; dados intactos)
# ---------------------------------------------------------------------------

def ordenar_chaves_csv(header, rows, rowkey):
    idx = {h: i for i, h in enumerate(header)}
    return sorted(rows, key=rowkey)


def reordenar_exportacoes_existentes():
    relatorio = []
    # 1) CSVs com coluna modalidade_ocupacao
    arquivos = sorted(EXPORT.glob("*.csv"))
    for p in arquivos:
        if p.name in ("resumo_vagas.csv", "t3_indicadores_por_municipio.csv") or p.name.startswith("t3_"):
            continue
        raw = p.read_bytes()
        assert raw[:3] == b"\xef\xbb\xbf", p.name
        texto = raw[3:].decode("utf-8")
        reader = list(csv.reader(io.StringIO(texto, newline=""), delimiter=";"))
        header, rows = reader[0], [r for r in reader[1:] if r]
        idx = {h: i for i, h in enumerate(header)}
        antes = Counter(tuple(r) for r in rows)
        pos_mun = {m: i for i, m in enumerate(MUNS)}

        if "modalidade_ocupacao" in idx:
            modcol, poscol, cgcol, muncol = "modalidade_ocupacao", "posicao_modalidade", "posicao_geral", "municipio"
        else:
            assert p.name == "sensibilidade_duais_pcd_primeiro.csv", p.name
            modcol, poscol, cgcol, muncol = "modalidade_base", "posicao_base", "posicao_geral", "municipio"

        def chave(r, modcol=modcol, poscol=poscol, cgcol=cgcol, muncol=muncol, idx=idx):
            mod = r[idx[modcol]]
            pos = r[idx[poscol]]
            try:
                posv = int(pos) if mod not in ("FORA", "") and pos != "" else 10 ** 9
            except ValueError:
                posv = 10 ** 9
            return (pos_mun.get(r[idx[muncol]], 99), ORDEM_BLOCO.get(mod, 9), posv, int(r[idx[cgcol]]))

        novas = sorted(rows, key=chave)
        depois = Counter(tuple(r) for r in novas)
        assert antes == depois, p.name
        p.write_bytes(csv_bytes(header, novas))
        relatorio.append((p.name, len(novas), "reordenado AD→NEG→PcD" if "modalidade_ocupacao" in idx else "reordenado por modalidade_base AD→NEG→PcD"))
    # 2) classificacao_unificada_completa.json
    jp = EXPORT / "classificacao_unificada_completa.json"
    obj = json.loads(jp.read_text(encoding="utf-8"))
    cands = obj["candidatos"]
    pos_mun = {m: i for i, m in enumerate(MUNS)}
    cands_ord = sorted(cands, key=lambda c: (
        pos_mun[c["municipio"]], ORDEM_BLOCO[c["modalidade_ocupacao"]],
        c["posicao_modalidade"] if c["modalidade_ocupacao"] != "FORA" else 10 ** 9,
        c["posicao_geral"],
    ))
    assert len(cands_ord) == 2571 and {c["pedido"] for c in cands_ord} == {c["pedido"] for c in cands}
    obj["candidatos"] = cands_ord
    jp.write_bytes(json_crlf(obj))
    relatorio.append((jp.name, len(cands_ord), "reordenado AD→NEG→PcD (FORA ao final)"))
    return relatorio


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    base_doc = carregar_base()
    base = base_doc["candidatos"]
    base_by_ped = {c["pedido"]: c for c in base}
    assert len(base_by_ped) == len(base) == 2571
    QUOTAS = {}
    for m in MUNS:
        v = base_doc["resumo"]["municipios"][m]["vagas"]
        QUOTAS[m] = {"AMPLA": v["ampla"], "NEGRO": v["negro"], "PCD": v["pcd"]}
        assert sum(QUOTAS[m].values()) == v["total"]
    assert QUOTAS["FORTALEZA"] == {"AMPLA": 510, "NEGRO": 136, "PCD": 34}
    assert QUOTAS["JUAZEIRO DO NORTE"] == {"AMPLA": 107, "NEGRO": 28, "PCD": 7}
    assert QUOTAS["SOBRAL"] == {"AMPLA": 107, "NEGRO": 28, "PCD": 7}

    # PDFs oficiais (somente leitura) para validar o replay do Cenário 2
    pdfs = {p.name: p for p in LISTAS.iterdir() if p.suffix.lower() == ".pdf"}
    t1_path = next(p for n, p in pdfs.items() if n.startswith("T1"))
    t2_path = next(p for n, p in pdfs.items() if n.startswith("T2"))
    t1_of = parse_pdf_ato(t1_path)
    t2_of = parse_pdf_ato(t2_path)
    assert len(t1_of) == 494 and len(t2_of) == 248, (len(t1_of), len(t2_of))
    assert len({x["pedido"] for x in t1_of}) == 494 and len({x["pedido"] for x in t2_of}) == 248

    # Alocações
    aloc_c1_global = {m: construir_alocacao_c1(base, m, QUOTAS[m]) for m in MUNS}
    aloc_c2_global = {}
    ctx_c2 = {}
    for m in MUNS:
        aloc_c2_global[m], ctx_c2[m] = construir_alocacao_c2(base, m, QUOTAS[m], t1_of, t2_of)

    # Listas e indicadores
    cenarios_out = {}
    rows_idx = {"C1": {}, "C2": {}}
    ord_idx = {"C1": {}, "C2": {}}
    indicadores = {"C1": {}, "C2": {}}
    for cen in ("C1", "C2"):
        cenario_muns = {}
        inds = []
        for m in MUNS:
            if cen == "C1":
                rows, ords = construir_c1(base, m, QUOTAS[m], aloc_c1_global[m])
            else:
                rows, ords = construir_c2(base, m, QUOTAS[m], aloc_c2_global[m], ctx_c2[m])
            ord_idx[cen][m] = ords
            for r in rows:
                rows_idx[cen][(m, r["pedido"])] = r
            ind = montar_indicadores(cen, m, rows, QUOTAS[m])
            inds.append(ind)
            cenario_muns[m] = {
                "indicadores": ind,
                "lista": rows,
            }
        total_ind = somar_indicadores(cen, inds, {m: QUOTAS[m] for m in MUNS})
        cenarios_out[cen] = {
            "meta": CENARIOS[cen],
            "municipios": cenario_muns,
            "consolidado": total_ind,
        }
        indicadores[cen] = {**{m: cenario_muns[m]["indicadores"] for m in MUNS}, "TOTAL": total_ind}

    # Comparação
    comparacao = construir_comparacao(base, aloc_c1_global, aloc_c2_global, ord_idx["C1"], ord_idx["C2"], rows_idx["C1"], rows_idx["C2"])
    grupos_glob = resumo_grupos(comparacao)
    por_mun = {}
    for m in MUNS:
        sub = [r for r in comparacao if r["municipio"] == m]
        por_mun[m] = {"total": len(sub), "grupos": resumo_grupos(sub)}
    por_mun["TOTAL"] = {"total": len(comparacao), "grupos": grupos_glob}

    # preenchimento por modalidade (C1 x C2)
    preench = []
    for m in MUNS:
        for b in BLOCOS:
            i1, i2 = indicadores["C1"][m], indicadores["C2"][m]
            preench.append({
                "municipio": m, "modalidade": b, "vagas": QUOTAS[m][b],
                "ocupadas_c1": i1["ocupadas_antes_t3"][b], "previstas_c1": i1["previstas_t3"][b],
                "ocupadas_c2": i2["ocupadas_antes_t3"][b], "previstas_c2": i2["previstas_t3"][b],
                "delta_ocupadas": i2["ocupadas_antes_t3"][b] - i1["ocupadas_antes_t3"][b],
                "delta_previstas": i2["previstas_t3"][b] - i1["previstas_t3"][b],
            })

    meta = {
        "titulo": "Previsão da T3 — Comparação de cenários",
        "subtitulo": "Duas previsões independentes da T3 (terceira lista) para Fortaleza, Juazeiro do Norte e Sobral",
        "data_geracao": DATA_GERACAO,
        "aviso": (
            "A T3 é uma previsão não publicada oficialmente. T1 é ato de nomeação; T2 é ato de convocação para entrega de "
            "documentos (não é nomeação nem posse). A ausência em T1/T2 não prova desistência. O preenchimento projetado não "
            "representa ocupação efetiva ou definitiva."
        ),
        "ordem_exibicao": "AMPLA CONCORRÊNCIA (AD) → NEGROS (NEG) → PESSOAS COM DEFICIÊNCIA (PcD), com nota decrescente dentro de cada bloco; FORA (chamados excedentes) ao final. Ordem de apresentação, não critério de alocação.",
        "fontes": base_doc.get("fonte"),
        "municipios": [{"sigla": m, "nome": MUN_LABEL[m], "codigo": base_doc["resumo"]["municipios"][m]["codigo"], "vagas": QUOTAS[m]} for m in MUNS],
        "vagas_total_consolidado": {"AMPLA": 724, "NEGRO": 192, "PCD": 48, "TOTAL": 964},
        "cenarios": CENARIOS,
        "grupos_comparacao": [
            {"key": k, "label": label, "descricao": desc, "total": grupos_glob[k]} for k, label, desc in GRUPOS_COMPARACAO
        ],
        "nota_comparacao": (
            "A comparação apresenta diferenças objetivas entre as duas previsões e não classifica automaticamente nenhum "
            "candidato como prejudicado. A análise individual de cada caso está disponível nos detalhes e nas justificativas."
        ),
        "convencoes": {
            "situacao": "T1 = nomeado; T2 = convocado para documentação; T3 = previsto (não publicado); FORA = chamado excedente fora da alocação.",
            "modalidades": "AMPLA (AD), NEGRO (NEG), PCD (PcD), FORA.",
            "comparacao": "Quando o candidato não é previsto na T3 nem chamado ocupando vaga em um cenário, sua modalidade nesse cenário é FORA.",
        },
    }

    # ---------- js/t3_data.js ----------
    t3_dados = {
        "meta": meta,
        "colunas": {"lista": COLUNAS_LISTA, "comparacao": COLUNAS_COMPARACAO, "grupos_comparacao": [g[0] for g in GRUPOS_COMPARACAO]},
        "indicadores": indicadores,
        "cenarios": {
            cen: {
                "nome": CENARIOS[cen]["nome"],
                "subtitulo": CENARIOS[cen]["subtitulo"],
                "titulo": CENARIOS[cen]["titulo"],
                "municipios": {m: {"indicadores": cenarios_out[cen]["municipios"][m]["indicadores"], "lista": cenarios_out[cen]["municipios"][m]["lista"]} for m in MUNS},
                "consolidado": cenarios_out[cen]["consolidado"],
            } for cen in ("C1", "C2")
        },
        "comparacao": {
            "total": len(comparacao),
            "grupos": grupos_glob,
            "por_municipio": por_mun,
            "preenchimento_por_modalidade": preench,
            "lista": comparacao,
        },
    }
    js_txt = (
        "// Arquivo gerado por scripts/gerar_t3.py — não editar manualmente.\n"
        "// Previsão da T3 em dois cenários (C1 = aplicação correta do edital; C2 = método observado da SEAS).\n"
        "// Fontes: data/classificacao_unificada.json e PDFs oficiais em Listas/ (somente leitura).\n"
        "const T3_DADOS = " + json.dumps(t3_dados, ensure_ascii=False, separators=(",", ":")) + ";\n"
    )
    (JS / "t3_data.js").write_text(js_txt, encoding="utf-8", newline="\n")

    # ---------- Exportações T3 ----------
    EXPORT.mkdir(exist_ok=True)
    for cen in ("C1", "C2"):
        arquivo = CENARIOS[cen]["arquivo"]
        lista_all = []
        for m in MUNS:
            lista_all.extend(cenarios_out[cen]["municipios"][m]["lista"])
        # CSV
        rows_csv = [[csv_val(r[col], col) for col in COLUNAS_LISTA] for r in lista_all]
        (EXPORT / f"{arquivo}.csv").write_bytes(csv_bytes(COLUNAS_LISTA, rows_csv))
        # JSON
        export_obj = {
            "titulo": CENARIOS[cen]["titulo"],
            "cenario": cen,
            "cenario_nome": CENARIOS[cen]["nome"],
            "municipio": "TODOS",
            "filtros": {"municipio": "TODOS", "busca": "", "modalidade": "TODAS", "situacao": "TODAS"},
            "metodologia": CENARIOS[cen],
            "indicadores": indicadores[cen],
            "colunas": COLUNAS_LISTA,
            "total_registros": len(lista_all),
            "lista": lista_all,
        }
        (EXPORT / f"{arquivo}.json").write_bytes(json_crlf(export_obj))

    # Comparação CSV/JSON
    comp_csv = [[csv_val(r[col], col) for col in COLUNAS_COMPARACAO] for r in comparacao]
    (EXPORT / "t3_comparacao_cenarios.csv").write_bytes(csv_bytes(COLUNAS_COMPARACAO, comp_csv))
    comp_obj = {
        "titulo": "Previsão da T3 — Comparação individual entre cenários (C1 × C2)",
        "municipio": "TODOS",
        "filtros": {"municipio": "TODOS", "grupo": "todos", "busca": ""},
        "grupos": {k: {"label": label, "descricao": desc, "total": grupos_glob[k]} for k, label, desc in GRUPOS_COMPARACAO},
        "colunas": COLUNAS_COMPARACAO,
        "total_registros": len(comparacao),
        "preenchimento_por_modalidade": preench,
        "resumo_por_municipio": por_mun,
        "lista": comparacao,
    }
    (EXPORT / "t3_comparacao_cenarios.json").write_bytes(json_crlf(comp_obj))

    # Indicadores CSV
    hdr_ind = ["cenario", "municipio"]
    for base_name in ("vagas", "ocupadas_antes_t3", "restantes_t3", "previstas_t3", "total_final", "nao_preenchidas"):
        hdr_ind += [f"{base_name}_total", f"{base_name}_ampla", f"{base_name}_negro", f"{base_name}_pcd"]
    hdr_ind += ["chamados_t1", "chamados_t2", "chamados_total", "chamados_excedentes", "motivo_nao_preenchidas"]
    rows_ind = []
    for cen in ("C1", "C2"):
        for m in MUNS + ["TOTAL"]:
            i = indicadores[cen][m]
            row = [cen, m]
            for base_name in ("vagas", "ocupadas_antes_t3", "restantes_t3", "previstas_t3", "total_final", "nao_preenchidas"):
                d = i[base_name]
                row += [d["TOTAL"], d["AMPLA"], d["NEGRO"], d["PCD"]]
            row += [i["chamados_t1"], i["chamados_t2"], i["chamados_total"], i["chamados_excedentes"], i["motivo_nao_preenchidas"]]
            rows_ind.append(row)
    (EXPORT / "t3_indicadores_por_municipio.csv").write_bytes(csv_bytes(hdr_ind, rows_ind))

    # ---------- Reordenação das exportações existentes ----------
    if "--sem-reordenar" not in sys.argv:
        rel = reordenar_exportacoes_existentes()
    else:
        rel = []

    # ---------- Resumo no console ----------
    print("=== PREVISÃO DA T3 — resumo ===")
    for cen in ("C1", "C2"):
        print(f"\n[{cen}] {CENARIOS[cen]['nome']}")
        for m in MUNS:
            i = indicadores[cen][m]
            print(
                f"  {m:18s} vagas {i['vagas']['TOTAL']:3d} | ocupadas antes T3 {i['ocupadas_antes_t3']['TOTAL']:3d} "
                f"(AD {i['ocupadas_antes_t3']['AMPLA']:3d}/NEG {i['ocupadas_antes_t3']['NEGRO']:3d}/PcD {i['ocupadas_antes_t3']['PCD']:2d}) | "
                f"restantes {i['restantes_t3']['TOTAL']:3d} (AD {i['restantes_t3']['AMPLA']:3d}/NEG {i['restantes_t3']['NEGRO']:2d}/PcD {i['restantes_t3']['PCD']:2d}) | "
                f"previstas T3 {i['previstas_t3']['TOTAL']:3d} (AD {i['previstas_t3']['AMPLA']:3d}/NEG {i['previstas_t3']['NEGRO']:2d}/PcD {i['previstas_t3']['PCD']:2d}) | "
                f"chamados {i['chamados_total']} (excedentes {i['chamados_excedentes']})"
            )
        t = indicadores[cen]["TOTAL"]
        print(f"  TOTAL vagas {t['vagas']['TOTAL']} | ocupadas {t['ocupadas_antes_t3']['TOTAL']} | restantes {t['restantes_t3']['TOTAL']} | previstas {t['previstas_t3']['TOTAL']} | final {t['total_final']['TOTAL']} | chamados {t['chamados_total']} excedentes {t['chamados_excedentes']}")
    print("\n=== COMPARAÇÃO ===")
    for k, label, _ in GRUPOS_COMPARACAO:
        print(f"  {k:16s} {label:45s} total {grupos_glob[k]:3d} | " + " ".join(f"{m[:3]} {por_mun[m]['grupos'][k]}" for m in MUNS))
    if rel:
        print("\n=== EXPORTAÇÕES EXISTENTES REORDENADAS (somente ordem) ===")
        for nome, n, obs in rel:
            print(f"  {nome}: {n} linhas — {obs}")
    print("\nOK: js/t3_data.js e exportações T3 gerados.")
