/**
 * ============================================================================
 * GARRIDER — EMERGENCY ROOM (SIGAE WEB)
 * Módulo: Site Institucional Cinematográfico (100% Branco Clínico Contínuo,
 *         6 Atos em Scroll Deslizante Sem Fade Seco + Partículas 3D Vivas)
 *         + Portal de Login Editorial Reativo
 * ============================================================================
 */

(function (global) {
  'use strict';

  function clamp(v, min, max) { return v < min ? min : (v > max ? max : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function invLerp(a, b, v) { return clamp((v - a) / (b - a), 0, 1); }
  function easeOutCubic(t) { return 1 - Math.pow(1 - clamp(t, 0, 1), 3); }
  function easeInOutCubic(t) {
    t = clamp(t, 0, 1);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  /* ==========================================================================
   * 1. PORTAL DE LOGIN REFINADO (CLARO/ESCURO REATIVO AO AMBIENTE EM FOCO)
   * ========================================================================== */
  const PORTAL_META = {
    admin: {
      tag: 'AMBIENTE 01 · CENTRAL CLÍNICA CONTEMPORÂNEA',
      title: 'Administração & Operação de Emergência',
      desc: 'Cadastro de pacientes fora de ordem cronológica, triagem nos 5 níveis de risco, escala médica inteligente com desempate determinístico, atendimentos simultâneos, desfazer chamada e histórico sincronizado às estruturas próprias.',
      metrics: [
        { val: '18', label: 'Pacientes iniciais' },
        { val: '6', label: 'Médicos na escala' },
        { val: '100%', label: 'Invariantes ativos' }
      ],
      color: [37, 99, 235]
    },
    engineering: {
      tag: 'AMBIENTE 02 · DARK TECH & SWARM REBUILD',
      title: 'Engenharia, TI & Laboratório Computacional',
      desc: 'Construção cinematográfica camada a camada com múltiplos cursores colaborativos, caixas de seleção e digitação ao vivo do código-fonte real. Inspecione Árvore AVL, Min-Heaps, Tabela Hash e execute os 6 testes obrigatórios.',
      metrics: [
        { val: '4', label: 'Estruturas próprias' },
        { val: '0', label: 'Libs de algoritmo' },
        { val: '6', label: 'Testes obrigatórios' }
      ],
      color: [239, 68, 68]
    },
    docs: {
      tag: 'AMBIENTE 03 · ACERVO ACADÊMICO & DEFESA',
      title: 'Documentação Técnica & Relatórios SIGAE WEB',
      desc: 'Decisões arquiteturais, comparativo assintótico completo, justificativa de alternativas descartadas, matriz de conformidade com a Universidade de Vassouras — Campus Maricá e defesa técnica completa.',
      metrics: [
        { val: '100%', label: 'Requisitos cobertos' },
        { val: '4', label: 'Entregáveis prontos' },
        { val: 'UV', label: 'Padrão acadêmico' }
      ],
      color: [29, 78, 216]
    }
  };

  class PortalController {
    constructor(onNavigate) {
      this.onNavigate = onNavigate;
      this.overlay = null;
      this.canvas = null;
      this.ctx = null;
      this.activeEnv = 'admin';
      this.isOpen = false;
      this.rafId = null;
      this.time = 0;
      this.currentRgb = [37, 99, 235];
      this.particles = [];
    }

    init() {
      this.overlay = document.getElementById('portal-overlay');
      this.canvas = document.getElementById('portal-canvas');
      if (!this.overlay || !this.canvas) return;
      this.ctx = this.canvas.getContext('2d');

      for (let i = 0; i < 84; i++) {
        this.particles.push({
          angle: Math.random() * Math.PI * 2,
          radius: 90 + Math.random() * 270,
          speed: (0.14 + Math.random() * 0.42) * (Math.random() > 0.5 ? 1 : -1),
          size: 1.3 + Math.random() * 2.2,
          phase: Math.random() * Math.PI * 2
        });
      }

      const closeBtn = document.getElementById('portal-close-btn');
      if (closeBtn) closeBtn.addEventListener('click', () => this.close());

      const rows = this.overlay.querySelectorAll('.portal-env-row');
      rows.forEach((row) => {
        const env = row.getAttribute('data-env');
        row.addEventListener('mouseenter', () => this.setPreview(env));
        row.addEventListener('focus', () => this.setPreview(env));
        row.addEventListener('click', (e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
          e.preventDefault();
          const hadHistory = this._historyPushed;
          this.close({ fromNavigate: true });
          if (typeof this.onNavigate === 'function') {
            this.onNavigate(env, { replacePortalHistory: hadHistory });
          }
        });
      });

      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && this.isOpen) this.close();
      });

      this.setPreview('admin');
    }

    setPreview(env) {
      if (!PORTAL_META[env]) return;
      this.activeEnv = env;
      this.overlay.setAttribute('data-preview', env);

      const rows = this.overlay.querySelectorAll('.portal-env-row');
      rows.forEach((r) => r.classList.toggle('is-focused', r.getAttribute('data-env') === env));

      const meta = PORTAL_META[env];
      const tagEl = document.getElementById('portal-preview-tag');
      const titleEl = document.getElementById('portal-preview-title');
      const descEl = document.getElementById('portal-preview-desc');
      const metricsEl = document.getElementById('portal-preview-metrics');

      if (tagEl) tagEl.textContent = meta.tag;
      if (titleEl) titleEl.textContent = meta.title;
      if (descEl) descEl.textContent = meta.desc;
      if (metricsEl) {
        metricsEl.innerHTML = meta.metrics
          .map((m) => `<div class="portal-metric-item"><strong>${m.val}</strong><span>${m.label}</span></div>`)
          .join('');
      }
    }

    open(opts = {}) {
      if (!this.overlay || this.isOpen) return;
      this.isOpen = true;
      this.overlay.classList.add('active');
      document.body.classList.add('portal-open');
      if (!opts.fromInitialHash && !this._historyPushed) {
        try {
          const curEnv = global.garridApp ? global.garridApp.currentEnv : 'institutional';
          const curTab = curEnv === 'admin' && global.garridApp && global.garridApp.admin
            ? global.garridApp.admin.activeTab
            : undefined;
          history.pushState(
            { env: curEnv, adminTab: curTab, overlay: 'portal', scrollY: window.scrollY || 0 },
            '',
            '#portal'
          );
          this._historyPushed = true;
        } catch (e) {}
      }
      this._resize();
      this._loop();
    }

    close(opts = {}) {
      if (!this.overlay) return;
      const wasOpen = this.isOpen;
      this.isOpen = false;
      this.overlay.classList.remove('active');
      document.body.classList.remove('portal-open');
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      if (wasOpen && this._historyPushed) {
        this._historyPushed = false;
        if (!opts.fromPopstate && !opts.fromNavigate) {
          try { history.back(); } catch (e) {}
        }
      }
    }

    _resize() {
      if (!this.canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = window.innerWidth * dpr;
      this.canvas.height = window.innerHeight * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    _loop() {
      if (!this.isOpen) return;
      this.time += 0.012;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const ctx = this.ctx;

      const target = PORTAL_META[this.activeEnv].color;
      this.currentRgb[0] = lerp(this.currentRgb[0], target[0], 0.08);
      this.currentRgb[1] = lerp(this.currentRgb[1], target[1], 0.08);
      this.currentRgb[2] = lerp(this.currentRgb[2], target[2], 0.08);
      const r = Math.round(this.currentRgb[0]);
      const g = Math.round(this.currentRgb[1]);
      const b = Math.round(this.currentRgb[2]);

      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.74;
      const cy = h * 0.5;

      for (let ring = 0; ring < 3; ring++) {
        ctx.beginPath();
        const rad = 140 + ring * 78 + Math.sin(this.time * 1.2 + ring) * 10;
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${0.14 - ring * 0.035})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      for (let i = 0; i < this.particles.length; i++) {
        const pt = this.particles[i];
        const a = pt.angle + this.time * pt.speed;
        const px = cx + Math.cos(a) * pt.radius * 1.15;
        const py = cy + Math.sin(a) * pt.radius * 0.72 + Math.sin(this.time * 2 + pt.phase) * 8;
        ctx.beginPath();
        ctx.arc(px, py, pt.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.22 + 0.28 * Math.sin(this.time + pt.phase)})`;
        ctx.fill();
      }

      this.rafId = requestAnimationFrame(() => this._loop());
    }
  }

  /* ==========================================================================
   * 2. CRONÓGRAFO METÁLICO DE ALTA RELOJOARIA EM FUNDO BRANCO CLÍNICO (ATO 2)
   * Aço escovado, asas metálicas, mostrador prata-porcelana + submostradores,
   * vidro de safira com reflexo e ponteiros 100% fluidos ligados ao scroll.
   * ========================================================================== */
  function renderChronograph(canvas, progress, timeSec) {
    if (!canvas) return 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssSize = canvas.clientWidth || 380;
    if (canvas.width !== Math.round(cssSize * dpr)) {
      canvas.width = Math.round(cssSize * dpr);
      canvas.height = Math.round(cssSize * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const w = cssSize;
    const h = cssSize;
    const cx = w / 2;
    const cy = h / 2;
    const R = w * 0.4;

    ctx.clearRect(0, 0, w, h);

    // Asas metálicas (lugs) e pulseira de aço/titânio superior e inferior
    const strapW = R * 0.76;
    const strapGrad = ctx.createLinearGradient(cx - strapW / 2, 0, cx + strapW / 2, 0);
    strapGrad.addColorStop(0, '#94A3B8');
    strapGrad.addColorStop(0.22, '#E2E8F0');
    strapGrad.addColorStop(0.5, '#F8FAFC');
    strapGrad.addColorStop(0.78, '#CBD5E1');
    strapGrad.addColorStop(1, '#64748B');

    ctx.fillStyle = strapGrad;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(cx - strapW / 2, cy - R * 1.19, strapW, R * 0.42, 10);
      ctx.roundRect(cx - strapW / 2, cy + R * 0.77, strapW, R * 0.42, 10);
    } else {
      ctx.rect(cx - strapW / 2, cy - R * 1.19, strapW, R * 0.42);
      ctx.rect(cx - strapW / 2, cy + R * 0.77, strapW, R * 0.42);
    }
    ctx.fill();

    // Divisórias dos elos da pulseira
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.lineWidth = 1.2;
    [cy - R * 1.07, cy - R * 0.96, cy + R * 0.96, cy + R * 1.07].forEach((ly) => {
      ctx.beginPath();
      ctx.moveTo(cx - strapW / 2 + 2, ly);
      ctx.lineTo(cx + strapW / 2 - 2, ly);
      ctx.stroke();
    });

    // Coroa serrilhada (3h) + empurradores do cronógrafo (2h e 4h)
    ctx.save();
    ctx.translate(cx, cy);
    [-0.46, 0, 0.46].forEach((ang, idx) => {
      ctx.save();
      ctx.rotate(ang);
      const pw = idx === 1 ? R * 0.12 : R * 0.095;
      const ph = idx === 1 ? R * 0.16 : R * 0.1;
      const grad = ctx.createLinearGradient(R, -ph / 2, R + pw, ph / 2);
      grad.addColorStop(0, '#64748B');
      grad.addColorStop(0.5, '#F8FAFC');
      grad.addColorStop(1, '#334155');
      ctx.fillStyle = grad;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(R - 4, -ph / 2, pw, ph, 4);
      } else {
        ctx.rect(R - 4, -ph / 2, pw, ph);
      }
      ctx.fill();
      ctx.restore();
    });
    ctx.restore();

    // Caixa externa em aço polido de alta precisão
    const caseGrad = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
    caseGrad.addColorStop(0, '#FFFFFF');
    caseGrad.addColorStop(0.22, '#CBD5E1');
    caseGrad.addColorStop(0.45, '#F8FAFC');
    caseGrad.addColorStop(0.72, '#64748B');
    caseGrad.addColorStop(1, '#CBD5E1');
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fillStyle = caseGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.18)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Bisel taquimétrico azul-marinho profundo (sofisticado)
    const bezelGrad = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
    bezelGrad.addColorStop(0, '#1E3A8A');
    bezelGrad.addColorStop(0.5, '#0F172A');
    bezelGrad.addColorStop(1, '#1E293B');
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.92, 0, Math.PI * 2);
    ctx.fillStyle = bezelGrad;
    ctx.fill();

    // Mostrador prata-porcelana sunburst com sombra interna realista
    const dialGrad = ctx.createRadialGradient(cx - R * 0.18, cy - R * 0.22, R * 0.04, cx, cy, R * 0.85);
    dialGrad.addColorStop(0, '#FFFFFF');
    dialGrad.addColorStop(0.72, '#F1F5F9');
    dialGrad.addColorStop(1, '#CBD5E1');
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.835, 0, Math.PI * 2);
    ctx.fillStyle = dialGrad;
    ctx.fill();

    // Anel interno de minutos
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.78, 0, Math.PI * 2);
    ctx.stroke();

    // 60 marcações e 12 bastões metálicos facetados (sem marca no mostrador!)
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
      const isHour = i % 5 === 0;
      const isQuarter = i % 15 === 0;
      const rIn = isQuarter ? R * 0.65 : (isHour ? R * 0.69 : R * 0.745);
      const rOut = R * 0.795;

      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
      ctx.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
      ctx.strokeStyle = isQuarter ? '#0F172A' : (isHour ? '#334155' : 'rgba(71, 85, 105, 0.45)');
      ctx.lineWidth = isQuarter ? 3.2 : (isHour ? 2.1 : 0.9);
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    // Dois subdials de cronógrafo (9h e 3h) + subdial inferior (6h)
    [
      { x: cx - R * 0.34, y: cy, ang: progress * Math.PI * 3 },
      { x: cx + R * 0.34, y: cy, ang: progress * Math.PI * 1.5 },
      { x: cx, y: cy + R * 0.35, ang: progress * Math.PI * 8 }
    ].forEach((sd) => {
      const sr = R * 0.175;
      ctx.beginPath();
      ctx.arc(sd.x, sd.y, sr, 0, Math.PI * 2);
      ctx.fillStyle = '#E2E8F0';
      ctx.fill();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(sd.x, sd.y);
      ctx.lineTo(sd.x + Math.cos(sd.ang - Math.PI / 2) * (sr * 0.74), sd.y + Math.sin(sd.ang - Math.PI / 2) * (sr * 0.74));
      ctx.strokeStyle = '#1D4ED8';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(sd.x, sd.y, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = '#0F172A';
      ctx.fill();
    });

    // Ponteiros 100% fluidos sincronizados ao scroll
    const totalSeconds = progress * 180 + Math.sin(timeSec * 0.6) * 0.15;
    const secAngle = (totalSeconds / 60) * Math.PI * 2 - Math.PI / 2;
    const minAngle = ((10 + totalSeconds / 60) / 60) * Math.PI * 2 - Math.PI / 2;
    const hourAngle = ((10 + (10 + totalSeconds / 60) / 60) / 12) * Math.PI * 2 - Math.PI / 2;

    // Sombra suave dos ponteiros
    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.24)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 3;

    // Horas
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(hourAngle);
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(-12, -4);
    ctx.lineTo(R * 0.44, -2.5);
    ctx.lineTo(R * 0.5, 0);
    ctx.lineTo(R * 0.44, 2.5);
    ctx.lineTo(-12, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Minutos
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(minAngle);
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(-15, -3);
    ctx.lineTo(R * 0.65, -1.8);
    ctx.lineTo(R * 0.72, 0);
    ctx.lineTo(R * 0.65, 1.8);
    ctx.lineTo(-15, 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Segundos clínico azul-cobalto
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(secAngle);
    ctx.strokeStyle = '#2563EB';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-R * 0.18, 0);
    ctx.lineTo(R * 0.76, 0);
    ctx.stroke();
    ctx.fillStyle = '#2563EB';
    ctx.beginPath();
    ctx.arc(R * 0.58, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();

    // Eixo central metálico
    ctx.beginPath();
    ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    // Reflexo diagonal cristalino de safira
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.835, 0, Math.PI * 2);
    ctx.clip();
    const glassGrad = ctx.createLinearGradient(cx - R, cy - R, cx + R * 0.45, cy + R * 0.35);
    glassGrad.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
    glassGrad.addColorStop(0.42, 'rgba(255, 255, 255, 0.08)');
    glassGrad.addColorStop(0.45, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = glassGrad;
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    ctx.restore();

    return totalSeconds;
  }

  /* ==========================================================================
   * 3. MONITOR MULTIPARAMÉTRICO DO ATO 3 (ECG + SINAIS VITAIS DINÂMICOS)
   * ========================================================================== */
  const RISK_CONFIG = [
    { level: 1, name: 'Emergência', color: '#E11D48', bpm: 138, spo2: '89%', bp: '85/50', speed: 2.35, amp: 1.0, bandText: 'RISCO 1 · EMERGÊNCIA' },
    { level: 2, name: 'Muito urgente', color: '#EA580C', bpm: 114, spo2: '93%', bp: '100/65', speed: 1.85, amp: 0.86, bandText: 'RISCO 2 · MUITO URGENTE' },
    { level: 3, name: 'Urgente', color: '#D97706', bpm: 96, spo2: '96%', bp: '130/85', speed: 1.45, amp: 0.76, bandText: 'RISCO 3 · URGENTE' },
    { level: 4, name: 'Pouco urgente', color: '#16A34A', bpm: 78, spo2: '98%', bp: '122/78', speed: 1.15, amp: 0.68, bandText: 'RISCO 4 · POUCO URGENTE' },
    { level: 5, name: 'Não urgente', color: '#2563EB', bpm: 68, spo2: '99%', bp: '118/76', speed: 0.95, amp: 0.62, bandText: 'RISCO 5 · NÃO URGENTE' }
  ];

  function renderTriageECG(canvas, riskIdx, timeSec) {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || 440;
    const h = canvas.clientHeight || 98;
    if (canvas.width !== Math.round(w * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 20) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += 20) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    const cfg = RISK_CONFIG[riskIdx] || RISK_CONFIG[0];
    const midY = h * 0.56;

    ctx.beginPath();
    for (let x = 0; x <= w; x += 2) {
      const cycle = ((x / w) * (1.9 + cfg.speed * 0.55) - timeSec * cfg.speed * 0.45) % 1;
      const p = cycle < 0 ? cycle + 1 : cycle;
      let v = 0;
      if (p > 0.16 && p < 0.24) v = 5 * Math.sin(((p - 0.16) / 0.08) * Math.PI);
      else if (p > 0.34 && p < 0.37) v = -8 * Math.sin(((p - 0.34) / 0.03) * Math.PI);
      else if (p >= 0.37 && p < 0.41) v = 38 * cfg.amp * Math.sin(((p - 0.37) / 0.04) * Math.PI);
      else if (p >= 0.41 && p < 0.45) v = -18 * cfg.amp * Math.sin(((p - 0.41) / 0.04) * Math.PI);
      else if (p > 0.55 && p < 0.68) v = 10 * cfg.amp * Math.sin(((p - 0.55) / 0.13) * Math.PI);

      const y = midY - v;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }

    ctx.strokeStyle = cfg.color;
    ctx.lineWidth = 2.4;
    ctx.shadowColor = cfg.color;
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

/* ==========================================================================
   * 4. MOTOR DO SITE INSTITUCIONAL (5 ATOS LIMPOS, ZERO SOBREPOSIÇÃO,
   *    PARTÍCULAS 3D DISTINTAS EM CADA CENA + MENU HAMBÚRGUER NO TOPO)
   * ========================================================================== */
  class InstitutionalStory {
    constructor(onOpenPortal, onDirectEnv) {
      this.onOpenPortal = onOpenPortal;
      this.onDirectEnv = onDirectEnv;
      this.active = true;
      this.rafId = null;
      this.time = 0;
      this.rawProgress = 0;
      this.smoothProgress = 0;
      this.particles = [];
      this.lastHeaderY = 0;
      this.morphMetrics = null;
    }

    init() {
      this.track = document.getElementById('story-track');
      this.viewport = document.getElementById('story-viewport');
      this.canvas = document.getElementById('story-canvas');
      if (!this.track || !this.canvas) return;
      this.ctx = this.canvas.getContext('2d');

      this.scenes = {
        hero: document.getElementById('scene-hero'),
        time: document.getElementById('scene-time'),
        risk: document.getElementById('scene-risk'),
        arch: document.getElementById('scene-arch'),
        finale: document.getElementById('scene-finale')
      };

      this.chronoCanvas = document.getElementById('chronograph-canvas');
      this.ecgCanvas = document.getElementById('triage-ecg-canvas');

      // 960 partículas 3D com coordenadas pré-calculadas para 5 formações distintas
      const count = 960;
      const golden = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < count; i++) {
        const y = 1 - (i / (count - 1)) * 2;
        const rad = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = golden * i;
        const col = i % 48;
        const row = Math.floor(i / 48);
        const torusU = (i / count) * Math.PI * 2;
        const torusV = ((i * 11) % count) / count * Math.PI * 2;

        this.particles.push({
          sx: Math.cos(theta) * rad,
          sy: y,
          sz: Math.sin(theta) * rad,
          gx: (col / 47 - 0.5) * 2.35,
          gz: (row / 19 - 0.5) * 1.9,
          tu: torusU,
          tv: torusV,
          cluster: i % 4,
          helixT: (i / count) * Math.PI * 6,
          helixStrand: i % 2 === 0 ? 1 : -1,
          seed: Math.random() * Math.PI * 2,
          tone: i % 3 === 0 ? 1 : (i % 3 === 1 ? 0.62 : 0.28)
        });
      }

      // Menu hambúrguer de capítulos no topo (ao lado de Login)
      const menuBtn = document.getElementById('header-menu-btn');
      const dropdown = document.getElementById('chapter-dropdown');
      const closeMenu = () => {
        if (menuBtn) {
          menuBtn.classList.remove('open');
          menuBtn.setAttribute('aria-expanded', 'false');
        }
        if (dropdown) dropdown.classList.remove('open');
      };

      if (menuBtn && dropdown) {
        menuBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const isOpen = dropdown.classList.toggle('open');
          menuBtn.classList.toggle('open', isOpen);
          menuBtn.setAttribute('aria-expanded', String(isOpen));
        });
        document.addEventListener('click', (e) => {
          if (!dropdown.contains(e.target) && e.target !== menuBtn) closeMenu();
        });
      }

      document.querySelectorAll('.chapter-dot').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
          e.preventDefault();
          const targetP = parseFloat(btn.getAttribute('data-progress') || '0');
          const maxScroll = this.track.offsetHeight - window.innerHeight;
          closeMenu();
          window.scrollTo({ top: Math.round(targetP * maxScroll), behavior: 'smooth' });
        });
      });

      window.addEventListener('resize', () => {
        this._resize();
        this._measureMorph();
      });

      this._resize();
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => this._measureMorph());
      }
      this._measureMorph();
      this.start();
    }

    _resize() {
      if (!this.canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = window.innerWidth * dpr;
      this.canvas.height = window.innerHeight * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    _measureMorph() {
      const garrid = document.getElementById('morph-garrid');
      const eAnchor = document.getElementById('morph-e-anchor');
      const rAnchor = document.getElementById('morph-r-anchor');
      const eTail = document.getElementById('morph-e-tail');
      const rTail = document.getElementById('morph-r-tail');
      if (!garrid || !eAnchor || !rAnchor || !eTail || !rTail) return;

      const prevEMax = eTail.style.maxWidth;
      const prevRMax = rTail.style.maxWidth;
      eTail.style.maxWidth = 'none';
      rTail.style.maxWidth = 'none';

      const gW = garrid.offsetWidth;
      const eW = eAnchor.offsetWidth;
      const rW = rAnchor.offsetWidth;
      const eTailW = eTail.scrollWidth;
      const rTailW = rTail.scrollWidth;
      const lineH = eAnchor.offsetHeight || 92;

      eTail.style.maxWidth = prevEMax || '0px';
      rTail.style.maxWidth = prevRMax || '0px';

      if (gW > 10 && eW > 5 && rW > 5) {
        this.morphMetrics = { gW, eW, rW, eTailW, rTailW, lineH };
      }
    }

    start() {
      this.active = true;
      this._resize();
      this._measureMorph();
      const maxScroll = Math.max(1, (this.track ? this.track.offsetHeight : window.innerHeight * 9.8) - window.innerHeight);
      const scrollY = window.scrollY || window.pageYOffset || 0;
      this.rawProgress = clamp(scrollY / maxScroll, 0, 1);
      this.smoothProgress = this.rawProgress;
      if (!this.rafId) this._tick();
    }

    stop() {
      this.active = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    /**
     * Janela de deslizamento ESTRITAMENTE ISOLADA (exitEnd <= próximo enterStart):
     * Garante matematicamente ZERO sobreposição de textos ao rolar para baixo OU para cima!
     */
    _computeStrictSlide(p, enterStart, enterEnd, exitStart, exitEnd) {
      const vh = window.innerHeight || 760;
      if (p <= enterStart || p >= exitEnd) {
        return { visible: false, opacity: 0, y: p <= enterStart ? vh * 0.55 : -vh * 0.55 };
      }
      if (p < enterEnd) {
        const t = easeOutCubic(invLerp(enterStart, enterEnd, p));
        return { visible: t > 0.02, opacity: clamp(t * 1.15, 0, 1), y: (1 - t) * (vh * 0.42) };
      }
      if (p > exitStart) {
        const t = easeInOutCubic(invLerp(exitStart, exitEnd, p));
        const op = clamp(1 - t * 1.25, 0, 1);
        return { visible: op > 0.02, opacity: op, y: -t * (vh * 0.45) };
      }
      return { visible: true, opacity: 1, y: 0 };
    }

    _tick() {
      if (!this.active) return;
      this.time += 0.016;

      const maxScroll = Math.max(1, this.track.offsetHeight - window.innerHeight);
      const scrollY = window.scrollY || window.pageYOffset || 0;
      this.rawProgress = clamp(scrollY / maxScroll, 0, 1);

      const reduced = document.body.classList.contains('reduced-motion');
      this.smoothProgress = reduced ? this.rawProgress : lerp(this.smoothProgress, this.rawProgress, 0.11);

      const p = this.smoothProgress;

      // Cabeçalho auto-hide suave (e fecha dropdown se esconder)
      const header = document.getElementById('site-header');
      const dropdown = document.getElementById('chapter-dropdown');
      const menuBtn = document.getElementById('header-menu-btn');
      if (header) {
        if (scrollY > 56 && scrollY > this.lastHeaderY + 2) {
          header.classList.add('header-hidden');
          if (dropdown) dropdown.classList.remove('open');
          if (menuBtn) menuBtn.classList.remove('open');
        } else if (scrollY < this.lastHeaderY - 4 || scrollY <= 40) {
          header.classList.remove('header-hidden');
        }
        header.classList.remove('theme-dark');
        const lockup = header.querySelector('.brand-lockup');
        if (lockup) lockup.classList.remove('on-dark');
      }
      this.lastHeaderY = scrollY;

      this.viewport.style.backgroundColor = '#FFFFFF';
      this.viewport.classList.remove('is-dark');

      this._renderBackdrop(p);
      this._updateHeroAndMorph(p);
      this._updateTimeScene(p);
      this._updateRiskScene(p);
      this._updateArchScene(p);
      this._updateFinaleScene(p);
      this._updateChapterMenu(p);

      this.rafId = requestAnimationFrame(() => this._tick());
    }

    _renderBackdrop(p) {
      const ctx = this.ctx;
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      // 5 formações 3D claramente diferentes e vivas ao longo do scroll:
      // 1. Abertura -> Oceano 3D -> Esfera orgânica (0.00 - 0.39)
      // 2. Tempo    -> Anéis orbitais inclinados ao redor do cronógrafo (0.40 - 0.60)
      // 3. Urgência -> Dupla hélice biomédica pulsante atravessando a tela (0.60 - 0.78)
      // 4. Estruturas -> Constelação 3D em 4 polos conectados girando (0.78 - 0.91)
      // 5. Encerramento -> Toroide/Portal 3D INTENSO e luminoso (0.91 - 1.00)
      const toSphere = easeInOutCubic(invLerp(0.03, 0.14, p));
      const toOrbit = easeInOutCubic(invLerp(0.37, 0.44, p));
      const toHelix = easeInOutCubic(invLerp(0.58, 0.65, p));
      const toConstellation = easeInOutCubic(invLerp(0.76, 0.83, p));
      const toFinaleTorus = easeInOutCubic(invLerp(0.90, 0.96, p));

      const cx = w * 0.5;
      const cy = h * 0.5;
      const sphereRadius = Math.min(w, h) * lerp(0.33, 0.37, invLerp(0.14, 0.32, p));
      const rotY = this.time * 0.38 + p * 9.5;
      const rotX = 0.24 + Math.sin(this.time * 0.45) * 0.12;
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      // Halo sutil que se intensifica no encerramento
      const haloX = lerp(w * 0.5, w * 0.74, toOrbit * (1 - toHelix));
      const haloY = h * 0.5;
      const haloAlpha = lerp(0.065, 0.15, toFinaleTorus);
      const halo = ctx.createRadialGradient(haloX, haloY, 0, haloX, haloY, Math.max(w, h) * 0.48);
      halo.addColorStop(0, `rgba(37, 99, 235, ${haloAlpha.toFixed(3)})`);
      halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);

      // Polos da constelação 3D no Ato 4 (4 estruturas)
      const poles = [
        { x: -w * 0.34, y: -h * 0.18 },
        { x: -w * 0.11, y: h * 0.22 },
        { x: w * 0.12, y: -h * 0.2 },
        { x: w * 0.35, y: h * 0.18 }
      ];

      for (let i = 0; i < this.particles.length; i++) {
        const pt = this.particles[i];

        // 1a. Oceano ondulante 3D na base
        const wave = Math.sin(pt.gx * 3.4 + this.time * 1.45) * 0.14 + Math.cos(pt.gz * 3.8 - this.time * 1.1) * 0.11;
        const ox = pt.gx * w * 0.55;
        const oy = h * 0.34 + wave * 120 + pt.gz * 95;
        const oz = pt.gz * 160;

        // 1b. Esfera orgânica central
        const pulse = 1 + 0.045 * Math.sin(this.time * 1.9 + pt.sy * 5 + pt.seed);
        const x3 = pt.sx * sphereRadius * pulse;
        const y3 = pt.sy * sphereRadius * pulse;
        const z3 = pt.sz * sphereRadius * pulse;
        const rx = x3 * cosY - z3 * sinY;
        const rz1 = x3 * sinY + z3 * cosY;
        const ry = y3 * cosX - rz1 * sinX;
        const rz = y3 * sinX + rz1 * cosX;

        // 2. Anéis orbitais duplos inclinados envolvendo o cronógrafo (Ato 2)
        const ringBand = (i % 3);
        const orbAng = pt.tu + this.time * (0.42 + ringBand * 0.16) * (ringBand === 1 ? -1 : 1);
        const orbR = Math.min(w, h) * (0.28 + ringBand * 0.085);
        const tx = w * 0.23 + Math.cos(orbAng) * orbR;
        const ty = Math.sin(orbAng) * orbR * (0.55 + ringBand * 0.18) + Math.sin(orbAng * 3 + this.time) * 14;
        const tz = Math.sin(orbAng + ringBand) * 150;

        // 3. Dupla Hélice Biomédica / Pulso 3D atravessando a tela (Ato 3)
        const hx = ((pt.tu / (Math.PI * 2)) - 0.5) * w * 1.12;
        const hPhase = pt.helixT + this.time * 2.1;
        const hy = Math.sin(hPhase) * (h * 0.3) * pt.helixStrand + Math.cos(hPhase * 0.5) * 26;
        const hz = Math.cos(hPhase) * 180 * pt.helixStrand;

        // 4. Constelação de 4 Polos 3D girando (Ato 4 — 4 estruturas)
        const pole = poles[pt.cluster];
        const locAng = pt.tu * 2 + this.time * (0.55 + pt.cluster * 0.12);
        const locR = 72 + (i % 7) * 16 + Math.sin(this.time * 2 + pt.seed) * 14;
        const kx = pole.x + Math.cos(locAng) * locR;
        const ky = pole.y + Math.sin(locAng) * locR * 0.72;
        const kz = Math.sin(locAng * 1.5 + pt.seed) * 140;

        // 5. Toroide 3D intenso, vibrante e expansivo no Encerramento (Ato 5)
        const majorR = Math.min(w, h) * (0.4 + 0.05 * Math.sin(this.time * 1.4));
        const minorR = Math.min(w, h) * (0.14 + 0.04 * Math.cos(this.time * 1.9 + pt.tu * 4));
        const u = pt.tu + this.time * 0.62;
        const v = pt.tv + this.time * 1.15;
        const torX = (majorR + minorR * Math.cos(v)) * Math.cos(u);
        const torY = (majorR + minorR * Math.cos(v)) * Math.sin(u) * 0.72;
        const torZ = minorR * Math.sin(v) * 1.65;

        let fx = lerp(ox, rx, toSphere);
        let fy = lerp(oy, ry, toSphere);
        let fz = lerp(oz, rz, toSphere);

        if (toOrbit > 0) {
          fx = lerp(fx, tx, toOrbit);
          fy = lerp(fy, ty, toOrbit);
          fz = lerp(fz, tz, toOrbit);
        }
        if (toHelix > 0) {
          fx = lerp(fx, hx, toHelix);
          fy = lerp(fy, hy, toHelix);
          fz = lerp(fz, hz, toHelix);
        }
        if (toConstellation > 0) {
          fx = lerp(fx, kx, toConstellation);
          fy = lerp(fy, ky, toConstellation);
          fz = lerp(fz, kz, toConstellation);
        }
        if (toFinaleTorus > 0) {
          fx = lerp(fx, torX, toFinaleTorus);
          fy = lerp(fy, torY, toFinaleTorus);
          fz = lerp(fz, torZ, toFinaleTorus);
        }

        const fov = 760;
        const scale = fov / (fov + fz + 240);
        const px = cx + fx * scale;
        const py = cy + fy * scale;
        if (px < -14 || px > w + 14 || py < -14 || py > h + 14) continue;

        const depthAlpha = clamp((scale - 0.48) * 1.38, 0.16, 0.96);
        const baseRad = lerp(1.4, 2.35, toFinaleTorus);
        const radius = Math.max(1.1, (baseRad + pt.tone * 1.55) * scale);

        // Intensidade equilibrada durante leitura e vibrante no Encerramento!
        const midStrength = 0.44;
        const finaleBoost = lerp(0.74, 0.98, toFinaleTorus);
        const sceneStrength = toOrbit > 0 ? lerp(midStrength, finaleBoost, toFinaleTorus) : 0.74;
        const alpha = Math.min(0.96, depthAlpha * sceneStrength);

        const c = pt.tone > 0.8 ? `rgba(29, 78, 216, ${alpha.toFixed(3)})` :
                  pt.tone > 0.4 ? `rgba(37, 99, 235, ${(alpha * 0.88).toFixed(3)})` :
                                  `rgba(100, 116, 139, ${(alpha * 0.68).toFixed(3)})`;
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _updateHeroAndMorph(p) {
      const scene = this.scenes.hero;
      const introUi = document.getElementById('hero-intro-ui');
      const anchor = scene ? scene.querySelector('.morph-anchor') : null;
      const garridEl = document.getElementById('morph-garrid');
      const lineE = document.getElementById('morph-line-e');
      const lineR = document.getElementById('morph-line-r');
      const eTail = document.getElementById('morph-e-tail');
      const rTail = document.getElementById('morph-r-tail');
      const caption = document.getElementById('morph-caption');

      const vh = window.innerHeight || 760;
      // Sai COMPLETAMENTE até p = 0.405 (antes do Ato 2 iniciar em 0.415 -> ZERO sobreposição!)
      const heroExit = easeInOutCubic(invLerp(0.34, 0.405, p));
      const sceneOpacity = clamp(1 - heroExit * 1.35, 0, 1);
      scene.style.opacity = sceneOpacity.toFixed(3);
      scene.style.visibility = sceneOpacity > 0.01 ? 'visible' : 'hidden';
      scene.style.transform = `translate3d(0, ${(-heroExit * vh * 0.48).toFixed(1)}px, 0)`;
      scene.classList.toggle('interactive', p < 0.085);

      if (introUi) {
        const uiFade = 1 - easeOutCubic(invLerp(0.015, 0.075, p));
        introUi.style.opacity = uiFade.toFixed(3);
        introUi.style.transform = `translate3d(0, ${(1 - uiFade) * 24}px, 0)`;
      }

      if (!this.morphMetrics || this.morphMetrics.gW < 10) this._measureMorph();
      if (!this.morphMetrics || !garridEl || !lineE || !lineR) return;
      const { gW, eW, rW, eTailW, rTailW, lineH } = this.morphMetrics;

      const tDissolve = easeInOutCubic(invLerp(0.05, 0.14, p));
      const tStack = easeInOutCubic(invLerp(0.14, 0.21, p));
      const tExpand = easeInOutCubic(invLerp(0.21, 0.295, p));
      const tCaption = easeOutCubic(invLerp(0.27, 0.315, p)) * (1 - clamp(invLerp(0.33, 0.36, p), 0, 1));

      const totalInitialW = gW + eW + rW;
      const gStartX = -totalInitialW / 2;
      const eStartX = gStartX + gW;
      const rStartX = eStartX + eW;

      const erPairW = eW + rW;
      const eCenterPairX = -erPairW / 2;
      const rCenterPairX = eCenterPairX + eW;

      const curETailW = eTailW * tExpand;
      const curRTailW = rTailW * tExpand;

      const eStackedX = -(eW + curETailW) / 2;
      const rStackedX = -(rW + curRTailW) / 2;

      const eX = lerp(lerp(eStartX, eCenterPairX, tDissolve), eStackedX, tStack);
      const rX = lerp(lerp(rStartX, rCenterPairX, tDissolve), rStackedX, tStack);

      const verticalOffset = lineH * 0.58 * tStack;
      const scaleGrow = lerp(1, 1.1, easeOutCubic(invLerp(0.05, 0.28, p)));

      if (anchor) anchor.style.transform = `scale(${scaleGrow.toFixed(4)})`;

      const gX = gStartX - tDissolve * 150;
      garridEl.style.opacity = (1 - tDissolve).toFixed(3);
      garridEl.style.transform = `translate3d(${gX.toFixed(1)}px, -50%, 0)`;

      lineE.style.transform = `translate3d(${eX.toFixed(1)}px, calc(-50% - ${verticalOffset.toFixed(1)}px), 0)`;
      eTail.style.maxWidth = `${curETailW.toFixed(1)}px`;

      lineR.style.transform = `translate3d(${rX.toFixed(1)}px, calc(-50% + ${verticalOffset.toFixed(1)}px), 0)`;
      rTail.style.maxWidth = `${curRTailW.toFixed(1)}px`;

      const eChars = eTail.querySelectorAll('.morph-tail-char');
      eChars.forEach((ch, idx) => {
        const ct = easeOutCubic(invLerp(idx / eChars.length * 0.7, (idx + 1) / eChars.length, tExpand));
        ch.style.opacity = ct.toFixed(3);
        ch.style.transform = `translateY(${(1 - ct) * 18}px)`;
      });

      const rChars = rTail.querySelectorAll('.morph-tail-char');
      rChars.forEach((ch, idx) => {
        const ct = easeOutCubic(invLerp(idx / rChars.length * 0.7, (idx + 1) / rChars.length, tExpand));
        ch.style.opacity = ct.toFixed(3);
        ch.style.transform = `translateY(${(1 - ct) * 18}px)`;
      });

      if (caption) caption.style.opacity = tCaption.toFixed(3);
    }

    _updateTimeScene(p) {
      const scene = this.scenes.time;
      // Estritamente entre 0.415 e 0.595 (zero choque com Ato 1 nem Ato 3)
      const w = this._computeStrictSlide(p, 0.415, 0.465, 0.555, 0.595);
      scene.style.opacity = w.opacity.toFixed(3);
      scene.style.visibility = w.visible ? 'visible' : 'hidden';
      scene.style.transform = `translate3d(0, ${w.y.toFixed(1)}px, 0)`;

      if (w.visible) {
        const localP = invLerp(0.42, 0.58, p);
        const seconds = renderChronograph(this.chronoCanvas, localP, this.time);

        scene.querySelectorAll('.time-step-item').forEach((el, idx) => {
          el.classList.toggle('revealed', localP > 0.14 + idx * 0.22);
        });

        const readout = document.getElementById('chrono-seconds-val');
        if (readout) {
          const mins = Math.floor(seconds / 60);
          const secs = Math.floor(seconds % 60);
          const ms = Math.floor((seconds % 1) * 100);
          readout.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(2, '0')}`;
        }
      }
    }

    _updateRiskScene(p) {
      const scene = this.scenes.risk;
      // Estritamente entre 0.605 e 0.785
      const w = this._computeStrictSlide(p, 0.605, 0.65, 0.745, 0.785);
      scene.style.opacity = w.opacity.toFixed(3);
      scene.style.visibility = w.visible ? 'visible' : 'hidden';
      scene.style.transform = `translate3d(0, ${w.y.toFixed(1)}px, 0)`;

      if (w.visible) {
        const localP = invLerp(0.62, 0.76, p);
        const activeIdx = clamp(Math.floor(localP * 5), 0, 4);
        const cfg = RISK_CONFIG[activeIdx];

        const device = document.getElementById('clinical-triage-device');
        if (device) device.style.setProperty('--active-risk-color', cfg.color);

        const bpmEl = document.getElementById('triage-bpm-val');
        const bpmBig = document.getElementById('vital-bpm');
        const spo2Big = document.getElementById('vital-spo2');
        const bpBig = document.getElementById('vital-bp');
        const bandTextEl = document.getElementById('wristband-label-text');
        const strapEl = document.getElementById('wristband-strap');

        if (bpmEl) bpmEl.textContent = `NÍVEL ${cfg.level}`;
        if (bpmBig) { bpmBig.textContent = cfg.bpm; bpmBig.style.color = cfg.color; }
        if (spo2Big) spo2Big.textContent = cfg.spo2;
        if (bpBig) bpBig.textContent = cfg.bp;
        if (bandTextEl) bandTextEl.textContent = cfg.bandText;
        if (strapEl) {
          const microScale = 1 + Math.sin(localP * Math.PI * 5) * 0.015;
          strapEl.style.transform = `scale(${microScale.toFixed(3)})`;
        }

        scene.querySelectorAll('.risk-story-item').forEach((item, idx) => {
          item.classList.toggle('active', idx === activeIdx);
        });

        renderTriageECG(this.ecgCanvas, activeIdx, this.time);
      }
    }

    _updateArchScene(p) {
      const scene = this.scenes.arch;
      // Estritamente entre 0.795 e 0.915
      const w = this._computeStrictSlide(p, 0.795, 0.835, 0.88, 0.915);
      scene.style.opacity = w.opacity.toFixed(3);
      scene.style.visibility = w.visible ? 'visible' : 'hidden';
      scene.style.transform = `translate3d(0, ${w.y.toFixed(1)}px, 0)`;

      if (w.visible) {
        const localP = invLerp(0.80, 0.885, p);
        scene.querySelectorAll('.arch-pillar').forEach((card, idx) => {
          card.classList.toggle('active', localP >= idx * 0.16);
        });
      }
    }

    _updateFinaleScene(p) {
      const scene = this.scenes.finale;
      const vh = window.innerHeight || 760;
      // Inicia apenas em 0.925 (depois que o Ato 4 já saiu 100%)
      if (p <= 0.925) {
        scene.style.opacity = '0';
        scene.style.visibility = 'hidden';
        scene.classList.remove('interactive');
        return;
      }
      const enter = easeOutCubic(invLerp(0.925, 0.975, p));
      const y = (1 - enter) * (vh * 0.38);
      const opacity = clamp(enter * 1.15, 0, 1);

      scene.style.opacity = opacity.toFixed(3);
      scene.style.visibility = opacity > 0.01 ? 'visible' : 'hidden';
      scene.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
      scene.classList.toggle('interactive', enter > 0.45);
    }

    _updateChapterMenu(p) {
      let activeIdx = 0;
      if (p >= 0.92) activeIdx = 4;
      else if (p >= 0.79) activeIdx = 3;
      else if (p >= 0.60) activeIdx = 2;
      else if (p >= 0.41) activeIdx = 1;

      document.querySelectorAll('.chapter-dot').forEach((dot, idx) => {
        dot.classList.toggle('active', idx === activeIdx);
      });
    }
  }

  global.GarridPortal = PortalController;
  global.GarridInstitutional = InstitutionalStory;
})(typeof window !== 'undefined' ? window : globalThis);
