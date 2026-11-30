/**
 * ============================================================================
 * GARRIDER — EMERGENCY ROOM (SIGAE WEB)
 * Módulo: Ambiente de Engenharia e TI (Dark Tech + Swarm Rebuild Multi-Cursor)
 * - 18 agentes colaborativos (3 a 4 cursores simultâneos por camada), ritmo
 *   cinematográfico visível ao rolar e desaparecimento automático ao concluir.
 * - Nós proporcionais (zero texto saindo do círculo), 100% clicáveis com
 *   inspetor didático em português para AVL, Heaps e Tabela Hash.
 * - Auto-scroll suave acompanhando todos os 6 testes até o resultado final.
 * ============================================================================
 */

(function (global) {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const REAL_CODE_SNIPPETS = {
    avl: `// js/structures.js — AVLTree.insert(patient) [Autobalanceamento O(log n)]
this._updateHeight(node);
const bf = this.getBalanceFactor(node); // altura(left) - altura(right)

// Caso LL -> Rotação Simples à Direita
if (bf > 1 && cmp(patient, node.left) < 0) {
  this.rotationCounts.LL++;
  return this._rotateRight(node);
}
// Caso RR -> Rotação Simples à Esquerda
if (bf < -1 && cmp(patient, node.right) > 0) {
  this.rotationCounts.RR++;
  return this._rotateLeft(node);
}
// Caso LR -> Rotação Dupla Esquerda-Direita
if (bf > 1 && cmp(patient, node.left) > 0) {
  this.rotationCounts.LR++;
  node.left = this._rotateLeft(node.left);
  return this._rotateRight(node);
}
// Caso RL -> Rotação Dupla Direita-Esquerda
if (bf < -1 && cmp(patient, node.right) < 0) {
  this.rotationCounts.RL++;
  node.right = this._rotateRight(node.right);
  return this._rotateLeft(node);
}`,

    patientHeap: `// js/structures.js — comparePatients & IndexedMinHeap.updateKey [O(log n)]
function comparePatients(a, b) {
  if (a.risk !== b.risk) return a.risk - b.risk;                 // 1º Menor risco (1..5)
  if (a.arrivalMinutes !== b.arrivalMinutes)
    return a.arrivalMinutes - b.arrivalMinutes;                  // 2º Chegada mais antiga
  return a.id - b.id;                                            // 3º Menor ID único
}

updateKey(key, updatedItem) {
  const idx = this.indexMap.get(key); // CustomHashTable interna -> O(1)
  if (idx === undefined) return false;
  this.heap[idx] = updatedItem;
  const parent = Math.floor((idx - 1) / 2);
  if (idx > 0 && this.compare(this.heap[idx], this.heap[parent]) < 0) {
    this._siftUp(idx);   // Sobe prioridade após agravamento clínico
  } else {
    this._siftDown(idx); // Desce prioridade após redução de risco
  }
  return true;
}`,

    doctorHeap: `// js/structures.js — compareDoctors [Distribuição justa de carga O(log k)]
function compareDoctors(a, b) {
  // 1º Menor total de consultas efetivamente concluídas
  if (a.completedCount !== b.completedCount)
    return a.completedCount - b.completedCount;

  // 2º Há mais tempo sem receber paciente (nunca atribuído = -1 vence)
  if (a.lastAssignedOrder !== b.lastAssignedOrder)
    return a.lastAssignedOrder - b.lastAssignedOrder;

  // 3º Desempate determinístico pelo menor identificador
  return a.id - b.id;
}`,

    hash: `// js/structures.js — CustomHashTable._hash & set [O(1) esperado + Resize]
_hash(key) {
  const str = String(key);
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) % this.capacity;
  }
  return hash < 0 ? hash + this.capacity : hash;
}

set(key, value) {
  const idx = this._hash(key);
  let head = this.buckets[idx];
  if (!head) {
    this.buckets[idx] = new HashNode(key, value, null);
    this.size++;
  } else {
    // Atualiza chave existente ou encadeia na cabeça em caso de colisão
    this.collisions++;
    this.buckets[idx] = new HashNode(key, value, head);
    this.size++;
  }
  if (this.getLoadFactor() > 0.75) this._resize(this._nextPrime(this.capacity * 2));
}`
  };

  /* ==========================================================================
   * 1. ATMOSFERA DARK TECH (PRETO + FEIXES VERMELHOS)
   * ========================================================================== */
  class DarkTechAtmosphere {
    constructor(canvasId) {
      this.canvasId = canvasId;
      this.canvas = null;
      this.ctx = null;
      this.active = false;
      this.rafId = null;
      this.t = 0;
    }

    start() {
      this.canvas = document.getElementById(this.canvasId);
      if (!this.canvas) return;
      this.ctx = this.canvas.getContext('2d');
      this.active = true;
      this._resize();
      if (!this._boundResize) {
        this._boundResize = () => { if (this.active) this._resize(); };
        window.addEventListener('resize', this._boundResize);
      }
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
      this.t += 0.008;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const ctx = this.ctx;
      ctx.clearRect(0, 0, w, h);

      const g1 = ctx.createRadialGradient(
        w * (0.78 + Math.sin(this.t) * 0.06),
        h * (0.22 + Math.cos(this.t * 0.8) * 0.05),
        0,
        w * 0.78,
        h * 0.22,
        Math.max(w, h) * 0.55
      );
      g1.addColorStop(0, 'rgba(239, 68, 68, 0.14)');
      g1.addColorStop(0.45, 'rgba(185, 28, 28, 0.05)');
      g1.addColorStop(1, 'rgba(4, 4, 6, 0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, w, h);

      const g2 = ctx.createRadialGradient(
        w * (0.16 + Math.cos(this.t * 0.7) * 0.05),
        h * 0.78,
        0,
        w * 0.16,
        h * 0.78,
        Math.max(w, h) * 0.48
      );
      g2.addColorStop(0, 'rgba(59, 130, 246, 0.08)');
      g2.addColorStop(1, 'rgba(4, 4, 6, 0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, w, h);

      this.rafId = requestAnimationFrame(() => this._loop());
    }
  }

  /* ==========================================================================
   * 2. MOTOR SWARM REBUILD MULTI-CURSOR (RITMO CINEMATOGRÁFICO AO ROLAR)
   * - Dispara quando o bloco entra na área central da tela (não fora de vista)
   * - 3 a 4 agentes simultâneos construindo CADA camada (arrasto + digitação)
   * - Velocidade confortável para acompanhar letras, caixas Figma e nós surgindo
   * - Todos os cursores desaparecem ao concluir a construção!
   * ========================================================================== */
  const AGENT_COLORS = [
    '#EF4444', '#3B82F6', '#F59E0B', '#EC4899', '#8B5CF6', '#06B6D4',
    '#F97316', '#10B981', '#E11D48', '#6366F1', '#14B8A6', '#F43F5E',
    '#A855F7', '#0EA5E9', '#FB7185', '#FBBF24', '#38BDF8', '#C084FC'
  ];

  const AGENT_NAMES = [
    'AVL-01', 'HASH-02', 'HEAP-03', 'DOM-04', 'SVG-05', 'SPEC-06',
    'TYPE-07', 'GRID-08', 'SYNC-09', 'NODE-10', 'EDGE-11', 'CODE-12',
    'TEST-13', 'DIFF-14', 'WIRE-15', 'PERF-16', 'CORE-17', 'UI-18'
  ];

  class SwarmRebuildEngine {
    constructor(containerEl) {
      this.container = containerEl;
      this.cursorLayer = null;
      this.guideV = null;
      this.guideH = null;
      this.agents = [];
      this.layers = [];
      this.builtCount = 0;
      this.speed = 1;
      this.activeTasks = 0;
      this.observer = null;
      this.timers = [];
      this.startTime = 0;
    }

    init() {
      this.cursorLayer = document.getElementById('swarm-cursor-layer');
      if (!this.cursorLayer) return;
      this.cursorLayer.innerHTML = '';

      this.guideV = document.createElement('div');
      this.guideV.className = 'swarm-guide-v';
      this.guideH = document.createElement('div');
      this.guideH.className = 'swarm-guide-h';
      this.cursorLayer.appendChild(this.guideV);
      this.cursorLayer.appendChild(this.guideH);

      this.agents = AGENT_COLORS.map((color, idx) => {
        const el = document.createElement('div');
        el.className = 'swarm-agent';
        el.style.opacity = '0';
        el.innerHTML = `
          <svg width="18" height="20" viewBox="0 0 18 20" fill="none">
            <path d="M1.5 1.5L16 10.2L9.4 11.4L6.8 18L1.5 1.5Z" fill="${color}" stroke="#05070B" stroke-width="1.3" stroke-linejoin="round"/>
          </svg>
          <div class="swarm-agent-tag" style="background:${color};">${AGENT_NAMES[idx]}</div>
        `;
        this.cursorLayer.appendChild(el);
        return { idx, color, el, busy: false };
      });

      this._updateDock();
    }

    prepare(skipImmediately = false) {
      this.clearTimers();
      if (this.observer) {
        this.observer.disconnect();
        this.observer = null;
      }

      this.layers = Array.from(this.container.querySelectorAll('[data-swarm-layer]'));
      this.builtCount = 0;
      this.activeTasks = 0;
      this.startTime = performance.now();

      if (this.cursorLayer) {
        this.cursorLayer.querySelectorAll('.figma-selection-box').forEach((b) => b.remove());
      }

      const reduced = skipImmediately || document.body.classList.contains('reduced-motion');

      this.layers.forEach((el) => {
        const type = el.getAttribute('data-swarm-type') || 'box';
        if ((type === 'text' || type === 'code') && !el.hasAttribute('data-swarm-fulltext')) {
          el.setAttribute('data-swarm-fulltext', el.textContent);
        }

        if (reduced) {
          if (type === 'text' || type === 'code') {
            el.textContent = el.getAttribute('data-swarm-fulltext') || el.textContent;
          }
          el.classList.remove('swarm-pending', 'swarm-building');
          el.classList.add('swarm-built');
          el.setAttribute('data-swarm-state', 'built');
          this.builtCount++;
        } else {
          if (type === 'text' || type === 'code') {
            el.textContent = '';
          }
          el.classList.remove('swarm-built', 'swarm-building');
          el.classList.add('swarm-pending');
          el.setAttribute('data-swarm-state', 'pending');
        }
      });

      this._hideAllIdleAgents();
      this._updateDock();
      if (reduced) return;

      // Dispara apenas quando o bloco está claramente dentro da área visível de leitura
      this.observer = new IntersectionObserver(
        (entries) => {
          const toBuild = [];
          entries.forEach((entry) => {
            if (entry.isIntersecting && entry.target.getAttribute('data-swarm-state') === 'pending') {
              toBuild.push(entry.target);
            }
          });
          if (toBuild.length > 0) {
            toBuild.forEach((el, i) => {
              const t = setTimeout(() => this._buildLayer(el), (i * 220) / this.speed);
              this.timers.push(t);
            });
          }
        },
        { threshold: 0.22, rootMargin: '-4% 0px -16% 0px' }
      );

      this.layers.forEach((el) => this.observer.observe(el));
    }

    _acquireAgents(count) {
      const picked = [];
      for (let i = 0; i < this.agents.length && picked.length < count; i++) {
        if (!this.agents[i].busy) {
          this.agents[i].busy = true;
          picked.push(this.agents[i]);
        }
      }
      while (picked.length < count && this.agents.length > 0) {
        const idx = (picked.length * 3 + Math.floor(Math.random() * this.agents.length)) % this.agents.length;
        const cand = this.agents[idx];
        if (!picked.includes(cand)) picked.push(cand);
        else break;
      }
      return picked;
    }

    _releaseAgents(list) {
      list.forEach((agent) => {
        if (!agent) return;
        agent.busy = false;
        agent.el.style.opacity = '0';
      });
    }

    _hideAllIdleAgents() {
      this.agents.forEach((a) => {
        a.busy = false;
        a.el.style.opacity = '0';
      });
      if (this.guideV) this.guideV.style.opacity = '0';
      if (this.guideH) this.guideH.style.opacity = '0';
    }

    _createFigmaBox(rect) {
      const box = document.createElement('div');
      box.className = 'figma-selection-box';
      box.style.left = rect.left + 'px';
      box.style.top = rect.top + 'px';
      box.style.width = '18px';
      box.style.height = '18px';
      box.innerHTML = `
        <span class="figma-handle tl"></span>
        <span class="figma-handle tr"></span>
        <span class="figma-handle bl"></span>
        <span class="figma-handle br"></span>
        <span class="figma-size-badge">${Math.round(rect.width)} × ${Math.round(rect.height)}</span>
      `;
      this.cursorLayer.appendChild(box);
      return box;
    }

    _buildLayer(el) {
      if (!el || el.getAttribute('data-swarm-state') !== 'pending') return;
      el.setAttribute('data-swarm-state', 'building');
      el.classList.remove('swarm-pending');
      el.classList.add('swarm-building');

      this.activeTasks++;
      this._updateDock();

      const type = el.getAttribute('data-swarm-type') || 'box';
      const rect = el.getBoundingClientRect();

      // 3 a 4 agentes colaborando simultaneamente em cada camada!
      const teamSize = type === 'svg' ? 4 : (type === 'code' ? 3 : 3);
      const team = this._acquireAgents(teamSize);

      if (this.guideV && this.guideH && rect.width > 0) {
        this.guideV.style.left = Math.round(rect.left) + 'px';
        this.guideV.style.opacity = '0.85';
        this.guideH.style.top = Math.round(rect.top) + 'px';
        this.guideH.style.opacity = '0.65';
      }

      const box = rect.width > 12 && rect.height > 12 ? this._createFigmaBox(rect) : null;

      team.forEach((ag, idx) => {
        ag.el.style.opacity = '1';
        ag.el.style.transform = `translate3d(${rect.left + idx * 36}px, ${rect.top + idx * 14}px, 0)`;
      });

      const finishLayer = () => {
        el.classList.remove('swarm-building');
        el.classList.add('swarm-built');
        el.setAttribute('data-swarm-state', 'built');
        if (box) {
          box.style.opacity = '0';
          const rmTimer = setTimeout(() => box.remove(), 280);
          this.timers.push(rmTimer);
        }
        this._releaseAgents(team);
        this.builtCount++;
        this.activeTasks = Math.max(0, this.activeTasks - 1);
        if (this.activeTasks === 0) {
          if (this.guideV) this.guideV.style.opacity = '0';
          if (this.guideH) this.guideH.style.opacity = '0';
        }
        this._updateDock();
      };

      if (type === 'text' || type === 'code') {
        const fullText = el.getAttribute('data-swarm-fulltext') || '';
        // Ritmo visível e cinematográfico (dá para ver claramente as letras e o código sendo escritos!)
        const stepSize = type === 'code'
          ? Math.max(2, Math.ceil((fullText.length / 72) * this.speed))
          : Math.max(1, Math.ceil((fullText.length / 44) * this.speed));
        let cursorPos = 0;

        const interval = setInterval(() => {
          cursorPos += stepSize;
          if (cursorPos >= fullText.length) {
            clearInterval(interval);
            el.textContent = fullText;
            finishLayer();
            return;
          }
          el.textContent = fullText.slice(0, cursorPos);
          const liveRect = el.getBoundingClientRect();
          const progress = cursorPos / Math.max(1, fullText.length);

          // Agente 0 acompanha a ponta da digitação; Agentes 1 e 2 ajustam moldura e alinhamento
          if (team[0]) {
            const tx = liveRect.left + Math.min(liveRect.width - 12, liveRect.width * ((progress * 2.4) % 1));
            const ty = liveRect.top + liveRect.height * progress;
            team[0].el.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
          }
          if (team[1]) {
            team[1].el.style.transform = `translate3d(${liveRect.right - 16}px, ${liveRect.top + 8 + liveRect.height * (1 - progress) * 0.5}px, 0)`;
          }
          if (team[2]) {
            team[2].el.style.transform = `translate3d(${liveRect.left + liveRect.width * progress}px, ${liveRect.bottom - 6}px, 0)`;
          }

          if (box) {
            box.style.left = liveRect.left + 'px';
            box.style.top = liveRect.top + 'px';
            box.style.width = Math.max(28, liveRect.width) + 'px';
            box.style.height = Math.max(24, liveRect.height) + 'px';
            const badge = box.querySelector('.figma-size-badge');
            if (badge) badge.textContent = `${Math.round(liveRect.width)} × ${Math.round(liveRect.height)}`;
          }
        }, Math.max(24, Math.round(42 / this.speed)));

        this.timers.push(interval);
      } else {
        // Drag-to-draw com 3 a 4 agentes desenhando cantos, guias e nós SVG em ritmo acompanhável
        const duration = Math.max(580, Math.round((type === 'svg' ? 1480 : 1080) / this.speed));
        const t0 = performance.now();

        const animateDrag = (now) => {
          const p = Math.min(1, (now - t0) / duration);
          const ease = 1 - Math.pow(1 - p, 3);
          const liveRect = el.getBoundingClientRect();
          const curW = Math.max(20, liveRect.width * ease);
          const curH = Math.max(20, liveRect.height * ease);

          if (box) {
            box.style.left = liveRect.left + 'px';
            box.style.top = liveRect.top + 'px';
            box.style.width = curW + 'px';
            box.style.height = curH + 'px';
            const badge = box.querySelector('.figma-size-badge');
            if (badge) badge.textContent = `${Math.round(curW)} × ${Math.round(curH)}`;
          }

          if (team[0]) team[0].el.style.transform = `translate3d(${liveRect.left + curW}px, ${liveRect.top + curH}px, 0)`;
          if (team[1]) team[1].el.style.transform = `translate3d(${liveRect.left + curW * 0.85}px, ${liveRect.top + 8}px, 0)`;
          if (team[2]) team[2].el.style.transform = `translate3d(${liveRect.left + curW * 0.25}px, ${liveRect.top + curH * 0.65}px, 0)`;
          if (team[3]) team[3].el.style.transform = `translate3d(${liveRect.left + curW * 0.6}px, ${liveRect.top + curH * 0.35}px, 0)`;

          if (type === 'svg') {
            const items = el.querySelectorAll('.viz-anim-item');
            const limit = Math.ceil(items.length * ease);
            items.forEach((node, idx) => {
              node.style.opacity = idx < limit ? '1' : '0.05';
            });
          }

          if (p < 1) {
            requestAnimationFrame(animateDrag);
          } else {
            if (type === 'svg') {
              el.querySelectorAll('.viz-anim-item').forEach((n) => { n.style.opacity = '1'; });
            }
            finishLayer();
          }
        };
        requestAnimationFrame(animateDrag);
      }
    }

    skipAll() { this.prepare(true); }
    replayAll() {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      const t = setTimeout(() => this.prepare(false), 220);
      this.timers.push(t);
    }
    toggleSpeed() {
      this.speed = this.speed === 1 ? 2 : 1;
      this._updateDock();
    }

    clearTimers() {
      this.timers.forEach((id) => {
        clearTimeout(id);
        clearInterval(id);
      });
      this.timers = [];
    }

    _updateDock() {
      const statusEl = document.getElementById('swarm-dock-status');
      const speedBtn = document.getElementById('swarm-speed-btn');
      const barEl = document.getElementById('swarm-dock-bar');
      const total = this.layers.length || 1;
      const pct = Math.min(100, Math.round((this.builtCount / total) * 100));

      if (barEl) barEl.style.width = pct + '%';
      if (speedBtn) speedBtn.textContent = this.speed + 'x';

      if (statusEl) {
        if (this.builtCount >= this.layers.length && this.layers.length > 0) {
          const secs = ((performance.now() - this.startTime) / 1000).toFixed(1);
          statusEl.textContent = `Rebuilt by ${this.agents.length} agents (${this.builtCount}/${total} layers · ${secs}s)`;
        } else if (this.activeTasks > 0) {
          statusEl.textContent = `${this.agents.length} agents building · ${this.builtCount} / ${total} layers`;
        } else {
          statusEl.textContent = `${this.builtCount} / ${total} layers · role para continuar construindo`;
        }
      }
    }

    destroy() {
      this.clearTimers();
      if (this.observer) {
        this.observer.disconnect();
        this.observer = null;
      }
      this._hideAllIdleAgents();
    }
  }

  /* ==========================================================================
   * 3. RENDERIZADORES SVG PROPORCIONAIS E CLICÁVEIS (ZERO TEXTO FORA DO CÍRCULO!)
   * ========================================================================== */
  function renderAVLTreeSVG(avlTree, highlightId = null) {
    const snap = avlTree.toSnapshot();
    if (!snap) {
      return `<div style="padding:40px 0;color:#64748B;font-family:var(--font-mono);">Árvore AVL vazia. Cadastre pacientes ou restaure o cenário inicial.</div>`;
    }

    const risks = global.GARRID_RISK_LEVELS;
    const nodes = [];
    const edges = [];

    function assignCoords(node, depth, minX, maxX) {
      if (!node) return;
      const x = (minX + maxX) / 2;
      const y = 66 + depth * 124;
      nodes.push({ ...node, x, y, depth });
      if (node.left) {
        const lx = (minX + x) / 2;
        const ly = 66 + (depth + 1) * 124;
        edges.push({ x1: x, y1: y, x2: lx, y2: ly });
        assignCoords(node.left, depth + 1, minX, x);
      }
      if (node.right) {
        const rx = (x + maxX) / 2;
        const ry = 66 + (depth + 1) * 124;
        edges.push({ x1: x, y1: y, x2: rx, y2: ry });
        assignCoords(node.right, depth + 1, x, maxX);
      }
    }

    const maxDepth = snap.height || 1;
    const svgW = Math.max(1180, Math.pow(2, Math.min(maxDepth, 5)) * 92);
    const svgH = Math.max(360, maxDepth * 126 + 80);
    assignCoords(snap, 0, 60, svgW - 60);

    return `
      <svg viewBox="0 0 ${svgW} ${svgH}" width="100%" style="min-width:920px;display:block;overflow:visible;" role="img" aria-label="Visualização da Árvore AVL real">
        ${edges.map((e) => {
          const midY = (e.y1 + e.y2) / 2;
          const edgeCls = highlightId !== null ? 'viz-anim-item avl-demo-edge' : 'viz-anim-item';
          return `<path class="${edgeCls}" d="M ${e.x1} ${e.y1} C ${e.x1} ${midY}, ${e.x2} ${midY}, ${e.x2} ${e.y2}" fill="none" stroke="rgba(239,68,68,0.48)" stroke-width="2.2"/>`;
        }).join('')}
        ${nodes.map((n) => {
          const isHi = highlightId !== null && n.id === highlightId;
          const rColor = risks[n.risk] ? risks[n.risk].color : '#3B82F6';
          const shortName = n.name.split(' ')[0].slice(0, 8);
          return `
            <g class="viz-anim-item viz-node-clickable" data-inspect-avl="${n.id}" data-node-id="${n.id}" data-x="${n.x}" data-y="${n.y}" transform="translate(${n.x}, ${n.y})">
              <g class="viz-node-mover">
                <g class="${isHi ? 'viz-node-live-flash' : ''}">
                  ${isHi ? `<circle class="node-pulse-ring" r="46" fill="none" stroke="${rColor}" stroke-width="2.6"/>` : ''}
                  <circle r="43" fill="${isHi ? '#1A1120' : '#0B0E16'}" stroke="${rColor}" stroke-width="${isHi ? 3.4 : 2.2}"/>
                  <text y="-15" text-anchor="middle" fill="#FFFFFF" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700">${n.arrivalTime} · R${n.risk}</text>
                  <text y="2" text-anchor="middle" fill="#CBD5E1" font-family="Space Grotesk, sans-serif" font-size="10.5">#${n.id} ${esc(shortName)}</text>
                  <text y="19" text-anchor="middle" fill="${Math.abs(n.bf) > 1 ? '#EF4444' : '#60A5FA'}" font-family="JetBrains Mono, monospace" font-size="8.8">h=${n.height} · FB=${n.bf >= 0 ? '+' + n.bf : n.bf}</text>
                </g>
              </g>
            </g>
          `;
        }).join('')}
      </svg>
    `;
  }

  function renderBinaryHeapSVG(rawArray, mode = 'patient', selectedIdx = -1) {
    if (!rawArray || rawArray.length === 0) {
      return `<div style="padding:36px 0;color:#64748B;font-family:var(--font-mono);">Heap vazio no momento.</div>`;
    }

    const risks = global.GARRID_RISK_LEVELS;
    const n = rawArray.length;
    const levels = Math.floor(Math.log2(n)) + 1;
    const svgW = Math.max(1060, Math.pow(2, Math.min(levels, 4)) * 144);
    const svgH = Math.max(290, levels * 124 + 80);

    const coords = [];
    for (let i = 0; i < n; i++) {
      const lvl = Math.floor(Math.log2(i + 1));
      const posInLvl = i - (Math.pow(2, lvl) - 1);
      const slots = Math.pow(2, lvl);
      const x = ((posInLvl + 0.5) / slots) * (svgW - 120) + 60;
      const y = 64 + lvl * 122;
      coords.push({ x, y });
    }

    const edges = [];
    for (let i = 1; i < n; i++) {
      const p = Math.floor((i - 1) / 2);
      edges.push({ x1: coords[p].x, y1: coords[p].y, x2: coords[i].x, y2: coords[i].y });
    }

    const attrName = mode === 'patient' ? 'data-inspect-pheap' : 'data-inspect-dheap';

    const arrayStrip = rawArray.map((item, idx) => {
      const isSel = idx === selectedIdx || (selectedIdx === -1 && idx === 0);
      const label = mode === 'patient'
        ? `[${idx}] #${item.id} · R${item.risk} · ${item.arrivalTime}`
        : `[${idx}] M#${item.id} · ${item.completedCount} concl. · ord ${item.lastAssignedOrder}`;
      return `<button type="button" class="heap-array-pill ${isSel ? 'selected' : ''}" ${attrName}="${idx}">${label}</button>`;
    }).join('');

    return `
      <svg viewBox="0 0 ${svgW} ${svgH}" width="100%" style="min-width:860px;display:block;overflow:visible;" role="img" aria-label="Visualização do Min-Heap real">
        ${edges.map((e) => `<line class="viz-anim-item" x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}" stroke="rgba(255,255,255,0.2)" stroke-width="1.8"/>`).join('')}
        ${rawArray.map((item, i) => {
          const c = coords[i];
          const isRoot = i === 0;
          const isSel = i === selectedIdx;
          const stroke = mode === 'patient'
            ? ((isRoot || isSel) ? '#EF4444' : risks[item.risk].color)
            : ((isRoot || isSel) ? '#EF4444' : '#3B82F6');
          const radius = isRoot ? 48 : 44;

          if (mode === 'patient') {
            const firstName = item.name.split(' ')[0].slice(0, 9);
            return `
              <g class="viz-anim-item viz-node-clickable" ${attrName}="${i}" data-node-id="${item.id}" data-x="${c.x}" data-y="${c.y}" transform="translate(${c.x}, ${c.y})">
                <g class="viz-node-mover">
                  <g class="${isSel ? 'viz-node-live-flash' : ''}">
                    ${(isRoot || isSel) ? `<circle class="node-pulse-ring" r="${radius + 3}" fill="none" stroke="${stroke}" stroke-width="2.4"/>` : ''}
                    <circle r="${radius}" fill="${isRoot ? '#1A0B0E' : '#0B0E16'}" stroke="${stroke}" stroke-width="${(isRoot || isSel) ? 3.2 : 2.2}"/>
                    <text y="-16" text-anchor="middle" fill="${isRoot ? '#FCA5A5' : '#94A3B8'}" font-family="JetBrains Mono, monospace" font-size="9.5">[${i}]${isRoot ? ' TOPO' : ''}</text>
                    <text y="0" text-anchor="middle" fill="#FFFFFF" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700">R${item.risk} · ${item.arrivalTime}</text>
                    <text y="16" text-anchor="middle" fill="#CBD5E1" font-family="Space Grotesk, sans-serif" font-size="10">#${item.id} ${esc(firstName)}</text>
                  </g>
                </g>
              </g>
            `;
          } else {
            const shortDoc = item.name.replace(/^Dr[a]?\.\s*/i, '').split(' ')[0].slice(0, 9);
            const ordTxt = item.lastAssignedOrder === -1 ? 'nunca' : `ord ${item.lastAssignedOrder}`;
            return `
              <g class="viz-anim-item viz-node-clickable" ${attrName}="${i}" data-node-id="${item.id}" data-x="${c.x}" data-y="${c.y}" transform="translate(${c.x}, ${c.y})">
                <g class="viz-node-mover">
                  <g class="${isSel ? 'viz-node-live-flash' : ''}">
                    ${(isRoot || isSel) ? `<circle class="node-pulse-ring" r="${radius + 3}" fill="none" stroke="${stroke}" stroke-width="2.4"/>` : ''}
                    <circle r="${radius}" fill="${isRoot ? '#1A0B0E' : '#0B0E16'}" stroke="${stroke}" stroke-width="${(isRoot || isSel) ? 3.2 : 2.2}"/>
                    <text y="-18" text-anchor="middle" fill="${isRoot ? '#FCA5A5' : '#94A3B8'}" font-family="JetBrains Mono, monospace" font-size="9">[${i}]${isRoot ? ' TOPO' : ''}</text>
                    <text y="-3" text-anchor="middle" fill="#FFFFFF" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">${item.completedCount} concl.</text>
                    <text y="11" text-anchor="middle" fill="#93C5FD" font-family="JetBrains Mono, monospace" font-size="9">${ordTxt}</text>
                    <text y="25" text-anchor="middle" fill="#CBD5E1" font-family="Space Grotesk, sans-serif" font-size="9.5">M#${item.id} ${esc(shortDoc)}</text>
                  </g>
                </g>
              </g>
            `;
          }
        }).join('')}
      </svg>

      <div style="margin-top:18px;display:flex;flex-direction:column;gap:8px;">
        <span style="font-family:var(--font-mono);font-size:0.72rem;color:#94A3B8;">
          <strong style="color:#EF4444;">VETOR INTERNO heap[]</strong> — clique em qualquer nó do gráfico ou posição abaixo para inspecionar ID, prioridade, pai e filhos:
        </span>
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
          ${arrayStrip}
        </div>
      </div>
    `;
  }

  function renderHashTableHTML(hashTable, trace = null) {
    const buckets = hashTable.inspectBuckets();
    return `
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px;">
        ${buckets.map((b) => {
          const isHit = trace && trace.bucket === b.index;
          const hasCollision = b.chain.length > 1;
          return `
            <div id="hash-bucket-card-${b.index}" class="viz-anim-item ${isHit ? 'hash-bucket-hit' : ''}" style="padding:12px 14px;border-radius:12px;border:1px solid ${isHit ? '#EF4444' : (hasCollision ? 'rgba(239,68,68,0.45)' : 'rgba(255,255,255,0.09)')};background:${isHit ? 'rgba(239,68,68,0.18)' : 'rgba(255,255,255,0.025)'};transition:all 0.35s ease;">
              <div style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:0.72rem;margin-bottom:8px;">
                <strong style="color:${isHit ? '#FCA5A5' : '#60A5FA'};">BUCKET [${String(b.index).padStart(2, '0')}]</strong>
                <span style="color:${hasCollision ? '#EF4444' : '#64748B'};">${hasCollision ? 'COLISÃO (' + b.chain.length + ')' : (b.chain.length ? '1 nó' : 'vazio')}</span>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
                ${b.chain.length === 0 ? `<span style="font-family:var(--font-mono);font-size:0.72rem;color:#475569;">null</span>` :
                  b.chain.map((node, idx) => `
                    ${idx > 0 ? `<span style="color:#EF4444;font-family:var(--font-mono);">→</span>` : ''}
                    <button type="button" data-quick-hash="${node.key}" style="padding:3px 8px;border-radius:6px;border:1px solid rgba(255,255,255,0.1);background:rgba(255,255,255,0.07);font-family:var(--font-mono);font-size:0.72rem;color:#F8FAFC;cursor:pointer;">
                      #${node.key} (${esc(node.value.name ? node.value.name.split(' ')[0] : '')})
                    </button>
                  `).join('')}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  /* ==========================================================================
   * 4. CONTROLADOR DO AMBIENTE DE ENGENHARIA E TI
   * ========================================================================== */
  class EngineeringController {
    constructor(engine, uiHelpers) {
      this.engine = engine;
      this.toast = uiHelpers.toast;
      this.atmosphere = new DarkTechAtmosphere('eng-atmosphere-canvas');
      this.swarm = null;
      this.hashTrace = null;
      this.selectedPHeapIdx = 0;
      this.selectedDHeapIdx = 0;
      this.selectedAvlId = null;

      this.demoSteps = [];
      this.demoIdx = -1;
      this.demoPlaying = false;
      this.demoTimer = null;
      this.demoSpeedMs = 1650;
      this.spotlightTimers = [];
      this.demoAVL = null;
      this.demoHighlightId = null;

      this.testsRunning = false;
      this.testAnimTimers = [];
    }

    init() {
      this.root = document.getElementById('eng-dynamic-root');
      if (!this.root) return;
      this.swarm = new SwarmRebuildEngine(this.root);
      this.swarm.init();

      this._initIsolatedAVLDemo();
      this.render(true);

      this.engine.subscribe((eventType, detail) => {
        const sec = document.getElementById('env-engineering');
        if (sec && !sec.classList.contains('hidden')) {
          this._refreshLiveVisualsOnly(eventType, detail);
        }
      });
    }

    activate() {
      this.atmosphere.start();

      this.render(false);
      setTimeout(() => {
        if (this.swarm) this.swarm.prepare(false);
      }, 80);
    }

    deactivate() {
      this.atmosphere.stop();
      this._pauseAVLDemo();
      this._closeNodeSpotlight({ fromDeactivate: true });
      this._clearTestTimers();
      this.testsRunning = false;
      if (this.swarm) this.swarm.destroy();
    }

    _initIsolatedAVLDemo() {
      const S = global.GarridStructures;
      this.demoAVL = new S.AVLTree();
      this.demoSteps = [
        { id: 901, name: 'Demo A', arrivalTime: '08:10', arrivalMinutes: 490, risk: 3, status: 'Aguardando', note: 'Inserção inicial: nó #901 (08:10) vira raiz da AVL.' },
        { id: 902, name: 'Demo B', arrivalTime: '08:20', arrivalMinutes: 500, risk: 2, status: 'Aguardando', note: '08:20 > 08:10 -> inserido à direita (FB da raiz = -1).' },
        { id: 903, name: 'Demo C', arrivalTime: '08:30', arrivalMinutes: 510, risk: 1, status: 'Aguardando', note: '08:30 provoca FB = -2 em #901 -> Rotação Simples à Esquerda (RR)!' },
        { id: 904, name: 'Demo D', arrivalTime: '08:05', arrivalMinutes: 485, risk: 4, status: 'Aguardando', note: 'Chegada fora de ordem (08:05) desce à esquerda de #901.' },
        { id: 905, name: 'Demo E', arrivalTime: '08:08', arrivalMinutes: 488, risk: 1, status: 'Aguardando', note: '08:08 gera FB = +2 em #901 com zig-zag -> Rotação Dupla Esquerda-Direita (LR)!' },
        { id: 906, name: 'Demo F', arrivalTime: '08:25', arrivalMinutes: 505, risk: 2, status: 'Aguardando', note: '08:25 encaixa balanceado à esquerda de #903, mantendo altura = 3.' }
      ];
      this.demoIdx = -1;
      this.demoHighlightId = null;
    }

    _stepAVLDemo() {
      if (this.demoIdx >= this.demoSteps.length - 1) {
        this._pauseAVLDemo();
        return;
      }
      this.demoIdx++;
      const p = this.demoSteps[this.demoIdx];
      const events = this.demoAVL.insert(p);
      this.demoHighlightId = p.id;
      this._renderDemoAVLPanel(p, events);
    }

    _playAVLDemo() {
      if (this.demoIdx >= this.demoSteps.length - 1) {
        this._initIsolatedAVLDemo();
      }
      this.demoPlaying = true;
      this._stepAVLDemo();
      clearInterval(this.demoTimer);
      this.demoTimer = setInterval(() => {
        if (this.demoIdx >= this.demoSteps.length - 1) {
          this._pauseAVLDemo();
        } else {
          this._stepAVLDemo();
        }
      }, this.demoSpeedMs);
    }

    _pauseAVLDemo() {
      this.demoPlaying = false;
      clearInterval(this.demoTimer);
      this.demoTimer = null;
    }

    _renderDemoAVLPanel(stepPatient = null, events = []) {
      const target = document.getElementById('eng-avl-viz');
      const logEl = document.getElementById('eng-avl-step-log');
      const useDemo = this.demoIdx >= 0;
      const treeToDraw = useDemo ? this.demoAVL : this.engine.chronologicalTree;

      if (target) {
        target.innerHTML = renderAVLTreeSVG(treeToDraw, useDemo ? this.demoHighlightId : this.selectedAvlId);
        this._bindAVLClicks();
      }
      if (logEl) {
        if (!useDemo) {
          logEl.innerHTML = `<span style="color:#94A3B8;">Exibindo a <strong>Árvore AVL real</strong> (${this.engine.chronologicalTree.size} nós · altura ${this.engine.chronologicalTree.root ? this.engine.chronologicalTree.root.height : 0} · ${this.engine.chronologicalTree.getTotalRotations()} rotações acumuladas). Clique em qualquer nó da árvore para inspecioná-lo ou clique em <strong>Executar Demonstração</strong> para ver rotações LL/RR/LR ao vivo.</span>`;
        } else {
          const evLines = events.map((ev) => `• [${ev.type}] ${esc(ev.detail)}`).join('<br/>');
          logEl.innerHTML = `
            <strong style="color:#EF4444;">Etapa ${this.demoIdx + 1}/${this.demoSteps.length} (Instância Demonstrativa Isolada):</strong>
            <span style="color:#FFFFFF;">${esc(stepPatient.note)}</span>
            <div style="margin-top:6px;font-family:var(--font-mono);font-size:0.78rem;color:#93C5FD;">${evLines}</div>
          `;
        }
      }
    }

    _inspectHeapItem(mode, idx) {
      const arr = mode === 'patient'
        ? this.engine.waitingQueue.toRawArray()
        : this.engine.availableDoctors.toRawArray();
      if (!arr || idx < 0 || idx >= arr.length) return;

      const item = arr[idx];
      const parentIdx = idx > 0 ? Math.floor((idx - 1) / 2) : null;
      const leftIdx = 2 * idx + 1 < arr.length ? 2 * idx + 1 : null;
      const rightIdx = 2 * idx + 2 < arr.length ? 2 * idx + 2 : null;
      const risks = global.GARRID_RISK_LEVELS;

      if (mode === 'patient') {
        this.selectedPHeapIdx = idx;
        const viz = document.getElementById('eng-patient-heap-viz');
        if (viz) viz.innerHTML = renderBinaryHeapSVG(arr, 'patient', idx);
        this._bindHeapClicks();

        const box = document.getElementById('eng-pheap-inspector');
        if (box) {
          box.innerHTML = `
            <strong style="color:#EF4444;">Posição heap[${idx}] ${idx === 0 ? '(RAIZ · PRÓXIMO A SER CHAMADO)' : ''}</strong> —
            <strong>Paciente #${item.id}: ${esc(item.name)}</strong> · Risco ${item.risk} (${risks[item.risk].label}) · Chegada às ${item.arrivalTime}.<br/>
            <span style="color:#94A3B8;font-family:var(--font-mono);font-size:0.78rem;">
              Pai: ${parentIdx !== null ? `[${parentIdx}] #${arr[parentIdx].id}` : 'Raiz (nenhum)'} ·
              Filho esq.: ${leftIdx !== null ? `[${leftIdx}] #${arr[leftIdx].id}` : 'vazio'} ·
              Filho dir.: ${rightIdx !== null ? `[${rightIdx}] #${arr[rightIdx].id}` : 'vazio'}
            </span>
          `;
        }
      } else {
        this.selectedDHeapIdx = idx;
        const viz = document.getElementById('eng-doctor-heap-viz');
        if (viz) viz.innerHTML = renderBinaryHeapSVG(arr, 'doctor', idx);
        this._bindHeapClicks();

        const box = document.getElementById('eng-dheap-inspector');
        if (box) {
          const ordInfo = item.lastAssignedOrder === -1 ? 'Nunca recebeu paciente (prioridade máxima no empate)' : `Ordem de última atribuição #${item.lastAssignedOrder}`;
          box.innerHTML = `
            <strong style="color:#EF4444;">Posição heap[${idx}] ${idx === 0 ? '(RAIZ · PRÓXIMO MÉDICO ELEGÍVEL)' : ''}</strong> —
            <strong>M#${item.id}: ${esc(item.name)}</strong> · ${item.completedCount} consulta(s) concluída(s) · ${ordInfo}.<br/>
            <span style="color:#94A3B8;font-family:var(--font-mono);font-size:0.78rem;">
              Pai: ${parentIdx !== null ? `[${parentIdx}] M#${arr[parentIdx].id}` : 'Raiz (nenhum)'} ·
              Filho esq.: ${leftIdx !== null ? `[${leftIdx}] M#${arr[leftIdx].id}` : 'vazio'} ·
              Filho dir.: ${rightIdx !== null ? `[${rightIdx}] M#${arr[rightIdx].id}` : 'vazio'}
            </span>
          `;
        }
      }
    }

    _runHashProbe(rawValue) {
      let query = String(rawValue || '').trim();
      if (!query) {
        const allP = this.engine.patientsById.values();
        if (allP.length > 0) {
          query = String(allP[0].id);
          const inp = document.getElementById('eng-hash-probe-input');
          if (inp) inp.value = query;
        }
      }
      const res = this.engine.findPatientById(query);
      this.hashTrace = res.trace || null;
      const out = document.getElementById('eng-hash-probe-out');
      const cap = this.engine.patientsById.capacity;

      if (out) {
        const cleanedKey = String(query).replace(/^P-/i, '').trim();
        const formulaSteps = [];
        let acc = 0;
        for (let i = 0; i < cleanedKey.length; i++) {
          const code = cleanedKey.charCodeAt(i);
          acc = (acc * 31 + code) % cap;
          formulaSteps.push(`'${cleanedKey[i]}'(${code})→${acc}`);
        }
        const bucketInfo = res.trace ? res.trace.bucket : acc;
        const bucketChainLen = res.trace && this.engine.patientsById.buckets[res.trace.bucket]
          ? (() => { let c = 0, n = this.engine.patientsById.buckets[res.trace.bucket]; while (n) { c++; n = n.next; } return c; })()
          : 0;
        const collisionNote = bucketChainLen > 1
          ? `Bucket com colisão encadeada (${bucketChainLen} nós na lista ligada; localizado em ${res.trace.steps} passo(s)).`
          : `Acesso direto sem colisão no bucket [${bucketInfo}] (1 passo).`;

        const fullLine = res.ok
          ? `DISPERSÃO POLINOMIAL (base 31 mod ${cap}): _hash("${cleanedKey}") -> [${formulaSteps.join(' -> ')}] = BUCKET [${bucketInfo}]\nRESULTADO O(1): #${res.patient.id} ${res.patient.name} · Risco ${res.patient.risk} · Chegada ${res.patient.arrivalTime} · ${res.patient.status}\n${collisionNote}`
          : `DISPERSÃO: _hash("${cleanedKey}") -> BUCKET [${bucketInfo}]\n${res.error}`;

        // Digitação animada do rastreamento de hash
        clearInterval(this._hashTypeTimer);
        out.style.whiteSpace = 'pre-wrap';
        out.style.fontFamily = 'var(--font-mono)';
        out.style.fontSize = '0.8rem';
        let pos = 0;
        out.textContent = '';
        this._hashTypeTimer = setInterval(() => {
          pos += 5;
          if (pos >= fullLine.length) {
            clearInterval(this._hashTypeTimer);
            out.textContent = fullLine;
          } else {
            out.textContent = fullLine.slice(0, pos);
          }
        }, 14);
      }

      const hashEl = document.getElementById('eng-hash-viz');
      if (hashEl) {
        hashEl.innerHTML = renderHashTableHTML(this.engine.patientsById, this.hashTrace);
        this._bindHashChipClicks();
        if (this.hashTrace && typeof this.hashTrace.bucket === 'number') {
          const hitCard = document.getElementById('hash-bucket-card-' + this.hashTrace.bucket);
          if (hitCard) {
            hitCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        }
      }
    }

    _captureSVGNodeCoords(containerEl) {
      const coords = {};
      if (!containerEl) return coords;
      containerEl.querySelectorAll('g[data-node-id]').forEach((g) => {
        const id = g.getAttribute('data-node-id');
        const x = parseFloat(g.getAttribute('data-x'));
        const y = parseFloat(g.getAttribute('data-y'));
        if (id !== null && !isNaN(x) && !isNaN(y)) {
          coords[id] = { x, y };
        }
      });
      return coords;
    }

    _animateSVGFLIP(containerEl, prevCoords, highlightId = null) {
      if (!containerEl || document.body.classList.contains('reduced-motion')) return;
      const hadPrev = Object.keys(prevCoords).length > 0;
      const toGlide = [];

      containerEl.querySelectorAll('g[data-node-id]').forEach((g) => {
        const id = g.getAttribute('data-node-id');
        const newX = parseFloat(g.getAttribute('data-x'));
        const newY = parseFloat(g.getAttribute('data-y'));
        const mover = g.querySelector('.viz-node-mover');
        if (!mover || isNaN(newX) || isNaN(newY)) return;

        if (prevCoords[id]) {
          const dx = prevCoords[id].x - newX;
          const dy = prevCoords[id].y - newY;
          if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
            mover.style.transition = 'none';
            mover.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
            toGlide.push(mover);
          }
        } else if (hadPrev) {
          // Nó recém-adicionado surge com pop suave
          mover.classList.add('avl-demo-node-inner');
        }

        if (highlightId !== null && String(highlightId) === String(id)) {
          mover.classList.add('viz-node-live-flash');
        }
      });

      if (toGlide.length > 0) {
        // Força reflow para registrar o ponto de origem antes de deslizar fluidamente
        void containerEl.getBoundingClientRect();
        requestAnimationFrame(() => {
          toGlide.forEach((mover) => {
            mover.style.transition = 'transform 0.82s cubic-bezier(0.22, 1, 0.36, 1)';
            mover.style.transform = 'translate(0px, 0px)';
          });
        });
      }
    }

    _updateOpenSpotlightLive() {
      if (!this.isSpotlightOpen() || !this.activeSpotlightMeta) return;
      const { type, id } = this.activeSpotlightMeta;
      const risks = global.GARRID_RISK_LEVELS;

      let cfg = null;
      if (type === 'avl') {
        const p = this.engine.patientsById.get(id);
        const info = this._findAVLNodeInfo(this.engine.chronologicalTree.toSnapshot(), id);
        if (p && info) {
          const n = info.node;
          const rInfo = risks[p.risk];
          cfg = {
            color: rInfo.color,
            meta: { type: 'avl', id: p.id },
              orbTop: `NÓ AVL · CHEGADA ${p.arrivalTime}`,
            orbMain: `#${p.id}`,
            orbSub: p.name,
            orbBadge: `Risco ${p.risk} · h=${n.height} · FB=${n.bf >= 0 ? '+' + n.bf : n.bf}`,
            blocks: [
              `IDENTIFICAÇÃO CLÍNICA: Paciente #${p.id} cadastrado com chegada às ${p.arrivalTime} (${p.arrivalMinutes} min), Risco ${p.risk} (${rInfo.label}) e situação atual "${p.status}".`,
              `RELACIONAMENTOS NA ÁRVORE: Pai = ${info.parent ? '#' + info.parent.id + ' (' + info.parent.arrivalTime + ')' : 'Raiz da árvore'} | Filho esquerdo = ${n.left ? '#' + n.left.id + ' (' + n.left.arrivalTime + ')' : 'null'} | Filho direito = ${n.right ? '#' + n.right.id + ' (' + n.right.arrivalTime + ')' : 'null'}.`,
              `GARANTIA AVL: Altura da subárvore h = ${n.height} e Fator de Balanceamento FB = ${n.bf} (estritamente dentro de {-1, 0, +1}), assegurando busca, inserção e remoção em O(log n) mesmo sob entradas ordenadas.`
            ]
          };
        }
      } else if (type === 'pheap') {
        const arr = this.engine.waitingQueue.toRawArray();
        const idx = arr.findIndex((it) => it.id === id);
        const p = this.engine.patientsById.get(id);
        if (p) {
          const rInfo = risks[p.risk];
          if (idx >= 0) {
            const pIdx = idx > 0 ? Math.floor((idx - 1) / 2) : null;
            const lIdx = 2 * idx + 1 < arr.length ? 2 * idx + 1 : null;
            const rIdx = 2 * idx + 2 < arr.length ? 2 * idx + 2 : null;
            cfg = {
              color: idx === 0 ? '#EF4444' : rInfo.color,
              meta: { type: 'pheap', id: item.id },
            orbTop: `HEAP[${idx}]${idx === 0 ? ' · TOPO PRIORITÁRIO' : ''}`,
              orbMain: `Risco ${p.risk}`,
              orbSub: `#${p.id} · ${p.name}`,
              orbBadge: `Chegada ${p.arrivalTime} · ${p.status}`,
              blocks: [
                `PRIORIDADE CLÍNICA: Risco ${p.risk} (${rInfo.label}) · Chegada às ${p.arrivalTime} · ID #${p.id}. Posição atual no vetor binário: heap[${idx}] (rastreada em O(1) via CustomHashTable interna).`,
                `VÍNCULOS NO HEAP BINÁRIO: Pai = ${pIdx !== null ? '[' + pIdx + '] #' + arr[pIdx].id + ' (R' + arr[pIdx].risk + ')' : 'Raiz — próximo paciente a ser chamado!'} | Filho esquerdo = ${lIdx !== null ? '[' + lIdx + '] #' + arr[lIdx].id : 'vazio'} | Filho direito = ${rIdx !== null ? '[' + rIdx + '] #' + arr[rIdx].id : 'vazio'}.`,
                `REGRA DE COMPARAÇÃO: 1º Menor nível de risco -> 2º Menor horário de chegada -> 3º Menor ID. Reclassificação ou cancelamento reorganizam este nó via _siftUp/_siftDown em O(log n) sem duplicações.`
              ]
            };
          } else {
            cfg = {
              color: rInfo.color,
              orbTop: `FORA DO HEAP DE ESPERA`,
              orbMain: `${p.status}`,
              orbSub: `#${p.id} · ${p.name}`,
              orbBadge: `Risco ${p.risk} · Chegada ${p.arrivalTime}`,
              blocks: [
                `ATUALIZAÇÃO AO VIVO: Paciente #${p.id} (${p.name}) mudou para "${p.status}" e foi removido do PatientMinHeap em O(log n).`,
                `SINCRONIA DE ESTRUTURAS: Continua indexado na CustomHashTable (O(1)) e no histórico cronológico da AVLTree (O(log n)).`,
                `INVARIANTES PRESERVADOS: Apenas pacientes com situação "Aguardando" permanecem no PatientMinHeap.`
              ]
            };
          }
        }
      } else if (type === 'dheap') {
        const arr = this.engine.availableDoctors.toRawArray();
        const idx = arr.findIndex((it) => it.id === id);
        const doc = this.engine.doctorsById.get(id);
        if (doc) {
          const ordText = doc.lastAssignedOrder === -1
            ? 'Nunca recebeu paciente (sentinela -1 = prioridade máxima no empate)'
            : `Ordem de última atribuição #${doc.lastAssignedOrder}${doc.lastAssignedTime ? ' às ' + doc.lastAssignedTime : ''}`;
          const pIdx = idx > 0 ? Math.floor((idx - 1) / 2) : null;
          const lIdx = idx >= 0 && 2 * idx + 1 < arr.length ? 2 * idx + 1 : null;
          const rIdx = idx >= 0 && 2 * idx + 2 < arr.length ? 2 * idx + 2 : null;
          cfg = {
            color: idx === 0 ? '#EF4444' : '#3B82F6',
            orbTop: idx >= 0 ? `ESCALA HEAP[${idx}]${idx === 0 ? ' · PRÓXIMO MÉDICO' : ''}` : `FORA DA ESCALA LIVRE`,
            orbMain: `${doc.completedCount} concl.`,
            orbSub: doc.name,
            orbBadge: `M#${doc.id} · ${doc.status}`,
            blocks: [
              `PERFIL OPERACIONAL: ${doc.license} · Situação: ${doc.status} · Consultas efetivamente concluídas: ${doc.completedCount} · ${ordText}.`,
              idx >= 0
                ? `VÍNCULOS NO HEAP MÉDICO: Pai = ${pIdx !== null ? '[' + pIdx + '] M#' + arr[pIdx].id : 'Raiz — médico selecionado automaticamente na próxima chamada!'} | Filho esquerdo = ${lIdx !== null ? '[' + lIdx + '] M#' + arr[lIdx].id : 'vazio'} | Filho direito = ${rIdx !== null ? '[' + rIdx + '] M#' + arr[rIdx].id : 'vazio'}.`
                : `ATUALIZAÇÃO AO VIVO: ${doc.name} está agora "${doc.status}" e saiu temporariamente do DoctorMinHeap.`,
              `REGRA DE EQUILÍBRIO: Apenas médicos Disponíveis permanecem neste Min-Heap. A contagem só sobe em completeAttendance(); cancelamentos e desfazimentos nunca inflam a carga do profissional.`
            ]
          };
        }
      }

      if (!cfg) return;
      this._clearSpotlightTimers();
      const cursorsRoot = document.getElementById('spotlight-cursors-root');
      if (cursorsRoot) cursorsRoot.innerHTML = '';

      const orb = document.getElementById('sp-orb');
      if (orb) orb.style.setProperty('--orb-color', cfg.color);
      const setTxt = (elId, txt) => {
        const el = document.getElementById(elId);
        if (el) { el.textContent = txt; el.classList.add('sp-visible'); }
      };
      setTxt('sp-orb-top', cfg.orbTop);
      setTxt('sp-orb-main', cfg.orbMain);
      setTxt('sp-orb-sub', cfg.orbSub);
      setTxt('sp-orb-badge', cfg.orbBadge);
      setTxt('sp-block-1', cfg.blocks[0]);
      setTxt('sp-block-2', cfg.blocks[1]);
      setTxt('sp-block-3', cfg.blocks[2]);
    }

    _refreshLiveVisualsOnly(eventType = null, detail = null) {
      const avl = this.engine.chronologicalTree;
      const hash = this.engine.patientsById;
      const pHeap = this.engine.waitingQueue;
      const dHeap = this.engine.availableDoctors;

      // 1. Captura posições ANTES da atualização para animar o movimento fluido (FLIP)
      const avlEl = document.getElementById('eng-avl-viz');
      const pHeapEl = document.getElementById('eng-patient-heap-viz');
      const dHeapEl = document.getElementById('eng-doctor-heap-viz');
      const prevAvlCoords = this._captureSVGNodeCoords(avlEl);
      const prevPHeapCoords = this._captureSVGNodeCoords(pHeapEl);
      const prevDHeapCoords = this._captureSVGNodeCoords(dHeapEl);

      // 2. Atualiza os 4 indicadores numéricos do topo em tempo real
      const mAvl = document.getElementById('eng-metric-avl');
      const mAvlSub = document.getElementById('eng-metric-avl-sub');
      const mPHeap = document.getElementById('eng-metric-pheap');
      const mDHeap = document.getElementById('eng-metric-dheap');
      const mHash = document.getElementById('eng-metric-hash');
      const mHashSub = document.getElementById('eng-metric-hash-sub');

      if (mAvl) mAvl.textContent = String(avl.size);
      if (mAvlSub) mAvlSub.textContent = `Nós na Árvore AVL (h=${avl.root ? avl.root.height : 0})`;
      if (mPHeap) mPHeap.textContent = String(pHeap.size());
      if (mDHeap) mDHeap.textContent = String(dHeap.size());
      if (mHash) mHash.textContent = String(hash.capacity);
      if (mHashSub) mHashSub.textContent = `Buckets Hash (FC ${(hash.getLoadFactor()).toFixed(2)})`;

      const pArr = pHeap.toRawArray();
      const dArr = dHeap.toRawArray();

      const hiPatId = detail && detail.highlightPatientId ? detail.highlightPatientId : null;
      const hiDocId = detail && detail.highlightDoctorId ? detail.highlightDoctorId : null;

      // 3. Destaca automaticamente o paciente/médico alterado ao vivo na outra janela
      if (hiPatId) {
        this.selectedAvlId = hiPatId;
        const foundIdx = pArr.findIndex((item) => item.id === hiPatId);
        if (foundIdx >= 0) this.selectedPHeapIdx = foundIdx;
        // Atualiza também o rastreamento do bucket na CustomHashTable
        const probe = this.engine.findPatientById(hiPatId);
        if (probe && probe.trace) this.hashTrace = probe.trace;
      }
      if (hiDocId) {
        const foundDocIdx = dArr.findIndex((item) => item.id === hiDocId);
        if (foundDocIdx >= 0) this.selectedDHeapIdx = foundDocIdx;
      }

      // 4. Re-renderiza e desliza fluidamente os nós na AVL
      if (this.demoIdx < 0) {
        this._renderDemoAVLPanel();
        this._animateSVGFLIP(avlEl, prevAvlCoords, hiPatId);
      }

      // 5. Re-renderiza e desliza fluidamente os nós no PatientMinHeap e DoctorMinHeap
      const safePIdx = pArr.length > 0 ? Math.max(0, Math.min(this.selectedPHeapIdx, pArr.length - 1)) : -1;
      const safeDIdx = dArr.length > 0 ? Math.max(0, Math.min(this.selectedDHeapIdx, dArr.length - 1)) : -1;

      if (pHeapEl) {
        pHeapEl.innerHTML = renderBinaryHeapSVG(pArr, 'patient', safePIdx);
        this._animateSVGFLIP(pHeapEl, prevPHeapCoords, hiPatId);
      }
      if (dHeapEl) {
        dHeapEl.innerHTML = renderBinaryHeapSVG(dArr, 'doctor', safeDIdx);
        this._animateSVGFLIP(dHeapEl, prevDHeapCoords, hiDocId);
      }

      const hashEl = document.getElementById('eng-hash-viz');
      if (hashEl) hashEl.innerHTML = renderHashTableHTML(hash, this.hashTrace);

      // 6. Atualiza os inspetores textuais sem sobrescrever a animação FLIP dos SVGs
      const pBox = document.getElementById('eng-pheap-inspector');
      if (pBox) {
        if (safePIdx >= 0) {
          const item = pArr[safePIdx];
          const risks = global.GARRID_RISK_LEVELS;
          const pIdx = safePIdx > 0 ? Math.floor((safePIdx - 1) / 2) : null;
          const lIdx = 2 * safePIdx + 1 < pArr.length ? 2 * safePIdx + 1 : null;
          const rIdx = 2 * safePIdx + 2 < pArr.length ? 2 * safePIdx + 2 : null;
          pBox.innerHTML = `
            <strong style="color:#EF4444;">Posição heap[${safePIdx}] ${safePIdx === 0 ? '(RAIZ · PRÓXIMO A SER CHAMADO)' : ''}</strong> —
            <strong>Paciente #${item.id}: ${esc(item.name)}</strong> · Risco ${item.risk} (${risks[item.risk].label}) · Chegada às ${item.arrivalTime}.<br/>
            <span style="color:#94A3B8;font-family:var(--font-mono);font-size:0.78rem;">
              Pai: ${pIdx !== null ? `[${pIdx}] #${pArr[pIdx].id}` : 'Raiz (nenhum)'} ·
              Filho esq.: ${lIdx !== null ? `[${lIdx}] #${pArr[lIdx].id}` : 'vazio'} ·
              Filho dir.: ${rIdx !== null ? `[${rIdx}] #${pArr[rIdx].id}` : 'vazio'}
            </span>
          `;
        } else {
          pBox.innerHTML = '<span style="color:#94A3B8;">PatientMinHeap vazio no momento.</span>';
        }
      }

      const dBox = document.getElementById('eng-dheap-inspector');
      if (dBox) {
        if (safeDIdx >= 0) {
          const doc = dArr[safeDIdx];
          const pIdx = safeDIdx > 0 ? Math.floor((safeDIdx - 1) / 2) : null;
          const lIdx = 2 * safeDIdx + 1 < dArr.length ? 2 * safeDIdx + 1 : null;
          const rIdx = 2 * safeDIdx + 2 < dArr.length ? 2 * safeDIdx + 2 : null;
          const ordInfo = doc.lastAssignedOrder === -1 ? 'Nunca recebeu paciente (prioridade máxima no empate)' : `Ordem de última atribuição #${doc.lastAssignedOrder}`;
          dBox.innerHTML = `
            <strong style="color:#EF4444;">Posição heap[${safeDIdx}] ${safeDIdx === 0 ? '(RAIZ · PRÓXIMO MÉDICO ELEGÍVEL)' : ''}</strong> —
            <strong>M#${doc.id}: ${esc(doc.name)}</strong> · ${doc.completedCount} consulta(s) concluída(s) · ${ordInfo}.<br/>
            <span style="color:#94A3B8;font-family:var(--font-mono);font-size:0.78rem;">
              Pai: ${pIdx !== null ? `[${pIdx}] M#${dArr[pIdx].id}` : 'Raiz (nenhum)'} ·
              Filho esq.: ${lIdx !== null ? `[${lIdx}] M#${dArr[lIdx].id}` : 'vazio'} ·
              Filho dir.: ${rIdx !== null ? `[${rIdx}] M#${dArr[rIdx].id}` : 'vazio'}
            </span>
          `;
        } else {
          dBox.innerHTML = '<span style="color:#94A3B8;">Nenhum médico disponível no DoctorMinHeap no momento.</span>';
        }
      }

      this._bindHeapClicks();
      this._bindHashChipClicks();

      // 7. Se houver um Zoom de Nó aberto para o paciente/médico modificado, atualiza-o ao vivo!
      this._updateOpenSpotlightLive();

      if (eventType === 'REMOTE_SYNC' && detail && detail.lastMessage) {
        const pill = document.getElementById('eng-live-sync-pill');
        const pillTxt = document.getElementById('eng-live-sync-text');
        if (pillTxt) pillTxt.textContent = 'AO VIVO · ' + detail.lastMessage;
        if (pill) {
          pill.classList.remove('pulse-active');
          void pill.offsetWidth;
          pill.classList.add('pulse-active');
        }
        if (typeof this.toast === 'function') {
          this.toast('Ao vivo: ' + detail.lastMessage, 'success');
        }
      }
    }

    render(skipSwarm = false) {
      if (!this.root) return;
      const avl = this.engine.chronologicalTree;
      const hash = this.engine.patientsById;
      const pHeap = this.engine.waitingQueue;
      const dHeap = this.engine.availableDoctors;
      const sampleIds = hash.values().slice(0, 3).map((p) => p.id);
      const defaultId = sampleIds[0] || 117;

      this.root.innerHTML = `
        <!-- SEÇÃO 0: HERO DARK TECH -->
        <section class="eng-section">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
            <div class="eng-kicker" data-swarm-layer data-swarm-type="text">AMBIENTE DE ENGENHARIA E TI · LABORATÓRIO COMPUTACIONAL SIGAE WEB</div>
            <div class="eng-live-sync-pill" id="eng-live-sync-pill">
              <span class="live-dot"></span>
              <span id="eng-live-sync-text">AO VIVO · SINCRONIZADO COM ADMINISTRAÇÃO</span>
            </div>
          </div>
          <h1 class="eng-display" data-swarm-layer data-swarm-type="text">Estruturas Próprias. Zero Bibliotecas.</h1>
          <p class="eng-subtitle" data-swarm-layer data-swarm-type="text">
            Role devagar para assistir aos 18 agentes desenhando cada camada, construindo as visualizações interativas das estruturas em JavaScript puro e digitando o código-fonte real ao vivo. Clique em qualquer nó das árvores ou heaps para abrir o zoom detalhado.
          </p>
          <div class="eng-controls-bar" data-swarm-layer data-swarm-type="box">
            <button type="button" class="btn-eng" id="eng-top-replay">Reproduzir Construção</button>
            <button type="button" class="btn-eng" id="eng-top-speed">Velocidade Swarm: 1x</button>
            <button type="button" class="btn-eng" id="eng-top-skip">Exibir Tudo Imediatamente</button>
          </div>

          <div class="eng-metrics-row" data-swarm-layer data-swarm-type="box">
            <div class="eng-metric">
              <strong id="eng-metric-avl">${avl.size}</strong>
              <span id="eng-metric-avl-sub">Nós na Árvore AVL (h=${avl.root ? avl.root.height : 0})</span>
            </div>
            <div class="eng-metric">
              <strong id="eng-metric-pheap">${pHeap.size()}</strong>
              <span>Pacientes no Min-Heap</span>
            </div>
            <div class="eng-metric">
              <strong id="eng-metric-dheap">${dHeap.size()}</strong>
              <span>Médicos no Min-Heap</span>
            </div>
            <div class="eng-metric">
              <strong id="eng-metric-hash">${hash.capacity}</strong>
              <span id="eng-metric-hash-sub">Buckets Hash (FC ${(hash.getLoadFactor()).toFixed(2)})</span>
            </div>
            <div class="eng-metric">
              <strong style="color:#EF4444;">0</strong>
              <span>Dependências de Algoritmo</span>
            </div>
          </div>
        </section>

        <!-- SEÇÃO 1: ÁRVORE AVL CRONOLÓGICA -->
        <section class="eng-section">
          <div class="eng-kicker" data-swarm-layer data-swarm-type="text">01 · ORGANIZAÇÃO CRONOLÓGICA · COMPLEXIDADE O(LOG N) GARANTIDO</div>
          <h2 class="eng-display" style="font-size:clamp(2rem,4vw,3.4rem);" data-swarm-layer data-swarm-type="text">Árvore AVL — Chave (arrivalMinutes, id)</h2>
          <p class="eng-subtitle" data-swarm-layer data-swarm-type="text">
            Suporta inserções fora de ordem cronológica sem degenerar para O(n) em entradas ordenadas. Cada nó é clicável e exibe horário de chegada, ID, altura (h) e fator de balanceamento (FB ∈ {-1, 0, +1}).
          </p>

          <div class="eng-controls-bar" data-swarm-layer data-swarm-type="box">
            <button class="btn-eng primary" id="demo-avl-play">Executar Demonstração (Rotações LL/RR/LR)</button>
            <button class="btn-eng" id="demo-avl-pause">Pausar</button>
            <button class="btn-eng" id="demo-avl-step">Avançar 1 Etapa</button>
            <button class="btn-eng" id="demo-avl-reset">Voltar à Árvore Real</button>
            <button class="btn-eng" id="demo-avl-speed">Velocidade: 1x</button>
          </div>

          <div id="eng-avl-step-log" class="eng-inspector-bar" data-swarm-layer data-swarm-type="box"></div>

          <div class="eng-viz-canvas-wrap" id="eng-avl-viz" data-swarm-layer data-swarm-type="svg">
            ${renderAVLTreeSVG(avl)}
          </div>

          <div class="eng-kicker" data-swarm-layer data-swarm-type="text">CÓDIGO-FONTE REAL EXECUTADO — js/structures.js (AVLTree)</div>
          <pre class="eng-code-stream" data-swarm-layer data-swarm-type="code">${esc(REAL_CODE_SNIPPETS.avl)}</pre>
        </section>

        <!-- SEÇÃO 2: PATIENT MIN-HEAP -->
        <section class="eng-section">
          <div class="eng-kicker" data-swarm-layer data-swarm-type="text">02 · FILA DE PRIORIDADE CLÍNICA · MIN-HEAP BINÁRIO INDEXADO</div>
          <h2 class="eng-display" style="font-size:clamp(2rem,4vw,3.4rem);" data-swarm-layer data-swarm-type="text">PatientMinHeap — Risco → Chegada → Menor ID</h2>
          <p class="eng-subtitle" data-swarm-layer data-swarm-type="text">
            Visualização derivada diretamente do array interno heap[]. Clique em qualquer círculo ou posição [0..n] para inspecionar o paciente, seu risco e seus índices de pai e filhos.
          </p>

          <div class="eng-viz-canvas-wrap" id="eng-patient-heap-viz" style="min-height:330px;" data-swarm-layer data-swarm-type="svg">
            ${renderBinaryHeapSVG(pHeap.toRawArray(), 'patient', 0)}
          </div>

          <div id="eng-pheap-inspector" class="eng-inspector-bar" data-swarm-layer data-swarm-type="box"></div>

          <div class="eng-kicker" data-swarm-layer data-swarm-type="text">CÓDIGO-FONTE REAL EXECUTADO — js/structures.js (PatientMinHeap)</div>
          <pre class="eng-code-stream" data-swarm-layer data-swarm-type="code">${esc(REAL_CODE_SNIPPETS.patientHeap)}</pre>
        </section>

        <!-- SEÇÃO 3: DOCTOR MIN-HEAP -->
        <section class="eng-section">
          <div class="eng-kicker" data-swarm-layer data-swarm-type="text">03 · EQUILÍBRIO DE CARGA MÉDICA · MIN-HEAP DE MÉDICOS DISPONÍVEIS</div>
          <h2 class="eng-display" style="font-size:clamp(2rem,4vw,3.4rem);" data-swarm-layer data-swarm-type="text">DoctorMinHeap — Carga → Última Atribuição → Menor ID</h2>
          <p class="eng-subtitle" data-swarm-layer data-swarm-type="text">
            Contém exclusivamente médicos com status Disponível. Clique em qualquer nó ou posição do vetor para verificar carga concluída e ordem de última atribuição.
          </p>

          <div class="eng-viz-canvas-wrap" id="eng-doctor-heap-viz" style="min-height:290px;" data-swarm-layer data-swarm-type="svg">
            ${renderBinaryHeapSVG(dHeap.toRawArray(), 'doctor', 0)}
          </div>

          <div id="eng-dheap-inspector" class="eng-inspector-bar" data-swarm-layer data-swarm-type="box"></div>

          <div class="eng-kicker" data-swarm-layer data-swarm-type="text">CÓDIGO-FONTE REAL EXECUTADO — js/structures.js (DoctorMinHeap)</div>
          <pre class="eng-code-stream" data-swarm-layer data-swarm-type="code">${esc(REAL_CODE_SNIPPETS.doctorHeap)}</pre>
        </section>

        <!-- SEÇÃO 4: TABELA HASH PRÓPRIA -->
        <section class="eng-section">
          <div class="eng-kicker" data-swarm-layer data-swarm-type="text">04 · ÍNDICE DE BUSCA O(1) ESPERADO · ENCADEAMENTO SEPARADO</div>
          <h2 class="eng-display" style="font-size:clamp(2rem,4vw,3.4rem);" data-swarm-layer data-swarm-type="text">CustomHashTable — Dispersão Polinomial &amp; Colisões</h2>
          <p class="eng-subtitle" data-swarm-layer data-swarm-type="text">
            Digite qualquer ID ou clique em um paciente abaixo para rastrear o bucket exato calculado pela função de dispersão e ver como colisões são encadeadas.
          </p>

          <form id="eng-hash-probe-form" class="eng-controls-bar" data-swarm-layer data-swarm-type="box">
            <input id="eng-hash-probe-input" type="text" value="${defaultId}" placeholder="ID do paciente (ex.: ${defaultId})" style="height:44px;padding:0 16px;border-radius:999px;border:1px solid rgba(255,255,255,0.22);background:rgba(255,255,255,0.06);color:#FFFFFF;font-family:var(--font-mono);font-size:0.84rem;outline:none;width:190px;" />
            <button type="submit" class="btn-eng primary">Rastrear Chave na Hash</button>
            ${sampleIds.map((sid) => `<button type="button" class="btn-eng" data-quick-hash="${sid}">Testar #${sid}</button>`).join('')}
          </form>
          <div id="eng-hash-probe-out" class="eng-inspector-bar" data-swarm-layer data-swarm-type="box">
            Pronto para rastreamento O(1). Clique em <strong>Rastrear Chave na Hash</strong> ou em qualquer chip <strong>#ID</strong> dentro dos buckets abaixo.
          </div>

          <div id="eng-hash-viz" data-swarm-layer data-swarm-type="svg">
            ${renderHashTableHTML(hash, this.hashTrace)}
          </div>

          <div class="eng-kicker" data-swarm-layer data-swarm-type="text">CÓDIGO-FONTE REAL EXECUTADO — js/structures.js (CustomHashTable)</div>
          <pre class="eng-code-stream" data-swarm-layer data-swarm-type="code">${esc(REAL_CODE_SNIPPETS.hash)}</pre>
        </section>

        <!-- SEÇÃO 5: BATERIA DOS 6 TESTES OBRIGATÓRIOS -->
        <section class="eng-section">
          <div class="eng-kicker" data-swarm-layer data-swarm-type="text">05 · VALIDAÇÃO RIGOROSA · SEÇÃO 7 DO ENUNCIADO</div>
          <h2 class="eng-display" style="font-size:clamp(2rem,4vw,3.4rem);" data-swarm-layer data-swarm-type="text">Bateria dos 6 Testes Obrigatórios</h2>
          <p class="eng-subtitle" data-swarm-layer data-swarm-type="text">
            Ao executar, a página acompanha automaticamente cada teste até o veredito final. Cada cenário instancia um SIGAEEngine isolado e valida os 5 invariantes estruturais.
          </p>

          <div class="eng-controls-bar" data-swarm-layer data-swarm-type="box">
            <button class="btn-eng primary" id="btn-run-all-tests">Executar Bateria de Testes (6/6)</button>
            <span id="tests-progress-label" style="font-family:var(--font-mono);font-size:0.82rem;color:#94A3B8;">Pronto para execução real em instâncias isoladas.</span>
          </div>

          <div style="height:4px;width:100%;background:rgba(255,255,255,0.08);border-radius:999px;overflow:hidden;" data-swarm-layer data-swarm-type="box">
            <div id="tests-progress-bar" style="height:100%;width:0%;background:linear-gradient(90deg,#EF4444,#3B82F6);transition:width 0.35s ease;"></div>
          </div>

          <div id="tests-output-list" style="display:flex;flex-direction:column;gap:14px;"></div>
          <div id="tests-final-summary"></div>
        </section>
      `;

      this._renderDemoAVLPanel();
      if (pHeap.size() > 0) this._inspectHeapItem('patient', 0);
      if (dHeap.size() > 0) this._inspectHeapItem('doctor', 0);
      this._bindEvents();
      if (skipSwarm && this.swarm) this.swarm.prepare(true);
    }

    _clearTestTimers() {
      if (this.testAnimTimers) {
        this.testAnimTimers.forEach((id) => { clearTimeout(id); clearInterval(id); cancelAnimationFrame(id); });
      }
      this.testAnimTimers = [];
      const layer = document.getElementById('swarm-cursor-layer');
      if (layer) {
        layer.querySelectorAll('.test-swarm-cursor, .test-figma-box').forEach((el) => el.remove());
      }
    }

    _spawnTestCursor(layer, color, tag, x, y) {
      const cur = document.createElement('div');
      cur.className = 'swarm-agent test-swarm-cursor';
      cur.style.opacity = '0';
      cur.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      cur.innerHTML = `
        <svg width="18" height="20" viewBox="0 0 18 20" fill="none">
          <path d="M1.5 1.5L16 10.2L9.4 11.4L6.8 18L1.5 1.5Z" fill="${color}" stroke="#05070B" stroke-width="1.3" stroke-linejoin="round"/>
        </svg>
        <div class="swarm-agent-tag" style="background:${color};">${tag}</div>
      `;
      layer.appendChild(cur);
      return cur;
    }

    _createTestFigmaBox(layer, rect) {
      const box = document.createElement('div');
      box.className = 'figma-selection-box test-figma-box';
      box.style.left = rect.left + 'px';
      box.style.top = rect.top + 'px';
      box.style.width = '16px';
      box.style.height = '16px';
      box.innerHTML = `
        <span class="figma-handle tl"></span>
        <span class="figma-handle tr"></span>
        <span class="figma-handle bl"></span>
        <span class="figma-handle br"></span>
        <span class="figma-size-badge">${Math.round(rect.width)} × ${Math.round(rect.height)}</span>
      `;
      layer.appendChild(box);
      return box;
    }

    _typeWithTestCursor(el, fullText, color, tag, stepChars, intervalMs, onDone) {
      const layer = document.getElementById('swarm-cursor-layer');
      const textNode = document.createTextNode('');
      const caret = document.createElement('span');
      caret.style.cssText = 'display:inline-block;width:2px;height:1em;background:#EF4444;vertical-align:text-bottom;margin-left:1px;';
      el.innerHTML = '';
      el.appendChild(textNode);
      el.appendChild(caret);

      const startRect = el.getBoundingClientRect();
      const cur = layer ? this._spawnTestCursor(layer, color, tag, startRect.left, startRect.top) : null;
      if (cur) cur.style.opacity = '1';

      let pos = 0;
      const iv = setInterval(() => {
        pos += stepChars;
        if (pos >= fullText.length) {
          clearInterval(iv);
          el.textContent = fullText;
          if (cur) {
            cur.style.opacity = '0';
            this.testAnimTimers.push(setTimeout(() => cur.remove(), 340));
          }
          if (typeof onDone === 'function') onDone();
          return;
        }
        textNode.nodeValue = fullText.slice(0, pos);
        if (cur) {
          const cr = caret.getBoundingClientRect();
          cur.style.transform = `translate3d(${cr.left + 2}px, ${cr.top + 6}px, 0)`;
        }
      }, intervalMs);
      this.testAnimTimers.push(iv);
    }

    _runAnimatedTestSuite() {
      if (this.testsRunning) return;
      this.testsRunning = true;
      this._clearTestTimers();

      const listEl = document.getElementById('tests-output-list');
      const summaryEl = document.getElementById('tests-final-summary');
      const progressBar = document.getElementById('tests-progress-bar');
      const progressLabel = document.getElementById('tests-progress-label');
      const cursorLayer = document.getElementById('swarm-cursor-layer');

      listEl.innerHTML = '';
      summaryEl.innerHTML = '';
      progressBar.style.width = '0%';

      const tests = global.GarridTests.MANDATORY_TESTS;
      const collected = [];
      const palette = ['#EF4444', '#3B82F6', '#F59E0B', '#EC4899', '#8B5CF6', '#10B981'];

      const drawCardWithCursors = (cardEl, c1Color, c1Tag, c2Color, c2Tag, durationMs, onReady) => {
        if (!cursorLayer || document.body.classList.contains('reduced-motion')) {
          onReady();
          return;
        }
        const rect = cardEl.getBoundingClientRect();
        const figBox = this._createTestFigmaBox(cursorLayer, rect);
        const cur1 = this._spawnTestCursor(cursorLayer, c1Color, c1Tag, rect.left, rect.top);
        const cur2 = this._spawnTestCursor(cursorLayer, c2Color, c2Tag, rect.right - 20, rect.top);
        cur1.style.opacity = '1';
        cur2.style.opacity = '1';

        const t0 = performance.now();
        const anim = (now) => {
          const p = Math.min(1, (now - t0) / durationMs);
          const ease = 1 - Math.pow(1 - p, 3);
          const liveRect = cardEl.getBoundingClientRect();
          const curW = Math.max(24, liveRect.width * ease);
          const curH = Math.max(24, liveRect.height * ease);

          figBox.style.left = liveRect.left + 'px';
          figBox.style.top = liveRect.top + 'px';
          figBox.style.width = curW + 'px';
          figBox.style.height = curH + 'px';
          const badge = figBox.querySelector('.figma-size-badge');
          if (badge) badge.textContent = `${Math.round(curW)} × ${Math.round(curH)}`;

          cur1.style.transform = `translate3d(${liveRect.left + curW}px, ${liveRect.top + curH}px, 0)`;
          cur2.style.transform = `translate3d(${liveRect.left + curW * 0.82}px, ${liveRect.top + 8}px, 0)`;

          if (p < 1) {
            this.testAnimTimers.push(requestAnimationFrame(anim));
          } else {
            figBox.style.opacity = '0';
            cur1.style.opacity = '0';
            cur2.style.opacity = '0';
            this.testAnimTimers.push(setTimeout(() => { figBox.remove(); cur1.remove(); cur2.remove(); }, 300));
            onReady();
          }
        };
        this.testAnimTimers.push(requestAnimationFrame(anim));
      };

      const runIndex = (idx) => {
        if (idx >= tests.length) {
          this.testsRunning = false;
          const passed = collected.filter((r) => r.passed).length;
          const totalMs = collected.reduce((acc, r) => acc + r.durationMs, 0).toFixed(2);
          progressLabel.textContent = `Concluído: ${passed}/${tests.length} aprovados em ${totalMs} ms.`;

          const banner = document.createElement('div');
          banner.style.cssText = `padding:24px 28px;border-left:4px solid ${passed === tests.length ? '#16A34A' : '#EF4444'};background:rgba(255,255,255,0.04);margin-top:10px;min-height:110px;`;
          banner.innerHTML = `
            <strong class="summary-typing-title" style="display:block;font-family:var(--font-display);font-size:1.3rem;color:${passed === tests.length ? '#4ADE80' : '#FCA5A5'};"></strong>
            <p class="summary-typing-body" style="font-size:0.88rem;color:#CBD5E1;margin-top:8px;"></p>
          `;
          summaryEl.appendChild(banner);
          banner.scrollIntoView({ behavior: 'smooth', block: 'center' });

          const titleEl = banner.querySelector('.summary-typing-title');
          const bodyEl = banner.querySelector('.summary-typing-body');
          const titleTxt = `RESULTADO GERAL: ${passed} DE ${tests.length} TESTES OBRIGATÓRIOS APROVADOS (${totalMs} ms)`;
          const bodyTxt = 'Todos os 6 cenários da Seção 7 foram executados ao vivo em instâncias isoladas, preservando 100% intactos os dados da área administrativa.';

          this.testAnimTimers.push(setTimeout(() => {
            drawCardWithCursors(banner, '#16A34A', 'PASS-01', '#3B82F6', 'BUILD-02', 480, () => {
              this._typeWithTestCursor(titleEl, titleTxt, '#16A34A', 'FINAL-03', 3, 18, () => {
                this._typeWithTestCursor(bodyEl, bodyTxt, '#3B82F6', 'AUDIT-04', 4, 16, null);
              });
            });
          }, 180));
          return;
        }

        const test = tests[idx];
        const cA = palette[idx % palette.length];
        const cB = palette[(idx + 2) % palette.length];
        progressLabel.textContent = `Executando ${test.code}: ${test.title}...`;

        const row = document.createElement('div');
        row.style.cssText = 'padding:18px 22px;border-left:2px solid rgba(239,68,68,0.65);background:rgba(255,255,255,0.03);display:flex;flex-direction:column;gap:8px;min-height:92px;';
        row.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
            <strong class="test-typing-title" style="font-family:var(--font-mono);font-size:0.9rem;color:#FFFFFF;"></strong>
            <span class="test-status-pill" style="font-family:var(--font-mono);font-size:0.74rem;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,0.08);color:#CBD5E1;">EXECUTANDO...</span>
          </div>
          <div class="test-detail" style="font-size:0.85rem;color:#94A3B8;min-height:1.4em;"></div>
          <div class="test-metrics" style="font-family:var(--font-mono);font-size:0.74rem;color:#60A5FA;"></div>
        `;
        listEl.appendChild(row);
        row.scrollIntoView({ behavior: 'smooth', block: 'center' });

        const titleTarget = row.querySelector('.test-typing-title');
        const detailTarget = row.querySelector('.test-detail');
        const metricsTarget = row.querySelector('.test-metrics');
        const pill = row.querySelector('.test-status-pill');
        const fullTitle = `${test.code} — ${test.title}`;

        // Aguarda um breve instante do scroll e inicia: 2 cursores desenham o cartão Figma -> cursor digita título -> executa teste real -> cursor digita resultado!
        this.testAnimTimers.push(setTimeout(() => {
          drawCardWithCursors(row, cA, `BOX-0${idx + 1}`, cB, `GRID-0${idx + 1}`, 420, () => {
            this._typeWithTestCursor(titleTarget, fullTitle, cA, `TEST-0${idx + 1}`, 3, 18, () => {
              const t0 = performance.now();
              let result;
              try {
                const r = test.run();
                result = { passed: !!r.passed, summary: r.summary, metrics: r.metrics || {}, durationMs: +(performance.now() - t0).toFixed(2) };
              } catch (err) {
                result = { passed: false, summary: 'FALHA: ' + err.message, metrics: {}, durationMs: +(performance.now() - t0).toFixed(2) };
              }
              collected.push(result);

              row.style.borderLeftColor = result.passed ? '#16A34A' : '#EF4444';
              pill.style.background = result.passed ? 'rgba(22,163,74,0.2)' : 'rgba(239,68,68,0.22)';
              pill.style.color = result.passed ? '#4ADE80' : '#FCA5A5';
              pill.textContent = `${result.passed ? 'APROVADO' : 'REPROVADO'} · ${result.durationMs} ms`;
              progressBar.style.width = `${Math.round(((idx + 1) / tests.length) * 100)}%`;

              this._typeWithTestCursor(detailTarget, result.summary, cB, `SPEC-0${idx + 1}`, 5, 14, () => {
                metricsTarget.textContent = `Métricas: ${JSON.stringify(result.metrics)}`;
                this.testAnimTimers.push(setTimeout(() => runIndex(idx + 1), 260));
              });
            });
          });
        }, 160));
      };

      runIndex(0);
    }

    _clearSpotlightTimers() {
      if (this.spotlightTimers) {
        this.spotlightTimers.forEach((id) => { clearTimeout(id); clearInterval(id); cancelAnimationFrame(id); });
      }
      this.spotlightTimers = [];
    }

    isSpotlightOpen() {
      const overlay = document.getElementById('node-spotlight-overlay');
      return !!(overlay && overlay.classList.contains('active'));
    }

    _closeNodeSpotlight(opts = {}) {
      this._clearSpotlightTimers();
      const overlay = document.getElementById('node-spotlight-overlay');
      const cursorsRoot = document.getElementById('spotlight-cursors-root');
      const wasActive = !!(overlay && overlay.classList.contains('active'));
      this.activeSpotlightMeta = null;
      if (overlay) overlay.classList.remove('active');
      if (cursorsRoot) cursorsRoot.innerHTML = '';
      if (this.root) {
        this.root.classList.remove('camera-zoomed');
      }
      document.body.style.overflow = '';

      if (wasActive && this._spotlightHistoryPushed) {
        this._spotlightHistoryPushed = false;
        if (!opts.fromPopstate && !opts.fromDeactivate) {
          try { history.back(); } catch (e) {}
        }
      }
    }

    _spawnSpotlightCursor(root, color, tag, startX, startY) {
      const cur = document.createElement('div');
      cur.className = 'spotlight-cursor';
      cur.style.opacity = '0';
      cur.style.transform = `translate3d(${startX}px, ${startY}px, 0)`;
      cur.innerHTML = `
        <svg width="17" height="19" viewBox="0 0 18 20" fill="none">
          <path d="M1.5 1.5L16 10.2L9.4 11.4L6.8 18L1.5 1.5Z" fill="${color}" stroke="#05070B" stroke-width="1.3" stroke-linejoin="round"/>
        </svg>
        <div class="swarm-agent-tag" style="background:${color};">${tag}</div>
      `;
      root.appendChild(cur);
      return cur;
    }

    _createSpotlightFigmaBox(root, rect) {
      const box = document.createElement('div');
      box.className = 'spotlight-figma-box';
      box.style.left = rect.left + 'px';
      box.style.top = rect.top + 'px';
      box.style.width = '14px';
      box.style.height = '14px';
      box.innerHTML = `
        <span class="figma-handle tl"></span>
        <span class="figma-handle tr"></span>
        <span class="figma-handle bl"></span>
        <span class="figma-handle br"></span>
        <span class="figma-size-badge">${Math.round(rect.width)} × ${Math.round(rect.height)}</span>
      `;
      root.appendChild(box);
      return box;
    }

    _openNodeSpotlight(config, sourceEl = null) {
      const overlay = document.getElementById('node-spotlight-overlay');
      const stage = document.getElementById('node-spotlight-stage');
      const cursorsRoot = document.getElementById('spotlight-cursors-root');
      if (!overlay || !stage || !cursorsRoot) return;

      this._clearSpotlightTimers();
      cursorsRoot.innerHTML = '';

      // 1. Calcula o ponto exato do nó clicado para o zoom de câmera real sobre a árvore!
      if (this.root) {
        let ox = window.innerWidth * 0.5;
        let oy = window.innerHeight * 0.5;
        if (sourceEl && typeof sourceEl.getBoundingClientRect === 'function') {
          const sr = sourceEl.getBoundingClientRect();
          if (sr.width > 0 || sr.height > 0) {
            ox = sr.left + sr.width / 2;
            oy = sr.top + sr.height / 2;
          }
        }
        const rootRect = this.root.getBoundingClientRect();
        const relX = ox - rootRect.left;
        const relY = oy - rootRect.top;
        this.root.style.transformOrigin = `${relX.toFixed(1)}px ${relY.toFixed(1)}px`;
        // Força reflow para iniciar o zoom lento cinematográfico
        void this.root.offsetWidth;
        this.root.classList.add('camera-zoomed');
      }

      document.body.style.overflow = 'hidden';
      overlay.scrollTop = 0;
      this.activeSpotlightMeta = config.meta || null;

      if (!this._spotlightHistoryPushed) {
        try {
          history.pushState(
            { env: 'engineering', overlay: 'spotlight', scrollY: window.scrollY || 0 },
            '',
            '#engineering'
          );
          this._spotlightHistoryPushed = true;
        } catch (e) {}
      }

      stage.innerHTML = `
        <div class="spotlight-orb-wrap" id="sp-orb-wrap">
          <div class="spotlight-orb" id="sp-orb" style="--orb-color:${config.color};">
            <span style="font-family:var(--font-mono);font-size:0.78rem;letter-spacing:0.14em;color:#FCA5A5;margin-bottom:8px;" id="sp-orb-top"></span>
            <strong style="font-family:var(--font-display);font-size:clamp(1.6rem,2.6vw,2.2rem);color:#FFFFFF;line-height:1.1;" id="sp-orb-main"></strong>
            <span style="font-family:var(--font-sans);font-size:0.95rem;color:#CBD5E1;margin-top:8px;" id="sp-orb-sub"></span>
            <span style="margin-top:14px;padding:5px 14px;border-radius:999px;background:rgba(255,255,255,0.08);font-family:var(--font-mono);font-size:0.72rem;color:#93C5FD;" id="sp-orb-badge"></span>
          </div>
          <span style="font-family:var(--font-mono);font-size:0.72rem;letter-spacing:0.12em;color:#94A3B8;text-transform:uppercase;" id="sp-struct-label"></span>
        </div>

        <div class="spotlight-detail-col">
          <div style="font-family:var(--font-mono);font-size:0.74rem;letter-spacing:0.2em;text-transform:uppercase;color:#EF4444;min-height:1.2em;" id="sp-kicker"></div>
          <h2 style="font-family:var(--font-display);font-size:clamp(1.9rem,3.4vw,2.9rem);line-height:1.05;color:#FFFFFF;min-height:1.2em;" id="sp-title"></h2>
          <div class="spotlight-typing-card" id="sp-block-1"></div>
          <div class="spotlight-typing-card" id="sp-block-2"></div>
          <div class="spotlight-typing-card" id="sp-block-3"></div>
        </div>
      `;

      // Fade-in lento e cinematográfico do overlay sincronizado ao zoom da câmera
      requestAnimationFrame(() => {
        overlay.classList.add('active');
        const orbWrap = document.getElementById('sp-orb-wrap');
        if (orbWrap) {
          const tLand = setTimeout(() => orbWrap.classList.add('landed'), 120);
          this.spotlightTimers.push(tLand);
        }
      });

      // Helper: arrasta caixa azul Figma sobre um bloco e depois digita letra por letra com cursor preso ao caret exato!
      const buildSpotlightCard = ({ elId, fullText, drawBox, primaryColor, primaryTag, helperColor, helperTag, delayMs, charDelayMs = 26 }) => {
        const tStart = setTimeout(() => {
          const el = document.getElementById(elId);
          if (!el || !overlay.classList.contains('active')) return;
          el.classList.add('sp-visible');

          // Mede o tamanho final real do bloco (preservando altura exata antes de digitar)
          el.textContent = fullText;
          const finalRect = el.getBoundingClientRect();
          if (drawBox) {
            el.style.minHeight = Math.max(66, Math.round(finalRect.height)) + 'px';
          }
          el.textContent = '';

          const mainCur = this._spawnSpotlightCursor(cursorsRoot, primaryColor, primaryTag, finalRect.left, finalRect.top);
          const helpCur = helperColor ? this._spawnSpotlightCursor(cursorsRoot, helperColor, helperTag, finalRect.right - 24, finalRect.top) : null;

          const startTyping = () => {
            if (!overlay.classList.contains('active')) return;
            const textNode = document.createTextNode('');
            const caret = document.createElement('span');
            caret.style.cssText = 'display:inline-block;width:2px;height:1em;background:#EF4444;vertical-align:text-bottom;margin-left:1px;';
            el.innerHTML = '';
            el.appendChild(textNode);
            el.appendChild(caret);

            mainCur.style.opacity = '1';
            if (helpCur) helpCur.style.opacity = '0.9';

            let pos = 0;
            const step = fullText.length > 130 ? 2 : 1;

            const iv = setInterval(() => {
              if (!overlay.classList.contains('active')) {
                clearInterval(iv);
                return;
              }
              pos += step;
              if (pos >= fullText.length) {
                clearInterval(iv);
                el.textContent = fullText;
                mainCur.style.opacity = '0';
                if (helpCur) helpCur.style.opacity = '0';
                const rm = setTimeout(() => {
                  mainCur.remove();
                  if (helpCur) helpCur.remove();
                }, 420);
                this.spotlightTimers.push(rm);
                return;
              }
              textNode.nodeValue = fullText.slice(0, pos);
              // Cursor principal acompanha o PIXEL EXATO do caret da última letra digitada!
              const cr = caret.getBoundingClientRect();
              mainCur.style.transform = `translate3d(${cr.left + 2}px, ${cr.top + 6}px, 0)`;

              if (helpCur) {
                const liveR = el.getBoundingClientRect();
                const prog = pos / fullText.length;
                helpCur.style.transform = `translate3d(${liveR.right - 14}px, ${liveR.top + 8 + (liveR.height - 16) * prog}px, 0)`;
              }
            }, charDelayMs);
            this.spotlightTimers.push(iv);
          };

          if (drawBox) {
            // Fase 1: 2 cursores arrastam e desenham o retângulo com caixa azul Figma + dimensões
            const figBox = this._createSpotlightFigmaBox(cursorsRoot, finalRect);
            mainCur.style.opacity = '1';
            if (helpCur) helpCur.style.opacity = '1';
            const dragMs = 660;
            const t0 = performance.now();

            const stepDrag = (now) => {
              if (!overlay.classList.contains('active')) { figBox.remove(); return; }
              const p = Math.min(1, (now - t0) / dragMs);
              const ease = 1 - Math.pow(1 - p, 3);
              const curW = Math.max(18, finalRect.width * ease);
              const curH = Math.max(18, finalRect.height * ease);
              figBox.style.width = curW + 'px';
              figBox.style.height = curH + 'px';
              const badge = figBox.querySelector('.figma-size-badge');
              if (badge) badge.textContent = `${Math.round(curW)} × ${Math.round(curH)}`;

              mainCur.style.transform = `translate3d(${finalRect.left + curW}px, ${finalRect.top + curH}px, 0)`;
              if (helpCur) helpCur.style.transform = `translate3d(${finalRect.left + curW * 0.85}px, ${finalRect.top + 6}px, 0)`;

              if (p < 1) {
                const raf = requestAnimationFrame(stepDrag);
                this.spotlightTimers.push(raf);
              } else {
                figBox.style.opacity = '0';
                const rmBox = setTimeout(() => figBox.remove(), 320);
                this.spotlightTimers.push(rmBox);
                startTyping();
              }
            };
            const raf0 = requestAnimationFrame(stepDrag);
            this.spotlightTimers.push(raf0);
          } else {
            startTyping();
          }
        }, delayMs);
        this.spotlightTimers.push(tStart);
      };

      // Aguarda o zoom da câmera pousar (~820ms) para que todas as coordenadas estejam 100% precisas
      // 1. Caixa Figma envolvendo o Orb + digitação interna do Orb
      const tOrb = setTimeout(() => {
        const orbEl = document.getElementById('sp-orb');
        if (!orbEl || !overlay.classList.contains('active')) return;
        const r = orbEl.getBoundingClientRect();
        const box = this._createSpotlightFigmaBox(cursorsRoot, r);
        const c1 = this._spawnSpotlightCursor(cursorsRoot, '#EF4444', 'ORB-01', r.left, r.top);
        const c2 = this._spawnSpotlightCursor(cursorsRoot, '#3B82F6', 'GRID-02', r.right, r.top);
        c1.style.opacity = '1';
        c2.style.opacity = '1';
        const t0 = performance.now();
        const animOrb = (now) => {
          if (!overlay.classList.contains('active')) { box.remove(); return; }
          const p = Math.min(1, (now - t0) / 720);
          const ease = 1 - Math.pow(1 - p, 3);
          const cw = Math.max(24, r.width * ease);
          const ch = Math.max(24, r.height * ease);
          box.style.width = cw + 'px';
          box.style.height = ch + 'px';
          const badge = box.querySelector('.figma-size-badge');
          if (badge) badge.textContent = `${Math.round(cw)} × ${Math.round(ch)}`;
          c1.style.transform = `translate3d(${r.left + cw}px, ${r.top + ch}px, 0)`;
          c2.style.transform = `translate3d(${r.left + cw * 0.25}px, ${r.top + ch * 0.85}px, 0)`;
          if (p < 1) {
            this.spotlightTimers.push(requestAnimationFrame(animOrb));
          } else {
            box.style.opacity = '0';
            c1.style.opacity = '0';
            c2.style.opacity = '0';
            this.spotlightTimers.push(setTimeout(() => { box.remove(); c1.remove(); c2.remove(); }, 350));
          }
        };
        this.spotlightTimers.push(requestAnimationFrame(animOrb));
      }, 760);
      this.spotlightTimers.push(tOrb);

      // Digitação dos textos dentro do Orb
      buildSpotlightCard({ elId: 'sp-orb-top', fullText: config.orbTop, drawBox: false, primaryColor: '#F59E0B', primaryTag: 'META-03', delayMs: 880, charDelayMs: 28 });
      buildSpotlightCard({ elId: 'sp-orb-main', fullText: config.orbMain, drawBox: false, primaryColor: '#EF4444', primaryTag: 'NODE-04', delayMs: 1020, charDelayMs: 36 });
      buildSpotlightCard({ elId: 'sp-orb-sub', fullText: config.orbSub, drawBox: false, primaryColor: '#3B82F6', primaryTag: 'NAME-05', delayMs: 1180, charDelayMs: 30 });
      buildSpotlightCard({ elId: 'sp-orb-badge', fullText: config.orbBadge, drawBox: false, primaryColor: '#10B981', primaryTag: 'STAT-06', delayMs: 1340, charDelayMs: 24 });
      buildSpotlightCard({ elId: 'sp-struct-label', fullText: config.structureLabel, drawBox: false, primaryColor: '#8B5CF6', primaryTag: 'TYPE-07', delayMs: 1460, charDelayMs: 22 });

      // Digitação do título principal + arrasto e digitação dos 3 cartões de análise
      buildSpotlightCard({ elId: 'sp-kicker', fullText: config.kicker, drawBox: false, primaryColor: '#EF4444', primaryTag: 'HEAD-08', delayMs: 840, charDelayMs: 22 });
      buildSpotlightCard({ elId: 'sp-title', fullText: config.title, drawBox: true, primaryColor: '#3B82F6', primaryTag: 'TITLE-09', helperColor: '#EC4899', helperTag: 'ALIGN-10', delayMs: 960, charDelayMs: 32 });
      buildSpotlightCard({ elId: 'sp-block-1', fullText: config.blocks[0], drawBox: true, primaryColor: '#F59E0B', primaryTag: 'RISK-11', helperColor: '#06B6D4', helperTag: 'BOX-12', delayMs: 1420, charDelayMs: 22 });
      buildSpotlightCard({ elId: 'sp-block-2', fullText: config.blocks[1], drawBox: true, primaryColor: '#EC4899', primaryTag: 'LINK-13', helperColor: '#8B5CF6', helperTag: 'EDGE-14', delayMs: 2050, charDelayMs: 22 });
      buildSpotlightCard({ elId: 'sp-block-3', fullText: config.blocks[2], drawBox: true, primaryColor: '#10B981', primaryTag: 'RULE-15', helperColor: '#EF4444', helperTag: 'SPEC-16', delayMs: 2680, charDelayMs: 22 });
    }

    _findAVLNodeInfo(snapshot, targetId, parent = null) {
      if (!snapshot) return null;
      if (snapshot.id === targetId) return { node: snapshot, parent };
      return this._findAVLNodeInfo(snapshot.left, targetId, snapshot) ||
             this._findAVLNodeInfo(snapshot.right, targetId, snapshot);
    }

    _bindAVLClicks() {
      const target = document.getElementById('eng-avl-viz');
      if (!target) return;
      target.querySelectorAll('[data-inspect-avl]').forEach((nodeEl) => {
        nodeEl.addEventListener('click', () => {
          const id = parseInt(nodeEl.getAttribute('data-inspect-avl'), 10);
          this.selectedAvlId = id;
          const useDemo = this.demoIdx >= 0;
          const tree = useDemo ? this.demoAVL : this.engine.chronologicalTree;
          const info = this._findAVLNodeInfo(tree.toSnapshot(), id);
          const p = useDemo
            ? this.demoSteps.find((s) => s.id === id)
            : this.engine.patientsById.get(id);

          const logEl = document.getElementById('eng-avl-step-log');
          if (p && logEl) {
            const rInfo = global.GARRID_RISK_LEVELS[p.risk];
            logEl.innerHTML = `
              <strong style="color:#EF4444;">Nó AVL Selecionado (#${p.id}):</strong>
              <strong>${esc(p.name)}</strong> · Chegada às <strong>${p.arrivalTime}</strong> · Risco ${p.risk} (${rInfo.label}) · Situação: ${p.status}.
            `;
          }
          if (p && info) {
            const n = info.node;
            const rInfo = global.GARRID_RISK_LEVELS[p.risk];
            // Dispara o zoom diretamente a partir da posição exata do nó clicado ANTES de re-renderizar o SVG
            this._openNodeSpotlight({
              color: rInfo.color,
              meta: { type: 'avl', id: p.id },
              orbTop: `NÓ AVL · CHEGADA ${p.arrivalTime}`,
              orbMain: `#${p.id}`,
              orbSub: p.name,
              orbBadge: `h=${n.height} · FB=${n.bf >= 0 ? '+' + n.bf : n.bf}`,
              structureLabel: 'ÁRVORE AVL CRONOLÓGICA · CHAVE (arrivalMinutes, id)',
              kicker: 'INSPEÇÃO AMPLIADA DE NÓ · AVLTREE',
              title: `${p.name} (#${p.id})`,
              blocks: [
                `IDENTIFICAÇÃO CLÍNICA: Paciente #${p.id} cadastrado com chegada às ${p.arrivalTime} (${p.arrivalMinutes} min), Risco ${p.risk} (${rInfo.label}) e situação atual "${p.status}".`,
                `RELACIONAMENTOS NA ÁRVORE: Pai = ${info.parent ? '#' + info.parent.id + ' (' + info.parent.arrivalTime + ')' : 'Raiz da árvore'} | Filho esquerdo = ${n.left ? '#' + n.left.id + ' (' + n.left.arrivalTime + ')' : 'null'} | Filho direito = ${n.right ? '#' + n.right.id + ' (' + n.right.arrivalTime + ')' : 'null'}.`,
                `GARANTIA AVL: Altura da subárvore h = ${n.height} e Fator de Balanceamento FB = ${n.bf} (estritamente dentro de {-1, 0, +1}), assegurando busca, inserção e remoção em O(log n) mesmo sob entradas ordenadas.`
              ]
            }, nodeEl);
          }
        });
      });
    }

    _bindHeapClicks() {
      this.root.querySelectorAll('[data-inspect-pheap]').forEach((el) => {
        el.addEventListener('click', () => {
          const idx = parseInt(el.getAttribute('data-inspect-pheap'), 10);
          const arr = this.engine.waitingQueue.toRawArray();
          const item = arr[idx];
          if (!item) return;

          // Localiza o nó SVG real correspondente para ancorar o zoom da câmera mesmo se o clique foi no chip do vetor!
          const svgNode = this.root.querySelector(`#eng-patient-heap-viz g[data-inspect-pheap="${idx}"]`) || el;
          const rInfo = global.GARRID_RISK_LEVELS[item.risk];
          const pIdx = idx > 0 ? Math.floor((idx - 1) / 2) : null;
          const lIdx = 2 * idx + 1 < arr.length ? 2 * idx + 1 : null;
          const rIdx = 2 * idx + 2 < arr.length ? 2 * idx + 2 : null;

          this._openNodeSpotlight({
            color: idx === 0 ? '#EF4444' : rInfo.color,
            meta: { type: 'pheap', id: item.id },
            orbTop: `HEAP[${idx}]${idx === 0 ? ' · TOPO PRIORITÁRIO' : ''}`,
            orbMain: `Risco ${item.risk}`,
            orbSub: `#${item.id} · ${item.name}`,
            orbBadge: `Chegada ${item.arrivalTime}`,
            structureLabel: 'PATIENTMINHEAP · FILA PRIORITÁRIA INDEXADA',
            kicker: 'INSPEÇÃO AMPLIADA · PATIENTMINHEAP',
            title: `${item.name} (#${item.id})`,
            blocks: [
              `PRIORIDADE CLÍNICA: Risco ${item.risk} (${rInfo.label}) · Chegada às ${item.arrivalTime} · ID #${item.id}. Posição atual no vetor binário: heap[${idx}] (rastreada em O(1) via CustomHashTable interna).`,
              `VÍNCULOS NO HEAP BINÁRIO: Pai = ${pIdx !== null ? '[' + pIdx + '] #' + arr[pIdx].id + ' (R' + arr[pIdx].risk + ')' : 'Raiz — próximo paciente a ser chamado!'} | Filho esquerdo = ${lIdx !== null ? '[' + lIdx + '] #' + arr[lIdx].id : 'vazio'} | Filho direito = ${rIdx !== null ? '[' + rIdx + '] #' + arr[rIdx].id : 'vazio'}.`,
              `REGRA DE COMPARAÇÃO: 1º Menor nível de risco -> 2º Menor horário de chegada -> 3º Menor ID. Reclassificação ou cancelamento reorganizam este nó via _siftUp/_siftDown em O(log n) sem duplicações.`
            ]
          }, svgNode);
        });
      });

      this.root.querySelectorAll('[data-inspect-dheap]').forEach((el) => {
        el.addEventListener('click', () => {
          const idx = parseInt(el.getAttribute('data-inspect-dheap'), 10);
          const arr = this.engine.availableDoctors.toRawArray();
          const doc = arr[idx];
          if (!doc) return;

          const svgNode = this.root.querySelector(`#eng-doctor-heap-viz g[data-inspect-dheap="${idx}"]`) || el;
          const pIdx = idx > 0 ? Math.floor((idx - 1) / 2) : null;
          const lIdx = 2 * idx + 1 < arr.length ? 2 * idx + 1 : null;
          const rIdx = 2 * idx + 2 < arr.length ? 2 * idx + 2 : null;
          const ordText = doc.lastAssignedOrder === -1
            ? 'Nunca recebeu paciente (sentinela -1 = prioridade máxima no empate)'
            : `Ordem de última atribuição #${doc.lastAssignedOrder}${doc.lastAssignedTime ? ' às ' + doc.lastAssignedTime : ''}`;

          this._openNodeSpotlight({
            color: idx === 0 ? '#EF4444' : '#3B82F6',
            meta: { type: 'dheap', id: doc.id },
            orbTop: `ESCALA HEAP[${idx}]${idx === 0 ? ' · PRÓXIMO MÉDICO' : ''}`,
            orbMain: `${doc.completedCount} concl.`,
            orbSub: doc.name,
            orbBadge: `M#${doc.id} · ${doc.status}`,
            structureLabel: 'DOCTORMINHEAP · ESCALA EQUILIBRADA DE MÉDICOS',
            kicker: 'INSPEÇÃO AMPLIADA · DOCTORMINHEAP',
            title: `${doc.name} (M#${doc.id})`,
            blocks: [
              `PERFIL OPERACIONAL: ${doc.license} · Situação: ${doc.status} · Consultas efetivamente concluídas: ${doc.completedCount} · ${ordText}.`,
              `VÍNCULOS NO HEAP MÉDICO: Pai = ${pIdx !== null ? '[' + pIdx + '] M#' + arr[pIdx].id : 'Raiz — médico selecionado automaticamente na próxima chamada!'} | Filho esquerdo = ${lIdx !== null ? '[' + lIdx + '] M#' + arr[lIdx].id : 'vazio'} | Filho direito = ${rIdx !== null ? '[' + rIdx + '] M#' + arr[rIdx].id : 'vazio'}.`,
              `REGRA DE EQUILÍBRIO: Apenas médicos Disponíveis permanecem neste Min-Heap. A contagem só sobe em completeAttendance(); cancelamentos e desfazimentos nunca inflam a carga do profissional.`
            ]
          }, svgNode);
        });
      });
    }

    _bindHashChipClicks() {
      this.root.querySelectorAll('[data-quick-hash]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const val = btn.getAttribute('data-quick-hash');
          const inp = document.getElementById('eng-hash-probe-input');
          if (inp) inp.value = val;
          this._runHashProbe(val);
        });
      });
    }

    _bindEvents() {
      const playBtn = document.getElementById('demo-avl-play');
      const pauseBtn = document.getElementById('demo-avl-pause');
      const stepBtn = document.getElementById('demo-avl-step');
      const resetBtn = document.getElementById('demo-avl-reset');
      const speedBtn = document.getElementById('demo-avl-speed');

      if (playBtn) playBtn.addEventListener('click', () => this._playAVLDemo());
      if (pauseBtn) pauseBtn.addEventListener('click', () => this._pauseAVLDemo());
      if (stepBtn) stepBtn.addEventListener('click', () => { this._pauseAVLDemo(); this._stepAVLDemo(); });
      if (resetBtn) resetBtn.addEventListener('click', () => {
        this._pauseAVLDemo();
        this._initIsolatedAVLDemo();
        this.selectedAvlId = null;
        this._renderDemoAVLPanel();
      });
      if (speedBtn) speedBtn.addEventListener('click', () => {
        this.demoSpeedMs = this.demoSpeedMs === 1650 ? 850 : 1650;
        speedBtn.textContent = this.demoSpeedMs === 1650 ? 'Velocidade: 1x' : 'Velocidade: 2x';
      });

      const probeForm = document.getElementById('eng-hash-probe-form');
      if (probeForm) {
        probeForm.addEventListener('submit', (e) => {
          e.preventDefault();
          const val = document.getElementById('eng-hash-probe-input').value;
          this._runHashProbe(val);
        });
      }

      this._bindAVLClicks();
      this._bindHeapClicks();
      this._bindHashChipClicks();

      const runTestsBtn = document.getElementById('btn-run-all-tests');
      if (runTestsBtn) runTestsBtn.addEventListener('click', () => this._runAnimatedTestSuite());

      const topReplay = document.getElementById('eng-top-replay');
      const topSpeed = document.getElementById('eng-top-speed');
      const topSkip = document.getElementById('eng-top-skip');

      if (topReplay) topReplay.addEventListener('click', () => { if (this.swarm) this.swarm.replayAll(); });
      if (topSkip) topSkip.addEventListener('click', () => { if (this.swarm) this.swarm.skipAll(); });
      if (topSpeed) {
        topSpeed.addEventListener('click', () => {
          if (this.swarm) {
            this.swarm.toggleSpeed();
            topSpeed.textContent = `Velocidade Swarm: ${this.swarm.speed}x`;
          }
        });
      }

      const spClose = document.getElementById('spotlight-close-btn');
      const spOverlay = document.getElementById('node-spotlight-overlay');
      if (spClose && !spClose._bound) {
        spClose._bound = true;
        spClose.addEventListener('click', () => this._closeNodeSpotlight());
      }
      if (spOverlay && !spOverlay._bound) {
        spOverlay._bound = true;
        spOverlay.addEventListener('click', (e) => {
          if (e.target === spOverlay) this._closeNodeSpotlight();
        });
        window.addEventListener('keydown', (e) => {
          if (e.key === 'Escape' && spOverlay.classList.contains('active')) {
            this._closeNodeSpotlight();
          }
        });
      }
    }
  }

  global.GarridEngineering = EngineeringController;
})(typeof window !== 'undefined' ? window : globalThis);
