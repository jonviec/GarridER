/**
 * ============================================================================
 * GARRIDER — EMERGENCY ROOM (SIGAE WEB)
 * Módulo: Estruturas de Dados Próprias (100% JavaScript Puro, sem bibliotecas)
 * Universidade de Vassouras | Engenharia de Software | Estrutura de Dados Avançados
 * ============================================================================
 *
 * Estruturas implementadas do zero:
 *  1. CustomHashTable  — Tabela Hash com encadeamento separado (listas ligadas próprias)
 *                        e redimensionamento dinâmico (fator de carga > 0.75).
 *  2. AVLTree          — Árvore Binária de Busca Autobalanceada (AVL) com rotações
 *                        simples (LL, RR) e duplas (LR, RL) para organização cronológica.
 *  3. IndexedMinHeap   — Min-Heap Binário Indexado (utiliza CustomHashTable internamente
 *                        para localizar posições em O(1) e permitir remoção/atualização
 *                        arbitrária em O(log n), sem usar Map/Set nativos).
 *  4. PatientMinHeap   — Especialização do IndexedMinHeap para prioridade clínica de pacientes:
 *                        (1) menor risco -> (2) menor horário de chegada -> (3) menor ID.
 *  5. DoctorMinHeap    — Especialização do IndexedMinHeap para distribuição de médicos disponíveis:
 *                        (1) menor nº de consultas concluídas -> (2) menor ordem de última
 *                        atribuição (nunca atribuído = -1 tem prioridade) -> (3) menor ID.
 *
 * Recursos auxiliares da linguagem utilizados (permitidos pelo enunciado):
 *  - Arrays nativos apenas como vetor contíguo de memória (buckets da Hash e array do Heap).
 *  - Classes e objetos simples apenas como registros (structs/nós).
 *  - Nenhuma estrutura pronta (Map, Set, Array.prototype.sort como algoritmo central,
 *    bibliotecas de árvore/heap) substitui os algoritmos exigidos.
 */

(function (global) {
  'use strict';

  /* ==========================================================================
   * 1. TABELA HASH PRÓPRIA (ENCADEAMENTO SEPARADO + RESIZE DINÂMICO)
   * ========================================================================== */
  class HashNode {
    constructor(key, value, next = null) {
      this.key = key;
      this.value = value;
      this.next = next;
    }
  }

  class CustomHashTable {
    constructor(initialCapacity = 17) {
      this.capacity = initialCapacity;
      this.buckets = new Array(this.capacity);
      for (let i = 0; i < this.capacity; i++) {
        this.buckets[i] = null;
      }
      this.size = 0;
      this.collisions = 0;
      this.resizeCount = 0;
      this.lastTrace = null;
    }

    /**
     * Função de dispersão polinomial (base 31) determinística para chaves numéricas ou strings.
     */
    _hash(key) {
      const str = String(key);
      let hash = 0;
      for (let i = 0; i < str.length; i++) {
        hash = (hash * 31 + str.charCodeAt(i)) % this.capacity;
      }
      return hash < 0 ? hash + this.capacity : hash;
    }

    getLoadFactor() {
      return this.size / this.capacity;
    }

    set(key, value) {
      const idx = this._hash(key);
      const trace = {
        op: 'SET',
        key: String(key),
        bucket: idx,
        collision: false,
        steps: 1,
        resized: false
      };

      let head = this.buckets[idx];
      if (!head) {
        this.buckets[idx] = new HashNode(key, value, null);
        this.size++;
      } else {
        let curr = head;
        let depth = 0;
        while (curr) {
          depth++;
          if (curr.key === key) {
            curr.value = value;
            trace.steps = depth;
            trace.op = 'UPDATE';
            this.lastTrace = trace;
            return trace;
          }
          curr = curr.next;
        }
        // Chave nova em bucket ocupado -> colisão resolvida por encadeamento na cabeça
        this.collisions++;
        trace.collision = true;
        trace.steps = depth + 1;
        this.buckets[idx] = new HashNode(key, value, head);
        this.size++;
      }

      if (this.getLoadFactor() > 0.75) {
        this._resize(this._nextPrime(this.capacity * 2));
        trace.resized = true;
      }

      this.lastTrace = trace;
      return trace;
    }

    get(key) {
      const idx = this._hash(key);
      let curr = this.buckets[idx];
      let steps = 0;
      while (curr) {
        steps++;
        if (curr.key === key) {
          this.lastTrace = { op: 'GET', key: String(key), bucket: idx, found: true, steps };
          return curr.value;
        }
        curr = curr.next;
      }
      this.lastTrace = { op: 'GET', key: String(key), bucket: idx, found: false, steps: steps || 1 };
      return undefined;
    }

    has(key) {
      return this.get(key) !== undefined;
    }

    delete(key) {
      const idx = this._hash(key);
      let curr = this.buckets[idx];
      let prev = null;
      let steps = 0;
      while (curr) {
        steps++;
        if (curr.key === key) {
          if (prev) {
            prev.next = curr.next;
          } else {
            this.buckets[idx] = curr.next;
          }
          this.size--;
          this.lastTrace = { op: 'DELETE', key: String(key), bucket: idx, deleted: true, steps };
          return true;
        }
        prev = curr;
        curr = curr.next;
      }
      this.lastTrace = { op: 'DELETE', key: String(key), bucket: idx, deleted: false, steps: steps || 1 };
      return false;
    }

    values() {
      const out = [];
      for (let i = 0; i < this.capacity; i++) {
        let curr = this.buckets[i];
        while (curr) {
          out.push(curr.value);
          curr = curr.next;
        }
      }
      return out;
    }

    entries() {
      const out = [];
      for (let i = 0; i < this.capacity; i++) {
        let curr = this.buckets[i];
        while (curr) {
          out.push([curr.key, curr.value]);
          curr = curr.next;
        }
      }
      return out;
    }

    inspectBuckets() {
      const list = [];
      for (let i = 0; i < this.capacity; i++) {
        const chain = [];
        let curr = this.buckets[i];
        while (curr) {
          chain.push({ key: curr.key, value: curr.value });
          curr = curr.next;
        }
        list.push({ index: i, chain });
      }
      return list;
    }

    _resize(newCapacity) {
      const oldBuckets = this.buckets;
      this.capacity = newCapacity;
      this.buckets = new Array(newCapacity);
      for (let i = 0; i < newCapacity; i++) {
        this.buckets[i] = null;
      }
      this.size = 0;
      this.resizeCount++;

      for (let i = 0; i < oldBuckets.length; i++) {
        let curr = oldBuckets[i];
        while (curr) {
          const idx = this._hash(curr.key);
          const head = this.buckets[idx];
          if (head) this.collisions++;
          this.buckets[idx] = new HashNode(curr.key, curr.value, head);
          this.size++;
          curr = curr.next;
        }
      }
    }

    _nextPrime(n) {
      let candidate = n % 2 === 0 ? n + 1 : n;
      while (!this._isPrime(candidate)) {
        candidate += 2;
      }
      return candidate;
    }

    _isPrime(n) {
      if (n < 2) return false;
      for (let i = 2; i * i <= n; i++) {
        if (n % i === 0) return false;
      }
      return true;
    }
  }

  /* ==========================================================================
   * 2. ÁRVORE AVL PRÓPRIA (ORGANIZAÇÃO CRONOLÓGICA DE CHEGADA)
   * Chave composta determinística: (arrivalMinutes, id)
   * ========================================================================== */
  class AVLNode {
    constructor(patient) {
      this.patient = patient;
      this.arrivalMinutes = patient.arrivalMinutes;
      this.id = patient.id;
      this.height = 1;
      this.left = null;
      this.right = null;
    }
  }

  class AVLTree {
    constructor() {
      this.root = null;
      this.size = 0;
      this.rotationCounts = { LL: 0, RR: 0, LR: 0, RL: 0 };
      this.lastEvents = [];
    }

    _compareKeys(arrivalA, idA, arrivalB, idB) {
      if (arrivalA !== arrivalB) return arrivalA - arrivalB;
      return idA - idB;
    }

    _height(node) {
      return node ? node.height : 0;
    }

    _updateHeight(node) {
      const lh = this._height(node.left);
      const rh = this._height(node.right);
      node.height = 1 + (lh > rh ? lh : rh);
    }

    getBalanceFactor(node) {
      return node ? this._height(node.left) - this._height(node.right) : 0;
    }

    _rotateRight(y) {
      const x = y.left;
      const T2 = x.right;
      x.right = y;
      y.left = T2;
      this._updateHeight(y);
      this._updateHeight(x);
      return x;
    }

    _rotateLeft(x) {
      const y = x.right;
      const T2 = y.left;
      y.left = x;
      x.right = T2;
      this._updateHeight(x);
      this._updateHeight(y);
      return y;
    }

    insert(patient) {
      this.lastEvents = [];
      let inserted = false;
      const insertRec = (node) => {
        if (!node) {
          inserted = true;
          this.lastEvents.push({
            type: 'INSERT',
            id: patient.id,
            detail: `Nó #${patient.id} (${patient.arrivalTime}) inserido como folha.`
          });
          return new AVLNode(patient);
        }

        const cmp = this._compareKeys(
          patient.arrivalMinutes, patient.id,
          node.arrivalMinutes, node.id
        );

        if (cmp < 0) {
          this.lastEvents.push({
            type: 'COMPARE',
            id: node.id,
            detail: `(${patient.arrivalTime}, #${patient.id}) < (${node.patient.arrivalTime}, #${node.id}) -> desce à esquerda.`
          });
          node.left = insertRec(node.left);
        } else if (cmp > 0) {
          this.lastEvents.push({
            type: 'COMPARE',
            id: node.id,
            detail: `(${patient.arrivalTime}, #${patient.id}) > (${node.patient.arrivalTime}, #${node.id}) -> desce à direita.`
          });
          node.right = insertRec(node.right);
        } else {
          // Chave já existe -> atualiza referência sem duplicar
          node.patient = patient;
          return node;
        }

        this._updateHeight(node);
        const bf = this.getBalanceFactor(node);

        // Caso LL (Rotação Simples à Direita)
        if (bf > 1 && this._compareKeys(patient.arrivalMinutes, patient.id, node.left.arrivalMinutes, node.left.id) < 0) {
          this.rotationCounts.LL++;
          this.lastEvents.push({
            type: 'ROTATION_LL',
            id: node.id,
            detail: `Desbalanceamento FB=${bf} em #${node.id} -> Rotação Simples à Direita (LL).`
          });
          return this._rotateRight(node);
        }

        // Caso RR (Rotação Simples à Esquerda)
        if (bf < -1 && this._compareKeys(patient.arrivalMinutes, patient.id, node.right.arrivalMinutes, node.right.id) > 0) {
          this.rotationCounts.RR++;
          this.lastEvents.push({
            type: 'ROTATION_RR',
            id: node.id,
            detail: `Desbalanceamento FB=${bf} em #${node.id} -> Rotação Simples à Esquerda (RR).`
          });
          return this._rotateLeft(node);
        }

        // Caso LR (Rotação Dupla Esquerda-Direita)
        if (bf > 1 && this._compareKeys(patient.arrivalMinutes, patient.id, node.left.arrivalMinutes, node.left.id) > 0) {
          this.rotationCounts.LR++;
          this.lastEvents.push({
            type: 'ROTATION_LR',
            id: node.id,
            detail: `Desbalanceamento FB=${bf} em #${node.id} -> Rotação Dupla Esquerda-Direita (LR).`
          });
          node.left = this._rotateLeft(node.left);
          return this._rotateRight(node);
        }

        // Caso RL (Rotação Dupla Direita-Esquerda)
        if (bf < -1 && this._compareKeys(patient.arrivalMinutes, patient.id, node.right.arrivalMinutes, node.right.id) < 0) {
          this.rotationCounts.RL++;
          this.lastEvents.push({
            type: 'ROTATION_RL',
            id: node.id,
            detail: `Desbalanceamento FB=${bf} em #${node.id} -> Rotação Dupla Direita-Esquerda (RL).`
          });
          node.right = this._rotateRight(node.right);
          return this._rotateLeft(node);
        }

        return node;
      };

      this.root = insertRec(this.root);
      if (inserted) this.size++;
      return this.lastEvents;
    }

    _minValueNode(node) {
      let curr = node;
      while (curr.left) curr = curr.left;
      return curr;
    }

    remove(arrivalMinutes, id) {
      this.lastEvents = [];
      let removed = false;

      const removeRec = (node, arrMin, targetId) => {
        if (!node) return null;

        const cmp = this._compareKeys(arrMin, targetId, node.arrivalMinutes, node.id);
        if (cmp < 0) {
          node.left = removeRec(node.left, arrMin, targetId);
        } else if (cmp > 0) {
          node.right = removeRec(node.right, arrMin, targetId);
        } else {
          removed = true;
          if (!node.left || !node.right) {
            node = node.left ? node.left : node.right;
          } else {
            const successor = this._minValueNode(node.right);
            node.patient = successor.patient;
            node.arrivalMinutes = successor.arrivalMinutes;
            node.id = successor.id;
            node.right = removeRec(node.right, successor.arrivalMinutes, successor.id);
          }
        }

        if (!node) return null;

        this._updateHeight(node);
        const bf = this.getBalanceFactor(node);

        if (bf > 1 && this.getBalanceFactor(node.left) >= 0) {
          this.rotationCounts.LL++;
          return this._rotateRight(node);
        }
        if (bf > 1 && this.getBalanceFactor(node.left) < 0) {
          this.rotationCounts.LR++;
          node.left = this._rotateLeft(node.left);
          return this._rotateRight(node);
        }
        if (bf < -1 && this.getBalanceFactor(node.right) <= 0) {
          this.rotationCounts.RR++;
          return this._rotateLeft(node);
        }
        if (bf < -1 && this.getBalanceFactor(node.right) > 0) {
          this.rotationCounts.RL++;
          node.right = this._rotateRight(node.right);
          return this._rotateLeft(node);
        }

        return node;
      };

      this.root = removeRec(this.root, arrivalMinutes, id);
      if (removed) this.size--;
      return removed;
    }

    inOrder() {
      const result = [];
      const walk = (node) => {
        if (!node) return;
        walk(node.left);
        result.push(node.patient);
        walk(node.right);
      };
      walk(this.root);
      return result;
    }

    getTotalRotations() {
      return this.rotationCounts.LL + this.rotationCounts.RR + this.rotationCounts.LR + this.rotationCounts.RL;
    }

    isBalanced() {
      const check = (node) => {
        if (!node) return { ok: true, h: 0 };
        const l = check(node.left);
        const r = check(node.right);
        const bf = l.h - r.h;
        const ok = l.ok && r.ok && bf >= -1 && bf <= 1 && node.height === 1 + Math.max(l.h, r.h);
        return { ok, h: 1 + Math.max(l.h, r.h) };
      };
      return check(this.root).ok;
    }

    toSnapshot() {
      const serialize = (node) => {
        if (!node) return null;
        return {
          id: node.id,
          name: node.patient.name,
          arrivalTime: node.patient.arrivalTime,
          arrivalMinutes: node.arrivalMinutes,
          risk: node.patient.risk,
          status: node.patient.status,
          height: node.height,
          bf: this.getBalanceFactor(node),
          left: serialize(node.left),
          right: serialize(node.right)
        };
      };
      return serialize(this.root);
    }
  }

  /* ==========================================================================
   * 3. MIN-HEAP BINÁRIO INDEXADO PRÓPRIO
   * Usa CustomHashTable para rastrear índice de cada chave -> O(log n) em
   * insert, extractMin, removeByKey e updateKey, sem duplicação.
   * ========================================================================== */
  class IndexedMinHeap {
    constructor(comparator, keyExtractor) {
      this.heap = [];
      this.compare = comparator;
      this.getKey = keyExtractor;
      this.indexMap = new CustomHashTable(19);
      this.lastEvents = [];
    }

    size() {
      return this.heap.length;
    }

    isEmpty() {
      return this.heap.length === 0;
    }

    peek() {
      return this.heap.length > 0 ? this.heap[0] : null;
    }

    contains(key) {
      return this.indexMap.has(key);
    }

    insert(item) {
      this.lastEvents = [];
      const key = this.getKey(item);
      if (this.indexMap.has(key)) {
        // Evita duplicação: atualiza in-place
        return this.updateKey(key, item);
      }
      const idx = this.heap.length;
      this.heap.push(item);
      this.indexMap.set(key, idx);
      this.lastEvents.push({ type: 'PUSH', key, index: idx, detail: `Elemento #${key} inserido na posição [${idx}].` });
      this._siftUp(idx);
      return this.lastEvents;
    }

    extractMin() {
      this.lastEvents = [];
      if (this.heap.length === 0) return null;
      const min = this.heap[0];
      const minKey = this.getKey(min);
      const last = this.heap.pop();
      this.indexMap.delete(minKey);

      this.lastEvents.push({ type: 'EXTRACT', key: minKey, detail: `Raiz prioritária #${minKey} extraída do topo [0].` });

      if (this.heap.length > 0) {
        this.heap[0] = last;
        this.indexMap.set(this.getKey(last), 0);
        this._siftDown(0);
      }
      return min;
    }

    removeByKey(key) {
      this.lastEvents = [];
      const idx = this.indexMap.get(key);
      if (idx === undefined) return null;

      const removed = this.heap[idx];
      const last = this.heap.pop();
      this.indexMap.delete(key);

      this.lastEvents.push({ type: 'REMOVE', key, index: idx, detail: `Elemento #${key} removido da posição [${idx}].` });

      if (idx < this.heap.length) {
        this.heap[idx] = last;
        this.indexMap.set(this.getKey(last), idx);
        const parent = Math.floor((idx - 1) / 2);
        if (idx > 0 && this.compare(this.heap[idx], this.heap[parent]) < 0) {
          this._siftUp(idx);
        } else {
          this._siftDown(idx);
        }
      }
      return removed;
    }

    updateKey(key, updatedItem) {
      this.lastEvents = [];
      const idx = this.indexMap.get(key);
      if (idx === undefined) return false;

      this.heap[idx] = updatedItem;
      this.lastEvents.push({ type: 'UPDATE', key, index: idx, detail: `Prioridade de #${key} atualizada na posição [${idx}].` });

      const parent = Math.floor((idx - 1) / 2);
      if (idx > 0 && this.compare(this.heap[idx], this.heap[parent]) < 0) {
        this._siftUp(idx);
      } else {
        this._siftDown(idx);
      }
      return true;
    }

    _siftUp(index) {
      let i = index;
      while (i > 0) {
        const parent = Math.floor((i - 1) / 2);
        if (this.compare(this.heap[i], this.heap[parent]) < 0) {
          this._swap(i, parent, 'SIFT_UP');
          i = parent;
        } else {
          break;
        }
      }
    }

    _siftDown(index) {
      let i = index;
      const n = this.heap.length;
      while (true) {
        const left = 2 * i + 1;
        const right = 2 * i + 2;
        let smallest = i;

        if (left < n && this.compare(this.heap[left], this.heap[smallest]) < 0) {
          smallest = left;
        }
        if (right < n && this.compare(this.heap[right], this.heap[smallest]) < 0) {
          smallest = right;
        }
        if (smallest !== i) {
          this._swap(i, smallest, 'SIFT_DOWN');
          i = smallest;
        } else {
          break;
        }
      }
    }

    _swap(i, j, direction) {
      const a = this.heap[i];
      const b = this.heap[j];
      this.heap[i] = b;
      this.heap[j] = a;
      this.indexMap.set(this.getKey(a), j);
      this.indexMap.set(this.getKey(b), i);
      this.lastEvents.push({
        type: direction,
        from: i,
        to: j,
        detail: `${direction === 'SIFT_UP' ? 'Subida' : 'Descida'}: troca [${i}] (#${this.getKey(a)}) <-> [${j}] (#${this.getKey(b)}).`
      });
    }

    /**
     * Retorna cópia do array interno real do heap (ordem de armazenamento binário).
     */
    toRawArray() {
      const copy = [];
      for (let i = 0; i < this.heap.length; i++) {
        copy.push(this.heap[i]);
      }
      return copy;
    }

    /**
     * Retorna os elementos na ordem efetiva de extração (clone temporário do próprio heap,
     * sem utilizar Array.prototype.sort como algoritmo central).
     */
    toOrderedList() {
      const clone = new IndexedMinHeap(this.compare, this.getKey);
      for (let i = 0; i < this.heap.length; i++) {
        clone.insert(this.heap[i]);
      }
      const ordered = [];
      while (!clone.isEmpty()) {
        ordered.push(clone.extractMin());
      }
      return ordered;
    }

    verifyHeapProperty() {
      const n = this.heap.length;
      if (this.indexMap.size !== n) return false;
      for (let i = 0; i < n; i++) {
        const key = this.getKey(this.heap[i]);
        if (this.indexMap.get(key) !== i) return false;
        const left = 2 * i + 1;
        const right = 2 * i + 2;
        if (left < n && this.compare(this.heap[left], this.heap[i]) < 0) return false;
        if (right < n && this.compare(this.heap[right], this.heap[i]) < 0) return false;
      }
      return true;
    }
  }

  /* ==========================================================================
   * 4. COMPARADORES OFICIAIS DO SIGAE WEB
   * ========================================================================== */
  function comparePatients(a, b) {
    // 1. Menor nível numérico de classificação de risco (1 = Emergência > 5 = Não urgente)
    if (a.risk !== b.risk) return a.risk - b.risk;
    // 2. Menor horário de chegada
    if (a.arrivalMinutes !== b.arrivalMinutes) return a.arrivalMinutes - b.arrivalMinutes;
    // 3. Menor identificador único
    return a.id - b.id;
  }

  function compareDoctors(a, b) {
    // 1. Menor número de consultas concluídas
    if (a.completedCount !== b.completedCount) return a.completedCount - b.completedCount;
    // 2. Médico há mais tempo sem receber paciente (nunca atribuído = -1 tem prioridade máxima)
    if (a.lastAssignedOrder !== b.lastAssignedOrder) return a.lastAssignedOrder - b.lastAssignedOrder;
    // 3. Menor identificador único
    return a.id - b.id;
  }

  class PatientMinHeap extends IndexedMinHeap {
    constructor() {
      super(comparePatients, (p) => p.id);
    }
  }

  class DoctorMinHeap extends IndexedMinHeap {
    constructor() {
      super(compareDoctors, (d) => d.id);
    }
  }

  global.GarridStructures = {
    HashNode,
    CustomHashTable,
    AVLNode,
    AVLTree,
    IndexedMinHeap,
    PatientMinHeap,
    DoctorMinHeap,
    comparePatients,
    compareDoctors
  };
})(typeof window !== 'undefined' ? window : globalThis);
