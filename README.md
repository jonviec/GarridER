# SIGAE WEB — GarridER (Emergency Room)
Sistema Inteligente de Gerenciamento de Atendimentos de Emergência

**Instituição:** Universidade de Vassouras — Campus Maricá · Curso de Engenharia de Software
**Disciplina:** Estrutura de Dados Avançados (Prof. Márcio Garrido)
**Integrantes (ordem alfabética):** Emily Correia, Jonathan M. V. Costa
**Tipo:** Aplicação Web Estática (execução local sem servidor, sem instalação)

---

## 1. Descrição do Projeto
O **GarridER (SIGAE WEB)** é uma simulação exclusivamente acadêmica de pronto atendimento hospitalar projetada para localizar atendimentos em tempo constante esperado, organizar registros em ordem cronológica balanceada, priorizar pacientes segundo gravidade clínica e distribuir consultas equitativamente entre médicos disponíveis.

A aplicação é organizada em **quatro ambientes independentes** que compartilham o mesmo núcleo computacional:
1. **Site Institucional Externo** — narrativa interativa controlada pela rolagem (5 atos).
2. **Administração** — central operacional completa (cadastro de pacientes e médicos, triagem nos 5 níveis de risco, consulta de médicos e pacientes, fila prioritária, atendimentos simultâneos, desfazer chamada e histórico).
3. **Engenharia e TI** — laboratório computacional com visualizações interativas reais das estruturas de dados, zoom detalhado em cada nó, código-fonte executável e bateria dos 6 testes obrigatórios.
4. **Documentação** — decisões arquiteturais, comparativo assintótico, matriz de conformidade e exportação de entregas.

---

## 2. Ausência de Bibliotecas Externas nos Algoritmos Centrais
Todas as estruturas de dados obrigatórias foram implementadas **100% do zero em JavaScript puro** (`js/structures.js`), sem qualquer biblioteca de árvores, heaps, tabelas hash ou filas de prioridade, e sem substituir as estruturas exigidas por `Map`, `Set` ou `Array.prototype.sort`:
- `CustomHashTable` — Tabela Hash própria com encadeamento separado (listas ligadas próprias `HashNode`) e redimensionamento dinâmico para o próximo número primo quando o fator de carga excede `0,75`.
- `AVLTree` — Árvore AVL própria ordenada pela chave composta `(arrivalMinutes, id)` com rotações simples (`LL`, `RR`) e duplas (`LR`, `RL`).
- `IndexedMinHeap` / `PatientMinHeap` / `DoctorMinHeap` — Min-Heaps binários indexados próprios utilizando `CustomHashTable` internamente (`indexMap`) para localização em `O(1)` e inserção, extração, reclassificação e cancelamento em `O(log n)`.

Recursos auxiliares da linguagem utilizados (conforme permitido na Seção 6 do enunciado): arrays nativos exclusivamente como blocos contíguos de memória (buckets da Hash e array binário do Heap) e classes/objetos simples como registros de nós.

---

## 3. Estrutura dos Arquivos
```
GarridER_SIGAE_WEB/
├── index.html                   # Entrada principal da aplicação web (abrir no navegador)
├── README.md                    # Documentação técnica e instruções de execução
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
│   └── app.js                   # Roteamento entre ambientes, histórico do navegador, toasts e confirmações
└── docs/
    ├── Relatorio_Academico_SIGAE_WEB_UV.html
    ├── Evidencias_Testes_SIGAE_WEB.md
    └── Defesa_Tecnica_SIGAE_WEB.md
```

---

## 4. Instruções de Execução Local
1. Extraia o arquivo `.zip` em qualquer pasta do computador.
2. Abra o arquivo `index.html` diretamente em qualquer navegador moderno (Google Chrome, Microsoft Edge, Firefox ou Safari).
3. Não é necessária instalação de Node.js, banco de dados ou servidor local.
4. No canto superior direito, clique em **Login** para acessar diretamente **Administração**, **Engenharia e TI** ou **Documentação**.

---

## 5. Cenário Inicial e Execução dos Testes
- A aplicação inicia pré-carregada com **18 pacientes fictícios** (contemplando os 5 níveis de risco, inserções fora de ordem cronológica, empates exatos de horário e os 4 estados operacionais) e **6 médicos clínicos fictícios** (disponíveis, ocupados e indisponíveis).
- Na área **Administração**, os botões **Restaurar Cenário** e **Zerar Dados** (com confirmação) permitem reiniciar a simulação ou começar do zero para operações livres durante a avaliação.
- Na área **Engenharia e TI**, o botão **Executar Bateria de Testes (6/6)** executa os 6 testes obrigatórios em instâncias isoladas, sem alterar os dados administrativos.

---

## 6. Limitações Documentadas
- Os dados residem em memória na sessão ativa do navegador (não constituem banco de dados hospitalar persistente nem compartilhado entre dispositivos).
- Os acessos via botão **Login** têm caráter demonstrativo acadêmico e não representam autenticação real com servidor.
- Todos os nomes de pacientes e registros profissionais são estritamente fictícios, sem finalidade clínica ou assistencial.
