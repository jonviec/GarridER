/**
 * ============================================================================
 * GARRIDER — EMERGENCY ROOM (SIGAE WEB)
 * Módulo: Ambiente Administrativo e Operacional (Design Refinado Estilo Apple HIG)
 * - Transição Crossfade + Indicador Deslizante nas abas (Segmented Control)
 * - Scroll Reveal suave em quadros, títulos e listas ao rolar
 * - Conectado 100% em tempo real ao SIGAEEngine (CustomHashTable, AVLTree, Min-Heaps)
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

  function statusClass(status) {
    if (status === 'Aguardando') return 'status-aguardando';
    if (status === 'Em atendimento') return 'status-atendimento';
    if (status === 'Concluído') return 'status-concluido';
    if (status === 'Cancelado') return 'status-cancelado';
    if (status === 'Disponível') return 'status-disponivel';
    return 'status-indisponivel';
  }

  function formatLastAssigned(doc) {
    if (doc.lastAssignedOrder === -1) {
      return 'Nunca recebeu paciente (prioridade máxima no desempate)';
    }
    const timePart = doc.lastAssignedTime ? ` às ${doc.lastAssignedTime}` : '';
    return `Ordem de atribuição #${doc.lastAssignedOrder}${timePart}`;
  }

  /**
   * Dropdown customizado estilo Apple / macOS (elimina <select> nativo quadrado do Windows)
   */
  function renderAppleSelect({ id, action, targetId = '', currentLabel, options }) {
    return `
      <div class="apple-select" data-apple-select="${id}">
        <button type="button" class="apple-select-btn" data-apple-select-toggle="${id}">
          <span>${esc(currentLabel)}</span>
          <span class="chev" aria-hidden="true">▾</span>
        </button>
        <div class="apple-select-menu" role="listbox">
          ${options.map((opt) => `
            <button type="button" class="apple-select-opt ${opt.active ? 'active' : ''}"
              data-apple-action="${action}"
              data-apple-target="${esc(targetId)}"
              data-apple-value="${esc(opt.value)}">
              ${opt.color ? `<span style="width:8px;height:8px;border-radius:50%;background:${opt.color};display:inline-block;flex-shrink:0;"></span>` : ''}
              <span>${esc(opt.label)}</span>
            </button>
          `).join('')}
        </div>
      </div>
    `;
  }

  /* ==========================================================================
   * FUNDO ATMOSFÉRICO SUTIL (ONDAS E PARTÍCULAS EM AZUL CLÍNICO SOBRE #F5F5F7)
   * ========================================================================== */
  class AdminBackdrop {
    constructor(canvasId) {
      this.canvasId = canvasId;
      this.canvas = null;
      this.ctx = null;
      this.active = false;
      this.rafId = null;
      this.time = 0;
    }

    init() {
      this.canvas = document.getElementById(this.canvasId);
      if (!this.canvas) return;
      this.ctx = this.canvas.getContext('2d');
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
      this.time += 0.008;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const ctx = this.ctx;
      ctx.clearRect(0, 0, w, h);

      const glow = ctx.createRadialGradient(w * 0.84, h * 0.12, 0, w * 0.84, h * 0.12, w * 0.44);
      glow.addColorStop(0, 'rgba(0, 113, 227, 0.065)');
      glow.addColorStop(1, 'rgba(245, 245, 247, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      for (let row = 0; row < 5; row++) {
        const baseY = h * (0.2 + row * 0.17);
        for (let col = 0; col < 30; col++) {
          const x = (col / 29) * w;
          const wave = Math.sin(col * 0.25 + this.time * 0.9 + row * 0.8) * 14
                     + Math.cos(col * 0.14 - this.time * 0.6) * 8;
          const y = baseY + wave;
          const alpha = 0.06 + 0.04 * Math.sin(col * 0.35 + this.time + row);
          ctx.fillStyle = `rgba(0, 113, 227, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, 1.35, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      this.rafId = requestAnimationFrame(() => this._loop());
    }
  }

  /* ==========================================================================
   * CONTROLADOR DO AMBIENTE ADMINISTRATIVO (CROSSFADE + SCROLL REVEAL APPLE)
   * ========================================================================== */
  class AdminController {
    constructor(engine, uiHelpers) {
      this.engine = engine;
      this.toast = uiHelpers.toast;
      this.confirm = uiHelpers.confirm;
      this.activeTab = 'overview';
      this.filterStatus = 'ALL';
      this.filterRisk = 'ALL';
      this.selectedNewRisk = 3;
      this.selectedNewDocStatus = 'Disponível';
      this.doctorQuery = '';
      this.searchResult = null;
      this.backdrop = new AdminBackdrop('admin-bg-canvas');
      this.revealObserver = null;
      this.tabSwitchTimer = null;
      this.shellMounted = false;
    }

    init() {
      this.root = document.getElementById('admin-dynamic-root');
      if (!this.root) return;
      this.backdrop.init();

      this.engine.subscribe(() => {
        const sec = document.getElementById('env-admin');
        if (sec && !sec.classList.contains('hidden')) {
          this._updateShellMeta();
          this._renderTabContent({ animateEnter: false, instantInView: true });
        }
      });

      document.addEventListener('click', (e) => {
        if (!e.target.closest('.apple-select')) {
          this._closeAllAppleSelects();
        }
      });

      window.addEventListener('resize', () => {
        const sec = document.getElementById('env-admin');
        if (sec && !sec.classList.contains('hidden')) {
          this._positionTabSlider(false);
        }
      });

      this._mountShell();
      this._renderTabContent({ animateEnter: false, instantInView: true });
    }

    activate() {
      this.backdrop.start();
      if (!this.shellMounted) this._mountShell();
      this._updateShellMeta();

      // Cascata de entrada suave no topo da Administração (estilo Apple)
      const heroEls = this.root.querySelectorAll('.admin-hero-animate');
      heroEls.forEach((el) => el.classList.remove('in'));
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          heroEls.forEach((el) => el.classList.add('in'));
          this._positionTabSlider(false);
        });
      });

      this._renderTabContent({ animateEnter: true, instantInView: false });
    }

    deactivate() {
      this.backdrop.stop();
      clearTimeout(this.tabSwitchTimer);
      if (this.revealObserver) {
        this.revealObserver.disconnect();
        this.revealObserver = null;
      }
    }

    _getTabsMeta(stats) {
      return [
        { id: 'overview', label: 'Visão Geral' },
        { id: 'patients', label: `Pacientes (${stats.totalPatients})` },
        { id: 'doctors', label: `Equipe Médica (${stats.totalDoctors})` },
        { id: 'queue', label: `Fila Prioritária (${stats.waiting})` },
        { id: 'active', label: `Atendimentos (${stats.inCare})` },
        { id: 'history', label: 'Histórico & Consultas' }
      ];
    }

    _mountShell() {
      if (!this.root) return;
      const stats = this.engine.getStats();
      const inv = this.engine.verifyInvariants();
      const tabs = this._getTabsMeta(stats);

      this.root.innerHTML = `
        <div class="admin-hero-bar">
          <div>
            <div class="admin-hero-animate" data-delay="0" style="font-size:0.75rem;font-weight:600;letter-spacing:0.06em;text-transform:uppercase;color:#0071E3;margin-bottom:6px;">
              Central Clínica · SIGAE WEB
            </div>
            <h1 class="admin-hero-title admin-hero-animate" data-delay="1">Gestão de Emergência.</h1>
            <p class="admin-hero-animate" data-delay="2" style="font-size:0.94rem;color:#6E6E73;margin-top:6px;">
              Operação em tempo real sincronizada às quatro estruturas próprias ·
              <strong id="admin-inv-status" style="color:${inv.ok ? '#1D8A43' : '#D70015'};font-weight:600;">${inv.ok ? 'Integridade verificada (5/5 invariantes)' : 'Verificar invariantes'}</strong>
            </p>
          </div>
          <div class="admin-hero-controls admin-hero-animate" data-delay="2">
            <button class="btn-op" id="admin-quick-call">Chamar Próximo Paciente</button>
            <button class="btn-op btn-op-ghost" id="admin-restore-seed">Restaurar Cenário</button>
            <button class="btn-op btn-op-danger" id="admin-reset-empty">Zerar Dados</button>
          </div>
        </div>

        <nav class="admin-tabs admin-hero-animate" data-delay="3" id="admin-tabs-nav" aria-label="Áreas administrativas">
          <div class="admin-tab-slider" id="admin-tab-slider" aria-hidden="true"></div>
          ${tabs.map((t) => `
            <a href="#admin/${t.id}" class="admin-tab ${this.activeTab === t.id ? 'active' : ''}" data-admin-tab="${t.id}">
              ${t.label}
            </a>
          `).join('')}
        </nav>

        <div id="admin-tab-content"></div>
      `;

      this.shellMounted = true;
      this._bindShellEvents();
      this._positionTabSlider(false);

      const navEl = document.getElementById('admin-tabs-nav');
      if (navEl && typeof ResizeObserver !== 'undefined') {
        if (this._tabResizeObs) this._tabResizeObs.disconnect();
        this._tabResizeObs = new ResizeObserver(() => this._positionTabSlider(false));
        this._tabResizeObs.observe(navEl);
      }
    }

    _updateShellMeta() {
      if (!this.root || !this.shellMounted) return;
      const stats = this.engine.getStats();
      const inv = this.engine.verifyInvariants();
      const tabs = this._getTabsMeta(stats);

      const invEl = document.getElementById('admin-inv-status');
      if (invEl) {
        invEl.style.color = inv.ok ? '#1D8A43' : '#D70015';
        invEl.textContent = inv.ok ? 'Integridade verificada (5/5 invariantes)' : 'Verificar invariantes';
      }

      tabs.forEach((t) => {
        const btn = this.root.querySelector(`[data-admin-tab="${t.id}"]`);
        if (btn) {
          btn.textContent = t.label;
          btn.classList.toggle('active', this.activeTab === t.id);
        }
      });

      this._positionTabSlider(true);
    }

    _positionTabSlider(animated = true) {
      const nav = document.getElementById('admin-tabs-nav');
      const slider = document.getElementById('admin-tab-slider');
      if (!nav || !slider) return;
      const activeBtn = nav.querySelector('.admin-tab.active');
      if (!activeBtn) return;

      if (!animated) {
        slider.style.transition = 'none';
      } else {
        slider.style.transition = '';
      }

      // Suporte perfeito para 1 ou 2 linhas (tela dividida) usando X, Y, largura e altura exatos
      const x = activeBtn.offsetLeft;
      const y = activeBtn.offsetTop;
      const w = activeBtn.offsetWidth;
      const h = activeBtn.offsetHeight;
      slider.style.width = `${w}px`;
      slider.style.height = `${h}px`;
      slider.style.transform = `translate3d(${x}px, ${y}px, 0)`;

      if (!animated) {
        void slider.offsetWidth;
        slider.style.transition = '';
      }
    }

    switchTab(nextTab, opts = {}) {
      if (!nextTab || nextTab === this.activeTab) return;
      const pushHistory = opts.pushHistory !== false;
      this.activeTab = nextTab;
      this._updateShellMeta();

      if (pushHistory) {
        try {
          history.pushState(
            { env: 'admin', adminTab: nextTab, scrollY: 0 },
            '',
            '#admin/' + nextTab
          );
        } catch (e) {}
      }

      const stage = document.getElementById('admin-tab-content');
      if (!stage) return;

      clearTimeout(this.tabSwitchTimer);
      stage.classList.remove('tab-entering');

      if (document.body.classList.contains('reduced-motion')) {
        this._renderTabContent({ animateEnter: false, instantInView: true });
        return;
      }

      // Fade-out suave da aba atual antes de entrar a nova aba
      stage.classList.add('tab-exiting');
      this.tabSwitchTimer = setTimeout(() => {
        stage.classList.remove('tab-exiting');
        this._renderTabContent({ animateEnter: true, instantInView: false });
      }, 175);
    }

    _renderTabContent({ animateEnter = false, instantInView = false } = {}) {
      const stage = document.getElementById('admin-tab-content');
      if (!stage) return;
      const stats = this.engine.getStats();

      stage.innerHTML = this._renderActiveTab(stats);
      this._bindTabEvents();
      this._armScrollReveal(stage, instantInView);

      if (animateEnter && !document.body.classList.contains('reduced-motion')) {
        stage.classList.remove('tab-entering');
        void stage.offsetWidth;
        stage.classList.add('tab-entering');
      }
    }

    _armScrollReveal(stage, instantInView = false) {
      if (this.revealObserver) {
        this.revealObserver.disconnect();
        this.revealObserver = null;
      }

      // Marca automaticamente todos os quadros, títulos e itens de lista para subirem suavemente
      const surfaces = stage.querySelectorAll('.admin-surface');
      surfaces.forEach((s) => s.classList.add('admin-reveal'));

      stage.querySelectorAll('.admin-surface h2, .admin-surface h3, .admin-surface > div:first-child > span, .admin-surface > span:first-child').forEach((el) => {
        el.classList.add('admin-text-rise');
      });

      const kpis = stage.querySelectorAll('.admin-kpi-card');
      kpis.forEach((k, idx) => {
        k.classList.add('admin-stagger-item');
        k.style.setProperty('--stagger-delay', `${Math.min(idx * 55, 320)}ms`);
      });

      const rows = stage.querySelectorAll('.clinical-row');
      rows.forEach((r, idx) => {
        r.classList.add('admin-stagger-item');
        r.style.setProperty('--stagger-delay', `${Math.min((idx % 10) * 42, 340)}ms`);
      });

      const targets = stage.querySelectorAll('.admin-reveal, .admin-stagger-item');
      const reduced = document.body.classList.contains('reduced-motion');

      if (reduced || !('IntersectionObserver' in window)) {
        targets.forEach((el) => el.classList.add('visible'));
        return;
      }

      const vh = window.innerHeight || 800;

      if (instantInView) {
        // Atualização de dados na mesma aba: elementos já visíveis permanecem firmes sem piscar; os de baixo mantêm reveal no scroll
        targets.forEach((el) => {
          const rect = el.getBoundingClientRect();
          if (rect.top < vh * 0.96) {
            el.style.transitionDelay = '0ms';
            el.classList.add('visible');
          }
        });
      }

      this.revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('visible');
              this.revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.06, rootMargin: '0px 0px -24px 0px' }
      );

      // Pequeno frame para garantir que o estado inicial opacity:0 seja pintado antes da subida suave
      requestAnimationFrame(() => {
        targets.forEach((el) => {
          if (!el.classList.contains('visible')) {
            this.revealObserver.observe(el);
          }
        });
      });
    }

    render() {
      if (!this.shellMounted) this._mountShell();
      this._updateShellMeta();
      this._renderTabContent({ animateEnter: false, instantInView: true });
    }

    _renderActiveTab(stats) {
      if (this.activeTab === 'overview') return this._renderOverview(stats);
      if (this.activeTab === 'patients') return this._renderPatients();
      if (this.activeTab === 'doctors') return this._renderDoctors();
      if (this.activeTab === 'queue') return this._renderQueue();
      if (this.activeTab === 'active') return this._renderActiveCare();
      return this._renderHistory();
    }

    /* ---------------- 1. VISÃO GERAL ---------------- */
    _renderOverview(stats) {
      const queue = this.engine.getPriorityQueue();
      const doctors = this.engine.getAllDoctors();
      const risks = global.GARRID_RISK_LEVELS;
      const maxDocCompleted = Math.max(1, ...doctors.map((d) => d.completedCount));

      return `
        <div style="display:flex;flex-direction:column;gap:22px;">
          <div class="admin-kpi-strip">
            <div class="admin-kpi-card accent">
              <span class="k-label">Aguardando na Fila</span>
              <strong class="k-val">${stats.waiting}</strong>
              <span style="font-size:0.75rem;color:rgba(255,255,255,0.75);">PatientMinHeap</span>
            </div>
            <div class="admin-kpi-card">
              <span class="k-label">Em Atendimento</span>
              <strong class="k-val">${stats.inCare}</strong>
              <span style="font-size:0.75rem;color:#86868B;">Consultórios ativos</span>
            </div>
            <div class="admin-kpi-card">
              <span class="k-label">Concluídos</span>
              <strong class="k-val" style="color:#1D8A43;">${stats.completed}</strong>
              <span style="font-size:0.75rem;color:#86868B;">Altas registradas</span>
            </div>
            <div class="admin-kpi-card">
              <span class="k-label">Cancelados</span>
              <strong class="k-val" style="color:#D70015;">${stats.canceled}</strong>
              <span style="font-size:0.75rem;color:#86868B;">Removidos da fila</span>
            </div>
            <div class="admin-kpi-card">
              <span class="k-label">Médicos Livres</span>
              <strong class="k-val" style="color:#0071E3;">${stats.doctorsAvailable}</strong>
              <span style="font-size:0.75rem;color:#86868B;">${stats.doctorsBusy} em consulta · ${stats.doctorsUnavailable} indisponível</span>
            </div>
            <div class="admin-kpi-card">
              <span class="k-label">Total de Pacientes</span>
              <strong class="k-val">${stats.totalPatients}</strong>
              <span style="font-size:0.75rem;color:#86868B;">Hash + Árvore AVL</span>
            </div>
          </div>

          <div class="admin-split">
            <div style="display:flex;flex-direction:column;gap:20px;">
              <div class="admin-surface" style="display:flex;flex-direction:column;gap:18px;">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
                  <div>
                    <span class="admin-text-rise" style="display:block;font-size:0.74rem;font-weight:600;color:#0071E3;letter-spacing:0.04em;text-transform:uppercase;">Da chegada à conclusão</span>
                    <h2 class="admin-text-rise" style="font-size:1.42rem;font-weight:600;margin-top:2px;">Próximos Pacientes na Fila</h2>
                  </div>
                  <a href="#admin/queue" class="btn-op btn-op-sm btn-op-dark" data-jump-tab="queue">Ver Fila Completa</a>
                </div>

                <div style="padding:15px 18px;border-radius:16px;background:#F5F5F7;font-size:0.86rem;color:#1D1D1F;line-height:1.58;">
                  <strong style="color:#0071E3;">1º da fila:</strong> ${esc(this.engine.explainNextPatient())}<br/>
                  <strong style="color:#0071E3;">Próximo médico:</strong> ${esc(this.engine.explainNextDoctor())}
                </div>

                <div class="clinical-list">
                  ${queue.length === 0 ? `<div style="padding:24px;text-align:center;color:#86868B;">Nenhum paciente aguardando na fila prioritária.</div>` :
                    queue.slice(0, 5).map((p, idx) => `
                      <div class="clinical-row ${idx === 0 ? 'is-top' : ''}">
                        <span style="font-weight:600;font-size:0.88rem;color:${idx === 0 ? '#0071E3' : '#86868B'};">#${idx + 1}</span>
                        <div>
                          <strong style="font-size:0.95rem;font-weight:600;">${esc(p.name)}</strong>
                          <div style="font-size:0.76rem;color:#86868B;">ID #${p.id} · Chegada às ${p.arrivalTime}</div>
                        </div>
                        <span class="risk-badge" style="background:${risks[p.risk].color};">Risco ${p.risk} · ${risks[p.risk].label}</span>
                        <span class="status-badge status-aguardando">${idx === 0 ? 'Próximo' : 'Na espera'}</span>
                        <div></div>
                      </div>
                    `).join('')}
                </div>
              </div>

              <div class="admin-surface" style="display:flex;flex-direction:column;gap:14px;">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                  <div>
                    <span class="admin-text-rise" style="display:block;font-size:0.74rem;font-weight:600;color:#0071E3;letter-spacing:0.04em;text-transform:uppercase;">Consultórios em curso</span>
                    <h3 class="admin-text-rise" style="font-size:1.22rem;font-weight:600;margin-top:2px;">Atendimentos Ativos Agora (${stats.inCare})</h3>
                  </div>
                  <a href="#admin/active" class="btn-op btn-op-sm btn-op-ghost" data-jump-tab="active">Gerenciar</a>
                </div>
                ${(() => {
                  const actives = this.engine.getAttendances('Em atendimento');
                  if (actives.length === 0) return `<p style="font-size:0.86rem;color:#86868B;">Nenhum atendimento ativo no momento.</p>`;
                  return `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;">
                    ${actives.map((att) => {
                      const p = this.engine.patientsById.get(att.patientId);
                      const d = this.engine.doctorsById.get(att.doctorId);
                      return `
                        <div style="padding:16px 18px;border-radius:16px;background:#F5F5F7;display:flex;flex-direction:column;gap:6px;">
                          <div style="display:flex;justify-content:space-between;align-items:center;">
                            <span style="font-size:0.74rem;font-weight:600;color:#0071E3;">${att.code} · ${att.startTime}</span>
                            <span class="risk-badge" style="padding:3px 9px;font-size:0.66rem;background:${risks[p.risk].color};">Risco ${p.risk}</span>
                          </div>
                          <strong style="font-size:0.94rem;font-weight:600;">${esc(p.name)} (#${p.id})</strong>
                          <span style="font-size:0.8rem;color:#6E6E73;">${esc(d.name)}</span>
                        </div>
                      `;
                    }).join('')}
                  </div>`;
                })()}
              </div>
            </div>

            <div style="display:flex;flex-direction:column;gap:20px;">
              <div class="admin-surface" style="display:flex;flex-direction:column;gap:14px;">
                <span class="admin-text-rise" style="font-size:0.74rem;font-weight:600;color:#0071E3;letter-spacing:0.04em;text-transform:uppercase;">Distribuição clínica</span>
                <h3 class="admin-text-rise" style="font-size:1.2rem;font-weight:600;">Pacientes por Risco</h3>
                ${[1, 2, 3, 4, 5].map((lvl) => {
                  const count = stats.riskCounts[lvl];
                  const pct = stats.totalPatients > 0 ? Math.round((count / stats.totalPatients) * 100) : 0;
                  return `
                    <div style="display:flex;flex-direction:column;gap:5px;">
                      <div style="display:flex;justify-content:space-between;font-size:0.83rem;">
                        <span style="font-weight:500;">${lvl} — ${risks[lvl].label}</span>
                        <span style="color:#86868B;">${count} (${pct}%)</span>
                      </div>
                      <div style="height:7px;border-radius:999px;background:#E8E8ED;overflow:hidden;">
                        <div style="height:100%;width:${pct}%;background:${risks[lvl].color};border-radius:999px;transition:width 0.55s cubic-bezier(0.22,1,0.36,1);"></div>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>

              <div class="admin-surface" style="display:flex;flex-direction:column;gap:14px;">
                <span class="admin-text-rise" style="font-size:0.74rem;font-weight:600;color:#0071E3;letter-spacing:0.04em;text-transform:uppercase;">Equilíbrio de carga</span>
                <h3 class="admin-text-rise" style="font-size:1.2rem;font-weight:600;">Consultas por Médico</h3>
                ${doctors.length === 0 ? `<p style="font-size:0.85rem;color:#86868B;">Nenhum médico cadastrado.</p>` :
                  doctors.map((d) => {
                    const pct = Math.round((d.completedCount / maxDocCompleted) * 100);
                    return `
                      <div style="display:flex;flex-direction:column;gap:4px;">
                        <div style="display:flex;justify-content:space-between;font-size:0.83rem;gap:8px;">
                          <span style="font-weight:500;">${esc(d.name)}</span>
                          <span style="color:#86868B;">${d.completedCount} · ${d.status}</span>
                        </div>
                        <div style="height:6px;border-radius:999px;background:#E8E8ED;overflow:hidden;">
                          <div style="height:100%;width:${Math.max(4, pct)}%;background:${d.status === 'Disponível' ? '#0071E3' : (d.status === 'Em atendimento' ? '#FF9500' : '#AEAEB2')};border-radius:999px;transition:width 0.55s cubic-bezier(0.22,1,0.36,1);"></div>
                        </div>
                      </div>
                    `;
                  }).join('')}
              </div>
            </div>
          </div>

          <div class="admin-surface" style="display:flex;flex-direction:column;gap:12px;">
            <span class="admin-text-rise" style="font-size:0.74rem;font-weight:600;color:#0071E3;letter-spacing:0.04em;text-transform:uppercase;">Auditoria em tempo real</span>
            <h3 class="admin-text-rise" style="font-size:1.2rem;font-weight:600;">Operações Recentes</h3>
            <div style="display:flex;flex-direction:column;gap:7px;max-height:220px;overflow-y:auto;">
              ${this.engine.logs.slice(0, 12).map((l) => `
                <div style="display:flex;align-items:baseline;gap:12px;font-size:0.84rem;padding:10px 14px;border-radius:12px;background:#F5F5F7;">
                  <span style="font-weight:600;font-size:0.74rem;color:#0071E3;white-space:nowrap;">${l.timestamp}</span>
                  <span style="color:#1D1D1F;">${esc(l.message)}</span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `;
    }

    /* ---------------- 2. PACIENTES E TRIAGEM (APPLE RISK PILLS + POPOVER) ---------------- */
    _renderPatients() {
      const risks = global.GARRID_RISK_LEVELS;
      const all = this.engine.getChronologicalPatients();
      const filtered = all.filter((p) => {
        if (this.filterStatus !== 'ALL' && p.status !== this.filterStatus) return false;
        if (this.filterRisk !== 'ALL' && String(p.risk) !== this.filterRisk) return false;
        return true;
      });

      const statusLabel = this.filterStatus === 'ALL' ? 'Todas as situações' : this.filterStatus;
      const riskLabel = this.filterRisk === 'ALL' ? 'Todos os riscos' : `Risco ${this.filterRisk} — ${risks[this.filterRisk].label}`;

      return `
        <div style="display:flex;flex-direction:column;gap:22px;">
          <div class="admin-surface">
            <div style="margin-bottom:20px;">
              <span class="admin-text-rise" style="display:block;font-size:0.74rem;font-weight:600;color:#0071E3;letter-spacing:0.04em;text-transform:uppercase;">Entrada &amp; Triagem</span>
              <h2 class="admin-text-rise" style="font-size:1.4rem;font-weight:600;margin-top:2px;">Cadastrar Novo Paciente</h2>
              <p class="admin-text-rise" style="font-size:0.86rem;color:#6E6E73;margin-top:4px;">Suporta horários fora de ordem cronológica para demonstrar o balanceamento da Árvore AVL e a fila prioritária.</p>
            </div>
            <form id="form-register-patient" style="display:flex;flex-direction:column;gap:18px;">
              <div class="form-grid">
                <div class="field-group" style="grid-column:span 2;">
                  <label for="inp-pat-name">Nome completo do paciente</label>
                  <input id="inp-pat-name" class="field-input" type="text" placeholder="Ex.: Carolina Andrade" required />
                </div>
                <div class="field-group">
                  <label for="inp-pat-time">Horário de chegada</label>
                  <input id="inp-pat-time" class="field-input" type="time" value="09:00" required />
                </div>
                <button type="submit" class="btn-op" style="align-self:end;">Cadastrar na Triagem</button>
              </div>

              <div class="field-group">
                <label>Classificação de risco clínico</label>
                <div class="apple-risk-picker" role="radiogroup" aria-label="Selecionar classificação de risco">
                  ${[1, 2, 3, 4, 5].map((lvl) => `
                    <button type="button" class="apple-risk-pill ${this.selectedNewRisk === lvl ? 'selected' : ''}"
                      style="--pill-color:${risks[lvl].color};"
                      data-pick-new-risk="${lvl}">
                      <span class="r-dot"></span>
                      <span>${lvl} — ${risks[lvl].label}</span>
                    </button>
                  `).join('')}
                </div>
              </div>
            </form>
          </div>

          <div class="admin-surface" style="display:flex;flex-direction:column;gap:16px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;">
              <div>
                <h2 class="admin-text-rise" style="font-size:1.28rem;font-weight:600;">Pacientes Cadastrados (${filtered.length})</h2>
                <span class="admin-text-rise" style="display:block;font-size:0.8rem;color:#86868B;">Percurso em ordem cronológica real da Árvore AVL</span>
              </div>
              <div style="display:flex;gap:10px;flex-wrap:wrap;">
                ${renderAppleSelect({
                  id: 'filter-status',
                  action: 'filter-status',
                  currentLabel: statusLabel,
                  options: [
                    { value: 'ALL', label: 'Todas as situações', active: this.filterStatus === 'ALL' },
                    { value: 'Aguardando', label: 'Aguardando', active: this.filterStatus === 'Aguardando' },
                    { value: 'Em atendimento', label: 'Em atendimento', active: this.filterStatus === 'Em atendimento' },
                    { value: 'Concluído', label: 'Concluído', active: this.filterStatus === 'Concluído' },
                    { value: 'Cancelado', label: 'Cancelado', active: this.filterStatus === 'Cancelado' }
                  ]
                })}
                ${renderAppleSelect({
                  id: 'filter-risk',
                  action: 'filter-risk',
                  currentLabel: riskLabel,
                  options: [
                    { value: 'ALL', label: 'Todos os riscos', active: this.filterRisk === 'ALL' },
                    ...[1, 2, 3, 4, 5].map((l) => ({
                      value: String(l),
                      label: `${l} — ${risks[l].label}`,
                      color: risks[l].color,
                      active: this.filterRisk === String(l)
                    }))
                  ]
                })}
              </div>
            </div>

            <div class="clinical-list">
              ${filtered.length === 0 ? `<div style="padding:24px;text-align:center;color:#86868B;">Nenhum paciente corresponde aos filtros selecionados.</div>` :
                filtered.map((p) => {
                  const canEdit = p.status === 'Aguardando' || p.status === 'Em atendimento';
                  return `
                    <div class="clinical-row">
                      <span style="font-weight:600;color:#0071E3;">#${p.id}</span>
                      <div>
                        <strong style="font-weight:600;">${esc(p.name)}</strong>
                        <div style="font-size:0.78rem;color:#86868B;">Chegada às ${p.arrivalTime}</div>
                      </div>
                      <span class="risk-badge" style="background:${risks[p.risk].color};">Risco ${p.risk} · ${risks[p.risk].label}</span>
                      <span class="status-badge ${statusClass(p.status)}">${p.status}</span>
                      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                        ${canEdit ? `
                          ${renderAppleSelect({
                            id: 'rec-pat-' + p.id,
                            action: 'reclassify',
                            targetId: String(p.id),
                            currentLabel: `Alterar risco`,
                            options: [1, 2, 3, 4, 5].map((l) => ({
                              value: String(l),
                              label: `${l} — ${risks[l].label}`,
                              color: risks[l].color,
                              active: l === p.risk
                            }))
                          })}
                          <button class="btn-op btn-op-sm btn-op-danger" data-cancel-patient="${p.id}">Cancelar</button>
                        ` : `<span style="font-size:0.76rem;color:#86868B;">Encerrado</span>`}
                      </div>
                    </div>
                  `;
                }).join('')}
            </div>
          </div>
        </div>
      `;
    }

    /* ---------------- 3. EQUIPE MÉDICA (INCLUINDO CONSULTA POR ID / NOME) ---------------- */
    _renderDoctors() {
      const allDoctors = this.engine.getAllDoctors();
      const orderedAvail = this.engine.getAvailableDoctorsOrdered();
      const nextDocId = orderedAvail.length > 0 ? orderedAvail[0].id : null;

      const q = this.doctorQuery.trim();
      let doctors = allDoctors;
      let docLookupNote = '';
      if (q) {
        const cleanedNum = q.replace(/^M-?#?/i, '').trim();
        if (/^\d+$/.test(cleanedNum)) {
          const hit = this.engine.doctorsById.get(parseInt(cleanedNum, 10));
          doctors = hit ? [hit] : [];
          docLookupNote = hit
            ? `Consulta direta por ID na CustomHashTable: M-#${hit.id} localizado em O(1).`
            : `Nenhum médico com ID #${cleanedNum} encontrado na CustomHashTable.`;
        } else {
          const low = q.toLowerCase();
          doctors = allDoctors.filter((d) => d.name.toLowerCase().includes(low) || d.license.toLowerCase().includes(low));
          docLookupNote = `${doctors.length} profissional(is) correspondente(s) a "${q}".`;
        }
      }

      return `
        <div style="display:flex;flex-direction:column;gap:22px;">
          <div class="admin-surface">
            <div style="margin-bottom:18px;">
              <span class="admin-text-rise" style="display:block;font-size:0.74rem;font-weight:600;color:#0071E3;letter-spacing:0.04em;text-transform:uppercase;">Escala &amp; Balanceamento</span>
              <h2 class="admin-text-rise" style="font-size:1.4rem;font-weight:600;margin-top:2px;">Cadastrar Médico Clínico</h2>
              <p class="admin-text-rise" style="font-size:0.86rem;color:#6E6E73;margin-top:4px;">
                A escala seleciona o profissional disponível com menor número de consultas concluídas, desempatando por maior tempo sem atribuição e menor ID.
              </p>
            </div>
            <form id="form-register-doctor" class="form-grid">
              <div class="field-group" style="grid-column:span 2;">
                <label for="inp-doc-name">Nome do médico</label>
                <input id="inp-doc-name" class="field-input" type="text" placeholder="Ex.: Dra. Renata Magalhães" required />
              </div>
              <div class="field-group">
                <label for="inp-doc-license">Registro profissional</label>
                <input id="inp-doc-license" class="field-input" type="text" placeholder="Ex.: CRM-RJ 52-901234" required />
              </div>
              <div class="field-group">
                <label>Situação inicial</label>
                <div style="display:flex;gap:6px;">
                  <button type="button" class="apple-risk-pill ${this.selectedNewDocStatus === 'Disponível' ? 'selected' : ''}" style="--pill-color:#0071E3;" data-pick-doc-status="Disponível">Disponível</button>
                  <button type="button" class="apple-risk-pill ${this.selectedNewDocStatus === 'Indisponível' ? 'selected' : ''}" style="--pill-color:#6E6E73;" data-pick-doc-status="Indisponível">Indisponível</button>
                </div>
              </div>
              <button type="submit" class="btn-op">Cadastrar Médico</button>
            </form>
          </div>

          <div class="admin-surface" style="display:flex;flex-direction:column;gap:16px;">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
              <div>
                <h2 class="admin-text-rise" style="font-size:1.28rem;font-weight:600;">Corpo Clínico (${doctors.length} de ${allDoctors.length})</h2>
                <span class="admin-text-rise" style="display:block;font-size:0.82rem;color:#0071E3;font-weight:500;">${esc(this.engine.explainNextDoctor())}</span>
              </div>
              <div style="display:flex;gap:8px;align-items:center;">
                <input id="inp-search-doctor" class="field-input" style="height:38px;width:230px;font-size:0.84rem;" type="text" value="${esc(this.doctorQuery)}" placeholder="Consultar médico (ID, nome ou CRM)" />
                ${this.doctorQuery ? `<button type="button" class="btn-op btn-op-sm btn-op-ghost" id="btn-clear-doc-search">Limpar</button>` : ''}
              </div>
            </div>

            ${docLookupNote ? `<div style="padding:10px 14px;border-radius:12px;background:#F5F5F7;font-size:0.82rem;color:#1D1D1F;">${esc(docLookupNote)}</div>` : ''}

            <div class="clinical-list">
              ${doctors.length === 0 ? `<div style="padding:24px;text-align:center;color:#86868B;">Nenhum médico encontrado.</div>` :
                doctors.map((d) => `
                  <div class="clinical-row ${d.id === nextDocId ? 'is-top' : ''}">
                    <span style="font-weight:600;color:#0071E3;">M-#${d.id}</span>
                    <div>
                      <strong style="font-weight:600;">${esc(d.name)}</strong> ${d.id === nextDocId ? `<span style="margin-left:8px;font-size:0.68rem;padding:3px 9px;border-radius:999px;background:rgba(0,113,227,0.12);color:#0071E3;font-weight:600;">PRÓXIMO</span>` : ''}
                      <div style="font-size:0.78rem;color:#86868B;margin-top:2px;">
                        ${esc(d.license)} · ${esc(formatLastAssigned(d))}
                      </div>
                    </div>
                    <div style="text-align:center;">
                      <strong style="font-size:1.3rem;font-weight:600;display:block;line-height:1;">${d.completedCount}</strong>
                      <span style="font-size:0.68rem;color:#86868B;">concluídas</span>
                    </div>
                    <span class="status-badge ${statusClass(d.status)}">${d.status}</span>
                    <div>
                      ${d.status === 'Em atendimento'
                        ? `<span style="font-size:0.76rem;font-weight:600;color:#B45309;">Ocupado (AT-${String(d.activeAttendanceId).padStart(3, '0')})</span>`
                        : `<button class="btn-op btn-op-sm ${d.status === 'Disponível' ? 'btn-op-ghost' : ''}" data-toggle-doctor="${d.id}" data-target-status="${d.status === 'Disponível' ? 'Indisponível' : 'Disponível'}">
                            ${d.status === 'Disponível' ? 'Indisponibilizar' : 'Disponibilizar'}
                          </button>`
                      }
                    </div>
                  </div>
                `).join('')}
            </div>
          </div>
        </div>
      `;
    }

    /* ---------------- 4. FILA INTELIGENTE ---------------- */
    _renderQueue() {
      const queue = this.engine.getPriorityQueue();
      const risks = global.GARRID_RISK_LEVELS;

      return `
        <div style="display:flex;flex-direction:column;gap:22px;">
          <div class="admin-surface" style="background:linear-gradient(135deg,#1D1D1F,#004A99);color:#FFFFFF;border:none;display:flex;align-items:center;justify-content:space-between;gap:24px;flex-wrap:wrap;">
            <div style="max-width:740px;">
              <span class="admin-text-rise" style="display:block;font-size:0.74rem;font-weight:600;letter-spacing:0.06em;text-transform:uppercase;color:#93C5FD;">Ordem determinística · 1º Risco · 2º Chegada · 3º Menor ID</span>
              <h2 class="admin-text-rise" style="font-size:1.68rem;font-weight:600;color:#FFFFFF;margin:8px 0;">${esc(this.engine.explainNextPatient())}</h2>
              <p class="admin-text-rise" style="font-size:0.9rem;color:rgba(255,255,255,0.78);">${esc(this.engine.explainNextDoctor())}</p>
            </div>
            <button class="btn-op" id="queue-call-next-btn" style="background:#FFFFFF;color:#1D1D1F;height:48px;padding:0 26px;font-size:0.92rem;font-weight:600;">
              Chamar Próximo Paciente
            </button>
          </div>

          <div class="admin-surface" style="display:flex;flex-direction:column;gap:14px;">
            <h3 class="admin-text-rise" style="font-size:1.24rem;font-weight:600;">Fila Prioritária Completa (${queue.length} aguardando)</h3>
            <div class="clinical-list">
              ${queue.length === 0 ? `<div style="padding:28px;text-align:center;color:#86868B;">Fila vazia — todos os pacientes já foram chamados ou encerrados.</div>` :
                queue.map((p, idx) => `
                  <div class="clinical-row ${idx === 0 ? 'is-top' : ''}">
                    <span style="font-weight:700;font-size:0.95rem;color:${idx === 0 ? '#0071E3' : '#86868B'};">${String(idx + 1).padStart(2, '0')}º</span>
                    <div>
                      <strong style="font-weight:600;">${esc(p.name)}</strong>
                      <div style="font-size:0.78rem;color:#86868B;">ID #${p.id} · Chegada às ${p.arrivalTime}</div>
                    </div>
                    <span class="risk-badge" style="background:${risks[p.risk].color};">Risco ${p.risk} · ${risks[p.risk].label}</span>
                    ${renderAppleSelect({
                      id: 'rec-queue-' + p.id,
                      action: 'reclassify',
                      targetId: String(p.id),
                      currentLabel: 'Reclassificar',
                      options: [1, 2, 3, 4, 5].map((l) => ({
                        value: String(l),
                        label: `${l} — ${risks[l].label}`,
                        color: risks[l].color,
                        active: l === p.risk
                      }))
                    })}
                    <button class="btn-op btn-op-sm btn-op-danger" data-cancel-patient="${p.id}">Cancelar</button>
                  </div>
                `).join('')}
            </div>
          </div>
        </div>
      `;
    }

    /* ---------------- 5. ATENDIMENTOS SIMULTÂNEOS ---------------- */
    _renderActiveCare() {
      const actives = this.engine.getAttendances('Em atendimento');
      const risks = global.GARRID_RISK_LEVELS;

      return `
        <div class="admin-surface" style="display:flex;flex-direction:column;gap:18px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
            <div>
              <span class="admin-text-rise" style="display:block;font-size:0.74rem;font-weight:600;color:#0071E3;letter-spacing:0.04em;text-transform:uppercase;">Consultórios em paralelo</span>
              <h2 class="admin-text-rise" style="font-size:1.38rem;font-weight:600;margin-top:2px;">Atendimentos Simultâneos (${actives.length})</h2>
            </div>
            <button class="btn-op btn-op-sm" id="active-call-next-btn">Chamar Próximo Paciente</button>
          </div>

          <div style="font-size:0.85rem;color:#6E6E73;padding:14px 18px;border-radius:14px;background:#F5F5F7;">
            <strong style="color:#1D1D1F;">Consistência clínica:</strong> somente <strong>Concluir</strong> incrementa o contador do médico. <strong>Cancelar</strong> encerra sem incrementar. <strong>Desfazer</strong> devolve o paciente à fila original e restaura o histórico do médico.
          </div>

          ${actives.length === 0 ? `<div style="padding:36px;text-align:center;color:#86868B;">Nenhum atendimento em andamento no momento.</div>` : `
            <div class="admin-split-equal">
              ${actives.map((att, idx) => {
                const p = this.engine.patientsById.get(att.patientId);
                const d = this.engine.doctorsById.get(att.doctorId);
                return `
                  <div class="admin-stagger-item" style="--stagger-delay:${idx * 75}ms;padding:24px;border-radius:20px;background:#FBFBFD;border:1px solid rgba(0,0,0,0.06);display:flex;flex-direction:column;gap:14px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
                      <span style="font-size:0.76rem;font-weight:600;color:#0071E3;">${att.code} · Início ${att.startTime}</span>
                      <span class="risk-badge" style="background:${risks[p.risk].color};">Risco ${p.risk} · ${risks[p.risk].label}</span>
                    </div>
                    <div>
                      <div style="font-size:0.72rem;color:#86868B;text-transform:uppercase;font-weight:600;">Paciente</div>
                      <strong style="font-size:1.25rem;font-weight:600;">${esc(p.name)} (#${p.id})</strong>
                      <div style="font-size:0.82rem;color:#6E6E73;">Chegada original às ${p.arrivalTime}</div>
                    </div>
                    <div style="padding-top:12px;border-top:1px solid rgba(0,0,0,0.06);">
                      <div style="font-size:0.72rem;color:#86868B;text-transform:uppercase;font-weight:600;">Médico Responsável</div>
                      <strong style="font-weight:600;">${esc(d.name)}</strong>
                      <div style="font-size:0.8rem;color:#6E6E73;">${esc(d.license)} · ${d.completedCount} concluída(s)</div>
                    </div>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;padding-top:6px;">
                      <button class="btn-op btn-op-sm btn-op-success" data-complete-att="${att.id}">Concluir</button>
                      <button class="btn-op btn-op-sm btn-op-ghost" data-undo-att="${att.id}">Desfazer Chamada</button>
                      <button class="btn-op btn-op-sm btn-op-danger" data-cancel-att="${att.id}">Cancelar</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>
      `;
    }

    /* ---------------- 6. HISTÓRICO & CONSULTAS ---------------- */
    _renderHistory() {
      const chrono = this.engine.getChronologicalPatients();
      const completed = this.engine.getAttendances('Concluído');
      const canceled = this.engine.getAttendances('Cancelado');
      const doctors = this.engine.getAllDoctors();
      const risks = global.GARRID_RISK_LEVELS;

      return `
        <div style="display:flex;flex-direction:column;gap:22px;">
          <div class="admin-surface">
            <span class="admin-text-rise" style="display:block;font-size:0.74rem;font-weight:600;color:#0071E3;letter-spacing:0.04em;text-transform:uppercase;">Índice O(1) · CustomHashTable</span>
            <h2 class="admin-text-rise" style="font-size:1.35rem;font-weight:600;margin:4px 0 14px;">Busca Instantânea de Paciente por ID</h2>
            <form id="form-search-id" style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
              <input id="inp-search-id" class="field-input" style="max-width:260px;" type="text" placeholder="Digite o ID (ex.: 110 ou P-110)" />
              <button type="submit" class="btn-op">Consultar na Hash</button>
            </form>
            ${this.searchResult ? `
              <div style="margin-top:16px;padding:16px 20px;border-radius:16px;background:${this.searchResult.ok ? '#F5F5F7' : '#FFF1F2'};animation:adminTabEnter 0.42s cubic-bezier(0.22,1,0.36,1) both;">
                ${this.searchResult.ok ? `
                  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
                    <div>
                      <strong style="font-weight:600;">#${this.searchResult.patient.id} — ${esc(this.searchResult.patient.name)}</strong>
                      <div style="font-size:0.84rem;color:#6E6E73;margin-top:2px;">
                        Chegada: ${this.searchResult.patient.arrivalTime} · Risco ${this.searchResult.patient.risk} (${risks[this.searchResult.patient.risk].label}) · Situação: <strong>${this.searchResult.patient.status}</strong>
                      </div>
                    </div>
                    <span style="font-size:0.78rem;font-weight:600;color:#0071E3;background:#FFFFFF;padding:6px 14px;border-radius:999px;">
                      Bucket [${this.searchResult.trace.bucket}] · ${this.searchResult.trace.steps} passo(s)
                    </span>
                  </div>
                ` : `<strong style="color:#D70015;">${esc(this.searchResult.error)}</strong>`}
              </div>
            ` : ''}
          </div>

          <div class="admin-split-equal">
            <div class="admin-surface" style="display:flex;flex-direction:column;gap:12px;">
              <span class="admin-text-rise" style="font-size:0.74rem;font-weight:600;color:#0071E3;letter-spacing:0.04em;text-transform:uppercase;">Percurso In-Order · AVLTree</span>
              <h3 class="admin-text-rise" style="font-size:1.2rem;font-weight:600;">Lista por Ordem de Chegada (${chrono.length})</h3>
              <div style="display:flex;flex-direction:column;gap:8px;max-height:340px;overflow-y:auto;">
                ${chrono.map((p) => `
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:11px 14px;border-radius:12px;background:#F5F5F7;font-size:0.84rem;">
                    <div>
                      <span style="font-weight:600;color:#0071E3;margin-right:8px;">${p.arrivalTime}</span>
                      <strong style="font-weight:600;">${esc(p.name)}</strong> <span style="color:#86868B;">(#${p.id})</span>
                    </div>
                    <span class="status-badge ${statusClass(p.status)}">${p.status}</span>
                  </div>
                `).join('')}
              </div>
            </div>

            <div class="admin-surface" style="display:flex;flex-direction:column;gap:14px;">
              <span class="admin-text-rise" style="font-size:0.74rem;font-weight:600;color:#0071E3;letter-spacing:0.04em;text-transform:uppercase;">Encerramentos registrados</span>
              <h3 class="admin-text-rise" style="font-size:1.2rem;font-weight:600;">Concluídos (${completed.length}) &amp; Cancelados (${canceled.length})</h3>
              <div style="display:flex;flex-direction:column;gap:8px;max-height:340px;overflow-y:auto;">
                ${[...completed, ...canceled].length === 0 ? `<p style="font-size:0.85rem;color:#86868B;">Nenhum atendimento encerrado ainda.</p>` :
                  [...completed, ...canceled].map((a) => {
                    const p = this.engine.patientsById.get(a.patientId);
                    const d = this.engine.doctorsById.get(a.doctorId);
                    return `
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:11px 14px;border-radius:12px;background:#F5F5F7;font-size:0.83rem;">
                        <div>
                          <strong style="font-weight:600;">${a.code}</strong> · ${esc(p ? p.name : '#' + a.patientId)}
                          <div style="font-size:0.75rem;color:#86868B;">${esc(d ? d.name : 'M#' + a.doctorId)} · ${a.startTime} → ${a.endTime || '—'}</div>
                        </div>
                        <span class="status-badge ${statusClass(a.status)}">${a.status}</span>
                      </div>
                    `;
                  }).join('')}
              </div>
            </div>
          </div>

          <div class="admin-surface" style="display:flex;flex-direction:column;gap:14px;">
            <span class="admin-text-rise" style="font-size:0.74rem;font-weight:600;color:#0071E3;letter-spacing:0.04em;text-transform:uppercase;">Produtividade &amp; Equilíbrio</span>
            <h3 class="admin-text-rise" style="font-size:1.2rem;font-weight:600;">Quantidade de Atendimentos Concluídos por Médico</h3>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;">
              ${doctors.map((d, idx) => `
                <div class="admin-stagger-item" style="--stagger-delay:${idx * 55}ms;padding:16px 18px;border-radius:16px;background:#F5F5F7;display:flex;justify-content:space-between;align-items:center;gap:10px;">
                  <div>
                    <strong style="font-size:0.9rem;font-weight:600;display:block;">${esc(d.name)}</strong>
                    <span style="font-size:0.74rem;color:#86868B;">${d.status}</span>
                  </div>
                  <strong style="font-size:1.55rem;font-weight:600;color:#0071E3;">${d.completedCount}</strong>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `;
    }

    _closeAllAppleSelects() {
      document.querySelectorAll('.apple-select.open').forEach((el) => {
        el.classList.remove('open', 'open-up');
      });
      document.querySelectorAll('.select-elevated').forEach((el) => {
        el.classList.remove('select-elevated');
      });
    }

    _handleCallNext() {
      const res = this.engine.callNextPatient();
      if (!res.ok) this.toast(res.error, 'error');
      else this.toast(`Chamada ${res.attendance.code}: ${res.patient.name} (#${res.patient.id}) → ${res.doctor.name}.`, 'success');
    }

    _bindShellEvents() {
      this.root.querySelectorAll('[data-admin-tab]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
          e.preventDefault();
          this.switchTab(btn.getAttribute('data-admin-tab'));
        });
      });

      const quickCall = document.getElementById('admin-quick-call');
      if (quickCall) quickCall.addEventListener('click', () => this._handleCallNext());

      const restoreBtn = document.getElementById('admin-restore-seed');
      if (restoreBtn) {
        restoreBtn.addEventListener('click', () => {
          this.confirm(
            'Restaurar cenário inicial?',
            'Todos os registros atuais serão substituídos pelo cenário acadêmico padrão (18 pacientes nos 5 níveis de risco e 6 médicos).',
            () => {
              this.searchResult = null;
              this.doctorQuery = '';
              this.engine.seedInitialScenario();
              this.toast('Cenário acadêmico inicial restaurado com integridade verificada.', 'success');
            }
          );
        });
      }

      const resetBtn = document.getElementById('admin-reset-empty');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          this.confirm(
            'Iniciar com estruturas vazias?',
            'Ideal para testes ao vivo. Todos os pacientes, médicos e atendimentos atuais serão limpos.',
            () => {
              this.searchResult = null;
              this.doctorQuery = '';
              this.engine.resetEmpty();
              this.toast('Todas as estruturas foram zeradas para operação livre.', 'success');
            }
          );
        });
      }
    }

    _bindTabEvents() {
      const stage = document.getElementById('admin-tab-content');
      if (!stage) return;

      stage.querySelectorAll('[data-jump-tab]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
          e.preventDefault();
          this.switchTab(btn.getAttribute('data-jump-tab'));
        });
      });

      // Destaque tátil suave ao clicar em uma linha clínica
      stage.querySelectorAll('.clinical-row').forEach((row) => {
        row.addEventListener('click', (e) => {
          if (e.target.closest('button, .apple-select, input')) return;
          const wasSel = row.classList.contains('row-selected');
          stage.querySelectorAll('.clinical-row.row-selected').forEach((r) => r.classList.remove('row-selected'));
          if (!wasSel) row.classList.add('row-selected');
        });
      });

      // Apple custom popover selects (eleva z-index da linha e do cartão ativos acima dos demais)
      stage.querySelectorAll('[data-apple-select-toggle]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const id = btn.getAttribute('data-apple-select-toggle');
          const wrap = stage.querySelector(`[data-apple-select="${id}"]`);
          const wasOpen = wrap && wrap.classList.contains('open');
          this._closeAllAppleSelects();
          if (wrap && !wasOpen) {
            const rect = btn.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;
            wrap.classList.toggle('open-up', spaceBelow < 230 && rect.top > 240);
            wrap.classList.add('open');
            const row = wrap.closest('.clinical-row');
            if (row) row.classList.add('select-elevated');
            const surf = wrap.closest('.admin-surface');
            if (surf) surf.classList.add('select-elevated');
          }
        });
      });

      stage.querySelectorAll('[data-apple-action]').forEach((opt) => {
        opt.addEventListener('click', (e) => {
          e.stopPropagation();
          const action = opt.getAttribute('data-apple-action');
          const value = opt.getAttribute('data-apple-value');
          const targetId = opt.getAttribute('data-apple-target');
          this._closeAllAppleSelects();

          if (action === 'filter-status') {
            this.filterStatus = value;
            this._renderTabContent({ animateEnter: false, instantInView: true });
          } else if (action === 'filter-risk') {
            this.filterRisk = value;
            this._renderTabContent({ animateEnter: false, instantInView: true });
          } else if (action === 'reclassify') {
            const res = this.engine.reclassifyPatient(targetId, value);
            if (!res.ok) this.toast(res.error, 'error');
            else this.toast(`Paciente #${targetId} reclassificado de Risco ${res.oldRisk} para Risco ${res.newRisk}.`, 'success');
          }
        });
      });

      stage.querySelectorAll('[data-pick-new-risk]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.selectedNewRisk = parseInt(btn.getAttribute('data-pick-new-risk'), 10);
          stage.querySelectorAll('[data-pick-new-risk]').forEach((b) => {
            b.classList.toggle('selected', parseInt(b.getAttribute('data-pick-new-risk'), 10) === this.selectedNewRisk);
          });
        });
      });

      stage.querySelectorAll('[data-pick-doc-status]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.selectedNewDocStatus = btn.getAttribute('data-pick-doc-status');
          stage.querySelectorAll('[data-pick-doc-status]').forEach((b) => {
            b.classList.toggle('selected', b.getAttribute('data-pick-doc-status') === this.selectedNewDocStatus);
          });
        });
      });

      ['queue-call-next-btn', 'active-call-next-btn'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', () => this._handleCallNext());
      });

      const patForm = document.getElementById('form-register-patient');
      if (patForm) {
        patForm.addEventListener('submit', (e) => {
          e.preventDefault();
          const res = this.engine.registerPatient({
            name: document.getElementById('inp-pat-name').value,
            arrivalTime: document.getElementById('inp-pat-time').value,
            risk: this.selectedNewRisk
          });
          if (!res.ok) this.toast(res.error, 'error');
          else this.toast(`Paciente #${res.patient.id} (${res.patient.name}) inserido na Hash, AVL e Min-Heap.`, 'success');
        });
      }

      stage.querySelectorAll('[data-cancel-patient]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const pid = btn.getAttribute('data-cancel-patient');
          this.confirm(
            `Cancelar paciente #${pid}?`,
            'O paciente será removido da fila de espera e marcado como Cancelado sem deixar duplicações ou órfãos.',
            () => {
              const res = this.engine.cancelPatient(pid);
              if (!res.ok) this.toast(res.error, 'error');
              else this.toast(`Paciente #${pid} cancelado com consistência.`, 'success');
            }
          );
        });
      });

      const docForm = document.getElementById('form-register-doctor');
      if (docForm) {
        docForm.addEventListener('submit', (e) => {
          e.preventDefault();
          const res = this.engine.registerDoctor({
            name: document.getElementById('inp-doc-name').value,
            license: document.getElementById('inp-doc-license').value,
            status: this.selectedNewDocStatus
          });
          if (!res.ok) this.toast(res.error, 'error');
          else this.toast(`${res.doctor.name} (M-#${res.doctor.id}) cadastrado na escala clínica.`, 'success');
        });
      }

      const docSearch = document.getElementById('inp-search-doctor');
      if (docSearch) {
        docSearch.addEventListener('input', (e) => {
          const pos = e.target.selectionStart;
          this.doctorQuery = e.target.value;
          this._renderTabContent({ animateEnter: false, instantInView: true });
          const nextInp = document.getElementById('inp-search-doctor');
          if (nextInp) {
            nextInp.focus();
            nextInp.setSelectionRange(pos, pos);
          }
        });
      }
      const docClear = document.getElementById('btn-clear-doc-search');
      if (docClear) {
        docClear.addEventListener('click', () => {
          this.doctorQuery = '';
          this._renderTabContent({ animateEnter: false, instantInView: true });
        });
      }

      stage.querySelectorAll('[data-toggle-doctor]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const did = btn.getAttribute('data-toggle-doctor');
          const target = btn.getAttribute('data-target-status');
          const res = this.engine.setDoctorAvailability(did, target);
          if (!res.ok) this.toast(res.error, 'error');
          else this.toast(`${res.doctor.name} agora está "${target}".`, 'success');
        });
      });

      stage.querySelectorAll('[data-complete-att]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const aid = btn.getAttribute('data-complete-att');
          const res = this.engine.completeAttendance(aid);
          if (!res.ok) this.toast(res.error, 'error');
          else this.toast(`Consulta concluída! ${res.doctor.name} soma ${res.doctor.completedCount} concluída(s).`, 'success');
        });
      });

      stage.querySelectorAll('[data-undo-att]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const aid = btn.getAttribute('data-undo-att');
          this.confirm(
            'Desfazer chamada de atendimento?',
            'O paciente retornará à fila prioritária com seu horário e ID originais e o médico voltará disponível sem acréscimo no total de consultas.',
            () => {
              const res = this.engine.undoCall(aid);
              if (!res.ok) this.toast(res.error, 'error');
              else this.toast('Chamada desfeita com restauração integral das estruturas.', 'success');
            }
          );
        });
      });

      stage.querySelectorAll('[data-cancel-att]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const aid = btn.getAttribute('data-cancel-att');
          this.confirm(
            'Cancelar atendimento em andamento?',
            'O paciente será marcado como Cancelado e o médico retornará à escala sem incremento de consultas concluídas.',
            () => {
              const res = this.engine.cancelAttendance(aid);
              if (!res.ok) this.toast(res.error, 'error');
              else this.toast('Atendimento cancelado sem acréscimo de carga médica.', 'success');
            }
          );
        });
      });

      const searchForm = document.getElementById('form-search-id');
      if (searchForm) {
        searchForm.addEventListener('submit', (e) => {
          e.preventDefault();
          const val = document.getElementById('inp-search-id').value;
          this.searchResult = this.engine.findPatientById(val);
          this._renderTabContent({ animateEnter: false, instantInView: true });
        });
      }
    }
  }

  global.GarridAdmin = AdminController;
})(typeof window !== 'undefined' ? window : globalThis);
