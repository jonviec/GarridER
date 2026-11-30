# Defesa Técnica e Fundamentação Teórica — GarridER (SIGAE WEB)
Documento de defesa técnica integral do projeto **SIGAE WEB — Sistema Inteligente de Gerenciamento de Atendimentos de Emergência**, elaborado para avaliação na disciplina de Estrutura de Dados Avançados (Universidade de Vassouras — Campus Maricá · Engenharia de Software).

**Integrantes (ordem alfabética):**
- Emily Correia
- Jonathan M. V. Costa

---

## 1. Fundamentação das Estruturas de Dados Implementadas

Todas as estruturas centrais do SIGAE WEB foram implementadas integralmente do zero em JavaScript puro (`js/structures.js`), sem o uso de bibliotecas externas de árvores, heaps ou tabelas hash, e sem substituição por `Map`, `Set` ou `Array.prototype.sort`.

### 1.1. Tabela Hash Própria (`CustomHashTable`)
- **Finalidade no sistema:** indexação direta por identificador único (`patientsById`, `doctorsById`, `attendancesById`) e rastreamento interno de posições dos elementos nos heaps (`indexMap`).
- **Mecanismo interno:** vetor de *buckets* com **encadeamento separado** por listas ligadas próprias (`HashNode`). Utiliza função de dispersão polinomial de base 31 (`hash = (hash * 31 + charCode) % capacity`).
- **Tratamento de colisões e crescimento:** quando chaves distintas mapeiam para o mesmo bucket, o novo nó é encadeado na lista ligada daquele índice. Sempre que o fator de carga (`size / capacity`) ultrapassa `0,75`, a tabela executa `_resize()` para o próximo número primo maior que o dobro da capacidade, preservando o custo esperado de **O(1)** em inserção, busca e remoção.
- **Pior caso:** O(n) teórico caso todas as chaves colidissem no mesmo bucket — mitigado pela escolha de capacidades primas e redimensionamento automático.

### 1.2. Árvore AVL Própria (`AVLTree`)
- **Finalidade no sistema:** organização cronológica contínua de todos os pacientes (`chronologicalTree`), aceitando cadastros fora de ordem cronológica e produzindo listagem ordenada em O(n) via percurso `inOrder()`.
- **Chave composta determinística:** `(arrivalMinutes, id)`, garantindo ordenação total sem colisões mesmo quando múltiplos pacientes chegam no mesmo minuto.
- **Autobalanceamento:** mantém `height` em cada nó e verifica o fator de balanceamento `FB = altura(left) - altura(right)` após toda inserção ou remoção. Sempre que `|FB| > 1`, aplica rotações em O(1): simples à direita (**LL**), simples à esquerda (**RR**) e duplas (**LR** e **RL**).
- **Por que descartamos a ABB simples:** em pronto-socorro, chegadas em ordem cronológica crescente são frequentes e constituem o pior caso de uma ABB sem balanceamento, degenerando-a para altura n e operações O(n). A AVL garante **O(log n) no pior caso** (comprovado empiricamente no Teste 6: 120 inserções ordenadas mantêm altura ≤ 9).
- **Comparação com Rubro-Negra:** embora a Árvore Rubro-Negra também garanta O(log n), a AVL impõe balanceamento mais estrito (altura máxima ≈ 1,44 log₂ n vs. 2 log₂ n), oferecendo percursos e buscas com menor profundidade média.

### 1.3. Min-Heap Binário Indexado de Pacientes (`PatientMinHeap`)
- **Finalidade no sistema:** manutenção da fila prioritária de espera (`waitingQueue`), garantindo acesso ao paciente mais urgente em **O(1)** (`peek`) e extração em **O(log n)** (`extractMin`).
- **Critério de ordenação (`comparePatients`):**
  1. Menor nível numérico de classificação de risco (`1 - Emergência` até `5 - Não urgente`).
  2. Em caso de empate de risco, menor horário de chegada (`arrivalMinutes`).
  3. Persistindo o empate, menor identificador único (`id`).
- **Por que Min-Heap *Indexado* (e não Heap simples):** em um heap convencional, reclassificar o risco ou cancelar um paciente no meio da fila exigiria busca linear O(n). Ao acoplar nossa `CustomHashTable` (`indexMap: id -> índice no array`), localizamos o elemento em O(1) e restauramos a propriedade do heap via `_siftUp` / `_siftDown` em **O(log n)**, impedindo qualquer duplicação.

### 1.4. Min-Heap Binário Indexado de Médicos (`DoctorMinHeap`)
- **Finalidade no sistema:** seleção determinística do médico elegível com menor carga entre os profissionais com situação `Disponível` (`availableDoctors`).
- **Critério de ordenação (`compareDoctors`):**
  1. Menor número de consultas efetivamente concluídas (`completedCount`).
  2. Em caso de empate de carga, médico há mais tempo sem receber um paciente (`lastAssignedOrder`). Profissionais que nunca receberam paciente possuem valor sentinela `-1`, garantindo prioridade máxima no desempate.
  3. Persistindo o empate, menor identificador único (`id`).
- **Por que descartamos varredura linear:** a busca linear custa O(k) a cada chamada; o `DoctorMinHeap` seleciona e atualiza a disponibilidade em **O(log k)** e mantém coerência arquitetural com a fila de pacientes.

---

## 2. Sinergia Arquitetural e Garantias de Consistência

Cada operação crítica no `SIGAEEngine` (`js/engine.js`) mantém sincronia estrita entre todas as estruturas:

1. **Cadastro de paciente (`registerPatient`):** gera ID sequencial único e insere o mesmo registro em `patientsById` (O(1) esp.), `chronologicalTree` (O(log n)) e `waitingQueue` (O(log n)).
2. **Chamada do próximo paciente (`callNextPatient`):** valida previamente se há paciente aguardando **e** médico disponível. Se não houver médico disponível, a operação é rejeitada antes de qualquer `extractMin()`, preservando a fila 100% intacta. Havendo ambos, extrai o topo dos dois heaps, vincula paciente e médico em um atendimento exclusivo e marca ambos como `Em atendimento`.
3. **Conclusão (`completeAttendance`):** única operação autorizada a incrementar `completedCount` do médico. Libera o médico de volta ao `DoctorMinHeap` e marca o paciente como `Concluído`.
4. **Cancelamento (`cancelPatient` / `cancelAttendance`):** remove o paciente da fila de espera (se aguardando) ou encerra o atendimento ativo sem incrementar `completedCount`, preservando `lastAssignedOrder` do médico (pois a chamada efetiva ocorreu).
5. **Desfazimento de chamada (`undoCall`):** reverte integralmente uma chamada em andamento — devolve o paciente ao `PatientMinHeap` com seu ID, horário de chegada e risco originais (sem duplicação), retorna o médico ao `DoctorMinHeap` sem incrementar `completedCount` e restaura seu `lastAssignedOrder` anterior.
6. **Auditoria de invariantes (`verifyInvariants`):** valida continuamente 5 propriedades formais: balanceamento e cardinalidade da AVL, propriedade de heap + índice sem duplicatas nos dois Min-Heaps, correspondência 1:1 entre estados `Aguardando`/`Disponível` e os respectivos heaps, e exclusividade dos atendimentos ativos.

---

## 3. Questões Técnicas Críticas e Respostas Fundamentadas

1. **Por que utilizar quatro estruturas distintas em vez de uma única árvore balanceada?**
   Cada necessidade operacional possui uma chave de indexação diferente: busca direta por `ID` dispensa ordenação e atinge O(1) esperado na Hash; histórico cronológico requer ordenação por `(chegada, id)` garantida pela AVL; a fila clínica prioriza `(risco, chegada, id)` no `PatientMinHeap`; e a escala médica prioriza `(concluídas, última atribuição, id)` no `DoctorMinHeap`.

2. **Como o sistema impede duplicação de pacientes ou registros órfãos em reclassificações?**
   `PatientMinHeap.updateKey()` consulta a posição exata no `indexMap` em O(1), atualiza o registro *in-place* e executa `_siftUp` ou `_siftDown` em O(log n). Nenhum novo nó é inserido e `verifyInvariants()` comprova integridade 1:1.

3. **Como a regra "a distribuição de médicos nunca se sobrepõe à prioridade clínica" é garantida?**
   As duas estruturas são independentes: `waitingQueue.extractMin()` decide o paciente exclusivamente pelos critérios clínicos (`risco -> chegada -> id`), e somente depois `availableDoctors.extractMin()` escolhe o médico elegível.

4. **Qual a diferença entre resultados empíricos e garantias teóricas nos testes?**
   Os tempos em milissegundos registrados na bateria de testes refletem medições empíricas do navegador local; já as garantias assintóticas (O(1) esperado na Hash e O(log n) garantido na AVL e nos Min-Heaps) são propriedades matemáticas independentes de hardware.
