// Aplicação APROVADOS — Classificação unificada e auditoria do item 74
// Dados oficiais preservados; modalidade de ocupação e grupos de auditoria reconstruídos.

document.addEventListener('DOMContentLoaded', function () {
    'use strict';

    const DATA = (typeof CLASSIFICACAO_DADOS !== 'undefined') ? CLASSIFICACAO_DADOS : null;
    const tbody = document.getElementById('corpoTabela');

    if (!DATA || !Array.isArray(DATA.candidatos)) {
        if (tbody) {
            tbody.innerHTML = '<tr><td colspan="10" class="empty-cell">Base de classificação não carregada.</td></tr>';
        }
        return;
    }

    const CANDIDATOS = DATA.candidatos;
    const MUNICIPIOS = ['FORTALEZA', 'SOBRAL', 'JUAZEIRO DO NORTE'];
    const MUN_LABEL = {
        'FORTALEZA': 'Fortaleza',
        'SOBRAL': 'Sobral',
        'JUAZEIRO DO NORTE': 'Juazeiro do Norte'
    };
    const MUN_COD = { 'FORTALEZA': '10', 'SOBRAL': '12', 'JUAZEIRO DO NORTE': '11' };

    // Limites de vagas estritamente municipais. O total consolidado nunca é usado como limite individual.
    function vagasDoMunicipio(mun) {
        return DATA.resumo.municipios[mun].vagas.total;
    }

    function dadosVagasMunicipio(mun) {
        return DATA.resumo.municipios[mun].vagas;
    }

    function rotuloVagasMunicipio(mun) {
        return vagasDoMunicipio(mun) + ' vagas de ' + MUN_LABEL[mun];
    }

    function rotuloDentroVagas(mun) {
        return 'Dentro das ' + rotuloVagasMunicipio(mun);
    }

    function rotuloForaVagas(mun) {
        return 'Fora das ' + rotuloVagasMunicipio(mun);
    }

    function situacaoVagas(c) {
        const base = c.dentro_vagas ? rotuloDentroVagas(c.municipio) : rotuloForaVagas(c.municipio);
        if (c.dentro_vagas && c.nao_contemplado) return base + ' — sem chamado';
        if (!c.dentro_vagas && (c.foi_t1 || c.foi_t2)) return base + ' — chamado excedente';
        return base;
    }

    function chaveSituacaoVagas(c) {
        if (c.dentro_vagas && c.nao_contemplado) return 'situacao_dentro_sem_chamado';
        if (c.dentro_vagas) return 'dentro_vagas';
        if (c.foi_t1 || c.foi_t2) return 'chamado_excedente';
        return 'fora_vagas';
    }

    const CHAVE_INSCRICAO = {
        'AMPLA': 'inscricao_ampla',
        'NEGRO': 'inscricao_negra',
        'PCD': 'inscricao_pcd',
        'PCD E NEGRO': 'inscricao_dual'
    };

    const CHAVE_OCUPACAO = {
        'AMPLA': 'oc_ampla',
        'NEGRO': 'oc_negra',
        'PCD': 'oc_pcd',
        'FORA': 'oc_fora'
    };

    function chaveInscricao(c) {
        return CHAVE_INSCRICAO[c.segmento_inscricao] || 'modalidade_inscricao';
    }

    function chaveOcupacao(c) {
        return CHAVE_OCUPACAO[c.modalidade_ocupacao] || 'ocupacao_reconstruida';
    }

    function rotuloFiltro(chave, mun) {
        if (chave === 'dentroVagas') {
            return 'Todos dentro das ' + rotuloVagasMunicipio(mun);
        }
        return FILTER_DEFS[chave].label;
    }

    const FILTER_GROUPS = [
        { key: 'escopo', filtros: ['dentroVagas'] },
        { key: 'ocupacao', filtros: ['ocAmpla', 'ocNegro', 'ocPcd'] },
        { key: 'atos', filtros: ['t1', 't2', 'naoContemplado'] },
        { key: 'auditoria', filtros: ['negroNotaAmpla', 'pcdNotaAmpla', 'modalidadeDiferente', 'potencialmentePrejudicado', 'dual'] }
    ];

    const FILTER_DEFS = {
        dentroVagas: {
            label: 'Todos dentro das vagas do município',
            test: c => c.dentro_vagas && c.limite_vagas_municipio === vagasDoMunicipio(c.municipio)
        },
        ocAmpla: { label: 'Ocupação Ampla', test: c => c.modalidade_ocupacao === 'AMPLA' },
        ocNegro: { label: 'Ocupação Negros', test: c => c.modalidade_ocupacao === 'NEGRO' },
        ocPcd: { label: 'Ocupação PcD', test: c => c.modalidade_ocupacao === 'PCD' },
        t1: { label: 'Contemplado na T1', test: c => c.foi_t1 },
        t2: { label: 'Convocado na T2', test: c => c.foi_t2 },
        naoContemplado: { label: 'Não contemplado na T1/T2', test: c => c.nao_contemplado },
        negroNotaAmpla: { label: 'Negro com nota suficiente para ampla', test: c => c.negro_nota_ampla },
        pcdNotaAmpla: { label: 'PcD com nota suficiente para ampla', test: c => c.pcd_nota_ampla },
        modalidadeDiferente: { label: 'Modalidade diferente entre ato oficial e reconstrução', test: c => c.bloco_difere_ocupacao },
        potencialmentePrejudicado: { label: 'Potencialmente prejudicado (Grupo D)', test: c => c.grupo_d },
        dual: { label: 'Concorrência simultânea PcD e Negro', test: c => c.concorrencia_dupla }
    };

    const ORDEM_OCUPACAO = { 'AMPLA': 1, 'NEGRO': 2, 'PCD': 3, 'FORA': 4 };
    const ORDEM_INSCRICAO = { 'AMPLA': 1, 'NEGRO': 2, 'PCD': 3, 'PCD E NEGRO': 4 };
    const ORDEM_GRUPO = { 'AMPLA': 1, 'NEGRO': 2, 'PCD': 3, 'PCD E NEGRO': 4 };
    const ORDEM_SITUACAO = { 'T1': 1, 'T2': 2, '—': 3 };

    const estado = {};
    MUNICIPIOS.forEach(function (mun) {
        const filtros = {};
        Object.keys(FILTER_DEFS).forEach(function (k) { filtros[k] = false; });
        estado[mun] = {
            buscaPedido: '',
            buscaNome: '',
            sortKey: null,
            sortDir: 1,
            filtros: filtros
        };
    });

    let municipioAtivo = 'FORTALEZA';

    // Elementos fixos do painel
    const el = {
        titulo: document.getElementById('tituloMunicipio'),
        subtitulo: document.getElementById('subtituloMunicipio'),
        quotaResumo: document.getElementById('quotaResumo'),
        filtroDentroVagasLabel: document.getElementById('filtroDentroVagasLabel'),
        cards: document.getElementById('cardsResumo'),
        quotaPanel: document.getElementById('quotaPanel'),
        auditSummary: document.getElementById('auditSummary'),
        resultsCount: document.getElementById('resultsCount'),
        totalMunicipio: document.getElementById('totalMunicipio'),
        activeFilters: document.getElementById('activeFilters'),
        buscaPedido: document.getElementById('buscaPedido'),
        buscaNome: document.getElementById('buscaNome'),
        ordenacaoSelect: document.getElementById('ordenacaoSelect'),
        btnLimpar: document.getElementById('btnLimpar'),
        tabela: document.getElementById('tabelaCandidatos'),
        modal: document.getElementById('modalDetalhe'),
        modalTitulo: document.getElementById('modalTitulo'),
        modalEyebrow: document.getElementById('modalEyebrow'),
        modalBody: document.getElementById('modalBody'),
        btnFecharModal: document.getElementById('btnFecharModal')
    };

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

    function fmtNumero(valor) {
        if (valor == null || valor === '') return '—';
        return Number(valor).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
    }

    function fmtPosicaoModalidade(c) {
        if (!c.posicao_modalidade || !c.total_modalidade) return '';
        return c.posicao_modalidade + '/' + c.total_modalidade;
    }

    function candidatosDoMunicipio(mun) {
        return CANDIDATOS.filter(function (c) { return c.municipio === mun; });
    }

    function passaFiltros(c, st) {
        for (let i = 0; i < FILTER_GROUPS.length; i++) {
            const grupo = FILTER_GROUPS[i];
            const ativos = grupo.filtros.filter(function (k) { return st.filtros[k]; });
            if (ativos.length > 0 && !ativos.some(function (k) { return FILTER_DEFS[k].test(c); })) {
                return false;
            }
        }
        return true;
    }

    function compararTexto(a, b) {
        return String(a || '').localeCompare(String(b || ''), 'pt-BR', { sensitivity: 'base' });
    }

    function blocoSortKey(c) {
        if (!c.bloco_oficial) return '9';
        const ordemBloco = { 'AMPLA': '1', 'NEGRO': '2', 'PCD': '3' }[c.bloco_oficial] || '9';
        return (c.origem_ato === '—' ? '9' : c.origem_ato) + '-' + ordemBloco + '-' + String(c.classe_no_bloco_oficial || 0).padStart(5, '0');
    }

    function compararValores(a, b, chave) {
        switch (chave) {
            case 'pedido':
                return Number(a.pedido) - Number(b.pedido);
            case 'nome':
                return compararTexto(a.nome, b.nome);
            case 'nota':
                return (a.nota == null ? -Infinity : a.nota) - (b.nota == null ? -Infinity : b.nota);
            case 'posicao_geral':
                return a.posicao_geral - b.posicao_geral;
            case 'inscricao':
                return (ORDEM_INSCRICAO[a.segmento_inscricao] || 9) - (ORDEM_INSCRICAO[b.segmento_inscricao] || 9);
            case 'bloco':
                return compararTexto(blocoSortKey(a), blocoSortKey(b));
            case 'ocupacao': {
                const diff = (ORDEM_OCUPACAO[a.modalidade_ocupacao] || 9) - (ORDEM_OCUPACAO[b.modalidade_ocupacao] || 9);
                if (diff !== 0) return diff;
                if (a.modalidade_ocupacao === 'FORA' || b.modalidade_ocupacao === 'FORA') {
                    return a.posicao_geral - b.posicao_geral;
                }
                return (a.posicao_modalidade || 99999) - (b.posicao_modalidade || 99999);
            }
            case 'situacao': {
                const diff = (ORDEM_SITUACAO[a.origem_ato] || 9) - (ORDEM_SITUACAO[b.origem_ato] || 9);
                if (diff !== 0) return diff;
                return a.posicao_geral - b.posicao_geral;
            }
            default:
                return a.posicao_geral - b.posicao_geral;
        }
    }

    // Ordem padrão de exibição: blocos AD -> NEG -> PcD (FORA ao final), com nota
    // decrescente (CG crescente) dentro de cada bloco. É ordem de apresentação,
    // não critério de alocação.
    function compararBlocosPadrao(a, b) {
        const diff = (ORDEM_OCUPACAO[a.modalidade_ocupacao] || 9) - (ORDEM_OCUPACAO[b.modalidade_ocupacao] || 9);
        if (diff !== 0) return diff;
        if (a.modalidade_ocupacao !== 'FORA') {
            const pa = a.posicao_modalidade == null ? 99999 : a.posicao_modalidade;
            const pb = b.posicao_modalidade == null ? 99999 : b.posicao_modalidade;
            if (pa !== pb) return pa - pb;
        }
        return a.posicao_geral - b.posicao_geral;
    }

    function ordenarLista(lista, st) {
        const chave = st.sortKey;
        const dir = st.sortDir;
        return lista.slice().sort(function (a, b) {
            if (!chave) return compararBlocosPadrao(a, b);
            const cmp = compararValores(a, b, chave);
            if (cmp !== 0) return cmp * dir;
            return a.posicao_geral - b.posicao_geral;
        });
    }

    function filtrarEOrdenar(mun) {
        const st = estado[mun];
        const termoPedido = normalizarPedido(st.buscaPedido);
        const termoNome = normalizar(st.buscaNome);
        const candidatosMun = candidatosDoMunicipio(mun);
        const pedidoExato = termoPedido !== '' && candidatosMun.some(function (c) {
            return normalizarPedido(c.pedido) === termoPedido;
        });
        const filtrados = candidatosMun.filter(function (c) {
            if (termoPedido) {
                const pedidoCandidato = normalizarPedido(c.pedido);
                if (pedidoExato ? pedidoCandidato !== termoPedido : pedidoCandidato.indexOf(termoPedido) === -1) return false;
            }
            if (termoNome) {
                const nomeCg = normalizar(c.nome);
                const nomeAto = normalizar(c.nome_no_ato_divergente || '');
                if (nomeCg.indexOf(termoNome) === -1 && nomeAto.indexOf(termoNome) === -1) return false;
            }
            return passaFiltros(c, st);
        });
        return ordenarLista(filtrados, st);
    }

    function contagemFiltro(mun, chave) {
        const teste = FILTER_DEFS[chave].test;
        return candidatosDoMunicipio(mun).filter(teste).length;
    }

    function atualizarContadoresFiltro(mun) {
        document.querySelectorAll('.filtro-contagem').forEach(function (span) {
            const chave = span.getAttribute('data-count');
            if (FILTER_DEFS[chave]) {
                span.textContent = '(' + contagemFiltro(mun, chave) + ')';
            }
        });
    }

    function renderizarResumo(mun) {
        const resumo = DATA.resumo.municipios[mun];
        const f = resumo.flags;
        const q = resumo.vagas;

        el.titulo.textContent = MUN_LABEL[mun];
        if (el.filtroDentroVagasLabel) {
            el.filtroDentroVagasLabel.textContent = 'Todos dentro das ' + rotuloVagasMunicipio(mun);
        }
        el.subtitulo.textContent = 'Código ' + MUN_COD[mun] + ' • ' + resumo.habilitados +
            ' candidatos habilitados na Classificação Geral oficial • ' + q.total + ' vagas';
        el.quotaResumo.innerHTML = '<span class="quota-big">' + q.total + '</span><span class="quota-small">vagas totais<br>' +
            q.ampla + ' ampla • ' + q.negro + ' negros • ' + q.pcd + ' PcD</span>';

        const cards = [
            { rotulo: 'Habilitados na CG', valor: resumo.habilitados, ajuda: 'Universo oficial do município', tom: 'neutro', tt: 'habilitados_cg' },
            { rotulo: rotuloDentroVagas(mun), valor: f.dentro_vagas, ajuda: 'Limite municipal: ' + q.total + ' vagas (' + q.ampla + ' ampla, ' + q.negro + ' negros, ' + q.pcd + ' PcD)', tom: 'ok', tt: 'dentro_vagas' },
            { rotulo: 'T1 — nomeados', valor: f.t1, ajuda: 'Ato oficial de nomeação', tom: 't1', tt: 't1' },
            { rotulo: 'T2 — convocados', valor: f.t2, ajuda: 'Convocação para documentação', tom: 't2', tt: 't2' },
            { rotulo: 'Não contemplados T1/T2', valor: f.nao_contemplados, ajuda: 'Sem ato oficial identificado', tom: 'neutro', tt: 'nao_contemplado' },
            { rotulo: 'Grupo A — negros em bloco reservado', valor: f.grupo_a, ajuda: 'Nota de ampla, chamado em bloco reservado', tom: 'alerta', tt: 'grupo_a' },
            { rotulo: 'Grupo B — PcD em bloco reservado', valor: f.grupo_b, ajuda: 'Nota de ampla, chamado em bloco reservado', tom: 'alerta', tt: 'grupo_b' },
            { rotulo: 'Grupo C — chamadas em reserva', valor: f.grupo_c, ajuda: 'A + B: reserva potencialmente ocupada de forma indevida', tom: 'alerta', tt: 'grupo_c' },
            { rotulo: 'Potencialmente prejudicados (D)', valor: f.grupo_d, ajuda: f.prejuizo_salto + ' salto(s) de ordem + ' + f.prejuizo_desloc + ' deslocamento(s) de reserva', tom: 'critico', tt: 'potencialmente_prejudicado' }
        ];

        el.cards.innerHTML = cards.map(function (c) {
            return '<article class="counter-card tom-' + c.tom + '">' +
                '<span class="counter-number">' + c.valor + '</span>' +
                '<span class="counter-label tt-hint" tabindex="0" data-tooltip-key="' + c.tt + '">' + escapar(c.rotulo) + '</span>' +
                '<span class="counter-help">' + escapar(c.ajuda) + '</span>' +
                '</article>';
        }).join('');

        const modulos = [
            { key: 'AMPLA', rotulo: 'Ampla concorrência', vagas: q.ampla, chamados: resumo.preenchimento_por_ocupacao.AMPLA.chamados_alocados, cor: 'bar-ampla', tt: 'quota_ampla' },
            { key: 'NEGRO', rotulo: 'Reserva de negros', vagas: q.negro, chamados: resumo.preenchimento_por_ocupacao.NEGRO.chamados_alocados, cor: 'bar-negro', tt: 'quota_negra' },
            { key: 'PCD', rotulo: 'Reserva PcD', vagas: q.pcd, chamados: resumo.preenchimento_por_ocupacao.PCD.chamados_alocados, cor: 'bar-pcd', tt: 'quota_pcd' }
        ];

        el.quotaPanel.innerHTML = '<div class="quota-panel-title"><h3 class="tt-hint" tabindex="0" data-tooltip-key="cobertura_vagas">Vagas por modalidade e cobertura oficial</h3>' +
            '<span class="quota-panel-note">A reconstrução preenche as três cotas; a barra mede quantos desses lugares já têm chamado em T1/T2.</span></div>' +
            '<div class="quota-grid">' + modulos.map(function (m) {
                const pct = m.vagas ? (100 * m.chamados / m.vagas) : 0;
                return '<div class="quota-item">' +
                    '<div class="quota-item-head"><strong class="tt-hint" tabindex="0" data-tooltip-key="' + m.tt + '">' + m.rotulo + '</strong>' +
                    '<span>' + m.chamados + '/' + m.vagas + ' chamados (' + pct.toFixed(1).replace('.', ',') + '%)</span></div>' +
                    '<div class="quota-item-sub">Ocupação reconstruída: ' + m.vagas + '/' + m.vagas + ' • T1/T2: ' + m.chamados + ' • sem chamado: ' + (m.vagas - m.chamados) + '</div>' +
                    '<div class="progress" role="img" aria-label="' + m.rotulo + ': ' + m.chamados + ' de ' + m.vagas + ' chamados"><span class="' + m.cor + '" style="width:' + pct.toFixed(2) + '%"></span></div>' +
                    '</div>';
            }).join('') + '</div>';

        el.auditSummary.innerHTML =
            '<div class="audit-summary-title"><h3 class="tt-hint" tabindex="0" data-tooltip-key="sinais_auditoria">Sinais de auditoria neste município</h3>' +
            '<span class="audit-pill tt-hint" tabindex="0" data-tooltip-key="modelo_referencia">Modelo: Ampla → Negro → PcD</span></div>' +
            '<div class="audit-grid">' +
            '<div><strong>' + f.negro_nota_ampla + '</strong><span class="tt-hint" tabindex="0" data-tooltip-key="negro_nota_ampla">negros com nota de ampla</span></div>' +
            '<div><strong>' + f.pcd_nota_ampla + '</strong><span class="tt-hint" tabindex="0" data-tooltip-key="pcd_nota_ampla">PcD com nota de ampla</span></div>' +
            '<div><strong>' + f.grupo_c + '</strong><span class="tt-hint" tabindex="0" data-tooltip-key="grupo_c">Grupo C — chamadas em reserva (A+B)</span></div>' +
            '<div><strong>' + f.bloco_difere_ocupacao + '</strong><span class="tt-hint" tabindex="0" data-tooltip-key="bloco_difere_ocupacao">bloco oficial ≠ ocupação</span></div>' +
            '<div><strong>' + f.mudou_modalidade + '</strong><span class="tt-hint" tabindex="0" data-tooltip-key="inscricao_ocupacao_diferente">inscrição ≠ ocupação</span></div>' +
            '<div><strong>' + f.concorrencia_dupla + '</strong><span class="tt-hint" tabindex="0" data-tooltip-key="concorrencia_dual">duais PcD + Negro</span></div>' +
            '</div>' +
            '<p class="audit-explain"><strong class="tt-hint" tabindex="0" data-tooltip-key="grupo_c">Grupo C:</strong> ' + f.grupo_c +
            ' chamada(s) em bloco reservado de candidato(s) com nota para a ampla (A+B), potencialmente ocupando reserva de forma indevida. ' +
            '<strong class="tt-hint" tabindex="0" data-tooltip-key="grupo_d">Grupo D:</strong> ' + f.prejuizo_salto +
            ' candidato(s) à frente de chamado na mesma modalidade (salto de ordem) + ' + f.prejuizo_desloc +
            ' próximo(s) da reserva deslocado(s) por chamadas do Grupo A/B. Total: ' + f.grupo_d + '.</p>';
    }

    function tagsDoCandidato(c) {
        const tags = [];
        if (c.negro_nota_ampla) tags.push({ texto: 'Negro em ampla', classe: 'tag-ampla', tt: 'negro_nota_ampla' });
        if (c.grupo_a) tags.push({ texto: 'Grupo A/C — negro em bloco reservado', classe: 'tag-grupo-a', tt: 'grupo_a' });
        if (c.pcd_nota_ampla) tags.push({ texto: 'PcD em ampla', classe: 'tag-ampla', tt: 'pcd_nota_ampla' });
        if (c.grupo_b) tags.push({ texto: 'Grupo B/C — PcD em bloco reservado', classe: 'tag-grupo-b', tt: 'grupo_b' });
        if (c.concorrencia_dupla) tags.push({ texto: 'Dual PcD+Negro', classe: 'tag-dual', tt: 'concorrencia_dual' });
        if (c.prejuizo_salto) tags.push({ texto: 'Grupo D — salto de ordem', classe: 'tag-prejuizo', tt: 'salto_ordem' });
        if (c.prejuizo_desloc) tags.push({ texto: 'Grupo D — deslocamento de reserva', classe: 'tag-prejuizo', tt: 'deslocamento_reserva' });
        if (c.bloco_difere_ocupacao) tags.push({ texto: 'Bloco oficial ≠ reconstrução', classe: 'tag-divergencia', tt: 'bloco_difere_ocupacao' });
        if (c.mudou_modalidade && !c.bloco_difere_ocupacao) tags.push({ texto: 'Inscrição ≠ ocupação', classe: 'tag-neutro', tt: 'inscricao_ocupacao_diferente' });
        if (c.status_oficial !== 'NOMEADO (T1)' && c.status_oficial !== 'CONVOCADO (T2)' && c.status_oficial !== 'NÃO CONTEMPLADO EM T1/T2') {
            tags.push({ texto: c.status_oficial, classe: 'tag-neutro', tt: 'status_oficial' });
        }
        if (/SUB JUDICE/i.test(c.condicao || '')) tags.push({ texto: 'SUB JUDICE', classe: 'tag-judicial', tt: 'sub_judice' });
        if (/desistente/i.test(c.observacao || '')) tags.push({ texto: 'Desistente só no auxiliar', classe: 'tag-aux', tt: 'desistente_auxiliar' });
        if (c.nome_no_ato_divergente) tags.push({ texto: 'Grafia divergente no ato', classe: 'tag-neutro', tt: 'grafia_divergente' });
        return tags;
    }

    function tagsHtml(c) {
        const tags = tagsDoCandidato(c);
        if (!tags.length) return '<span class="muted">—</span>';
        return tags.map(function (t) {
            return '<span class="tag ' + t.classe + '" data-tooltip-key="' + t.tt + '">' + escapar(t.texto) + '</span>';
        }).join('');
    }

    function linhaHtml(c) {
        const classesLinha = [];
        if (c.grupo_d) classesLinha.push('row-prejuizo');
        if (c.bloco_difere_ocupacao) classesLinha.push('row-divergencia');
        if (c.negro_nota_ampla || c.pcd_nota_ampla) classesLinha.push('row-ampla');

        const nomeExtra = c.nome_no_ato_divergente
            ? '<div class="nome-ato">Nome no ato: ' + escapar(c.nome_no_ato_divergente) + '</div>'
            : '';

        const inscricaoBadge = '<span class="segmento-badge seg-' + c.segmento_inscricao.toLowerCase().replace(/ /g, '-') + '" data-tooltip-key="' + chaveInscricao(c) + '">' +
            escapar(c.segmento_inscricao) + '</span>' +
            (c.concorrencia_dupla ? ' <span class="tag tag-dual" data-tooltip-key="concorrencia_dual">DUAL</span>' : '');

        let blocoHtml = '<span class="muted">—</span>';
        if (c.bloco_oficial) {
            const chaveAto = c.origem_ato === 'T1' ? 't1' : 't2';
            blocoHtml = '<span class="classificacao-badge class-' + c.origem_ato.toLowerCase() + '" data-tooltip-key="' + chaveAto + '">' + c.origem_ato + '</span>' +
                ' <span class="bloco-info" data-tooltip-key="bloco_oficial">' + escapar(c.bloco_oficial) + '/' + c.classe_no_bloco_oficial + '</span>';
        }

        let ocupacaoHtml;
        if (c.modalidade_ocupacao === 'FORA') {
            ocupacaoHtml = '<span class="segmento-badge seg-fora" data-tooltip-key="oc_fora">FORA</span> <span class="pos-mod muted" data-tooltip-key="fora_vagas">' + escapar(rotuloForaVagas(c.municipio)) + '</span>';
        } else {
            ocupacaoHtml = '<span class="segmento-badge seg-' + c.modalidade_ocupacao.toLowerCase() + '" data-tooltip-key="' + chaveOcupacao(c) + '">' + c.modalidade_ocupacao + '</span>' +
                ' <span class="pos-mod" data-tooltip-key="posicao_modalidade">' + fmtPosicaoModalidade(c) + '</span>';
        }

        const chaveStatus = c.foi_t1 ? 't1' : (c.foi_t2 ? 't2' : (c.status_oficial === 'NÃO CONTEMPLADO EM T1/T2' ? 'nao_contemplado' : 'status_oficial'));
        let situacaoHtml = '<span class="classificacao-badge ' + (c.foi_t1 ? 'class-t1' : (c.foi_t2 ? 'class-t2' : 'class-none')) + '" data-tooltip-key="' + chaveStatus + '">' +
            escapar(c.status_oficial) + '</span>';
        situacaoHtml += '<div class="sit-detalhe ' + (c.dentro_vagas ? 'sit-dentro' : 'sit-fora') + '" data-tooltip-key="' + chaveSituacaoVagas(c) + '">' + escapar(situacaoVagas(c)) + '</div>';

        return '<tr class="' + classesLinha.join(' ') + '" data-pedido="' + escapar(c.pedido) + '">' +
            '<td class="col-pedido">' + escapar(c.pedido) + '</td>' +
            '<td class="col-nome"><div class="nome-principal">' + escapar(c.nome) + '</div>' + nomeExtra + '</td>' +
            '<td class="num">' + fmtNota(c.nota) + '</td>' +
            '<td class="num"><span class="cg-pos">' + c.posicao_geral + 'º</span></td>' +
            '<td class="col-inscricao">' + inscricaoBadge + '</td>' +
            '<td class="col-bloco">' + blocoHtml + '</td>' +
            '<td class="col-ocupacao">' + ocupacaoHtml + '</td>' +
            '<td class="col-situacao">' + situacaoHtml + '</td>' +
            '<td class="col-alertas">' + tagsHtml(c) + '</td>' +
            '<td class="col-detalhe"><button type="button" class="btn-detalhe" data-pedido="' + escapar(c.pedido) + '">Ver</button></td>' +
            '</tr>';
    }

    function atualizarCabecalhos(mun) {
        const st = estado[mun];
        document.querySelectorAll('#tabelaCandidatos th[data-sort]').forEach(function (th) {
            const chave = th.getAttribute('data-sort');
            th.classList.toggle('sorted-asc', st.sortKey === chave && st.sortDir === 1);
            th.classList.toggle('sorted-desc', st.sortKey === chave && st.sortDir === -1);
            th.setAttribute('aria-sort', st.sortKey === chave ? (st.sortDir === 1 ? 'ascending' : 'descending') : 'none');
        });
        if (el.ordenacaoSelect) {
            el.ordenacaoSelect.value = (st.sortKey === 'posicao_geral' ? 'padrao' : st.sortKey) || 'padrao';
        }
    }

    function atualizarFiltrosAtivos(mun) {
        const st = estado[mun];
        const ativos = [];
        Object.keys(FILTER_DEFS).forEach(function (k) {
            if (st.filtros[k]) ativos.push(rotuloFiltro(k, mun));
        });
        const partes = [];
        if (ativos.length) {
            partes.push('<span class="af-rotulo">Filtros ativos:</span> ' + ativos.map(function (a) {
                return '<span class="tag tag-ativo">' + escapar(a) + '</span>';
            }).join(' '));
        } else {
            partes.push('<span class="muted">Nenhum filtro ativo.</span>');
        }
        if (st.buscaPedido) partes.push('<span class="tag tag-busca">Pedido: ' + escapar(st.buscaPedido) + '</span>');
        if (st.buscaNome) partes.push('<span class="tag tag-busca">Nome: ' + escapar(st.buscaNome) + '</span>');
        el.activeFilters.innerHTML = partes.join(' ');
    }

    function renderizarTabela() {
        const mun = municipioAtivo;
        const lista = filtrarEOrdenar(mun);
        const totalMun = DATA.resumo.municipios[mun].habilitados;

        if (lista.length === 0) {
            tbody.innerHTML = '<tr><td colspan="10" class="empty-cell">Nenhum candidato encontrado com os critérios atuais. ' +
                'Lembre-se: dentro de cada grupo os filtros somam (OU) e entre grupos se combinam (E).</td></tr>';
        } else {
            tbody.innerHTML = lista.map(linhaHtml).join('');
        }

        el.resultsCount.textContent = lista.length;
        el.totalMunicipio.textContent = totalMun;
        atualizarFiltrosAtivos(mun);
        atualizarCabecalhos(mun);
    }

    function sincronizarControles() {
        const st = estado[municipioAtivo];
        el.buscaPedido.value = st.buscaPedido;
        el.buscaNome.value = st.buscaNome;
        document.querySelectorAll('[data-filtro]').forEach(function (cb) {
            cb.checked = !!st.filtros[cb.getAttribute('data-filtro')];
        });
        if (el.ordenacaoSelect) el.ordenacaoSelect.value = (st.sortKey === 'posicao_geral' ? 'padrao' : st.sortKey) || 'padrao';
    }

    function renderizarPainel() {
        const mun = municipioAtivo;
        renderizarResumo(mun);
        atualizarContadoresFiltro(mun);
        sincronizarControles();
        renderizarTabela();
    }

    function ativarMunicipio(mun) {
        if (MUNICIPIOS.indexOf(mun) === -1) return;
        municipioAtivo = mun;
        document.querySelectorAll('.tab-btn').forEach(function (btn) {
            const ativo = btn.getAttribute('data-municipio') === mun;
            btn.classList.toggle('active', ativo);
            btn.setAttribute('aria-selected', ativo ? 'true' : 'false');
        });
        renderizarPainel();
    }

    // Abas
    document.querySelectorAll('.tab-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
            ativarMunicipio(btn.getAttribute('data-municipio'));
        });
    });

    // Busca
    el.buscaPedido.addEventListener('input', function () {
        estado[municipioAtivo].buscaPedido = el.buscaPedido.value;
        renderizarTabela();
    });
    el.buscaNome.addEventListener('input', function () {
        estado[municipioAtivo].buscaNome = el.buscaNome.value;
        renderizarTabela();
    });

    // Filtros por checkbox
    document.querySelectorAll('[data-filtro]').forEach(function (cb) {
        cb.addEventListener('change', function () {
            estado[municipioAtivo].filtros[cb.getAttribute('data-filtro')] = cb.checked;
            renderizarTabela();
        });
    });

    // Ordenação pelo select
    if (el.ordenacaoSelect) {
        el.ordenacaoSelect.addEventListener('change', function () {
            const st = estado[municipioAtivo];
            if (el.ordenacaoSelect.value === 'padrao') {
                st.sortKey = null;
                st.sortDir = 1;
            } else {
                st.sortKey = el.ordenacaoSelect.value;
                st.sortDir = 1;
            }
            renderizarTabela();
        });
    }

    // Ordenação pelo cabeçalho
    document.querySelectorAll('#tabelaCandidatos th[data-sort]').forEach(function (th) {
        th.classList.add('sortable');
        th.setAttribute('tabindex', '0');
        th.setAttribute('role', 'button');
        function acionar() {
            const chave = th.getAttribute('data-sort');
            const st = estado[municipioAtivo];
            if (st.sortKey === chave) {
                st.sortDir = st.sortDir === 1 ? -1 : 1;
            } else {
                st.sortKey = chave;
                st.sortDir = 1;
            }
            renderizarTabela();
        }
        th.addEventListener('click', acionar);
        th.addEventListener('keydown', function (ev) {
            if (ev.key === 'Enter' || ev.key === ' ') {
                ev.preventDefault();
                acionar();
            }
        });
    });

    // Limpar filtros e ordenação
    el.btnLimpar.addEventListener('click', function () {
        const st = estado[municipioAtivo];
        st.buscaPedido = '';
        st.buscaNome = '';
        st.sortKey = null;
        st.sortDir = 1;
        Object.keys(st.filtros).forEach(function (k) { st.filtros[k] = false; });
        renderizarPainel();
    });

    // Modal de detalhes
    function abrirModal(c) {
        const q = dadosVagasMunicipio(c.municipio);
        el.modalEyebrow.textContent = MUN_LABEL[c.municipio] + ' • Código ' + c.codigo + ' • Pedido ' + c.pedido;
        el.modalTitulo.textContent = c.nome;

        const flags = tagsDoCandidato(c).map(function (t) {
            return '<span class="tag ' + t.classe + '" data-tooltip-key="' + t.tt + '">' + escapar(t.texto) + '</span>';
        }).join(' ') || '<span class="muted">Nenhum alerta específico.</span>';

        let divulgacao = '<span class="muted">—</span>';
        if (c.bloco_oficial) {
            divulgacao = '<span class="classificacao-badge class-' + c.origem_ato.toLowerCase() + '">' + c.origem_ato + '</span> ' +
                escapar(c.bloco_oficial) + ' / classe ' + c.classe_no_bloco_oficial;
        }

        let alt = '<span class="muted">Sem alteração em relação ao modelo de referência.</span>';
        if (c.modalidade_alt_dual && (c.modalidade_alt_dual !== c.modalidade_ocupacao || c.posicao_modalidade_alt_dual !== fmtPosicaoModalidade(c))) {
            alt = 'Alternativa Ampla → PcD → Negro: <strong>' + escapar(c.modalidade_alt_dual) + '</strong>' +
                (c.posicao_modalidade_alt_dual ? ' (' + escapar(c.posicao_modalidade_alt_dual) + ')' : '') +
                '. No modelo de referência: ' + escapar(c.modalidade_ocupacao) + ' (' + escapar(fmtPosicaoModalidade(c) || '—') + ').';
        }

        const obs = c.observacao
            ? '<p class="detail-obs"><strong>Observação da base:</strong> ' + escapar(c.observacao) + '</p>'
            : '';
        const ref = c.referencia_prejuizo
            ? '<div class="detail-ref"><strong class="tt-hint" tabindex="0" data-tooltip-key="grupo_d">Relação de auditoria (Grupo D):</strong> ' + escapar(c.referencia_prejuizo) + '</div>'
            : '';
        const grupoCNote = c.grupo_c
            ? '<div class="detail-ref"><strong class="tt-hint" tabindex="0" data-tooltip-key="grupo_c">Grupo C — reserva potencialmente ocupada de forma indevida:</strong> ' +
              (c.grupo_a ? 'candidato negro com nota suficiente para a ampla concorrência' : 'candidato PcD com nota suficiente para a ampla concorrência') +
              ' foi chamado em ' + escapar(c.origem_ato) + ' no bloco ' + escapar(c.bloco_oficial) + ' (classe ' + escapar(c.classe_no_bloco_oficial) +
              '), embora a reconstrução o aloque em AMPLA (' + escapar(fmtPosicaoModalidade(c) || '—') + '). A chamada em bloco reservado é a materialização do Grupo C.</div>'
            : '';
        const dualNote = c.concorrencia_dupla
            ? '<div class="detail-ref detail-dual"><strong class="tt-hint" tabindex="0" data-tooltip-key="concorrencia_dual">Dual PcD + Negro:</strong> o edital garante concorrência concomitante, mas não fixa precedência inequívoca entre as reservas. O resultado principal usa Ampla → Negro → PcD; a alternativa Ampla → PcD → Negro está indicada acima e na exportação <code>exportacoes/sensibilidade_duais_pcd_primeiro.csv</code>.</div>'
            : '';
        const atoNote = c.foi_t1
            ? 'Nomeado no ato oficial T1. O T1 não comprova posse.'
            : (c.foi_t2 ? 'Convocado no ato oficial T2 para apresentação de documentação. O T2 não comprova nomeação nem posse.' : 'Não identificado nos atos oficiais T1/T2. A ausência não prova desistência.');

        function linhaDetalhe(rotulo, valor, tt) {
            const rotuloHtml = tt
                ? '<span class="tt-hint" tabindex="0" data-tooltip-key="' + tt + '">' + escapar(rotulo) + '</span>'
                : escapar(rotulo);
            return '<div class="detail-item"><dt>' + rotuloHtml + '</dt><dd>' + valor + '</dd></div>';
        }

        const chaveStatusModal = c.foi_t1 ? 't1' : (c.foi_t2 ? 't2' : (c.status_oficial === 'NÃO CONTEMPLADO EM T1/T2' ? 'nao_contemplado' : 'status_oficial'));

        el.modalBody.innerHTML =
            '<div class="detail-status">' +
                '<span class="classificacao-badge ' + (c.foi_t1 ? 'class-t1' : (c.foi_t2 ? 'class-t2' : 'class-none')) + '" data-tooltip-key="' + chaveStatusModal + '">' + escapar(c.status_oficial) + '</span>' +
                '<span class="segmento-badge seg-' + c.modalidade_ocupacao.toLowerCase() + '" data-tooltip-key="' + chaveOcupacao(c) + '">OCUPAÇÃO: ' + escapar(c.modalidade_ocupacao) + '</span>' +
                '<span class="sit-detalhe ' + (c.dentro_vagas ? 'sit-dentro' : 'sit-fora') + '" data-tooltip-key="' + chaveSituacaoVagas(c) + '">' + escapar(situacaoVagas(c)) + '</span>' +
            '</div>' +
            '<div class="detail-grid">' +
                '<section class="detail-card"><h3>Identificação</h3><dl>' +
                    linhaDetalhe('Pedido', escapar(c.pedido)) +
                    linhaDetalhe('Nome na CG', escapar(c.nome)) +
                    (c.nome_no_ato_divergente ? linhaDetalhe('Nome no ato (divergente)', escapar(c.nome_no_ato_divergente), 'grafia_divergente') : '') +
                    linhaDetalhe('Município', escapar(MUN_LABEL[c.municipio]) + ' (cód. ' + escapar(c.codigo) + ')', 'limites_municipais') +
                    linhaDetalhe('Nota final', fmtNota(c.nota)) +
                    linhaDetalhe('Fase 1 / Títulos / PFC / LES', fmtNumero(c.fase1) + ' / ' + fmtNumero(c.titulos) + ' / ' + fmtNumero(c.pfc) + ' / ' + fmtNumero(c.les)) +
                    linhaDetalhe('Nascimento', escapar(c.nascimento || '—')) +
                    linhaDetalhe('Condição', escapar(c.condicao || '—')) +
                    linhaDetalhe('Classificação geral', c.posicao_geral + 'º', 'classificacao_geral') +
                '</dl></section>' +
                '<section class="detail-card"><h3>Inscrição</h3><dl>' +
                    linhaDetalhe('Segmento de inscrição', escapar(c.segmento_inscricao), 'modalidade_inscricao') +
                    linhaDetalhe('Participa da lista de negros', c.e_negro ? 'Sim' : 'Não', 'lista_negra') +
                    linhaDetalhe('Participa da lista PcD', c.e_pcd ? 'Sim' : 'Não', 'lista_pcd') +
                    linhaDetalhe('Concorrência simultânea', c.concorrencia_dupla ? 'Sim — PcD e Negro' : 'Não', 'concorrencia_dual') +
                    linhaDetalhe('Classe especial negra', c.classe_especial_negra != null ? c.classe_especial_negra + 'º' : '—', 'classe_especial_negra') +
                    linhaDetalhe('Classe especial PcD', c.classe_especial_pcd != null ? c.classe_especial_pcd + 'º' : '—', 'classe_especial_pcd') +
                '</dl></section>' +
                '<section class="detail-card"><h3>Atos oficiais</h3><dl>' +
                    linhaDetalhe('T1 (nomeação)', c.foi_t1 ? 'Sim' : 'Não', 't1') +
                    linhaDetalhe('T2 (convocação)', c.foi_t2 ? 'Sim' : 'Não', 't2') +
                    linhaDetalhe('Situação documental', escapar(c.status_oficial), 'situacao_documental') +
                    linhaDetalhe('Bloco oficial / classe', divulgacao, 'bloco_oficial') +
                    linhaDetalhe('Bloco difere da ocupação', c.bloco_difere_ocupacao ? 'Sim' : 'Não', 'bloco_difere_ocupacao') +
                    linhaDetalhe('Nota sobre o ato', escapar(atoNote), 't1_t2_auditoria') +
                '</dl></section>' +
                '<section class="detail-card"><h3><span class="tt-hint" tabindex="0" data-tooltip-key="reconstrucao_item74">Reconstrução (item 74)</span></h3><dl>' +
                    linhaDetalhe('Posição na CG oficial', c.posicao_geral + 'º', 'classificacao_geral') +
                    linhaDetalhe('Modalidade de ocupação', '<strong>' + escapar(c.modalidade_ocupacao) + '</strong>', 'ocupacao_reconstruida') +
                    linhaDetalhe('Posição na modalidade', fmtPosicaoModalidade(c) || '—', 'posicao_modalidade') +
                    linhaDetalhe('Limite de vagas do município', q.total + ' vagas — ' + escapar(MUN_LABEL[c.municipio]) + ' (' + q.ampla + ' ampla, ' + q.negro + ' negros, ' + q.pcd + ' PcD)', 'limite_municipal') +
                    linhaDetalhe('Situação no limite municipal', escapar(situacaoVagas(c)), 'situacao_limite_municipal') +
                    linhaDetalhe('Inscrição ≠ ocupação', c.mudou_modalidade ? 'Sim' : 'Não', 'inscricao_ocupacao_diferente') +
                    linhaDetalhe('Aplicação do item 74', escapar(c.aplicacao_item74 || '—'), 'aplicacao_item74') +
                    linhaDetalhe('Cenário alternativo (duais)', alt, 'cenario_alternativo') +
                '</dl></section>' +
            '</div>' +
            '<section class="detail-flags"><h3><span class="tt-hint" tabindex="0" data-tooltip-key="sinais_auditoria">Alertas e grupos de auditoria</span></h3><div class="detail-tags">' + flags + '</div>' +
            ref + grupoCNote + dualNote + obs + '</section>';

        el.modal.hidden = false;
        document.body.classList.add('modal-aberto');
        el.btnFecharModal.focus();
    }

    function fecharModal() {
        el.modal.hidden = true;
        document.body.classList.remove('modal-aberto');
    }

    tbody.addEventListener('click', function (ev) {
        const botao = ev.target.closest('.btn-detalhe');
        if (!botao) return;
        const pedido = botao.getAttribute('data-pedido');
        const c = CANDIDATOS.find(function (x) { return x.municipio === municipioAtivo && x.pedido === pedido; });
        if (c) abrirModal(c);
    });

    el.btnFecharModal.addEventListener('click', fecharModal);
    el.modal.querySelectorAll('[data-fechar-modal]').forEach(function (node) {
        node.addEventListener('click', fecharModal);
    });
    document.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape' && !el.modal.hidden) fecharModal();
    });

    // Inicialização
    ativarMunicipio('FORTALEZA');
});
