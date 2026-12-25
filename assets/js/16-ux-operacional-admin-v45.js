/* ============================================================================
   MODULO 16: UX OPERACIONAL, ADMIN, LIGHTBOX, CHECKLIST MONTAVEL & PADROES v45.0
   - Icones SVG profissionais (substitui emojis ambiguos na navegacao e botoes)
   - Modo Admin protegido por senha (oculta acoes criticas/manutencao do dia a dia)
   - Divisoes oficiais (CH12.1, CH12.2, CH12.3, CH11, SECRETARIA, OUTROS)
   - Mascara automatica de telefone (21)98711-5622 e Caixa Alta em nomes
   - Visualizador Lightbox real para Cartas Sinoticas / PDFs + atalho CHM
   - Diagnostico pre-upload por pasta + progresso visual por pasta
   - Checklist montavel em Tela Cheia (?modo=checklist) + HTML avulso sincronizado
   ============================================================================ */
(function (global) {
  'use strict';

  const SMM_DIVISOES_OFICIAIS = ['CH12.1', 'CH12.2', 'CH12.3', 'CH11', 'SECRETARIA', 'OUTROS'];
  const SMM_DEFAULT_ADMIN_HASH_V45 = '98c3c74913f0fcf016b738db5457f82bb9588e5f2e6b5eabdc62736ed0b58a68'; // sha256('admin122')
  const SMM_ADMIN_HASH_KEY = 'smm_admin_pin_hash_v45';
  const SMM_ADMIN_SESSION_KEY = 'smm_admin_unlocked_v45';
  const SMM_UPLOAD_DIRETO_KEY = 'smm_upload_direto_v45';
  const SMM_CHECKLIST_PING_KEY = 'smm_checklist_ping_v45';

  let smmAdminUnlocked = false;
  try { smmAdminUnlocked = sessionStorage.getItem(SMM_ADMIN_SESSION_KEY) === '1'; } catch (_) {}

  let checklistBc = null;
  try {
    if (typeof BroadcastChannel === 'function') {
      checklistBc = new BroadcastChannel('smm_checklist_sync_v45');
    }
  } catch (_) {}

  /* --------------------------------------------------------------------------
     1. ICONES SVG PROFISSIONAIS (CLEAN STROKE MONOCROMATICO / COLORIDO)
     -------------------------------------------------------------------------- */
  const SMM_ICONS_SVG = {
    checklist: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
    radio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.1 19.1 19"/></svg>',
    flag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>',
    clipboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="13" y2="16"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
    sparkles: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21l1.9-5.7a8.5 8.5 0 1 1 3.8 3.8z"/><path d="M12 7v5"/><path d="M9.5 9.5h5"/></svg>',
    folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',
    alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    wave: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12c2-3 4-3 6 0s4 3 6 0 4-3 6 0"/><path d="M2 17c2-3 4-3 6 0s4 3 6 0 4-3 6 0"/><path d="M2 7c2-3 4-3 6 0s4 3 6 0 4-3 6 0"/></svg>',
    siren: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18v-6a5 5 0 1 1 10 0v6"/><path d="M5 21h14"/><path d="M12 2v2"/><path d="M4.22 7.22l1.42 1.42"/><path d="M19.78 7.22l-1.42 1.42"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    building: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="1"/><line x1="9" y1="6" x2="9" y2="6.01"/><line x1="15" y1="6" x2="15" y2="6.01"/><line x1="9" y1="10" x2="9" y2="10.01"/><line x1="15" y1="10" x2="15" y2="10.01"/><path d="M9 22v-5h6v5"/></svg>',
    graduation: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>',
    package: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    database: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    unlock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>',
    maximize: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>'
  };

  function smmIco(name, extraClass = '') {
    const svg = SMM_ICONS_SVG[name] || SMM_ICONS_SVG.check;
    return `<span class="smm-svg-ico ${extraClass}" aria-hidden="true">${svg}</span>`;
  }

  const NAV_ICON_MAP = {
    btnMainNavBack: 'back',
    navTabChecklist: 'checklist',
    navTabTransmissoes: 'radio',
    navTabBandeiras: 'flag',
    navTabPassagem: 'clipboard',
    navTabRamais: 'phone',
    navTabLimpeza: 'sparkles',
    btnSectionLogin: 'lock',
    secTabArquivos: 'folder',
    secTabAvisos: 'alert',
    secTabMeteoro: 'wave',
    secTabCnpa: 'siren',
    secTabAuditoria: 'search',
    secTabGraficos: 'chart',
    secTabComando: 'shield',
    secTabSecao122: 'building',
    secTabAdestramento: 'graduation',
    secTabAtendimento: 'package',
    secTabUsuarios: 'users',
    secTabTarefas: 'settings',
    secTabHistorico: 'database',
    btnAdminModeToggle: 'shield'
  };

  function limparEmojiInicialHtml(el) {
    if (!el || !el.childNodes) return;
    for (const n of Array.from(el.childNodes)) {
      if (n.nodeType === 3) {
        const cleaned = n.textContent.replace(/^[\s\uFE00-\uFE0F\u200D\p{Extended_Pictographic}⬅✅📡🚩📋📞🧹🔐📂⚠️🌊🚨🔎📊🎖🏛🎓📦👥⚙🗄]+/u, '');
        if (cleaned !== n.textContent) n.textContent = cleaned ? (' ' + cleaned.trimStart()) : '';
      }
    }
  }

  function aplicarIconesProfissionaisV45() {
    if (typeof document === 'undefined') return;
    Object.keys(NAV_ICON_MAP).forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      const icoKey = NAV_ICON_MAP[id];
      const navIco = el.querySelector('.nav-ico');
      if (navIco) {
        if (navIco.dataset.v45SvgApplied === icoKey) return;
        navIco.innerHTML = smmIco(icoKey, 'smm-nav-svg');
        navIco.dataset.v45SvgApplied = icoKey;
        return;
      }
      if (el.dataset.v45SvgApplied === icoKey) return;
      limparEmojiInicialHtml(el);
      const span = document.createElement('span');
      span.className = 'smm-btn-ico-wrap';
      span.innerHTML = smmIco(icoKey, 'smm-nav-svg');
      el.insertBefore(span, el.firstChild);
      el.dataset.v45SvgApplied = icoKey;
    });

    document.querySelectorAll('[data-smm-icon]').forEach(el => {
      const icoKey = el.getAttribute('data-smm-icon');
      if (!icoKey || el.dataset.v45SvgApplied === icoKey) return;
      if (!el.querySelector('.smm-svg-ico')) {
        limparEmojiInicialHtml(el);
        const span = document.createElement('span');
        span.className = 'smm-btn-ico-wrap';
        span.innerHTML = smmIco(icoKey, 'smm-btn-svg');
        el.insertBefore(span, el.firstChild);
      }
      el.dataset.v45SvgApplied = icoKey;
    });
  }

  /* --------------------------------------------------------------------------
     2. MODO ADMIN POR SENHA (OCULTA BOTOES CRITICOS / MANUTENCAO)
     -------------------------------------------------------------------------- */
  async function sha256HexV45(str) {
    const raw = String(str || '');
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
    }
    if (typeof global.sha256 === 'function') return await global.sha256(raw);
    return raw;
  }

  function getSmmStateV45() {
    if (typeof global.getSmmStateV45 === 'function') return global.getSmmStateV45();
    return global.state || global.estado || null;
  }

  function getSmmScheduledTasksV45() {
    if (typeof global.getSmmScheduledTasksV45 === 'function') return global.getSmmScheduledTasksV45();
    return Array.isArray(global.DEFAULT_SCHEDULED_TASKS) ? global.DEFAULT_SCHEDULED_TASKS : [];
  }

  function getSmmMeteoroStepsV45() {
    if (typeof global.getSmmMeteoroStepsV45 === 'function') return global.getSmmMeteoroStepsV45();
    return Array.isArray(global.METEOROMARINHA_STEPS) ? global.METEOROMARINHA_STEPS : [];
  }

  function obterAdminHashAtivoV45() {
    try {
      const localHash = (localStorage.getItem(SMM_ADMIN_HASH_KEY) || '').trim();
      if (/^[a-f0-9]{64}$/i.test(localHash)) return localHash.toLowerCase();
      const st = getSmmStateV45();
      const stateHash = (st?.adminPinHash || '').trim();
      if (/^[a-f0-9]{64}$/i.test(stateHash)) return stateHash.toLowerCase();
    } catch (_) {}
    return SMM_DEFAULT_ADMIN_HASH_V45;
  }

  function estaModoAdminAtivoV45() {
    return !!smmAdminUnlocked;
  }

  function aplicarVisibilidadeAdminV45() {
    if (typeof document === 'undefined' || !document.body) return;
    document.body.classList.toggle('smm-admin-unlocked', !!smmAdminUnlocked);
    const btn = document.getElementById('btnAdminModeToggle');
    if (btn) {
      btn.innerHTML = smmAdminUnlocked
        ? `${smmIco('unlock', 'smm-btn-svg')} <span>Admin Ativo</span>`
        : `${smmIco('lock', 'smm-btn-svg')} <span>Modo Admin</span>`;
      btn.classList.toggle('is-admin-on', !!smmAdminUnlocked);
      btn.title = smmAdminUnlocked
        ? 'Modo Administrador desbloqueado (clique para gerenciar senha ou bloquear)'
        : 'Desbloquear funções de Administrador / Manutenção do sistema';
    }
  }

  function abrirModalAdminV45() {
    const modal = document.getElementById('smmAdminModal');
    if (!modal) return;
    const lockedBox = document.getElementById('smmAdminLockedBox');
    const unlockedBox = document.getElementById('smmAdminUnlockedBox');
    const errEl = document.getElementById('smmAdminErr');
    if (errEl) errEl.textContent = '';
    if (lockedBox) lockedBox.style.display = smmAdminUnlocked ? 'none' : 'block';
    if (unlockedBox) unlockedBox.style.display = smmAdminUnlocked ? 'block' : 'none';
    modal.classList.add('open');
    const inp = document.getElementById(smmAdminUnlocked ? 'smmAdminNewPass' : 'smmAdminPassInput');
    if (inp) { inp.value = ''; setTimeout(() => inp.focus(), 60); }
  }

  function fecharModalAdminV45() {
    const modal = document.getElementById('smmAdminModal');
    if (modal) modal.classList.remove('open');
  }

  async function validarSenhaAdminV45() {
    const inp = document.getElementById('smmAdminPassInput');
    const errEl = document.getElementById('smmAdminErr');
    const pass = (inp?.value || '').trim();
    if (!pass) {
      if (errEl) errEl.textContent = 'Informe a senha de administrador.';
      return false;
    }
    const hex = await sha256HexV45(pass);
    if (hex.toLowerCase() !== obterAdminHashAtivoV45()) {
      if (errEl) errEl.textContent = 'Senha incorreta. Funções administrativas permanecem ocultas.';
      return false;
    }
    smmAdminUnlocked = true;
    try { sessionStorage.setItem(SMM_ADMIN_SESSION_KEY, '1'); } catch (_) {}
    aplicarVisibilidadeAdminV45();
    fecharModalAdminV45();
    if (typeof global.mostrarToast === 'function') global.mostrarToast('🔓 Modo Administrador ativado nesta sessão.', 'success');
    if (typeof global.renderizarWorkspaceSecao === 'function') global.renderizarWorkspaceSecao();
    return true;
  }

  async function alterarSenhaAdminV45() {
    if (!smmAdminUnlocked) return;
    const p1 = (document.getElementById('smmAdminNewPass')?.value || '').trim();
    const p2 = (document.getElementById('smmAdminConfirmPass')?.value || '').trim();
    const errEl = document.getElementById('smmAdminErr');
    if (p1.length < 4) {
      if (errEl) errEl.textContent = 'A nova senha deve ter pelo menos 4 caracteres.';
      return;
    }
    if (p1 !== p2) {
      if (errEl) errEl.textContent = 'A confirmação não confere com a nova senha.';
      return;
    }
    const hex = await sha256HexV45(p1);
    try { localStorage.setItem(SMM_ADMIN_HASH_KEY, hex); } catch (_) {}
    const st = getSmmStateV45();
    if (st && typeof global.salvarEstado === 'function') {
      st.adminPinHash = hex;
      global.salvarEstado();
    }
    fecharModalAdminV45();
    if (typeof global.mostrarToast === 'function') global.mostrarToast('🔑 Senha do Modo Administrador atualizada.', 'success');
  }

  function sairModoAdminV45() {
    smmAdminUnlocked = false;
    try { sessionStorage.removeItem(SMM_ADMIN_SESSION_KEY); } catch (_) {}
    aplicarVisibilidadeAdminV45();
    fecharModalAdminV45();
    const activeTab = global.estadoSecao?.subTab || '';
    if ((activeTab === 'tarefas' || activeTab === 'usuarios') && typeof global.trocarSubAbaSecao === 'function') {
      global.trocarSubAbaSecao('arquivos');
    }
    if (typeof global.mostrarToast === 'function') global.mostrarToast('🔒 Modo Administrador bloqueado.', 'info');
  }

  /* --------------------------------------------------------------------------
     3. DIVISOES OFICIAIS, MASCARA TELEFONE (21)98711-5622 E CAIXA ALTA
     -------------------------------------------------------------------------- */
  function normalizarDivisaoOficialV45(val) {
    const up = String(val || '').trim().toUpperCase().replace(/[\s\-]+/g, '');
    if (!up) return 'CH12.2';
    if (up.includes('12.1') || up.includes('121')) return 'CH12.1';
    if (up.includes('12.2') || up.includes('122') || up.includes('SECAO122')) return 'CH12.2';
    if (up.includes('12.3') || up.includes('123')) return 'CH12.3';
    if (up.includes('CH11') || up === '11') return 'CH11';
    if (up.includes('SECRETARIA') || up === 'SEC') return 'SECRETARIA';
    if (SMM_DIVISOES_OFICIAIS.includes(String(val || '').trim().toUpperCase())) {
      return String(val || '').trim().toUpperCase();
    }
    return 'OUTROS';
  }

  function montarOpcoesDivisaoSelectV45(selectedVal, includeEmpty = false) {
    const norm = selectedVal ? normalizarDivisaoOficialV45(selectedVal) : '';
    const esc = global.escapeHtml || (s => String(s || ''));
    let html = includeEmpty ? '<option value="">-- Selecione a divisão --</option>' : '';
    html += SMM_DIVISOES_OFICIAIS.map(div =>
      `<option value="${esc(div)}"${norm === div ? ' selected' : ''}>${esc(div)}</option>`
    ).join('');
    return html;
  }

  function formatarTelefoneBrV45(raw) {
    const d = String(raw || '').replace(/\D/g, '').slice(0, 11);
    if (!d.length) return '';
    if (d.length <= 2) return `(${d}`;
    if (d.length <= 6) return `(${d.slice(0, 2)})${d.slice(2)}`;
    if (d.length <= 10) return `(${d.slice(0, 2)})${d.slice(2, 6)}-${d.slice(6)}`;
    return `(${d.slice(0, 2)})${d.slice(2, 7)}-${d.slice(7, 11)}`;
  }

  function forcarCaixaAltaInputV45(el) {
    if (!el || typeof el.value !== 'string') return;
    const upper = el.value.toUpperCase();
    if (el.value === upper) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    el.value = upper;
    try {
      if (typeof start === 'number' && typeof end === 'number') el.setSelectionRange(start, end);
    } catch (_) {}
  }

  const PHONE_INPUT_IDS_V45 = new Set([
    'sfPhone', 'sfEmergPhone', 'secPhoneInput', 'secEmergPhoneInput',
    'pubPersonalPhone', 'pubPersonalEmergPhone', 'adestPhone',
    'pCapPhone', 'adestQuickPhone',
    'cfgWhatsappSupervisor', 'cfgWhatsappChefe'
  ]);

  const UPPERCASE_NAME_IDS_V45 = new Set([
    'sfFullName', 'sfNomeGuerra', 'sfEmergName',
    'adestPersonName', 'adestInstructorName', 'adestModalPersonName',
    'adestPersonNomeGuerra', 'adestPersonNomeCompleto', 'pCapGuerra', 'pCapNome', 'adestQuickNomeGuerra',
    'secNameInput', 'secNomeGuerraInput', 'secEmergNameInput',
    'pubPersonalName', 'pubPersonalEmergName',
    'osMilitarNome', 'osPrevisorNome', 'osAssinanteNome',
    'escalaPrevisorInput', 'escalaSupervisorInput',
    'auditReviewerInput', 'escalaCustomNome'
  ]);

  function ehCampoTelefoneV45(el) {
    if (!el || el.tagName !== 'INPUT') return false;
    if (el.dataset.mask === 'phone-br') return true;
    if (el.type === 'tel') return true;
    return PHONE_INPUT_IDS_V45.has(el.id);
  }

  function ehCampoNomeCaixaAltaV45(el) {
    if (!el || el.tagName !== 'INPUT') return false;
    if (el.dataset.uppercase === '1') return true;
    if (el.classList && el.classList.contains('smm-upper-name')) return true;
    return UPPERCASE_NAME_IDS_V45.has(el.id);
  }

  function vincularMascarasGlobaisV45() {
    if (typeof document === 'undefined' || document.__v45MasksBound) return;
    document.__v45MasksBound = true;
    const handler = (ev) => {
      const el = ev.target;
      if (!el) return;
      if (ehCampoTelefoneV45(el)) {
        const formatted = formatarTelefoneBrV45(el.value);
        if (el.value !== formatted) el.value = formatted;
      } else if (ehCampoNomeCaixaAltaV45(el)) {
        forcarCaixaAltaInputV45(el);
      }
    };
    document.addEventListener('input', handler, true);
    document.addEventListener('change', handler, true);
    document.addEventListener('blur', handler, true);
  }

  /* --------------------------------------------------------------------------
     4. VISUALIZADOR LIGHTBOX REAL (CARTAS SINOTICAS, IMAGENS, PDF + CHM)
     -------------------------------------------------------------------------- */
  let currentLightboxUrl = null;
  let currentLightboxZoom = 1;
  let currentLightboxFileMeta = null;

  function montarUrlCartaChmV45(dateInput, horaUtc = '00') {
    const d = dateInput instanceof Date ? dateInput : new Date();
    const yyyy = String(d.getUTCFullYear());
    const yy = yyyy.slice(-2);
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(d.getUTCDate()).padStart(2, '0');
    const hh = String(horaUtc === '12' ? '12' : '00');
    return `https://www.marinha.mil.br/chm/sites/www.marinha.mil.br.chm/files/${yyyy}-${mm}/C${yy}${mm}${dd}${hh}.png`;
  }

  function abrirCartaNoSiteChmV45(horaUtc = '00', dateOverride = null) {
    const url = montarUrlCartaChmV45(dateOverride || new Date(), horaUtc);
    window.open(url, '_blank', 'noopener,noreferrer');
    if (typeof global.mostrarToast === 'function') {
      global.mostrarToast(`🌐 Abrindo Carta Sinótica ${horaUtc}Z diretamente no portal da Marinha/CHM.`, 'info');
    }
    return url;
  }

  function localizarArquivoSecaoPorIdV45(fileId) {
    const secData = typeof global.getSectionDataV45 === 'function' ? global.getSectionDataV45() : null;
    const sources = [
      secData?.files,
      global.estadoSecao?.files,
      global.sectionFiles,
      global.__secFilesCache,
      global.secAtendResultsCache
    ];
    for (const arr of sources) {
      if (!Array.isArray(arr)) continue;
      const found = arr.find(x => x && (String(x.id) === String(fileId) || String(x.docKey) === String(fileId)));
      if (found) return found;
    }
    return null;
  }

  function detectarMimeArquivoV45(f) {
    const name = String(f?.name || f?.fileName || '').toLowerCase();
    const mime = String(f?.mimeType || f?.mime || '').toLowerCase();
    if (mime && mime !== 'application/octet-stream') return mime;
    if (name.endsWith('.png')) return 'image/png';
    if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg';
    if (name.endsWith('.webp')) return 'image/webp';
    if (name.endsWith('.gif')) return 'image/gif';
    if (name.endsWith('.pdf')) return 'application/pdf';
    if (name.endsWith('.txt') || name.endsWith('.csv') || name.endsWith('.log')) return 'text/plain;charset=utf-8';
    return mime || 'application/octet-stream';
  }

  function ajustarZoomLightboxV45(delta) {
    const img = document.getElementById('smmLightboxImg');
    if (!img) return;
    currentLightboxZoom = delta === 0 ? 1 : Math.min(4, Math.max(0.4, Number((currentLightboxZoom + delta).toFixed(2))));
    img.style.transform = `scale(${currentLightboxZoom})`;
    img.style.transformOrigin = 'top center';
    const lbl = document.getElementById('smmLightboxZoomLbl');
    if (lbl) lbl.textContent = `${Math.round(currentLightboxZoom * 100)}%`;
  }

  function fecharLightboxArquivoV45() {
    const modal = document.getElementById('smmLightboxModal');
    if (modal) modal.classList.remove('open');
    const body = document.getElementById('smmLightboxBody');
    if (body) body.innerHTML = '';
    if (currentLightboxUrl && currentLightboxUrl.startsWith('blob:')) {
      try { URL.revokeObjectURL(currentLightboxUrl); } catch (_) {}
    }
    currentLightboxUrl = null;
    currentLightboxFileMeta = null;
  }

  function baixarArquivoLightboxV45() {
    if (!currentLightboxFileMeta) return;
    const f = currentLightboxFileMeta;
    if (currentLightboxUrl) {
      const a = document.createElement('a');
      a.href = currentLightboxUrl;
      a.download = f.name || f.fileName || 'arquivo_smm';
      document.body.appendChild(a);
      a.click();
      a.remove();
    } else if (f.text && typeof global.baixarArquivoTexto === 'function') {
      global.baixarArquivoTexto(f.name || 'arquivo.txt', f.text);
    }
  }

  async function abrirVisualizadorArquivoSecaoV45(fileId) {
    const f = localizarArquivoSecaoPorIdV45(fileId);
    if (!f) {
      if (typeof global.mostrarToast === 'function') global.mostrarToast('Arquivo não encontrado na memória local.', 'warn');
      return;
    }

    const modal = document.getElementById('smmLightboxModal');
    const titleEl = document.getElementById('smmLightboxTitle');
    const metaEl = document.getElementById('smmLightboxMeta');
    const bodyEl = document.getElementById('smmLightboxBody');
    const zoomControls = document.getElementById('smmLightboxZoomControls');

    if (!modal || !bodyEl) {
      if (typeof global.visualizarTextoAnexoSecao === 'function') return global.visualizarTextoAnexoSecao(fileId);
      return;
    }

    fecharLightboxArquivoV45();
    currentLightboxFileMeta = f;
    currentLightboxZoom = 1;
    const zoomLbl = document.getElementById('smmLightboxZoomLbl');
    if (zoomLbl) zoomLbl.textContent = '100%';

    const esc = global.escapeHtml || (s => String(s || ''));
    if (titleEl) titleEl.textContent = f.name || f.fileName || 'Visualização de Arquivo';
    if (metaEl) {
      metaEl.textContent = `${f.category || 'ARQUIVO'} · ${f.year || '----'}/${f.month || '--'} · ${f.sizeBytes ? Math.round(f.sizeBytes / 1024) + ' KB' : ''}`;
    }

    bodyEl.innerHTML = '<div style="padding:36px;text-align:center;color:#94a3b8;font-size:13px;">⏳ Carregando visualização do arquivo da nuvem/storage...</div>';
    if (zoomControls) zoomControls.style.display = 'none';
    modal.classList.add('open');

    const mime = detectarMimeArquivoV45(f);
    let bytes = null;

    try {
      if (f.rawBytes instanceof Uint8Array) {
        bytes = f.rawBytes;
      } else if (f.dataBase64 && typeof global.base64ParaUint8Array === 'function') {
        bytes = global.base64ParaUint8Array(f.dataBase64);
      } else if (typeof global.baixarArquivoStorageOuLegadoSMM === 'function' && (f.docKey || f.storagePath)) {
        const res = await global.baixarArquivoStorageOuLegadoSMM(f.docKey, f.storagePath);
        if (res && res.bytes) bytes = res.bytes;
      }
    } catch (e) {
      console.warn('[v45 Lightbox] Falha ao baixar binario:', e);
    }

    if (bytes && mime.startsWith('image/')) {
      const blob = new Blob([bytes], { type: mime });
      currentLightboxUrl = URL.createObjectURL(blob);
      if (zoomControls) zoomControls.style.display = 'flex';
      bodyEl.innerHTML = `<div class="smm-lb-img-scroll"><img id="smmLightboxImg" src="${currentLightboxUrl}" alt="${esc(f.name || 'Carta Sinótica')}" /></div>`;
      return;
    }

    if (bytes && mime === 'application/pdf') {
      const blob = new Blob([bytes], { type: 'application/pdf' });
      currentLightboxUrl = URL.createObjectURL(blob);
      bodyEl.innerHTML = `<iframe id="smmLightboxPdf" src="${currentLightboxUrl}" title="${esc(f.name || 'PDF')}" style="width:100%;height:74vh;border:0;border-radius:8px;background:#fff;"></iframe>`;
      return;
    }

    if (bytes && (mime.startsWith('text/') || mime.includes('json') || mime.includes('xml'))) {
      const txt = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
      currentLightboxUrl = URL.createObjectURL(new Blob([bytes], { type: mime }));
      bodyEl.innerHTML = `<pre class="smm-lb-pre">${esc(txt)}</pre>`;
      return;
    }

    if (f.text) {
      bodyEl.innerHTML = `<pre class="smm-lb-pre">${esc(f.text)}</pre>`;
      return;
    }

    bodyEl.innerHTML = `
      <div style="padding:32px;text-align:center;color:#cbd5e1;">
        <p style="margin-bottom:12px;">Este arquivo (${esc(mime)}) não possui pré-visualização embutida ou ainda não teve o binário enviado ao Storage.</p>
        ${mime.startsWith('image/') ? `<button class="btn btn-sm btn-info" onclick="abrirCartaNoSiteChmV45('00')">🌐 Abrir Carta 00Z no Site do CHM</button>` : ''}
      </div>`;
  }

  /* --------------------------------------------------------------------------
     5. DIAGNOSTICO PRE-UPLOAD & PROGRESSO POR PASTA
     -------------------------------------------------------------------------- */
  function obterPrefUploadDiretoV45() {
    try { return localStorage.getItem(SMM_UPLOAD_DIRETO_KEY) === '1'; } catch (_) { return false; }
  }

  function definirPrefUploadDiretoV45(flag) {
    try { localStorage.setItem(SMM_UPLOAD_DIRETO_KEY, flag ? '1' : '0'); } catch (_) {}
    const chk = document.getElementById('chkUploadDiretoToolbarV45');
    if (chk) chk.checked = !!flag;
  }

  function analisarLoteUploadV45(items) {
    const arr = Array.isArray(items) ? items : [];
    let totalBytes = 0;
    const byFolder = {};
    const byCat = {};
    arr.forEach(it => {
      const size = Number(it.sizeBytes || it.file?.size || 0);
      totalBytes += size;
      const cat = it.category || 'outros';
      const yr = it.year || String(new Date().getFullYear());
      const mo = it.month || String(new Date().getMonth() + 1).padStart(2, '0');
      const key = `${cat}::${yr}/${mo}`;
      if (!byFolder[key]) {
        byFolder[key] = { key, category: cat, year: yr, month: mo, relOrigin: it.relOrigin || '', count: 0, bytes: 0 };
      }
      byFolder[key].count++;
      byFolder[key].bytes += size;
      byCat[cat] = (byCat[cat] || 0) + 1;
    });
    const estSec = Math.max(2, Math.round(arr.length * 0.42 + totalBytes / 350000));
    const estMin = estSec >= 60 ? `${Math.floor(estSec / 60)} min ${estSec % 60} s` : `${estSec} s`;
    return {
      totalFiles: arr.length,
      totalBytes,
      totalMB: (totalBytes / (1024 * 1024)).toFixed(2),
      estSeconds: estSec,
      estLabel: estMin,
      folders: Object.values(byFolder).sort((a, b) => a.key.localeCompare(b.key)),
      byCat
    };
  }

  function exibirDiagnosticoUploadV45(items, onConfirm, onCancel) {
    const diag = analisarLoteUploadV45(items);
    const modal = document.getElementById('smmUploadDiagModal');
    const summaryEl = document.getElementById('smmUploadDiagSummary');
    const foldersEl = document.getElementById('smmUploadDiagFolders');
    const directChk = document.getElementById('chkUploadDiagSubirDireto');
    const btnStart = document.getElementById('btnUploadDiagConfirm');
    const btnCancel = document.getElementById('btnUploadDiagCancel');

    if (!modal || !summaryEl || !foldersEl || !btnStart) {
      if (typeof onConfirm === 'function') onConfirm();
      return diag;
    }

    const esc = global.escapeHtml || (s => String(s || ''));
    summaryEl.innerHTML = `
      <div class="smm-diag-grid">
        <div class="smm-diag-kpi"><span>Total de Arquivos</span><strong>${diag.totalFiles}</strong></div>
        <div class="smm-diag-kpi"><span>Tamanho do Lote</span><strong>${diag.totalMB} MB</strong></div>
        <div class="smm-diag-kpi"><span>Pastas (Ano/Mês)</span><strong>${diag.folders.length}</strong></div>
        <div class="smm-diag-kpi"><span>Duração Média Est.</span><strong>~${esc(diag.estLabel)}</strong></div>
      </div>`;

    foldersEl.innerHTML = diag.folders.map(f => `
      <div class="smm-diag-folder-row">
        <div>
          <strong>📁 ${esc(f.year)} / Mês ${esc(f.month)}</strong>
          <span class="badge badge-info">${esc(String(f.category).toUpperCase())}</span>
          ${f.relOrigin ? `<small style="color:#94a3b8;display:block;">Origem: ${esc(f.relOrigin)}</small>` : ''}
        </div>
        <div style="text-align:right;font-family:var(--mono);font-size:11px;color:#cbd5e1;">
          <b>${f.count} arq.</b> · ${(f.bytes / (1024 * 1024)).toFixed(2)} MB
        </div>
      </div>`).join('');

    if (directChk) directChk.checked = obterPrefUploadDiretoV45();
    modal.classList.add('open');

    btnStart.onclick = () => {
      if (directChk) definirPrefUploadDiretoV45(directChk.checked);
      modal.classList.remove('open');
      if (typeof onConfirm === 'function') onConfirm(diag);
    };
    if (btnCancel) {
      btnCancel.onclick = () => {
        modal.classList.remove('open');
        if (typeof onCancel === 'function') onCancel();
      };
    }
    return diag;
  }

  function atualizarProgressoPastasUploadV45(folderStats) {
    const panel = document.getElementById('smmUploadFolderProgressPanel');
    if (!panel) return;
    if (!folderStats || !Object.keys(folderStats).length) {
      panel.style.display = 'none';
      panel.innerHTML = '';
      return;
    }
    const esc = global.escapeHtml || (s => String(s || ''));
    panel.style.display = 'block';
    const entries = Object.values(folderStats);
    panel.innerHTML = `
      <div style="font-size:11px;font-weight:800;color:#7dd3fc;margin-bottom:6px;display:flex;justify-content:space-between;">
        <span>📡 Progresso do Upload por Pasta (Ano/Mês)</span>
        <span>${entries.filter(x => x.done >= x.total).length}/${entries.length} pastas concluídas</span>
      </div>
      <div class="smm-up-folder-list">
        ${entries.map(x => {
          const isComplete = x.done >= x.total;
          const isWorking = !isComplete && x.active;
          const pct = x.total > 0 ? Math.round((x.done / x.total) * 100) : 0;
          return `<div class="smm-up-folder-chip ${isComplete ? 'is-done' : isWorking ? 'is-working' : ''}">
            <div style="display:flex;justify-content:space-between;gap:8px;font-size:11px;">
              <span>${isComplete ? '✅' : isWorking ? '⏳' : '⏸'} <b>${esc(x.label)}</b></span>
              <span style="font-family:var(--mono);">${x.done}/${x.total} (${pct}%)</span>
            </div>
            <div class="smm-up-mini-bar"><span style="width:${pct}%"></span></div>
          </div>`;
        }).join('')}
      </div>`;
  }

  /* --------------------------------------------------------------------------
     6. CHECKLIST MONTAVEL EM TELA CHEIA (?modo=checklist) + HTML AVULSO
     -------------------------------------------------------------------------- */
  function emitirPingChecklistV45(source = 'portal') {
    const payload = { ts: Date.now(), source };
    try {
      if (checklistBc) checklistBc.postMessage(payload);
    } catch (_) {}
    try {
      localStorage.setItem(SMM_CHECKLIST_PING_KEY, JSON.stringify(payload));
    } catch (_) {}
  }

  function garantirCardsMontaveisEstadoV45() {
    const st = getSmmStateV45();
    if (!st) return { avisos: false, notaImprensa: false, alertaCnpa: false };
    if (!st.checklistCards) {
      st.checklistCards = { avisos: false, notaImprensa: false, alertaCnpa: false };
    }
    return st.checklistCards;
  }

  function alternarCardMontavelV45(cardKey) {
    const st = getSmmStateV45();
    const cards = garantirCardsMontaveisEstadoV45();
    cards[cardKey] = !cards[cardKey];
    if (st && !st.checklistOptionalDone) st.checklistOptionalDone = {};
    if (typeof global.salvarEstado === 'function') global.salvarEstado();
    renderizarChecklistMontavelV45();
    renderizarFullscreenChecklistV45();
  }

  function alternarItemOpcionalMontavelV45(itemKey) {
    const st = getSmmStateV45();
    if (!st) return;
    if (!st.checklistOptionalDone) st.checklistOptionalDone = {};
    st.checklistOptionalDone[itemKey] = !st.checklistOptionalDone[itemKey];
    if (typeof global.salvarEstado === 'function') global.salvarEstado();
    renderizarChecklistMontavelV45();
    renderizarFullscreenChecklistV45();
  }

  function renderizarChecklistMontavelV45() {
    const host = document.getElementById('checklistMontavelContainer');
    const st = getSmmStateV45();
    if (!host || !st) return;
    const cards = garantirCardsMontaveisEstadoV45();
    const optDone = st.checklistOptionalDone || {};
    const defs = [
      {
        key: 'avisos',
        title: 'Avisos de Mau Tempo (Opcional do Dia)',
        badge: 'AVISOS',
        items: [
          { id: 'av_confeccao', label: 'Confeccionar Aviso no modelo CHM / Numeração sequencial' },
          { id: 'av_navtex', label: 'Conferir transmissão NAVTEX / SafetyNET e arquivo na pasta' }
        ]
      },
      {
        key: 'notaImprensa',
        title: 'Nota à Imprensa (Quando Houver)',
        badge: 'IMPRENSA',
        items: [
          { id: 'ni_minuta', label: 'Elaborar Nota à Imprensa conforme evento severo / Aviso' },
          { id: 'ni_aprov', label: 'Submeter à CH-12 / Encarregado e divulgar nos canais' }
        ]
      },
      {
        key: 'alertaCnpa',
        title: 'Alerta CNPA — Baía de Guanabara',
        badge: 'CNPA',
        items: [
          { id: 'cnpa_emissao', label: 'Emitir Alerta CNPA no grupo/site e registrar horário' },
          { id: 'cnpa_metar', label: 'Monitorar METAR SBRJ/SBGL e registrar comprovação' }
        ]
      }
    ];

    const togglesHtml = defs.map(d => `
      <button type="button" class="btn btn-sm ${cards[d.key] ? 'btn-primary' : 'btn-ghost'}" onclick="alternarCardMontavelV45('${d.key}')">
        ${cards[d.key] ? '✓' : '+'} ${d.badge}
      </button>`).join('');

    const activeCards = defs.filter(d => cards[d.key]);
    const cardsHtml = activeCards.map(d => `
      <div class="smm-montavel-card">
        <div class="smm-montavel-card-head">
          <span><strong>${d.title}</strong></span>
          <button type="button" class="btn btn-xs btn-ghost" onclick="alternarCardMontavelV45('${d.key}')">Remover</button>
        </div>
        <div class="smm-montavel-items">
          ${d.items.map(it => {
            const done = !!optDone[it.id];
            return `<div class="task-row ${done ? 'is-done is-row-done' : ''}">
              <div class="task-body"><div class="task-title">${it.label}</div></div>
              <div class="task-acts">
                <button type="button" class="smm-chk-btn ${done ? 'is-checked' : ''}" onclick="alternarItemOpcionalMontavelV45('${it.id}')">
                  ${done ? '✓ FEITO' : 'MARCAR FEITO'}
                </button>
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>`).join('');

    host.innerHTML = `
      <div class="smm-montavel-bar">
        <span class="smm-montavel-lbl">Checklist Montável (Parte Fixa + Inclusões do Dia):</span>
        <div class="smm-montavel-btns">${togglesHtml}</div>
      </div>
      ${cardsHtml ? `<div class="smm-montavel-grid">${cardsHtml}</div>` : ''}`;
  }

  function renderizarFullscreenChecklistV45() {
    const host = document.getElementById('smmChecklistFullscreenHost');
    const st = getSmmStateV45();
    if (!host || !host.classList.contains('active') || !st) return;

    const scheduled = getSmmScheduledTasksV45();
    const stMap = st.taskStates || {};
    const events = Array.isArray(st.events) ? st.events : [];
    const cards = garantirCardsMontaveisEstadoV45();
    const mmSteps = getSmmMeteoroStepsV45();
    const esc = global.escapeHtml || (s => String(s || ''));

    const fixedDone = scheduled.filter(t => stMap[t.id]?.status === 'done' || stMap[t.id]?.status === 'na').length;
    const pct = scheduled.length ? Math.round((fixedDone / scheduled.length) * 100) : 0;

    const fixedRows = scheduled.map(t => {
      const status = stMap[t.id]?.status || 'pending';
      const done = status === 'done' || status === 'na';
      return `<div class="smm-fs-row ${done ? 'is-row-done' : ''}">
        <span class="smm-fs-time">${esc(t.time)}</span>
        <div class="smm-fs-info"><strong>${esc(t.title)}</strong><small>${esc(t.desc || '')}</small></div>
        <button type="button" class="smm-chk-btn smm-chk-btn-lg ${done ? 'is-checked' : ''}" onclick="marcarTarefaAgendada('${esc(t.id)}', '${done ? 'pending' : 'done'}'); setTimeout(renderizarFullscreenChecklistV45, 30);">
          ${done ? '✓ CONCLUÍDA' : 'MARCAR FEITA'}
        </button>
      </div>`;
    }).join('');

    const mmRows = (Array.isArray(st.mmRounds) ? st.mmRounds : []).map(run => {
      const doneCount = mmSteps.filter(s => run.checks && run.checks[s.id]?.done).length;
      return `<div class="smm-fs-card">
        <div class="smm-fs-card-title">${esc(run.name || run.id)} <span>${doneCount}/${mmSteps.length}</span></div>
        ${mmSteps.map(s => {
          const isD = !!(run.checks && run.checks[s.id]?.done);
          return `<div class="smm-fs-row ${isD ? 'is-row-done' : ''}">
            <div class="smm-fs-info"><strong>${esc(s.label)}</strong></div>
            <button type="button" class="smm-chk-btn ${isD ? 'is-checked' : ''}" onclick="alternarEtapaMM('${esc(run.id)}','${esc(s.id)}'); setTimeout(renderizarFullscreenChecklistV45, 30);">
              ${isD ? '✓ FEITO' : 'MARCAR'}
            </button>
          </div>`;
        }).join('')}
      </div>`;
    }).join('');

    host.innerHTML = `
      <div class="smm-fs-top">
        <div>
          <h2>Checklist Operacional SMM — Modo Tela Cheia (${fixedDone}/${scheduled.length} · ${pct}%)</h2>
          <small>Sincronização instantânea ativa com o sistema principal.</small>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <button type="button" class="btn btn-sm ${cards.avisos ? 'btn-primary' : 'btn-ghost'}" onclick="alternarCardMontavelV45('avisos')">+ Avisos</button>
          <button type="button" class="btn btn-sm ${cards.notaImprensa ? 'btn-primary' : 'btn-ghost'}" onclick="alternarCardMontavelV45('notaImprensa')">+ Nota à Imprensa</button>
          <button type="button" class="btn btn-sm ${cards.alertaCnpa ? 'btn-primary' : 'btn-ghost'}" onclick="alternarCardMontavelV45('alertaCnpa')">+ Alerta CNPA</button>
          <button type="button" class="btn btn-sm btn-info" onclick="baixarChecklistHtmlSeparadoV45()">Baixar .HTML Avulso</button>
          <button type="button" class="btn btn-sm btn-warn" onclick="fecharChecklistTelaCheiaV45()">Voltar ao Portal</button>
        </div>
      </div>
      <div class="smm-fs-grid">
        <div class="smm-fs-card">
          <div class="smm-fs-card-title">Parte Fixa — Rotina Horária do Serviço</div>
          <div class="smm-fs-list">${fixedRows}</div>
          <div id="checklistMontavelFsSlot"></div>
          ${events.length ? `<div class="smm-fs-card"><div class="smm-fs-card-title">Fainas Eventuais Ativas (${events.length})</div><div style="font-size:12px;color:#cbd5e1;">Gerenciadas e sincronizadas em tempo real.</div></div>` : ''}
        </div>
        ${mmRows}
      </div>`;

    const fsSlot = document.getElementById('checklistMontavelFsSlot');
    const mainMont = document.getElementById('checklistMontavelContainer');
    if (fsSlot && mainMont) {
      renderizarChecklistMontavelV45();
      fsSlot.innerHTML = mainMont.innerHTML;
    }
  }

  function abrirChecklistTelaCheiaV45() {
    const host = document.getElementById('smmChecklistFullscreenHost');
    if (host) {
      host.classList.add('active');
      renderizarFullscreenChecklistV45();
    } else {
      const url = new URL(window.location.href);
      url.searchParams.set('modo', 'checklist');
      window.open(url.toString(), '_blank');
    }
  }

  function fecharChecklistTelaCheiaV45() {
    const url = new URL(window.location.href);
    if (url.searchParams.get('modo') === 'checklist') {
      url.searchParams.delete('modo');
      window.history.replaceState({}, '', url.toString());
    }
    const host = document.getElementById('smmChecklistFullscreenHost');
    if (host) host.classList.remove('active');
  }

  function iniciarModoChecklistTelaCheiaV45() {
    if (typeof window === 'undefined') return;
    const isFs = new URLSearchParams(window.location.search).get('modo') === 'checklist';
    if (isFs) abrirChecklistTelaCheiaV45();

    if (checklistBc) {
      checklistBc.onmessage = (ev) => {
        const st = getSmmStateV45();
        if (ev?.data?.source === 'standalone-html' && ev.data.scheduled && st?.taskStates) {
          Object.keys(ev.data.scheduled).forEach(k => {
            if (!st.taskStates[k]) st.taskStates[k] = { status: 'pending' };
            st.taskStates[k].status = ev.data.scheduled[k] === 'done' ? 'done' : 'pending';
          });
          if (typeof global.renderizarTudo === 'function') global.renderizarTudo();
          if (typeof global.salvarEstado === 'function') global.salvarEstado();
        } else {
          if (typeof global.carregarEstado === 'function') global.carregarEstado();
          if (typeof global.renderizarTudo === 'function') global.renderizarTudo();
        }
        renderizarFullscreenChecklistV45();
      };
    }

    window.addEventListener('storage', (e) => {
      if (e.key === SMM_CHECKLIST_PING_KEY || e.key === 'smm_checklist_pro_v9' || e.key === 'smm_checklist_v1') {
        if (typeof global.carregarEstado === 'function') global.carregarEstado();
        if (typeof global.renderizarTudo === 'function') global.renderizarTudo();
        renderizarFullscreenChecklistV45();
      }
    });
  }

  function baixarChecklistHtmlSeparadoV45() {
    const st = getSmmStateV45();
    const scheduled = getSmmScheduledTasksV45().map(t => ({
      id: t.id, time: t.time, title: t.title, desc: t.desc || '', done: !!(st?.taskStates?.[t.id]?.status === 'done')
    }));
    const cards = garantirCardsMontaveisEstadoV45();
    const portalOrigin = typeof window !== 'undefined' ? window.location.href.split('?')[0] : '';
    const jsonPayload = JSON.stringify({ scheduled, cards }).replace(/<\/script>/gi, '<\\/script>');
    const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Checklist Montável SMM — Tela Cheia</title>
<style>
  *{box-sizing:border-box;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;}
  body{margin:0;background:#07111f;color:#e2e8f0;padding:18px;}
  .top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:14px 18px;background:#0f1f36;border:1px solid #1e3a5f;border-radius:12px;margin-bottom:16px;}
  .top h1{margin:0;font-size:18px;color:#7dd3fc;}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:12px;}
  .row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;border-radius:12px;background:#0c1b2e;border:1.5px solid #1e3a5f;transition:background .18s,border-color .18s;}
  .row.is-row-done{background:rgba(16,185,129,0.22);border-color:#10b981;}
  .row.is-row-done .ttl{color:#a7f3d0;text-decoration:line-through;}
  .tm{font-family:monospace;font-weight:800;font-size:15px;color:#38bdf8;min-width:54px;}
  .btn-push{min-width:132px;padding:12px 16px;border-radius:10px;border:2px solid #38bdf8;background:#102a49;color:#e0f2fe;font-weight:800;font-size:13px;cursor:pointer;transition:.15s;}
  .btn-push.is-checked{background:#059669;border-color:#34d399;color:#fff;}
  .pill{padding:8px 14px;border-radius:999px;border:1px solid #38bdf8;background:#0b223a;color:#bae6fd;font-weight:700;cursor:pointer;}
  .pill.on{background:#0284c7;color:#fff;}
</style>
</head>
<body>
  <div class="top">
    <div>
      <h1>Checklist Montável do Serviço SMM (Tela Cheia Sem Rolagem)</h1>
      <small id="statusTxt">Sincronizado via BroadcastChannel & localStorage</small>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;">
      <button class="pill" id="tAvisos" onclick="toggleCard('avisos')">+ Avisos</button>
      <button class="pill" id="tNota" onclick="toggleCard('notaImprensa')">+ Nota Imprensa</button>
      <button class="pill" id="tCnpa" onclick="toggleCard('alertaCnpa')">+ Alerta CNPA</button>
      ${portalOrigin ? `<a class="pill" href="${portalOrigin}?modo=checklist" style="text-decoration:none;">Abrir Link Online</a>` : ''}
    </div>
  </div>
  <div id="grid" class="grid"></div>
<script>
const INIT = ${jsonPayload};
const KEY = 'smm_standalone_checklist_v45';
const BC = typeof BroadcastChannel === 'function' ? new BroadcastChannel('smm_checklist_sync_v45') : null;
let state = JSON.parse(localStorage.getItem(KEY) || 'null') || INIT;
function saveAndSync(){
  localStorage.setItem(KEY, JSON.stringify(state));
  const schedMap = {};
  state.scheduled.forEach(x => { if(x.done) schedMap[x.id] = 'done'; });
  if(BC) BC.postMessage({ ts: Date.now(), source: 'standalone-html', scheduled: schedMap, cards: state.cards });
  render();
}
function toggleTask(id){
  const t = state.scheduled.find(x => x.id === id);
  if(t){ t.done = !t.done; saveAndSync(); }
}
function toggleCard(k){
  state.cards[k] = !state.cards[k];
  saveAndSync();
}
function render(){
  const extras = [];
  if(state.cards.avisos) extras.push({ id:'ext_av', time:'AVISO', title:'Confeccionar e Arquivar Aviso de Mau Tempo', done:!!state.scheduled.find(x=>x.id==='ext_av')?.done });
  if(state.cards.notaImprensa) extras.push({ id:'ext_ni', time:'NOTA', title:'Nota à Imprensa (Evento Meteorológico)', done:!!state.scheduled.find(x=>x.id==='ext_ni')?.done });
  if(state.cards.alertaCnpa) extras.push({ id:'ext_cnpa', time:'CNPA', title:'Alerta CNPA Baía de Guanabara + METAR', done:!!state.scheduled.find(x=>x.id==='ext_cnpa')?.done });
  document.getElementById('tAvisos').classList.toggle('on', !!state.cards.avisos);
  document.getElementById('tNota').classList.toggle('on', !!state.cards.notaImprensa);
  document.getElementById('tCnpa').classList.toggle('on', !!state.cards.alertaCnpa);
  const all = [...state.scheduled.filter(x=>!x.id.startsWith('ext_')), ...extras];
  document.getElementById('grid').innerHTML = all.map(t =>
    '<div class="row '+(t.done?'is-row-done':'')+'">'+
      '<span class="tm">'+t.time+'</span>'+
      '<div style="flex:1"><div class="ttl"><strong>'+t.title+'</strong></div></div>'+
      '<button class="btn-push '+(t.done?'is-checked':'')+'" onclick="toggleTask(\\''+t.id+'\\')">'+(t.done?'✓ FEITO':'MARCAR')+'</button>'+
    '</div>'
  ).join('');
}
render();
</script>
</body>
</html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Checklist_Montavel_SMM_${new Date().toISOString().slice(0, 10)}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    if (typeof global.mostrarToast === 'function') {
      global.mostrarToast('📄 Arquivo HTML avulso do Checklist gerado! Ao marcar na mesma origem ele sincroniza com o sistema.', 'success');
    }
  }

  /* --------------------------------------------------------------------------
     INICIALIZACAO GLOBAL
     -------------------------------------------------------------------------- */
  function initUxOperacionalV45() {
    vincularMascarasGlobaisV45();
    aplicarVisibilidadeAdminV45();
    aplicarIconesProfissionaisV45();
    iniciarModoChecklistTelaCheiaV45();
    if (typeof document !== 'undefined') {
      const chkDir = document.getElementById('chkUploadDiretoToolbarV45');
      if (chkDir) chkDir.checked = obterPrefUploadDiretoV45();
    }
    if (typeof document !== 'undefined' && document.body && typeof MutationObserver === 'function') {
      let timer = null;
      const obs = new MutationObserver(() => {
        if (timer) return;
        timer = setTimeout(() => {
          timer = null;
          aplicarIconesProfissionaisV45();
        }, 120);
      });
      obs.observe(document.body, { childList: true, subtree: true });
    }
  }

  // Exposicao global
  global.SMM_DIVISOES_OFICIAIS = SMM_DIVISOES_OFICIAIS;
  global.SMM_ICONS_SVG = SMM_ICONS_SVG;
  global.smmIco = smmIco;
  global.aplicarIconesProfissionaisV45 = aplicarIconesProfissionaisV45;
  global.estaModoAdminAtivoV45 = estaModoAdminAtivoV45;
  global.aplicarVisibilidadeAdminV45 = aplicarVisibilidadeAdminV45;
  global.abrirModalAdminV45 = abrirModalAdminV45;
  global.fecharModalAdminV45 = fecharModalAdminV45;
  global.validarSenhaAdminV45 = validarSenhaAdminV45;
  global.alterarSenhaAdminV45 = alterarSenhaAdminV45;
  global.sairModoAdminV45 = sairModoAdminV45;
  global.normalizarDivisaoOficialV45 = normalizarDivisaoOficialV45;
  global.montarOpcoesDivisaoSelectV45 = montarOpcoesDivisaoSelectV45;
  global.formatarTelefoneBrV45 = formatarTelefoneBrV45;
  global.forcarCaixaAltaInputV45 = forcarCaixaAltaInputV45;
  global.montarUrlCartaChmV45 = montarUrlCartaChmV45;
  global.abrirCartaNoSiteChmV45 = abrirCartaNoSiteChmV45;
  global.abrirVisualizadorArquivoSecaoV45 = abrirVisualizadorArquivoSecaoV45;
  global.fecharLightboxArquivoV45 = fecharLightboxArquivoV45;
  global.ajustarZoomLightboxV45 = ajustarZoomLightboxV45;
  global.baixarArquivoLightboxV45 = baixarArquivoLightboxV45;
  global.obterPrefUploadDiretoV45 = obterPrefUploadDiretoV45;
  global.definirPrefUploadDiretoV45 = definirPrefUploadDiretoV45;
  global.analisarLoteUploadV45 = analisarLoteUploadV45;
  global.exibirDiagnosticoUploadV45 = exibirDiagnosticoUploadV45;
  global.atualizarProgressoPastasUploadV45 = atualizarProgressoPastasUploadV45;
  global.emitirPingChecklistV45 = emitirPingChecklistV45;
  global.alternarCardMontavelV45 = alternarCardMontavelV45;
  global.alternarItemOpcionalMontavelV45 = alternarItemOpcionalMontavelV45;
  global.renderizarChecklistMontavelV45 = renderizarChecklistMontavelV45;
  global.abrirChecklistTelaCheiaV45 = abrirChecklistTelaCheiaV45;
  global.fecharChecklistTelaCheiaV45 = fecharChecklistTelaCheiaV45;
  global.renderizarFullscreenChecklistV45 = renderizarFullscreenChecklistV45;
  global.baixarChecklistHtmlSeparadoV45 = baixarChecklistHtmlSeparadoV45;

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initUxOperacionalV45);
    } else {
      initUxOperacionalV45();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
