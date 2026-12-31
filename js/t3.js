// Previsão da T3 — interface da comparação de cenários.
// Lê T3_DADOS (js/t3_data.js, gerado por scripts/gerar_t3.py) e não altera a base oficial.
// A ordem de exibição das listas é AD -> NEG -> PcD (FORA ao final); é ordem de
// apresentação, não critério de alocação.

document.addEventListener('DOMContentLoaded', function () {
    'use strict';

    const T3 = (typeof T3_DADOS !== 'undefined') ? T3_DADOS : null;
    const raiz = document.getElementById('previsaoT3');
    const painelC1 = document.getElementById('t3PainelC1');
    const painelC2 = document.getElementById('t3PainelC2');
    if (!T3 || !T3.cenarios || !raiz || !painelC1 || !painelC2) return;

    const MUNS = ['FORTALEZA', 'JUAZEIRO DO NORTE', 'SOBRAL'];
    const MUN_LABEL = { 'FORTALEZA': 'Fortaleza', 'JUAZEIRO DO NORTE': 'Juazeiro do Norte', 'SOBRAL': 'Sobral' };
    const MUN_COD = { 'FORTALEZA': '10', 'JUAZEIRO DO NORTE': '11', 'SOBRAL': '12' };
    const BLOCOS = ['AMPLA', 'NEGRO', 'PCD'];
    const BLOCO_LABEL = {
        'AMPLA': 'Ampla concorrência (AD)',
        'NEGRO': 'Negros (NEG)',
        'PCD': 'Pessoas com deficiência (PcD)',
        'FORA': 'Fora da alocação (FORA)'
    };
    const BLOCO_CURTO = { 'AMPLA': 'AD', 'NEGRO': 'NEG', 'PCD': 'PcD', 'FORA': 'FORA' };
    const ORDEM_BLOCO = { 'AMPLA': 1, 'NEGRO': 2, 'PCD': 3, 'FORA': 4 };
    const SEG_CLASS = { 'AMPLA': 'seg-ampla', 'NEGRO': 'seg-negro', 'PCD': 'seg-pcd', 'PCD E NEGRO': 'seg-pcd-e-negro', 'FORA': 'seg-fora' };
    const CHAVE_INSCRICAO = { 'AMPLA': 'inscricao_ampla', 'NEGRO': 'inscricao_negra', 'PCD': 'inscricao_pcd', 'PCD E NEGRO': 'inscricao_dual' };
    const CHAVE_OCUPACAO = { 'AMPLA': 'oc_ampla', 'NEGRO': 'oc_negra', 'PCD': 'oc_pcd', 'FORA': 'oc_fora' };
    const CEN_ARQ = { 'C1': 't3_cenario1_aplicacao_edital', 'C2': 't3_cenario2_metodo_observado_seas' };
    const CEN_ABREV = { 'C1': 'Cenário 1', 'C2': 'Cenário 2' };
    const GRUPO_FLAG = {
        'ambos': 'ambos_t3',
        'somente_c1': 'somente_c1',
        'somente_c2': 'somente_c2',
        'muda_modalidade': 'muda_modalidade',
        'perde_reserva': 'perde_oportunidade_reserva',
        'ganha_reserva': 'ganha_oportunidade_reserva',
        'difere_ordem': 'difere_ordem_t3',
        'chamados_alt': 'chamado_modalidade_alterada'
    };
    const TAGS_COMP = [
        ['ambos_t3', 'Previstos nos dois cenários', 'tag-ok', 't3_comp_ambos'],
        ['somente_c1', 'Somente no Cenário 1', 'tag-grupo-a', 't3_comp_somente_c1'],
        ['somente_c2', 'Somente no Cenário 2', 'tag-grupo-c', 't3_comp_somente_c2'],
        ['muda_modalidade', 'Modalidade alterada', 'tag-divergencia', 't3_comp_muda_modalidade'],
        ['perde_oportunidade_reserva', 'Perde oportunidade em reserva', 'tag-prejuizo', 't3_comp_perde_reserva'],
        ['ganha_oportunidade_reserva', 'Ganha oportunidade em reserva', 'tag-ampla', 't3_comp_ganha_reserva'],
        ['difere_ordem_t3', 'Difere ordem na T3', 'tag-neutro', 't3_comp_difere_ordem'],
        ['chamado_modalidade_alterada', 'Chamado T1/T2 com modalidade alterada', 'tag-grupo-c', 't3_comp_chamados_alt'],
        ['chamado_excedente_c1', 'Chamado excedente no C1 (FORA)', 'tag-aux', 't3_chamado_excedente']
    ];

    const QUOTAS = {};
    T3.meta.municipios.forEach(function (m) { QUOTAS[m.sigla] = m.vagas; });

    const estado = {
        'C1': { municipio: 'FORTALEZA', busca: '', modalidade: 'todas', situacao: 'todas' },
        'C2': { municipio: 'FORTALEZA', busca: '', modalidade: 'todas', situacao: 'todas' }
    };
    const estadoComp = { grupo: 'todos', municipio: 'todos', busca: '' };
    let cenarioAtivo = 'C1';
    let ultimoFoco = null;

    // ------------------------------------------------------------------
    // Utilidades
    // ------------------------------------------------------------------

    function escapar(valor) {
        return String(valor == null ? '' : valor)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function normalizar(valor) {
        return String(valor == null ? '' : valor)
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .trim();
    }

    function normalizarPedido(valor) {
        const texto = normalizar(valor);
        const digitos = texto.replace(/\D/g, '');
        return digitos || texto;
    }

    function fmtNota(valor) {
        if (valor == null || valor === '') return '—';
        return Number(valor).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    }

    function fmtInt(valor) {
        if (valor == null || valor === '') return '—';
        return Number(valor).toLocaleString('pt-BR');
    }

    function fmtDelta(valor) {
        if (valor == null) return '—';
        if (valor > 0) return '+' + fmtInt(valor);
        return fmtInt(valor);
    }

    function chaveInscricao(segmento) {
        return CHAVE_INSCRICAO[segmento] || 'modalidade_inscricao';
    }

    function inscricaoBadge(segmento) {
        const classe = SEG_CLASS[segmento] || 'seg-fora';
        return '<span class="segmento-badge ' + classe + '" data-tooltip-key="' + chaveInscricao(segmento) + '">' + escapar(segmento) + '</span>';
    }

    function blocoBadge(modalidade) {
        const classe = SEG_CLASS[modalidade] || 'seg-fora';
        return '<span class="segmento-badge ' + classe + '" data-tooltip-key="' + (CHAVE_OCUPACAO[modalidade] || 'oc_fora') + '">' + escapar(modalidade) + '</span>';
    }

    function aplicarBusca(itens, busca, getNome, getPedido) {
        const consulta = normalizar(busca);
        if (!consulta) return itens;
        const digitosConsulta = consulta.replace(/\D/g, '');
        const somenteDigitos = digitosConsulta !== '' && /^[\d\s.\-\/]+$/.test(consulta);
        if (somenteDigitos) {
            const existeExato = itens.some(function (it) { return normalizarPedido(getPedido(it)) === digitosConsulta; });
            return itens.filter(function (it) {
                const ped = normalizarPedido(getPedido(it));
                return existeExato ? ped === digitosConsulta : ped.indexOf(digitosConsulta) !== -1;
            });
        }
        const digitos = consulta.replace(/\D/g, '');
        return itens.filter(function (it) {
            const nomeOk = normalizar(getNome(it)).indexOf(consulta) !== -1;
            const pedOk = digitos !== '' && normalizarPedido(getPedido(it)).indexOf(digitos) !== -1;
            return nomeOk || pedOk;
        });
    }

    // ------------------------------------------------------------------
    // CSV / JSON (mesmo formato dos arquivos estáticos)
    // ------------------------------------------------------------------

    function csvCampo(valor, coluna) {
        if (valor === null || valor === undefined) return '';
        if (typeof valor === 'boolean') return valor ? 'SIM' : 'NAO';
        if (coluna === 'nota') return Number(valor).toFixed(1);
        return String(valor);
    }

    function csvLinha(campos) {
        return campos.map(function (campo) {
            const texto = String(campo);
            return /[";\r\n]/.test(texto) ? '"' + texto.replace(/"/g, '""') + '"' : texto;
        }).join(';');
    }

    function gerarCsv(colunas, linhas) {
        const saida = [csvLinha(colunas)];
        linhas.forEach(function (linha) {
            saida.push(csvLinha(colunas.map(function (coluna) { return csvCampo(linha[coluna], coluna); })));
        });
        return '\uFEFF' + saida.join('\r\n') + '\r\n';
    }

    function baixarArquivo(nome, conteudo, mime) {
        const blob = new Blob([conteudo], { type: mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = nome;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    }

    // ------------------------------------------------------------------
    // Filtros dos cenários
    // ------------------------------------------------------------------

    function estadoCenarioEfetivo(cen, override) {
        const base = estado[cen];
        const o = override || {};
        const mun = (o.municipio !== undefined ? o.municipio : base.municipio);
        return {
            municipio: MUNS.indexOf(mun) !== -1 ? mun : 'FORTALEZA',
            busca: o.busca !== undefined ? o.busca : base.busca,
            modalidade: o.modalidade !== undefined ? o.modalidade : base.modalidade,
            situacao: o.situacao !== undefined ? o.situacao : base.situacao
        };
    }

    function filtrarCenario(cen, override) {
        const st = estadoCenarioEfetivo(cen, override);
        const universo = T3.cenarios[cen].municipios[st.municipio].lista;
        let linhas = aplicarBusca(universo.slice(), st.busca, function (r) { return r.nome; }, function (r) { return r.pedido; });
        if (st.modalidade !== 'todas') {
            linhas = linhas.filter(function (r) { return r.modalidade_ocupacao === st.modalidade; });
        }
        if (st.situacao !== 'todas') {
            if (st.situacao === 'chamados') {
                linhas = linhas.filter(function (r) { return r.situacao === 'T1' || r.situacao === 'T2'; });
            } else {
                linhas = linhas.filter(function (r) { return r.situacao === st.situacao; });
            }
        }
        return linhas;
    }

    function estadoComparacaoEfetivo(override) {
        const o = override || {};
        return {
            grupo: o.grupo !== undefined ? o.grupo : estadoComp.grupo,
            municipio: o.municipio !== undefined ? o.municipio : estadoComp.municipio,
            busca: o.busca !== undefined ? o.busca : estadoComp.busca
        };
    }

    function filtrarComparacao(override) {
        const st = estadoComparacaoEfetivo(override);
        let linhas = aplicarBusca(T3.comparacao.lista.slice(), st.busca, function (r) { return r.nome; }, function (r) { return r.pedido; });
        if (st.municipio !== 'todos' && MUNS.indexOf(st.municipio) !== -1) {
            linhas = linhas.filter(function (r) { return r.municipio === st.municipio; });
        }
        if (st.grupo !== 'todos') {
            const flag = GRUPO_FLAG[st.grupo];
            if (flag) linhas = linhas.filter(function (r) { return r[flag]; });
        }
        return linhas;
    }

    // ------------------------------------------------------------------
    // Geração das exportações (idênticas ao formato dos arquivos estáticos)
    // ------------------------------------------------------------------

    function gerarCsvCenario(cen, override) {
        return gerarCsv(T3.colunas.lista, filtrarCenario(cen, override));
    }

    function gerarObjetoCenario(cen, linhas, override) {
        const st = estadoCenarioEfetivo(cen, override);
        const meta = T3.meta.cenarios[cen];
        return {
            titulo: meta.titulo,
            cenario: cen,
            cenario_nome: meta.nome,
            municipio: st.municipio,
            filtros: { municipio: st.municipio, busca: st.busca, modalidade: st.modalidade, situacao: st.situacao },
            metodologia: meta,
            indicadores: T3.indicadores[cen],
            colunas: T3.colunas.lista,
            total_registros: linhas.length,
            lista: linhas
        };
    }

    // Mantém a convenção dos JSONs do projeto: indentação de 1 espaço, CRLF e newline final.
    function jsonProjeto(objeto) {
        return JSON.stringify(objeto, null, 1).replace(/\n/g, '\r\n') + '\r\n';
    }

    function gerarJsonCenario(cen, override) {
        const linhas = filtrarCenario(cen, override);
        return jsonProjeto(gerarObjetoCenario(cen, linhas, override));
    }

    function gerarCsvComparacao(override) {
        return gerarCsv(T3.colunas.comparacao, filtrarComparacao(override));
    }

    function gerarObjetoComparacao(linhas, override) {
        const st = estadoComparacaoEfetivo(override);
        const grupos = {};
        T3.meta.grupos_comparacao.forEach(function (g) {
            grupos[g.key] = { label: g.label, descricao: g.descricao, total: g.total };
        });
        return {
            titulo: 'Previsão da T3 — Comparação individual entre cenários (C1 × C2)',
            municipio: st.municipio === 'todos' ? 'TODOS' : st.municipio,
            filtros: { municipio: st.municipio === 'todos' ? 'TODOS' : st.municipio, grupo: st.grupo, busca: st.busca },
            grupos: grupos,
            colunas: T3.colunas.comparacao,
            total_registros: linhas.length,
            preenchimento_por_modalidade: T3.comparacao.preenchimento_por_modalidade,
            resumo_por_municipio: T3.comparacao.por_municipio,
            lista: linhas
        };
    }

    function gerarJsonComparacao(override) {
        const linhas = filtrarComparacao(override);
        return jsonProjeto(gerarObjetoComparacao(linhas, override));
    }

    // ------------------------------------------------------------------
    // Blocos de situação e tags
    // ------------------------------------------------------------------

    function sitBadgeHtml(situacao) {
        if (situacao === 'T1') return '<span class="classificacao-badge class-t1" data-tooltip-key="t1">T1 — nomeado</span>';
        if (situacao === 'T2') return '<span class="classificacao-badge class-t2" data-tooltip-key="t2">T2 — convocado</span>';
        if (situacao === 'T3') return '<span class="classificacao-badge class-t3" data-tooltip-key="t3_previsto">T3 — previsto</span>';
        return '<span class="classificacao-badge class-fora" data-tooltip-key="t3_chamado_excedente">FORA — excedente</span>';
    }

    function tagsLinhaCenario(r) {
        const tags = [];
        const cut = QUOTAS[r.municipio].AMPLA;
        if (r.concorrencia_dupla) tags.push({ texto: 'DUAL PcD + Negro', classe: 'tag-dual', tt: 't3_duais' });
        if (r.e_negro && r.posicao_geral <= cut && r.modalidade_ocupacao === 'AMPLA') {
            tags.push({ texto: 'Item 74 — negro dentro do corte em AMPLA', classe: 'tag-ampla', tt: 'aplicacao_item74' });
        }
        if (r.e_negro && r.posicao_geral <= cut && r.modalidade_ocupacao === 'NEGRO') {
            tags.push({ texto: 'Negro dentro do corte em bloco reservado (Grupo A)', classe: 'tag-grupo-a', tt: 'grupo_a' });
        }
        if (r.e_pcd && r.posicao_geral <= cut && r.modalidade_ocupacao === 'PCD') {
            tags.push({ texto: 'PcD dentro do corte em bloco reservado (Grupo B)', classe: 'tag-grupo-b', tt: 'grupo_b' });
        }
        if (r.e_pcd && r.posicao_geral <= cut && r.modalidade_ocupacao === 'AMPLA') {
            tags.push({ texto: 'PcD dentro do corte em AMPLA', classe: 'tag-ampla', tt: 'pcd_nota_ampla' });
        }
        if (/desistente/i.test(r.observacao_auxiliar || '')) {
            tags.push({ texto: 'Desistência marcada só no auxiliar', classe: 'tag-aux', tt: 'desistente_auxiliar' });
        }
        if (r.situacao === 'T1' && r.bloco_oficial && r.bloco_oficial !== r.modalidade_ocupacao) {
            tags.push({ texto: 'Bloco oficial ≠ ocupação no cenário', classe: 'tag-divergencia', tt: 'bloco_difere_ocupacao' });
        }
        if (r.situacao === 'T2' && r.bloco_oficial && r.bloco_oficial !== r.modalidade_ocupacao) {
            tags.push({ texto: 'Bloco oficial ≠ ocupação no cenário', classe: 'tag-divergencia', tt: 'bloco_difere_ocupacao' });
        }
        return tags;
    }

    function tagsHtml(tags) {
        if (!tags.length) return '';
        return tags.map(function (t) {
            return '<span class="tag ' + t.classe + '" data-tooltip-key="' + t.tt + '">' + escapar(t.texto) + '</span>';
        }).join(' ');
    }

    function tagsComparacao(r) {
        const tags = [];
        TAGS_COMP.forEach(function (def) {
            if (r[def[0]]) tags.push({ texto: def[1], classe: def[2], tt: def[3] });
        });
        return tags;
    }

    // ------------------------------------------------------------------
    // Indicadores do cenário
    // ------------------------------------------------------------------

    function cardsIndicadoresHtml(ind) {
        const cards = [
            {
                rotulo: 'Vagas do município', valor: ind.vagas.TOTAL,
                ajuda: ind.vagas.AMPLA + ' AD • ' + ind.vagas.NEGRO + ' NEG • ' + ind.vagas.PCD + ' PcD',
                tom: 'vagas', tt: 't3_vagas'
            },
            {
                rotulo: 'Ocupadas antes da T3', valor: ind.ocupadas_antes_t3.TOTAL,
                ajuda: ind.ocupadas_antes_t3.AMPLA + ' AD • ' + ind.ocupadas_antes_t3.NEGRO + ' NEG • ' + ind.ocupadas_antes_t3.PCD + ' PcD • chamados T1/T2 alocados',
                tom: 'ocupadas', tt: 't3_ocupadas_antes'
            },
            {
                rotulo: 'Restantes para a T3', valor: ind.restantes_t3.TOTAL,
                ajuda: ind.restantes_t3.AMPLA + ' AD • ' + ind.restantes_t3.NEGRO + ' NEG • ' + ind.restantes_t3.PCD + ' PcD',
                tom: 'restantes', tt: 't3_restantes'
            },
            {
                rotulo: 'Previstas na T3', valor: ind.previstas_t3.TOTAL,
                ajuda: ind.previstas_t3.AMPLA + ' AD • ' + ind.previstas_t3.NEGRO + ' NEG • ' + ind.previstas_t3.PCD + ' PcD • previsão não publicada',
                tom: 'previstas', tt: 't3_previstas'
            },
            {
                rotulo: 'Total final preenchido', valor: ind.total_final.TOTAL,
                ajuda: ind.total_final.TOTAL + ' de ' + ind.vagas.TOTAL + ' vagas • projeção (não é ocupação efetiva ou definitiva)',
                tom: 'final', tt: 't3_total_final'
            },
            {
                rotulo: 'Vagas não preenchidas', valor: ind.nao_preenchidas.TOTAL,
                ajuda: ind.nao_preenchidas.TOTAL === 0 ? 'Todas as vagas preenchidas na projeção' : 'Ver motivo por modalidade',
                tom: ind.nao_preenchidas.TOTAL === 0 ? 'zerado' : 'pendente', tt: 't3_nao_preenchidas'
            }
        ];
        return cards.map(function (c) {
            return '<article class="t3-card t3-tom-' + c.tom + '">' +
                '<span class="t3-card-number">' + fmtInt(c.valor) + '</span>' +
                '<span class="t3-card-label tt-hint" tabindex="0" data-tooltip-key="' + c.tt + '">' + escapar(c.rotulo) + '</span>' +
                '<span class="t3-card-help">' + escapar(c.ajuda) + '</span>' +
                '</article>';
        }).join('');
    }

    function celulasIndicadores(obj) {
        return '<td class="num">' + fmtInt(obj.AMPLA) + '</td>' +
            '<td class="num">' + fmtInt(obj.NEGRO) + '</td>' +
            '<td class="num">' + fmtInt(obj.PCD) + '</td>' +
            '<td class="num t3-col-total">' + fmtInt(obj.TOTAL) + '</td>';
    }

    function tabelaIndicadoresHtml(ind) {
        // Tabela com uma linha por modalidade e uma linha TOTAL do município.
        const corpo = [
            ['AMPLA', ind.vagas.AMPLA, ind.ocupadas_antes_t3.AMPLA, ind.restantes_t3.AMPLA, ind.previstas_t3.AMPLA, ind.total_final.AMPLA, ind.nao_preenchidas.AMPLA],
            ['NEGRO', ind.vagas.NEGRO, ind.ocupadas_antes_t3.NEGRO, ind.restantes_t3.NEGRO, ind.previstas_t3.NEGRO, ind.total_final.NEGRO, ind.nao_preenchidas.NEGRO],
            ['PCD', ind.vagas.PCD, ind.ocupadas_antes_t3.PCD, ind.restantes_t3.PCD, ind.previstas_t3.PCD, ind.total_final.PCD, ind.nao_preenchidas.PCD],
            ['TOTAL', ind.vagas.TOTAL, ind.ocupadas_antes_t3.TOTAL, ind.restantes_t3.TOTAL, ind.previstas_t3.TOTAL, ind.total_final.TOTAL, ind.nao_preenchidas.TOTAL]
        ];
        return '<table class="t3-ind-table">' +
            '<thead><tr>' +
                '<th scope="col">Modalidade</th>' +
                '<th scope="col" class="num tt-hint" tabindex="0" data-tooltip-key="t3_vagas">Vagas</th>' +
                '<th scope="col" class="num tt-hint" tabindex="0" data-tooltip-key="t3_ocupadas_antes">Ocupadas antes da T3</th>' +
                '<th scope="col" class="num tt-hint" tabindex="0" data-tooltip-key="t3_restantes">Restantes para a T3</th>' +
                '<th scope="col" class="num tt-hint" tabindex="0" data-tooltip-key="t3_previstas">Previstas na T3</th>' +
                '<th scope="col" class="num tt-hint" tabindex="0" data-tooltip-key="t3_total_final">Total final preenchido</th>' +
                '<th scope="col" class="num tt-hint" tabindex="0" data-tooltip-key="t3_nao_preenchidas">Não preenchidas</th>' +
            '</tr></thead><tbody>' +
            corpo.map(function (r, i) {
                const total = r[0] === 'TOTAL';
                return '<tr' + (total ? ' class="t3-total-row"' : '') + '>' +
                    '<td>' + (total ? '<strong>TOTAL do município</strong>' : escapar(BLOCO_LABEL[r[0]])) + '</td>' +
                    '<td class="num">' + fmtInt(r[1]) + '</td>' +
                    '<td class="num">' + fmtInt(r[2]) + '</td>' +
                    '<td class="num">' + fmtInt(r[3]) + '</td>' +
                    '<td class="num">' + fmtInt(r[4]) + '</td>' +
                    '<td class="num">' + fmtInt(r[5]) + '</td>' +
                    '<td class="num">' + fmtInt(r[6]) + '</td>' +
                    '</tr>';
            }).join('') +
            '</tbody></table>';
    }

    function motivosHtml(ind) {
        const itens = BLOCOS.map(function (b) {
            return '<li><strong>' + escapar(BLOCO_LABEL[b]) + ':</strong> ' + escapar(ind.motivo_por_modalidade[b] || '—') + '</li>';
        }).join('');
        return '<p><strong>Situação das vagas:</strong> ' + escapar(ind.motivo_nao_preenchidas) + '</p><ul>' + itens + '</ul>';
    }

    function tabelaConsolidadaHtml(cen) {
        const inds = T3.indicadores[cen];
        const cab = '<thead><tr>' +
            '<th scope="col">Cidade / modalidade</th>' +
            '<th scope="col" class="num">Vagas</th>' +
            '<th scope="col" class="num">Ocupadas antes da T3</th>' +
            '<th scope="col" class="num">Restantes para a T3</th>' +
            '<th scope="col" class="num">Previstas na T3</th>' +
            '<th scope="col" class="num">Total final preenchido</th>' +
            '<th scope="col" class="num">Não preenchidas</th>' +
            '</tr></thead>';
        function linha(classe, rotulo, v, o, r, p, f, n) {
            return '<tr class="' + classe + '"><td>' + rotulo + '</td>' +
                '<td class="num">' + fmtInt(v) + '</td><td class="num">' + fmtInt(o) + '</td><td class="num">' + fmtInt(r) + '</td>' +
                '<td class="num">' + fmtInt(p) + '</td><td class="num">' + fmtInt(f) + '</td><td class="num">' + fmtInt(n) + '</td></tr>';
        }
        let corpo = '';
        MUNS.forEach(function (m) {
            const ind = inds[m];
            corpo += linha('t3-cons-mun', '<strong>' + escapar(MUN_LABEL[m]) + '</strong> — total do município (' + ind.vagas.TOTAL + ' vagas)',
                ind.vagas.TOTAL, ind.ocupadas_antes_t3.TOTAL, ind.restantes_t3.TOTAL, ind.previstas_t3.TOTAL, ind.total_final.TOTAL, ind.nao_preenchidas.TOTAL);
            BLOCOS.forEach(function (b) {
                corpo += linha('t3-cons-mod', '<span class="t3-cons-indent">' + escapar(BLOCO_LABEL[b]) + '</span>',
                    ind.vagas[b], ind.ocupadas_antes_t3[b], ind.restantes_t3[b], ind.previstas_t3[b], ind.total_final[b], ind.nao_preenchidas[b]);
            });
        });
        const t = inds.TOTAL;
        corpo += linha('t3-cons-total', '<strong>TOTAL — 3 cidades</strong> (soma consolidada; não é limite individual)',
            t.vagas.TOTAL, t.ocupadas_antes_t3.TOTAL, t.restantes_t3.TOTAL, t.previstas_t3.TOTAL, t.total_final.TOTAL, t.nao_preenchidas.TOTAL);
        return '<table class="t3-cons-table">' + cab + '<tbody>' + corpo + '</tbody></table>';
    }

    // ------------------------------------------------------------------
    // Estrutura e linhas dos cenários
    // ------------------------------------------------------------------

    function montarEstruturaCenario(cen) {
        const meta = T3.meta.cenarios[cen];
        const painel = cen === 'C1' ? painelC1 : painelC2;
        const ttCen = cen === 'C1' ? 't3_cenario1' : 't3_cenario2';
        const botoesMun = MUNS.map(function (m) {
            return '<button type="button" class="t3-mun-btn" data-cenario="' + cen + '" data-municipio="' + m + '">' +
                escapar(MUN_LABEL[m]) + ' <span class="tab-cod">cód. ' + MUN_COD[m] + '</span></button>';
        }).join('');
        function listaItens(itens) {
            return '<ul>' + itens.map(function (x) { return '<li>' + escapar(x) + '</li>'; }).join('') + '</ul>';
        }
        const chaveCsv = cen === 'C1' ? 't3_export_c1_csv' : 't3_export_c2_csv';
        const chaveJson = cen === 'C1' ? 't3_export_c1_json' : 't3_export_c2_json';
        painel.innerHTML =
            '<div class="t3-panel-head">' +
                '<div>' +
                    '<h3 id="t3Titulo' + cen + '" class="tt-hint" tabindex="0" data-tooltip-key="' + ttCen + '">' + escapar(meta.nome) + '</h3>' +
                    '<p class="t3-panel-sub">' + escapar(meta.subtitulo) + ' • ' + (cen === 'C1' ? '224 candidatos previstos nas três cidades (145 + 22 + 57)' : '222 candidatos previstos nas três cidades (145 + 20 + 57)') + '</p>' +
                '</div>' +
                '<span class="t3-pill" data-tooltip-key="t3_previsto_nao_publicado">Previsão não publicada</span>' +
            '</div>' +
            '<p class="t3-resumo-metodologia"><strong>Metodologia resumida:</strong> ' + escapar(meta.resumo_metodologia) + '</p>' +
            '<details class="t3-metodologia">' +
                '<summary data-tooltip-key="t3_metodologia">Metodologia, regras, premissas e incertezas deste cenário</summary>' +
                '<div class="t3-metodo-body">' +
                    '<h4>Regras aplicadas</h4>' + listaItens(meta.regras) +
                    '<h4>Premissas explícitas (não comprovadas)</h4>' + listaItens(meta.premissas) +
                    '<h4>Incertezas e limites</h4>' + listaItens(meta.incertezas) +
                '</div>' +
            '</details>' +
            '<div class="t3-mun-tabs" role="tablist" aria-label="Selecione o município — ' + escapar(meta.nome) + '">' + botoesMun + '</div>' +
            '<div class="t3-cards" id="t3Cards' + cen + '"></div>' +
            '<div class="t3-block">' +
                '<div class="t3-block-head"><h4>Indicadores do município por modalidade</h4><span class="t3-block-note" id="t3IndicadoresNota' + cen + '"></span></div>' +
                '<div class="t3-table-wrap" id="t3Indicadores' + cen + '"></div>' +
                '<div class="t3-motivos" id="t3Motivos' + cen + '"></div>' +
            '</div>' +
            '<div class="t3-block">' +
                '<div class="t3-block-head"><h4 class="tt-hint" tabindex="0" data-tooltip-key="t3_consolidado">Resumo consolidado das três cidades</h4>' +
                '<span class="t3-block-note">Soma dos municípios usada apenas como indicador; cada município mantém o próprio limite de vagas.</span></div>' +
                '<div class="t3-table-wrap" id="t3Consolidado' + cen + '"></div>' +
            '</div>' +
            '<div class="t3-list-head">' +
                '<h4>Lista nominal — <span id="t3ListaMun' + cen + '"></span></h4>' +
                '<p class="t3-list-note">A lista reúne os já chamados em T1/T2 que ocupam vagas no cenário (identificados como <strong>T1 — nomeado</strong> ou <strong>T2 — convocado</strong>) e os <strong>previstos para a T3</strong>. Ordem de exibição: <strong>AD → NEG → PcD</strong>, com nota decrescente dentro de cada bloco; chamados excedentes <strong>FORA</strong> ao final. A ordem de exibição não é critério de alocação.</p>' +
            '</div>' +
            '<div class="t3-controls">' +
                '<div class="search-box"><label for="t3Busca' + cen + '">Buscar por nome ou pedido:</label>' +
                    '<input type="text" id="t3Busca' + cen + '" placeholder="Nome, parte do nome ou pedido" autocomplete="off"></div>' +
                '<div class="search-box"><label for="t3Modalidade' + cen + '">Modalidade de ocupação:</label>' +
                    '<select id="t3Modalidade' + cen + '">' +
                        '<option value="todas">Todas as modalidades</option>' +
                        '<option value="AMPLA">Ampla concorrência (AD)</option>' +
                        '<option value="NEGRO">Negros (NEG)</option>' +
                        '<option value="PCD">Pessoas com deficiência (PcD)</option>' +
                        '<option value="FORA">Fora da alocação (FORA)</option>' +
                    '</select></div>' +
                '<div class="search-box"><label for="t3Situacao' + cen + '">Situação:</label>' +
                    '<select id="t3Situacao' + cen + '">' +
                        '<option value="todas">Todas as situações</option>' +
                        '<option value="T3">T3 — previsto (não publicado)</option>' +
                        '<option value="T1">T1 — nomeado</option>' +
                        '<option value="T2">T2 — convocado para documentação</option>' +
                        '<option value="chamados">Já chamados (T1 + T2)</option>' +
                    '</select></div>' +
            '</div>' +
            '<div class="t3-list-actions">' +
                '<button type="button" class="btn-secondary" id="t3Limpar' + cen + '">Limpar busca e filtros</button>' +
                '<button type="button" class="btn-t3-export" id="t3ExportCsv' + cen + '" data-tooltip-key="t3_export_lista_exibida_csv">Exportar lista exibida (CSV)</button>' +
                '<button type="button" class="btn-t3-export" id="t3ExportJson' + cen + '" data-tooltip-key="t3_export_lista_exibida_json">Exportar lista exibida (JSON)</button>' +
            '</div>' +
            '<div class="results-info">' +
                '<span class="results-count"><strong id="t3Results' + cen + '">0</strong> de <strong id="t3Total' + cen + '">0</strong> linha(s) exibida(s)</span>' +
                '<span id="t3ActiveFilters' + cen + '" class="active-filters"></span>' +
            '</div>' +
            '<div class="t3-table-scroll">' +
                '<table class="t3-table t3-lista-table" id="t3Tabela' + cen + '" aria-label="Lista nominal da previsão da T3 — ' + escapar(meta.nome) + '">' +
                    '<thead><tr>' +
                        '<th scope="col" class="num tt-hint" tabindex="0" data-tooltip-key="t3_col_ordem">Ordem</th>' +
                        '<th scope="col">Pedido</th>' +
                        '<th scope="col">Nome</th>' +
                        '<th scope="col" class="num">Nota</th>' +
                        '<th scope="col" class="num tt-hint" tabindex="0" data-tooltip-key="t3_col_cg">CG</th>' +
                        '<th scope="col" class="tt-hint" tabindex="0" data-tooltip-key="t3_col_inscricao">Inscrição</th>' +
                        '<th scope="col" class="tt-hint" tabindex="0" data-tooltip-key="t3_col_mod_pos">Modalidade / posição</th>' +
                        '<th scope="col" class="tt-hint" tabindex="0" data-tooltip-key="t3_col_situacao">Situação</th>' +
                        '<th scope="col" class="tt-hint" tabindex="0" data-tooltip-key="t3_col_regra">Regra aplicada e justificativa</th>' +
                        '<th scope="col" class="col-detalhe tt-hint" tabindex="0" data-tooltip-key="col_detalhes">Detalhes</th>' +
                    '</tr></thead>' +
                    '<tbody id="t3Corpo' + cen + '"></tbody>' +
                '</table>' +
            '</div>' +
            '<div class="t3-static-links"><span>Arquivos completos deste cenário (três cidades):</span>' +
                '<div class="export-links">' +
                    '<a href="exportacoes/' + CEN_ARQ[cen] + '.csv" download data-tooltip-key="' + chaveCsv + '">Lista completa — CSV</a>' +
                    '<a href="exportacoes/' + CEN_ARQ[cen] + '.json" download data-tooltip-key="' + chaveJson + '">Lista completa — JSON</a>' +
                '</div>' +
            '</div>';

        painel.querySelectorAll('.t3-mun-btn').forEach(function (btn) {
            btn.addEventListener('click', function () {
                estado[cen].municipio = btn.getAttribute('data-municipio');
                renderizarCenario(cen, true);
            });
        });
        document.getElementById('t3Busca' + cen).addEventListener('input', function (ev) {
            estado[cen].busca = ev.target.value;
            renderizarCenario(cen, false);
        });
        document.getElementById('t3Modalidade' + cen).addEventListener('change', function (ev) {
            estado[cen].modalidade = ev.target.value;
            renderizarCenario(cen, false);
        });
        document.getElementById('t3Situacao' + cen).addEventListener('change', function (ev) {
            estado[cen].situacao = ev.target.value;
            renderizarCenario(cen, false);
        });
        document.getElementById('t3Limpar' + cen).addEventListener('click', function () {
            estado[cen].busca = '';
            estado[cen].modalidade = 'todas';
            estado[cen].situacao = 'todas';
            renderizarCenario(cen, true);
        });
        document.getElementById('t3ExportCsv' + cen).addEventListener('click', function () {
            const st = estadoCenarioEfetivo(cen);
            const nome = CEN_ARQ[cen] + '_' + st.municipio.toLowerCase().replace(/ /g, '_') + '_exibida.csv';
            baixarArquivo(nome, gerarCsvCenario(cen), 'text/csv;charset=utf-8');
        });
        document.getElementById('t3ExportJson' + cen).addEventListener('click', function () {
            const st = estadoCenarioEfetivo(cen);
            const nome = CEN_ARQ[cen] + '_' + st.municipio.toLowerCase().replace(/ /g, '_') + '_exibida.json';
            baixarArquivo(nome, gerarJsonCenario(cen), 'application/json;charset=utf-8');
        });
    }

    function linhaCenarioHtml(r, cen) {
        const modalidade = r.modalidade_ocupacao;
        const posicao = (r.posicao_modalidade != null && modalidade !== 'FORA')
            ? fmtInt(r.posicao_modalidade) + '/' + fmtInt(r.total_modalidade)
            : '';
        let modHtml;
        if (modalidade === 'FORA') {
            modHtml = blocoBadge('FORA') + ' <span class="pos-mod muted" data-tooltip-key="t3_chamado_excedente">chamado excedente — não ocupa vaga</span>';
        } else {
            modHtml = blocoBadge(modalidade) + ' <span class="pos-mod" data-tooltip-key="t3_posicao_modalidade">' + posicao + '</span>';
        }
        if (r.ordem_t3 != null) {
            modHtml += '<div class="t3-ordem-t3" data-tooltip-key="t3_ordem_t3">T3 nº ' + fmtInt(r.ordem_t3) +
                ' • ' + fmtInt(r.ordem_t3_modalidade) + 'º no bloco ' + BLOCO_CURTO[modalidade] + '</div>';
        }
        const tags = tagsHtml(tagsLinhaCenario(r));
        const obs = r.observacao_auxiliar
            ? '<div class="t3-obs-aux"><strong>Observação da base:</strong> ' + escapar(r.observacao_auxiliar) + '</div>'
            : '';
        const classes = 't3-row t3-row-' + String(r.situacao).toLowerCase() + (modalidade === 'FORA' ? ' t3-row-fora' : '');
        return '<tr class="' + classes + '" data-pedido="' + escapar(r.pedido) + '">' +
            '<td class="num">' + fmtInt(r.ordem_exibicao) + '</td>' +
            '<td class="col-pedido">' + escapar(r.pedido) + '</td>' +
            '<td class="col-nome"><div class="nome-principal">' + escapar(r.nome) + '</div>' +
                (r.concorrencia_dupla ? '<span class="tag tag-dual" data-tooltip-key="t3_duais">DUAL PcD + Negro</span>' : '') +
                (r.classe_especial_negra != null || r.classe_especial_pcd != null
                    ? '<div class="t3-classes">' + (r.classe_especial_negra != null ? 'Lista negra: ' + r.classe_especial_negra + 'º' : '') +
                      (r.classe_especial_negra != null && r.classe_especial_pcd != null ? ' • ' : '') +
                      (r.classe_especial_pcd != null ? 'Lista PcD: ' + r.classe_especial_pcd + 'º' : '') + '</div>'
                    : '') +
            '</td>' +
            '<td class="num">' + fmtNota(r.nota) + '</td>' +
            '<td class="num"><span class="cg-pos">' + fmtInt(r.posicao_geral) + 'º</span></td>' +
            '<td class="col-inscricao">' + inscricaoBadge(r.segmento_inscricao) + '</td>' +
            '<td class="col-ocupacao">' + modHtml + '</td>' +
            '<td class="col-situacao">' + sitBadgeHtml(r.situacao) + '<div class="t3-sit-det">' + escapar(r.situacao_detalhe) + '</div>' +
                (r.origem_ato && r.origem_ato !== '—' && r.bloco_oficial ? '<div class="t3-oficial">Oficial: ' + escapar(r.origem_ato) + ' • ' + escapar(r.bloco_oficial) +
                    (r.classe_no_bloco_oficial != null ? ' / classe ' + r.classe_no_bloco_oficial : '') + '</div>' : '') +
            '</td>' +
            '<td class="t3-col-regra">' +
                '<div class="t3-regra" data-tooltip-key="t3_regra_aplicada">' + escapar(r.regra_aplicada) + '</div>' +
                '<div class="t3-just" data-tooltip-key="t3_justificativa">' + escapar(r.justificativa) + '</div>' +
                (tags ? '<div class="t3-row-tags">' + tags + '</div>' : '') + obs +
            '</td>' +
            '<td class="col-detalhe"><button type="button" class="btn-detalhe t3-btn-detalhe" data-cenario="' + cen +
                '" data-municipio="' + escapar(r.municipio) + '" data-pedido="' + escapar(r.pedido) + '">Ver</button></td>' +
            '</tr>';
    }

    function filtrosAtivosCenarioHtml(cen) {
        const st = estado[cen];
        const partes = [];
        const ativos = [];
        const mun = MUN_LABEL[st.municipio];
        if (st.modalidade !== 'todas') ativos.push('Modalidade: ' + BLOCO_LABEL[st.modalidade]);
        if (st.situacao !== 'todas') {
            const labels = { 'T1': 'T1 — nomeado', 'T2': 'T2 — convocado', 'T3': 'T3 — previsto', 'chamados': 'Já chamados (T1 + T2)' };
            ativos.push('Situação: ' + (labels[st.situacao] || st.situacao));
        }
        if (ativos.length) {
            partes.push('<span class="af-rotulo">Filtros ativos:</span> ' + ativos.map(function (a) {
                return '<span class="tag tag-ativo">' + escapar(a) + '</span>';
            }).join(' '));
        } else {
            partes.push('<span class="muted">Nenhum filtro ativo.</span>');
        }
        partes.push('<span class="tag tag-busca">Município: ' + escapar(mun) + '</span>');
        if (st.busca) partes.push('<span class="tag tag-busca">Busca: ' + escapar(st.busca) + '</span>');
        return partes.join(' ');
    }

    function renderizarCenario(cen, sincronizar) {
        const st = estado[cen];
        const painel = cen === 'C1' ? painelC1 : painelC2;
        const ind = T3.indicadores[cen][st.municipio];
        painel.querySelectorAll('.t3-mun-btn').forEach(function (btn) {
            const ativo = btn.getAttribute('data-municipio') === st.municipio;
            btn.classList.toggle('active', ativo);
            btn.setAttribute('aria-selected', ativo ? 'true' : 'false');
        });
        document.getElementById('t3ListaMun' + cen).textContent = MUN_LABEL[st.municipio] + ' (cód. ' + MUN_COD[st.municipio] + ')';
        document.getElementById('t3IndicadoresNota' + cen).textContent =
            MUN_LABEL[st.municipio] + ' • ' + ind.vagas.TOTAL + ' vagas (' + ind.vagas.AMPLA + ' AD, ' + ind.vagas.NEGRO + ' NEG, ' + ind.vagas.PCD + ' PcD) — limite exclusivo do município';
        document.getElementById('t3Cards' + cen).innerHTML = cardsIndicadoresHtml(ind);
        document.getElementById('t3Indicadores' + cen).innerHTML = tabelaIndicadoresHtml(ind);
        document.getElementById('t3Motivos' + cen).innerHTML = motivosHtml(ind);
        document.getElementById('t3Consolidado' + cen).innerHTML = tabelaConsolidadaHtml(cen);

        const linhas = filtrarCenario(cen);
        const total = T3.cenarios[cen].municipios[st.municipio].lista.length;
        document.getElementById('t3Corpo' + cen).innerHTML = linhas.length
            ? linhas.map(function (r) { return linhaCenarioHtml(r, cen); }).join('')
            : '<tr><td colspan="10" class="empty-cell">Nenhum candidato nesta lista com os critérios atuais. Ajuste a busca, a modalidade ou a situação — ou clique em “Limpar busca e filtros”. A lista reúne T1/T2 e previstos T3; para ver apenas os previstos, escolha situação “T3 — previsto”.</td></tr>';
        document.getElementById('t3Results' + cen).textContent = fmtInt(linhas.length);
        document.getElementById('t3Total' + cen).textContent = fmtInt(total);
        document.getElementById('t3ActiveFilters' + cen).innerHTML = filtrosAtivosCenarioHtml(cen);
        document.getElementById('t3ExportCsv' + cen).disabled = linhas.length === 0;
        document.getElementById('t3ExportJson' + cen).disabled = linhas.length === 0;

        if (sincronizar) {
            document.getElementById('t3Busca' + cen).value = st.busca;
            document.getElementById('t3Modalidade' + cen).value = st.modalidade;
            document.getElementById('t3Situacao' + cen).value = st.situacao;
        }
    }

    // ------------------------------------------------------------------
    // Comparação
    // ------------------------------------------------------------------

    function montarTabelasEstaticasComparacao() {
        const linhas = T3.comparacao.preenchimento_por_modalidade;
        let html = '<table class="t3-filled-table"><thead><tr>' +
            '<th scope="col">Município</th><th scope="col">Modalidade</th><th scope="col" class="num">Vagas</th>' +
            '<th scope="col" class="num">C1 — ocupadas antes da T3</th><th scope="col" class="num">C1 — previstas na T3</th>' +
            '<th scope="col" class="num">C2 — ocupadas antes da T3</th><th scope="col" class="num">C2 — previstas na T3</th>' +
            '<th scope="col" class="num">Δ ocupadas (C2 − C1)</th><th scope="col" class="num">Δ previstas (C2 − C1)</th>' +
            '</tr></thead><tbody>';
        linhas.forEach(function (r) {
            html += '<tr data-municipio="' + escapar(r.municipio) + '">' +
                '<td>' + escapar(MUN_LABEL[r.municipio]) + '</td>' +
                '<td>' + escapar(BLOCO_LABEL[r.modalidade]) + '</td>' +
                '<td class="num">' + fmtInt(r.vagas) + '</td>' +
                '<td class="num">' + fmtInt(r.ocupadas_c1) + '</td>' +
                '<td class="num">' + fmtInt(r.previstas_c1) + '</td>' +
                '<td class="num">' + fmtInt(r.ocupadas_c2) + '</td>' +
                '<td class="num">' + fmtInt(r.previstas_c2) + '</td>' +
                '<td class="num t3-delta">' + fmtDelta(r.delta_ocupadas) + '</td>' +
                '<td class="num t3-delta">' + fmtDelta(r.delta_previstas) + '</td>' +
                '</tr>';
        });
        html += '</tbody></table>';
        document.getElementById('t3Preenchimento').innerHTML = html;

        const porMun = T3.comparacao.por_municipio;
        const cols = [
            ['todos', 'Todos'], ['ambos', 'Ambos'], ['somente_c1', 'Somente C1'], ['somente_c2', 'Somente C2'],
            ['muda_modalidade', 'Muda modalidade'], ['perde_reserva', 'Perde reserva'], ['ganha_reserva', 'Ganha reserva'],
            ['difere_ordem', 'Difere ordem T3'], ['chamados_alt', 'Chamados alterados']
        ];
        let html2 = '<table class="t3-compres-table"><thead><tr><th scope="col">Município</th>' +
            cols.map(function (c) { return '<th scope="col" class="num">' + c[1] + '</th>'; }).join('') + '</tr></thead><tbody>';
        MUNS.concat(['TOTAL']).forEach(function (m) {
            const info = porMun[m];
            const rotulo = m === 'TOTAL' ? 'TOTAL — 3 cidades (soma consolidada)' : MUN_LABEL[m];
            html2 += '<tr' + (m === 'TOTAL' ? ' class="t3-total-row"' : '') + '><td>' + escapar(rotulo) + '</td>' +
                cols.map(function (c) { return '<td class="num">' + fmtInt(info.grupos[c[0]]) + '</td>'; }).join('') + '</tr>';
        });
        html2 += '</tbody></table>';
        document.getElementById('t3CompPorMunicipio').innerHTML = html2;
    }

    function renderizarGruposComparacao() {
        const cont = document.getElementById('t3CompGrupos');
        const st = estadoComp;
        const baseMun = T3.comparacao.lista.filter(function (r) {
            return st.municipio === 'todos' || r.municipio === st.municipio;
        });
        const counts = {};
        T3.meta.grupos_comparacao.forEach(function (g) {
            const flag = GRUPO_FLAG[g.key];
            counts[g.key] = (g.key === 'todos' || !flag) ? baseMun.length : baseMun.filter(function (r) { return r[flag]; }).length;
        });
        cont.innerHTML = T3.meta.grupos_comparacao.map(function (g) {
            const ativo = st.grupo === g.key;
            return '<button type="button" class="t3-group-btn' + (ativo ? ' active' : '') + '" data-grupo="' + g.key +
                '" aria-pressed="' + (ativo ? 'true' : 'false') + '" data-tooltip-key="t3_comp_' + g.key + '">' +
                '<span class="t3-group-label">' + escapar(g.label) + '</span>' +
                '<span class="t3-group-count">' + fmtInt(counts[g.key]) + '</span>' +
                '</button>';
        }).join('');
        const def = T3.meta.grupos_comparacao.filter(function (g) { return g.key === st.grupo; })[0] || T3.meta.grupos_comparacao[0];
        document.getElementById('t3CompGrupoDesc').innerHTML =
            '<strong>' + escapar(def.label) + ' (' + fmtInt(counts[def.key]) + ')</strong> — ' + escapar(def.descricao);
    }

    function deltaTexto(v) {
        if (v == null) return '';
        return v > 0 ? 'Δ +' + v : 'Δ ' + v;
    }

    function celulaCenarioComparacao(r, pref) {
        const situacao = r[pref + '_situacao'];
        const modalidade = r[pref + '_modalidade_ocupacao'];
        const posicao = r[pref + '_posicao_modalidade'];
        const ordem = r[pref + '_ordem_t3'];
        const ordemMod = r[pref + '_ordem_t3_modalidade'];
        let sitHtml;
        if (situacao === 'T1') sitHtml = '<span class="classificacao-badge class-t1" data-tooltip-key="t1">T1 — nomeado</span>';
        else if (situacao === 'T2') sitHtml = '<span class="classificacao-badge class-t2" data-tooltip-key="t2">T2 — convocado</span>';
        else if (situacao === 'T3') sitHtml = '<span class="classificacao-badge class-t3" data-tooltip-key="t3_previsto">T3 — previsto</span>';
        else sitHtml = '<span class="classificacao-badge class-fora" data-tooltip-key="t3_fora_comparacao">FORA</span>';
        let posHtml = '';
        if (modalidade !== 'FORA' && posicao != null) {
            const total = QUOTAS[r.municipio][modalidade];
            posHtml = ' <span class="pos-mod" data-tooltip-key="t3_posicao_modalidade">' + fmtInt(posicao) + '/' + fmtInt(total) + '</span>';
        }
        let ordHtml = '';
        if (ordem != null) {
            ordHtml = '<div class="t3-ordem-t3" data-tooltip-key="t3_ordem_t3">T3 nº ' + fmtInt(ordem) +
                (ordemMod != null ? ' • ' + fmtInt(ordemMod) + 'º em ' + BLOCO_CURTO[modalidade] : '') + '</div>';
        }
        return '<div class="t3-comp-cell">' + sitHtml + ' ' + blocoBadge(modalidade) + posHtml + ordHtml + '</div>';
    }

    function situacaoOficialHtml(r) {
        if (r.situacao_oficial === 'T1') return '<span class="classificacao-badge class-t1" data-tooltip-key="t1">T1 — nomeado</span>';
        if (r.situacao_oficial === 'T2') return '<span class="classificacao-badge class-t2" data-tooltip-key="t2">T2 — convocado</span>';
        return '<span class="muted">Não contemplado em T1/T2</span>';
    }

    function linhaComparacaoHtml(r) {
        const tags = tagsHtml(tagsComparacao(r)) || '<span class="muted">—</span>';
        return '<tr class="t3-comp-row" data-municipio="' + escapar(r.municipio) + '" data-pedido="' + escapar(r.pedido) + '">' +
            '<td>' + escapar(MUN_LABEL[r.municipio]) + '</td>' +
            '<td class="col-pedido">' + escapar(r.pedido) + '</td>' +
            '<td class="col-nome"><div class="nome-principal">' + escapar(r.nome) + '</div>' +
                (r.concorrencia_dupla ? '<span class="tag tag-dual" data-tooltip-key="t3_duais">DUAL PcD + Negro</span>' : '') +
            '</td>' +
            '<td class="num"><span class="cg-pos">' + fmtInt(r.posicao_geral) + 'º</span></td>' +
            '<td class="col-inscricao">' + inscricaoBadge(r.segmento_inscricao) + '</td>' +
            '<td class="col-situacao">' + situacaoOficialHtml(r) + '</td>' +
            '<td class="t3-col-cen">' + celulaCenarioComparacao(r, 'c1') + '</td>' +
            '<td class="t3-col-cen">' + celulaCenarioComparacao(r, 'c2') + '</td>' +
            '<td class="t3-col-dif"><div class="t3-dif-tags">' + tags + '</div>' +
                '<div class="t3-dif-resumo" data-tooltip-key="t3_comp_diferenca_objetiva">' + escapar(r.resumo_diferenca) + '</div>' +
            '</td>' +
            '<td class="col-detalhe"><button type="button" class="btn-detalhe t3-comp-detalhe" data-municipio="' + escapar(r.municipio) +
                '" data-pedido="' + escapar(r.pedido) + '">Ver</button></td>' +
            '</tr>';
    }

    function filtrosAtivosComparacaoHtml() {
        const st = estadoComp;
        const partes = [];
        const ativos = [];
        const def = T3.meta.grupos_comparacao.filter(function (g) { return g.key === st.grupo; })[0];
        if (def) ativos.push('Grupo: ' + def.label);
        if (st.municipio !== 'todos') ativos.push('Município: ' + MUN_LABEL[st.municipio]);
        if (ativos.length) {
            partes.push('<span class="af-rotulo">Filtros ativos:</span> ' + ativos.map(function (a) {
                return '<span class="tag tag-ativo">' + escapar(a) + '</span>';
            }).join(' '));
        } else {
            partes.push('<span class="muted">Nenhum filtro ativo.</span>');
        }
        if (st.busca) partes.push('<span class="tag tag-busca">Busca: ' + escapar(st.busca) + '</span>');
        return partes.join(' ');
    }

    function renderizarComparacao() {
        renderizarGruposComparacao();
        const linhas = filtrarComparacao();
        document.getElementById('t3CompCorpo').innerHTML = linhas.length
            ? linhas.map(linhaComparacaoHtml).join('')
            : '<tr><td colspan="10" class="empty-cell">Nenhum candidato comparado com os critérios atuais. Ajuste o grupo, o município ou a busca — ou clique em “Limpar filtros”.</td></tr>';
        document.getElementById('t3CompResults').textContent = fmtInt(linhas.length);
        document.getElementById('t3CompTotal').textContent = fmtInt(T3.comparacao.total);
        document.getElementById('t3CompAtivos').innerHTML = filtrosAtivosComparacaoHtml();
        document.getElementById('t3CompExportCsv').disabled = linhas.length === 0;
        document.getElementById('t3CompExportJson').disabled = linhas.length === 0;
    }

    // ------------------------------------------------------------------
    // Modais de detalhes
    // ------------------------------------------------------------------

    function btnFecharT3() { return document.getElementById('btnFecharModalT3'); }
    function modalT3El() { return document.getElementById('modalT3'); }

    function linhaDetalhe(rotulo, valorHtml, tt) {
        const rotuloHtml = tt
            ? '<span class="tt-hint" tabindex="0" data-tooltip-key="' + tt + '">' + escapar(rotulo) + '</span>'
            : escapar(rotulo);
        return '<div class="detail-item"><dt>' + rotuloHtml + '</dt><dd>' + valorHtml + '</dd></div>';
    }

    function abrirModalT3() {
        const modal = modalT3El();
        if (!modal || !modal.hidden) return;
        ultimoFoco = document.activeElement;
        modal.hidden = false;
        document.body.classList.add('modal-aberto');
        btnFecharT3().focus();
    }

    function fecharModalT3() {
        const modal = modalT3El();
        if (!modal || modal.hidden) return;
        modal.hidden = true;
        document.body.classList.remove('modal-aberto');
        if (ultimoFoco && typeof ultimoFoco.focus === 'function') {
            try { ultimoFoco.focus(); } catch (e) { /* ignore */ }
        }
        ultimoFoco = null;
    }

    function abrirModalCenario(cen, municipio, pedido) {
        const lista = T3.cenarios[cen].municipios[municipio] && T3.cenarios[cen].municipios[municipio].lista;
        const r = lista && lista.filter(function (x) { return x.pedido === pedido; })[0];
        if (!r) return;
        const meta = T3.meta.cenarios[cen];
        const q = QUOTAS[r.municipio];
        const titulo = document.getElementById('modalT3Titulo');
        const eyebrow = document.getElementById('modalT3Eyebrow');
        const body = document.getElementById('modalT3Body');
        const posTxt = (r.posicao_modalidade != null && r.modalidade_ocupacao !== 'FORA')
            ? fmtInt(r.posicao_modalidade) + '/' + fmtInt(r.total_modalidade)
            : '—';
        const ordemTxt = r.ordem_t3 != null
            ? 'T3 nº ' + fmtInt(r.ordem_t3) + ' no cenário (nº ' + fmtInt(r.ordem_t3_modalidade) + ' dentro do bloco ' + BLOCO_CURTO[r.modalidade_ocupacao] + ')'
            : '— (já chamado em T1/T2 ou fora da alocação)';
        const blocoOficial = r.bloco_oficial
            ? escapar(r.bloco_oficial) + ' / classe ' + escapar(r.classe_no_bloco_oficial) + ' (' + escapar(r.origem_ato) + ')'
            : '— (não consta em T1/T2)';
        const tags = tagsHtml(tagsLinhaCenario(r));
        const ateNote = r.situacao === 'T2'
            ? 'Convocado no ato oficial T2 para apresentação de documentação. O T2 não comprova nomeação nem posse.'
            : (r.situacao === 'T1'
                ? 'Nomeado no ato oficial T1. O T1 não comprova posse.'
                : (r.situacao === 'T3'
                    ? 'T3 é previsão não publicada oficialmente; não representa nomeação, posse ou ocupação efetiva.'
                    : 'Chamado excedente em T2: o ato oficial é preservado, mas o candidato não ocupa vaga na alocação das vagas municipais.'));
        const dualNote = r.concorrencia_dupla
            ? '<div class="detail-ref detail-dual"><strong class="tt-hint" tabindex="0" data-tooltip-key="t3_duais">Dual PcD + Negro:</strong> o edital garante a concorrência concomitante, mas não fixa precedência inequívoca entre as reservas. ' +
              (cen === 'C1'
                  ? 'O Cenário 1 usa a hipótese declarada Ampla → Negro → PcD; o cenário alternativo Ampla → PcD → Negro está preservado em <code>exportacoes/sensibilidade_duais_pcd_primeiro.csv</code>.'
                  : 'O Cenário 2 preserva a precedência observada nos atos (AD → NEGRO → PCD), sem aplicar o item 74.') + '</div>'
            : '';
        const t3Note = '<div class="detail-ref"><strong>Natureza da previsão:</strong> ' + escapar(T3.meta.aviso) + '</div>';
        const obsAux = r.observacao_auxiliar
            ? '<p class="detail-obs"><strong>Observação da base:</strong> ' + escapar(r.observacao_auxiliar) + '</p>'
            : '';

        eyebrow.textContent = MUN_LABEL[r.municipio] + ' • Código ' + MUN_COD[r.municipio] + ' • Pedido ' + r.pedido + ' • ' + CEN_ABREV[cen];
        titulo.textContent = r.nome;
        body.innerHTML =
            '<div class="detail-status">' +
                sitBadgeHtml(r.situacao) +
                ' ' + blocoBadge(r.modalidade_ocupacao) +
                (r.modalidade_ocupacao !== 'FORA' ? ' <span class="pos-mod">posição ' + posTxt + '</span>' : '') +
                ' <span class="segmento-badge ' + (SEG_CLASS[r.segmento_inscricao] || 'seg-fora') + '" data-tooltip-key="' + chaveInscricao(r.segmento_inscricao) + '">INSCRIÇÃO: ' + escapar(r.segmento_inscricao) + '</span>' +
            '</div>' +
            '<div class="detail-grid">' +
                '<section class="detail-card"><h3>Identificação e origem</h3><dl>' +
                    linhaDetalhe('Cenário de origem', '<strong>' + escapar(meta.titulo) + '</strong>', cen === 'C1' ? 't3_cenario1' : 't3_cenario2') +
                    linhaDetalhe('Município', escapar(MUN_LABEL[r.municipio]) + ' (cód. ' + escapar(MUN_COD[r.municipio]) + ')', 'limites_municipais') +
                    linhaDetalhe('Número do pedido', escapar(r.pedido)) +
                    linhaDetalhe('Nome', escapar(r.nome)) +
                    linhaDetalhe('Classificação Geral', fmtInt(r.posicao_geral) + 'º', 'classificacao_geral') +
                    linhaDetalhe('Nota final', fmtNota(r.nota)) +
                    linhaDetalhe('Modalidade de inscrição', escapar(r.segmento_inscricao), 'modalidade_inscricao') +
                    linhaDetalhe('Listas especiais', (r.e_negro ? 'Negra' : '—') + (r.e_pcd ? (r.e_negro ? ' e ' : '') + 'PcD' : '') +
                        (r.classe_especial_negra != null ? ' (classe negra ' + r.classe_especial_negra + 'º)' : '') +
                        (r.classe_especial_pcd != null ? ' (classe PcD ' + r.classe_especial_pcd + 'º)' : ''), 'lista_negra') +
                    linhaDetalhe('Concorrência simultânea', r.concorrencia_dupla ? 'Sim — PcD e Negro' : 'Não', 'concorrencia_dual') +
                '</dl></section>' +
                '<section class="detail-card"><h3>Situação e atos oficiais</h3><dl>' +
                    linhaDetalhe('Situação no cenário', sitBadgeHtml(r.situacao) + ' — ' + escapar(r.situacao_detalhe), 't3_situacao') +
                    linhaDetalhe('T1 — nomeação', r.foi_t1 ? 'Sim' : 'Não', 't1') +
                    linhaDetalhe('T2 — convocação para documentação', r.foi_t2 ? 'Sim' : 'Não', 't2') +
                    linhaDetalhe('Previsto para a T3', r.previsto_t3 ? 'Sim (previsão não publicada)' : 'Não', 't3_previsto') +
                    linhaDetalhe('Bloco oficial / classe', blocoOficial, 'bloco_oficial') +
                    linhaDetalhe('Leitura do ato', escapar(ateNote), 't1_t2_auditoria') +
                '</dl></section>' +
                '<section class="detail-card"><h3>Modalidade, posição e critério</h3><dl>' +
                    linhaDetalhe('Modalidade de ocupação no cenário', '<strong>' + escapar(BLOCO_LABEL[r.modalidade_ocupacao]) + '</strong>', 't3_modalidade_ocupacao') +
                    linhaDetalhe('Posição na modalidade', posTxt === '—' ? '—' : posTxt + ' (' + escapar(r.modalidade_ocupacao) + ')', 't3_posicao_modalidade') +
                    linhaDetalhe('Ordem na T3 do cenário', ordemTxt, 't3_ordem_t3') +
                    linhaDetalhe('Ordem de exibição na lista', fmtInt(r.ordem_exibicao) + 'º (AD → NEG → PcD; FORA ao final)', 't3_col_ordem') +
                    linhaDetalhe('Limite de vagas do município', (q.AMPLA + q.NEGRO + q.PCD) + ' vagas — ' + escapar(MUN_LABEL[r.municipio]) + ' (' + q.AMPLA + ' AD, ' + q.NEGRO + ' NEG, ' + q.PCD + ' PcD)', 't3_vagas') +
                '</dl></section>' +
                '<section class="detail-card"><h3>Regra aplicada e justificativa</h3><dl>' +
                    linhaDetalhe('Regra aplicada', '<strong>' + escapar(r.regra_aplicada) + '</strong>', 't3_regra_aplicada') +
                    linhaDetalhe('Justificativa da inclusão', escapar(r.justificativa), 't3_justificativa') +
                    linhaDetalhe('Detalhe da posição', escapar(r.detalhe_posicao), 't3_posicao_modalidade') +
                '</dl></section>' +
            '</div>' +
            '<section class="detail-flags"><h3>Alertas, premissas e natureza da previsão</h3>' +
                '<div class="detail-tags">' + (tags || '<span class="muted">Nenhum alerta específico para este candidato neste cenário.</span>') + '</div>' +
                dualNote + obsAux + t3Note +
            '</section>';
        abrirModalT3();
    }

    function abrirModalComparacao(municipio, pedido) {
        const r = T3.comparacao.lista.filter(function (x) { return x.municipio === municipio && x.pedido === pedido; })[0];
        if (!r) return;
        const meta = T3.meta;
        const q = QUOTAS[r.municipio];
        const linhaDe = function (cen) {
            const L = T3.cenarios[cen].municipios[municipio].lista;
            return L.filter(function (x) { return x.pedido === pedido; })[0] || null;
        };
        const r1 = linhaDe('C1');
        const r2 = linhaDe('C2');

        function blocoCenario(cen, row, pref) {
            const sit = r[pref + '_situacao'];
            const mod = r[pref + '_modalidade_ocupacao'];
            const pos = r[pref + '_posicao_modalidade'];
            const total = mod !== 'FORA' ? q[mod] : null;
            const posTxt = (mod !== 'FORA' && pos != null) ? fmtInt(pos) + '/' + fmtInt(total) : '—';
            const ordem = r[pref + '_ordem_t3'] != null
                ? 'T3 nº ' + fmtInt(r[pref + '_ordem_t3']) + ' (nº ' + fmtInt(r[pref + '_ordem_t3_modalidade']) + ' em ' + BLOCO_CURTO[mod] + ')'
                : '—';
            const sitTxt = sit === 'T1' ? 'T1 — nomeado' : (sit === 'T2' ? 'T2 — convocado' : (sit === 'T3' ? 'T3 — previsto (não publicado)' : 'FORA'));
            const just = row ? row.justificativa : (cen === 'C1' ? r.c1_justificativa : r.c2_justificativa);
            const regra = row ? row.regra_aplicada : (cen === 'C1' ? r.c1_regra_aplicada : r.c2_regra_aplicada);
            const detalhe = row ? row.detalhe_posicao : 'Fora da alocação das vagas do município neste cenário.';
            return '<section class="detail-card t3-modal-cen"><h3>' + escapar(T3.meta.cenarios[cen].nome) + '</h3><dl>' +
                linhaDetalhe('Situação', escapar(sitTxt), 't3_situacao') +
                linhaDetalhe('Modalidade de ocupação', blocoBadge(mod) + ' ' + escapar(BLOCO_LABEL[mod] || mod), 't3_modalidade_ocupacao') +
                linhaDetalhe('Posição na modalidade', posTxt === '—' ? '—' : posTxt + ' (' + escapar(mod) + ')', 't3_posicao_modalidade') +
                linhaDetalhe('Ordem na T3 do cenário', ordem, 't3_ordem_t3') +
                linhaDetalhe('Regra aplicada', '<strong>' + escapar(regra) + '</strong>', 't3_regra_aplicada') +
                linhaDetalhe('Justificativa', escapar(just), 't3_justificativa') +
                linhaDetalhe('Detalhe da posição', escapar(detalhe), 't3_posicao_modalidade') +
                '</dl></section>';
        }

        const tags = tagsHtml(tagsComparacao(r));
        const titulo = document.getElementById('modalT3Titulo');
        const eyebrow = document.getElementById('modalT3Eyebrow');
        const body = document.getElementById('modalT3Body');
        eyebrow.textContent = 'Comparação individual C1 × C2 • ' + MUN_LABEL[r.municipio] + ' • Código ' + MUN_COD[r.municipio] + ' • Pedido ' + r.pedido;
        titulo.textContent = r.nome;
        body.innerHTML =
            '<div class="detail-status">' +
                '<span class="segmento-badge ' + (SEG_CLASS[r.segmento_inscricao] || 'seg-fora') + '" data-tooltip-key="' + chaveInscricao(r.segmento_inscricao) + '">INSCRIÇÃO: ' + escapar(r.segmento_inscricao) + '</span>' +
                (r.chamado_t1 ? ' <span class="classificacao-badge class-t1" data-tooltip-key="t1">T1 — nomeado</span>' : '') +
                (r.chamado_t2 ? ' <span class="classificacao-badge class-t2" data-tooltip-key="t2">T2 — convocado</span>' : '') +
                (!r.chamado_t1 && !r.chamado_t2 ? ' <span class="classificacao-badge class-none" data-tooltip-key="nao_contemplado">Não contemplado em T1/T2</span>' : '') +
            '</div>' +
            '<div class="detail-grid">' +
                '<section class="detail-card"><h3>Identificação e situação oficial</h3><dl>' +
                    linhaDetalhe('Município', escapar(MUN_LABEL[r.municipio]) + ' (cód. ' + escapar(MUN_COD[r.municipio]) + ')', 'limites_municipais') +
                    linhaDetalhe('Número do pedido', escapar(r.pedido)) +
                    linhaDetalhe('Nome', escapar(r.nome)) +
                    linhaDetalhe('Classificação Geral', fmtInt(r.posicao_geral) + 'º', 'classificacao_geral') +
                    linhaDetalhe('Nota final', fmtNota(r.nota)) +
                    linhaDetalhe('Modalidade de inscrição', escapar(r.segmento_inscricao), 'modalidade_inscricao') +
                    linhaDetalhe('Concorrência simultânea', r.concorrencia_dupla ? 'Sim — PcD e Negro' : 'Não', 'concorrencia_dual') +
                    linhaDetalhe('Situação oficial (T1/T2)', escapar(r.status_oficial), 'status_oficial') +
                    linhaDetalhe('T1 / T2', (r.chamado_t1 ? 'T1: sim' : 'T1: não') + ' • ' + (r.chamado_t2 ? 'T2: sim' : 'T2: não'), 't1_t2_auditoria') +
                '</dl></section>' +
                '<section class="detail-card"><h3>Resumo objetivo da comparação</h3><dl>' +
                    linhaDetalhe('Grupos', tags || '<span class="muted">—</span>', 't3_comp_filtro_grupo') +
                    linhaDetalhe('Resumo', '<strong>' + escapar(r.resumo_diferenca) + '</strong>', 't3_comp_diferenca_objetiva') +
                    linhaDetalhe('Diferença objetiva', escapar(r.diferenca_objetiva), 't3_comp_diferenca_objetiva') +
                    linhaDetalhe('Variação da ordem na T3', r.delta_ordem_t3 == null ? '— (não previsto nos dois cenários)' : deltaTexto(r.delta_ordem_t3) + ' posição(ões) (C2 − C1)', 't3_comp_difere_ordem') +
                    linhaDetalhe('Leitura', 'A comparação apresenta diferenças objetivas e não classifica automaticamente o candidato como prejudicado; a análise individual de cada caso é necessária.', 't3_comp_nao_prejudicado') +
                '</dl></section>' +
                blocoCenario('C1', r1, 'c1') +
                blocoCenario('C2', r2, 'c2') +
            '</div>' +
            '<section class="detail-flags"><h3>Premissas e natureza da previsão</h3>' +
                '<div class="detail-tags">' + (tags || '<span class="muted">—</span>') + '</div>' +
                '<div class="detail-ref"><strong>Natureza da previsão:</strong> ' + escapar(meta.aviso) + '</div>' +
                '<div class="detail-ref"><strong>Método observado (Cenário 2):</strong> ' + escapar(meta.nota_comparacao) + '</div>' +
            '</section>';
        abrirModalT3();
    }

    // ------------------------------------------------------------------
    // Eventos gerais
    // ------------------------------------------------------------------

    function ativarCenario(cen) {
        if (cen !== 'C1' && cen !== 'C2') return;
        cenarioAtivo = cen;
        document.querySelectorAll('.t3-cenario-btn').forEach(function (btn) {
            const ativo = btn.getAttribute('data-cenario') === cen;
            btn.classList.toggle('active', ativo);
            btn.setAttribute('aria-selected', ativo ? 'true' : 'false');
        });
        painelC1.hidden = cen !== 'C1';
        painelC2.hidden = cen !== 'C2';
    }

    function ligarEventos() {
        document.querySelectorAll('.t3-cenario-btn').forEach(function (btn) {
            btn.addEventListener('click', function () { ativarCenario(btn.getAttribute('data-cenario')); });
        });

        document.getElementById('t3CompGrupos').addEventListener('click', function (ev) {
            const btn = ev.target.closest('.t3-group-btn');
            if (!btn) return;
            estadoComp.grupo = btn.getAttribute('data-grupo');
            renderizarComparacao();
        });
        document.getElementById('t3CompBusca').addEventListener('input', function (ev) {
            estadoComp.busca = ev.target.value;
            renderizarComparacao();
        });
        document.getElementById('t3CompMunicipio').addEventListener('change', function (ev) {
            estadoComp.municipio = ev.target.value;
            renderizarComparacao();
        });
        document.getElementById('t3CompLimpar').addEventListener('click', function () {
            estadoComp.grupo = 'todos';
            estadoComp.municipio = 'todos';
            estadoComp.busca = '';
            document.getElementById('t3CompBusca').value = '';
            document.getElementById('t3CompMunicipio').value = 'todos';
            renderizarComparacao();
        });
        document.getElementById('t3CompExportCsv').addEventListener('click', function () {
            const st = estadoComparacaoEfetivo();
            const mun = st.municipio === 'todos' ? 'todos' : st.municipio.toLowerCase().replace(/ /g, '_');
            baixarArquivo('t3_comparacao_cenarios_' + mun + '_exibida.csv', gerarCsvComparacao(), 'text/csv;charset=utf-8');
        });
        document.getElementById('t3CompExportJson').addEventListener('click', function () {
            const st = estadoComparacaoEfetivo();
            const mun = st.municipio === 'todos' ? 'todos' : st.municipio.toLowerCase().replace(/ /g, '_');
            baixarArquivo('t3_comparacao_cenarios_' + mun + '_exibida.json', gerarJsonComparacao(), 'application/json;charset=utf-8');
        });

        raiz.addEventListener('click', function (ev) {
            const btnCen = ev.target.closest('.t3-btn-detalhe');
            if (btnCen) {
                abrirModalCenario(btnCen.getAttribute('data-cenario'), btnCen.getAttribute('data-municipio'), btnCen.getAttribute('data-pedido'));
                return;
            }
            const btnComp = ev.target.closest('.t3-comp-detalhe');
            if (btnComp) {
                abrirModalComparacao(btnComp.getAttribute('data-municipio'), btnComp.getAttribute('data-pedido'));
            }
        });

        const modal = modalT3El();
        if (modal) {
            modal.querySelectorAll('[data-fechar-modal-t3]').forEach(function (node) {
                node.addEventListener('click', fecharModalT3);
            });
            document.getElementById('btnFecharModalT3').addEventListener('click', fecharModalT3);
        }
        document.addEventListener('keydown', function (ev) {
            const m = modalT3El();
            if (ev.key === 'Escape' && m && !m.hidden) fecharModalT3();
        });
    }

    // ------------------------------------------------------------------
    // Inicialização e API para testes
    // ------------------------------------------------------------------

    document.getElementById('t3Aviso').textContent = T3.meta.aviso;
    document.getElementById('t3CompNota').textContent = T3.meta.nota_comparacao;
    montarEstruturaCenario('C1');
    montarEstruturaCenario('C2');
    montarTabelasEstaticasComparacao();
    ligarEventos();
    ativarCenario('C1');
    renderizarCenario('C1', true);
    renderizarCenario('C2', true);
    renderizarComparacao();

    // API somente leitura para testes automatizados no navegador.
    window.T3_APP = {
        dados: T3,
        estado: estado,
        estadoComparacao: estadoComp,
        get cenarioAtivo() { return cenarioAtivo; },
        ativarCenario: ativarCenario,
        estadoCenarioEfetivo: estadoCenarioEfetivo,
        estadoComparacaoEfetivo: estadoComparacaoEfetivo,
        filtrarCenario: filtrarCenario,
        filtrarComparacao: filtrarComparacao,
        linhasCenarioExibidas: function (cen) { return filtrarCenario(cen); },
        linhasComparacaoExibidas: function (override) { return filtrarComparacao(override); },
        gerarCsvCenario: gerarCsvCenario,
        gerarJsonCenario: gerarJsonCenario,
        gerarCsvComparacao: gerarCsvComparacao,
        gerarJsonComparacao: gerarJsonComparacao,
        renderizarTudo: function () {
            renderizarCenario('C1', true);
            renderizarCenario('C2', true);
            renderizarComparacao();
        }
    };
});
