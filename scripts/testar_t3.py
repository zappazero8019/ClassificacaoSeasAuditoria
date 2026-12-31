#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
Testes automatizados da fase "Previsão da T3 em dois cenários".

Uso (na raiz do projeto):
    py -X utf8 scripts/testar_t3.py

Cobre:
  - integridade das fontes (PDFs, base, projeto auxiliar, backups);
  - Cenário 1 (aplicação do edital, item 74) e Cenário 2 (método observado
    da SEAS), incluindo replay dos atos oficiais T1/T2 a partir dos PDFs;
  - indicadores por município/modalidade, cotas independentes (nunca 964
    como limite individual), ausência de duplicados e de repetição T1/T2 na T3;
  - ordem de exibição obrigatória AD -> NEG -> PcD -> FORA, com nota
    decrescente dentro de cada bloco;
  - comparação individual entre cenários;
  - exportações estáticas T3 (CSV/JSON) idênticas aos dados/ordem;
  - exportações existentes reordenadas (somente ordem, mesmos registros);
  - links, tooltips e sintaxe JS (node --check, se disponível).

Este script é somente leitura sobre os artefatos testados.
"""
from pathlib import Path
import collections
import csv
import hashlib
import io
import json
import re
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parent.parent
T3_DATA_JS = ROOT / "js" / "t3_data.js"
EXPORT = ROOT / "exportacoes"
BACKUP = ROOT / "backup_fase_t3_cenarios"
LISTAS = ROOT / "Listas"
BASE_PATH = ROOT / "data" / "classificacao_unificada.json"

MUNS = ["FORTALEZA", "JUAZEIRO DO NORTE", "SOBRAL"]
MUN_LABEL = {"FORTALEZA": "Fortaleza", "JUAZEIRO DO NORTE": "Juazeiro do Norte", "SOBRAL": "Sobral"}
BLOCOS = ["AMPLA", "NEGRO", "PCD"]
ORDEM_BLOCO = {"AMPLA": 1, "NEGRO": 2, "PCD": 3, "FORA": 4}
QUOTAS = {
    "FORTALEZA": {"AMPLA": 510, "NEGRO": 136, "PCD": 34},
    "JUAZEIRO DO NORTE": {"AMPLA": 107, "NEGRO": 28, "PCD": 7},
    "SOBRAL": {"AMPLA": 107, "NEGRO": 28, "PCD": 7},
}
TOTAL_CONSOLIDADO = {"AMPLA": 724, "NEGRO": 192, "PCD": 48, "TOTAL": 964}

# Números de referência da entrega (protegem contra regressões silenciosas).
REF_INDICADORES = {
    ("C1", "FORTALEZA"): {"ocup": (431, 83, 21), "rest": (79, 53, 13)},
    ("C1", "JUAZEIRO DO NORTE"): {"ocup": (107, 7, 6), "rest": (0, 21, 1)},
    ("C1", "SOBRAL"): {"ocup": (69, 13, 3), "rest": (38, 15, 4)},
    ("C2", "FORTALEZA"): {"ocup": (403, 107, 25), "rest": (107, 29, 9)},
    ("C2", "JUAZEIRO DO NORTE"): {"ocup": (98, 18, 6), "rest": (9, 10, 1)},
    ("C2", "SOBRAL"): {"ocup": (64, 17, 4), "rest": (43, 11, 3)},
}
REF_GRUPOS = {
    "todos": 320, "ambos": 174, "somente_c1": 50, "somente_c2": 48,
    "muda_modalidade": 146, "perde_reserva": 44, "ganha_reserva": 0,
    "difere_ordem": 174, "chamados_alt": 48,
}
REF_GRUPOS_POR_MUN = {
    "FORTALEZA": {"todos": 208, "ambos": 112, "somente_c1": 33, "somente_c2": 33,
                  "muda_modalidade": 96, "perde_reserva": 28, "ganha_reserva": 0,
                  "difere_ordem": 112, "chamados_alt": 30},
    "JUAZEIRO DO NORTE": {"todos": 44, "ambos": 11, "somente_c1": 11, "somente_c2": 9,
                          "muda_modalidade": 33, "perde_reserva": 11, "ganha_reserva": 0,
                          "difere_ordem": 11, "chamados_alt": 13},
    "SOBRAL": {"todos": 68, "ambos": 51, "somente_c1": 6, "somente_c2": 6,
               "muda_modalidade": 17, "perde_reserva": 5, "ganha_reserva": 0,
               "difere_ordem": 51, "chamados_alt": 5},
}
DESISTENTES_AUX = {
    ("FORTALEZA", "418"), ("FORTALEZA", "13219"), ("FORTALEZA", "1577"),
    ("FORTALEZA", "19466"), ("FORTALEZA", "20416"), ("FORTALEZA", "6640"),
    ("FORTALEZA", "16945"), ("SOBRAL", "4559"),
}


class Suite:
    def __init__(self):
        self.total = 0
        self.falhas = []

    def secao(self, titulo):
        print(f"\n== {titulo}")

    def ok(self, nome, cond, detalhe=""):
        self.total += 1
        if not cond:
            self.falhas.append((nome, detalhe))
            print(f"FAIL  {nome}" + (f"  [{detalhe}]" if detalhe else ""))
        else:
            print(f"PASS  {nome}" + (f"  ({detalhe})" if detalhe else ""))


# ---------------------------------------------------------------------------
# Utilitários
# ---------------------------------------------------------------------------

def carregar_t3():
    txt = T3_DATA_JS.read_text(encoding="utf-8")
    prefixo = "const T3_DADOS = "
    assert txt.startswith("//") and prefixo in txt, "formato de js/t3_data.js inesperado"
    corpo = txt.split(prefixo, 1)[1].rsplit(";", 1)[0].strip()
    return json.loads(corpo)


def csv_val(v, col):
    if v is None:
        return ""
    if isinstance(v, bool):
        return "SIM" if v else "NAO"
    if col == "nota":
        return f"{float(v):.1f}"
    return str(v)


def csv_esperado(header, rows):
    buf = io.StringIO(newline="")
    w = csv.writer(buf, delimiter=";", quotechar='"', quoting=csv.QUOTE_MINIMAL, lineterminator="\r\n")
    w.writerow(header)
    for r in rows:
        w.writerow(r)
    return b"\xef\xbb\xbf" + buf.getvalue().encode("utf-8")


def ler_csv(raw, nome=""):
    """Valida BOM/CRLF e devolve (header, linhas)."""
    assert raw[:3] == b"\xef\xbb\xbf", f"{nome}: sem BOM UTF-8"
    assert raw.count(b"\r\n") == raw.count(b"\n") == raw.count(b"\r"), f"{nome}: quebras de linha fora do padrão CRLF"
    texto = raw[3:].decode("utf-8")
    recs = list(csv.reader(io.StringIO(texto, newline=""), delimiter=";"))
    return recs[0], [r for r in recs[1:] if r]


def json_crlf(obj):
    return (json.dumps(obj, ensure_ascii=False, indent=1) + "\n").replace("\n", "\r\n").encode("utf-8")


def chave_ordenacao_export(row, idx, modcol, poscol, cgcol, muncol="municipio"):
    pos_mun = {m: i for i, m in enumerate(MUNS)}
    mod = row[idx[modcol]]
    pos = row[idx[poscol]]
    try:
        posv = int(pos) if mod not in ("FORA", "") and pos != "" else 10 ** 9
    except ValueError:
        posv = 10 ** 9
    return (pos_mun.get(row[idx[muncol]], 99), ORDEM_BLOCO.get(mod, 9), posv, int(row[idx[cgcol]]))


def chave_ordenacao_candidato(c):
    pos_mun = {m: i for i, m in enumerate(MUNS)}
    return (
        pos_mun[c["municipio"]], ORDEM_BLOCO[c["modalidade_ocupacao"]],
        c["posicao_modalidade"] if c["modalidade_ocupacao"] != "FORA" else 10 ** 9,
        c["posicao_geral"],
    )


LINE_ATO = re.compile("^(\\d+)\\s+(.+?)\\s+(\\d+)\\s*[\\u00ba\\u00b0o]\\s*Class\\s+(AMPLA|NEGRO|PCD)\\s*$")
CARGO_ATO = re.compile(r"Cargo:\s*SOCIOEDUCADOR\s*/\s*(.+?)\s*$")


def parse_pdf_ato(path):
    import pdfplumber

    with pdfplumber.open(path) as pdf:
        texto = "\n".join((pg.extract_text() or "") for pg in pdf.pages)
    mun = None
    out = []
    for linha in texto.splitlines():
        m = CARGO_ATO.search(linha)
        if m:
            mun = m.group(1).strip()
            continue
        m = LINE_ATO.match(linha.strip())
        if m and mun:
            out.append({"municipio": mun, "pedido": m.group(1), "nome_pdf": m.group(2).strip(),
                        "classe": int(m.group(3)), "bloco": m.group(4)})
    return out


# ---------------------------------------------------------------------------
# 1. Fontes e preservação
# ---------------------------------------------------------------------------

def testar_fontes(s, base_doc, base):
    s.secao("1. Fontes, limites e preservação")
    s.ok("Base com 2.571 candidatos", len(base) == 2571, str(len(base)))
    s.ok("Pedidos únicos na base", len({c["pedido"] for c in base}) == 2571)
    por_mun = collections.Counter(c["municipio"] for c in base)
    s.ok("Habilitados por município (1865/362/344)",
         [por_mun[m] for m in MUNS] == [1865, 362, 344], str([por_mun[m] for m in MUNS]))
    s.ok("Cotas independentes por município (510/136/34, 107/28/7, 107/28/7)",
         QUOTAS == {"FORTALEZA": {"AMPLA": 510, "NEGRO": 136, "PCD": 34},
                    "JUAZEIRO DO NORTE": {"AMPLA": 107, "NEGRO": 28, "PCD": 7},
                    "SOBRAL": {"AMPLA": 107, "NEGRO": 28, "PCD": 7}})
    s.ok("Soma consolidada 964 (724/192/48) sem uso como limite individual",
         sum(QUOTAS[m][b] for m in MUNS for b in BLOCOS) == 964
         and all(sum(QUOTAS[m].values()) in (680, 142) for m in MUNS))
    # Base oficial de vagas
    vagas_base = base_doc["resumo"]["municipios"]
    s.ok("Base oficial: vagas por município conferem com as cotas do teste",
         all(vagas_base[m]["vagas"]["ampla"] == QUOTAS[m]["AMPLA"]
             and vagas_base[m]["vagas"]["negro"] == QUOTAS[m]["NEGRO"]
             and vagas_base[m]["vagas"]["pcd"] == QUOTAS[m]["PCD"] for m in MUNS))

    # Hashes dos PDFs
    hashes_pdf = {}
    for line in (BACKUP / "hash_pdfs_antes.txt").read_text(encoding="utf-8-sig").splitlines():
        m = re.match(r"^(.*?\.pdf)\s+([0-9A-Fa-f]{64})\s*$", line.strip())
        if m:
            hashes_pdf[m.group(1).strip()] = m.group(2).upper()
    pdfs_atuais = sorted(p.name for p in LISTAS.iterdir() if p.suffix.lower() == ".pdf")
    s.ok("PDFs oficiais: 4 arquivos e hashes SHA-256 iguais ao backup",
         len(hashes_pdf) == 4 and sorted(hashes_pdf) == pdfs_atuais
         and all(hashlib.sha256((LISTAS / n).read_bytes()).hexdigest().upper() == h for n, h in hashes_pdf.items()),
         f"{len(hashes_pdf)} PDFs")

    # Hashes do projeto auxiliar
    aux_ok = aux_total = 0
    for line in (BACKUP / "hash_auxiliar_antes.txt").read_text(encoding="utf-8-sig").splitlines():
        if not line.strip():
            continue
        h, path = line.split("  ", 1)
        p = Path(path)
        aux_total += 1
        if p.exists() and hashlib.sha256(p.read_bytes()).hexdigest().upper() == h.strip().upper():
            aux_ok += 1
    s.ok("Projeto auxiliar intacto (37 hashes conferidos)", aux_total == 37 and aux_ok == aux_total, f"{aux_ok}/{aux_total}")

    # Arquivos protegidos idênticos ao backup
    for rel in ["data/classificacao_unificada.json", "data/candidatos.json", "js/data.js",
                "exportacoes/resumo_vagas.csv", "exportacoes/resumo_auditoria.json"]:
        s.ok(f"Intacto vs backup: {rel}", (ROOT / rel).read_bytes() == (BACKUP / rel).read_bytes())

    # Backups anteriores preservados (existência)
    for nome in ["backup_fase_tooltips", "backup_fase_limites_municipais", "backup_fase_classificacao_item74"]:
        s.ok(f"Backup anterior preservado: {nome}", (ROOT / nome).is_dir())


# ---------------------------------------------------------------------------
# 2. Cenários C1 e C2 (listas por município)
# ---------------------------------------------------------------------------

def testar_cenarios(s, T3, base, base_by_ped, oficiais):
    of_t1 = {r["pedido"] for r in oficiais["T1"]}
    of_t2 = {r["pedido"] for r in oficiais["T2"]}
    of_todos = of_t1 | of_t2

    for cen in ("C1", "C2"):
        s.secao(f"2. Cenário {cen} — listas, cotas, T3, ordem e indicadores")
        rows_all = []
        for m in MUNS:
            q = QUOTAS[m]
            cut = q["AMPLA"]
            L = T3["cenarios"][cen]["municipios"][m]["lista"]
            ind = T3["indicadores"][cen][m]
            s.ok(f"{cen} {m}: indicador do cenário = indicador global", ind == T3["cenarios"][cen]["municipios"][m]["indicadores"])
            s.ok(f"{cen} {m}: vagas do indicador = cotas do município (nunca 964)",
                 ind["vagas"] == {**q, "TOTAL": sum(q.values())} and ind["vagas"]["TOTAL"] != 964 or m == "FORTALEZA" and ind["vagas"]["TOTAL"] == 680,
                 str(ind["vagas"]))
            s.ok(f"{cen} {m}: todas as linhas são do próprio município e cenário",
                 all(r["municipio"] == m and r["cenario"] == cen for r in L))
            pedidos = [r["pedido"] for r in L]
            s.ok(f"{cen} {m}: sem pedidos duplicados", len(pedidos) == len(set(pedidos)), f"{len(pedidos)} linhas")
            s.ok(f"{cen} {m}: sem CG duplicada", len({r["posicao_geral"] for r in L}) == len(L))
            s.ok(f"{cen} {m}: identidade (nome, CG, nota, inscrição, flags) confere com a base oficial",
                 all(r["nome"] == base_by_ped[r["pedido"]]["nome"]
                     and r["posicao_geral"] == base_by_ped[r["pedido"]]["posicao_geral"]
                     and abs(r["nota"] - base_by_ped[r["pedido"]]["nota"]) < 1e-9
                     and r["segmento_inscricao"] == base_by_ped[r["pedido"]]["segmento_inscricao"]
                     and r["e_negro"] == bool(base_by_ped[r["pedido"]]["e_negro"])
                     and r["e_pcd"] == bool(base_by_ped[r["pedido"]]["e_pcd"])
                     and r["concorrencia_dupla"] == bool(base_by_ped[r["pedido"]]["concorrencia_dupla"])
                     for r in L))

            # ---- Ordem de exibição: AD -> NEG -> PcD -> FORA; posição crescente; nota decrescente
            blocos_seq = [r["modalidade_ocupacao"] for r in L]
            s.ok(f"{cen} {m}: blocos na ordem AD → NEG → PcD → FORA",
                 all(b in ORDEM_BLOCO for b in blocos_seq)
                 and all(ORDEM_BLOCO[a] <= ORDEM_BLOCO[b] for a, b in zip(blocos_seq, blocos_seq[1:])),
                 " → ".join(dict.fromkeys(blocos_seq)))
            idx_ad = [i for i, b in enumerate(blocos_seq) if b == "AMPLA"]
            idx_neg = [i for i, b in enumerate(blocos_seq) if b == "NEGRO"]
            idx_pcd = [i for i, b in enumerate(blocos_seq) if b == "PCD"]
            idx_fora = [i for i, b in enumerate(blocos_seq) if b == "FORA"]
            s.ok(f"{cen} {m}: nenhum NEG antes do último AD / nenhum PcD antes do último NEG / FORA ao final",
                 (not idx_neg or idx_ad[-1] < idx_neg[0])
                 and (not idx_pcd or not idx_neg or idx_neg[-1] < idx_pcd[0])
                 and (not idx_fora or not idx_pcd or idx_pcd[-1] < idx_fora[0])
                 and (not idx_fora or idx_fora == list(range(idx_fora[0], len(L)))),
                 f"AD={len(idx_ad)} NEG={len(idx_neg)} PcD={len(idx_pcd)} FORA={len(idx_fora)}")
            s.ok(f"{cen} {m}: ordem_exibicao = 1..N", [r["ordem_exibicao"] for r in L] == list(range(1, len(L) + 1)), str(len(L)))

            for b in BLOCOS:
                linhas_b = [r for r in L if r["modalidade_ocupacao"] == b]
                pos = [r["posicao_modalidade"] for r in linhas_b]
                s.ok(f"{cen} {m} {b}: posições 1..{q[b]} sem lacunas/duplicatas",
                     len(linhas_b) == q[b] and sorted(pos) == list(range(1, q[b] + 1)) and pos == sorted(pos),
                     f"{len(linhas_b)} linhas")
                s.ok(f"{cen} {m} {b}: ordem_bloco = posição e total_modalidade = cota",
                     all(r["ordem_bloco"] == r["posicao_modalidade"] and r["total_modalidade"] == q[b] for r in linhas_b))
                notas = [r["nota"] for r in linhas_b]
                s.ok(f"{cen} {m} {b}: nota não crescente dentro do bloco",
                     all(a >= b2 - 1e-9 for a, b2 in zip(notas, notas[1:])), f"{notas[0]:.1f} → {notas[-1]:.1f}")
                s.ok(f"{cen} {m} {b}: empates de nota desempatados por CG crescente",
                     all(not (abs(a["nota"] - b2["nota"]) < 1e-9 and a["posicao_geral"] > b2["posicao_geral"])
                         for a, b2 in zip(linhas_b, linhas_b[1:])))

            # ---- T1/T2/T3/FORA
            t1 = [r for r in L if r["situacao"] == "T1"]
            t2 = [r for r in L if r["situacao"] == "T2"]
            t3 = [r for r in L if r["situacao"] == "T3"]
            # FORA é modalidade de ocupação (bloco ao final): no C1 de Juazeiro são os 2 chamados
            # excedentes, que preservam a situação oficial T2; no C2 não há FORA.
            fora = [r for r in L if r["modalidade_ocupacao"] == "FORA"]
            sit_esperada = {"T1": "T1", "T2": "T2", "T3": "T3", "FORA": "FORA"}
            s.ok(f"{cen} {m}: situação coerente com flags (foi_t1/foi_t2/previsto_t3)",
                 all(r["foi_t1"] == (r["situacao"] == "T1") and r["foi_t2"] == (r["situacao"] == "T2")
                     and r["previsto_t3"] == (r["situacao"] == "T3") for r in L)
                 and all(r["situacao"] in sit_esperada for r in L))
            s.ok(f"{cen} {m}: T1 da lista = T1 oficial do município ({len(t1)})",
                 {r["pedido"] for r in t1} == {p for p in of_t1 if base_by_ped[p]["municipio"] == m})
            s.ok(f"{cen} {m}: T2 da lista = T2 oficial do município ({len(t2)})",
                 {r["pedido"] for r in t2} == {p for p in of_t2 if base_by_ped[p]["municipio"] == m})
            s.ok(f"{cen} {m}: T1 e T2 não se repetem na T3",
                 not ({r["pedido"] for r in t3} & of_todos) and not ({r["pedido"] for r in t1} & {r["pedido"] for r in t2}))
            s.ok(f"{cen} {m}: T3 tem ordem_t3 1..{len(t3)} e ordem por bloco 1..n",
                 [r["ordem_t3"] for r in t3] == list(range(1, len(t3) + 1))
                 and all(r["ordem_t3"] is None and r["ordem_t3_modalidade"] is None
                         for r in L if r["situacao"] != "T3")
                 and all([x["ordem_t3_modalidade"] for x in t3 if x["modalidade_ocupacao"] == b] == list(range(1, 1 + sum(1 for x in t3 if x["modalidade_ocupacao"] == b)))
                         for b in BLOCOS))
            s.ok(f"{cen} {m}: T3 não consta em T1/T2 oficiais e tem justificativa/regra/detalhe preenchidos",
                 all(r["pedido"] not in of_todos and r["regra_aplicada"] and r["justificativa"] and r["detalhe_posicao"]
                     and r["situacao_detalhe"] and not re.search(r"undefined|null", r["justificativa"] + r["detalhe_posicao"])
                     for r in t3))
            if cen == "C1":
                s.ok(f"C1 {m}: FORA só existe como chamado excedente em Juazeiro (2) ou inexiste",
                     (not fora) if m != "JUAZEIRO DO NORTE" else
                     ({r["pedido"] for r in fora} == {"10178", "26382"} and all(r["modalidade_ocupacao"] == "FORA" and r["posicao_modalidade"] is None and r["situacao"] == "T2" and r["foi_t2"] for r in fora)
                      and [r["pedido"] for r in L[-2:]] == ["10178", "26382"]),
                     str([r["pedido"] for r in fora]))
            else:
                s.ok(f"C2 {m}: sem FORA e lista com exatamente as {sum(q.values())} vagas", not fora and len(L) == sum(q.values()), str(len(L)))

            # ---- Indicadores x listas
            def conta(pred):
                c = collections.Counter(r["modalidade_ocupacao"] for r in L if pred(r))
                return {b: c.get(b, 0) for b in BLOCOS}
            ocup = conta(lambda r: r["situacao"] in ("T1", "T2"))
            prev = conta(lambda r: r["situacao"] == "T3")
            rest = {b: q[b] - ocup[b] for b in BLOCOS}
            final = {b: ocup[b] + prev[b] for b in BLOCOS}
            nao = {b: q[b] - final[b] for b in BLOCOS}
            for chave, esp in [("ocupadas_antes_t3", ocup), ("previstas_t3", prev), ("restantes_t3", rest),
                               ("total_final", final), ("nao_preenchidas", nao)]:
                s.ok(f"{cen} {m}: indicador {chave} = contagem da lista",
                     all(ind[chave][b] == esp[b] for b in BLOCOS) and ind[chave]["TOTAL"] == sum(esp.values()),
                     f"{ind[chave]['TOTAL']} ({ind[chave]['AMPLA']}/{ind[chave]['NEGRO']}/{ind[chave]['PCD']})")
            s.ok(f"{cen} {m}: restantes = previstas na T3 e total final = vagas (não preenchidas = 0)",
                 rest == prev and ind["restantes_t3"]["TOTAL"] == ind["previstas_t3"]["TOTAL"] == len(t3)
                 and all(final[b] == q[b] for b in BLOCOS) and all(nao[b] == 0 for b in BLOCOS)
                 and ind["nao_preenchidas"]["TOTAL"] == 0 and "Todas as vagas" in ind["motivo_nao_preenchidas"])
            s.ok(f"{cen} {m}: contagens de chamados e do total da lista conferem",
                 ind["chamados_t1"] == len(t1) and ind["chamados_t2"] == len(t2)
                 and ind["chamados_total"] == len(t1) + len(t2)
                 and ind["chamados_ocupando_vagas"] == ind["chamados_total"] - len(fora)
                 and ind["chamados_excedentes"] == len(fora) and ind["lista_total"] == len(L))
            ref = REF_INDICADORES[(cen, m)]
            s.ok(f"{cen} {m}: números de referência (ocupadas {ref['ocup']} / restantes {ref['rest']})",
                 tuple(ind["ocupadas_antes_t3"][b] for b in BLOCOS) == ref["ocup"]
                 and tuple(ind["restantes_t3"][b] for b in BLOCOS) == ref["rest"])
            s.ok(f"{cen} {m}: motivo por modalidade registrado para as 3 modalidades",
                 all(b in ind["motivo_por_modalidade"] and "Preenchida" in ind["motivo_por_modalidade"][b] for b in BLOCOS))

            if cen == "C1":
                # Item 74: nenhum negro/PcD dentro do corte em bloco reservado; todos em AMPLA
                neg_cut = [r for r in L if r["e_negro"] and r["posicao_geral"] <= cut and r["modalidade_ocupacao"] != "FORA"]
                pcd_cut = [r for r in L if r["e_pcd"] and r["posicao_geral"] <= cut and r["modalidade_ocupacao"] != "FORA"]
                s.ok(f"C1 {m}: item 74 — todos os negros dentro do corte ({len(neg_cut)}) ocupam AMPLA",
                     len(neg_cut) > 0 and all(r["modalidade_ocupacao"] == "AMPLA" and r["posicao_modalidade"] == r["posicao_geral"] for r in neg_cut),
                     f"{len(neg_cut)} candidatos")
                s.ok(f"C1 {m}: item 74 — nenhum NEGRO/PcD com CG dentro do corte da ampla",
                     all(r["modalidade_ocupacao"] == "AMPLA" for r in neg_cut + pcd_cut) and len(pcd_cut) > 0,
                     f"PcD dentro do corte: {len(pcd_cut)}")
                dentro = {c["pedido"] for c in base if c["municipio"] == m and c["dentro_vagas"]}
                t3_base = {c["pedido"] for c in base if c["municipio"] == m and c["dentro_vagas"] and c["nao_contemplado"]}
                cham_aloc = {c["pedido"] for c in base if c["municipio"] == m and c["dentro_vagas"] and (c["foi_t1"] or c["foi_t2"])}
                s.ok(f"C1 {m}: lista = candidatos dentro das vagas do município + excedentes chamados",
                     {r["pedido"] for r in L} == dentro | {r["pedido"] for r in fora})
                s.ok(f"C1 {m}: T3 = dentro das vagas e não contemplado em T1/T2 (inclui os marcados só no auxiliar)",
                     {r["pedido"] for r in t3} == t3_base
                     and {r["pedido"] for r in L if r["situacao"] in ("T1", "T2")} == cham_aloc | ({r["pedido"] for r in fora}))
                s.ok(f"C1 {m}: chamados dentro das vagas preservam modalidade/posição da base",
                     all(r["modalidade_ocupacao"] == base_by_ped[r["pedido"]]["modalidade_ocupacao"]
                         and r["posicao_modalidade"] == base_by_ped[r["pedido"]]["posicao_modalidade"]
                         for r in L if r["situacao"] in ("T1", "T2") and r["modalidade_ocupacao"] != "FORA"))
                s.ok(f"C1 {m}: desistentes marcados só no auxiliar permanecem como T3",
                     all((m, p) in {(r["municipio"], r["pedido"]) for r in t3} for (mm, p) in DESISTENTES_AUX if mm == m))
            else:
                # Método observado: NÃO aplica o item 74
                neg_cut_neg = [r for r in L if r["e_negro"] and r["posicao_geral"] <= cut and r["modalidade_ocupacao"] == "NEGRO"]
                pcd_cut_pcd = [r for r in L if r["e_pcd"] and r["posicao_geral"] <= cut and r["modalidade_ocupacao"] == "PCD"]
                esperado_neg = {"FORTALEZA": 26, "JUAZEIRO DO NORTE": 11, "SOBRAL": 4}[m]
                esperado_pcd = {"FORTALEZA": 2, "JUAZEIRO DO NORTE": 0, "SOBRAL": 1}[m]
                s.ok(f"C2 {m}: método observado mantém negros dentro do corte no bloco NEGRO ({len(neg_cut_neg)} = Grupo A)",
                     len(neg_cut_neg) == esperado_neg,
                     f"{len(neg_cut_neg)} (esperado {esperado_neg})")
                s.ok(f"C2 {m}: método observado mantém PcD dentro do corte no bloco PCD ({len(pcd_cut_pcd)} = Grupo B)",
                     len(pcd_cut_pcd) == esperado_pcd,
                     f"{len(pcd_cut_pcd)} (esperado {esperado_pcd})")
                s.ok(f"C2 {m}: T3 em bloco reservado só tem elegível fora do corte (negro/PcD)",
                     all((r["e_negro"] if r["modalidade_ocupacao"] == "NEGRO" else r["e_pcd"]) and r["posicao_geral"] > cut
                         for r in t3 if r["modalidade_ocupacao"] in ("NEGRO", "PCD")))
                # T1/T2 seguem o bloco oficial e ocupam as primeiras posições (1..k) do bloco
                for b in BLOCOS:
                    linhas_b = [r for r in L if r["modalidade_ocupacao"] == b]
                    ch_b = [r for r in linhas_b if r["situacao"] in ("T1", "T2")]
                    t3_b = [r for r in linhas_b if r["situacao"] == "T3"]
                    s.ok(f"C2 {m} {b}: T1/T2 no bloco oficial e nas posições 1..{len(ch_b)}; T3 continua em {len(ch_b) + 1}..{q[b]}",
                         all(r["bloco_oficial"] == b for r in ch_b)
                         and [r["posicao_modalidade"] for r in ch_b] == list(range(1, len(ch_b) + 1))
                         and [r["posicao_modalidade"] for r in t3_b] == list(range(len(ch_b) + 1, q[b] + 1)),
                         f"chamados {len(ch_b)} + T3 {len(t3_b)}")
                    s.ok(f"C2 {m} {b}: posições seguem a fila por CG (CG estritamente crescente no bloco)",
                         all(a["posicao_geral"] < b2["posicao_geral"] for a, b2 in zip(linhas_b, linhas_b[1:])))
                s.ok(f"C2 {m}: nenhum dos 8 ausentes dos atos oficiais aparece na lista (omissão reproduzida)",
                     all(r["pedido"] not in {p for mm, p in DESISTENTES_AUX if mm == m} for r in L))
                s.ok(f"C2 {m}: justificativa dos chamados em bloco reservado dentro do corte registra que o item 74 NÃO foi aplicado",
                     all("NÃO aplica o item 74" in r["justificativa"]
                         for r in L if r["situacao"] in ("T1", "T2") and r["modalidade_ocupacao"] == "NEGRO"
                         and r["e_negro"] and r["posicao_geral"] <= cut)
                     and all("NÃO aplica o item 74" in r["justificativa"]
                             for r in L if r["situacao"] in ("T1", "T2") and r["modalidade_ocupacao"] == "PCD"
                             and r["e_pcd"] and r["posicao_geral"] <= cut))
            rows_all.extend(L)

        s.ok(f"{cen}: total de linhas (C1 966 / C2 964)", len(rows_all) == (966 if cen == "C1" else 964), f"{len(rows_all)} linhas")
        tot = T3["indicadores"][cen]["TOTAL"]
        s.ok(f"{cen} TOTAL consolidado = soma dos 3 municípios (964 vagas; 0 não preenchidas)",
             tot["vagas"] == TOTAL_CONSOLIDADO and tot["total_final"] == TOTAL_CONSOLIDADO
             and tot["nao_preenchidas"]["TOTAL"] == 0
             and all(tot[k] == {b: sum(T3["indicadores"][cen][m][k][b] for m in MUNS) for b in BLOCOS + ["TOTAL"]}
                     for k in ["vagas", "ocupadas_antes_t3", "restantes_t3", "previstas_t3", "total_final", "nao_preenchidas"])
             and tot["chamados_total"] == 742 and tot["chamados_excedentes"] == (2 if cen == "C1" else 0),
             f"ocupadas {tot['ocupadas_antes_t3']['TOTAL']} + previstas {tot['previstas_t3']['TOTAL']} = {tot['total_final']['TOTAL']}")
        s.ok(f"{cen}: consolidado registra que 964 é soma das 3 cidades, não limite individual",
             "não é limite individual" in tot["municipio"])

    # Casos de referência documentados
    s.secao("2b. Casos de referência (item 74, dual, excedentes, método observado)")
    c1f = {r["pedido"]: r for r in T3["cenarios"]["C1"]["municipios"]["FORTALEZA"]["lista"]}
    c2f = {r["pedido"]: r for r in T3["cenarios"]["C2"]["municipios"]["FORTALEZA"]["lista"]}
    r8939 = c1f["8939"]
    s.ok("C1 Fortaleza 8939 (T1 oficial NEGRO classe 37, CG 293 ≤ 510): ocupa AMPLA 293/510 pelo item 74",
         r8939["situacao"] == "T1" and r8939["modalidade_ocupacao"] == "AMPLA" and r8939["posicao_modalidade"] == 293
         and r8939["bloco_oficial"] == "NEGRO" and r8939["classe_no_bloco_oficial"] == 37 and "item 74" in r8939["regra_aplicada"],
         r8939["regra_aplicada"])
    s.ok("C2 Fortaleza 8939: método observado mantém NEGRO (não aplica item 74) e preserva T1",
         c2f["8939"]["situacao"] == "T1" and c2f["8939"]["modalidade_ocupacao"] == "NEGRO"
         and c2f["8939"]["bloco_oficial"] == "NEGRO")
    r418 = c1f["418"]
    s.ok("C1 Fortaleza 418 (desistente só no auxiliar): incluído como T3, AMPLA 189/510, ordem T3 nº 1",
         r418["situacao"] == "T3" and r418["modalidade_ocupacao"] == "AMPLA" and r418["posicao_modalidade"] == 189
         and r418["ordem_t3"] == 1 and "desistente" in (r418["observacao_auxiliar"] or "").lower())
    s.ok("C2 Fortaleza 418: ausente (omissão reproduzida)", "418" not in c2f)
    t3a_c2 = [r for r in c2f.values() if r["situacao"] == "T3" and r["modalidade_ocupacao"] == "AMPLA"]
    t3a_c2.sort(key=lambda r: r["ordem_t3"])
    s.ok("C2 Fortaleza T3 AMPLA: primeiro 8925 e último 13343 (510/510, ordem T3 nº 107)",
         t3a_c2[0]["pedido"] == "8925" and t3a_c2[-1]["pedido"] == "13343" and t3a_c2[-1]["posicao_modalidade"] == 510
         and t3a_c2[-1]["ordem_t3"] == 107 and len(t3a_c2) == 107,
         f"{t3a_c2[0]['pedido']} .. {t3a_c2[-1]['pedido']}")
    d11379 = c1f["11379"]
    s.ok("C1 Fortaleza 11379 (dual PcD + Negro): T3 em PCD (hipótese Ampla → Negro → PcD)",
         d11379["situacao"] == "T3" and d11379["modalidade_ocupacao"] == "PCD" and d11379["concorrencia_dupla"])
    s.ok("C2 Fortaleza 11379 (dual): T3 em PCD 32/34",
         c2f["11379"]["situacao"] == "T3" and c2f["11379"]["modalidade_ocupacao"] == "PCD"
         and c2f["11379"]["posicao_modalidade"] == 32 and "dual" in c2f["11379"]["justificativa"].lower())
    s.ok("C1 Fortaleza 145 T3 (79 AD + 53 NEG + 13 PcD) e C2 Fortaleza 145 T3 (107 AD + 29 NEG + 9 PcD)",
         tuple(T3["indicadores"]["C1"]["FORTALEZA"]["previstas_t3"][b] for b in BLOCOS) == (79, 53, 13)
         and tuple(T3["indicadores"]["C2"]["FORTALEZA"]["previstas_t3"][b] for b in BLOCOS) == (107, 29, 9))

    # Replay dos PDFs oficiais no Cenário 2
    s.secao("2c. Replay dos atos oficiais T1/T2 (PDFs) no Cenário 2")
    for ato in ("T1", "T2"):
        rows = oficiais[ato]
        s.ok(f"PDF {ato}: {len(rows)} registros (esperado {494 if ato == 'T1' else 248})",
             len(rows) == (494 if ato == "T1" else 248) and len({r["pedido"] for r in rows}) == len(rows))
        faltas, erros = [], []
        for r in rows:
            m = r["municipio"]
            achado = next((x for x in T3["cenarios"]["C2"]["municipios"][m]["lista"] if x["pedido"] == r["pedido"]), None) if m in MUNS else None
            if achado is None:
                faltas.append((m, r["pedido"]))
                continue
            if not (achado["situacao"] == ato and achado["modalidade_ocupacao"] == r["bloco"]
                    and achado["bloco_oficial"] == r["bloco"] and achado["classe_no_bloco_oficial"] == r["classe"]):
                erros.append((m, r["pedido"], r["bloco"], r["classe"], achado["situacao"], achado["modalidade_ocupacao"]))
        s.ok(f"Cenário 2 reproduz exatamente o PDF {ato} (município, pedido, bloco e classe oficial; sem faltas nem divergências)",
             not faltas and not erros, f"faltas={faltas[:3]} erros={erros[:3]}")
    # ordem oficial dentro de cada bloco: T1 depois T2, classes crescentes
    for m in MUNS:
        L2 = T3["cenarios"]["C2"]["municipios"][m]["lista"]
        for b in BLOCOS:
            bl = [r for r in L2 if r["modalidade_ocupacao"] == b and r["situacao"] in ("T1", "T2")]
            s.ok(f"C2 {m} {b}: chamados oficiais em ordem (T1 antes de T2; classes oficiais crescentes e sem repetição)",
                 all(a["situacao"] <= b2["situacao"] for a, b2 in zip(bl, bl[1:]))
                 and [r["classe_no_bloco_oficial"] for r in bl] == sorted(r["classe_no_bloco_oficial"] for r in bl)
                 and len({r["classe_no_bloco_oficial"] for r in bl}) == len(bl),
                 f"{len(bl)} chamados")
    # base x PDFs: T1/T2 oficiais da base = PDFs
    base_t1 = {(c["municipio"], c["pedido"], c["bloco_oficial"], c["classe_no_bloco_oficial"]) for c in base if c["foi_t1"]}
    base_t2 = {(c["municipio"], c["pedido"], c["bloco_oficial"], c["classe_no_bloco_oficial"]) for c in base if c["foi_t2"]}
    pdf_t1 = {(r["municipio"], r["pedido"], r["bloco"], r["classe"]) for r in oficiais["T1"]}
    pdf_t2 = {(r["municipio"], r["pedido"], r["bloco"], r["classe"]) for r in oficiais["T2"]}
    s.ok("Base x PDFs: T1 oficial idêntico (494)", base_t1 == pdf_t1, f"{len(base_t1)} x {len(pdf_t1)}")
    s.ok("Base x PDFs: T2 oficial idêntico (248)", base_t2 == pdf_t2, f"{len(base_t2)} x {len(pdf_t2)}")


# ---------------------------------------------------------------------------
# 3. Comparação individual
# ---------------------------------------------------------------------------

def testar_comparacao(s, T3, base, base_by_ped):
    s.secao("3. Comparação individual entre cenários")
    comp = T3["comparacao"]
    L = comp["lista"]
    s.ok("Comparação: 320 candidatos, sem duplicar (município, pedido)",
         comp["total"] == len(L) == 320 and len({(r["municipio"], r["pedido"]) for r in L}) == 320, str(len(L)))
    s.ok("Grupos globais de referência (320/174/50/48/146/44/0/174/48)", comp["grupos"] == REF_GRUPOS, str(comp["grupos"]))
    meta_g = {g["key"]: g["total"] for g in T3["meta"]["grupos_comparacao"]}
    s.ok("meta.grupos_comparacao confere com comp.grupos", meta_g == comp["grupos"])
    s.ok("Contagens por município (Fortaleza 208, Juazeiro 44, Sobral 68)",
         comp["por_municipio"]["TOTAL"]["total"] == 320
         and all(comp["por_municipio"][m]["total"] == REF_GRUPOS_POR_MUN[m]["todos"] for m in MUNS)
         and all(comp["por_municipio"][m]["grupos"] == REF_GRUPOS_POR_MUN[m] for m in MUNS)
         and comp["por_municipio"]["TOTAL"]["grupos"] == REF_GRUPOS)

    # Universo esperado, recalculado a partir das listas dos cenários
    l1 = {(m, r["pedido"]): r for m in MUNS for r in T3["cenarios"]["C1"]["municipios"][m]["lista"]}
    l2 = {(m, r["pedido"]): r for m in MUNS for r in T3["cenarios"]["C2"]["municipios"][m]["lista"]}
    esperado = set()
    for c in base:
        m, p = c["municipio"], c["pedido"]
        r1, r2 = l1.get((m, p)), l2.get((m, p))
        c1_prev = bool(r1 and r1["situacao"] == "T3")
        c2_prev = bool(r2 and r2["situacao"] == "T3")
        mod1 = r1["modalidade_ocupacao"] if r1 else "FORA"
        mod2 = r2["modalidade_ocupacao"] if r2 else "FORA"
        chamado = bool(c["foi_t1"] or c["foi_t2"])
        if c1_prev or c2_prev or (chamado and mod1 != mod2):
            esperado.add((m, p))
    s.ok("Universo da comparação = previstos em ao menos um cenário + chamados com modalidade alterada",
         esperado == {(r["municipio"], r["pedido"]) for r in L}, f"{len(esperado)} candidatos")

    problemas = []
    for r in L:
        m, p = r["municipio"], r["pedido"]
        c = base_by_ped[p]
        r1, r2 = l1.get((m, p)), l2.get((m, p))
        c1_prev = bool(r1 and r1["situacao"] == "T3")
        c2_prev = bool(r2 and r2["situacao"] == "T3")
        mod1 = r1["modalidade_ocupacao"] if r1 else "FORA"
        mod2 = r2["modalidade_ocupacao"] if r2 else "FORA"
        # Na comparação, quem fica FORA da alocação no C1 tem c1_situacao = FORA
        # (inclusive os 2 chamados excedentes de Juazeiro, cujo chamado T2 fica em chamado_t2).
        sit1 = (r1["situacao"] if r1 else "FORA") if mod1 != "FORA" else "FORA"
        sit2 = r2["situacao"] if r2 else "FORA"
        esperado_flags = {
            "ambos_t3": c1_prev and c2_prev,
            "somente_c1": c1_prev and not c2_prev,
            "somente_c2": (not c1_prev) and c2_prev,
            "muda_modalidade": mod1 != mod2,
            "muda_modalidade_ocupando_ambos": mod1 != "FORA" and mod2 != "FORA" and mod1 != mod2,
            "ganha_oportunidade_reserva": (not (c["foi_t1"] or c["foi_t2"])) and (not c1_prev) and c2_prev and mod2 in ("NEGRO", "PCD"),
            "perde_oportunidade_reserva": (not (c["foi_t1"] or c["foi_t2"])) and c1_prev and (not c2_prev) and mod1 in ("NEGRO", "PCD"),
            "ganha_vaga_t3": (not (c["foi_t1"] or c["foi_t2"])) and (not c1_prev) and c2_prev,
            "perde_vaga_t3": (not (c["foi_t1"] or c["foi_t2"])) and c1_prev and (not c2_prev),
            "difere_ordem_t3": bool(c1_prev and c2_prev and r1["ordem_t3"] != r2["ordem_t3"]),
            "difere_ordem_modalidade_t3": bool(c1_prev and c2_prev and r1["ordem_t3_modalidade"] != r2["ordem_t3_modalidade"]),
            "chamado_modalidade_alterada": (c["foi_t1"] or c["foi_t2"]) and mod1 != mod2,
            "chamado_excedente_c1": (c["foi_t1"] or c["foi_t2"]) and mod1 == "FORA",
        }
        checks = [
            r["municipio"] == c["municipio"] and r["nome"] == c["nome"] and r["posicao_geral"] == c["posicao_geral"],
            r["c1_situacao"] == sit1 and r["c2_situacao"] == sit2,
            r["c1_previsto_t3"] == c1_prev and r["c2_previsto_t3"] == c2_prev,
            r["c1_modalidade_ocupacao"] == mod1 and r["c2_modalidade_ocupacao"] == mod2,
            r["c1_posicao_modalidade"] == (r1["posicao_modalidade"] if c1_prev else (r1["posicao_modalidade"] if (r1 and r1["modalidade_ocupacao"] != "FORA") else None)),
            r["c2_posicao_modalidade"] == (r2["posicao_modalidade"] if r2 else None),
            r["c1_ordem_t3"] == (r1["ordem_t3"] if c1_prev else None),
            r["c2_ordem_t3"] == (r2["ordem_t3"] if c2_prev else None),
            r["c1_ordem_t3_modalidade"] == (r1["ordem_t3_modalidade"] if c1_prev else None),
            r["c2_ordem_t3_modalidade"] == (r2["ordem_t3_modalidade"] if c2_prev else None),
            r["chamado_t1"] == bool(c["foi_t1"]) and r["chamado_t2"] == bool(c["foi_t2"]),
            all(r[k] == v for k, v in esperado_flags.items()),
            r["delta_ordem_t3"] == ((r2["ordem_t3"] - r1["ordem_t3"]) if (c1_prev and c2_prev) else None),
            bool(r["resumo_diferenca"]) and bool(r["diferenca_objetiva"]) and bool(r["c1_regra_aplicada"]) and bool(r["c2_regra_aplicada"]),
        ]
        if not all(checks):
            problemas.append((m, p, [i for i, x in enumerate(checks) if not x]))
    s.ok("Cada linha da comparação confere com as listas dos dois cenários, flags e resumos coerentes", not problemas, str(problemas[:3]))

    s.ok("Nenhum rótulo automático de 'prejudicado' na comparação",
         all("prejudicad" not in (r["resumo_diferenca"] + r["diferenca_objetiva"]).lower() for r in L)
         and "não classifica automaticamente" in T3["meta"]["nota_comparacao"])
    s.ok("Ganha oportunidade em reserva = 0; todo 'somente_c2' ocupa AMPLA no Cenário 2",
         sum(r["ganha_oportunidade_reserva"] for r in L) == 0
         and all(r["c2_modalidade_ocupacao"] == "AMPLA" for r in L if r["somente_c2"]))
    s.ok("Perde oportunidade em reserva (44): NEGRO/PcD no C1 e FORA no C2, todos não chamados",
         sum(r["perde_oportunidade_reserva"] for r in L) == 44
         and all(r["c1_modalidade_ocupacao"] in ("NEGRO", "PCD") and r["c2_modalidade_ocupacao"] == "FORA"
                 and not r["chamado_t1"] and not r["chamado_t2"] and r["c1_situacao"] == "T3" for r in L if r["perde_oportunidade_reserva"]))
    s.ok("Chamados com modalidade alterada (48): T1/T2 preservados e mudança de modalidade entre cenários",
         sum(r["chamado_modalidade_alterada"] for r in L) == 48
         and all((r["chamado_t1"] or r["chamado_t2"]) and r["situacao_oficial"] in ("T1", "T2")
                 and r["c1_modalidade_ocupacao"] != r["c2_modalidade_ocupacao"] for r in L if r["chamado_modalidade_alterada"]))
    exced = [r for r in L if r["chamado_excedente_c1"]]
    s.ok("Chamados excedentes do C1 (Juazeiro 10178 e 26382): FORA no C1 e AMPLA no C2, T2 preservado",
         len(exced) == 2 and {(r["municipio"], r["pedido"]) for r in exced} == {("JUAZEIRO DO NORTE", "10178"), ("JUAZEIRO DO NORTE", "26382")}
         and all(r["c1_modalidade_ocupacao"] == "FORA" and r["c2_modalidade_ocupacao"] == "AMPLA" and r["chamado_t2"] and r["c2_situacao"] == "T2" for r in exced))

    # Ordem da comparação: município; bloco no C1; posição no bloco (FORA: CG); CG
    chaves = [(MUNS.index(r["municipio"]), ORDEM_BLOCO[r["c1_modalidade_ocupacao"]],
               r["c1_posicao_modalidade"] if r["c1_modalidade_ocupacao"] != "FORA" else r["posicao_geral"],
               r["posicao_geral"]) for r in L]
    s.ok("Comparação ordenada por município → bloco C1 (AD → NEG → PcD → FORA) → posição/CG", chaves == sorted(chaves))

    # Casos de referência
    by = {(r["municipio"], r["pedido"]): r for r in L}
    r418 = by[("FORTALEZA", "418")]
    s.ok("Comparação 418: somente C1 (T3 AMPLA, ordem 1) x FORA no C2; perde vaga em ampla (não em reserva)",
         r418["somente_c1"] and r418["c1_ordem_t3"] == 1 and r418["c2_modalidade_ocupacao"] == "FORA"
         and not r418["perde_oportunidade_reserva"] and r418["perde_vaga_t3"] and r418["delta_ordem_t3"] is None)
    r8939 = by[("FORTALEZA", "8939")]
    s.ok("Comparação 8939: chamado T1 com modalidade alterada (AMPLA no C1 x NEGRO no C2)",
         r8939["chamado_t1"] and r8939["muda_modalidade"] and r8939["c1_modalidade_ocupacao"] == "AMPLA"
         and r8939["c2_modalidade_ocupacao"] == "NEGRO" and r8939["c1_situacao"] == "T1" and r8939["c2_situacao"] == "T1")
    r11379 = by[("FORTALEZA", "11379")]
    s.ok("Comparação 11379: previsto nos dois cenários em PCD (ordem T3 difere)",
         r11379["ambos_t3"] and r11379["c1_modalidade_ocupacao"] == "PCD" and r11379["c2_modalidade_ocupacao"] == "PCD"
         and r11379["difere_ordem_t3"] and not r11379["muda_modalidade"] and r11379["c2_posicao_modalidade"] == 32)
    s.ok("Previstos nos dois cenários: ordenação T3 difere em todos os 174 (mudança de composição por bloco)",
         all(r["difere_ordem_t3"] for r in L if r["ambos_t3"]) and sum(1 for r in L if r["ambos_t3"]) == 174)
    s.ok("Nenhum candidato com 'ganha_vaga_t3' está chamado em T1/T2 e todos são somente_c2",
         all((not r["chamado_t1"] and not r["chamado_t2"] and r["somente_c2"]) for r in L if r["ganha_vaga_t3"]) and sum(r["ganha_vaga_t3"] for r in L) == 48)
    s.ok("Nenhum candidato com 'perde_vaga_t3' está chamado em T1/T2 e todos são somente_c1",
         all((not r["chamado_t1"] and not r["chamado_t2"] and r["somente_c1"]) for r in L if r["perde_vaga_t3"]) and sum(r["perde_vaga_t3"] for r in L) == 50)

    # Preenchimento por modalidade
    pre = comp["preenchimento_por_modalidade"]
    s.ok("Preenchimento por modalidade: 9 linhas (3 municípios x 3 modalidades)", len(pre) == 9, str(len(pre)))
    okp = True
    for r in pre:
        i1 = T3["indicadores"]["C1"][r["municipio"]]
        i2 = T3["indicadores"]["C2"][r["municipio"]]
        b = r["modalidade"]
        okp = okp and r["vagas"] == QUOTAS[r["municipio"]][b] \
            and r["ocupadas_c1"] == i1["ocupadas_antes_t3"][b] and r["previstas_c1"] == i1["previstas_t3"][b] \
            and r["ocupadas_c2"] == i2["ocupadas_antes_t3"][b] and r["previstas_c2"] == i2["previstas_t3"][b] \
            and r["delta_ocupadas"] == r["ocupadas_c2"] - r["ocupadas_c1"] \
            and r["delta_previstas"] == r["previstas_c2"] - r["previstas_c1"] \
            and r["ocupadas_c1"] + r["previstas_c1"] == r["vagas"] == r["ocupadas_c2"] + r["previstas_c2"]
    s.ok("Preenchimento por modalidade coerente com indicadores e deltas", okp)
    p0 = pre[0]
    s.ok("Fortaleza AMPLA: C1 431+79, C2 403+107, deltas -28/+28",
         (p0["municipio"], p0["modalidade"]) == ("FORTALEZA", "AMPLA")
         and (p0["ocupadas_c1"], p0["previstas_c1"], p0["ocupadas_c2"], p0["previstas_c2"]) == (431, 79, 403, 107)
         and (p0["delta_ocupadas"], p0["delta_previstas"]) == (-28, 28))


# ---------------------------------------------------------------------------
# 4. Exportações T3 estáticas
# ---------------------------------------------------------------------------

def testar_exportacoes_t3(s, T3):
    s.secao("4. Exportações T3 estáticas (CSV/JSON)")
    col_lista = T3["colunas"]["lista"]
    col_comp = T3["colunas"]["comparacao"]
    s.ok("33 colunas na lista T3 e 46 na comparação", len(col_lista) == 33 and len(col_comp) == 46, f"{len(col_lista)}/{len(col_comp)}")

    for cen, arq, n in (("C1", "t3_cenario1_aplicacao_edital", 966), ("C2", "t3_cenario2_metodo_observado_seas", 964)):
        lista = [r for m in MUNS for r in T3["cenarios"][cen]["municipios"][m]["lista"]]
        # CSV
        p = EXPORT / f"{arq}.csv"
        h, rows = ler_csv(p.read_bytes(), p.name)
        s.ok(f"{p.name}: cabeçalho = {len(col_lista)} colunas", h == col_lista)
        s.ok(f"{p.name}: {n} linhas de dados", len(rows) == n, str(len(rows)))
        esperadas = [[csv_val(r[c], c) for c in col_lista] for r in lista]
        s.ok(f"{p.name}: linhas e ordem idênticas aos dados do cenário (AD → NEG → PcD, nota decrescente)", rows == esperadas)
        s.ok(f"{p.name}: formato BOM + ';' + CRLF idêntico ao gerador", p.read_bytes() == csv_esperado(col_lista, esperadas))
        # Ordem por município e bloco
        seq = [(MUNS.index(r[col_lista.index("municipio")]), ORDEM_BLOCO[r[col_lista.index("modalidade_ocupacao")]]) for r in rows]
        s.ok(f"{p.name}: municípios Fortaleza → Juazeiro → Sobral e blocos AD → NEG → PcD → FORA", seq == sorted(seq))
        # JSON
        pj = EXPORT / f"{arq}.json"
        raw = pj.read_bytes()
        obj = json.loads(raw.decode("utf-8"))
        s.ok(f"{pj.name}: sem BOM, CRLF e newline final, indentação 1", raw[:3] != b"\xef\xbb\xbf" and raw == json_crlf(obj))
        s.ok(f"{pj.name}: total_registros {n} e lista idêntica (registros e ordem) aos dados",
             obj["total_registros"] == n and obj["lista"] == lista and obj["colunas"] == col_lista and obj["municipio"] == "TODOS")
        s.ok(f"{pj.name}: metodologia, indicadores e filtros",
             obj["metodologia"] == T3["meta"]["cenarios"][cen] and obj["indicadores"] == T3["indicadores"][cen]
             and obj["filtros"]["municipio"] == "TODOS")

    # Comparação
    pc = EXPORT / "t3_comparacao_cenarios.csv"
    h, rows = ler_csv(pc.read_bytes(), pc.name)
    esperadas = [[csv_val(r[c], c) for c in col_comp] for r in T3["comparacao"]["lista"]]
    s.ok("t3_comparacao_cenarios.csv: cabeçalho de 46 colunas e 320 linhas", h == col_comp and len(rows) == 320, str(len(rows)))
    s.ok("t3_comparacao_cenarios.csv: linhas/ordem idênticas aos dados (nada de rótulo automático de prejudicado)",
         rows == esperadas and all("prejudicad" not in linha[col_comp.index("resumo_diferenca")].lower() for linha in rows))
    s.ok("t3_comparacao_cenarios.csv: formato BOM + ';' + CRLF idêntico ao gerador", pc.read_bytes() == csv_esperado(col_comp, esperadas))
    pj = EXPORT / "t3_comparacao_cenarios.json"
    raw = pj.read_bytes()
    obj = json.loads(raw.decode("utf-8"))
    s.ok("t3_comparacao_cenarios.json: formato CRLF/indentação 1 e conteúdo idêntico aos dados",
         raw == json_crlf(obj) and obj["lista"] == T3["comparacao"]["lista"] and obj["total_registros"] == 320
         and obj["grupos"] == {g["key"]: {"label": g["label"], "descricao": g["descricao"], "total": g["total"]} for g in T3["meta"]["grupos_comparacao"]}
         and obj["colunas"] == col_comp
         and obj["preenchimento_por_modalidade"] == T3["comparacao"]["preenchimento_por_modalidade"]
         and obj["resumo_por_municipio"] == T3["comparacao"]["por_municipio"])

    # Indicadores
    pi = EXPORT / "t3_indicadores_por_municipio.csv"
    h, rows = ler_csv(pi.read_bytes(), pi.name)
    esperado_h = ["cenario", "municipio"]
    for base_name in ("vagas", "ocupadas_antes_t3", "restantes_t3", "previstas_t3", "total_final", "nao_preenchidas"):
        esperado_h += [f"{base_name}_total", f"{base_name}_ampla", f"{base_name}_negro", f"{base_name}_pcd"]
    esperado_h += ["chamados_t1", "chamados_t2", "chamados_total", "chamados_excedentes", "motivo_nao_preenchidas"]
    s.ok("t3_indicadores_por_municipio.csv: cabeçalho de 31 colunas e 8 linhas (C1/C2 x 3 municípios + TOTAL)",
         h == esperado_h and len(rows) == 8, f"{len(h)} colunas, {len(rows)} linhas")
    ok = True
    detalhes = []
    for linha in rows:
        cen, m = linha[0], linha[1]
        i = T3["indicadores"][cen][m]
        esp = [cen, m]
        for base_name in ("vagas", "ocupadas_antes_t3", "restantes_t3", "previstas_t3", "total_final", "nao_preenchidas"):
            d = i[base_name]
            esp += [str(d["TOTAL"]), str(d["AMPLA"]), str(d["NEGRO"]), str(d["PCD"])]
        esp += [str(i["chamados_t1"]), str(i["chamados_t2"]), str(i["chamados_total"]), str(i["chamados_excedentes"]), i["motivo_nao_preenchidas"]]
        if linha != esp:
            ok = False
            detalhes.append((cen, m))
    s.ok("t3_indicadores_por_municipio.csv: valores idênticos aos indicadores dos cenários", ok, str(detalhes))
    ih = {c: i for i, c in enumerate(esperado_h)}
    ic_vagas, ic_ocup, ic_prev = ih["vagas_total"], ih["ocupadas_antes_t3_total"], ih["previstas_t3_total"]
    tot_rows = [r for r in rows if r[1] == "TOTAL"]
    s.ok("t3_indicadores_por_municipio.csv: TOTAL = 964 vagas, 0 não preenchidas, ocupadas 740 (C1) / 742 (C2), previstas 224 / 222",
         len(tot_rows) == 2 and all(r[ic_vagas] == "964" for r in tot_rows)
         and [(r[0], r[ic_ocup], r[ic_prev]) for r in tot_rows] == [("C1", "740", "224"), ("C2", "742", "222")],
         str([(r[0], r[ic_ocup], r[ic_prev]) for r in tot_rows]))


# ---------------------------------------------------------------------------
# 5. Exportações existentes reordenadas
# ---------------------------------------------------------------------------

def testar_reordenacao(s):
    s.secao("5. Exportações existentes: somente ordem alterada, registros preservados")
    bkp_exp = BACKUP / "exportacoes"
    atuais = sorted(p.name for p in EXPORT.glob("*.csv") if not p.name.startswith("t3_"))
    originais = sorted(p.name for p in bkp_exp.glob("*.csv") if not p.name.startswith("t3_"))
    s.ok("Mesmo conjunto de CSVs pré-existentes (15, incluindo resumo_vagas.csv) no projeto e no backup",
         atuais == originais and len(atuais) == 15, str(len(atuais)))
    for nome in originais:
        atual_raw = (EXPORT / nome).read_bytes()
        orig_raw = (bkp_exp / nome).read_bytes()
        if nome == "resumo_vagas.csv":
            s.ok("resumo_vagas.csv intacto (byte a byte)", atual_raw == orig_raw)
            continue
        h, rows = ler_csv(atual_raw, nome)
        h0, rows0 = ler_csv(orig_raw, nome + " (backup)")
        idx = {c: i for i, c in enumerate(h)}
        s.ok(f"{nome}: mesmos registros do backup (multiconjunto de linhas, sem alteração de valores)",
             h == h0 and collections.Counter(tuple(r) for r in rows) == collections.Counter(tuple(r) for r in rows0),
             f"{len(rows)} linhas")
        if nome == "sensibilidade_duais_pcd_primeiro.csv":
            modcol, poscol = "modalidade_base", "posicao_base"
        else:
            modcol, poscol = "modalidade_ocupacao", "posicao_modalidade"
        esperado = sorted(rows, key=lambda r: chave_ordenacao_export(r, idx, modcol, poscol, "posicao_geral"))
        s.ok(f"{nome}: ordenado por município (Fortaleza → Juazeiro → Sobral) → bloco ({modcol}: AD → NEG → PcD → FORA) → posição → CG",
             rows == esperado)
        s.ok(f"{nome}: formato BOM + ';' + CRLF preservado", atual_raw == csv_esperado(h, rows))

    # JSON completo
    jp = EXPORT / "classificacao_unificada_completa.json"
    raw = jp.read_bytes()
    obj = json.loads(raw.decode("utf-8"))
    obj0 = json.loads((bkp_exp / "classificacao_unificada_completa.json").read_text(encoding="utf-8"))
    cands, cands0 = obj["candidatos"], obj0["candidatos"]
    canon = lambda c: json.dumps(c, ensure_ascii=False, sort_keys=True)
    s.ok("classificacao_unificada_completa.json: mesmos 2.571 candidatos do backup (nenhum campo alterado)",
         len(cands) == 2571 and collections.Counter(map(canon, cands)) == collections.Counter(map(canon, cands0)))
    s.ok("classificacao_unificada_completa.json: candidatos ordenados por município → bloco (AD → NEG → PcD, FORA ao final) → posição/CG",
         cands == sorted(cands, key=chave_ordenacao_candidato))
    s.ok("classificacao_unificada_completa.json: CRLF/indentação 1 preservados e demais chaves intactas",
         raw == json_crlf(obj) and all(obj[k] == obj0[k] for k in obj0 if k != "candidatos"))
    base = json.loads((ROOT / "data" / "classificacao_unificada.json").read_text(encoding="utf-8"))
    s.ok("data/classificacao_unificada.json intacto e com os mesmos candidatos do JSON reordenado",
         (ROOT / "data" / "classificacao_unificada.json").read_bytes() == (BACKUP / "data" / "classificacao_unificada.json").read_bytes()
         and collections.Counter(map(canon, base["candidatos"])) == collections.Counter(map(canon, cands)))
    s.ok("resumo_auditoria.json intacto (byte a byte)",
         (EXPORT / "resumo_auditoria.json").read_bytes() == (bkp_exp / "resumo_auditoria.json").read_bytes())


# ---------------------------------------------------------------------------
# 6. Interface: links, tooltips, JS
# ---------------------------------------------------------------------------

def testar_interface(s, T3):
    s.secao("6. Interface: marcação, links, tooltips e sintaxe JS")
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    for trecho in ["id=\"previsaoT3\"", "PREVISÃO DA T3 — COMPARAÇÃO DE CENÁRIOS",
                   "T3 — Aplicação correta do edital", "T3 — Método observado da SEAS",
                   "js/t3_data.js", "js/t3.js", "id=\"modalT3\"",
                   "Blocos AD → NEG → PcD (padrão)"]:
        s.ok(f"index.html contém: {trecho[:48]}", trecho in html)
    links = sorted(set(re.findall(r"exportacoes/[A-Za-z0-9_.\-]+", html)))
    s.ok("Todos os links de exportação do index.html existem (inclui os 7 arquivos T3)",
         all((ROOT / l).exists() for l in links) and len([l for l in links if "t3_" in l]) == 7, f"{len(links)} links")
    t3links = sorted(l for l in links if "t3_" in l)
    for suf in ["t3_cenario1_aplicacao_edital.csv", "t3_cenario1_aplicacao_edital.json",
                "t3_cenario2_metodo_observado_seas.csv", "t3_cenario2_metodo_observado_seas.json",
                "t3_comparacao_cenarios.csv", "t3_comparacao_cenarios.json", "t3_indicadores_por_municipio.csv"]:
        s.ok(f"Link T3 estático presente: {suf}", f"exportacoes/{suf}" in t3links)

    tt = (ROOT / "js" / "tooltips.js").read_text(encoding="utf-8")
    m = re.search(r"const TEXTOS = \{(.*?)\n    \};", tt, re.S)
    chaves = set(re.findall(r"^\s{8}([a-z0-9_]+):", m.group(1), re.M)) if m else set()
    s.ok("tooltips.js: mapa TEXTOS com 153 explicações (96 anteriores + 57 da T3)", len(chaves) == 153, str(len(chaves)))
    usadas = set()
    for f in ["index.html", "js/app.js", "js/t3.js"]:
        t = (ROOT / f).read_text(encoding="utf-8")
        usadas |= set(re.findall(r'data-tooltip-key="([a-z0-9_]+)"', t))
        usadas |= set(re.findall(r"\btt:\s*'([a-z0-9_]+)'", t))
    faltando = sorted(usadas - chaves)
    s.ok("Nenhuma chave de tooltip usada na interface está ausente do mapa TEXTOS", not faltando, str(faltando))
    s.ok("Chaves T3 essenciais estão em uso (ordem dos blocos, cenários, CG da T3 e detalhes)",
         {"t3_ordem_blocos", "t3_cenario1", "t3_cenario2", "t3_col_cg", "col_detalhes"} <= usadas)

    t3js = (ROOT / "js" / "t3.js").read_text(encoding="utf-8")
    for trecho in ["window.T3_APP", "gerarCsvCenario", "gerarJsonCenario", "gerarCsvComparacao", "gerarJsonComparacao"]:
        s.ok(f"js/t3.js expõe {trecho}", trecho in t3js)
    s.ok("Tooltips dos elementos dinâmicos funcionam por delegação (sem rebind necessário)",
         "pointerover" in tt and "closest" in tt)

    node = shutil.which("node")
    if node:
        for rel in ["js/t3.js", "js/app.js", "js/tooltips.js", "js/t3_data.js"]:
            r = subprocess.run([node, "--check", str(ROOT / rel)], capture_output=True, text=True)
            s.ok(f"node --check {rel}", r.returncode == 0, r.stderr.strip()[:120])
    else:
        s.ok("node disponível para --check (opcional)", True, "node não encontrado; teste ignorado")


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def main():
    import sys as _sys
    try:
        _sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    s = Suite()
    base_doc = json.loads(BASE_PATH.read_text(encoding="utf-8"))
    base = base_doc["candidatos"]
    base_by_ped = {c["pedido"]: c for c in base}
    T3 = carregar_t3()

    pdfs = {p.name: p for p in LISTAS.iterdir() if p.suffix.lower() == ".pdf"}
    t1_path = next(p for n, p in pdfs.items() if n.startswith("T1"))
    t2_path = next(p for n, p in pdfs.items() if n.startswith("T2"))
    oficiais = {"T1": parse_pdf_ato(t1_path), "T2": parse_pdf_ato(t2_path)}

    testar_fontes(s, base_doc, base)
    testar_cenarios(s, T3, base, base_by_ped, oficiais)
    testar_comparacao(s, T3, base, base_by_ped)
    testar_exportacoes_t3(s, T3)
    testar_reordenacao(s)
    testar_interface(s, T3)

    print("\n" + "=" * 70)
    print(f"RESULTADO: {s.total - len(s.falhas)} PASS / {len(s.falhas)} FAIL de {s.total} testes")
    if s.falhas:
        print("\nFalhas:")
        for nome, det in s.falhas:
            print(f"  - {nome}" + (f"  [{det}]" if det else ""))
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
