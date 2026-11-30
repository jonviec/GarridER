/**
 * ============================================================================
 * GARRIDER — EMERGENCY ROOM (SIGAE WEB)
 * Módulo: Controlador Principal da Aplicação (Roteamento dos 4 Ambientes,
 *         Histórico real do navegador Voltar/Avançar, Toasts e Confirmações)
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
      this.engine.seedInitialScenario();

      const helpers = { toast: showToast, confirm: showConfirm };
      this.portal = new global.GarridPortal((env) => this.navigate(env));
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
          e.preventDefault();
          this.savedScrollByEnv.institutional = 0;
          this.navigate('institutional');
        });
      }

      const loginBtn = document.getElementById('header-login-btn');
      if (loginBtn) {
        loginBtn.addEventListener('click', () => this.portal.open());
      }

      const homeBtn = document.getElementById('header-home-btn');
      if (homeBtn) {
        homeBtn.addEventListener('click', () => this.navigate('institutional'));
      }

      document.querySelectorAll('[data-open-portal]').forEach((el) => {
        el.addEventListener('click', () => this.portal.open());
      });
      document.querySelectorAll('[data-go-env]').forEach((el) => {
        el.addEventListener('click', () => this.navigate(el.getAttribute('data-go-env')));
      });

      const motionToggle = document.getElementById('portal-reduce-motion');
      if (motionToggle) {
        motionToggle.addEventListener('click', () => {
          const isReduced = document.body.classList.toggle('reduced-motion');
          motionToggle.textContent = isReduced ? 'Animações: Reduzidas' : 'Animações: Completas';
          showToast(isReduced ? 'Modo de redução de movimento ativado.' : 'Animações cinematográficas restauradas.');
        });
      }

      // Suporte nativo ao botão Voltar / Avançar do navegador (History API + hash)
      try {
        history.replaceState({ env: 'institutional', scrollY: 0 }, '', '#institutional');
      } catch (e) {}

      window.addEventListener('popstate', (event) => {
        const stateEnv = event.state && event.state.env;
        const hashEnv = (window.location.hash || '').replace('#', '');
        const resolved = ENV_LABELS[stateEnv] ? stateEnv : (ENV_LABELS[hashEnv] ? hashEnv : 'institutional');
        const restoreY = event.state && typeof event.state.scrollY === 'number'
          ? event.state.scrollY
          : (this.savedScrollByEnv[resolved] || 0);
        this.navigate(resolved, { pushHistory: false, restoreScrollY: restoreY });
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

      this.navigate('institutional', { initial: true, pushHistory: false, restoreScrollY: 0 });
    }

    navigate(targetEnv, opts = {}) {
      if (!ENV_LABELS[targetEnv]) return;
      const initial = !!opts.initial;
      const pushHistory = opts.pushHistory !== false;

      // Salva posição atual do scroll antes de sair (para que Voltar do navegador retorne exatamente ao ponto!)
      if (!initial) {
        const currentY = window.scrollY || window.pageYOffset || 0;
        this.savedScrollByEnv[this.currentEnv] = currentY;
        if (pushHistory) {
          try {
            history.replaceState({ env: this.currentEnv, scrollY: currentY }, '', '#' + this.currentEnv);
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

      if (!initial && pushHistory) {
        try {
          history.pushState({ env: targetEnv, scrollY: 0 }, '', '#' + targetEnv);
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
