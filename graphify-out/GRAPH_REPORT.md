# Graph Report - aprovados  (2026-12-31)

## Corpus Check
- Corpus is ~49,164 words - fits in a single context window. You may not need a graph.

## Summary
- 238 nodes · 527 edges · 13 communities
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 31 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Classificação principal (app.js)
- Testes estáticos da T3
- Documentação — salvaguardas, método e T3
- Geração dos cenários T3
- T3: eventos, modais e exportações
- T3: renderização de listas e comparação
- Widget de tooltips
- Página HTML e interface
- T3: indicadores e tabelas
- Testes de navegador da T3
- Graphify — obrigatoriedade e configuração
- T3: exportação por cenário
- Busca e normalização

## God Nodes (most connected - your core abstractions)
1. `escapar()` - 20 edges
2. `fmtInt()` - 16 edges
3. `iniciar()` - 13 edges
4. `abrirModalCenario()` - 12 edges
5. `abrirModalComparacao()` - 12 edges
6. `linhaHtml()` - 11 edges
7. `abrirModal()` - 11 edges
8. `ligarEventos()` - 11 edges
9. `main()` - 11 edges
10. `Salvaguardas do projeto Aprovados` - 11 edges

## Surprising Connections (you probably didn't know these)
- `Fontes documentais oficiais (Edital SEAS, Classificação Geral, T1, T2)` --semantically_similar_to--> `Fontes da verdade — PDFs oficiais em Listas/`  [INFERRED] [semantically similar]
  README.md → AGENTS.md
- `Limites municipais de vagas (Fortaleza 680; Juazeiro 142; Sobral 142)` --semantically_similar_to--> `Limites municipais independentes (680/142/142)`  [INFERRED] [semantically similar]
  README.md → AGENTS.md
- `Blocos de classificação AD → NEG → PcD → FORA` --semantically_similar_to--> `Ordem de exibição obrigatória AD → NEG → PcD → FORA`  [INFERRED] [semantically similar]
  README.md → AGENTS.md
- `Diferença entre nomeação (T1), convocação (T2) e previsão (T3)` --semantically_similar_to--> `Definições de T1, T2 e T3`  [INFERRED] [semantically similar]
  README.md → AGENTS.md
- `Comandos e testes automatizados (441 estáticas + 196 navegador)` --semantically_similar_to--> `Testes obrigatórios (testar_t3.py, node --check, testes_t3_navegador.js)`  [INFERRED] [semantically similar]
  README.md → AGENTS.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Previsão da T3 e comparação de cenários** — readme_area_t3, readme_cenario1_t3, readme_cenario2_t3, readme_comparacao_cenarios [EXTRACTED 1.00]
- **Governança do Graphify no projeto Aprovados** — agents_graphify_obrigatorio, agents_procedimento_graphify, agents_artefatos_graphify, readme_graphify [EXTRACTED 1.00]
- **Regras de classificação: limites municipais, ordem de blocos e atos T1/T2/T3** — agents_limites_municipais, agents_ordem_exibicao, agents_t1_t2_t3, readme_reconstrucao_item74 [INFERRED 0.85]

## Communities (13 total, 0 thin omitted)

### Community 0 - "Classificação principal (app.js)"
Cohesion: 0.11
Nodes (39): abrirModal(), linhaDetalhe(), acionar(), ativarMunicipio(), atualizarCabecalhos(), atualizarContadoresFiltro(), atualizarFiltrosAtivos(), blocoSortKey() (+31 more)

### Community 1 - "Testes estáticos da T3"
Cohesion: 0.12
Nodes (19): csv_bytes(), json_crlf(), reordenar_exportacoes_existentes(), carregar_t3(), chave_ordenacao_candidato(), chave_ordenacao_export(), csv_esperado(), csv_val() (+11 more)

### Community 2 - "Documentação — salvaguardas, método e T3"
Cohesion: 0.11
Nodes (29): Dados canônicos e gerados (classificacao_unificada.json, js/data.js, exportacoes/), Fontes da verdade — PDFs oficiais em Listas/, Gerador scripts/gerar_t3.py e dados T3, Limites municipais independentes (680/142/142), Ordem de exibição obrigatória AD → NEG → PcD → FORA, Projeto Aprovados, Projeto auxiliar classificacao-cod10-fortaleza (somente consulta), Definições de T1, T2 e T3 (+21 more)

### Community 3 - "Geração dos cenários T3"
Cohesion: 0.13
Nodes (16): carregar_base(), chamado(), construir_alocacao_c1(), construir_c1(), construir_c2(), construir_comparacao(), csv_val(), fmt_nota() (+8 more)

### Community 4 - "T3: eventos, modais e exportações"
Cohesion: 0.19
Nodes (20): abrirModalT3(), ativarCenario(), baixarArquivo(), btnFecharT3(), csvCampo(), csvLinha(), deltaTexto(), estadoComparacaoEfetivo() (+12 more)

### Community 5 - "T3: renderização de listas e comparação"
Cohesion: 0.27
Nodes (17): abrirModalCenario(), abrirModalComparacao(), blocoCenario(), blocoBadge(), celulaCenarioComparacao(), chaveInscricao(), escapar(), fmtNota() (+9 more)

### Community 6 - "Widget de tooltips"
Cohesion: 0.35
Nodes (12): iniciar(), agendarMostrar(), cancelarFixado(), cancelarMostrar(), cancelarOcultar(), finalizarOcultar(), fixar(), mostrar() (+4 more)

### Community 7 - "Página HTML e interface"
Cohesion: 0.26
Nodes (12): Aviso metodológico (modelo de referência, T1/T2, limites municipais), Painel expansível Cenários para duais PcD + Negro, Página Classificação Unificada — Auditoria do Item 74, Exportações para auditoria (links CSV/JSON da pasta exportacoes/), Filtros de auditoria (12 checkboxes; OU dentro do grupo, E entre grupos), Modal de detalhes do candidato (#modalDetalhe), Modal de detalhes da previsão da T3 (#modalT3), Seleção de município — abas Fortaleza, Sobral e Juazeiro do Norte (+4 more)

### Community 8 - "T3: indicadores e tabelas"
Cohesion: 0.25
Nodes (11): cardsIndicadoresHtml(), celulasIndicadores(), filtrosAtivosCenarioHtml(), fmtDelta(), fmtInt(), montarTabelasEstaticasComparacao(), motivosHtml(), renderizarCenario() (+3 more)

### Community 9 - "Testes de navegador da T3"
Cohesion: 0.31
Nodes (5): cmpCsv(), expectedCsv(), firstDiff(), loadCsv(), splitRec()

### Community 10 - "Graphify — obrigatoriedade e configuração"
Cohesion: 0.43
Nodes (5): Artefatos do Graphify (graph.json, GRAPH_REPORT.md, graph.html, manifest.json), Instalação e configuração de referência do Graphify 0.9.111, Corpus Graphify definido em .graphifyignore, Procedimento obrigatório de uso do Graphify, Graphify — conhecimento do projeto (seção README)

### Community 11 - "T3: exportação por cenário"
Cohesion: 0.43
Nodes (7): estadoCenarioEfetivo(), filtrarCenario(), gerarCsvCenario(), gerarJsonCenario(), gerarObjetoCenario(), montarEstruturaCenario(), listaItens()

### Community 12 - "Busca e normalização"
Cohesion: 1.00
Nodes (3): aplicarBusca(), normalizar(), normalizarPedido()

## Knowledge Gaps
- **6 isolated node(s):** `Seleção de município — abas Fortaleza, Sobral e Juazeiro do Norte`, `Painel expansível Cenários para duais PcD + Negro`, `Projeto Aprovados`, `Dados canônicos e gerados (classificacao_unificada.json, js/data.js, exportacoes/)`, `Gerador scripts/gerar_t3.py e dados T3` (+1 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 29 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `escapar()` connect `T3: renderização de listas e comparação` to `T3: indicadores e tabelas`, `T3: exportação por cenário`, `T3: eventos, modais e exportações`?**
  _High betweenness centrality (0.004) - this node is a cross-community bridge._
- **What connects `Seleção de município — abas Fortaleza, Sobral e Juazeiro do Norte`, `Painel expansível Cenários para duais PcD + Negro`, `Projeto Aprovados` to the rest of the system?**
  _6 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Classificação principal (app.js)` be split into smaller, more focused modules?**
  _Cohesion score 0.11463414634146342 - nodes in this community are weakly interconnected._
- **Should `Testes estáticos da T3` be split into smaller, more focused modules?**
  _Cohesion score 0.12436974789915967 - nodes in this community are weakly interconnected._
- **Should `Documentação — salvaguardas, método e T3` be split into smaller, more focused modules?**
  _Cohesion score 0.11229946524064172 - nodes in this community are weakly interconnected._
- **Should `Geração dos cenários T3` be split into smaller, more focused modules?**
  _Cohesion score 0.12615384615384614 - nodes in this community are weakly interconnected._