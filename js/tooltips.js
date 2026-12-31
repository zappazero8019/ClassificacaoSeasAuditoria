// Explicações contextuais (tooltips) da interface Aprovados.
// Não altera dados, cálculos ou critérios de classificação.

(function () {
    'use strict';

    const TEXTOS = {
        // Metodologia, limites e termos gerais
        reconstrucao_analitica: 'Reconstrução analítica da ocupação das vagas com base no item 74 do edital e no modelo de referência Ampla → Negro → PcD. Não substitui os atos oficiais T1/T2.',
        modelo_referencia: 'Modelo adotado na tabela, contadores e exportações principais: primeiro a ampla concorrência, depois a reserva de negros e por último a reserva PcD. É uma hipótese metodológica declarada para a reconstrução do item 74.',
        modelo_alternativo: 'Cenário de sensibilidade que inverte a precedência das reservas para candidatos com dupla reserva PcD + Negro (Ampla → PcD → Negro). Serve para medir o impacto da pendência interpretativa e não altera o modelo de referência.',
        cenarios_duais: 'Cenários testados para candidatos com dupla reserva PcD + Negro. O edital garante a concorrência concomitante, mas não fixa de modo inequívoco a precedência entre as reservas.',
        cenario_alternativo: 'Resultado do candidato no cenário alternativo (Ampla → PcD → Negro). Vale para duais PcD + Negro; nos demais casos, não há alteração em relação ao modelo de referência.',
        concorrencia_dual: 'Indica candidato que concorre simultaneamente às reservas PcD e Negro. O edital garante a concorrência concomitante, mas a precedência entre as reservas é tratada como hipótese metodológica, com cenários alternativos a confirmar.',
        limites_municipais: 'Cada município é avaliado exclusivamente contra as próprias vagas: Fortaleza 680 (510 ampla, 136 negros, 34 PcD); Juazeiro do Norte 142 (107/28/7); Sobral 142 (107/28/7). O total consolidado de 964 vagas não é usado como limite individual.',
        vagas_consolidado: 'Total consolidado das três cidades: 964 vagas (724 ampla, 192 negros, 48 PcD). Esse total aparece apenas em indicadores consolidados; cada município mantém o próprio limite de vagas.',
        vagas_total_municipio: 'Total de vagas do município selecionado e sua distribuição entre ampla concorrência, reserva de negros e reserva PcD. O limite é sempre municipal.',
        reconstrucao_item74: 'Reconstrução analítica da ocupação das vagas sob o item 74 do edital, segundo o modelo de referência Ampla → Negro → PcD. É uma simulação de auditoria e não substitui os atos oficiais.',
        aplicacao_item74: 'Regra do item 74 do edital: candidato negro aprovado dentro do número de vagas da ampla concorrência não é computado para o preenchimento das vagas reservadas a candidatos negros.',
        t1_t2_auditoria: 'T1 é o ato oficial de nomeação; T2 é o ato oficial de convocação para documentação, não de nomeação nem de posse. A ausência em T1/T2 não prova desistência.',

        // Situações individuais e atos oficiais
        dentro_vagas: 'Indica que o candidato está dentro do limite exclusivo de vagas do próprio município, considerando a classificação reconstruída e a modalidade de ocupação atribuída. Fortaleza tem 680 vagas; Juazeiro do Norte e Sobral têm 142 vagas cada.',
        fora_vagas: 'Indica que a posição do candidato ultrapassa o limite exclusivo de vagas do próprio município na classificação reconstruída.',
        situacao_dentro_sem_chamado: 'O candidato está dentro do limite de vagas do seu município na reconstrução, mas não consta nos atos oficiais T1/T2. A ausência não significa, por si só, desistência.',
        chamado_excedente: 'Indica candidato que consta em T1/T2, mas cuja posição está fora do limite de vagas considerado para o seu município na reconstrução. O chamado é preservado como ato oficial, mas não ocupa vaga na simulação.',
        nao_contemplado: 'Indica que o candidato não consta nos atos oficiais T1 ou T2 utilizados na auditoria. Isso não significa, por si só, que tenha desistido do concurso.',
        t1: 'T1 corresponde ao ato oficial de nomeação. A presença em T1 não comprova, por si só, posse no cargo.',
        t2: 'T2 corresponde ao ato oficial de convocação para entrega de documentos. Não é, por si só, ato de nomeação nem de posse.',
        situacao_documental: 'Situação do candidato nos atos oficiais considerados: nomeado em T1, convocado em T2 ou não contemplado em T1/T2.',
        status_oficial: 'Situação do candidato nos atos oficiais T1/T2 preservados na auditoria.',
        situacao_limite_municipal: 'Indica se o candidato está dentro ou fora do limite de vagas do seu município na reconstrução, incluindo “sem chamado” ou “chamado excedente” quando aplicável.',

        // Vagas, modalidades e colunas
        habilitados_cg: 'Total de candidatos habilitados na Classificação Geral oficial do município, em todas as modalidades de inscrição.',
        classificacao_geral: 'Posição do candidato na Classificação Geral oficial do município.',
        ocupacao_reconstruida: 'Modalidade de ocupação atribuída pela reconstrução do item 74. Pode diferir do segmento de inscrição e do bloco oficial T1/T2.',
        posicao_modalidade: 'Posição do candidato dentro da modalidade de ocupação reconstruída, em relação ao total de vagas dessa modalidade no município.',
        limite_municipal: 'Limite de vagas usado para avaliar o candidato: exclusivamente o total do seu município (Fortaleza 680; Juazeiro do Norte 142; Sobral 142), com as cotas de ampla, negros e PcD.',
        modalidade_inscricao: 'Modalidade em que o candidato se inscreveu (Ampla, Negro, PcD ou PcD e Negro), conforme as listas oficiais.',
        bloco_oficial: 'Bloco em que o candidato aparece nos atos oficiais T1/T2 (Ampla, Negro ou PcD), com a classe indicada. É diferente da modalidade de ocupação reconstruída.',
        inscricao_ampla: 'Segmento de inscrição: ampla concorrência.',
        inscricao_negra: 'Segmento de inscrição: reserva de negros.',
        inscricao_pcd: 'Segmento de inscrição: reserva PcD.',
        inscricao_dual: 'Segmento de inscrição: concorrência simultânea nas reservas PcD e Negro.',
        oc_ampla: 'Ocupação reconstruída: vaga de ampla concorrência.',
        oc_negra: 'Ocupação reconstruída: vaga reservada a candidatos negros.',
        oc_pcd: 'Ocupação reconstruída: vaga reservada a candidatos com deficiência (PcD).',
        oc_fora: 'Fora das vagas do município na reconstrução do item 74.',
        quota_ampla: 'Vagas de ampla concorrência no município e quantos chamados T1/T2 já estão alocados nelas na reconstrução.',
        quota_negra: 'Vagas da reserva de negros no município e quantos chamados T1/T2 já estão alocados nelas na reconstrução.',
        quota_pcd: 'Vagas da reserva PcD no município e quantos chamados T1/T2 já estão alocados nelas na reconstrução.',
        cobertura_vagas: 'Mostra, para cada modalidade, o total de vagas do município, quantos chamados T1/T2 estão alocados nelas e quantas ainda estão sem chamado na simulação.',

        // Colunas da tabela
        col_cg: 'Posição do candidato na Classificação Geral oficial do município. Clique para ordenar.',
        col_inscricao: 'Modalidade em que o candidato se inscreveu (Ampla, Negro, PcD ou PcD e Negro). Clique para ordenar.',
        col_bloco: 'Bloco em que o candidato aparece nos atos oficiais T1/T2 (Ampla, Negro ou PcD), com a classe indicada. Clique para ordenar.',
        col_ocupacao: 'Modalidade de ocupação atribuída pela reconstrução do item 74, que pode diferir da inscrição e do bloco oficial. Clique para ordenar.',
        col_situacao: 'Situação do candidato nos atos oficiais T1/T2 e no limite de vagas do seu município. Clique para ordenar.',
        col_alertas: 'Sinais de auditoria e tags explicativas associados ao candidato (grupos A–D, divergências, duais etc.).',
        col_detalhes: 'Abre a ficha completa do candidato com inscrição, atos oficiais, reconstrução e alertas.',

        // Auditoria e grupos
        negro_nota_ampla: 'Indica candidato negro que alcançou classificação dentro do corte de vagas da ampla concorrência. Conforme o item 74, ele não é computado para o preenchimento da reserva de negros.',
        pcd_nota_ampla: 'Indica candidato inscrito na reserva PcD que alcançou classificação dentro do corte de vagas da ampla concorrência; na reconstrução, ocupa vaga de ampla.',
        potencialmente_prejudicado: 'Indicador analítico de possível prejuízo apontado pela comparação entre a distribuição oficial (T1/T2) e a reconstrução do item 74. Não é declaração definitiva de ilegalidade nem conclusão sobre posse ou situação funcional.',
        salto_ordem: 'Indica situação em que a comparação entre posições e candidatos chamados sugere possível quebra da ordem de classificação ou deslocamento que merece conferência. É um sinal de auditoria, não uma irregularidade comprovada.',
        deslocamento_reserva: 'Indica que a alocação de um candidato em modalidade reservada pode ter alterado a posição ou a oportunidade de outro candidato na respectiva reserva, merecendo conferência.',
        grupo_a: 'Grupo A: candidatos negros com nota suficiente para a ampla que foram chamados em bloco reservado de negros. Sinal de auditoria sobre possível uso indevido da reserva; não é conclusão definitiva.',
        grupo_b: 'Grupo B: candidatos PcD com nota suficiente para a ampla que foram chamados em bloco reservado PcD. Sinal de auditoria sobre possível uso indevido da reserva; não é conclusão definitiva.',
        grupo_c: 'Grupo C (A+B): chamadas em bloco reservado de candidatos com nota para a ampla, potencialmente ocupando reserva de forma indevida. Indicador analítico, não irregularidade comprovada.',
        grupo_d: 'Grupo D: possíveis prejudicados apontados pela comparação entre atos oficiais e reconstrução — candidatos dentro das vagas do seu município, sem chamado em T1/T2, à frente de chamado na mesma modalidade (salto de ordem) ou próximos da reserva deslocados (deslocamento de reserva).',
        sinais_auditoria: 'Resumo dos principais sinais de auditoria do município: notas de ampla, grupos A–D, divergências entre ato oficial e reconstrução e candidatos com dupla reserva.',
        bloco_difere_ocupacao: 'Indica que o bloco oficial T1/T2 difere da modalidade de ocupação atribuída na reconstrução do item 74.',
        inscricao_ocupacao_diferente: 'Indica que o segmento de inscrição do candidato difere da modalidade de ocupação atribuída na reconstrução do item 74.',
        sub_judice: 'Condição registrada na base oficial como SUB JUDICE. A auditoria preserva o dado sem avaliar o mérito judicial.',
        desistente_auxiliar: 'Marcação de desistência encontrada apenas no projeto auxiliar, sem prova documental nos PDFs oficiais. Por isso o dado oficial é preservado e apenas sinalizado.',
        grafia_divergente: 'O nome no ato oficial T1/T2 difere da grafia da Classificação Geral. A auditoria preserva as duas grafias.',
        lista_negra: 'Indica se o candidato se inscreveu na reserva de negros (eNegro), conforme as listas oficiais.',
        lista_pcd: 'Indica se o candidato se inscreveu na reserva PcD (ePcD), conforme as listas oficiais.',
        classe_especial_negra: 'Posição do candidato na lista especial de negros, quando constante.',
        classe_especial_pcd: 'Posição do candidato na lista especial PcD, quando constante.',

        // Filtros
        filtro_dentro_vagas: 'Seleciona candidatos dentro do limite de vagas do município da aba ativa (Fortaleza 680; Juazeiro do Norte 142; Sobral 142), conforme a classificação reconstruída.',
        filtro_oc_ampla: 'Seleciona candidatos cuja ocupação reconstruída é na ampla concorrência.',
        filtro_oc_negra: 'Seleciona candidatos cuja ocupação reconstruída é na reserva de negros.',
        filtro_oc_pcd: 'Seleciona candidatos cuja ocupação reconstruída é na reserva PcD.',
        filtro_t1: 'Seleciona candidatos que constam no ato oficial T1 (nomeação).',
        filtro_t2: 'Seleciona candidatos que constam no ato oficial T2 (convocação para documentação; não é nomeação nem posse).',
        filtro_nao_contemplado: 'Seleciona candidatos que não constam nos atos oficiais T1 nem T2. A ausência não prova desistência.',
        filtro_negro_nota_ampla: 'Seleciona candidatos negros que alcançaram classificação dentro do corte de vagas da ampla concorrência; conforme o item 74, não são computados na reserva de negros.',
        filtro_pcd_nota_ampla: 'Seleciona candidatos PcD que alcançaram classificação dentro do corte de vagas da ampla concorrência.',
        filtro_modalidade_diferente: 'Seleciona candidatos cujo bloco oficial T1/T2 difere da modalidade de ocupação reconstruída pelo item 74.',
        filtro_potencialmente_prejudicado: 'Seleciona candidatos do Grupo D: possíveis prejudicados apontados pela comparação entre atos oficiais e reconstrução. Indicador analítico, não declaração de ilegalidade.',
        filtro_dual: 'Seleciona candidatos que concorrem simultaneamente às reservas PcD e Negro.',

        // Exportações
        export_completa_csv: 'Arquivo CSV com os 2.571 candidatos e todos os campos oficiais, reconstruídos e de auditoria.',
        export_completa_json: 'Arquivo JSON com a base completa dos 2.571 candidatos, incluindo os mesmos campos do CSV.',
        export_negros_ampla: 'Lista dos candidatos negros com classificação dentro do corte da ampla concorrência; conforme o item 74, não são computados na reserva de negros.',
        export_pcd_ampla: 'Lista dos candidatos PcD com classificação dentro do corte da ampla concorrência.',
        export_grupo_a: 'Grupo A: candidatos negros com nota de ampla chamados em bloco reservado de negros.',
        export_grupo_b: 'Grupo B: candidatos PcD com nota de ampla chamados em bloco reservado PcD.',
        export_grupo_c: 'Grupo C (A+B): chamadas em bloco reservado de candidatos com nota para a ampla, potencialmente ocupando reserva de forma indevida. Indicador analítico.',
        export_grupo_d: 'Grupo D: possíveis prejudicados (salto de ordem e deslocamento de reserva) apontados pela comparação entre atos oficiais e reconstrução.',
        export_sucessores: 'Subconjunto do Grupo D com os próximos candidatos da reserva deslocados por chamadas dos Grupos A/B.',
        export_comparacao: 'Comparação entre os 742 chamados em T1/T2 e a ocupação reconstruída pelo item 74, com bloco oficial e modalidade.',
        export_duais: 'Os 12 candidatos com dupla reserva PcD + Negro e os dois cenários de precedência testados.',
        export_sensibilidade: 'Cenário alternativo Ampla → PcD → Negro para duais, com as linhas em que há diferença de modalidade ou posição.',
        export_mudancas_modalidade: 'Candidatos cujo segmento de inscrição difere da modalidade de ocupação reconstruída.',
        export_mudancas_bloco: 'Chamados em T1/T2 cujo bloco oficial difere da ocupação reconstruída.',
        export_chamados_fora: 'Os 2 chamados em T1/T2 fora da alocação das 142 vagas de Juazeiro do Norte na reconstrução.',
        export_resumo_vagas: 'Resumo de vagas, chamados alocados, sem chamado e cobertura por município e modalidade; o total consolidado das três cidades aparece na linha GLOBAL.',
        export_resumo_auditoria: 'Resumo em JSON de vagas, flags e contagens por município e totais consolidados.',

        // Previsão da T3 — comparação de cenários
        t3_ordem_blocos: 'Ordem de exibição das listas da T3: 1) AMPLA CONCORRÊNCIA (AD); 2) NEGROS (NEG); 3) PESSOAS COM DEFICIÊNCIA (PcD); e, ao final, os chamados excedentes FORA. Dentro de cada bloco, a nota é decrescente (Classificação Geral crescente). É ordem de apresentação, não critério de alocação.',
        t3_cenario1: 'Cenário 1 — T3 correta (aplicação do edital, item 74). Previsão construída pela Classificação Geral e desempates, aplicando o item 74 (negro dentro do corte da ampla ocupa ampla e não consome a reserva de negros), preenchendo as reservas com os elegíveis seguintes e seguindo as regras de PcD. Para duais PcD + Negro usa a hipótese declarada Ampla → Negro → PcD, com o cenário alternativo preservado nas exportações. É previsão não publicada.',
        t3_cenario2: 'Cenário 2 — T3 pelo método observado da SEAS. Reproduz o que os atos T1/T2 efetivamente mostram: filas/blocos paralelos (AD pela Classificação Geral; reserva de negros pela lista especial de negros; PcD pela lista especial PcD), com precedência observada AD → NEGRO → PCD, saltando quem já foi chamado e continuando cada bloco após o último chamado em T2 até completar a cota restante. Não aplica automaticamente o item 74 quando isso contraria o observado. É previsão não publicada.',
        t3_previsto_nao_publicado: 'A T3 ainda não foi publicada oficialmente. Tudo o que aparece como T3 é previsão analítica, não nomeação, convocação, posse ou ocupação efetiva.',
        t3_previsto: 'Previsto para a T3 neste cenário. É previsão não publicada oficialmente; não representa nomeação, convocação, posse ou ocupação efetiva da vaga.',
        t3_chamado_excedente: 'Candidato que consta em ato oficial T2, mas cuja chamada ultrapassa as vagas do município no Cenário 1 (Juazeiro do Norte). O ato oficial é preservado, mas o candidato não ocupa vaga na alocação das vagas municipais e aparece ao final, como FORA.',
        t3_metodologia: 'Abre o resumo das regras aplicadas, das premissas explícitas não comprovadas e das incertezas e limites de cada cenário.',
        t3_consolidado: 'Soma dos três municípios (Fortaleza, Juazeiro do Norte e Sobral) usada apenas como indicador consolidado. Cada município mantém limite próprio de vagas; o total de 964 vagas nunca é usado como limite individual.',
        t3_col_cg: 'Posição do candidato na Classificação Geral oficial do município. A Classificação Geral e os desempates são preservados em todos os cenários e não mudam com o filtro ou com a ordem de exibição.',
        t3_col_ordem: 'Número de ordem de exibição na lista do município: blocos AD → NEG → PcD e, ao final, FORA; dentro do bloco, posição crescente na modalidade (nota decrescente). É ordem de apresentação, não critério de alocação.',
        t3_col_inscricao: 'Modalidade de inscrição do candidato nas listas oficiais: Ampla, Negro, PcD ou PcD e Negro (concorrência simultânea).',
        t3_col_mod_pos: 'Modalidade de ocupação no cenário e posição do candidato dentro dela (posição/total de vagas da modalidade no município), além da ordem na T3 e dentro do bloco. Em FORA, indica chamado excedente que não ocupa vaga.',
        t3_col_situacao: 'Situação do candidato no cenário: T1 — nomeado (ato oficial de nomeação); T2 — convocado (ato oficial de convocação para documentação, não é nomeação nem posse); T3 — previsto (previsão não publicada); FORA — chamado excedente que não ocupa vaga na alocação.',
        t3_col_sit_oficial: 'Situação do candidato nos atos oficiais T1/T2: T1 — nomeado; T2 — convocado para documentação; ou não contemplado em T1/T2. A ausência em T1/T2 não prova desistência.',
        t3_col_regra: 'Regra aplicada no cenário e justificativa da inclusão ou da posição do candidato, com a posição na Classificação Geral, a modalidade e o critério de fila/bloco.',
        t3_col_c1: 'Resultado no Cenário 1 (aplicação correta do edital, item 74): situação, modalidade de ocupação, posição na modalidade e ordem na T3.',
        t3_col_c2: 'Resultado no Cenário 2 (método observado da SEAS): situação, modalidade de ocupação, posição na modalidade e ordem na T3.',
        t3_col_diferencas: 'Grupos objetivos em que o candidato se enquadra na comparação C1 × C2 e resumo da diferença. Um candidato diferente não é automaticamente classificado como prejudicado.',
        t3_regra_aplicada: 'Regra que explica a situação do candidato neste cenário (por exemplo, item 74, continuidade da fila/bloco, chamado oficial T1/T2 ou chamado excedente).',
        t3_justificativa: 'Justificativa objetiva da inclusão ou da posição do candidato neste cenário, sem juízo de mérito sobre situações individuais.',
        t3_posicao_modalidade: 'Posição do candidato dentro da modalidade de ocupação no município (posição/total de vagas da modalidade). O total é sempre a cota do próprio município.',
        t3_ordem_t3: 'Sequência do candidato entre os previstos para a T3 neste cenário (ordem geral no município e ordem dentro do bloco de ocupação). Não é número de chamada oficial.',
        t3_modalidade_ocupacao: 'Modalidade de ocupação no cenário: AMPLA (AD), NEGRO (NEG), PCD (PcD) ou FORA. Pode diferir da modalidade de inscrição e do bloco oficial T1/T2.',
        t3_situacao: 'Situação do candidato neste cenário: T1 (nomeado), T2 (convocado para documentação), T3 (previsto, não publicado) ou FORA (chamado excedente).',
        t3_fora_comparacao: 'Candidato fora da alocação das vagas do município neste cenário (não ocupa vaga nem está previsto na T3).',
        t3_vagas: 'Total de vagas do município e distribuição por modalidade: Fortaleza 680 (510 AD, 136 NEG, 34 PcD); Juazeiro do Norte 142 (107/28/7); Sobral 142 (107/28/7). Limite exclusivo do município.',
        t3_ocupadas_antes: 'Vagas já ocupadas antes da T3 pelos chamados T1/T2 efetivamente alocados neste cenário, por modalidade. No Cenário 1, negros dentro do corte da ampla ocupam ampla; no Cenário 2, os chamados seguem o bloco oficial observado.',
        t3_restantes: 'Vagas que faltam preencher antes da T3, por modalidade: total de vagas do município menos as ocupadas antes da T3 neste cenário.',
        t3_previstas: 'Vagas que a previsão da T3 preenche neste cenário, por modalidade. Previsão não publicada; não é ocupação efetiva ou definitiva.',
        t3_total_final: 'Total de vagas preenchidas ao final da projeção (ocupadas antes da T3 + previstas na T3). É preenchimento projetado, não ocupação efetiva ou definitiva.',
        t3_nao_preenchidas: 'Vagas que permanecem sem preenchimento na projeção, com o motivo indicado por modalidade (por exemplo, ausência de candidatos elegíveis suficientes).',
        t3_duais: 'Candidato com dupla reserva PcD + Negro (concorrência simultânea). O edital garante a concorrência concomitante, mas não fixa precedência inequívoca entre as reservas; por isso a hipótese adotada é declarada e o cenário alternativo é preservado.',
        t3_comp_filtro_grupo: 'Filtra a comparação por grupo objetivo: previstos nos dois cenários, somente em um deles, modalidade alterada, oportunidade em reserva, diferença de ordem na T3 ou chamados T1/T2 com modalidade alterada. Os grupos podem se sobrepor.',
        t3_comp_todos: 'Todos os candidatos da comparação individual entre os cenários (previstos em ao menos um cenário ou chamados T1/T2 com modalidade alterada).',
        t3_comp_ambos: 'Candidatos previstos para a T3 nos dois cenários (Cenário 1 e Cenário 2).',
        t3_comp_somente_c1: 'Candidatos previstos para a T3 somente no Cenário 1 (aplicação correta do edital) e não previstos no Cenário 2.',
        t3_comp_somente_c2: 'Candidatos previstos para a T3 somente no Cenário 2 (método observado da SEAS) e não previstos no Cenário 1.',
        t3_comp_muda_modalidade: 'Candidatos cuja modalidade de ocupação difere entre o Cenário 1 e o Cenário 2 (inclui previstos e já chamados em T1/T2).',
        t3_comp_perde_reserva: 'Previstos para a T3 somente no Cenário 1 que ocupam vaga reservada (NEGRO ou PCD) no Cenário 1 e ficam FORA da alocação no Cenário 2. É diferença objetiva entre os cenários, não conclusão automática de prejuízo.',
        t3_comp_ganha_reserva: 'Previstos para a T3 somente no Cenário 2 que ocupam vaga reservada (NEGRO ou PCD) no Cenário 2 e ficam FORA da alocação no Cenário 1. Nesta previsão, esse grupo tem 0 candidatos: quem ganha vaga no Cenário 2 ocupa AMPLA.',
        t3_comp_difere_ordem: 'Candidatos previstos para a T3 nos dois cenários cuja ordem geral na T3 difere entre o Cenário 1 e o Cenário 2.',
        t3_comp_chamados_alt: 'Candidatos já chamados em T1/T2 cuja modalidade de ocupação difere entre o Cenário 1 e o Cenário 2. O chamado oficial T1/T2 é preservado; muda a modalidade que ocupa (ou FORA, no Cenário 1, para os 2 chamados excedentes de Juazeiro do Norte).',
        t3_comp_diferenca_objetiva: 'Descrição objetiva da diferença entre os cenários para o candidato, sem juízo de valor ou conclusão automática de prejuízo.',
        t3_comp_nao_prejudicado: 'A comparação apresenta diferenças objetivas entre os cenários e não classifica automaticamente todo candidato diferente como prejudicado; cada caso exige análise individual.',
        t3_preenchimento_modalidade: 'Comparação, por município e modalidade, entre vagas ocupadas antes da T3 e vagas previstas na T3 em cada cenário, com a diferença C2 − C1.',
        t3_dif_municipio: 'Quantitativos dos grupos de comparação por município e total consolidado das três cidades (soma apenas informativa, sem misturar limites municipais).',
        t3_export_lista_exibida_csv: 'Baixa um CSV (UTF-8 com BOM, separador “;”, quebra CRLF) com as linhas atualmente exibidas na lista: município selecionado, busca e filtros aplicados, na mesma ordem da tela. Não inclui linhas ocultas por filtro.',
        t3_export_lista_exibida_json: 'Baixa um JSON com as linhas atualmente exibidas na lista e os filtros aplicados, na mesma ordem da tela. Não inclui linhas ocultas por filtro.',
        t3_export_comp_exibida_csv: 'Baixa um CSV (UTF-8 com BOM, separador “;”, quebra CRLF) com os candidatos atualmente exibidos na comparação: grupo, município e busca aplicados, na mesma ordem da tela.',
        t3_export_comp_exibida_json: 'Baixa um JSON com os candidatos atualmente exibidos na comparação e os filtros aplicados, na mesma ordem da tela.',
        t3_export_c1_csv: 'Arquivo CSV com a lista completa do Cenário 1 (três cidades, T1/T2 ocupantes, previstos T3 e chamados excedentes FORA), ordenada por município, blocos AD → NEG → PcD → FORA e posição no bloco.',
        t3_export_c1_json: 'Arquivo JSON com a lista completa do Cenário 1, indicadores e metodologia, na mesma ordem do CSV.',
        t3_export_c2_csv: 'Arquivo CSV com a lista completa do Cenário 2 (três cidades, T1/T2 ocupantes e previstos T3), ordenada por município, blocos AD → NEG → PcD e posição no bloco.',
        t3_export_c2_json: 'Arquivo JSON com a lista completa do Cenário 2, indicadores e metodologia, na mesma ordem do CSV.',
        t3_export_comp_csv: 'Arquivo CSV com a comparação individual completa entre os cenários (320 candidatos), com grupos, diferenças objetivas e dados dos dois cenários.',
        t3_export_comp_json: 'Arquivo JSON com a comparação individual completa entre os cenários, incluindo grupos, resumo por município e preenchimento por modalidade.',
        t3_export_indicadores: 'Arquivo CSV com os indicadores de vagas, ocupadas antes da T3, restantes, previstas, total final e não preenchidas por cenário, município e modalidade, além da linha TOTAL consolidada.'
    };

    const DELAY_MOSTRAR = 350;
    const DELAY_OCULTAR = 80;
    const MARGEM_TELA = 8;
    const DISTANCIA_GATILHO = 8;
    const DURACAO_FIXADO = 7000;

    function iniciar() {
        const tooltip = document.getElementById('tooltipGlobal');
        if (!tooltip) return;

        let ativo = null;
        let fixado = null;
        let timerMostrar = null;
        let timerOcultar = null;
        let timerFixado = null;
        let ultimoTipoPonteiro = 'mouse';
        let ultimoFocoTeclado = 0;

        function gatilhoDe(alvo) {
            if (!alvo || typeof alvo.closest !== 'function') return null;
            return alvo.closest('[data-tooltip-key], [data-tooltip]');
        }

        function textoDoGatilho(el) {
            const chave = el.getAttribute('data-tooltip-key');
            if (chave && Object.prototype.hasOwnProperty.call(TEXTOS, chave)) {
                return TEXTOS[chave];
            }
            return el.getAttribute('data-tooltip') || '';
        }

        function cancelarMostrar() {
            if (timerMostrar) {
                clearTimeout(timerMostrar);
                timerMostrar = null;
            }
        }

        function cancelarOcultar() {
            if (timerOcultar) {
                clearTimeout(timerOcultar);
                timerOcultar = null;
            }
        }

        function cancelarFixado() {
            if (timerFixado) {
                clearTimeout(timerFixado);
                timerFixado = null;
            }
        }

        function posicionar(el) {
            const r = el.getBoundingClientRect();
            const vw = document.documentElement.clientWidth || window.innerWidth;
            const vh = document.documentElement.clientHeight || window.innerHeight;
            const tw = tooltip.offsetWidth;
            const th = tooltip.offsetHeight;

            let left = r.left + (r.width - tw) / 2;
            left = Math.max(MARGEM_TELA, Math.min(left, vw - MARGEM_TELA - tw));

            let top;
            let placement;
            const abaixo = r.bottom + DISTANCIA_GATILHO;
            const acima = r.top - DISTANCIA_GATILHO - th;

            if (abaixo + th <= vh - MARGEM_TELA) {
                placement = 'bottom';
                top = abaixo;
            } else if (acima >= MARGEM_TELA) {
                placement = 'top';
                top = acima;
            } else if ((vh - r.bottom) >= r.top) {
                placement = 'bottom';
                top = vh - MARGEM_TELA - th;
            } else {
                placement = 'top';
                top = MARGEM_TELA;
            }
            top = Math.max(MARGEM_TELA, Math.min(top, vh - MARGEM_TELA - th));

            tooltip.style.left = Math.round(left) + 'px';
            tooltip.style.top = Math.round(top) + 'px';
            tooltip.setAttribute('data-placement', placement);

            const centroGatilho = r.left + (r.width / 2);
            const seta = Math.max(12, Math.min(tw - 12, centroGatilho - left));
            tooltip.style.setProperty('--tt-arrow-left', Math.round(seta) + 'px');
        }

        function mostrar(el) {
            const texto = textoDoGatilho(el);
            if (!texto) return;

            cancelarMostrar();
            cancelarOcultar();

            if (ativo && ativo !== el) {
                ativo.removeAttribute('aria-describedby');
            }
            ativo = el;
            tooltip.textContent = texto;
            tooltip.hidden = false;
            tooltip.setAttribute('aria-hidden', 'false');
            el.setAttribute('aria-describedby', tooltip.id);
            posicionar(el);
            tooltip.classList.add('visivel');
        }

        function finalizarOcultar() {
            if (ativo) ativo.removeAttribute('aria-describedby');
            ativo = null;
            fixado = null;
            cancelarFixado();
            tooltip.classList.remove('visivel');
            tooltip.hidden = true;
            tooltip.setAttribute('aria-hidden', 'true');
            tooltip.textContent = '';
        }

        function ocultar(imediato) {
            cancelarMostrar();
            cancelarOcultar();
            if (!ativo) {
                tooltip.classList.remove('visivel');
                tooltip.hidden = true;
                tooltip.setAttribute('aria-hidden', 'true');
                return;
            }
            if (imediato) {
                finalizarOcultar();
            } else {
                timerOcultar = setTimeout(finalizarOcultar, DELAY_OCULTAR);
            }
        }

        function agendarMostrar(el) {
            if (fixado === el && !tooltip.hidden) return;
            if (ativo === el && !tooltip.hidden) return;
            if (ativo && ativo !== el && fixado !== ativo) finalizarOcultar();
            cancelarOcultar();
            cancelarMostrar();
            timerMostrar = setTimeout(function () {
                timerMostrar = null;
                mostrar(el);
            }, DELAY_MOSTRAR);
        }

        function reiniciarTimerFixado(el) {
            cancelarFixado();
            timerFixado = setTimeout(function () {
                if (fixado === el) {
                    fixado = null;
                    ocultar(true);
                }
            }, DURACAO_FIXADO);
        }

        function fixar(el) {
            cancelarMostrar();
            cancelarOcultar();
            if (fixado === el && !tooltip.hidden) {
                ocultar(true);
                return;
            }
            fixado = el;
            mostrar(el);
            reiniciarTimerFixado(el);
        }

        // Mouse / caneta: mostra com atraso curto e oculta ao sair.
        document.addEventListener('pointerover', function (ev) {
            const tipo = ev.pointerType || 'mouse';
            ultimoTipoPonteiro = tipo;
            if (tipo === 'touch') return;
            const el = gatilhoDe(ev.target);
            if (!el) return;
            if (ev.relatedTarget && el.contains(ev.relatedTarget)) return;
            if (fixado === el && !tooltip.hidden) return;
            agendarMostrar(el);
        });

        document.addEventListener('pointerout', function (ev) {
            const tipo = ev.pointerType || 'mouse';
            if (tipo === 'touch') return;
            const el = gatilhoDe(ev.target);
            if (!el) return;
            if (ev.relatedTarget && el.contains(ev.relatedTarget)) return;
            if (fixado === el) return;
            if (ativo === el) ocultar(false);
            else cancelarMostrar();
        });

        // Toque: click (após um toque sem rolagem) exibe; tocar de novo ou fora oculta.
        document.addEventListener('pointerdown', function (ev) {
            ultimoTipoPonteiro = ev.pointerType || 'mouse';
        }, true);

        // Teclado: foco por teclado mostra imediatamente; sair do foco oculta.
        // Cliques de mouse/toque que apenas focam o elemento não disparam o tooltip aqui.
        document.addEventListener('focusin', function (ev) {
            const el = gatilhoDe(ev.target);
            if (!el) return;
            if (ultimoTipoPonteiro === 'touch') return;
            let focoVisivel = true;
            try {
                focoVisivel = el.matches(':focus-visible');
            } catch (erro) {
                focoVisivel = false;
            }
            if (!focoVisivel) return;
            cancelarMostrar();
            cancelarOcultar();
            fixado = null;
            cancelarFixado();
            ultimoFocoTeclado = Date.now();
            mostrar(el);
        });

        document.addEventListener('focusout', function (ev) {
            const el = gatilhoDe(ev.target);
            if (!el || ativo !== el) return;
            if (fixado === el) return;
            ocultar(true);
        });

        document.addEventListener('click', function (ev) {
            const alvo = ev.target;
            const info = alvo && typeof alvo.closest === 'function' ? alvo.closest('.tt-info') : null;
            if (info) {
                ev.preventDefault();
                ev.stopPropagation();
                if (fixado === info && !tooltip.hidden) {
                    ocultar(true);
                    return;
                }
                // Acionado pelo teclado após o foco: o tooltip já está visível; só fixa e reinicia o tempo.
                if (ev.detail === 0 && ativo === info && !tooltip.hidden) {
                    fixado = info;
                    reiniciarTimerFixado(info);
                    return;
                }
                fixar(info);
                return;
            }
            const el = gatilhoDe(alvo);
            const toque = ultimoTipoPonteiro === 'touch' || (window.matchMedia && window.matchMedia('(hover: none)').matches);
            if (el && toque) {
                fixar(el);
                return;
            }
            if (!el && !tooltip.hidden) {
                ocultar(true);
            }
        });

        document.addEventListener('keydown', function (ev) {
            if (ev.key === 'Escape' && !tooltip.hidden) {
                ocultar(true);
            }
        });

        window.addEventListener('scroll', function () {
            if (tooltip.hidden || !ativo) return;
            // Ao tabular para um item fora da tela, o navegador rola até ele: reposiciona em vez de fechar.
            if (fixado !== ativo && document.activeElement && ativo.contains(document.activeElement) &&
                (Date.now() - ultimoFocoTeclado) < 350) {
                posicionar(ativo);
                return;
            }
            ocultar(true);
        }, true);

        window.addEventListener('resize', function () {
            if (!tooltip.hidden) ocultar(true);
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar);
    } else {
        iniciar();
    }
})();
