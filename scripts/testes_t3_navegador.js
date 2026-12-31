/*
 * Testes reais de navegador da área "PREVISÃO DA T3 — COMPARAÇÃO DE CENÁRIOS".
 *
 * Como executar (com o site servido localmente, ex.: py -m http.server 8087):
 *   No console do navegador, com a página index.html carregada:
 *     (async () => { const code = await (await fetch('scripts/testes_t3_navegador.js')).text(); return await (0, eval)(code); })()
 *   (ou cole o conteúdo deste arquivo no console e aguarde o objeto { total, pass, fail, fails }).
 *
 * O teste é somente leitura sobre os dados: usa a API pública somente leitura window.T3_APP,
 * interage com a interface real (abas, botões, selects, inputs, modais, tooltips, exportações)
 * e compara as exportações geradas pela UI com os arquivos estáticos de exportacoes/.
 */
(async () => {
    const res = [];
    const ok = (name, cond, detail) => res.push({ name, pass: !!cond, detail: detail === undefined ? '' : String(detail) });
    const app = window.T3_APP;
    const $ = (s) => document.querySelector(s);
    const $$ = (s) => Array.from(document.querySelectorAll(s));
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const setInput = (id, val) => { const el = document.getElementById(id); el.value = val; el.dispatchEvent(new Event('input', { bubbles: true })); };
    const setSelect = (id, val) => { const el = document.getElementById(id); el.value = val; el.dispatchEvent(new Event('change', { bubbles: true })); };
    const norm = (v) => String(v == null ? '' : v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const linhasDe = (cen) => $$('#t3Corpo' + cen + ' tr').filter((tr) => !tr.querySelector('.empty-cell'));
    const pedidosDe = (linhas) => linhas.map((tr) => tr.getAttribute('data-pedido'));
    const vis = (el) => !!(el && !el.hidden && getComputedStyle(el).display !== 'none');
    const clickTab = (cen) => $('#t3Tab' + cen).click();
    const clickMun = (cen, m) => {
        const b = $$('.t3-mun-btn[data-cenario="' + cen + '"]').find((x) => x.getAttribute('data-municipio') === m);
        if (b) b.click();
    };
    const modalidadeLinha = (tr) => { const b = tr.querySelector('.col-ocupacao .segmento-badge'); return b ? b.textContent.trim() : ''; };
    const MUNS = ['FORTALEZA', 'JUAZEIRO DO NORTE', 'SOBRAL'];
    const GRUPOS = ['todos', 'ambos', 'somente_c1', 'somente_c2', 'muda_modalidade', 'perde_reserva', 'ganha_reserva', 'difere_ordem', 'chamados_alt'];

    if (!app || typeof T3_DADOS === 'undefined') {
        ok('T3_APP e T3_DADOS carregados', false, 'app=' + typeof app + ' dados=' + typeof T3_DADOS);
        return { total: res.length, pass: 0, fail: res.length, fails: res };
    }

    // =====================================================================
    // 1. Carga e estrutura
    // =====================================================================
    ok('T3_APP presente (API somente leitura)', typeof app === 'object');
    ok('T3_DADOS presente', typeof T3_DADOS === 'object');
    ok('Scripts t3_data.js e t3.js carregados na página',
        $$('script[src]').some((s) => /js\/t3_data\.js$/.test(s.getAttribute('src'))) &&
        $$('script[src]').some((s) => /js\/t3\.js$/.test(s.getAttribute('src'))));
    ok('Seção #previsaoT3 e modal #modalT3 presentes', !!$('#previsaoT3') && !!$('#modalT3'));
    ok('Título da área: PREVISÃO DA T3 — COMPARAÇÃO DE CENÁRIOS', /PREVISÃO DA T3 — COMPARAÇÃO DE CENÁRIOS/.test($('#previsaoT3').innerText));
    const apiEsperada = ['dados', 'estado', 'estadoComparacao', 'cenarioAtivo', 'ativarCenario', 'estadoCenarioEfetivo', 'estadoComparacaoEfetivo',
        'filtrarCenario', 'filtrarComparacao', 'linhasCenarioExibidas', 'linhasComparacaoExibidas',
        'gerarCsvCenario', 'gerarJsonCenario', 'gerarCsvComparacao', 'gerarJsonComparacao', 'renderizarTudo'];
    ok('API T3_APP expõe todas as funções esperadas', apiEsperada.every((k) => k in app), apiEsperada.filter((k) => !(k in app)).join(','));
    const linksT3 = $$('#previsaoT3 a[href^="exportacoes/t3_"]').map((a) => a.getAttribute('href'));
    const linksEsperados = ['exportacoes/t3_cenario1_aplicacao_edital.csv', 'exportacoes/t3_cenario1_aplicacao_edital.json',
        'exportacoes/t3_cenario2_metodo_observado_seas.csv', 'exportacoes/t3_cenario2_metodo_observado_seas.json',
        'exportacoes/t3_comparacao_cenarios.csv', 'exportacoes/t3_comparacao_cenarios.json', 'exportacoes/t3_indicadores_por_municipio.csv'];
    ok('Links estáticos T3 (7) presentes na área', linksEsperados.every((l) => linksT3.includes(l)), linksT3.join(' | '));
    ok('Abas dos cenários com tooltips (t3_cenario1/t3_cenario2)',
        $('#t3TabC1').getAttribute('data-tooltip-key') === 't3_cenario1' && $('#t3TabC2').getAttribute('data-tooltip-key') === 't3_cenario2');

    // =====================================================================
    // 2. Abas C1/C2, municípios, ordem obrigatória, indicadores e badges
    // =====================================================================
    clickTab('C1');
    clickMun('C1', 'FORTALEZA');
    ok('C1 visível / C2 oculto inicialmente', vis($('#t3PainelC1')) && !vis($('#t3PainelC2')) && app.cenarioAtivo === 'C1', app.cenarioAtivo);
    clickTab('C2');
    ok('Clique na aba C2 ativa C2', app.cenarioAtivo === 'C2' && vis($('#t3PainelC2')) && !vis($('#t3PainelC1')) &&
        $('#t3TabC2').classList.contains('active') && $('#t3TabC2').getAttribute('aria-selected') === 'true' && $('#t3TabC1').getAttribute('aria-selected') === 'false');
    clickTab('C1');
    ok('Clique na aba C1 volta para C1', app.cenarioAtivo === 'C1' && vis($('#t3PainelC1')) && !vis($('#t3PainelC2')) && $('#t3TabC1').getAttribute('aria-selected') === 'true');

    const esperadosLinhas = {
        C1: { 'FORTALEZA': 680, 'JUAZEIRO DO NORTE': 144, 'SOBRAL': 142 },
        C2: { 'FORTALEZA': 680, 'JUAZEIRO DO NORTE': 142, 'SOBRAL': 142 }
    };
    const ordemBloco = { 'AMPLA': 1, 'NEGRO': 2, 'PCD': 3, 'FORA': 4 };
    const fmt = (n) => n.toLocaleString('pt-BR');
    for (const cen of ['C1', 'C2']) {
        clickTab(cen);
        for (const m of MUNS) {
            clickMun(cen, m);
            const linhas = linhasDe(cen);
            const dados = app.dados.cenarios[cen].municipios[m].lista;
            ok(cen + ' ' + m + ': linhas exibidas = esperado', linhas.length === esperadosLinhas[cen][m], linhas.length + ' / ' + esperadosLinhas[cen][m]);
            // Ordem obrigatória: AD -> NEG -> PcD -> FORA; posição crescente; nota decrescente; DOM = dados
            let blocoOk = true, posOk = true, notaOk = true, cgOk = true;
            let lastB = 0, lastPos = 0, lastNota = Infinity, lastCg = 0;
            for (let i = 0; i < dados.length; i++) {
                const r = dados[i];
                const b = ordemBloco[r.modalidade_ocupacao];
                if (b < lastB) blocoOk = false;
                if (b !== lastB) { lastPos = 0; lastNota = Infinity; lastCg = 0; lastB = b; }
                if (r.modalidade_ocupacao !== 'FORA') {
                    if (!(r.posicao_modalidade > lastPos)) posOk = false;
                    lastPos = r.posicao_modalidade;
                } else {
                    if (!(r.posicao_geral > lastCg)) cgOk = false;
                }
                if (!(r.nota <= lastNota + 1e-9)) notaOk = false;
                if (r.nota === lastNota && r.modalidade_ocupacao !== 'FORA' && !(r.posicao_geral > lastCg)) cgOk = false;
                lastNota = r.nota; lastCg = r.posicao_geral;
                if (!linhas[i] || linhas[i].getAttribute('data-pedido') !== r.pedido) blocoOk = false;
                const idx = parseInt(linhas[i].cells[0].textContent.trim(), 10);
                if (idx !== i + 1 || idx !== r.ordem_exibicao) posOk = false;
                if (modalidadeLinha(linhas[i]) !== r.modalidade_ocupacao) blocoOk = false;
            }
            const mods = dados.map((r) => r.modalidade_ocupacao);
            const ultAD = mods.lastIndexOf('AMPLA'), primNEG = mods.indexOf('NEGRO'), ultNEG = mods.lastIndexOf('NEGRO');
            const primPCD = mods.indexOf('PCD'), ultPCD = mods.lastIndexOf('PCD'), primFORA = mods.indexOf('FORA');
            const blocos = (primNEG === -1 || ultAD < primNEG) && (primPCD === -1 || ultNEG === -1 || ultNEG < primPCD) && (primFORA === -1 || ultPCD < primFORA);
            ok(cen + ' ' + m + ': blocos AD → NEG → PcD → FORA (nenhum NEG antes do último AD; nenhum PcD antes do último NEG)',
                blocos, 'ultAD=' + ultAD + ' primNEG=' + primNEG + ' ultNEG=' + ultNEG + ' primPCD=' + primPCD + ' ultPCD=' + ultPCD + ' primFORA=' + primFORA);
            ok(cen + ' ' + m + ': posição crescente no bloco, nota decrescente e CG desempatando (DOM = dados)',
                blocoOk && posOk && notaOk && cgOk, [blocoOk, posOk, notaOk, cgOk].join(','));
            // Cards de indicadores
            const cards = $$('#t3Cards' + cen + ' .t3-card-number').map((x) => x.textContent.trim());
            const ind = app.dados.indicadores[cen][m];
            const cardsOk = cards.length === 6 && cards[0] === fmt(ind.vagas.TOTAL) && cards[1] === fmt(ind.ocupadas_antes_t3.TOTAL) &&
                cards[2] === fmt(ind.restantes_t3.TOTAL) && cards[3] === fmt(ind.previstas_t3.TOTAL) &&
                cards[4] === fmt(ind.total_final.TOTAL) && cards[5] === fmt(ind.nao_preenchidas.TOTAL);
            ok(cen + ' ' + m + ': 6 cards de indicadores conferem com os dados', cardsOk, cards.join('|'));
            // Tabela de indicadores por modalidade
            const tabelaInd = $$('#t3Indicadores' + cen + ' tbody tr');
            const linTotal = tabelaInd.length ? tabelaInd[tabelaInd.length - 1].innerText.replace(/\s+/g, ' ') : '';
            ok(cen + ' ' + m + ': tabela de indicadores (linha TOTAL do município)',
                tabelaInd.length === 4 && linTotal.includes('TOTAL do município') && linTotal.includes(fmt(ind.vagas.TOTAL)) &&
                linTotal.includes(fmt(ind.ocupadas_antes_t3.TOTAL)) && linTotal.includes(fmt(ind.previstas_t3.TOTAL)) &&
                linTotal.includes(fmt(ind.restantes_t3.TOTAL)) && linTotal.includes(fmt(ind.total_final.TOTAL)), linTotal);
            // Contagem por modalidade no DOM
            let modDomOk = true; const contDom = {};
            for (const mod of ['AMPLA', 'NEGRO', 'PCD', 'FORA']) {
                contDom[mod] = linhas.filter((tr) => modalidadeLinha(tr) === mod).length;
                if (contDom[mod] !== dados.filter((r) => r.modalidade_ocupacao === mod).length) modDomOk = false;
            }
            ok(cen + ' ' + m + ': contagem por modalidade no DOM = dados', modDomOk, JSON.stringify(contDom));
            // Badges de situação
            const nT1 = linhas.filter((tr) => tr.querySelector('.col-situacao .class-t1')).length;
            const nT2 = linhas.filter((tr) => tr.querySelector('.col-situacao .class-t2')).length;
            const nT3 = linhas.filter((tr) => tr.querySelector('.col-situacao .class-t3')).length;
            const nFora = linhas.filter((tr) => tr.querySelector('.col-situacao .class-fora')).length;
            ok(cen + ' ' + m + ': badges de situação (T1/T2/T3/FORA) conferem com os indicadores',
                nT1 === ind.chamados_t1 && nT2 === ind.chamados_t2 && nT3 === ind.previstas_t3.TOTAL &&
                nFora === dados.filter((r) => r.situacao === 'FORA').length, [nT1, nT2, nT3, nFora].join('/'));
            ok(cen + ' ' + m + ': linhas previstas T3 não exibem "Oficial: —"',
                !linhas.some((tr) => tr.querySelector('.col-situacao .class-t3') && /Oficial: —/.test(tr.innerText)));
            ok(cen + ' ' + m + ': subtítulo/contagem da lista exibida',
                (function () {
                    const el = document.getElementById('t3Results' + cen);
                    const txt = (el ? el.textContent : '');
                    return txt === fmt(linhas.length);
                })(), (document.getElementById('t3Results' + cen) || {}).textContent || '');
        }
    }

    // =====================================================================
    // 3. Controles dos cenários: município, busca, filtros, modais
    // =====================================================================
    clickTab('C1');
    clickMun('C1', 'FORTALEZA');
    document.getElementById('t3LimparC1').click();
    let linhas = linhasDe('C1');
    ok('C1 Fortaleza: limpar restaura 680 linhas e estado inicial',
        linhas.length === 680 && app.estado.C1.busca === '' && app.estado.C1.modalidade === 'todas' && app.estado.C1.situacao === 'todas');
    setInput('t3BuscaC1', '418');
    linhas = linhasDe('C1');
    ok('Busca por pedido exato 418 → 1 linha (ARI MARCIO DE FARIAS)',
        linhas.length === 1 && linhas[0].getAttribute('data-pedido') === '418' && /ARI MARCIO DE FARIAS/.test(linhas[0].innerText), linhas.length + ' ' + pedidosDe(linhas).join(','));
    // Modal de detalhes do cenário (T3 previsto 418)
    linhas[0].querySelector('.t3-btn-detalhe').click();
    await sleep(60);
    const modal = $('#modalT3');
    let bodyTxt = $('#modalT3Body').innerText;
    ok('Modal T3 abre para 418 (título, corpo e modal-aberto)',
        !modal.hidden && document.body.classList.contains('modal-aberto') && $('#modalT3Titulo').textContent === 'ARI MARCIO DE FARIAS',
        $('#modalT3Titulo').textContent);
    ok('Modal C1 418: identificação, situação, modalidade, posição, regra, justificativa e ordem T3',
        /Cenário 1/.test($('#modalT3Eyebrow').textContent) && /Previsão da T3 — Cenário 1 — Aplicação correta do edital/.test(bodyTxt) &&
        /Fortaleza \(cód\. 10\)/.test(bodyTxt) && /Número do pedido\s*\n?418/.test(bodyTxt) && /189º/.test(bodyTxt) &&
        /T3 — previsto/.test(bodyTxt) && /Ampla concorrência \(AD\)/.test(bodyTxt) && /189\/510/.test(bodyTxt) &&
        /Regra aplicada/i.test(bodyTxt) && /T3 nº 1/.test(bodyTxt) && /Justificativa/i.test(bodyTxt) && !/undefined|null/.test(bodyTxt) && /680 vagas/.test(bodyTxt),
        bodyTxt.slice(0, 140));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await sleep(40);
    ok('Modal T3 fecha com Escape', modal.hidden && !document.body.classList.contains('modal-aberto'));
    // Item 74 em C1
    setInput('t3BuscaC1', '8939');
    linhas = linhasDe('C1');
    ok('Busca pedido 8939 em C1 Fortaleza → 1 linha', linhas.length === 1 && linhas[0].getAttribute('data-pedido') === '8939');
    const txt8939 = linhas[0].innerText;
    ok('Linha 8939 (C1): ocupa AMPLA 293/510 com tag do item 74 e T1 preservado',
        /AMPLA/.test(txt8939) && /293\/510/.test(txt8939) && /Item 74/.test(txt8939) && /T1 — nomeado/.test(txt8939), txt8939.replace(/\s+/g, ' ').slice(0, 180));
    // Busca por nome sem caixa/acento
    setInput('t3BuscaC1', 'marli');
    const esperadoMarli = app.dados.cenarios.C1.municipios.FORTALEZA.lista.filter((r) => norm(r.nome).includes('marli')).map((r) => r.pedido);
    linhas = linhasDe('C1');
    ok('Busca por nome "marli" (sem caixa/acento) preserva a ordem dos dados',
        linhas.length === esperadoMarli.length && esperadoMarli.length > 0 && JSON.stringify(pedidosDe(linhas)) === JSON.stringify(esperadoMarli),
        linhas.length + ' / ' + esperadoMarli.length);
    // Busca sem resultado
    setInput('t3BuscaC1', 'zzzzzznaoexiste');
    linhas = $$('#t3CorpoC1 tr');
    ok('Busca sem resultado: td.empty-cell e exportações desabilitadas',
        linhas.length === 1 && !!linhas[0].querySelector('td.empty-cell') && $('#t3ExportCsvC1').disabled && $('#t3ExportJsonC1').disabled);
    document.getElementById('t3LimparC1').click();
    ok('Limpar filtros C1 restaura campos e 680 linhas',
        document.getElementById('t3BuscaC1').value === '' && document.getElementById('t3ModalidadeC1').value === 'todas' &&
        document.getElementById('t3SituacaoC1').value === 'todas' && linhasDe('C1').length === 680);

    // Filtro por modalidade
    setSelect('t3ModalidadeC1', 'NEGRO');
    linhas = linhasDe('C1');
    let esp = app.dados.cenarios.C1.municipios.FORTALEZA.lista.filter((r) => r.modalidade_ocupacao === 'NEGRO');
    ok('Filtro modalidade NEGRO (C1 Fortaleza): linhas e ordem = dados',
        linhas.length === esp.length && esp.length > 0 && linhas.every((tr) => modalidadeLinha(tr) === 'NEGRO') &&
        JSON.stringify(pedidosDe(linhas)) === JSON.stringify(esp.map((r) => r.pedido)), linhas.length + ' / ' + esp.length);
    // + situação T3
    setSelect('t3SituacaoC1', 'T3');
    linhas = linhasDe('C1');
    esp = app.dados.cenarios.C1.municipios.FORTALEZA.lista.filter((r) => r.modalidade_ocupacao === 'NEGRO' && r.situacao === 'T3');
    ok('Filtro NEGRO + situação T3 (C1 Fortaleza)',
        linhas.length === esp.length && esp.length > 0 && linhas.every((tr) => tr.querySelector('.col-situacao .class-t3')), linhas.length + ' / ' + esp.length);
    ok('Barra de filtros ativos exibe município, modalidade e situação',
        /Modalidade: Negros \(NEG\)/.test($('#t3ActiveFiltersC1').innerText) && /Situação: T3 — previsto/.test($('#t3ActiveFiltersC1').innerText) &&
        /Município: Fortaleza/.test($('#t3ActiveFiltersC1').innerText), $('#t3ActiveFiltersC1').innerText.replace(/\s+/g, ' '));
    // Situação T1
    setSelect('t3SituacaoC1', 'T1');
    linhas = linhasDe('C1');
    esp = app.dados.cenarios.C1.municipios.FORTALEZA.lista.filter((r) => r.modalidade_ocupacao === 'NEGRO' && r.situacao === 'T1');
    ok('Filtro NEGRO + situação T1 (C1 Fortaleza): inclui já chamados',
        linhas.length === esp.length && linhas.every((tr) => tr.querySelector('.col-situacao .class-t1')), linhas.length + ' / ' + esp.length);
    // AMPLA + já chamados (T1/T2)
    setSelect('t3ModalidadeC1', 'AMPLA');
    setSelect('t3SituacaoC1', 'chamados');
    linhas = linhasDe('C1');
    esp = app.dados.cenarios.C1.municipios.FORTALEZA.lista.filter((r) => r.modalidade_ocupacao === 'AMPLA' && (r.situacao === 'T1' || r.situacao === 'T2'));
    ok('Filtro AMPLA + já chamados T1/T2 (C1 Fortaleza)',
        linhas.length === esp.length && linhas.every((tr) => tr.querySelector('.col-situacao .class-t1') || tr.querySelector('.col-situacao .class-t2')), linhas.length + ' / ' + esp.length);
    // Busca combinada com filtro
    setSelect('t3ModalidadeC1', 'PCD');
    setSelect('t3SituacaoC1', 'todas');
    setInput('t3BuscaC1', '11379');
    linhas = linhasDe('C1');
    ok('Busca 11379 + modalidade PCD (C1 Fortaleza): dual em PCD', linhas.length === 1 && linhas[0].getAttribute('data-pedido') === '11379' &&
        modalidadeLinha(linhas[0]) === 'PCD' && /DUAL PcD \+ Negro/.test(linhas[0].innerText), linhas.length ? linhas[0].innerText.replace(/\s+/g, ' ').slice(0, 160) : '');
    document.getElementById('t3LimparC1').click();

    // C1 Juazeiro: 2 chamados excedentes FORA ao final
    clickMun('C1', 'JUAZEIRO DO NORTE');
    linhas = linhasDe('C1');
    const ult = linhas.slice(-2);
    ok('C1 Juazeiro: 144 linhas e os 2 chamados excedentes FORA ao final (10178, 26382)',
        linhas.length === 144 && ult.length === 2 &&
        ult.every((tr) => tr.querySelector('.col-ocupacao .seg-fora') && tr.querySelector('.col-situacao .class-t2') && /chamado excedente/i.test(tr.innerText)) &&
        pedidosDe(ult).join(',') === '10178,26382', pedidosDe(ult).join(','));
    ok('C1 Juazeiro: 144 = 142 vagas + 2 chamados excedentes; contagem por modalidade',
        linhasDe('C1').filter((tr) => modalidadeLinha(tr) === 'FORA').length === 2 &&
        linhasDe('C1').filter((tr) => modalidadeLinha(tr) === 'AMPLA').length === 107 &&
        linhasDe('C1').filter((tr) => modalidadeLinha(tr) === 'NEGRO').length === 28 &&
        linhasDe('C1').filter((tr) => modalidadeLinha(tr) === 'PCD').length === 7);
    setInput('t3BuscaC1', '10178');
    linhas = linhasDe('C1');
    linhas[0].querySelector('.t3-btn-detalhe').click();
    await sleep(50);
    bodyTxt = $('#modalT3Body').innerText.toLowerCase();
    ok('Modal C1 do chamado excedente 10178: FORA, chamado excedente, T2 e não ocupa vaga',
        !modal.hidden && /fora/.test(bodyTxt) && /chamado excedente/.test(bodyTxt) && /t2/.test(bodyTxt) && /não ocupa vaga/.test(bodyTxt), bodyTxt.slice(0, 160));
    $('#btnFecharModalT3').click();
    await sleep(30);
    ok('Botão X fecha o modal T3', modal.hidden && !document.body.classList.contains('modal-aberto'));
    document.getElementById('t3LimparC1').click();
    setSelect('t3SituacaoC1', 'chamados');
    ok('C1 Juazeiro: filtro já chamados T1/T2 = 122 (120 ocupando + 2 excedentes)', linhasDe('C1').length === 122, String(linhasDe('C1').length));
    document.getElementById('t3LimparC1').click();
    setSelect('t3ModalidadeC1', 'FORA');
    ok('C1 Juazeiro: filtro modalidade FORA = 2', linhasDe('C1').length === 2 && linhasDe('C1').every((tr) => !!tr.querySelector('.col-situacao .class-t2')), String(linhasDe('C1').length));
    document.getElementById('t3LimparC1').click();
    clickMun('C1', 'FORTALEZA');

    // C2 Juazeiro e Fortaleza
    clickTab('C2');
    clickMun('C2', 'JUAZEIRO DO NORTE');
    ok('C2 Juazeiro: 142 linhas (sem FORA)', linhasDe('C2').length === 142 && app.dados.cenarios.C2.municipios['JUAZEIRO DO NORTE'].lista.every((r) => r.modalidade_ocupacao !== 'FORA'));
    setSelect('t3SituacaoC2', 'T3');
    linhas = linhasDe('C2');
    ok('C2 Juazeiro: filtro T3 = 20 (AD 9 + NEG 10 + PcD 1)',
        linhas.length === 20 && linhas.every((tr) => tr.querySelector('.col-situacao .class-t3')) &&
        linhas.filter((tr) => modalidadeLinha(tr) === 'AMPLA').length === 9 &&
        linhas.filter((tr) => modalidadeLinha(tr) === 'NEGRO').length === 10 &&
        linhas.filter((tr) => modalidadeLinha(tr) === 'PCD').length === 1, String(linhas.length));
    setSelect('t3ModalidadeC2', 'AMPLA');
    ok('C2 Juazeiro: filtro T3 + AMPLA = 9', linhasDe('C2').length === 9, String(linhasDe('C2').length));
    document.getElementById('t3LimparC2').click();
    clickMun('C2', 'FORTALEZA');
    setInput('t3BuscaC2', '13343');
    linhas = linhasDe('C2');
    ok('C2 Fortaleza: busca 13343 (último previsto T3 em AMPLA: 510/510, T3 nº 107)',
        linhas.length === 1 && /510\/510/.test(linhas[0].innerText) && /T3 nº 107/.test(linhas[0].innerText), linhas.length ? linhas[0].innerText.replace(/\s+/g, ' ').slice(0, 200) : '');
    setInput('t3BuscaC2', '11379');
    linhas = linhasDe('C2');
    ok('C2 Fortaleza: 11379 dual em PCD 32/34',
        linhas.length === 1 && modalidadeLinha(linhas[0]) === 'PCD' && /32\/34/.test(linhas[0].innerText) && /DUAL PcD \+ Negro/.test(linhas[0].innerText),
        linhas.length ? linhas[0].innerText.replace(/\s+/g, ' ').slice(0, 220) : '');
    linhas[0].querySelector('.t3-btn-detalhe').click();
    await sleep(50);
    bodyTxt = $('#modalT3Body').innerText;
    ok('Modal C2 de 11379: cenário 2, dual, PCD 32/34 e método observado',
        !modal.hidden && /Cenário 2/.test($('#modalT3Eyebrow').textContent) && /Previsão da T3 — Cenário 2 — Método observado da SEAS/.test(bodyTxt) &&
        /Dual PcD \+ Negro/i.test(bodyTxt) && /PcD/.test(bodyTxt) && /32\/34/.test(bodyTxt) && !/undefined|null/.test(bodyTxt) && /680 vagas/.test(bodyTxt), bodyTxt.slice(0, 160));
    $('#modalT3 .modal-backdrop').click();
    await sleep(30);
    ok('Backdrop fecha o modal T3', modal.hidden);
    document.getElementById('t3LimparC2').click();

    // =====================================================================
    // 4. Comparação individual entre cenários
    // =====================================================================
    const rowsComp = () => $$('#t3CompCorpo tr').filter((tr) => !tr.querySelector('.empty-cell'));
    const pedidosComp = () => pedidosDe(rowsComp());
    document.getElementById('t3CompLimpar').click();
    ok('Comparação: 320 linhas e 9 grupos', rowsComp().length === 320 && $$('#t3CompGrupos .t3-group-btn').length === 9, String(rowsComp().length));
    ok('Comparação: DOM = lista da API (ordem preservada)',
        JSON.stringify(pedidosComp()) === JSON.stringify(app.filtrarComparacao().map((r) => r.pedido)) &&
        JSON.stringify(pedidosComp()) === JSON.stringify(app.dados.comparacao.lista.map((r) => r.pedido)));
    {
        // ordem: município; bloco C1 (AD->NEG->PcD->FORA); posição/CG
        const L = app.dados.comparacao.lista;
        let ordemOk = true, prevMun = -1, prevB = 0, prevPos = 0, prevCg = 0, prevM = '';
        for (const r of L) {
            const mi = MUNS.indexOf(r.municipio);
            if (mi < prevMun) ordemOk = false;
            if (r.municipio !== prevM) { prevM = r.municipio; prevB = 0; prevPos = 0; prevCg = 0; }
            const b = ordemBloco[r.c1_modalidade_ocupacao];
            if (b < prevB) ordemOk = false;
            if (b !== prevB) { prevB = b; prevPos = 0; prevCg = 0; }
            if (r.c1_modalidade_ocupacao === 'FORA') { if (!(r.posicao_geral > prevCg)) ordemOk = false; prevCg = r.posicao_geral; }
            else { if (!(r.c1_posicao_modalidade > prevPos)) ordemOk = false; prevPos = r.c1_posicao_modalidade; }
            prevMun = Math.max(prevMun, mi);
        }
        ok('Comparação ordenada por município → bloco C1 (AD → NEG → PcD → FORA) → posição/CG', ordemOk);
    }
    ok('Nenhuma tag da comparação rotula automaticamente como prejudicado e a nota explica a leitura',
        $$('#t3CompCorpo .tag').every((t) => !/prejudicad/i.test(t.textContent)) && /não classifica automaticamente/.test($('#t3CompNota').textContent));

    const esperadosGrupos = { todos: 320, ambos: 174, somente_c1: 50, somente_c2: 48, muda_modalidade: 146, perde_reserva: 44, ganha_reserva: 0, difere_ordem: 174, chamados_alt: 48 };
    for (const g of GRUPOS) {
        const btn = $('#t3CompGrupos .t3-group-btn[data-grupo="' + g + '"]');
        btn.click();
        const rr = rowsComp();
        const api = app.filtrarComparacao();
        const n = esperadosGrupos[g];
        const btnAtivo = $('#t3CompGrupos .t3-group-btn[data-grupo="' + g + '"]');
        const okG = rr.length === n && api.length === n && JSON.stringify(pedidosDe(rr)) === JSON.stringify(api.map((r) => r.pedido)) &&
            (n === 0 || $('#t3CompResults').textContent === String(n)) && !!btnAtivo && btnAtivo.classList.contains('active');
        ok('Grupo "' + g + '": ' + n + ' linhas (DOM = API = contagem)', okG, 'dom ' + rr.length + ' api ' + api.length + ' texto ' + $('#t3CompResults').textContent);
        if (g === 'ganha_reserva') {
            ok('Grupo vazio (ganha_reserva): td.empty-cell, exportações desabilitadas e CSV = cabeçalho + CRLF',
                $$('#t3CompCorpo td.empty-cell').length === 1 && $('#t3CompExportCsv').disabled && $('#t3CompExportJson').disabled &&
                app.gerarCsvComparacao({ grupo: 'ganha_reserva', municipio: 'todos', busca: '' }) === '\uFEFF' + app.dados.colunas.comparacao.join(';') + '\r\n');
        }
        if (g === 'ambos') {
            ok('Grupo ambos: todos previstos T3 nos dois cenários', api.every((r) => r.ambos_t3 && r.c1_situacao === 'T3' && r.c2_situacao === 'T3'));
            ok('Descrição do grupo ativo atualizada (Previstos nos dois cenários (174))', /Previstos nos dois cenários \(174\)/.test($('#t3CompGrupoDesc').innerText), $('#t3CompGrupoDesc').innerText.slice(0, 90));
        }
        if (g === 'perde_reserva') {
            ok('Grupo perde oportunidade em reserva: NEGRO/PcD no C1 e FORA no C2, sem chamado T1/T2',
                api.every((r) => ['NEGRO', 'PCD'].includes(r.c1_modalidade_ocupacao) && r.c2_modalidade_ocupacao === 'FORA' && !r.chamado_t1 && !r.chamado_t2));
        }
        if (g === 'somente_c2') {
            ok('Grupo somente no Cenário 2: todos ocupam AMPLA no C2 (ganho em ampla, não em reserva)',
                api.every((r) => r.somente_c2 && r.c2_modalidade_ocupacao === 'AMPLA' && !r.ganha_oportunidade_reserva));
        }
        if (g === 'somente_c1') {
            ok('Grupo somente no Cenário 1: 39 NEGRO + 5 PcD + 6 AMPLA, todos FORA no C2',
                api.every((r) => r.somente_c1 && r.c2_modalidade_ocupacao === 'FORA') &&
                api.filter((r) => r.c1_modalidade_ocupacao === 'NEGRO').length === 39 &&
                api.filter((r) => r.c1_modalidade_ocupacao === 'PCD').length === 5 &&
                api.filter((r) => r.c1_modalidade_ocupacao === 'AMPLA').length === 6);
        }
        if (g === 'chamados_alt') {
            ok('Grupo chamados T1/T2 com modalidade alterada: 41 T1 AMPLA→NEGRO, 3 T1 AMPLA→PcD, 2 T2 NEGRO→PcD, 2 T2 FORA→AMPLA',
                api.filter((r) => r.chamado_t1 && r.c1_modalidade_ocupacao === 'AMPLA' && r.c2_modalidade_ocupacao === 'NEGRO').length === 41 &&
                api.filter((r) => r.chamado_t1 && r.c1_modalidade_ocupacao === 'AMPLA' && r.c2_modalidade_ocupacao === 'PCD').length === 3 &&
                api.filter((r) => r.chamado_t2 && r.c1_modalidade_ocupacao === 'NEGRO' && r.c2_modalidade_ocupacao === 'PCD').length === 2 &&
                api.filter((r) => r.chamado_t2 && r.c1_modalidade_ocupacao === 'FORA' && r.c2_modalidade_ocupacao === 'AMPLA').length === 2);
        }
    }
    document.getElementById('t3CompLimpar').click();
    ok('Limpar filtros da comparação restaura 320 linhas e grupo todos',
        rowsComp().length === 320 && $('#t3CompGrupos .t3-group-btn.active').getAttribute('data-grupo') === 'todos' &&
        $('#t3CompBusca').value === '' && $('#t3CompMunicipio').value === 'todos');

    // Filtro por município e contagens dinâmicas dos grupos
    const REF_MUN = {
        'FORTALEZA': { todos: 208, ambos: 112, somente_c1: 33, somente_c2: 33, muda_modalidade: 96, perde_reserva: 28, ganha_reserva: 0, difere_ordem: 112, chamados_alt: 30 },
        'JUAZEIRO DO NORTE': { todos: 44, ambos: 11, somente_c1: 11, somente_c2: 9, muda_modalidade: 33, perde_reserva: 11, ganha_reserva: 0, difere_ordem: 11, chamados_alt: 13 },
        'SOBRAL': { todos: 68, ambos: 51, somente_c1: 6, somente_c2: 6, muda_modalidade: 17, perde_reserva: 5, ganha_reserva: 0, difere_ordem: 51, chamados_alt: 5 }
    };
    for (const m of MUNS) {
        setSelect('t3CompMunicipio', m);
        const rr = rowsComp();
        const cont = {};
        for (const g of GRUPOS) cont[g] = $('#t3CompGrupos .t3-group-btn[data-grupo="' + g + '"] .t3-group-count').textContent;
        const contOk = GRUPOS.every((g) => cont[g] === String(REF_MUN[m][g]));
        ok('Comparação ' + m + ': ' + REF_MUN[m].todos + ' linhas e contagens dos 9 grupos refletem o município',
            rr.length === REF_MUN[m].todos && rr.every((tr) => norm(tr.cells[0].textContent).includes(norm(m))) && contOk, JSON.stringify(cont));
    }
    $('#t3CompGrupos .t3-group-btn[data-grupo="perde_reserva"]').click();
    ok('Sobral + perde oportunidade em reserva = 5 linhas', rowsComp().length === 5 && rowsComp().every((tr) => /Sobral/.test(tr.cells[0].textContent) && /Perde oportunidade em reserva/.test(tr.innerText)), String(rowsComp().length));
    document.getElementById('t3CompLimpar').click();

    // Busca e modais da comparação
    setInput('t3CompBusca', '418');
    let rr = rowsComp();
    ok('Comparação: busca por pedido 418 (todos os municípios) = 1 linha (Somente no Cenário 1)',
        rr.length === 1 && rr[0].getAttribute('data-pedido') === '418' && /Fortaleza/.test(rr[0].cells[0].textContent) && /Somente no Cenário 1/.test(rr[0].innerText), String(rr.length));
    rr[0].querySelector('.t3-comp-detalhe').click();
    await sleep(50);
    let bt = $('#modalT3Body').innerText;
    ok('Modal de comparação 418: resumo objetivo, flag, os dois cenários, AD e FORA, sem rótulo automático',
        !modal.hidden && $('#modalT3Titulo').textContent === 'ARI MARCIO DE FARIAS' && /Comparação individual/.test($('#modalT3Eyebrow').textContent) &&
        /RESUMO OBJETIVO DA COMPARAÇÃO/i.test(bt) && /Somente no Cenário 1/.test(bt) && /Previsto na T3 somente no Cenário 1/.test(bt) &&
        /T3 — Aplicação correta do edital/i.test(bt) && /T3 — Método observado da SEAS/i.test(bt) && /Ampla concorrência \(AD\)/.test(bt) &&
        /Fora da alocação \(FORA\)/.test(bt) && /não classifica automaticamente/.test(bt) && !/undefined|null/.test(bt), bt.slice(0, 160));
    $('#modalT3 .modal-backdrop').click();
    await sleep(30);
    ok('Modal de comparação fecha no backdrop', modal.hidden);
    setInput('t3CompBusca', 'zzzzzznaoexiste');
    ok('Comparação sem resultado: td.empty-cell, exportações desabilitadas',
        $$('#t3CompCorpo td.empty-cell').length === 1 && rowsComp().length === 0 && $('#t3CompExportCsv').disabled && $('#t3CompExportJson').disabled);
    document.getElementById('t3CompLimpar').click();
    setInput('t3CompBusca', '8939');
    rr = rowsComp();
    ok('Comparação: busca 8939 = 1 linha (T1 com modalidade alterada AMPLA x NEGRO)',
        rr.length === 1 && /T1 — nomeado/.test(rr[0].innerText) && /AMPLA/.test(rr[0].innerText) && /NEGRO/.test(rr[0].innerText) &&
        /Chamado T1\/T2 com modalidade alterada/.test(rr[0].innerText), String(rr.length));
    rr[0].querySelector('.t3-comp-detalhe').click();
    await sleep(50);
    bt = $('#modalT3Body').innerText;
    ok('Modal de comparação 8939: T1 preservado, modalidades AD x NEGRO e cenário 2',
        !modal.hidden && /T1 — nomeado/.test(bt) && /T1: sim/.test(bt) && /NEGRO/.test(bt) && /Ampla concorrência \(AD\)/.test(bt) &&
        /Chamado T1\/T2 com modalidade alterada/.test(bt) && /T3 — Método observado da SEAS/i.test(bt), bt.slice(0, 160));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await sleep(30);
    ok('Escape fecha o modal de comparação', modal.hidden);
    document.getElementById('t3CompLimpar').click();
    // Busca por nome na comparação (sem caixa)
    setInput('t3CompBusca', 'jose');
    const espCompJose = app.dados.comparacao.lista.filter((r) => norm(r.nome).includes('jose')).map((r) => r.pedido);
    ok('Comparação: busca por nome "jose" = filtro da API e preserva ordem',
        espCompJose.length > 0 && JSON.stringify(pedidosComp()) === JSON.stringify(espCompJose), rowsComp().length + ' / ' + espCompJose.length);
    document.getElementById('t3CompLimpar').click();
    // Chamado excedente de Juazeiro na comparação (10178)
    setInput('t3CompBusca', '10178');
    rr = rowsComp();
    ok('Comparação: 10178 (Juazeiro) = chamado excedente no C1 (FORA) x AMPLA no C2, T2 preservado',
        rr.length === 1 && /T2 — convocado/.test(rr[0].innerText) && /FORA/.test(rr[0].innerText) && /AMPLA/.test(rr[0].innerText) &&
        /Chamado T1\/T2 com modalidade alterada/.test(rr[0].innerText), rr.length ? rr[0].innerText.replace(/\s+/g, ' ').slice(0, 220) : '');
    document.getElementById('t3CompLimpar').click();

    // Tabelas de preenchimento e por município
    const pref = $$('#t3Preenchimento tbody tr');
    ok('Tabela de preenchimento por modalidade: 9 linhas', pref.length === 9, String(pref.length));
    const p0 = pref.length ? pref[0].innerText.replace(/\s+/g, ' ') : '';
    ok('Preenchimento Fortaleza AMPLA: C1 431/79 x C2 403/107 (deltas -28/+28)',
        /Fortaleza/.test(p0) && /Ampla concorrência \(AD\)/.test(p0) && /510 431 79 403 107 -28 \+28/.test(p0), p0);
    const pm = $$('#t3CompPorMunicipio tbody tr');
    const totalRow = pm.length ? pm[pm.length - 1].innerText.replace(/\s+/g, ' ') : '';
    ok('Tabela por município: 3 cidades + TOTAL consolidado (320/174/50/48/146/44/0/174/48)',
        pm.length === 4 && /TOTAL — 3 cidades/.test(totalRow) && /320 174 50 48 146 44 0 174 48/.test(totalRow), totalRow);

    // =====================================================================
    // 5. Tooltips da área T3 (delegação de eventos em elementos estáticos e dinâmicos)
    // =====================================================================
    clickTab('C1');
    clickMun('C1', 'FORTALEZA');
    document.getElementById('t3LimparC1').click();
    const tt = $('#tooltipGlobal');
    async function testarTT(sel, trecho, nome, caseInsensitive) {
        const el = $(sel);
        if (!el) { ok('Tooltip ' + nome, false, 'elemento ausente ' + sel); return; }
        el.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse', relatedTarget: null }));
        await sleep(440);
        const visivel = tt && !tt.hidden && tt.classList.contains('visivel');
        const texto = tt ? tt.textContent : '';
        const contem = !trecho || (caseInsensitive ? texto.toLowerCase().includes(trecho.toLowerCase()) : texto.includes(trecho));
        ok('Tooltip ' + nome, visivel && texto.length > 10 && contem, sel + ' => ' + texto.slice(0, 90));
        el.dispatchEvent(new PointerEvent('pointerout', { bubbles: true, pointerType: 'mouse', relatedTarget: null }));
        await sleep(140);
    }
    await testarTT('.t3-order-note .tt-hint', 'Ordem de exibição', 'ordem dos blocos (hero)');
    await testarTT('#t3CardsC1 .tt-hint', 'Total de vagas do município', 'cartão de vagas');
    await testarTT('#t3PainelC1 summary[data-tooltip-key="t3_metodologia"]', 'regras aplicadas', 'resumo de metodologia');
    await testarTT('#t3CorpoC1 .t3-row-tags .tag', 'item 74', 'tag dinâmica da tabela (item 74)');
    await testarTT('#t3CorpoC1 .t3-col-regra .t3-regra', 'Regra', 'regra aplicada (linha)');
    await testarTT('#t3CompGrupos .t3-group-btn[data-grupo="ambos"]', 'dois cenários', 'botão de grupo da comparação');
    await testarTT('#t3CorpoC1 .t3-nome .class-t3, #t3CorpoC1 .col-situacao .class-t3', 'Previsto para a T3', 'badge T3 (linha)');
    ok('Botão "Ver" da linha tem rótulo acessível e abre detalhes', (function () { const b = $('#t3CorpoC1 .t3-btn-detalhe'); return !!b && b.textContent.trim() === 'Ver' && b.getAttribute('type') === 'button'; })());
    await testarTT('#t3TabelaC1 th[data-tooltip-key="col_detalhes"]', 'ficha completa', 'cabeçalho Detalhes (T3)');
    await testarTT('#t3TabelaC1 th[data-tooltip-key="t3_col_cg"]', 'Classificação Geral oficial', 'cabeçalho CG da T3');
    {
        const elCg = $('#t3TabelaC1 th[data-tooltip-key="t3_col_cg"]');
        const clicavel = /Clique para ordenar/.test(elCg ? (elCg.getAttribute('data-tooltip') || '') : '');
        elCg.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse', relatedTarget: null }));
        await sleep(440);
        ok('Tooltip do CG da T3 não diz "Clique para ordenar" (coluna não ordenável)', !tt.hidden && !/Clique para ordenar/.test(tt.textContent), tt.textContent.slice(0, 100));
        elCg.dispatchEvent(new PointerEvent('pointerout', { bubbles: true, pointerType: 'mouse', relatedTarget: null }));
        await sleep(140);
    }
    await testarTT('#t3TabC1', 'Cenário 1 — T3 correta', 'aba Cenário 1', true);
    await testarTT('#t3TabC2', 'Cenário 2 — T3 pelo método observado', 'aba Cenário 2', true);
    await testarTT('#t3ExportCsvC1', '', 'botão Exportar CSV do cenário');
    ok('Tooltip oculto ao final dos testes de tooltip', tt && tt.hidden && !tt.classList.contains('visivel'));

    // =====================================================================
    // 6. Exportações da UI idênticas aos arquivos estáticos (CSV/JSON) + download
    // =====================================================================
    function parseCsvText(text) {
        if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
        const recs = []; let cur = '', inQ = false;
        for (let i = 0; i < text.length; i++) {
            const ch = text[i];
            if (inQ) { cur += ch; if (ch === '"') { if (text[i + 1] === '"') { cur += text[i + 1]; i++; } else inQ = false; } }
            else if (ch === '"') { inQ = true; cur += ch; }
            else if (ch === '\r' && text[i + 1] === '\n') { recs.push(cur); cur = ''; i++; }
            else cur += ch;
        }
        if (cur !== '') recs.push(cur);
        return recs;
    }
    function splitRec(raw) {
        const f = []; let cur = '', inQ = false;
        for (let i = 0; i < raw.length; i++) {
            const ch = raw[i];
            if (inQ) { if (ch === '"') { if (raw[i + 1] === '"') { cur += '"'; i++; } else inQ = false; } else cur += ch; }
            else if (ch === '"') inQ = true;
            else if (ch === ';') { f.push(cur); cur = ''; }
            else cur += ch;
        }
        f.push(cur); return f;
    }
    function loadCsv(recs) {
        const cols = splitRec(recs[0]);
        const rows = recs.slice(1).map((raw) => { const o = {}; splitRec(raw).forEach((v, i) => { o[cols[i]] = v; }); return { raw, o }; });
        return { header: recs[0], cols, rows };
    }
    function expectedCsv(head, rows) {
        if (!rows.length) return '\uFEFF' + head.header + '\r\n';
        return '\uFEFF' + head.header + '\r\n' + rows.map((r) => r.raw).join('\r\n') + '\r\n';
    }
    function firstDiff(a, b) {
        let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
        return 'pos ' + i + ' ui=' + JSON.stringify(a.slice(i, i + 70)) + ' expected=' + JSON.stringify(b.slice(i, i + 70));
    }
    function cmpCsv(nome, ui, head, rows) {
        const exp = expectedCsv(head, rows);
        ok(nome, ui === exp, ui === exp ? (rows.length + ' linhas') : firstDiff(ui, exp));
    }
    const fetchText = async (u) => (await fetch(u)).text();
    const fetchJson = async (u) => JSON.parse(await fetchText(u));

    // C1
    const c1 = loadCsv(parseCsvText(await fetchText('exportacoes/t3_cenario1_aplicacao_edital.csv')));
    ok('Estático C1: 966 registros', c1.rows.length === 966, String(c1.rows.length));
    const c1For = c1.rows.filter((r) => r.o.municipio === 'FORTALEZA');
    const c1Jua = c1.rows.filter((r) => r.o.municipio === 'JUAZEIRO DO NORTE');
    const c1Sob = c1.rows.filter((r) => r.o.municipio === 'SOBRAL');
    const uiC1For = app.gerarCsvCenario('C1', { municipio: 'FORTALEZA', busca: '', modalidade: 'todas', situacao: 'todas' });
    const uiC1Jua = app.gerarCsvCenario('C1', { municipio: 'JUAZEIRO DO NORTE', busca: '', modalidade: 'todas', situacao: 'todas' });
    const uiC1Sob = app.gerarCsvCenario('C1', { municipio: 'SOBRAL', busca: '', modalidade: 'todas', situacao: 'todas' });
    cmpCsv('CSV C1 Fortaleza (680) idêntico ao estático', uiC1For, c1, c1For);
    cmpCsv('CSV C1 Juazeiro do Norte (144) idêntico ao estático', uiC1Jua, c1, c1Jua);
    cmpCsv('CSV C1 Sobral (142) idêntico ao estático', uiC1Sob, c1, c1Sob);
    const uiC1Concat = '\uFEFF' + c1.header + '\r\n' + [uiC1For, uiC1Jua, uiC1Sob].map((t) => t.replace(/^\uFEFF/, '').replace(/^[^\r\n]*\r\n/, '').replace(/\r\n$/, '')).join('\r\n') + '\r\n';
    ok('CSV C1: união dos 3 municípios idêntica ao arquivo estático completo', uiC1Concat === '\uFEFF' + c1.header + '\r\n' + c1.rows.map((r) => r.raw).join('\r\n') + '\r\n');
    cmpCsv('CSV C1 Fortaleza NEGRO + T3 idêntico ao filtro estático', app.gerarCsvCenario('C1', { municipio: 'FORTALEZA', busca: '', modalidade: 'NEGRO', situacao: 'T3' }), c1, c1For.filter((r) => r.o.modalidade_ocupacao === 'NEGRO' && r.o.situacao === 'T3'));
    cmpCsv('CSV C1 Fortaleza busca "marli" idêntico ao filtro estático', app.gerarCsvCenario('C1', { municipio: 'FORTALEZA', busca: 'marli', modalidade: 'todas', situacao: 'todas' }), c1, c1For.filter((r) => norm(r.o.nome).includes('marli')));
    cmpCsv('CSV C1 Fortaleza busca "418" idêntico ao filtro estático', app.gerarCsvCenario('C1', { municipio: 'FORTALEZA', busca: '418', modalidade: 'todas', situacao: 'todas' }), c1, c1For.filter((r) => r.o.pedido === '418'));
    cmpCsv('CSV C1 Juazeiro modalidade FORA (2 excedentes)', app.gerarCsvCenario('C1', { municipio: 'JUAZEIRO DO NORTE', busca: '', modalidade: 'FORA', situacao: 'todas' }), c1, c1Jua.filter((r) => r.o.modalidade_ocupacao === 'FORA'));
    cmpCsv('CSV C1 Fortaleza AMPLA + chamados T1/T2', app.gerarCsvCenario('C1', { municipio: 'FORTALEZA', busca: '', modalidade: 'AMPLA', situacao: 'chamados' }), c1, c1For.filter((r) => r.o.modalidade_ocupacao === 'AMPLA' && (r.o.situacao === 'T1' || r.o.situacao === 'T2')));
    cmpCsv('CSV C1 Fortaleza PCD + T1', app.gerarCsvCenario('C1', { municipio: 'FORTALEZA', busca: '', modalidade: 'PCD', situacao: 'T1' }), c1, c1For.filter((r) => r.o.modalidade_ocupacao === 'PCD' && r.o.situacao === 'T1'));

    // C2
    const c2 = loadCsv(parseCsvText(await fetchText('exportacoes/t3_cenario2_metodo_observado_seas.csv')));
    ok('Estático C2: 964 registros', c2.rows.length === 964, String(c2.rows.length));
    const c2For = c2.rows.filter((r) => r.o.municipio === 'FORTALEZA');
    const c2Jua = c2.rows.filter((r) => r.o.municipio === 'JUAZEIRO DO NORTE');
    const c2Sob = c2.rows.filter((r) => r.o.municipio === 'SOBRAL');
    cmpCsv('CSV C2 Fortaleza (680) idêntico ao estático', app.gerarCsvCenario('C2', { municipio: 'FORTALEZA', busca: '', modalidade: 'todas', situacao: 'todas' }), c2, c2For);
    cmpCsv('CSV C2 Juazeiro do Norte (142) idêntico ao estático', app.gerarCsvCenario('C2', { municipio: 'JUAZEIRO DO NORTE', busca: '', modalidade: 'todas', situacao: 'todas' }), c2, c2Jua);
    cmpCsv('CSV C2 Sobral (142) idêntico ao estático', app.gerarCsvCenario('C2', { municipio: 'SOBRAL', busca: '', modalidade: 'todas', situacao: 'todas' }), c2, c2Sob);
    cmpCsv('CSV C2 Juazeiro AMPLA + T3', app.gerarCsvCenario('C2', { municipio: 'JUAZEIRO DO NORTE', busca: '', modalidade: 'AMPLA', situacao: 'T3' }), c2, c2Jua.filter((r) => r.o.modalidade_ocupacao === 'AMPLA' && r.o.situacao === 'T3'));
    cmpCsv('CSV C2 Fortaleza PCD + T3', app.gerarCsvCenario('C2', { municipio: 'FORTALEZA', busca: '', modalidade: 'PCD', situacao: 'T3' }), c2, c2For.filter((r) => r.o.modalidade_ocupacao === 'PCD' && r.o.situacao === 'T3'));
    cmpCsv('CSV C2 Fortaleza busca "11379"', app.gerarCsvCenario('C2', { municipio: 'FORTALEZA', busca: '11379', modalidade: 'todas', situacao: 'todas' }), c2, c2For.filter((r) => r.o.pedido === '11379'));

    // Comparação
    const cp = loadCsv(parseCsvText(await fetchText('exportacoes/t3_comparacao_cenarios.csv')));
    ok('Estático da comparação: 320 registros', cp.rows.length === 320, String(cp.rows.length));
    cmpCsv('CSV comparação (todos, todos os municípios) idêntico ao estático', app.gerarCsvComparacao({ grupo: 'todos', municipio: 'todos', busca: '' }), cp, cp.rows);
    cmpCsv('CSV comparação grupo perde_reserva idêntico ao estático', app.gerarCsvComparacao({ grupo: 'perde_reserva', municipio: 'todos', busca: '' }), cp, cp.rows.filter((r) => r.o.perde_oportunidade_reserva === 'SIM'));
    cmpCsv('CSV comparação Sobral + todos idêntico ao estático', app.gerarCsvComparacao({ grupo: 'todos', municipio: 'SOBRAL', busca: '' }), cp, cp.rows.filter((r) => r.o.municipio === 'SOBRAL'));
    cmpCsv('CSV comparação Fortaleza + ambos idêntico ao estático', app.gerarCsvComparacao({ grupo: 'ambos', municipio: 'FORTALEZA', busca: '' }), cp, cp.rows.filter((r) => r.o.municipio === 'FORTALEZA' && r.o.ambos_t3 === 'SIM'));
    cmpCsv('CSV comparação busca "8939" idêntico ao estático', app.gerarCsvComparacao({ grupo: 'todos', municipio: 'todos', busca: '8939' }), cp, cp.rows.filter((r) => r.o.pedido === '8939'));
    cmpCsv('CSV comparação grupo ganha_reserva (vazio) idêntico ao estático', app.gerarCsvComparacao({ grupo: 'ganha_reserva', municipio: 'todos', busca: '' }), cp, cp.rows.filter((r) => r.o.ganha_oportunidade_reserva === 'SIM'));
    cmpCsv('CSV comparação Juazeiro + chamados_alt idêntico ao estático', app.gerarCsvComparacao({ grupo: 'chamados_alt', municipio: 'JUAZEIRO DO NORTE', busca: '' }), cp, cp.rows.filter((r) => r.o.municipio === 'JUAZEIRO DO NORTE' && r.o.chamado_modalidade_alterada === 'SIM'));

    // JSON estáticos x UI
    const j1 = await fetchJson('exportacoes/t3_cenario1_aplicacao_edital.json');
    const j2 = await fetchJson('exportacoes/t3_cenario2_metodo_observado_seas.json');
    const jc = await fetchJson('exportacoes/t3_comparacao_cenarios.json');
    const uiJ1raw = app.gerarJsonCenario('C1', { municipio: 'FORTALEZA', busca: '', modalidade: 'todas', situacao: 'todas' });
    const uiJ1 = JSON.parse(uiJ1raw);
    ok('JSON C1 Fortaleza: lista idêntica à fatia estática, metadados e 680 registros',
        JSON.stringify(uiJ1.lista) === JSON.stringify(j1.lista.filter((r) => r.municipio === 'FORTALEZA')) && uiJ1.total_registros === 680 &&
        uiJ1.municipio === 'FORTALEZA' && JSON.stringify(uiJ1.metodologia) === JSON.stringify(j1.metodologia) &&
        JSON.stringify(uiJ1.colunas) === JSON.stringify(j1.colunas) && JSON.stringify(uiJ1.indicadores) === JSON.stringify(j1.indicadores), String(uiJ1.total_registros));
    ok('JSON da UI usa CRLF, newline final e não usa BOM (igual aos estáticos)',
        uiJ1raw.includes('\r\n') && !uiJ1raw.replace(/\r\n/g, '').includes('\n') && uiJ1raw.endsWith('\r\n') && uiJ1raw.charCodeAt(0) !== 0xFEFF);
    const uiJ1filtro = JSON.parse(app.gerarJsonCenario('C1', { municipio: 'JUAZEIRO DO NORTE', busca: '', modalidade: 'FORA', situacao: 'todas' }));
    ok('JSON C1 filtrado (Juazeiro + FORA): 2 registros, filtros e lista coerentes',
        uiJ1filtro.total_registros === 2 && uiJ1filtro.lista.length === 2 && uiJ1filtro.lista.every((r) => r.modalidade_ocupacao === 'FORA' && r.municipio === 'JUAZEIRO DO NORTE') &&
        uiJ1filtro.filtros.municipio === 'JUAZEIRO DO NORTE' && uiJ1filtro.filtros.modalidade === 'FORA', String(uiJ1filtro.total_registros));
    const uiJ2For = JSON.parse(app.gerarJsonCenario('C2', { municipio: 'FORTALEZA', busca: '', modalidade: 'todas', situacao: 'todas' }));
    const uiJ2Jua = JSON.parse(app.gerarJsonCenario('C2', { municipio: 'JUAZEIRO DO NORTE', busca: '', modalidade: 'todas', situacao: 'todas' }));
    const uiJ2Sob = JSON.parse(app.gerarJsonCenario('C2', { municipio: 'SOBRAL', busca: '', modalidade: 'todas', situacao: 'todas' }));
    ok('JSON C2: união dos 3 municípios idêntica à lista estática completa (964)',
        JSON.stringify([].concat(uiJ2For.lista, uiJ2Jua.lista, uiJ2Sob.lista)) === JSON.stringify(j2.lista) && uiJ2For.total_registros === 680,
        [uiJ2For.lista.length, uiJ2Jua.lista.length, uiJ2Sob.lista.length].join('/'));
    const uiJcRaw = app.gerarJsonComparacao({ grupo: 'todos', municipio: 'todos', busca: '' });
    const uiJc = JSON.parse(uiJcRaw);
    ok('JSON comparação: lista, grupos, colunas, resumo e preenchimento idênticos aos estáticos',
        JSON.stringify(uiJc.lista) === JSON.stringify(jc.lista) && JSON.stringify(uiJc.grupos) === JSON.stringify(jc.grupos) &&
        JSON.stringify(uiJc.colunas) === JSON.stringify(jc.colunas) && JSON.stringify(uiJc.resumo_por_municipio) === JSON.stringify(jc.resumo_por_municipio) &&
        JSON.stringify(uiJc.preenchimento_por_modalidade) === JSON.stringify(jc.preenchimento_por_modalidade) && uiJc.total_registros === 320 &&
        uiJcRaw.includes('\r\n') && uiJcRaw.endsWith('\r\n'), String(uiJc.total_registros));
    const uiJcFiltro = JSON.parse(app.gerarJsonComparacao({ grupo: 'somente_c2', municipio: 'SOBRAL', busca: '' }));
    ok('JSON comparação filtrado (Sobral + somente_c2 = 6) coerente',
        uiJcFiltro.total_registros === 6 && uiJcFiltro.lista.length === 6 && uiJcFiltro.lista.every((r) => r.municipio === 'SOBRAL' && r.somente_c2) &&
        uiJcFiltro.filtros.grupo === 'somente_c2' && uiJcFiltro.filtros.municipio === 'SOBRAL', String(uiJcFiltro.total_registros));

    // Integração dos botões de exportação (download real via Blob)
    async function capturarDownload(btn) {
        const origCreate = URL.createObjectURL;
        const origClick = HTMLAnchorElement.prototype.click;
        let blob = null, anchor = null;
        URL.createObjectURL = function (b) { blob = b; return origCreate.call(URL, b); };
        HTMLAnchorElement.prototype.click = function () { anchor = { download: this.download, href: this.href }; };
        try { btn.click(); } finally { URL.createObjectURL = origCreate; HTMLAnchorElement.prototype.click = origClick; }
        const text = blob ? new TextDecoder('utf-8', { ignoreBOM: true }).decode(await blob.arrayBuffer()) : null;
        return { text, name: anchor ? anchor.download : null, type: blob ? blob.type : null };
    }
    clickTab('C1');
    clickMun('C1', 'FORTALEZA');
    document.getElementById('t3LimparC1').click();
    setInput('t3BuscaC1', 'marli');
    {
        const d = await capturarDownload($('#t3ExportCsvC1'));
        ok('Botão "Exportar lista exibida (CSV)" do C1 baixa a lista filtrada (Fortaleza + busca marli)',
            d.text === app.gerarCsvCenario('C1', { municipio: 'FORTALEZA', busca: 'marli', modalidade: 'todas', situacao: 'todas' }) &&
            d.name === 't3_cenario1_aplicacao_edital_fortaleza_exibida.csv' && /text\/csv/.test(d.type || ''), d.name + ' / ' + (d.text ? d.text.length : 0) + ' bytes');
    }
    document.getElementById('t3LimparC1').click();
    clickTab('C2');
    clickMun('C2', 'SOBRAL');
    document.getElementById('t3LimparC2').click();
    {
        const d = await capturarDownload($('#t3ExportJsonC2'));
        const parsed = d.text ? JSON.parse(d.text) : null;
        ok('Botão "Exportar lista exibida (JSON)" do C2 baixa a lista de Sobral (142) com filtros',
            !!parsed && parsed.municipio === 'SOBRAL' && parsed.total_registros === 142 && parsed.lista.length === 142 &&
            parsed.filtros.municipio === 'SOBRAL' && d.name === 't3_cenario2_metodo_observado_seas_sobral_exibida.json' && /application\/json/.test(d.type || ''),
            d.name + ' / ' + (d.text ? d.text.length : 0) + ' bytes');
    }
    setSelect('t3CompMunicipio', 'SOBRAL');
    $('#t3CompGrupos .t3-group-btn[data-grupo="perde_reserva"]').click();
    {
        const d = await capturarDownload($('#t3CompExportCsv'));
        ok('Botão "Exportar (CSV)" da comparação baixa a lista exibida (Sobral + perde reserva = 5)',
            d.name === 't3_comparacao_cenarios_sobral_exibida.csv' &&
            d.text === app.gerarCsvComparacao({ grupo: 'perde_reserva', municipio: 'SOBRAL', busca: '' }) &&
            d.text.indexOf('\uFEFF') === 0, d.name + ' / ' + (d.text ? d.text.length : 0) + ' bytes');
    }
    document.getElementById('t3CompLimpar').click();
    setInput('t3CompBusca', '418');
    {
        const d = await capturarDownload($('#t3CompExportJson'));
        const parsed = d.text ? JSON.parse(d.text) : null;
        ok('Botão "Exportar (JSON)" da comparação baixa o filtro por busca (418) coerente',
            !!parsed && parsed.total_registros === 1 && parsed.lista.length === 1 && parsed.lista[0].pedido === '418' &&
            parsed.filtros.busca === '418' && d.name === 't3_comparacao_cenarios_todos_exibida.json',
            d.name + ' / ' + (d.text ? d.text.length : 0) + ' bytes');
    }
    document.getElementById('t3CompLimpar').click();

    // =====================================================================
    // 7. Classificação principal: ordem padrão AD → NEG → PcD → FORA e ordenações manuais
    // =====================================================================
    const totalPorMun = { 'FORTALEZA': 1865, 'JUAZEIRO DO NORTE': 362, 'SOBRAL': 344 };
    const cotasMun = { 'FORTALEZA': { AMPLA: 510, NEGRO: 136, PCD: 34, FORA: 1185 }, 'JUAZEIRO DO NORTE': { AMPLA: 107, NEGRO: 28, PCD: 7, FORA: 220 }, 'SOBRAL': { AMPLA: 107, NEGRO: 28, PCD: 7, FORA: 202 } };
    ok('Classificação principal: opção padrão do seletor é "Blocos AD → NEG → PcD (padrão)"',
        $('#ordenacaoSelect').options[$('#ordenacaoSelect').selectedIndex].textContent.trim() === 'Blocos AD → NEG → PcD (padrão)' ||
        $$('#ordenacaoSelect option').some((o) => o.value === 'padrao' && o.textContent.trim() === 'Blocos AD → NEG → PcD (padrão)'));
    for (const m of MUNS) {
        const tab = $$('.tab-btn[data-municipio]').find((b) => b.getAttribute('data-municipio') === m);
        tab.click();
        document.getElementById('btnLimpar').click();
        setSelect('ordenacaoSelect', 'padrao');
        const trs = $$('#corpoTabela tr[data-pedido]');
        let seqOk = true, notaOk = true, posOk = true, cgForaOk = true, preencheu = true;
        let lastB = 0, lastPos = 0, lastNota = Infinity, lastCgTie = 0, lastCg = 0;
        let mainBlockPrev = '';
        let lastMod = '';
        const cont = { AMPLA: 0, NEGRO: 0, PCD: 0, FORA: 0 };
        for (const tr of trs) {
            const mod = modalidadeLinha(tr);
            if (!(mod in cont)) { seqOk = false; continue; }
            cont[mod]++;
            const b = ordemBloco[mod];
            if (b < lastB) seqOk = false;
            if (mod !== mainBlockPrev) { lastPos = 0; lastNota = Infinity; lastCgTie = 0; lastB = b; mainBlockPrev = mod; }
            const notaTxt = tr.cells[2].textContent.trim().replace(/\./g, '').replace(',', '.');
            const nota = parseFloat(notaTxt);
            const cg = parseInt(tr.querySelector('.cg-pos').textContent.replace(/\D/g, ''), 10);
            const posTxt = tr.querySelector('.col-ocupacao .pos-mod');
            if (mod !== 'FORA') {
                const n = posTxt ? parseInt(posTxt.textContent, 10) : NaN;
                if (!(n > lastPos)) posOk = false;
                lastPos = n;
                if (!(nota <= lastNota + 1e-9)) notaOk = false;
                if (Math.abs(nota - lastNota) < 1e-9 && !(cg > lastCgTie)) notaOk = false;
                lastCgTie = cg;
            } else {
                if (!(cg > lastCg)) cgForaOk = false;
                lastCg = cg;
            }
            lastNota = nota;
        }
        ok('Classificação principal ' + m + ': ' + totalPorMun[m] + ' linhas em blocos AD → NEG → PcD → FORA',
            trs.length === totalPorMun[m] && seqOk, trs.length + ' linhas; ' + JSON.stringify(cont));
        ok('Classificação principal ' + m + ': posição crescente, nota decrescente e empate por CG nos blocos; FORA por CG ao final',
            posOk && notaOk && cgForaOk, [posOk, notaOk, cgForaOk].join(','));
        ok('Classificação principal ' + m + ': cotas de ocupação por bloco (AD/NEG/PcD/FORA)',
            cont.AMPLA === cotasMun[m].AMPLA && cont.NEGRO === cotasMun[m].NEGRO && cont.PCD === cotasMun[m].PCD && cont.FORA === cotasMun[m].FORA, JSON.stringify(cont));
        // Ordenações manuais do usuário continuam disponíveis
        setSelect('ordenacaoSelect', 'nome');
        const trsNome = $$('#corpoTabela tr[data-pedido]');
        ok('Classificação principal ' + m + ': ordenação manual por Nome continua funcionando (mesmas linhas)',
            trsNome.length === totalPorMun[m] && $('#ordenacaoSelect').value === 'nome');
        setSelect('ordenacaoSelect', 'padrao');
        document.getElementById('btnLimpar').click();
    }
    // Caso de referência da classificação principal: 8939 em Fortaleza ocupa AMPLA 293/510
    {
        const tab = $$('.tab-btn[data-municipio]').find((b) => b.getAttribute('data-municipio') === 'FORTALEZA');
        tab.click();
        document.getElementById('btnLimpar').click();
        setInput('buscaPedido', '8939');
        const trs = $$('#corpoTabela tr[data-pedido]');
        ok('Classificação principal Fortaleza: 8939 na busca por pedido aparece com ocupação AMPLA 293/510',
            trs.length === 1 && modalidadeLinha(trs[0]) === 'AMPLA' && /293\/510/.test(trs[0].innerText), trs.length ? trs[0].innerText.replace(/\s+/g, ' ').slice(0, 160) : '');
        document.getElementById('btnLimpar').click();
    }

    const fails = res.filter((r) => !r.pass);
    return { total: res.length, pass: res.length - fails.length, fail: fails.length, fails };
})()
