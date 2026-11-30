/**
 * ============================================================================
 * GARRIDER — EMERGENCY ROOM (SIGAE WEB)
 * Módulo: Controlador Principal da Aplicação (Roteamento dos 4 Ambientes,
 *         Sincronização em Tempo Real entre Janelas, Histórico real Voltar/Avançar,
 *         Toasts e Confirmações)
 * ============================================================================
 */

(function (global) {
  'use strict';

  const ENV_LABELS = {
    institutional: 'Site Institucional',
    admin: 'Administração',
    engineering: 'Engenharia e TI',
    docs: 'Documentação'
  };

  const VALID_ADMIN_TABS = new Set(['overview', 'patients', 'doctors', 'queue', 'active', 'history']);

  const CHAPTER_PROGRESS = { '01': 0, '02': 0.49, '03': 0.69, '04': 0.84, '05': 0.985 };

  function isNewTabClick(e) {
    return !!(e && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0));
  }

  function parseRouteFromHash(rawHash) {
    const clean = String(rawHash || '').replace(/^#\/?/, '').trim();
    if (!clean) return { env: 'institutional', adminTab: null, openPortal: false, chapter: null };
    const parts = clean.split('/');
    if (parts[0] === 'portal' || parts[0] === 'login') {
      return { env: 'institutional', adminTab: null, openPortal: true, chapter: null };
    }
    const env = ENV_LABELS[parts[0]] ? parts[0] : 'institutional';
    const adminTab = env === 'admin' && parts[1] && VALID_ADMIN_TABS.has(parts[1]) ? parts[1] : null;
    const chapter = env === 'institutional' && parts[1] && CHAPTER_PROGRESS[parts[1]] !== undefined ? parts[1] : null;
    return { env, adminTab, openPortal: false, chapter };
  }

  function showToast(message, type = 'info') {
    const stack = document.getElementById('toast-stack');
    if (!stack) return;
    const item = document.createElement('div');
    item.className = 'toast-item ' + (type === 'error' ? 'error' : (type === 'success' ? 'success' : ''));
    item.textContent = message;
    stack.appendChild(item);
    setTimeout(() => {
      item.style.opacity = '0';
      item.style.transform = 'translateY(10px)';
      item.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
      setTimeout(() => item.remove(), 320);
    }, 3800);
  }

  function showConfirm(title, message, onApprove) {
    const backdrop = document.getElementById('confirm-backdrop');
    const titleEl = document.getElementById('confirm-title');
    const msgEl = document.getElementById('confirm-message');
    const okBtn = document.getElementById('confirm-ok-btn');
    const cancelBtn = document.getElementById('confirm-cancel-btn');
    if (!backdrop || !okBtn || !cancelBtn) {
      if (typeof onApprove === 'function') onApprove();
      return;
    }

    titleEl.textContent = title;
    msgEl.textContent = message;
    backdrop.classList.remove('hidden');

    const cleanup = () => {
      backdrop.classList.add('hidden');
      okBtn.onclick = null;
      cancelBtn.onclick = null;
    };

    okBtn.onclick = () => {
      cleanup();
      if (typeof onApprove === 'function') onApprove();
    };
    cancelBtn.onclick = cleanup;
  }

  class GarridApp {
    constructor() {
      this.currentEnv = 'institutional';
      this.savedScrollByEnv = { institutional: 0, admin: 0, engineering: 0, docs: 0 };
      this.engine = new global.SIGAEEngine();
      this.engine.enableCrossTabSync();
      this.engine.loadSharedStateOrSeed();

      const helpers = { toast: showToast, confirm: showConfirm };
      this.portal = new global.GarridPortal((env, opts) => this.navigate(env, opts));
      this.institutional = new global.GarridInstitutional(
        () => this.portal.open(),
        (env) => this.navigate(env)
      );
      this.admin = new global.GarridAdmin(this.engine, helpers);
      this.engineering = new global.GarridEngineering(this.engine, helpers);
      this.docs = new global.GarridDocs(this.engine, helpers);
    }

    init() {
      this.portal.init();
      this.institutional.init();
      this.admin.init();
      this.engineering.init();
      this.docs.init();

      const brandBtn = document.getElementById('header-brand-btn');
      if (brandBtn) {
        brandBtn.addEventListener('click', (e) => {
          if (isNewTabClick(e)) return;
          e.preventDefault();
          this.savedScrollByEnv.institutional = 0;
          this.navigate('institutional');
        });
      }

      const loginBtn = document.getElementById('header-login-btn');
      if (loginBtn) {
        loginBtn.addEventListener('click', (e) => {
          if (isNewTabClick(e)) return;
          e.preventDefault();
          this.portal.open();
        });
      }

      const homeBtn = document.getElementById('header-home-btn');
      if (homeBtn) {
        homeBtn.addEventListener('click', (e) => {
          if (isNewTabClick(e)) return;
          e.preventDefault();
          this.navigate('institutional');
        });
      }

      document.querySelectorAll('[data-open-portal]').forEach((el) => {
        el.addEventListener('click', (e) => {
          if (isNewTabClick(e)) return;
          e.preventDefault();
          this.portal.open();
        });
      });
      document.querySelectorAll('[data-go-env]').forEach((el) => {
        el.addEventListener('click', (e) => {
          if (isNewTabClick(e)) return;
          e.preventDefault();
          this.navigate(el.getAttribute('data-go-env'));
        });
      });

      const motionToggle = document.getElementById('portal-reduce-motion');
      if (motionToggle) {
        motionToggle.addEventListener('click', () => {
          const isReduced = document.body.classList.toggle('reduced-motion');
          motionToggle.textContent = isReduced ? 'Animações: Reduzidas' : 'Animações: Completas';
          showToast(isReduced ? 'Modo de redução de movimento ativado.' : 'Animações cinematográficas restauradas.');
        });
      }

      // Lê a rota inicial da URL (ex.: abrir diretamente #admin/doctors, #engineering, #portal ou #docs em nova guia!)
      const initialRoute = parseRouteFromHash(window.location.hash);
      if (initialRoute.adminTab) {
        this.admin.activeTab = initialRoute.adminTab;
      }
      const initialHash = initialRoute.openPortal
        ? '#portal'
        : (initialRoute.env === 'admin' && initialRoute.adminTab
            ? '#admin/' + initialRoute.adminTab
            : (initialRoute.chapter ? '#institutional/' + initialRoute.chapter : '#' + initialRoute.env));

      try {
        history.replaceState(
          { env: initialRoute.env, adminTab: initialRoute.adminTab || (initialRoute.env === 'admin' ? this.admin.activeTab : undefined), scrollY: 0 },
          '',
          initialHash
        );
      } catch (e) {}

      // Botão Voltar / Avançar do navegador sem pulos inesperados!
      window.addEventListener('popstate', (event) => {
        // 1. Se o Portal de Login estiver aberto, o Voltar apenas fecha o Login e mantém na página atual
        if (this.portal && this.portal.isOpen) {
          this.portal.close({ fromPopstate: true });
          return;
        }

        // 2. Se o Zoom de Nó na Engenharia estiver aberto, o Voltar apenas fecha o Zoom e mantém em Engenharia!
        if (this.engineering && typeof this.engineering.isSpotlightOpen === 'function' && this.engineering.isSpotlightOpen()) {
          this.engineering._closeNodeSpotlight({ fromPopstate: true });
          return;
        }

        const state = event.state || {};
        const fromHash = parseRouteFromHash(window.location.hash);
        const resolvedEnv = ENV_LABELS[state.env] ? state.env : fromHash.env;
        const resolvedTab = state.adminTab || fromHash.adminTab || 'overview';

        // 3. Se continuar na mesma página (ex.: trocou de aba dentro de Administração)
        if (resolvedEnv === this.currentEnv) {
          if (resolvedEnv === 'admin' && VALID_ADMIN_TABS.has(resolvedTab) && this.admin.activeTab !== resolvedTab) {
            this.admin.switchTab(resolvedTab, { pushHistory: false });
          }
          return;
        }

        const restoreY = typeof state.scrollY === 'number'
          ? state.scrollY
          : (this.savedScrollByEnv[resolvedEnv] || 0);

        if (resolvedEnv === 'admin' && VALID_ADMIN_TABS.has(resolvedTab)) {
          this.admin.activeTab = resolvedTab;
        }

        this.navigate(resolvedEnv, { pushHistory: false, restoreScrollY: restoreY });
      });

      // Cabeçalho auto-hide global: desaparece ao rolar para baixo e reaparece ao subir em TODOS os ambientes!
      this.lastGlobalScrollY = window.scrollY || 0;
      window.addEventListener('scroll', () => {
        const header = document.getElementById('site-header');
        if (!header) return;
        const y = window.scrollY || window.pageYOffset || 0;
        const dropdown = document.getElementById('chapter-dropdown');
        const menuBtn = document.getElementById('header-menu-btn');
        if (y > 64 && y > this.lastGlobalScrollY + 4) {
          header.classList.add('header-hidden');
          if (dropdown) dropdown.classList.remove('open');
          if (menuBtn) menuBtn.classList.remove('open');
        } else if (y < this.lastGlobalScrollY - 4 || y <= 40) {
          header.classList.remove('header-hidden');
        }
        this.lastGlobalScrollY = y;
      }, { passive: true });

      let initialScrollY = 0;
      if (initialRoute.chapter && this.institutional && this.institutional.track) {
        const maxScroll = Math.max(0, this.institutional.track.offsetHeight - window.innerHeight);
        initialScrollY = Math.round(CHAPTER_PROGRESS[initialRoute.chapter] * maxScroll);
      }
      this.navigate(initialRoute.env, { initial: true, pushHistory: false, restoreScrollY: initialScrollY });
      if (initialRoute.openPortal) {
        setTimeout(() => this.portal.open({ fromInitialHash: true }), 40);
      }
    }

    navigate(targetEnv, opts = {}) {
      if (!ENV_LABELS[targetEnv]) return;
      const initial = !!opts.initial;
      const pushHistory = opts.pushHistory !== false;
      const replacePortalHistory = !!opts.replacePortalHistory;

      // Se clicou no mesmo ambiente pelo Login, apenas substitui o estado temporário do Portal sem recarregar
      if (!initial && targetEnv === this.currentEnv) {
        if (replacePortalHistory) {
          try { history.back(); } catch (e) {}
        }
        return;
      }

      // Salva posição atual do scroll antes de sair
      if (!initial) {
        const currentY = window.scrollY || window.pageYOffset || 0;
        this.savedScrollByEnv[this.currentEnv] = currentY;
        if (pushHistory && !replacePortalHistory) {
          try {
            const prevHash = this.currentEnv === 'admin'
              ? '#admin/' + this.admin.activeTab
              : '#' + this.currentEnv;
            history.replaceState(
              { env: this.currentEnv, adminTab: this.currentEnv === 'admin' ? this.admin.activeTab : undefined, scrollY: currentY },
              '',
              prevHash
            );
          } catch (e) {}
        }
      }

      if (!initial && this.currentEnv !== targetEnv) {
        if (this.currentEnv === 'institutional') this.institutional.stop();
        if (this.currentEnv === 'admin') this.admin.deactivate();
        if (this.currentEnv === 'engineering') this.engineering.deactivate();
        if (this.currentEnv === 'docs') this.docs.deactivate();
      }

      this.currentEnv = targetEnv;

      const targetHash = targetEnv === 'admin'
        ? '#admin/' + this.admin.activeTab
        : '#' + targetEnv;

      if (!initial && pushHistory) {
        try {
          const nextState = {
            env: targetEnv,
            adminTab: targetEnv === 'admin' ? this.admin.activeTab : undefined,
            scrollY: 0
          };
          if (replacePortalHistory) {
            // Substitui a entrada temporária do overlay de Login pela página escolhida (Voltar vai direto à página anterior!)
            history.replaceState(nextState, '', targetHash);
          } else {
            history.pushState(nextState, '', targetHash);
          }
        } catch (e) {}
      }

      ['institutional', 'admin', 'engineering', 'docs'].forEach((env) => {
        const el = document.getElementById('env-' + env);
        if (el) el.classList.toggle('hidden', env !== targetEnv);
      });

      document.body.classList.remove('env-institutional', 'env-admin', 'env-engineering', 'env-docs');
      document.body.classList.add('env-' + targetEnv);

      const header = document.getElementById('site-header');
      const lockup = header ? header.querySelector('.brand-lockup') : null;
      const envPill = document.getElementById('header-env-pill');
      const envPillText = document.getElementById('header-env-pill-text');
      const homeBtn = document.getElementById('header-home-btn');
      const menuWrap = document.getElementById('header-menu-wrap');
      const dropdown = document.getElementById('chapter-dropdown');
      const menuBtn = document.getElementById('header-menu-btn');

      if (header) {
        header.classList.remove('header-hidden', 'theme-dark', 'theme-eng');
        if (targetEnv === 'engineering') header.classList.add('theme-eng');
      }
      if (lockup) {
        lockup.classList.remove('on-dark', 'on-eng');
        if (targetEnv === 'engineering') lockup.classList.add('on-eng');
      }
      if (envPill && envPillText) {
        envPill.classList.toggle('hidden', targetEnv === 'institutional');
        envPillText.textContent = ENV_LABELS[targetEnv];
      }
      if (homeBtn) {
        homeBtn.classList.toggle('hidden', targetEnv === 'institutional');
      }
      if (menuWrap) {
        menuWrap.classList.toggle('hidden', targetEnv !== 'institutional');
      }
      if (dropdown) dropdown.classList.remove('open');
      if (menuBtn) menuBtn.classList.remove('open');

      const nextY = typeof opts.restoreScrollY === 'number'
        ? opts.restoreScrollY
        : (targetEnv === 'institutional' ? (this.savedScrollByEnv.institutional || 0) : 0);

      window.scrollTo({ top: nextY, behavior: 'instant' });
      this.lastGlobalScrollY = nextY;

      if (targetEnv === 'institutional') {
        this.institutional.start();
      } else if (targetEnv === 'admin') {
        this.admin.activate();
      } else if (targetEnv === 'engineering') {
        this.engineering.activate();
      } else if (targetEnv === 'docs') {
        this.docs.activate();
      }
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    global.garridApp = new GarridApp();
    global.garridApp.init();
  });
})(window);
