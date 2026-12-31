# AGENTS.md — Instruções persistentes do projeto Aprovados

Este arquivo vale para **todos os trabalhos futuros** realizados dentro do projeto Aprovados
(`C:\Users\Samuel\Documents\aprovados`), em qualquer sessão ou agente do OpenCode.

## 1. Graphify — uso obrigatório no início de toda tarefa

**Sempre que uma nova tarefa ou sessão de trabalho começar neste projeto, o Graphify deverá ser
utilizado antes de qualquer alteração no código, dados, documentação ou estrutura.**

Procedimento obrigatório:

1. **Ler as instruções da skill Graphify** (skill `graphify`, disponível no OpenCode; arquivo
   `C:\Users\Samuel\.config\opencode\skills\graphify\SKILL.md` e referências em `references/`).
2. **Examinar a estrutura e o estado atual do projeto** (`git status`, arquivos existentes,
   `graphify-out/`, backups e alterações não commitadas).
3. **Gerar ou atualizar o grafo de conhecimento** conforme as instruções da skill:
   - grafo existente em `graphify-out/` e somente código alterado → `py -X utf8 -m graphify update .`
     (re-extração estrutural, sem LLM);
   - documentação (`README.md`, `AGENTS.md`), HTML ou qualquer arquivo semanticamente alterado,
     primeiro build ou mudança de escopo → executar o fluxo completo da skill (detecção, extração
     AST + semântica, build/cluster, rotulagem, exportação e manifesto);
   - **nunca** editar `graphify-out/graph.json` à mão.
4. **Consultar o grafo** para identificar dependências, relações entre arquivos, funções, dados e
   componentes afetados antes de alterar qualquer coisa. Exemplos de consulta:
   `py -X utf8 -m graphify query "<pergunta>"`, `py -X utf8 -m graphify explain "<nó>"`
   e `py -X utf8 -m graphify affected "<nó>"`.
5. **Apresentar uma síntese do impacto da tarefa** (arquivos/componentes afetados, riscos e o que
   será alterado).
6. **Somente depois iniciar as alterações autorizadas.**

Se a skill Graphify **não estiver disponível**, interromper a execução de tarefas que dependam dela
e informar o problema. **Nunca afirmar que o Graphify foi utilizado sem realmente ter executado a
skill** e sem os artefatos em `graphify-out/` (`graph.json`, `GRAPH_REPORT.md`, `graph.html`,
`manifest.json`).

### 1.1 Como verificar se o Graphify foi executado

- `graphify-out/graph.json`, `graphify-out/GRAPH_REPORT.md`, `graphify-out/graph.html` e
  `graphify-out/manifest.json` existem e têm data/hora coerente com a tarefa;
- `py -X utf8 -m graphify query "<pergunta>"` retorna nós do grafo atual;
- o `GRAPH_REPORT.md` traz o resumo de corpus, comunidades, nós/arestas e custo de tokens;
- o `manifest.json` lista os arquivos indexados com seus hashes.

### 1.2 Instalação e configuração de referência

- Skill: `C:\Users\Samuel\.config\opencode\skills\graphify` (versão `0.9.111` em
  `.graphify_version`), disponibilizada pelo OpenCode como skill `graphify`.
- Pacote Python: `graphifyy==0.9.111` (Python 3.14), atualizado nesta fase para casar com a skill.
- CLI: `py -X utf8 -m graphify ...` (os executáveis `graphify.exe`/`graphify-mcp.exe` ficam em
  `C:\Users\Samuel\AppData\Local\Programs\Python\Python314\Scripts`, que não está no `PATH`).
- Corpus definido em `.graphifyignore`: somente código-fonte, documentação e configuração.
  Ficam **fora** do grafo os backups (`backup_*/`), os PDFs oficiais (`Listas/`), as bases e
  exportações (`data/`, `exportacoes/`), os dados gerados `js/data.js` e `js/t3_data.js` e a
  própria pasta `graphify-out/`, para evitar dados pessoais e ruído.
- Saídas: `graphify-out/` (versionados: `graph.json`, `GRAPH_REPORT.md`, `graph.html`,
  `manifest.json`, `cost.json`, `.graphify_labels.json`; ignorados pelo Git: `cache/`,
  `.graphify_python` e `.graphify_root`, que contém caminho absoluto da máquina).

### 1.3 Preservação

- Não remover grafos existentes sem necessidade.
- Não sobrescrever informações importantes sem backup.
- Não alterar arquivos de dados apenas para gerar o grafo.
- Não modificar o projeto auxiliar `C:\Users\Samuel\Desktop\classificacao-cod10-fortaleza`
  (fonte somente de consulta).
- Documentar como o Graphify foi utilizado nos próximos trabalhos (seção própria no `README.md`).

## 2. Salvaguardas do projeto Aprovados

- Trabalhar exclusivamente em `C:\Users\Samuel\Documents\aprovados`.
- Fontes da verdade: PDFs oficiais em `Listas/` (Edital SEAS, Classificação Geral, T1 e T2).
  Não alterar esses PDFs nem o projeto auxiliar.
- `data/classificacao_unificada.json`, `data/candidatos.json`, `js/data.js` e
  `exportacoes/` são canônicos/gerados: não editar manualmente. `js/t3_data.js` e os 7 arquivos
  T3 de `exportacoes/` são gerados por `scripts/gerar_t3.py`; mudanças de metodologia ou de
  resultados da T3 exigem autorização específica.
- Respeitar os limites municipais independentes (Fortaleza 680 = 510/136/34; Juazeiro do Norte
  142 = 107/28/7; Sobral 142 = 107/28/7). O total de 964 (724/192/48) é apenas consolidação.
- Ordem de exibição obrigatória: **AD → NEG → PcD → FORA** (nota decrescente dentro do bloco;
  FORA ao final), inclusive em listas, numeração e exportações.
- T1 = nomeação; T2 = convocação para documentação (não é nomeação nem posse); T3 = previsão não
  publicada; ausência em T1/T2 não prova desistência.
- Antes de concluir qualquer alteração, executar os testes existentes e não reduzi-los:
  `py -X utf8 scripts/testar_t3.py` (441 asserções estáticas), verificação de sintaxe JavaScript
  (`node --check <arquivo>`) e, quando a interface for afetada, os testes reais de navegador
  (`scripts/testes_t3_navegador.js`, 196 asserções).
- Não fazer commit, push, publicação ou exclusão de branches sem autorização expressa. Quando
  autorizado, nunca usar `force push`, não sobrescrever histórico remoto e não incluir backups
  locais, caches, temporários ou arquivos sensíveis no commit.
