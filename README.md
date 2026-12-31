# APROVADOS — Classificação unificada (Socioeducador SEAS)

## Apresentação

**Nome e finalidade.** APROVADOS — Classificação unificada (Socioeducador SEAS) é um site estático de consulta e auditoria da classificação unificada dos candidatos a **Socioeducador** do concurso SEAS (códigos 10 — Fortaleza, 11 — Juazeiro do Norte e 12 — Sobral), com reconstrução da ocupação das vagas sob o item 74 do edital e previsão da terceira lista (T3) em dois cenários.

**Objetivo da auditoria.** Conferir a distribuição das vagas entre ampla concorrência, reserva de negros e reserva de PcD a partir das fontes oficiais (Edital, Classificação Geral, T1 e T2), confrontar a distribuição observada nos atos com a reconstrução analítica do item 74, identificar sinais objetivos de deslocamento de reserva (Grupos A–D) e projetar, de forma rastreável e não oficial, quem seria necessário chamar na T3 para completar as vagas de cada município.

**Municípios abrangidos.** Fortaleza (código 10), Juazeiro do Norte (código 11) e Sobral (código 12).

**Natureza da ferramenta.** Este projeto é uma **ferramenta de auditoria e simulação**: não é a classificação oficial publicada pela Administração, não substitui os atos oficiais e não declara direitos, ilegalidades ou situação funcional. A base cobre **2.571 candidatos habilitados** na Classificação Geral oficial (Fortaleza 1.865; Juazeiro do Norte 362; Sobral 344) e **964 vagas** (Fortaleza 680; Juazeiro 142; Sobral 142), assim distribuídas: **724 ampla concorrência, 192 negros e 48 PcD**. Cada município é avaliado **exclusivamente contra o próprio limite de vagas** (Fortaleza 680; Juazeiro do Norte 142; Sobral 142); o total de 964 vagas é usado apenas em indicadores consolidados das três cidades.

> **Natureza da consulta:** a modalidade de ocupação, a posição na modalidade e os grupos de auditoria são uma **reconstrução analítica** sob o modelo de referência **Ampla → Negro → PcD**. O edital não fixa precedência inequívoca entre as reservas para candidatos com dupla reserva (PcD e Negro). T1 é ato de nomeação; T2 é ato de convocação para documentação, não de nomeação ou posse. A ausência em T1/T2 não prova desistência.

A área **PREVISÃO DA T3 — COMPARAÇÃO DE CENÁRIOS** (`#previsaoT3`) apresenta duas previsões independentes e não publicadas da terceira lista (T3) para Fortaleza, Juazeiro do Norte e Sobral: o **Cenário 1 — T3 correta (aplicação do edital, item 74)** e o **Cenário 2 — T3 pelo método observado da SEAS**, com preenchimento integral das vagas de cada município e comparação individual entre os cenários. Ver a seção [Previsão da T3 — comparação de cenários](#previsão-da-t3--comparação-de-cenários-não-publicada).

## Limites municipais de vagas

| Município | Ampla | Negros | PcD | Total |
|---|---:|---:|---:|---:|
| Fortaleza | 510 | 136 | 34 | 680 |
| Juazeiro do Norte | 107 | 28 | 7 | 142 |
| Sobral | 107 | 28 | 7 | 142 |
| **Consolidado (3 municípios)** | **724** | **192** | **48** | **964** |

Os limites são **independentes por município**: Fortaleza 680 (510 ampla + 136 negros + 34 PcD); Juazeiro do Norte 142 (107 + 28 + 7); Sobral 142 (107 + 28 + 7). Os cálculos de preenchimento, classificação e previsão da T3 respeitam sempre o limite do próprio município; **o total de 964 vagas (724/192/48) serve apenas para consolidação** e nunca é usado como limite individual de um município.

## Funcionamento da classificação

- **Organização por município:** a classificação é separada em três abas independentes (Fortaleza, Juazeiro do Norte e Sobral), cada uma com estado próprio de busca, filtros e ordenação e com o respectivo limite de vagas.
- **Blocos de classificação:** **AMPLA (AD) → NEGRO (NEG) → PcD → FORA**. A ordem de exibição padrão mostra os blocos nessa sequência, com **nota decrescente dentro de cada bloco** (desempate pela posição crescente na Classificação Geral) e os candidatos **FORA** ao final, por CG. Essa ordem é apenas de apresentação/numeração: não altera a Classificação Geral, as notas nem os critérios de alocação.
- **Filtros, busca e indicadores:** 12 filtros por checkbox (lógica OU dentro do grupo e E entre grupos), busca por pedido ou nome (inclusive grafia divergente), 9 cards de indicadores, tabela de cobertura por modalidade e painel de cenários para duais.
- **Detalhes dos candidatos:** cada linha abre um modal com identificação, inscrição, atos oficiais, reconstrução do item 74, limite municipal, cenário alternativo para duais, alertas e relação objetiva de auditoria.
- **Exportações:** links diretos para os arquivos CSV/JSON de `exportacoes/` e exportação, pela própria interface, da lista filtrada/ordenada exibida.
- **Classificação principal × previsões da T3:** a **classificação principal** (`#tabelaCandidatos`, `js/app.js`) descreve a reconstrução da ocupação das vagas (quem ocupa cada vaga na reconstrução do item 74, quem foi chamado em T1/T2 e quem está FORA). A **área T3** (`#previsaoT3`, `js/t3.js`) é uma camada separada e não publicada oficialmente, com duas previsões independentes da terceira lista e uma comparação individual entre elas; ela não altera a classificação principal, a base oficial nem os PDFs.
- **Ordenação manual:** além da ordenação padrão por blocos, o usuário pode ordenar por pedido, nome, nota, inscrição, bloco oficial, ocupação reconstruída, situação ou clicar nos cabeçalhos. As ordenações manuais por **pedido, nome, nota, inscrição, bloco oficial, situação e CG** não agrupam por bloco e **misturam AMPLA, NEGRO, PcD e FORA**; apenas `padrao` e `ocupacao` mantêm os blocos agrupados (AD → NEG → PcD → FORA). Isso é apenas uma escolha de exibição e não altera a CG, as notas, os critérios de alocação nem os arquivos estáticos de `exportacoes/` — ver [Auditoria complementar dos pontos pendentes](#auditoria-complementar-dos-pontos-pendentes).

## Estrutura do projeto

```
aprovados/
├── index.html                                  # Interface (classificação principal + área T3, filtros, tabelas, detalhes e exportações)
├── README.md                                   # Documentação completa (apresentação, fontes, metodologia, T3, testes, Graphify)
├── AGENTS.md                                   # Instruções persistentes do projeto (Graphify obrigatório e salvaguardas)
├── .gitignore                                  # Exclui backups locais, cache do Graphify e temporários do repositório
├── .graphifyignore                             # Corpus do Graphify: somente código, documentação e configuração
├── css/
│   └── style.css                               # Estilos (inclui o bloco da área T3)
├── js/
│   ├── data.js                                 # Base unificada embutida (CLASSIFICACAO_DADOS)
│   ├── t3_data.js                              # Dados gerados da previsão da T3 (T3_DADOS) — não editar manualmente
│   ├── tooltips.js                             # Explicações contextuais (153 textos e widget de tooltip)
│   ├── app.js                                  # Classificação principal: busca, ordenação por blocos, filtros, contadores, modal e exportações
│   └── t3.js                                   # Área T3: cenários, comparação, filtros, modais, exportações e API somente leitura T3_APP
├── scripts/
│   ├── gerar_t3.py                             # Gera js/t3_data.js, os 7 arquivos T3 e reordena as exportações existentes
│   ├── testar_t3.py                            # Suíte estática de testes (somente leitura): 441 asserções
│   └── testes_t3_navegador.js                  # Suíte de testes reais de navegador da área T3: 196 asserções
├── data/
│   ├── classificacao_unificada.json            # Base unificada (2.571 candidatos, 48 campos)
│   └── candidatos.json                         # Base anterior de T1/T2 (742 chamados), preservada
├── exportacoes/                                # 24 arquivos CSV/JSON de auditoria (15 CSVs + 2 JSONs pré-existentes + 7 T3)
├── Listas/                                     # 4 PDFs oficiais originais (Edital, Classificação Geral, T1 e T2; não modificados)
├── graphify-out/                               # Grafo de conhecimento do projeto (gerado pela skill Graphify)
│   ├── graph.json                              # Grafo (nós/arestas/comunidades)
│   ├── GRAPH_REPORT.md                         # Relatório de auditoria do grafo
│   ├── graph.html                              # Visualização interativa do grafo
│   ├── manifest.json / cost.json               # Manifesto de indexação e histórico de execuções
│   ├── .graphify_labels.json                   # Rótulos das comunidades
│   └── cache/                                  # Cache local (ignorado pelo Git, como .graphify_python e .graphify_root)
├── backup_fase_limites_municipais/             # Backup da correção dos limites municipais (não versionado)
├── backup_fase_tooltips/                       # Backup da fase de explicações contextuais (não versionado)
├── backup_fase_t3_cenarios/                    # Backup da fase de previsão da T3 (não versionado)
├── backup_fase_classificacao_item74/           # Backup da fase anterior (não versionado)
├── backup_*/                                   # Backups de fases anteriores (preservados localmente, não versionados)
```

## Como abrir localmente

Abra `index.html` em qualquer navegador moderno. Não é necessário servidor web, instalação ou dependência externa.

## Funcionalidades da interface

- **Três abas independentes:** Fortaleza (cód. 10), Sobral (cód. 12) e Juazeiro do Norte (cód. 11), cada uma com seu próprio estado de busca, filtros e ordenação.
- **Limites municipais independentes:** todos os textos, contadores, filtros, detalhes e exportações usam o limite do município do candidato — Fortaleza 680, Juazeiro do Norte 142, Sobral 142. Exemplos: `Dentro das 680 vagas de Fortaleza — sem chamado`, `Dentro das 142 vagas de Juazeiro do Norte — sem chamado`, `Dentro das 142 vagas de Sobral — sem chamado`.
- **Tabela única por município:** Pedido, Nome, Nota, Classificação geral, Inscrição, Bloco oficial, Ocupação reconstruída, Situação, Alertas e Detalhes.
- **Pesquisa:** por pedido (aceita dígitos com ou sem separadores; prioriza o pedido exato quando existe e, se não houver, busca por trecho) e por nome (com ou sem acentos, inclusive grafia divergente do ato).
- **Ordenação:** por clique no cabeçalho (ascendente/descendente) ou pelo seletor de ordenação. A ordenação padrão da classificação principal exibe os blocos **AD → NEG → PcD** (nota decrescente e posição crescente dentro do bloco, empates pela CG) e **FORA** ao final por CG; as ordenações manuais do usuário continuam disponíveis. A ordem de exibição é apenas de apresentação e não altera a CG, as notas nem os critérios de alocação.
- **Previsão da T3 — comparação de cenários:** área própria (`#previsaoT3`) com duas abas/painéis independentes — **T3 — Aplicação correta do edital** e **T3 — Método observado da SEAS** —, cada uma com abas de município (Fortaleza, Juazeiro do Norte, Sobral), 6 cards de indicadores, tabela de indicadores por modalidade, resumo consolidado das três cidades, lista nominal com ordem obrigatória **AD → NEG → PcD → FORA**, busca por nome/pedido, filtros de modalidade de ocupação e situação, identificação de T1/T2/T3/FORA, posição na CG e na modalidade, regra aplicada, justificativa, modal de detalhes, exportação da lista exibida (CSV/JSON) e links para os arquivos completos. Inclui a seção **Comparação individual entre cenários** com 9 filtros de grupo, busca, filtro por município, tabela comparativa, tabelas de preenchimento por modalidade e por município e exportações próprias. Ver [Previsão da T3 — comparação de cenários](#previsão-da-t3--comparação-de-cenários-não-publicada).
- **Detalhes do candidato:** identificação, inscrição, atos oficiais, reconstrução do item 74 (com o texto de aplicação do item 74, o limite de vagas do município e a situação municipal), cenário alternativo para duais, alertas e relação objetiva de auditoria.
- **Painel de cenários para duais:** cenário de referência (Ampla → Negro → PcD), cenário alternativo (Ampla → PcD → Negro), candidatos afetados e efeitos de cada cenário, com links para as exportações correspondentes.
- **Rótulos textuais:** os alertas não dependem apenas de cor (Grupo A/C, Grupo B/C, Grupo D, dual, divergência de bloco, SUB JUDICE, desistência apenas no auxiliar, grafia divergente).
- **Exportações:** links diretos para os arquivos da pasta `exportacoes/`.
- **Explicações contextuais (tooltips):** termos e indicadores menos óbvios — inclusive na área T3 (abas de cenário, cards, indicadores, colunas, regra aplicada, justificativa, grupos e exportações) — exibem uma explicação breve ao passar o mouse (com atraso curto), ao receber foco pelo teclado e ao tocar na tela em celular; o texto fecha ao sair, ao pressionar `Esc`, ao rolar a página ou ao tocar fora. O balão é único, não ocupa espaço permanente e se reposiciona para não cortar nas bordas da tela. Ver a seção [Explicações contextuais (tooltips)](#explicações-contextuais-tooltips).

### Filtros por checkbox (12)

A lógica é **OU dentro do mesmo grupo** e **E entre grupos diferentes**. Todos os filtros são combináveis e a barra de filtros ativos informa exatamente o que está aplicado.

| Grupo | Filtro | Critério |
|---|---|---|
| Abrangência | Todos dentro das vagas do município (Fortaleza 680; Juazeiro do Norte 142; Sobral 142) | `dentro_vagas` calculado contra o limite do respectivo município (`limite_vagas_municipio`) |
| Ocupação reconstruída | Ampla concorrência | `modalidade_ocupacao = AMPLA` |
| Ocupação reconstruída | Negros | `modalidade_ocupacao = NEGRO` |
| Ocupação reconstruída | PcD | `modalidade_ocupacao = PCD` |
| Atos oficiais | Candidatos contemplados na T1 | `foi_t1` |
| Atos oficiais | Candidatos convocados na T2 | `foi_t2` |
| Atos oficiais | Não contemplados na T1/T2 | `nao_contemplado` |
| Perfis de auditoria | Negros com nota suficiente para ampla concorrência | `e_negro` e `posicao_geral` dentro do corte da ampla |
| Perfis de auditoria | PcD com nota suficiente para ampla concorrência | `e_pcd` e `posicao_geral` dentro do corte da ampla |
| Perfis de auditoria | Modalidade diferente: ato oficial × reconstrução | Chamado em bloco oficial diferente da ocupação reconstruída (`bloco_difere_ocupacao`) |
| Perfis de auditoria | Candidatos potencialmente prejudicados (Grupo D) | `grupo_d` |
| Perfis de auditoria | Concorrem simultaneamente como PcD e negros | `concorrencia_dupla` |

Exemplos de combinação: `T1 + Ocupação Negros` (chamados em T1 cuja ocupação reconstruída é NEGRO); `Negros com nota de ampla + Não contemplados` (negros no corte da ampla sem chamado em T1/T2); `Potencialmente prejudicados + Ocupação PcD` (Grupo D dentro da reserva PcD).

O filtro de abrangência é sempre municipal: na aba Fortaleza seleciona candidatos dentro das 680 vagas de Fortaleza; na aba Juazeiro do Norte, dentro das 142 vagas de Juazeiro do Norte; na aba Sobral, dentro das 142 vagas de Sobral. O rótulo do checkbox e da barra de filtros ativos acompanha a aba ativa.

## Explicações contextuais (tooltips)

A camada de tooltips é apenas visual e explicativa: **não altera dados, cálculos, critérios de classificação, contadores, filtros, ordenação, modal nem exportações**. Os textos ficam em `js/tooltips.js` (mapa `TEXTOS`, com **153 explicações**: 96 anteriores + 57 da área T3) e são referenciados por `data-tooltip-key` em `index.html` e no conteúdo dinâmico de `js/app.js` e `js/t3.js`. Elementos dinâmicos das listas T3 e da comparação funcionam por delegação de eventos (`pointerover`/`pointerout`), sem necessidade de novo vínculo a cada renderização.

**Onde aparecem:**

- **Cabeçalho e aviso metodológico:** subtítulo, indicador de 964 vagas, modelo Ampla → Negro → PcD, T1, T2 e limites municipais.
- **Painéis:** rótulos dos 9 cards do município, total de vagas (limite municipal), cobertura por modalidade (Ampla, negros, PcD) e sinais de auditoria (negros/PcD com nota de ampla, Grupo C, bloco oficial ≠ ocupação, inscrição ≠ ocupação, duais).
- **Cenários para duais:** título do bloco expansível, cenário de referência, cenário alternativo e exportações relacionadas.
- **Filtros (12 checkboxes):** o rótulo e o botão de informação “i” de cada filtro explicam o critério; o texto de “dentro das vagas” acompanha o município ativo.
- **Tabela:** cabeçalhos explicativos (Classificação geral, Inscrição, Bloco oficial, Ocupação reconstruída, Situação, Alertas, Detalhes) e, em cada linha, situação oficial, situação no limite municipal, ocupação reconstruída e tags de alerta.
- **Modal de detalhes:** situação, ocupação reconstruída, situação municipal, segmento de inscrição, listas especiais, concorrência simultânea, T1/T2, situação documental, bloco oficial, Grupo C/D, cenário alternativo e aplicação do item 74.
- **Exportações:** os 17 links da classificação principal (incluindo os 2 do bloco de cenários duais) explicam o conteúdo do arquivo.
- **Área T3:** abas de cenário (`#t3TabC1`/`#t3TabC2`), ordem de exibição, resumo de metodologia, 6 cards de indicadores, cabeçalhos das tabelas de indicadores/consolidado/lista, colunas da lista (Ordem, CG, Inscrição, Modalidade/posição, Situação, Regra, Detalhes), badges e tags de cada linha, posição na modalidade, ordem na T3, chamados excedentes, botões de exportação, grupos e controles da comparação, além dos modais de detalhe por candidato e de comparação individual.

**Comportamento do widget único (`#tooltipGlobal`):**

- **Mouse/caneta:** aparece após atraso curto (350 ms) ao passar o mouse sobre o elemento e fecha ao sair; ao passar para outro elemento, o balão anterior é fechado.
- **Teclado:** o foco por teclado (`Tab`) mostra o balão imediatamente; ao sair do foco ou pressionar `Esc`, ele fecha. Os alvos têm foco visível e `tabindex="0"` quando não são controles nativos; os botões “i” têm `aria-label`.
- **Celular/toque:** um toque exibe o balão fixo por alguns segundos (ou até um novo toque no mesmo elemento ou fora dele); o foco disparado por toque não abre o balão.
- **Posicionamento:** o balão é `position: fixed`, com largura máxima `min(340px, 100vw - 16px)`, preferência por abrir abaixo do elemento e inversão para cima quando não há espaço; a posição é limitada às bordas da viewport e a seta acompanha o elemento. Rolar a página ou redimensionar a janela fecha o balão.
- **Acessibilidade:** `role="tooltip"`, `aria-hidden` sincronizado e `aria-describedby` no elemento ativo enquanto o balão está visível; contraste alto (texto claro sobre azul-marinho) e texto com quebra automática.
- **Sem espaço permanente:** o balão só existe enquanto está visível; os elementos não interativos recebem apenas sublinhado pontilhado discreto, e os filtros recebem o botão “i”.

**Textos das explicações obrigatórias (exatos):**

| Tema | Chave | Texto exibido |
|---|---|---|
| Dentro das vagas municipais | `dentro_vagas` | Indica que o candidato está dentro do limite exclusivo de vagas do próprio município, considerando a classificação reconstruída e a modalidade de ocupação atribuída. Fortaleza tem 680 vagas; Juazeiro do Norte e Sobral têm 142 vagas cada. |
| Fora das vagas municipais | `fora_vagas` | Indica que a posição do candidato ultrapassa o limite exclusivo de vagas do próprio município na classificação reconstruída. |
| Limites municipais | `limites_municipais` | Cada município é avaliado exclusivamente contra as próprias vagas: Fortaleza 680 (510 ampla, 136 negros, 34 PcD); Juazeiro do Norte 142 (107/28/7); Sobral 142 (107/28/7). O total consolidado de 964 vagas não é usado como limite individual. |
| Não contemplado em T1/T2 | `nao_contemplado` | Indica que o candidato não consta nos atos oficiais T1 ou T2 utilizados na auditoria. Isso não significa, por si só, que tenha desistido do concurso. |
| Nomeado (T1) | `t1` | T1 corresponde ao ato oficial de nomeação. A presença em T1 não comprova, por si só, posse no cargo. |
| Convocado (T2) | `t2` | T2 corresponde ao ato oficial de convocação para entrega de documentos. Não é, por si só, ato de nomeação nem de posse. |
| Negro com nota para ampla | `negro_nota_ampla` | Indica candidato negro que alcançou classificação dentro do corte de vagas da ampla concorrência. Conforme o item 74, ele não é computado para o preenchimento da reserva de negros. |
| Aplicação do item 74 | `aplicacao_item74` | Regra do item 74 do edital: candidato negro aprovado dentro do número de vagas da ampla concorrência não é computado para o preenchimento das vagas reservadas a candidatos negros. |
| Potencialmente prejudicado | `potencialmente_prejudicado` | Indicador analítico de possível prejuízo apontado pela comparação entre a distribuição oficial (T1/T2) e a reconstrução do item 74. Não é declaração definitiva de ilegalidade nem conclusão sobre posse ou situação funcional. |
| Salto de ordem | `salto_ordem` | Indica situação em que a comparação entre posições e candidatos chamados sugere possível quebra da ordem de classificação ou deslocamento que merece conferência. É um sinal de auditoria, não uma irregularidade comprovada. |
| Deslocamento de reserva | `deslocamento_reserva` | Indica que a alocação de um candidato em modalidade reservada pode ter alterado a posição ou a oportunidade de outro candidato na respectiva reserva, merecendo conferência. |
| Chamado excedente | `chamado_excedente` | Indica candidato que consta em T1/T2, mas cuja posição está fora do limite de vagas considerado para o seu município na reconstrução. O chamado é preservado como ato oficial, mas não ocupa vaga na simulação. |
| Concorrência concomitante PcD + Negro | `concorrencia_dual` | Indica candidato que concorre simultaneamente às reservas PcD e Negro. O edital garante a concorrência concomitante, mas a precedência entre as reservas é tratada como hipótese metodológica, com cenários alternativos a confirmar. |
| Cenários para duais | `cenarios_duais` | Cenários testados para candidatos com dupla reserva PcD + Negro. O edital garante a concorrência concomitante, mas não fixa de modo inequívoco a precedência entre as reservas. |

A relação completa das 153 explicações (96 anteriores — painéis, filtros, tabela, modal, tags e exportações — e 57 da área T3 — cenários, indicadores, comparação, colunas, modais e exportações T3) está no mapa `TEXTOS` de `js/tooltips.js`.

## Metodologia da reconstrução

**Limites municipais independentes:** a classificação, a ocupação e a situação dentro/fora das vagas são calculadas separadamente para cada município — Fortaleza 680 (510 ampla, 136 negros, 34 PcD), Juazeiro do Norte 142 (107/28/7) e Sobral 142 (107/28/7). O total de 964 vagas (724/192/48) só é usado em indicadores consolidados das três cidades e nunca como limite individual de um município.

1. **Corte da ampla:** as primeiras `NA` posições da Classificação Geral oficial ocupam a ampla concorrência (`NA` = 510 em Fortaleza; 107 em Juazeiro e Sobral).
2. **Item 74:** candidato negro aprovado dentro do número de vagas da ampla não é computado para preenchimento da reserva negra. Ele ocupa AMPLA e não consome a cota negra. A mesma lógica de ocupação da ampla é estendida aos candidatos PcD dentro do corte.
3. **Reserva negra:** candidatos com `eNegro = SIM`, fora do corte da ampla, ordenados pela classe da Lista Especial (Negro), preenchem as vagas NEGRO.
4. **Reserva PcD:** candidatos com `ePcD = SIM`, fora do corte e não alocados em NEGRO, ordenados pela classe da Lista Especial (PcD), preenchem as vagas PCD.
5. **Uma única ocupação por candidato:** os demais ficam em FORA (1.607 candidatos). Não há dupla contagem.
6. **Duais PcD e Negro:** o modelo de referência aplica **Ampla → Negro → PcD**. O cenário alternativo **Ampla → PcD → Negro** está disponível em `exportacoes/sensibilidade_duais_pcd_primeiro.csv`; em Fortaleza ele altera a modalidade de 12 candidatos (4 duais passam de NEGRO para PCD, 4 PcD saem para FORA e 4 negros entram em NEGRO), sem alterar Juazeiro ou Sobral e mantendo as cotas 510/136/34. Essa precedência é uma hipótese metodológica declarada, não regra incontroversa do edital.

### Distinções preservadas

- **Classificação geral oficial:** posição na CG (fonte oficial), base da ordenação padrão.
- **Bloco oficial T1/T2:** bloco de chamamento do ato (AMPLA, NEGRO ou PCD) e classe no bloco. Não define, por si só, a modalidade ocupada.
- **Ocupação reconstruída:** modalidade e posição resultantes do modelo do item 74.
- **Limite municipal de vagas:** cada candidato é classificado como dentro ou fora exclusivamente em relação ao total do seu município (680/142/142), com os campos `limite_vagas_municipio` e `situacao_vagas`.
- **Nomeação/posse:** apenas T1 comprova nomeação; T2 comprova convocação para documentação; não há prova de posse nos autos analisados.

## Grupos de auditoria

- **Grupo A (41):** candidatos com inscrição Negro, dentro do corte da ampla, chamados em T1 no bloco oficial NEGRO. Têm nota suficiente para a ampla, mas foram chamados em bloco reservado. Distribuição: Fortaleza 26, Juazeiro 11, Sobral 4.
- **Grupo B (3):** candidatos com inscrição PcD, dentro do corte da ampla, chamados em T1 no bloco oficial PCD. Distribuição: Fortaleza 2, Sobral 1.
- **Grupo C (44):** chamadas em bloco reservado potencialmente ocupadas de forma indevida — união A + B. Todos os 44 estão em T1 (41 no bloco NEGRO e 3 no bloco PCD). A chamada é o veículo pelo qual a reserva pode estar sendo consumida por quem tem nota para a ampla.
- **Grupo D (146):** possíveis prejudicados **dentro das vagas do respectivo município (680 em Fortaleza, 142 em Juazeiro do Norte e 142 em Sobral) e não chamados em T1/T2**, com relação objetiva de posição:
  - **Salto de ordem (102):** candidato não chamado que está à frente, na mesma modalidade reconstruída, de candidato já chamado em T1/T2 (Fortaleza 68, Sobral 34). O campo `referencia_prejuizo` identifica o candidato chamado que o ultrapassou.
  - **Deslocamento de reserva (44):** próximos candidatos não chamados da reserva NEGRO ou PCD, após o último chamado da modalidade, em quantidade igual às chamadas do Grupo A (NEGRO) ou B (PCD) no município (Fortaleza 28, Juazeiro 11, Sobral 5). O campo `referencia_prejuizo` identifica a chamada do Grupo A/B que deslocou a reserva.
  - **Não integram o Grupo D:** os alocados sem chamado em T1/T2 que não tenham relação objetiva de posição; os 2 chamados excedentes de Juazeiro (fora das 142 vagas de Juazeiro do Norte); os candidatos FORA; e os próprios integrantes dos Grupos A/B/C.

A planilha/CSV de cada grupo e os campos `grupo_a`, `grupo_b`, `grupo_c`, `grupo_d`, `prejuizo_salto`, `prejuizo_desloc` e `referencia_prejuizo` permitem rastrear cada inclusão.

## Números de referência (base de 29/12/2026)

| Indicador | Fortaleza | Juazeiro do Norte | Sobral | Total |
|---|---:|---:|---:|---:|
| Habilitados na CG | 1.865 | 362 | 344 | **2.571** |
| Vagas (ampla/negros/PcD) | 680 (510/136/34) | 142 (107/28/7) | 142 (107/28/7) | **964 (724/192/48)** |
| Ocupação reconstruída (ampla/negros/PcD) | 510/136/34 | 107/28/7 | 107/28/7 | **724/192/48** |
| T1 — nomeados | 375 | 56 | 63 | **494** |
| T2 — convocados | 160 | 66 | 22 | **248** |
| Chamados T1/T2 (união) | 535 | 122 | 85 | **742** |
| Chamados alocados nas vagas do respectivo município (680/142/142) | 535 | 120 | 85 | **740** |
| Chamados fora das vagas do respectivo município (680/142/142) | 0 | 2 | 0 | **2** |
| Alocados sem chamado em T1/T2 | 145 | 22 | 57 | **224** |
| Vagas cobertas por chamado T1/T2 | 78,68% | 84,51% | 59,86% | **76,76%** |
| Negros com nota de ampla | 63 | 18 | 6 | **87** |
| PcD com nota de ampla | 12 | 2 | 1 | **15** |
| Grupo A / Grupo B | 26 / 2 | 11 / 0 | 4 / 1 | **41 / 3** |
| Grupo C (A+B) | 28 | 11 | 5 | **44** |
| Grupo D (salto + deslocamento) | 96 (68+28) | 11 (0+11) | 39 (34+5) | **146 (102+44)** |
| Bloco oficial ≠ ocupação reconstruída | 30 | 13 | 5 | **48** |
| Inscrição ≠ ocupação reconstruída | 80 | 21 | 8 | **109** |
| Duais PcD e Negro | 7 | 4 | 1 | **12** |

Cobertura por modalidade no total: AMPLA 607/724 (83,84%); NEGRO 103/192 (53,65%); PcD 30/48 (62,50%).

## Previsão da T3 — comparação de cenários (não publicada)

A área **`#previsaoT3` — “PREVISÃO DA T3 — COMPARAÇÃO DE CENÁRIOS”** apresenta duas previsões independentes da terceira lista (T3) para Fortaleza, Juazeiro do Norte e Sobral, **sem alterar** a base oficial, a classificação principal ou os PDFs. A T3 **não foi publicada oficialmente**: tudo o que aparece como T3 é previsão analítica e não representa nomeação, convocação, posse ou ocupação efetiva/definitiva. T1 é ato de nomeação; T2 é ato de convocação para documentação (não é nomeação nem posse); a ausência em T1/T2 não prova desistência; T1+T2 são tratados como a união dos já chamados, sem duplicação (494 + 248 = 742 chamados).

**Estrutura da área:** duas abas/painéis independentes (`#t3TabC1`/`#t3PainelC1` e `#t3TabC2`/`#t3PainelC2`), cada uma com abas de município (Fortaleza, Juazeiro do Norte, Sobral), 6 cards de indicadores, tabela de indicadores por modalidade, resumo consolidado das três cidades, lista nominal com busca por nome/pedido, filtros de modalidade de ocupação e situação, exportação da lista exibida (CSV/JSON), links para os arquivos completos, modal de detalhes por candidato e a seção **Comparação individual entre cenários** (`#t3Comparacao`) com 9 filtros de grupo, busca, filtro por município, tabela comparativa, tabelas de preenchimento por modalidade e por município e exportações próprias. Os dados vêm de `js/t3_data.js` (global `T3_DADOS`), gerado por `scripts/gerar_t3.py`; a interface fica em `js/t3.js` e expõe a API somente leitura `window.T3_APP`.

**Ordem obrigatória de exibição:** **AD → NEG → PcD → FORA**, com nota decrescente (CG crescente) dentro de cada bloco e os chamados excedentes FORA ao final; a mesma ordem vale para as listas T3, a numeração de exibição e as exportações. A ordem é apenas de apresentação/numeração: não altera a Classificação Geral, as notas nem os critérios de alocação de cada cenário. A classificação principal (`js/app.js`) também passou a usar a ordenação padrão por blocos **AD → NEG → PcD → FORA**, mantendo as ordenações manuais do usuário.

### Cenário 1 — T3 correta (aplicação do edital, item 74)

- **Ponto de partida:** reconstrução de referência já existente (modelo declarado **Ampla → Negro → PcD** para duais PcD + Negro; o cenário alternativo **Ampla → PcD → Negro** está preservado em `exportacoes/sensibilidade_duais_pcd_primeiro.csv`; nenhuma precedência nova é inventada).
- **Item 74 (negros):** candidato negro com CG dentro do corte da ampla (Fortaleza ≤ 510; Juazeiro do Norte ≤ 107; Sobral ≤ 107) ocupa vaga de **AMPLA** e não consome a reserva de negros.
- **Regra própria para PcD:** candidato PcD dentro do corte da ampla também ocupa **AMPLA** na reconstrução de referência (mesma lógica de não consumir a reserva PcD). O edital **não possui dispositivo equivalente ao item 74 para PcD** — ver a fundamentação e a ressalva em [Auditoria complementar dos pontos pendentes](#auditoria-complementar-dos-pontos-pendentes).
- **Reservas:** as vagas de NEGRO e PCD são preenchidas pelos elegíveis seguintes na ordem da Classificação Geral/lista especial, até completar cada cota municipal, com cotas independentes por município (Fortaleza 510/136/34; Juazeiro 107/28/7; Sobral 107/28/7). O total de 964 nunca é usado como limite individual.
- **T3 prevista:** candidatos com `dentro_vagas = verdadeiro` e não contemplados em T1/T2, mantendo a `modalidade_ocupacao` e a `posicao_modalidade` da alocação correta. A lista de cada município reúne os já chamados T1/T2 que ocupam vagas + os previstos na T3 (+ os 2 chamados excedentes de Juazeiro ao final, como FORA). Exemplo: Fortaleza, pedido 418 (CG 189º) ocupa AMPLA 189/510 e é o **T3 nº 1**; o pedido 8939 (T1 oficial no bloco NEGRO, classe 37, CG 293º) ocupa AMPLA 293/510 pelo item 74 e não consome a reserva negra.
- **Os 8 candidatos marcados como desistentes apenas no projeto auxiliar** (Fortaleza 418, 13219, 1577, 19466, 20416, 6640, 16945; Sobral 4559), sem prova documental nos PDFs oficiais, **permanecem elegíveis e entram na T3 do Cenário 1**.
- **Chamados excedentes de Juazeiro do Norte:** os pedidos 10178 e 26382 (T2/AMPLA, CG 108º e 109º) preservam o ato oficial T2, aparecem como **FORA** (`posicao_modalidade` vazia; não ocupam vaga) ao final da lista e não entram na T3.

### Cenário 2 — T3 pelo método observado da SEAS

- **Filas/blocos paralelos:** reconstrói o padrão efetivamente observado em T1/T2 — **AMPLA** (todos os habilitados), **NEGRO** (inscritos negros, inclusive duais PcD + Negro) e **PCD** (inscritos PcD, inclusive duais), cada uma ordenada pela Classificação Geral —, processados na ordem observada **AD → NEGRO → PCD**, saltando quem já foi chamado em outro bloco. Não há reordenação, remanejamento nem aplicação do item 74.
- **Item 74 não é aplicado:** negros e PcD dentro do corte da ampla permanecem nas filas reservadas e podem ocupar a reserva (Grupo A: Fortaleza 26, Juazeiro 11, Sobral 4; Grupo B: Fortaleza 2, Sobral 1). Exemplo: o pedido 8939 permanece no bloco oficial NEGRO (posição 1/136).
- **Validação do método:** a mesma regra reproduz exatamente os **494 nomes de T1** e os **248 nomes de T2**, com blocos, classes e ordem idênticos aos PDFs oficiais (0 divergências; verificado por `scripts/testar_t3.py`).
- **Continuação das filas:** cada fila continua após o último chamado oficial do bloco (ponteiro após T2 — Fortaleza: AMPLA 425, NEGRO 144, PCD 39; Juazeiro do Norte: 109/25/8; Sobral: 67/19/4), saltando chamados em outros blocos e os 8 ausentes reproduzidos como omissão, até completar a cota restante do município (cota − chamados do bloco em T1/T2). Não há limite arbitrário de candidatos. Exemplo: Fortaleza, pedido 13343 é o último previsto em AMPLA (510/510; T3 nº 107 do cenário); o dual 11379 ocupa PCD 32/34.
- **Omissão dos 8 reproduzida:** os mesmos 8 candidatos do auxiliar são saltados nas filas do Cenário 2, porque os PDFs de T1/T2 mostram lacunas exatamente nesses pontos (ex.: Fortaleza, AMPLA, CG 444, pedido 20416). A causa da ausência **não é comprovada**; a omissão é reproduzida como padrão observado, não como desistência comprovada. Por isso eles não aparecem na T3 do Cenário 2 (ex.: 418 fica FORA no Cenário 2).
- **Chamados T1/T2:** cada chamado ocupa no Cenário 2 a posição do seu bloco oficial (a classe oficial pode ter lacunas dos ausentes); a posição na modalidade é a ordem da fila no bloco (CG estritamente crescente no bloco). Em Juazeiro do Norte, os 2 chamados excedentes de T2/AMPLA passam a ocupar AMPLA (posições 97/98) e a lista não tem FORA.
- **Limite do método:** o edital e os atos não explicitam o algoritmo interno da SEAS; a fila por CG dentro de cada bloco/lista especial é a leitura que reproduz integralmente T1/T2, mas outras implementações equivalentes nos atos observados não podem ser descartadas, e não há garantia de que a SEAS manterá o mesmo padrão na T3.

### Números da previsão (C1 e C2)

**Cenário 1 — T3 correta (aplicação do edital, item 74)**

| Município | Vagas (AD/NEG/PcD) | Ocupadas antes da T3 (AD/NEG/PcD) | Restantes para a T3 (AD/NEG/PcD) | Previstas na T3 (AD/NEG/PcD) | Total final | Não preenchidas |
|---|---:|---:|---:|---:|---:|---:|
| Fortaleza | 680 (510/136/34) | 535 (431/83/21) | 145 (79/53/13) | 145 (79/53/13) | 680 | 0 |
| Juazeiro do Norte | 142 (107/28/7) | 120 (107/7/6) | 22 (0/21/1) | 22 (0/21/1) | 142 | 0 |
| Sobral | 142 (107/28/7) | 85 (69/13/3) | 57 (38/15/4) | 57 (38/15/4) | 142 | 0 |
| **Total (3 cidades)** | **964 (724/192/48)** | **740 (607/103/30)** | **224 (117/89/18)** | **224 (117/89/18)** | **964** | **0** |

A lista do Cenário 1 tem **966 linhas** (680 + 144 + 142): as 964 vagas preenchidas (740 já chamados + 224 previstos) mais os 2 chamados excedentes FORA de Juazeiro do Norte. Os 740 chamados alocados correspondem aos 742 chamados T1/T2 menos os 2 excedentes.

**Cenário 2 — T3 pelo método observado da SEAS**

| Município | Vagas (AD/NEG/PcD) | Ocupadas antes da T3 (AD/NEG/PcD) | Restantes para a T3 (AD/NEG/PcD) | Previstas na T3 (AD/NEG/PcD) | Total final | Não preenchidas |
|---|---:|---:|---:|---:|---:|---:|
| Fortaleza | 680 (510/136/34) | 535 (403/107/25) | 145 (107/29/9) | 145 (107/29/9) | 680 | 0 |
| Juazeiro do Norte | 142 (107/28/7) | 122 (98/18/6) | 20 (9/10/1) | 20 (9/10/1) | 142 | 0 |
| Sobral | 142 (107/28/7) | 85 (64/17/4) | 57 (43/11/3) | 57 (43/11/3) | 142 | 0 |
| **Total (3 cidades)** | **964 (724/192/48)** | **742 (565/142/35)** | **222 (159/50/13)** | **222 (159/50/13)** | **964** | **0** |

A lista do Cenário 2 tem **964 linhas** (680 + 142 + 142), sem FORA: todos os 742 chamados T1/T2 ocupam vagas (incluindo os 2 excedentes de Juazeiro em AMPLA, posições 97/98). Em ambos os cenários todas as vagas ficam preenchidas (não preenchidas = 0; restantes = previstas), mas a distribuição por modalidade e a composição dos chamados diferem.

### Comparação individual entre cenários

A comparação (`#t3Comparacao`, `T3_DADOS.comparacao`) reúne **320 candidatos**: os 272 previstos na T3 em pelo menos um cenário + 48 chamados T1/T2 com modalidade de ocupação alterada entre os cenários. A ordenação é município → bloco C1 (AD → NEG → PcD → FORA) → posição/CG. A comparação apresenta diferenças objetivas e **não classifica automaticamente nenhum candidato como prejudicado**.

| Grupo | Fortaleza | Juazeiro do Norte | Sobral | Total |
|---|---:|---:|---:|---:|
| Todos os comparados | 208 | 44 | 68 | **320** |
| Previstos nos dois cenários (`ambos`) | 112 | 11 | 51 | **174** |
| Somente no Cenário 1 (`somente_c1`) | 33 | 11 | 6 | **50** |
| Somente no Cenário 2 (`somente_c2`) | 33 | 9 | 6 | **48** |
| Modalidade alterada (`muda_modalidade`) | 96 | 33 | 17 | **146** |
| Perdem oportunidade em reserva (`perde_reserva`) | 28 | 11 | 5 | **44** |
| Ganham oportunidade em reserva (`ganha_reserva`) | 0 | 0 | 0 | **0** |
| Diferença na ordem de chamada da T3 (`difere_ordem`) | 112 | 11 | 51 | **174** |
| Chamados T1/T2 com modalidade alterada (`chamados_alt`) | 30 | 13 | 5 | **48** |

- **Previstos nos dois cenários (174):** todos têm diferença de ordem de chamada na T3 (174); em 120 deles a posição dentro da própria modalidade também difere.
- **Somente no Cenário 1 (50):** 39 NEGRO + 5 PcD + 6 AMPLA (Fortaleza 24 NEGRO + 4 PcD + 5 AMPLA; Juazeiro 11 NEGRO; Sobral 4 NEGRO + 1 PcD + 1 AMPLA). No Cenário 2 ficam FORA.
- **Somente no Cenário 2 (48):** todos ocupam AMPLA no Cenário 2 (Fortaleza 33; Juazeiro 9; Sobral 6) — ganho em ampla, não em reserva.
- **Perdem oportunidade em reserva (44):** os 39 NEGRO e 5 PcD previstos no Cenário 1 que ficam FORA no Cenário 2. **Ganham oportunidade em reserva (0):** ninguém passa a ocupar reserva no Cenário 2.
- **Modalidade alterada (146):** 50 exclusivos do Cenário 1 + 48 exclusivos do Cenário 2 + 48 chamados T1/T2 com modalidade alterada. Destes 48: 41 T1 AMPLA→NEGRO, 3 T1 AMPLA→PcD, 2 T2 NEGRO→PcD e 2 T2 FORA→AMPLA (os 2 excedentes de Juazeiro). Quarenta e seis (46) ocupam vaga nos dois cenários; 2 são excedentes FORA no C1.
- **Preenchimento por modalidade (C1 → C2; ocupadas/previstas):** Fortaleza — AMPLA 431/79 → 403/107 (−28/+28), NEGRO 83/53 → 107/29 (+24/−24), PcD 21/13 → 25/9 (+4/−4); Juazeiro do Norte — AMPLA 107/0 → 98/9 (−9/+9), NEGRO 7/21 → 18/10 (+11/−11), PcD 6/1 → 6/1 (0/0); Sobral — AMPLA 69/38 → 64/43 (−5/+5), NEGRO 13/15 → 17/11 (+4/−4), PcD 3/4 → 4/3 (+1/−1).
- **Tabelas da área:** `#t3Preenchimento` (9 linhas por modalidade) e `#t3CompPorMunicipio` (3 municípios + TOTAL consolidado, sem misturar limites).

### Premissas explícitas e incertezas da T3

1. **Os 8 desistentes apenas no auxiliar:** mantidos no Cenário 1 (sem prova documental) e omitidos no Cenário 2 (omissão reproduzida dos PDFs de T1/T2); a causa da ausência não é comprovada.
2. **Duais PcD + Negro:** o edital garante a concorrência concomitante, mas não fixa precedência inequívoca. O Cenário 1 mantém a hipótese declarada **Ampla → Negro → PcD** (alternativa **Ampla → PcD → Negro** preservada em `exportacoes/sensibilidade_duais_pcd_primeiro.csv`); o Cenário 2 preserva a precedência observada **AD → NEGRO → PCD**, sem aplicar o item 74.
3. **Método observado da SEAS:** a fila por CG dentro de cada bloco/lista especial é a leitura que reproduz integralmente T1/T2; o algoritmo interno da SEAS não é explicitado nos atos, e não há garantia de que o mesmo padrão seja mantido na T3.
4. **T3 não publicada:** data e número efetivos de uma futura T3 não são conhecidos; a previsão apenas indica quem seria necessário chamar para completar as vagas de cada município. O preenchimento projetado **não representa ocupação efetiva ou definitiva**.
5. **Hipóteses de continuidade:** não são consideradas novas desistências, remanejamentos ou decisões judiciais além das registradas na base; a situação de quem foi convocado em T2 ainda depende de confirmação de nomeação (T2 não comprova nomeação nem posse).

### Premissas e limitações (síntese)

- **T3 é previsão, não ato oficial:** as listas dos Cenários 1 e 2 são simulações analíticas e não representam nomeação, convocação, posse ou ocupação efetiva/definitiva; data e número efetivos de uma futura T3 não são conhecidos.
- **Os 8 registros marcados como desistentes apenas no projeto auxiliar** (Fortaleza 418, 13219, 1577, 19466, 20416, 6640 e 16945; Sobral 4559) **não possuem comprovação documental nos PDFs oficiais**. No Cenário 1 permanecem elegíveis; no Cenário 2 a omissão observada nos PDFs de T1/T2 é reproduzida como padrão, sem afirmar a causa.
- **Duais PcD + Negro:** o edital garante a concorrência concomitante, mas não fixa precedência inequívoca entre as reservas. O Cenário 1 adota a hipótese declarada **Ampla → Negro → PcD**, com a alternativa de sensibilidade **Ampla → PcD → Negro** preservada em `exportacoes/sensibilidade_duais_pcd_primeiro.csv`; o Cenário 2 preserva a precedência observada **AD → NEGRO → PCD**.
- **Diferenças entre cenários não significam automaticamente prejuízo jurídico individual:** a comparação entre C1 e C2 descreve diferenças objetivas de modalidade, posição e ordem de chamada; não declara ilegalidade, direito adquirido, prejuízo indenizável nem situação funcional.
- **O método interno da SEAS não é explicitado integralmente nos atos oficiais:** a fila por CG dentro de cada bloco/lista especial reproduz integralmente T1/T2, mas reproduzir T1/T2 **não prova** que a Administração usará exatamente o mesmo método na T3; outras implementações equivalentes nos atos observados não podem ser descartadas.
- **Regra PcD dentro do corte da ampla:** extensão analítica por simetria ao item 74, sem dispositivo próprio equivalente no edital (ver [Auditoria complementar dos pontos pendentes](#auditoria-complementar-dos-pontos-pendentes)).
- **Grupos A–D e comparação T3 são indicadores de auditoria:** apontam relações objetivas a conferir, não conclusões definitivas sobre ilegalidade, posse ou situação funcional.

### Exportações da T3 e ordenação das exportações existentes

Sete arquivos novos em `exportacoes/` (além dos 15 CSVs e 2 JSONs pré-existentes):

| Arquivo | Conteúdo | Registros / linhas |
|---|---|---:|
| `t3_cenario1_aplicacao_edital.csv` / `.json` | Cenário 1 — lista completa das três cidades (33 colunas) | 966 (680 + 144 + 142) |
| `t3_cenario2_metodo_observado_seas.csv` / `.json` | Cenário 2 — lista completa das três cidades (33 colunas) | 964 (680 + 142 + 142) |
| `t3_comparacao_cenarios.csv` / `.json` | Comparação individual dos 320 candidatos (46 colunas), com grupos, resumo por município e preenchimento por modalidade | 320 |
| `t3_indicadores_por_municipio.csv` | Indicadores por cenário × município/modalidade + consolidado (31 colunas) | 8 linhas de dados + cabeçalho |

As exportações da interface T3 (CSV/JSON da lista exibida por cenário e da comparação filtrada) são geradas a partir do mesmo conjunto exibido e seguem a mesma convenção: CSV com BOM UTF-8, separador `;`, quebra CRLF e booleanos `SIM`/`NAO`; JSON com CRLF e newline final, sem BOM. Os arquivos estáticos completos são idênticos à união dos três municípios gerada pela interface.

**Reordenação das exportações existentes (somente ordem):** os 15 CSVs pré-existentes de `exportacoes/` e o array `candidatos` de `exportacoes/classificacao_unificada_completa.json` foram reordenados para a ordem de apresentação — município **Fortaleza → Juazeiro do Norte → Sobral**, depois `modalidade_ocupacao` **AD → NEG → PcD → FORA** (em `sensibilidade_duais_pcd_primeiro.csv`, `modalidade_base`), depois posição no bloco e CG crescente —, sem alteração de registros ou conteúdo. Não foram alterados: `data/classificacao_unificada.json`, `js/data.js`, `data/candidatos.json`, `exportacoes/resumo_vagas.csv` e `exportacoes/resumo_auditoria.json`. `exportacoes/classificacao_unificada_completa.json` mantém o mesmo conteúdo de `data/classificacao_unificada.json`, com o array `candidatos` na ordem de blocos.

## Comandos e testes

Todos os comandos abaixo foram executados e verificados neste projeto (raiz `C:\Users\Samuel\Documents\aprovados`, PowerShell, Python 3.14 e Node.js v24.18.1).

### Gerar os cenários da T3

```powershell
py -X utf8 scripts/gerar_t3.py                  # regenera js/t3_data.js, os 7 arquivos T3 e reordena as exportações existentes
py -X utf8 scripts/gerar_t3.py --sem-reordenar  # idem, sem reordenar as exportações pré-existentes
```

### Executar os testes automatizados

```powershell
py -X utf8 scripts/testar_t3.py   # suíte estática, somente leitura: 441 asserções (441 PASS / 0 FAIL)
```

### Validar a sintaxe JavaScript

```powershell
node --check js/app.js
node --check js/t3.js
node --check js/tooltips.js
node --check js/data.js
node --check js/t3_data.js
node --check scripts/testes_t3_navegador.js
```

### Executar as verificações reais de navegador

```powershell
py -m http.server 8087 --bind 127.0.0.1
```

Com o servidor ativo, abra `http://127.0.0.1:8087/index.html` e execute no console do navegador:

```javascript
(async () => { const code = await (await fetch('scripts/testes_t3_navegador.js')).text(); return await (0, eval)(code); })()
```

O resultado é o objeto `{ total, pass, fail, fails }` com **196 asserções** (196 PASS / 0 FAIL): carga, abas, ordem, indicadores, filtros, modais, comparação, tooltips, exportações da UI × estáticas (geração real do Blob, capturada pelo próprio teste) e classificação principal. Encerre o servidor com `Ctrl+C` após o teste.

## Exportações (pasta `exportacoes/`)

| Arquivo | Conteúdo | Linhas |
|---|---|---:|
| `classificacao_unificada_completa.csv` / `.json` | Classificação completa dos 2.571 candidatos, com todos os campos oficiais, reconstruídos e flags de auditoria | 2.571 |
| `negros_com_nota_para_ampla.csv` | Candidatos com `eNegro` e CG dentro do corte da ampla | 87 |
| `pcd_com_nota_para_ampla.csv` | Candidatos com `ePcD` e CG dentro do corte da ampla | 15 |
| `grupo_a_negros_em_bloco_reservado.csv` | Grupo A | 41 |
| `grupo_b_pcd_em_bloco_reservado.csv` | Grupo B | 3 |
| `grupo_c_chamadas_em_reserva_potencialmente_indevidas.csv` | Grupo C (A+B) | 44 |
| `potenciais_prejudicados.csv` | Grupo D (salto de ordem + deslocamento de reserva) | 146 |
| `sucessores_reserva_deslocados.csv` | Subconjunto do Grupo D: sucessores da reserva deslocados | 44 |
| `comparacao_t1_t2_vs_reconstruida.csv` | Os 742 chamados em T1/T2 confrontados com bloco oficial e reconstrução | 742 |
| `concorrencia_concomitante.csv` | Os 12 candidatos com dupla reserva PcD e Negro e os dois cenários | 12 |
| `sensibilidade_duais_pcd_primeiro.csv` | Cenário alternativo Ampla → PcD → Negro (linhas com diferença de modalidade ou posição) | 168 |
| `mudancas_modalidade_inscricao_ocupacao.csv` | Candidatos cujo segmento de inscrição difere da ocupação reconstruída | 109 |
| `mudancas_bloco_oficial_vs_reconstrucao.csv` | Chamados cujo bloco oficial difere da ocupação reconstruída | 48 |
| `chamados_fora_das_vagas_municipais.csv` | Chamados em T1/T2 fora da alocação das 142 vagas de Juazeiro do Norte | 2 |
| `resumo_vagas.csv` | Resumo de vagas, chamados alocados e cobertura por município/modalidade (3 municípios + GLOBAL × 4 linhas) | 16 |
| `resumo_auditoria.json` | Resumo JSON de vagas, flags e contagens por município | — |
| `t3_cenario1_aplicacao_edital.csv` / `.json` | Previsão da T3 — Cenário 1 (aplicação correta do edital, item 74): lista completa das três cidades (33 colunas; inclui os 2 chamados excedentes FORA de Juazeiro ao final) | 966 |
| `t3_cenario2_metodo_observado_seas.csv` / `.json` | Previsão da T3 — Cenário 2 (método observado da SEAS): lista completa das três cidades (33 colunas) | 964 |
| `t3_comparacao_cenarios.csv` / `.json` | Comparação individual entre cenários (46 colunas): os 320 candidatos comparados, grupos, resumo por município e preenchimento por modalidade | 320 |
| `t3_indicadores_por_municipio.csv` | Indicadores da T3 por cenário × município/modalidade + consolidado das três cidades (31 colunas) | 8 + cabeçalho |

Os CSVs usam UTF-8 com BOM e delimitador `;` (compatíveis com Excel em português); a partir da fase T3, quebra de linha CRLF e booleanos `SIM`/`NAO` também nos arquivos gerados pela interface. A base JSON completa também está em `data/classificacao_unificada.json`; `exportacoes/classificacao_unificada_completa.json` tem o mesmo conteúdo (o array `candidatos` segue a ordem de blocos da apresentação, enquanto `data/classificacao_unificada.json` permanece na ordem original). Os 15 CSVs pré-existentes e o array `candidatos` do JSON de exportação foram reordenados apenas na ordem de apresentação (município → bloco AD → NEG → PcD → FORA → posição/CG), sem alteração de registros; ver [Exportações da T3 e ordenação das exportações existentes](#exportações-da-t3-e-ordenação-das-exportações-existentes).

### Campos principais da base

`municipio`, `codigo`, `posicao_geral`, `pedido`, `nome`, `nome_no_ato_divergente`, `nota`, `fase1`, `titulos`, `pfc`, `les`, `nascimento`, `condicao`, `segmento_inscricao`, `e_negro`, `e_pcd`, `concorrencia_dupla`, `classe_especial_negra`, `classe_especial_pcd`, `modalidade_ocupacao`, `posicao_modalidade`, `total_modalidade`, `situacao_ocupacao`, `dentro_vagas`, `limite_vagas_municipio` (680, 142 ou 142, conforme o município), `situacao_vagas` (texto individual com o limite e o nome do município, p. ex. `Dentro das 680 vagas de Fortaleza — sem chamado`), `modalidade_alt_dual`, `posicao_modalidade_alt_dual`, `mudou_modalidade`, `bloco_difere_ocupacao`, `origem_ato`, `foi_t1`, `foi_t2`, `nao_contemplado`, `status_oficial`, `bloco_oficial`, `classe_no_bloco_oficial`, `negro_nota_ampla`, `aplicacao_item74`, `pcd_nota_ampla`, `grupo_a`, `grupo_b`, `grupo_c`, `grupo_d`, `prejuizo_salto`, `prejuizo_desloc`, `referencia_prejuizo`, `observacao`. Os arquivos CSV de exportação por candidato contêm 45 colunas (a base JSON contém 48, incluindo os campos auxiliares de controle interno).

## Auditoria complementar dos pontos pendentes

Verificações realizadas **sem alterar cálculos, dados canônicos, PDFs ou resultados da T3**.

### 1. A ordenação manual permite misturar os blocos AMPLA, NEGRO e PcD?

**Sim.** A ordenação padrão (`padrao`, usada quando `sortKey` é nulo) e a opção `ocupacao` agrupam os blocos na ordem **AD → NEG → PcD → FORA** (nota decrescente/CG crescente dentro do bloco, FORA ao final por CG). As demais opções de `#ordenacaoSelect` — `pedido`, `nome`, `nota`, `inscricao`, `bloco` e `situacao` — e o clique nos cabeçalhos (`th[data-sort]`) usam `compararValores` em `js/app.js`, que ordena pelo campo escolhido **sem agrupar por bloco**, intercalando AMPLA, NEGRO, PcD e FORA. A opção `bloco` ordena pelo **bloco oficial do ato** (T1/T2), que pode diferir da ocupação reconstruída; por isso também mistura ocupações.

Teste real no navegador (aba Fortaleza, 1.865 candidatos): `padrao` e `ocupacao` mantiveram exatamente 4 sequências de bloco; `pedido`, `nome`, `nota`, `inscricao`, `bloco` e `situacao` — bem como o clique no cabeçalho **Nota** — intercalaram os quatro blocos (ex.: `pedido` inicia com FORA, FORA, FORA, FORA, FORA, AMPLA, NEGRO, AMPLA…). A ordenação manual é apenas uma escolha de exibição: **não altera a Classificação Geral, as notas, a alocação, os indicadores nem os arquivos estáticos de `exportacoes/`**. As exportações geradas pela própria interface seguem a lista filtrada/ordenada exibida no momento do clique.

### 2. A regra aplicada aos candidatos PcD que alcançam a ampla está fundamentada em dispositivos próprios do edital?

**Não há dispositivo equivalente ao item 74 para PcD.** O item 74 do Edital SEAS nº 01/2024 trata exclusivamente de candidatos negros: “Os candidatos negros aprovados dentro do número de vagas ofertadas para ampla concorrência não serão computados para efeito do preenchimento das vagas reservadas para candidatos negros.” Os dispositivos próprios de PcD tratam de outros aspectos:

- **item 70:** o candidato PcD confirmado tem o nome incluído na lista geral de classificados (ampla disputa e PcD) e na lista especial (somente PcD), conforme os números-limite de cada concorrência;
- **item 73:** o candidato negro que se declarar PcD concorre concomitantemente às vagas PcD e à ampla disputa;
- **itens 67 a 69:** confirmação da deficiência pela Avaliação Biopsicossocial;
- **itens 71, 71.1 e 132:** vagas remanescentes da reserva PcD migram para a ampla disputa;
- **item 63:** pessoas com deficiência participam em igualdade de condições.

Assim, a regra adotada na reconstrução de referência — **PcD dentro do corte da ampla ocupa AMPLA e não consome a reserva PcD** — é uma **extensão analítica por simetria ao item 74**, declarada no modelo e em `scripts/gerar_t3.py`, e não regra textual expressa do edital. Na base, os **15 candidatos com `pcd_nota_ampla`** (Fortaleza 12, Juazeiro do Norte 2, Sobral 1) estão todos alocados em AMPLA na reconstrução; 12 foram chamados em T1 no bloco oficial AMPLA e 3 em T1 no bloco oficial PCD (Grupo B: Fortaleza 2, Sobral 1). Nenhum cálculo foi alterado nesta fase; a fundamentação normativa da extensão permanece como ponto a confirmar com a Administração/CEV.

### 3. Qual a origem da diferença entre os “96 potencialmente prejudicados” e os 146 candidatos com modalidade alterada na comparação T3?

São **dois conjuntos distintos**, com definições, critérios e composições diferentes; a coincidência de haver 96 em Fortaleza e 146 no total em ambos é apenas aritmética:

| Conjunto | Fortaleza | Juazeiro do Norte | Sobral | Total |
|---|---:|---:|---:|---:|
| **Grupo D** (`potenciais_prejudicados.csv`, `grupo_d`) | 96 (68 salto + 28 deslocamento) | 11 (0 + 11) | 39 (34 + 5) | **146 (102 + 44)** |
| **Comparação T3 — `muda_modalidade`** | 96 | 33 | 17 | **146** |
| Interseção entre os dois conjuntos | 18 (7 salto + 11 deslocamento) | 1 (deslocamento) | 1 (salto) | **20** |
| Somente no Grupo D | 78 (61 salto + 17 deslocamento) | 10 (deslocamento) | 38 (33 salto + 5 deslocamento) | **126 (94 + 32)** |
| Somente na comparação T3 | 78 | 32 | 16 | **126** |

- **O “96” é o total de Fortaleza no Grupo D**, não o total geral (o Grupo D tem 146: 96 + 11 + 39). O Grupo D reúne candidatos **dentro das vagas do respectivo município e não chamados em T1/T2** que estejam à frente de chamado na mesma modalidade (salto de ordem, 102) ou sejam os próximos da reserva deslocados por chamadas dos Grupos A/B (deslocamento de reserva, 44).
- **Os 146 da comparação T3 (`muda_modalidade`)** são candidatos cuja **modalidade de ocupação difere entre o Cenário 1 e o Cenário 2**, considerando FORA quando não alocados; incluem previstos exclusivos de cada cenário e chamados T1/T2 com modalidade alterada. Composição: 50 FORA→AMPLA (48 somente do Cenário 2 + os 2 chamados excedentes de Juazeiro), 41 AMPLA→NEGRO, 39 NEGRO→FORA, 6 AMPLA→FORA, 5 PCD→FORA, 3 AMPLA→PCD e 2 NEGRO→PCD (50 + 41 + 39 + 6 + 5 + 3 + 2 = 146).
- **Interseção de apenas 20 candidatos** (18 em Fortaleza, 1 em Juazeiro do Norte e 1 em Sobral): 126 candidatos são exclusivos do Grupo D e 126 são exclusivos da comparação T3. Além disso, os **44 de “perdem oportunidade em reserva”** da comparação (39 NEGRO→FORA + 5 PCD→FORA) também não se confundem com os **44 de “deslocamento de reserva”** do Grupo D, embora tenham o mesmo total por coincidência.

## Fontes documentais

- **Edital SEAS nº 01/2024** (`Listas/Edital_SEAS.pdf`): regras do certame, item 74 (reserva de negros), dispositivos de PcD (itens 61, 63, 67 a 71, 71.1 e 132), concorrência concomitante de duais (itens 73 e 144) e Anexo I (vagas por município e segmento).
- **Classificação Geral oficial** (`Listas/Classificação_Geral.pdf`, Edital nº 05/2026 SEAS/SPS, DOE de 27/03/2026): 2.571 habilitados, listas especiais Negro (446) e PcD (103), incluindo 12 duais.
- **T1 Oficial — Ato de Nomeação** (`Listas/T1 Oficial_Nomeação.pdf`, 09/06/2026): 494 nomeados.
- **T2 Oficial — Edital nº 12/2026 SEAS/SPS** (`Listas/T2 Oficial_Convocação .pdf`, DOE de 21/12/2026): 248 convocados para documentação.

**Diferença entre nomeação, convocação e previsão de T3:**

| Ato | Natureza | O que comprova |
|---|---|---|
| **T1 — Ato de Nomeação** | Ato oficial de nomeação | Que o candidato foi nomeado; não comprova, por si só, posse no cargo. |
| **T2 — Convocação** | Ato oficial de convocação para entrega de documentos | Que o candidato foi convocado para documentação; **não é nomeação nem posse**. |
| **T3 — previsão (não publicada)** | Simulação analítica deste projeto | Apenas quem seria necessário chamar para completar as vagas de cada município; **não é ato oficial** e não representa nomeação, convocação, posse ou ocupação efetiva/definitiva. |

- O projeto auxiliar (`C:\Users\Samuel\Desktop\classificacao-cod10-fortaleza`) foi usado apenas para conferência e localização de 8 marcações de "desistente" sem prova documental nos PDFs; a projeção "T2 — RECONSTRUÍDA" do auxiliar não foi usada como ato oficial.
- **T3 (previsão):** não há PDF oficial de T3 em `Listas/`; as duas previsões foram construídas a partir das mesmas fontes oficiais (Edital, Classificação Geral, T1 e T2) e do modelo de referência já existente, sem alterar os PDFs nem o projeto auxiliar.

## Preservação, backups e publicação

- Os PDFs em `Listas/` e o projeto auxiliar não foram modificados em nenhuma fase (hashes conferidos). Não houve instalação de dependências de runtime do site; o site continua estático, sem servidor ou biblioteca externa. O Graphify é ferramenta de desenvolvimento (skill do OpenCode + pacote Python `graphifyy`), não dependência da página publicada.
- A publicação no GitHub (commit e push) foi autorizada expressamente na fase de padronização/Graphify/documentação, para o repositório `https://github.com/zappazero8019/ClassificacaoSeasAuditoria` (branch `main`); as fases anteriores não haviam feito commit nem push.
- Backup da fase de classificação/item 74: `backup_fase_classificacao_item74/` (`index.html.bak`, `style.css.bak`, `app.js.bak`, `data.js.bak`, `candidatos.json.bak`, `README.md.bak`), preservado.
- Backup da correção de limites municipais: `backup_fase_limites_municipais/` (`index.html`, `README.md`, `app.js`, `data.js`, `classificacao_unificada.json` e a pasta `exportacoes/` com os arquivos anteriores à correção).
- Backup da fase de explicações contextuais (tooltips): `backup_fase_tooltips/` (`index.html`, `README.md`, `css/style.css`, `js/app.js`). A melhoria visual adicionou `js/tooltips.js` e não alterou `data/`, `js/data.js`, `exportacoes/`, `Listas/` nem os backups anteriores.
- Backup da fase de previsão da T3: `backup_fase_t3_cenarios/` (fontes do site, os 15 CSVs + 2 JSONs originais de `exportacoes/` e hashes dos 4 PDFs oficiais e do projeto auxiliar, conferidos antes das alterações). A fase T3 adicionou `js/t3_data.js`, `js/t3.js`, `scripts/gerar_t3.py`, `scripts/testar_t3.py` e `scripts/testes_t3_navegador.js`, atualizou `index.html`, `css/style.css`, `js/app.js`, `js/tooltips.js`, `README.md` e as exportações; não alterou `data/`, `js/data.js`, `Listas/`, PDFs, projeto auxiliar nem backups anteriores.

## Graphify — conhecimento do projeto

### Obrigatoriedade de uso

O arquivo `AGENTS.md` (raiz) torna o uso do Graphify **obrigatório no início de toda nova tarefa ou sessão de trabalho** neste projeto, antes de qualquer alteração no código, dados, documentação ou estrutura. O procedimento é: (1) ler as instruções da skill `graphify`; (2) examinar a estrutura e o estado atual do projeto; (3) gerar ou atualizar o grafo; (4) consultar o grafo para identificar dependências e componentes afetados; (5) apresentar uma síntese do impacto; (6) somente então iniciar as alterações autorizadas. Se a skill não estiver disponível, a tarefa deve ser interrompida e o problema informado; não se deve simular o Graphify nem afirmar que ele foi usado sem os artefatos em `graphify-out/`.

### Instalação e configuração

- **Skill:** `graphify` do OpenCode, instalada em `C:\Users\Samuel\.config\opencode\skills\graphify` (versão `0.9.111` em `.graphify_version`), com `SKILL.md` e `references/`.
- **Pacote Python:** `graphifyy==0.9.111` (Python 3.14), atualizado nesta fase para casar com a versão da skill. CLI: `py -X utf8 -m graphify ...` (os executáveis `graphify.exe`/`graphify-mcp.exe` ficam na pasta `Scripts` do Python, fora do `PATH`).
- **Corpus (`.graphifyignore`):** somente código-fonte, documentação e configuração — 9 arquivos: `js/app.js`, `js/t3.js`, `js/tooltips.js`, `scripts/gerar_t3.py`, `scripts/testar_t3.py`, `scripts/testes_t3_navegador.js`, `AGENTS.md`, `README.md` e `index.html` (~49 mil palavras). Ficam **fora** do grafo os backups (`backup_*/`), os PDFs oficiais (`Listas/`, `*.pdf`), as bases e exportações (`data/`, `exportacoes/`), os dados gerados `js/data.js` e `js/t3_data.js` e a própria pasta `graphify-out/`, para evitar dados pessoais e ruído.
- **Artefatos versionados:** `graphify-out/graph.json`, `GRAPH_REPORT.md`, `graph.html`, `manifest.json`, `cost.json` e `.graphify_labels.json`. São locais e ignorados pelo Git: `graphify-out/cache/`, `.graphify_python` e `.graphify_root` (caminho absoluto da máquina).
- **Observação:** a skill alerta para não executar `graphify install` neste ambiente, pois pode sobrescrever ou rebaixar a skill já instalada.

### Atualização do grafo

- **Somente código alterado e grafo existente:** `py -X utf8 -m graphify update .` (re-extração estrutural, sem LLM).
- **Documentação (`README.md`, `AGENTS.md`), HTML (`index.html`), primeiro build ou mudança de escopo:** executar o fluxo completo da skill (detecção, extração AST + extração semântica por subagente, build/cluster, rotulagem das comunidades, exportação HTML e manifesto), conforme `SKILL.md` e `references/update.md`.
- **Nunca editar `graphify-out/graph.json` manualmente** e não remover grafos existentes sem necessidade.
- Os números atualizados de nós, arestas, comunidades, god nodes e conexões surpreendentes ficam em `graphify-out/GRAPH_REPORT.md`; `graph.html` é a visualização interativa (abre sem servidor).

### Consulta às relações e dependências antes das alterações

```powershell
py -X utf8 -m graphify query "<pergunta>"   # busca em linguagem natural no grafo
py -X utf8 -m graphify explain "<nó>"       # explicação de um nó e vizinhos
py -X utf8 -m graphify affected "<nó>"      # nós impactados por um nó (traversal reverso)
py -X utf8 -m graphify god-nodes            # nós mais conectados (hubs)
py -X utf8 -m graphify path "A" "B"         # menor caminho entre dois nós
```

### Como verificar se o Graphify foi executado

- `graphify-out/graph.json`, `graphify-out/GRAPH_REPORT.md`, `graphify-out/graph.html` e `graphify-out/manifest.json` existem e têm data/hora coerente com a tarefa;
- `graphify-out/manifest.json` lista os 9 arquivos indexados com `mtime` e hashes `ast_hash`/`semantic_hash`;
- `graphify-out/GRAPH_REPORT.md` traz o resumo do corpus, o total de nós/arestas, as comunidades e o custo de tokens;
- `py -X utf8 -m graphify query "<pergunta>"` retorna nós do grafo atual;
- `graphify-out/graph.html` abre a visualização interativa sem servidor.

## Pendências e limitações

1. **Precedência entre reservas para duais PcD e Negro:** não inequívoca no edital; o modelo de referência e o cenário alternativo estão disponíveis, mas a definição compete à Administração/CEV.
2. **Dois chamados excedentes em Juazeiro do Norte (pedidos 10178 e 26382, CG 108 e 109):** chamados em T2/AMPLA, mas fora das 142 vagas de Juazeiro do Norte e sem lista especial; ausente justificativa oficial nos documentos analisados.
3. **Oito marcações de desistência apenas no projeto auxiliar:** Fortaleza 418, 13219, 1577, 19466, 20416, 6640, 16945; Sobral 4559. Sem prova documental; a base os mantém e sinaliza.
4. **Cota feminina de 25% por segmento:** não auditada por ausência de sexo/gênero nas fontes; não houve inferência.
5. **T2 não é nomeação nem posse:** o status "CONVOCADO (T2)" não deve ser lido como nomeado ou empossado.
6. **Mérito de heteroidentificação e avaliação biopsicossocial:** não reavaliado; usa-se o pertencimento às listas especiais oficiais.
7. **Limite da reconstrução:** os grupos A–D são indicadores analíticos de auditoria, não declaração de ilegalidade nem conclusão sobre situação funcional ou posse.
8. **T3 não publicada:** as listas dos Cenários 1 e 2 são previsões analíticas; não representam nomeação, convocação, posse ou ocupação efetiva/definitiva. Data e número efetivos de uma futura T3 não são conhecidos.
9. **Cenário 2 — método observado da SEAS:** a fila por CG dentro de cada bloco/lista especial reproduz integralmente T1/T2 (494 + 248 nomes), mas o algoritmo interno da SEAS não é explicitado nos atos e não há garantia de que o mesmo padrão seja mantido na T3. A omissão dos 8 candidatos marcados apenas no auxiliar é reproduzida como padrão observado (lacunas nos PDFs de T1/T2), sem prova documental da causa.
10. **Cenário 1 — hipóteses declaradas:** duais PcD + Negro seguem a hipótese Ampla → Negro → PcD (alternativa Ampla → PcD → Negro preservada em `exportacoes/sensibilidade_duais_pcd_primeiro.csv`); os 8 candidatos marcados como desistentes apenas no auxiliar permanecem elegíveis por ausência de prova documental. Os 2 chamados excedentes de Juazeiro do Norte permanecem como FORA no Cenário 1 e ocupam AMPLA (posições 97/98) no Cenário 2.
11. **Regra PcD dentro do corte da ampla:** não há dispositivo do edital equivalente ao item 74 para PcD; a regra “PcD no corte da ampla ocupa AMPLA e não consome a reserva PcD” é extensão analítica declarada do modelo de referência, a confirmar com a Administração/CEV (ver [Auditoria complementar dos pontos pendentes](#auditoria-complementar-dos-pontos-pendentes)).
12. **Ordenação manual da classificação principal:** as opções `pedido`, `nome`, `nota`, `inscricao`, `bloco` e `situacao` (e o clique nos cabeçalhos) misturam os blocos AD/NEG/PcD/FORA; é comportamento de exibição conhecido e documentado, sem efeito sobre CG, notas, alocação ou arquivos estáticos de exportação.
