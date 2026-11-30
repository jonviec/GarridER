# Evidências de Testes Executáveis — SIGAE WEB (GarridER)

**Instituição:** Universidade de Vassouras — Campus Maricá · Engenharia de Software
**Disciplina:** Estrutura de Dados Avançados · Prof. Márcio Garrido
**Integrantes:** Emily Correia · Jonathan M. V. Costa
**Resumo Geral:** 6 de 6 testes obrigatórios aprovados em instâncias isoladas (`js/tests.js`), com 100% de aprovação nos 5 invariantes estruturais (`verifyInvariants()`).

> **Nota metodológica:** Na execução ao vivo na aba **Engenharia e TI**, cada cenário instancia um `SIGAEEngine` limpo e registra os tempos empíricos locais em milissegundos (além de poder reexportar este relatório atualizado pelo botão **Gerar & Baixar Evidências** na aba **Documentação**). Esses tempos empíricos são distintos das garantias assintóticas teóricas (`O(1)` esperado na Hash e `O(log n)` garantido na AVL e nos Min-Heaps).

---

### TESTE 01 — Ordem clínica dos pacientes e desempates (Risco -> Chegada -> ID)
- **Status:** APROVADO
- **Entrada:** 5 pacientes cadastrados fora de ordem cronológica (`#101 Ana R3 09:30`, `#102 Beto R1 09:15`, `#103 Caio R1 09:10`, `#104 Duda R1 09:10`, `#105 Eva R2 08:00`).
- **Saída esperada e obtida:** `#103 -> #104 -> #102 -> #105 -> #101` (Risco 1 prevalece; empate `09:10` entre `#103` e `#104` resolvido por menor ID; em seguida Risco 1 `09:15`, Risco 2 `08:00` e Risco 3 `09:30`).
- **Invariantes:** 5/5 preservados.

### TESTE 02 — Desempates médicos (Carga -> Última atribuição -> Menor ID)
- **Status:** APROVADO
- **Entrada:** 3 médicos com 0 consultas concluídas (`M#1`, `M#2`, `M#3`) e 6 pacientes.
- **Saída esperada e obtida:** 1ª rodada atribui por menor ID (`M#1 -> M#2 -> M#3`); após conclusões na ordem inversa (todos com 1 concluída), vence `M#1` por estar há mais tempo sem receber paciente (`lastAssignedOrder = 1 < 2 < 3`); em seguida, com `M#1 = 2`, `M#2 = 1`, `M#3 = 1`, vence `M#2`.
- **Invariantes:** 5/5 preservados.

### TESTE 03 — Atendimentos simultâneos, indisponibilidade e distribuição de carga
- **Status:** APROVADO
- **Entrada:** 3 médicos (`M#3` marcado como Indisponível), 3 pacientes de Risco 1.
- **Saída esperada e obtida:** Duas chamadas simultâneas alocadas exclusivamente a `M#1` e `M#2`; tentativa de indisponibilizar `M#1` em consulta bloqueada; 3ª chamada bloqueada preservando o 3º paciente na fila; após conclusão de `M#2` e retorno de `M#3` (0 concluídas), `M#3` assume prioridade sobre `M#2` (1 concluída).
- **Invariantes:** 5/5 preservados.

### TESTE 04 — Ausência de médico disponível preserva fila intacta
- **Status:** APROVADO
- **Entrada:** 1 médico Indisponível e 1 paciente crítico (`#101`, Risco 1).
- **Saída esperada e obtida:** Chamada rejeitada antes de `extractMin()`; tamanho da fila preservado (`1 -> 1`); paciente `#101` permanece no topo com status `Aguardando`.
- **Invariantes:** 5/5 preservados.

### TESTE 05 — Busca O(1), reclassificação, cancelamento e desfazimento sem órfãos
- **Status:** APROVADO
- **Entrada:** 3 pacientes (`#101 R4`, `#102 R3`, `#103 R5`) e 1 médico disponível.
- **Saída esperada e obtida:** Reclassificação de `#103` (`R5 -> R1`) move `#103` ao topo em `O(log n)`; busca por ID retorna registro atualizado em `O(1)`; chamada e posterior desfazimento (`undoCall`) devolvem `#103` ao topo sem duplicação e restauram `completedCount = 0` e `lastAssignedOrder = -1` do médico; cancelamento de `#102` remove-o da fila sem deixar órfãos.
- **Invariantes:** 5/5 preservados.

### TESTE 06 — Casos adversos: inserções ordenadas na AVL, colisões Hash e rajada de atualizações
- **Status:** APROVADO
- **Entrada:** 120 pacientes inseridos em ordem cronológica estritamente crescente (pior caso para ABB comum) seguidos de 60 reclassificações alternadas no `PatientMinHeap`.
- **Saída esperada e obtida:** Árvore AVL executa dezenas de rotações automáticas e mantém altura `<= 9` (contra altura `120` em uma ABB degenerada); `CustomHashTable` realiza redimensionamentos dinâmicos mantendo fator de carga `<= 0,75` com colisões encadeadas íntegras; todas as 60 atualizações no heap mantêm correspondência 1:1.
- **Invariantes:** 5/5 preservados.

---

## Como reproduzir os testes ao vivo
1. Extraia o `.zip` e abra `index.html` no navegador.
2. Clique em **Login** → **Engenharia e TI**.
3. Role até a seção **05 · Bateria dos 6 Testes Obrigatórios** e clique em **Executar Bateria de Testes (6/6)**.
4. Os 6 testes serão executados ao vivo em instâncias isoladas com métricas reais em tempo de execução.
