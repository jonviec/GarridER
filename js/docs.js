/**
 * ============================================================================
 * GARRIDER — EMERGENCY ROOM (SIGAE WEB)
 * Módulo: Ambiente de Documentação Editorial (Scroll contínuo animado +
 *         geração/download real dos 4 documentos acadêmicos de entrega)
 * ============================================================================
 */

(function (global) {
  'use strict';

  function downloadTextFile(filename, content, mime = 'text/markdown;charset=utf-8') {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 250);
  }

  /* ==========================================================================
   * GERADORES DOS 4 DOCUMENTOS ACADÊMICOS PARA ENTREGA
   * ========================================================================== */
  function buildReadmeMarkdown() {
    return `# SIGAE WEB — GarridER (Emergency Room)
Sistema Inteligente de Gerenciamento de Atendimentos de Emergência

**Instituição:** Universidade de Vassouras — Campus Maricá · Curso de Engenharia de Software
**Disciplina:** Estrutura de Dados Avançados (Prof. Márcio Garrido)
**Integrantes (ordem alfabética):** Emily Correia, Jonathan M. V. Costa
**Tipo:** Aplicação Web Estática (execução local sem servidor pago)

---

## 1. Descrição do Projeto
O **GarridER (SIGAE WEB)** é uma simulação exclusivamente acadêmica de pronto atendimento hospitalar projetada para localizar atendimentos em tempo constante esperado, organizar registros em ordem cronológica balanceada, priorizar pacientes segundo gravidade clínica e distribuir consultas equitativamente entre médicos disponíveis.

A aplicação é organizada em **quatro ambientes independentes** que compartilham o mesmo núcleo computacional:
1. **Site Institucional Externo** — narrativa interativa controlada pela rolagem (5 atos).
2. **Administração** — operação clínica completa (cadastro, triagem, escala médica, fila inteligente, atendimentos simultâneos e histórico).
3. **Engenharia e TI** — laboratório computacional com visualizações reais das estruturas de dados, código-fonte executável e bateria dos 6 testes obrigatórios.
4. **Documentação** — decisões arquiteturais, comparativo assintótico, matriz de conformidade e exportação de entregas.

---

## 2. Ausência de Bibliotecas Externas nos Algoritmos
Todas as estruturas de dados obrigatórias foram implementadas **100% do zero em JavaScript puro** (\`js/structures.js\`), sem qualquer biblioteca de árvores, heaps, tabelas hash ou filas de prioridade, e sem substituir as estruturas exigidas por \`Map\`, \`Set\` ou \`Array.prototype.sort\`:
- \`CustomHashTable\` — Tabela Hash própria com encadeamento separado e redimensionamento dinâmico (fator de carga > 0,75).
- \`AVLTree\` — Árvore AVL própria keyed por \`(arrivalMinutes, id)\` com rotações simples (LL, RR) e duplas (LR, RL).
- \`IndexedMinHeap\` / \`PatientMinHeap\` / \`DoctorMinHeap\` — Min-Heaps binários indexados próprios usando \`CustomHashTable\` internamente para localização em $O(1)$ e atualização/remoção em $O(\\log n)$.

Recursos auxiliares da linguagem utilizados (conforme permitido na Seção 6 do enunciado): arrays nativos exclusivamente como blocos contíguos de memória (buckets da Hash e array binário do Heap) e classes/objetos simples como registros de nós.

---

## 3. Estrutura dos Arquivos
\`\`\`
garrider_sigae/
├── index.html                   # Entrada principal da aplicação web
├── css/
│   └── styles.css               # Design system dos 4 ambientes e responsividade
├── js/
│   ├── structures.js            # CustomHashTable, AVLTree, IndexedMinHeap, PatientMinHeap, DoctorMinHeap
│   ├── engine.js                # Regras de negócio, consistência, invariantes e cenário inicial
│   ├── tests.js                 # Bateria isolada dos 6 testes obrigatórios
│   ├── institutional.js         # Site institucional (5 atos) e Portal de Login
│   ├── admin.js                 # Central administrativa operacional
│   ├── engineering.js           # Laboratório de Engenharia (Dark Tech + Swarm Rebuild)
│   ├── docs.js                  # Ambiente de Documentação e geradores de entrega
│   └── app.js                   # Roteamento entre ambientes, toasts e confirmações
└── docs/
    ├── Relatorio_Academico_SIGAE_WEB_UV.html
    ├── Evidencias_Testes_SIGAE_WEB.md
    └── Defesa_Tecnica_SIGAE_WEB.md
\`\`\`

---

## 4. Instruções de Execução Local
1. Extraia o arquivo \`.zip\` em qualquer pasta do computador.
2. Abra o arquivo \`index.html\` diretamente em qualquer navegador moderno (Google Chrome, Microsoft Edge, Firefox ou Safari).
3. Não é necessária instalação de Node.js, banco de dados ou servidor local.
4. No canto superior direito, clique em **Login** para acessar diretamente **Administração**, **Engenharia e TI** ou **Documentação**.

---

## 5. Cenário Inicial e Execução dos Testes
- A aplicação inicia pré-carregada com **18 pacientes fictícios** (contemplando os 5 níveis de risco, inserções fora de ordem cronológica, empates exatos de horário e os 4 estados operacionais) e **6 médicos clínicos fictícios** (disponíveis, ocupados e indisponíveis).
- Na área **Administração**, os botões **Restaurar Cenário Inicial** e **Zerar Dados** (com confirmação) permitem reiniciar a simulação ou começar do zero para testes livres do professor.
- Na área **Engenharia e TI**, o botão **Executar Bateria de Testes** roda os 6 testes obrigatórios em instâncias isoladas, sem alterar os dados administrativos.

---

## 6. Limitações Documentadas
- Os dados residem em memória na sessão ativa do navegador (não constituem banco de dados hospitalar persistente nem compartilhado entre dispositivos).
- Os acessos via botão **Login** têm caráter demonstrativo acadêmico e não representam autenticação real com servidor.
- Todos os nomes de pacientes e registros profissionais são estritamente fictícios, sem finalidade clínica ou assistencial.
`;
  }

  function buildAcademicReportHTML() {
    const results = global.GarridTests ? global.GarridTests.runAllMandatoryTests() : [];
    const testsRows = results.map((r) => `
      <tr>
        <td><strong>${r.code}</strong></td>
        <td>${r.title}</td>
        <td>${r.summary}</td>
        <td style="color:${r.passed ? '#15803D' : '#B91C1C'};font-weight:700;">${r.passed ? 'APROVADO' : 'REPROVADO'} (${r.durationMs} ms)</td>
      </tr>
    `).join('');

    return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Relatório Acadêmico — SIGAE WEB (GarridER) | Universidade de Vassouras — Campus Maricá</title>
  <style>
    * { box-sizing: border-box; }
    html, body, * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
    html::-webkit-scrollbar, body::-webkit-scrollbar, *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Inter', 'Segoe UI', Arial, sans-serif;
      color: #1D1D1F;
      background: #FFFFFF;
      line-height: 1.65;
      max-width: 940px;
      margin: 36px auto;
      padding: 0 28px 60px;
    }
    .cover {
      min-height: 86vh;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      border-radius: 26px;
      border: 1px solid rgba(15, 23, 42, 0.09);
      background: linear-gradient(180deg, #FBFBFD 0%, #FFFFFF 55%, #F5F7FB 100%);
      padding: 52px 54px;
      box-shadow: 0 24px 60px -28px rgba(15, 23, 42, 0.14);
      page-break-after: always;
    }
    .cover-top {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 6px;
      padding-bottom: 28px;
      border-bottom: 1px solid rgba(15, 23, 42, 0.08);
    }
    .cover-univ {
      font-size: 0.92rem;
      font-weight: 700;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      color: #0F172A;
    }
    .cover-campus {
      display: inline-block;
      margin-top: 4px;
      padding: 4px 14px;
      border-radius: 999px;
      background: rgba(0, 113, 227, 0.09);
      color: #0071E3;
      font-size: 0.76rem;
      font-weight: 600;
      letter-spacing: 0.12em;
      text-transform: uppercase;
    }
    .cover-course {
      margin-top: 8px;
      font-size: 0.92rem;
      color: #52607A;
      font-weight: 500;
    }
    .cover-center {
      text-align: center;
      padding: 48px 0;
    }
    .cover-brand {
      display: inline-block;
      font-size: 1.55rem;
      font-weight: 600;
      letter-spacing: -0.04em;
      margin-bottom: 14px;
      color: #0F172A;
    }
    .cover-brand span { color: #0071E3; font-weight: 800; }
    .cover-eyebrow {
      font-size: 0.78rem;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      color: #0071E3;
      font-weight: 700;
      margin-bottom: 12px;
    }
    .cover h1 {
      font-size: 2.55rem;
      font-weight: 700;
      letter-spacing: -0.035em;
      line-height: 1.08;
      margin: 0 0 14px;
      color: #1D1D1F;
    }
    .cover-sub {
      font-size: 1.08rem;
      color: #6E6E73;
      max-width: 600px;
      margin: 0 auto 38px;
    }
    .authors-block {
      max-width: 520px;
      margin: 0 auto;
      padding: 22px 28px;
      border-radius: 18px;
      background: #FFFFFF;
      border: 1px solid rgba(15, 23, 42, 0.08);
      box-shadow: 0 10px 26px -14px rgba(15, 23, 42, 0.12);
    }
    .authors-label {
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #86868B;
      margin-bottom: 14px;
    }
    .authors-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px;
    }
    .author-pill {
      padding: 10px 12px;
      border-radius: 12px;
      background: #F5F5F7;
      font-size: 0.92rem;
      font-weight: 600;
      color: #1D1D1F;
    }
    .cover-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-top: 22px;
      border-top: 1px solid rgba(15, 23, 42, 0.08);
      font-size: 0.82rem;
      color: #6E6E73;
    }
    h2 { font-size: 1.38rem; color: #0071E3; border-bottom: 1.5px solid #E5E7EB; padding-bottom: 8px; margin-top: 40px; letter-spacing: -0.02em; }
    h3 { font-size: 1.04rem; margin-top: 20px; }
    table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 0.85rem; }
    th, td { border: 1px solid #E2E8F0; padding: 10px 12px; text-align: left; vertical-align: top; }
    th { background: #F8FAFC; font-weight: 700; color: #334155; }
    code { background: #F1F5F9; padding: 2px 5px; border-radius: 4px; font-size: 0.84em; }
    @media print { .no-print { display: none; } body { margin: 0; } .cover { box-shadow: none; } }
  </style>
</head>
<body>
  <div class="no-print" style="background:#1D1D1F;color:#FFF;padding:12px 20px;border-radius:14px;margin-bottom:24px;display:flex;justify-content:space-between;align-items:center;">
    <span>Dica: clique em <strong>Imprimir / Salvar PDF</strong> para gerar o PDF oficial de entrega.</span>
    <button onclick="window.print()" style="padding:8px 18px;border-radius:999px;border:none;background:#0071E3;color:#FFF;font-weight:600;cursor:pointer;">Imprimir / Salvar PDF</button>
  </div>

  <section class="cover">
    <div class="cover-top">
      <div class="cover-univ">Universidade de Vassouras</div>
      <div class="cover-campus">Campus Maricá</div>
      <div class="cover-course">Curso de Engenharia de Software · Disciplina: Estrutura de Dados Avançados</div>
    </div>

    <div class="cover-center">
      <div class="cover-brand">Garrid<span>ER</span></div>
      <div class="cover-eyebrow">Relatório Técnico &amp; Decisões Arquiteturais</div>
      <h1>SIGAE WEB</h1>
      <p class="cover-sub">Sistema Inteligente de Gerenciamento de Atendimentos de Emergência</p>

      <div class="authors-block">
        <div class="authors-label">Integrantes</div>
        <div class="authors-grid">
          <div class="author-pill">Emily Correia</div>
          <div class="author-pill">Jonathan M. V. Costa</div>
        </div>
      </div>
    </div>

    <div class="cover-footer">
      <span>Professor: Márcio Garrido</span>
      <span>Maricá / RJ — Novembro de 2026</span>
    </div>
  </section>

  <h2>1. Introdução e Contextualização</h2>
  <p>Unidades de pronto atendimento operam sob restrições severas de tempo e recursos clínicos. Atender pacientes exclusivamente por ordem de chegada viola a segurança clínica; por outro lado, manter listas lineares não indexadas torna buscas, reclassificações de risco e seleção balanceada de médicos ineficientes à medida que o volume cresce.</p>
  <p>O <strong>SIGAE WEB (GarridER — Emergency Room)</strong> é uma aplicação web estática de caráter exclusivamente acadêmico que resolve esse problema por meio de uma arquitetura híbrida composta por quatro estruturas de dados implementadas do zero em JavaScript puro, garantindo determinismo, consistência entre estados e complexidade assintótica adequada a cada operação predominante.</p>

  <h2>2. Objetivos e Metodologia</h2>
  <p>Projetar, implementar, validar e defender tecnicamente um sistema de emergência capaz de: (a) localizar registros por identificador em tempo constante esperado; (b) suportar inserções fora de ordem cronológica preservando percurso ordenado; (c) selecionar o paciente mais urgente respeitando desempates por chegada e ID; (d) atribuir automaticamente o médico disponível com menor carga e maior tempo sem atribuição; e (e) preservar integridade estrutural mesmo sob operações concorrentes, cancelamentos, reclassificações e desfazimentos.</p>

  <h2>3. Seleção das Estruturas, Comparativo e Alternativas Descartadas</h2>
  <table>
    <thead>
      <tr>
        <th>Necessidade &amp; Operações Predominantes</th>
        <th>Estrutura Escolhida</th>
        <th>Custo Assintótico &amp; Pior Caso</th>
        <th>Custo de Manutenção &amp; Empates</th>
        <th>Alternativa Descartada &amp; Justificativa</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Busca por identificador</strong><br/>Cadastro e consulta direta por ID (Pacientes, Médicos, Atendimentos)</td>
        <td><strong>Tabela Hash Própria</strong> (<code>CustomHashTable</code> com encadeamento separado e resize &gt; 0,75)</td>
        <td>Esperado: <code>O(1)</code> em inserção, busca, remoção e atualização. Pior caso: <code>O(n)</code> em colisões extremas.</td>
        <td>Redimensionamento amortizado para próximo primo quando FC &gt; 0,75. Chaves únicas (IDs sequenciais) eliminam empates.</td>
        <td><strong>ABB/AVL para ID:</strong> <code>O(log n)</code> com rotações desnecessárias sem demanda de ordenação por ID. <strong>Vetor linear:</strong> <code>O(n)</code>.</td>
      </tr>
      <tr>
        <td><strong>Organização cronológica</strong><br/>Inserções fora de ordem, remoções e percurso cronológico</td>
        <td><strong>Árvore AVL Própria</strong> (<code>AVLTree</code> com chave composta <code>(arrivalMinutes, id)</code>)</td>
        <td><code>O(log n)</code> garantido no pior caso para inserção, busca e remoção; percurso ordenado em <code>O(n)</code>.</td>
        <td>Rotações LL, RR, LR e RL em <code>O(1)</code> preservam <code>FB ∈ {-1,0,+1}</code>. Empates de horário resolvidos pelo menor ID.</td>
        <td><strong>ABB simples:</strong> degenera para <code>O(n)</code> em entradas crescentes. <strong>Rubro-Negra:</strong> altura máxima 2·log₂(n) vs. 1,44·log₂(n) da AVL.</td>
      </tr>
      <tr>
        <td><strong>Prioridade de pacientes</strong><br/>Seleção do mais urgente, reclassificações e cancelamentos</td>
        <td><strong>Min-Heap Binário Indexado</strong> (<code>PatientMinHeap</code> + índice Hash interno)</td>
        <td>Peek <code>O(1)</code>; inserção, extração, reclassificação e cancelamento em <code>O(log n)</code> garantido.</td>
        <td>Sincronização do <code>indexMap</code> a cada troca (<code>O(1)</code>). Empates: Risco → Chegada mais antiga → Menor ID.</td>
        <td><strong>Heap simples sem índice:</strong> reclassificação e cancelamento exigiriam busca linear <code>O(n)</code>. <strong>Lista ordenada:</strong> inserção <code>O(n)</code>.</td>
      </tr>
      <tr>
        <td><strong>Distribuição de médicos</strong><br/>Escolha do médico disponível menos carregado e mudança de disponibilidade</td>
        <td><strong>Min-Heap Binário Indexado</strong> (<code>DoctorMinHeap</code>)</td>
        <td>Peek <code>O(1)</code>; inserção, extração e alteração de disponibilidade em <code>O(log k)</code> garantido.</td>
        <td>Apenas médicos <em>Disponíveis</em> permanecem no heap. Empates: Menor nº concluídas → Maior tempo sem atribuição (<code>-1</code> vence) → Menor ID.</td>
        <td><strong>Varredura linear:</strong> <code>O(k)</code> em toda chamada; o Min-Heap escala em <code>O(log k)</code> e unifica o motor de prioridades.</td>
      </tr>
    </tbody>
  </table>

  <h2>4. Regras de Negócio, Desempates e Políticas de Consistência</h2>
  <ul>
    <li><strong>Prioridade clínica soberana:</strong> a seleção de médicos nunca se sobrepõe à prioridade dos pacientes (1 - Emergência até 5 - Não urgente).</li>
    <li><strong>Incremento de carga:</strong> <code>completedCount</code> só é incrementado em <code>completeAttendance()</code>. Cancelamentos e desfazimentos nunca incrementam o contador.</li>
    <li><strong>Política de Cancelamento vs. Desfazimento:</strong> no <em>Cancelamento</em> de atendimento ativo, o paciente vai para <code>Cancelado</code> e o médico retorna a <code>Disponível</code> preservando sua última ordem de atribuição. No <em>Desfazimento</em> (<code>undoCall</code>), o paciente retorna à fila com ID, horário e risco originais (sem duplicação) e o médico tem <code>lastAssignedOrder</code> restaurado ao valor anterior.</li>
    <li><strong>Ausência de médico disponível:</strong> a operação é rejeitada antes de qualquer <code>extractMin()</code>, preservando a fila intacta.</li>
  </ul>

  <h2>5. Evidências de Testes Executados</h2>
  <p>Todos os 6 testes obrigatórios são executados em instâncias isoladas do <code>SIGAEEngine</code>, validando automaticamente os 5 invariantes estruturais:</p>
  <table>
    <thead>
      <tr><th>Código</th><th>Cenário Validado</th><th>Resultado Observado</th><th>Status</th></tr>
    </thead>
    <tbody>${testsRows}</tbody>
  </table>

  <h2>6. Limitações e Conclusão</h2>
  <p>Por ser uma simulação exclusivamente acadêmica executada localmente no navegador, os dados residem em memória durante a sessão e todos os registros são fictícios, sem finalidade clínica ou assistencial. A combinação <strong>CustomHashTable + AVLTree + PatientMinHeap + DoctorMinHeap</strong> atende integralmente a todos os requisitos do SIGAE WEB com zero bibliotecas externas nos algoritmos centrais.</p>
</body>
</html>`;
  }

  function buildTestEvidenceMarkdown() {
    const results = global.GarridTests ? global.GarridTests.runAllMandatoryTests() : [];
    const passedCount = results.filter((r) => r.passed).length;
    const now = new Date().toLocaleString('pt-BR');

    const blocks = results.map((r) => `### ${r.code} — ${r.title}
- **Status:** ${r.passed ? 'APROVADO' : 'REPROVADO'}
- **Tempo de execução observado:** ${r.durationMs} ms
- **Cenário:** ${r.description}
- **Resultado observado:** ${r.summary}
- **Métricas coletadas:** \`${JSON.stringify(r.metrics)}\`
`).join('\n');

    return `# Evidências de Testes Executáveis — SIGAE WEB (GarridER)

**Data/Hora da geração:** ${now}
**Resumo Geral:** ${passedCount} de ${results.length} testes obrigatórios aprovados em instâncias isoladas.

> **Nota metodológica:** Os tempos em milissegundos representam resultados empíricos obtidos na máquina local durante a execução, distintos das garantias assintóticas teóricas ($O(1)$ esperado na Hash e $O(\\log n)$ garantido na AVL e nos Min-Heaps).

---

${blocks}

---

## Como reproduzir os testes na avaliação ao vivo
1. Abra \`index.html\` no navegador.
2. Clique em **Login** → **Engenharia e TI**.
3. Role até a seção **Bateria dos 6 Testes Obrigatórios** e clique em **Executar Bateria de Testes**.
4. Cada teste é executado do zero sobre uma nova instância isolada de \`SIGAEEngine\`, sem afetar os registros da área administrativa.
`;
  }

  function buildStudyGuideMarkdown() {
    return `# Defesa Técnica e Fundamentação Teórica — GarridER (SIGAE WEB)
Documento de defesa técnica integral do projeto **SIGAE WEB — Sistema Inteligente de Gerenciamento de Atendimentos de Emergência**, elaborado para avaliação na disciplina de Estrutura de Dados Avançados (Universidade de Vassouras — Campus Maricá · Engenharia de Software).

**Integrantes (ordem alfabética):**
- Emily Correia
- Jonathan M. V. Costa

---

## 1. Fundamentação das Estruturas de Dados Implementadas

Todas as estruturas centrais do SIGAE WEB foram implementadas integralmente do zero em JavaScript puro (\`js/structures.js\`), sem o uso de bibliotecas externas de árvores, heaps ou tabelas hash, e sem substituição por \`Map\`, \`Set\` ou \`Array.prototype.sort\`.

### 1.1. Tabela Hash Própria (\`CustomHashTable\`)
- **Finalidade no sistema:** indexação direta por identificador único (\`patientsById\`, \`doctorsById\`, \`attendancesById\`) e rastreamento interno de posições dos elementos nos heaps (\`indexMap\`).
- **Mecanismo interno:** vetor de *buckets* com **encadeamento separado** por listas ligadas próprias (\`HashNode\`). Utiliza função de dispersão polinomial de base 31 (\`hash = (hash * 31 + charCode) % capacity\`).
- **Tratamento de colisões e crescimento:** quando chaves distintas mapeiam para o mesmo bucket, o novo nó é encadeado na lista ligada daquele índice. Sempre que o fator de carga (\`size / capacity\`) ultrapassa \`0,75\`, a tabela executa \`_resize()\` para o próximo número primo maior que o dobro da capacidade, preservando o custo esperado de **$O(1)$** em inserção, busca e remoção.
- **Pior caso:** $O(n)$ teórico caso todas as chaves colidissem no mesmo bucket — mitigado pela escolha de capacidades primas e redimensionamento automático.

### 1.2. Árvore AVL Própria (\`AVLTree\`)
- **Finalidade no sistema:** organização cronológica contínua de todos os pacientes (\`chronologicalTree\`), aceitando cadastros fora de ordem cronológica e produzindo listagem ordenada em $O(n)$ via percurso \`inOrder()\`.
- **Chave composta determinística:** \`(arrivalMinutes, id)\`, garantindo ordenação total sem colisões mesmo quando múltiplos pacientes chegam no mesmo minuto.
- **Autobalanceamento:** mantém \`height\` em cada nó e verifica o fator de balanceamento \`FB = altura(left) - altura(right)\` após toda inserção ou remoção. Sempre que \`|FB| > 1\`, aplica rotações em $O(1)$: simples à direita (**LL**), simples à esquerda (**RR**) e duplas (**LR** e **RL**).
- **Por que descartamos a ABB simples:** em pronto-socorro, chegadas em ordem cronológica crescente são frequentes e constituem o pior caso de uma ABB sem balanceamento, degenerando-a para altura $n$ e operações $O(n)$. A AVL garante **$O(\\log n)$ no pior caso** (comprovado empiricamente no Teste 6: 120 inserções ordenadas mantêm altura ≤ 9).
- **Comparação com Rubro-Negra:** embora a Árvore Rubro-Negra também garanta $O(\\log n)$, a AVL impõe balanceamento mais estrito (altura máxima $\\approx 1,44 \\log_2 n$ vs. $2 \\log_2 n$), oferecendo percursos e buscas com menor profundidade média.

### 1.3. Min-Heap Binário Indexado de Pacientes (\`PatientMinHeap\`)
- **Finalidade no sistema:** manutenção da fila prioritária de espera (\`waitingQueue\`), garantindo acesso ao paciente mais urgente em **$O(1)$** (\`peek\`) e extração em **$O(\\log n)$** (\`extractMin\`).
- **Critério de ordenação (\`comparePatients\`):**
  1. Menor nível numérico de classificação de risco (\`1 - Emergência\` até \`5 - Não urgente\`).
  2. Em caso de empate de risco, menor horário de chegada (\`arrivalMinutes\`).
  3. Persistindo o empate, menor identificador único (\`id\`).
- **Por que Min-Heap *Indexado* (e não Heap simples):** em um heap convencional, reclassificar o risco ou cancelar um paciente no meio da fila exigiria busca linear $O(n)$. Ao acoplar nossa \`CustomHashTable\` (\`indexMap: id -> índice no array\`), localizamos o elemento em $O(1)$ e restauramos a propriedade do heap via \`_siftUp\` / \`_siftDown\` em **$O(\\log n)$**, impedindo qualquer duplicação.

### 1.4. Min-Heap Binário Indexado de Médicos (\`DoctorMinHeap\`)
- **Finalidade no sistema:** seleção determinística do médico elegível com menor carga entre os profissionais com situação \`Disponível\` (\`availableDoctors\`).
- **Critério de ordenação (\`compareDoctors\`):**
  1. Menor número de consultas efetivamente concluídas (\`completedCount\`).
  2. Em caso de empate de carga, médico há mais tempo sem receber um paciente (\`lastAssignedOrder\`). Profissionais que nunca receberam paciente possuem valor sentinela \`-1\`, garantindo prioridade máxima no desempate.
  3. Persistindo o empate, menor identificador único (\`id\`).
- **Por que descartamos varredura linear:** a busca linear custa $O(k)$ a cada chamada; o \`DoctorMinHeap\` seleciona e atualiza a disponibilidade em **$O(\\log k)$** e mantém coerência arquitetural com a fila de pacientes.

---

## 2. Sinergia Arquitetural e Garantias de Consistência

Cada operação crítica no \`SIGAEEngine\` (\`js/engine.js\`) mantém sincronia estrita entre todas as estruturas:

1. **Cadastro de paciente (\`registerPatient\`):** gera ID sequencial único e insere o mesmo registro em \`patientsById\` ($O(1)$ esp.), \`chronologicalTree\` ($O(\\log n)$) e \`waitingQueue\` ($O(\\log n)$).
2. **Chamada do próximo paciente (\`callNextPatient\`):** valida previamente se há paciente aguardando **e** médico disponível. Se não houver médico disponível, a operação é rejeitada antes de qualquer \`extractMin()\`, preservando a fila 100% intacta. Havendo ambos, extrai o topo dos dois heaps, vincula paciente e médico em um atendimento exclusivo e marca ambos como \`Em atendimento\`.
3. **Conclusão (\`completeAttendance\`):** única operação autorizada a incrementar \`completedCount\` do médico. Libera o médico de volta ao \`DoctorMinHeap\` e marca o paciente como \`Concluído\`.
4. **Cancelamento (\`cancelPatient\` / \`cancelAttendance\`):** remove o paciente da fila de espera (se aguardando) ou encerra o atendimento ativo sem incrementar \`completedCount\`, preservando \`lastAssignedOrder\` do médico (pois a chamada efetiva ocorreu).
5. **Desfazimento de chamada (\`undoCall\`):** reverte integralmente uma chamada em andamento — devolve o paciente ao \`PatientMinHeap\` com seu ID, horário de chegada e risco originais (sem duplicação), retorna o médico ao \`DoctorMinHeap\` sem incrementar \`completedCount\` e restaura seu \`lastAssignedOrder\` anterior.
6. **Auditoria de invariantes (\`verifyInvariants\`):** valida continuamente 5 propriedades formais: balanceamento e cardinalidade da AVL, propriedade de heap + índice sem duplicatas nos dois Min-Heaps, correspondência 1:1 entre estados \`Aguardando\`/\`Disponível\` e os respectivos heaps, e exclusividade dos atendimentos ativos.

---

## 3. Questões Técnicas Críticas e Respostas Fundamentadas

1. **Por que utilizar quatro estruturas distintas em vez de uma única árvore balanceada?**
   Cada necessidade operacional possui uma chave de indexação diferente: busca direta por \`ID\` dispensa ordenação e atinge $O(1)$ esperado na Hash; histórico cronológico requer ordenação por \`(chegada, id)\` garantida pela AVL; a fila clínica prioriza \`(risco, chegada, id)\` no \`PatientMinHeap\`; e a escala médica prioriza \`(concluídas, última atribuição, id)\` no \`DoctorMinHeap\`.

2. **Como o sistema impede duplicação de pacientes ou registros órfãos em reclassificações?**
   \`PatientMinHeap.updateKey()\` consulta a posição exata no \`indexMap\` em $O(1)$, atualiza o registro *in-place* e executa \`_siftUp\` ou \`_siftDown\` em $O(\\log n)$. Nenhum novo nó é inserido e \`verifyInvariants()\` comprova integridade 1:1.

3. **Como a regra "a distribuição de médicos nunca se sobrepõe à prioridade clínica" é garantida?**
   As duas estruturas são independentes: \`waitingQueue.extractMin()\` decide o paciente exclusivamente pelos critérios clínicos (\`risco -> chegada -> id\`), e somente depois \`availableDoctors.extractMin()\` escolhe o médico elegível.

4. **Qual a diferença entre resultados empíricos e garantias teóricas nos testes?**
   Os tempos em milissegundos registrados na bateria de testes refletem medições empíricas do navegador local; já as garantias assintóticas ($O(1)$ esperado na Hash e $O(\\log n)$ garantido na AVL e nos Min-Heaps) são propriedades matemáticas independentes de hardware.
`;
  }

  /* ==========================================================================
   * FUNDO DE PARTÍCULAS 3D DA DOCUMENTAÇÃO (MESMA IDENTIDADE DO INSTITUCIONAL)
   * ========================================================================== */
  class DocsBackdrop {
    constructor(canvasId) {
      this.canvasId = canvasId;
      this.canvas = null;
      this.ctx = null;
      this.active = false;
      this.rafId = null;
      this.t = 0;
      this.pts = [];
    }

    init() {
      this.canvas = document.getElementById(this.canvasId);
      if (!this.canvas) return;
      this.ctx = this.canvas.getContext('2d');
      const count = 240;
      const golden = Math.PI * (3 - Math.sqrt(5));
      this.pts = [];
      for (let i = 0; i < count; i++) {
        const y = 1 - (i / (count - 1)) * 2;
        const r = Math.sqrt(Math.max(0, 1 - y * y));
        const th = golden * i;
        this.pts.push({
          sx: Math.cos(th) * r,
          sy: y,
          sz: Math.sin(th) * r,
          gx: ((i % 24) / 23 - 0.5) * 2.2,
          gz: (Math.floor(i / 24) / 9 - 0.5) * 1.6,
          tone: i % 3 === 0 ? 1 : (i % 3 === 1 ? 0.6 : 0.3)
        });
      }
      window.addEventListener('resize', () => { if (this.active) this._resize(); });
    }

    start() {
      if (!this.canvas) this.init();
      if (!this.canvas) return;
      this.active = true;
      this._resize();
      if (!this.rafId) this._loop();
    }

    stop() {
      this.active = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    _resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = window.innerWidth * dpr;
      this.canvas.height = window.innerHeight * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    _loop() {
      if (!this.active) return;
      this.t += 0.011;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const ctx = this.ctx;
      ctx.clearRect(0, 0, w, h);

      const scrollRatio = Math.min(1, (window.scrollY || 0) / Math.max(1, document.body.scrollHeight - h));
      const cx = w * (0.82 - scrollRatio * 0.64);
      const cy = h * (0.28 + scrollRatio * 0.44);
      const rad = Math.min(w, h) * 0.25;
      const rotY = this.t * 0.35 + scrollRatio * 4.5;
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);

      const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad * 1.8);
      halo.addColorStop(0, 'rgba(37, 99, 235, 0.07)');
      halo.addColorStop(1, 'rgba(250, 251, 253, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < this.pts.length; i++) {
        const pt = this.pts[i];
        const x3 = pt.sx * rad;
        const y3 = pt.sy * rad;
        const z3 = pt.sz * rad;
        const rx = x3 * cosY - z3 * sinY;
        const rz = x3 * sinY + z3 * cosY;
        const sc = 650 / (650 + rz + 180);
        const px = cx + rx * sc;
        const py = cy + y3 * sc;
        const alpha = Math.max(0.08, Math.min(0.42, (sc - 0.5) * 0.62));
        ctx.fillStyle = pt.tone > 0.8 ? `rgba(29, 78, 216, ${alpha})` : `rgba(59, 130, 246, ${alpha * 0.78})`;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(1.0, (1.2 + pt.tone) * sc), 0, Math.PI * 2);
        ctx.fill();
      }

      this.rafId = requestAnimationFrame(() => this._loop());
    }
  }

  /* ==========================================================================
   * CONTROLADOR DO AMBIENTE DE DOCUMENTAÇÃO EDITORIAL
   * ========================================================================== */
  class DocsController {
    constructor(engine, uiHelpers) {
      this.engine = engine;
      this.toast = uiHelpers.toast;
      this.observer = null;
      this.backdrop = new DocsBackdrop('docs-bg-canvas');
    }

    init() {
      this.root = document.getElementById('docs-dynamic-root');
      if (!this.root) return;
      this.backdrop.init();
      this.render();
    }

    activate() {
      this.backdrop.start();
      if (this.root) {
        this.root.querySelectorAll('.docs-reveal').forEach((el) => el.classList.remove('visible'));
      }
      setTimeout(() => this._setupScrollReveal(), 50);
    }

    deactivate() {
      this.backdrop.stop();
      if (this.observer) {
        this.observer.disconnect();
        this.observer = null;
      }
    }

    _setupScrollReveal() {
      if (this.observer) this.observer.disconnect();
      const els = this.root.querySelectorAll('.docs-reveal');
      if (!('IntersectionObserver' in window) || document.body.classList.contains('reduced-motion')) {
        els.forEach((el) => el.classList.add('visible'));
        return;
      }
      this.observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('visible');
            }
          });
        },
        { threshold: 0.12 }
      );
      els.forEach((el) => this.observer.observe(el));
    }

    render() {
      this.root.innerHTML = `
        <section class="docs-reveal" style="display:flex;flex-direction:column;gap:18px;border-bottom:1px solid var(--border-light);padding-bottom:44px;">
          <span class="docs-eyebrow">
            UNIVERSIDADE DE VASSOURAS — CAMPUS MARICÁ · ENGENHARIA DE SOFTWARE · ESTRUTURA DE DADOS AVANÇADOS
          </span>
          <h1 style="font-size:clamp(2.35rem,4.5vw,3.9rem);font-weight:600;letter-spacing:-0.032em;line-height:1.05;">
            Documentação Técnica &amp; Acadêmica SIGAE WEB
          </h1>
          <p style="font-size:1.04rem;color:#6E6E73;max-width:760px;line-height:1.62;">
            Acervo completo do projeto <strong>GarridER — Emergency Room (SIGAE WEB)</strong>, cobrindo arquitetura, justificativa comparativa das estruturas de dados, análise de complexidade assintótica, regras de negócio, evidências reais de testes e defesa técnica completa.
          </p>
        </section>

        <!-- 1. BIBLIOTECA DE ENTREGÁVEIS PARA DOWNLOAD -->
        <section class="docs-reveal" style="display:flex;flex-direction:column;gap:22px;">
          <div>
            <span class="docs-eyebrow">01 · BIBLIOTECA DE ENTREGA</span>
            <h2 style="font-size:1.85rem;font-weight:600;margin-top:4px;">Documentos Independentes Prontos para Submissão</h2>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:16px;">
            <div class="admin-surface docs-card-stagger" style="display:flex;flex-direction:column;gap:12px;">
              <span class="docs-eyebrow" style="font-size:0.7rem;">DOCUMENTO 01</span>
              <h3 style="font-size:1.14rem;font-weight:600;">README.md Técnico</h3>
              <p style="font-size:0.86rem;color:#6E6E73;line-height:1.52;">Estrutura de arquivos, execução local, cenário inicial, testes e declaração de ausência de bibliotecas externas.</p>
              <button class="btn-op btn-op-sm" id="dl-readme" style="margin-top:auto;">Baixar README.md</button>
            </div>

            <div class="admin-surface docs-card-stagger" style="display:flex;flex-direction:column;gap:12px;">
              <span class="docs-eyebrow" style="font-size:0.7rem;">DOCUMENTO 02</span>
              <h3 style="font-size:1.14rem;font-weight:600;">Relatório Acadêmico (UV)</h3>
              <p style="font-size:0.86rem;color:#6E6E73;line-height:1.52;">Capa oficial da Universidade de Vassouras — Campus Maricá com integrantes em ordem alfabética, pronto para imprimir como PDF.</p>
              <button class="btn-op btn-op-sm" id="dl-report" style="margin-top:auto;">Baixar Relatório (.html / PDF)</button>
            </div>

            <div class="admin-surface docs-card-stagger" style="display:flex;flex-direction:column;gap:12px;">
              <span class="docs-eyebrow" style="font-size:0.7rem;">DOCUMENTO 03</span>
              <h3 style="font-size:1.14rem;font-weight:600;">Evidências dos 6 Testes</h3>
              <p style="font-size:0.86rem;color:#6E6E73;line-height:1.52;">Executa agora a bateria oficial em instâncias isoladas e exporta entradas, saídas, métricas reais e tempo observado.</p>
              <button class="btn-op btn-op-sm" id="dl-evidence" style="margin-top:auto;">Gerar &amp; Baixar Evidências</button>
            </div>

            <div class="admin-surface docs-card-stagger" style="display:flex;flex-direction:column;gap:12px;">
              <span class="docs-eyebrow" style="font-size:0.7rem;">DOCUMENTO 04</span>
              <h3 style="font-size:1.14rem;font-weight:600;">Defesa Técnica Completa</h3>
              <p style="font-size:0.86rem;color:#6E6E73;line-height:1.52;">Fundamentação teórica das 4 estruturas próprias, garantias de consistência, análise de complexidade e respostas técnicas detalhadas.</p>
              <button class="btn-op btn-op-sm" id="dl-guide" style="margin-top:auto;">Baixar Defesa Técnica</button>
            </div>
          </div>
        </section>

        <!-- 2. ARQUITETURA E FLUXO OPERACIONAL -->
        <section class="docs-reveal" style="display:flex;flex-direction:column;gap:22px;">
          <div>
            <span class="docs-eyebrow">02 · ARQUITETURA &amp; FLUXO OPERACIONAL</span>
            <h2 style="font-size:1.85rem;font-weight:600;margin-top:4px;">Integração Sincronizada das 4 Estruturas Próprias</h2>
          </div>

          <div class="admin-surface" style="overflow-x:auto;">
            <svg viewBox="0 0 1120 250" width="100%" style="min-width:800px;display:block;" role="img" aria-label="Diagrama da arquitetura SIGAE WEB">
              <defs>
                <marker id="docArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#0071E3"/>
                </marker>
              </defs>
              <rect x="16" y="78" width="192" height="94" rx="16" fill="#0F172A"/>
              <text x="112" y="116" text-anchor="middle" fill="#93C5FD" font-family="JetBrains Mono, monospace" font-size="11">ENTRADA / TRIAGEM</text>
              <text x="112" y="140" text-anchor="middle" fill="#FFFFFF" font-family="-apple-system, BlinkMacSystemFont, Inter, sans-serif" font-size="16" font-weight="700">SIGAEEngine</text>

              <line x1="208" y1="102" x2="284" y2="48" stroke="#0071E3" stroke-width="2" marker-end="url(#docArrow)"/>
              <line x1="208" y1="125" x2="284" y2="125" stroke="#0071E3" stroke-width="2" marker-end="url(#docArrow)"/>
              <line x1="208" y1="148" x2="284" y2="202" stroke="#0071E3" stroke-width="2" marker-end="url(#docArrow)"/>

              <rect x="292" y="14" width="352" height="66" rx="14" fill="#EFF6FF" stroke="#93C5FD"/>
              <text x="312" y="40" fill="#0071E3" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">CustomHashTable · O(1) esperado</text>
              <text x="312" y="61" fill="#0F172A" font-size="12">Índices por ID: Pacientes, Médicos e Atendimentos</text>

              <rect x="292" y="92" width="352" height="66" rx="14" fill="#EFF6FF" stroke="#93C5FD"/>
              <text x="312" y="118" fill="#0071E3" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">AVLTree · O(log n) garantido</text>
              <text x="312" y="139" fill="#0F172A" font-size="12">Ordem cronológica (arrivalMinutes, id)</text>

              <rect x="292" y="170" width="352" height="66" rx="14" fill="#EFF6FF" stroke="#93C5FD"/>
              <text x="312" y="196" fill="#0071E3" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">PatientMinHeap · O(log n) indexado</text>
              <text x="312" y="217" fill="#0F172A" font-size="12">Fila: Risco → Chegada → Menor ID</text>

              <line x1="644" y1="202" x2="722" y2="152" stroke="#0071E3" stroke-width="2" marker-end="url(#docArrow)"/>
              <line x1="644" y1="48" x2="722" y2="98" stroke="#0071E3" stroke-width="2" marker-end="url(#docArrow)"/>

              <rect x="730" y="50" width="374" height="150" rx="18" fill="#1E3A8A"/>
              <text x="754" y="84" fill="#93C5FD" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">CHAMADA &amp; DISTRIBUIÇÃO · DoctorMinHeap</text>
              <text x="754" y="110" fill="#FFFFFF" font-family="-apple-system, BlinkMacSystemFont, Inter, sans-serif" font-size="16" font-weight="700">Vínculo Exclusivo Paciente ↔ Médico</text>
              <text x="754" y="136" fill="#DBEAFE" font-size="12">1. Menor nº de consultas concluídas</text>
              <text x="754" y="157" fill="#DBEAFE" font-size="12">2. Há mais tempo sem atribuição (-1 = nunca recebeu)</text>
              <text x="754" y="178" fill="#DBEAFE" font-size="12">3. Menor ID + Verificação de 5 invariantes</text>
            </svg>
          </div>
        </section>

        <!-- 3. COMPARAÇÃO DE ESTRUTURAS E COMPLEXIDADE ASSINTÓTICA -->
        <section class="docs-reveal" style="display:flex;flex-direction:column;gap:20px;">
          <div>
            <span class="docs-eyebrow">03 · DECISÕES TÉCNICAS &amp; ANÁLISE ASSINTÓTICA</span>
            <h2 style="font-size:1.85rem;font-weight:600;margin-top:4px;">Comparativo de Estruturas e Alternativas Descartadas</h2>
          </div>

          <div style="overflow-x:auto;">
            <table class="docs-table">
              <thead>
                <tr>
                  <th>Necessidade</th>
                  <th>Estrutura Adotada</th>
                  <th>Inserção</th>
                  <th>Busca</th>
                  <th>Remoção</th>
                  <th>Atualização</th>
                  <th>Pior Caso</th>
                  <th>Alternativa Descartada &amp; Justificativa</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>Busca por ID</strong></td>
                  <td><code>CustomHashTable</code> (encadeamento + resize primo)</td>
                  <td>O(1) esp.</td>
                  <td>O(1) esp.</td>
                  <td>O(1) esp.</td>
                  <td>O(1) esp.</td>
                  <td>O(n) colisões extremas</td>
                  <td><strong>ABB/AVL por ID:</strong> custo O(log n) e rotações desnecessárias quando não se requer ordem por ID.</td>
                </tr>
                <tr>
                  <td><strong>Ordem de Chegada</strong></td>
                  <td><code>AVLTree</code> com chave <code>(arrivalMinutes, id)</code></td>
                  <td>O(log n)</td>
                  <td>O(log n)</td>
                  <td>O(log n)</td>
                  <td>O(log n)</td>
                  <td>O(log n) garantido</td>
                  <td><strong>ABB simples:</strong> degenera para O(n) com chegadas cronológicas crescentes. <strong>Rubro-Negra:</strong> altura máxima 2·log₂(n) vs. 1,44·log₂(n) da AVL.</td>
                </tr>
                <tr>
                  <td><strong>Prioridade de Pacientes</strong></td>
                  <td><code>PatientMinHeap</code> (Min-Heap binário indexado)</td>
                  <td>O(log n)</td>
                  <td>O(1) topo / ID</td>
                  <td>O(log n)</td>
                  <td>O(log n)</td>
                  <td>O(log n) garantido</td>
                  <td><strong>Heap sem índice:</strong> reclassificação e cancelamento exigiriam busca linear O(n). <strong>Lista ordenada:</strong> inserção O(n).</td>
                </tr>
                <tr>
                  <td><strong>Seleção de Médicos</strong></td>
                  <td><code>DoctorMinHeap</code> (Min-Heap binário indexado)</td>
                  <td>O(log k)</td>
                  <td>O(1) topo / ID</td>
                  <td>O(log k)</td>
                  <td>O(log k)</td>
                  <td>O(log k) garantido</td>
                  <td><strong>Varredura linear:</strong> O(k) a cada chamada; o Min-Heap indexado escala em O(log k) e gerencia alterações de disponibilidade em O(log k).</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- 4. MATRIZ DE CONFORMIDADE COM O PDF OFICIAL -->
        <section class="docs-reveal" style="display:flex;flex-direction:column;gap:20px;">
          <div>
            <span class="docs-eyebrow">04 · MATRIZ DE CONFORMIDADE ACADÊMICA</span>
            <h2 style="font-size:1.85rem;font-weight:600;margin-top:4px;">Rastreabilidade Completa Requisito → Código → Teste</h2>
          </div>

          <div style="overflow-x:auto;">
            <table class="docs-table">
              <thead>
                <tr>
                  <th>Critério do Enunciado (PDF)</th>
                  <th>Peso</th>
                  <th>Implementação Real</th>
                  <th>Validação / Teste</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Seleção das estruturas, justificativa comparativa e alternativas descartadas</td>
                  <td><strong>2,0 pts</strong></td>
                  <td><code>js/structures.js</code> + <code>js/docs.js</code> + Relatório UV</td>
                  <td>Documentação + Comparativo Assintótico</td>
                </tr>
                <tr>
                  <td>Implementação própria sem bibliotecas prontas (<code>Map</code>/<code>heapq</code>/árvores)</td>
                  <td><strong>2,0 pts</strong></td>
                  <td><code>CustomHashTable</code>, <code>AVLTree</code>, <code>IndexedMinHeap</code> em <code>js/structures.js</code></td>
                  <td>Testes 1, 2, 5 e 6 (120 nós ordenados + colisões)</td>
                </tr>
                <tr>
                  <td>Regras de negócio: prioridade clínica, carga médica e consistência entre estruturas</td>
                  <td><strong>2,0 pts</strong></td>
                  <td><code>SIGAEEngine</code> + <code>verifyInvariants()</code> em <code>js/engine.js</code></td>
                  <td>Testes 1, 2, 3, 4 e 5 (100% isolados)</td>
                </tr>
                <tr>
                  <td>Interface WEB funcional: cadastro de pacientes/médicos, fila, atendimentos e histórico</td>
                  <td><strong>1,0 pt</strong></td>
                  <td><code>js/admin.js</code> + <code>js/institutional.js</code> + <code>index.html</code></td>
                  <td>Operação ao vivo + 18 pacientes e 6 médicos iniciais</td>
                </tr>
                <tr>
                  <td>Testes executáveis, documentação, complexidade e material de defesa</td>
                  <td><strong>1,0 pt</strong></td>
                  <td><code>js/tests.js</code> + <code>js/engineering.js</code> + 4 arquivos de entrega</td>
                  <td>Bateria interativa + Evidências exportáveis</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- 5. LIMITAÇÕES E TRANSPARÊNCIA TÉCNICA -->
        <section class="docs-reveal admin-surface" style="display:flex;flex-direction:column;gap:12px;">
          <span class="docs-eyebrow">05 · TRANSPARÊNCIA &amp; LIMITAÇÕES</span>
          <h3 style="font-size:1.32rem;font-weight:600;">Limites Declarados da Simulação Acadêmica</h3>
          <p style="font-size:0.9rem;color:#6E6E73;line-height:1.65;">
            1. <strong>Persistência local em memória:</strong> os dados vivem na sessão ativa do navegador para execução instantânea sem servidor pago, não substituindo um banco de dados hospitalar distribuído.<br/>
            2. <strong>Acesso demonstrativo:</strong> o portal de Login separa os ambientes operacional, técnico e documental sem autenticação real em servidor.<br/>
            3. <strong>Uso exclusivamente acadêmico:</strong> todos os pacientes e registros profissionais são fictícios e não têm finalidade assistencial ou clínica, conforme Seção 9 do enunciado.
          </p>
        </section>
      `;

      document.getElementById('dl-readme').addEventListener('click', () => {
        downloadTextFile('README.md', buildReadmeMarkdown(), 'text/markdown;charset=utf-8');
        this.toast('README.md baixado com sucesso.', 'success');
      });
      document.getElementById('dl-report').addEventListener('click', () => {
        downloadTextFile('Relatorio_Academico_SIGAE_WEB_UV.html', buildAcademicReportHTML(), 'text/html;charset=utf-8');
        this.toast('Relatório Acadêmico baixado (abra e salve como PDF).', 'success');
      });
      document.getElementById('dl-evidence').addEventListener('click', () => {
        downloadTextFile('Evidencias_Testes_SIGAE_WEB.md', buildTestEvidenceMarkdown(), 'text/markdown;charset=utf-8');
        this.toast('Evidências geradas com execução real dos 6 testes.', 'success');
      });
      document.getElementById('dl-guide').addEventListener('click', () => {
        downloadTextFile('Defesa_Tecnica_SIGAE_WEB.md', buildStudyGuideMarkdown(), 'text/markdown;charset=utf-8');
        this.toast('Documento de Defesa Técnica baixado com sucesso.', 'success');
      });

      this._setupScrollReveal();
    }
  }

  global.GarridDocs = DocsController;
  global.GarridDocBuilders = {
    buildReadmeMarkdown,
    buildAcademicReportHTML,
    buildTestEvidenceMarkdown,
    buildStudyGuideMarkdown
  };
})(typeof window !== 'undefined' ? window : globalThis);
