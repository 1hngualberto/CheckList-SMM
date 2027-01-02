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
  const SMM_DEFAULT_ADMIN_HASH_V45 = '98c3c74913f0fcf016b738db5457f82bb9588e5f2e6b5eabdc62736ed0b58a68'; // Hash SHA-256 de fallback local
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
    returnArrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    maximize: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>',
    sidebar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/></svg>',
    more: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg>',
    drive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 14H4L12 3z"/><path d="M2 17h20"/><path d="M7.5 11l9 0"/></svg>',
    award: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/></svg>',
    key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>',
    ship: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1 .6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M19.38 20A11.6 11.6 0 0 0 21 14l-9-4-9 4c0 2.9.94 5.34 2.81 7.76"/><path d="M19 13V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6"/><path d="M12 10v4"/><path d="M12 2v3"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
    logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>'
  };

  function smmIco(name, extraClass = '') {
    const svg = SMM_ICONS_SVG[name] || SMM_ICONS_SVG.check;
    return `<span class="smm-svg-ico ${extraClass}" aria-hidden="true">${svg}</span>`;
  }

  const NAV_ICON_MAP = {
    btnMainNavBack: 'returnArrow',
    btnSecNavBack: 'returnArrow',
    secTabAgendaV47: 'calendar',
    btnSecSettingsV47: 'settings',
    navTabChecklist: 'checklist',
    navTabTransmissoes: 'radio',
    navTabBandeiras: 'flag',
    navTabPassagem: 'clipboard',
    navTabRamais: 'phone',
    navTabLimpeza: 'sparkles',
    navTabSenhas: 'key',
    navTabBpme: 'ship',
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
    secTabBpme: 'ship',
    secTabUsuarios: 'users',
    secTabTarefas: 'settings',
    secTabHistorico: 'database',
    btnAdminModeToggle: 'shield'
  };

  function limparEmojiInicialHtml(el) {
    if (!el || !el.childNodes) return;
    for (const n of Array.from(el.childNodes)) {
      if (n.nodeType === 3) {
        const cleaned = n.textContent.replace(/^[\s\uFE00-\uFE0F\u200D\p{Extended_Pictographic}⬅✅📡🚩📋📞🧹🔑🚢🔐📂⚠️🌊🚨🔎📊🎖🏛🎓📦👥⚙🗄]+/u, '');
        if (cleaned !== n.textContent) n.textContent = cleaned ? (' ' + cleaned.trimStart()) : '';
      }
    }
  }

  function aplicarIconesProfissionaisV45(root = null) {
    if (typeof document === 'undefined') return;
    const scope = (root && typeof root.querySelectorAll === 'function') ? root : document;
    const isFullDoc = scope === document;
    const podeTerNav = isFullDoc
      || Boolean(scope.id && NAV_ICON_MAP[scope.id])
      || Boolean(typeof scope.matches === 'function' && scope.matches('.nav-tab, .smm-dsb-item, [data-smm-nav-icon]'))
      || Boolean(typeof scope.querySelector === 'function' && scope.querySelector('.nav-tab, .smm-dsb-item, [data-smm-nav-icon]'));
    if (podeTerNav) {
      Object.keys(NAV_ICON_MAP).forEach(id => {
        const el = isFullDoc
          ? document.getElementById(id)
          : (scope.id === id ? scope : (typeof scope.querySelector === 'function' ? scope.querySelector(`#${id}`) : null));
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
    }

    const iconNodes = [];
    if (!isFullDoc && typeof scope.matches === 'function' && scope.matches('[data-smm-icon]')) {
      iconNodes.push(scope);
    }
    scope.querySelectorAll('[data-smm-icon]').forEach(el => iconNodes.push(el));
    iconNodes.forEach(el => {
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

  function getSmmMeteoroStepsV45(roundId) {
    if (typeof global.getSmmMeteoroStepsForRoundV46 === 'function') return global.getSmmMeteoroStepsForRoundV46(roundId);
    if (typeof global.getSmmMeteoroStepsV45 === 'function') return global.getSmmMeteoroStepsV45();
    return Array.isArray(global.METEOROMARINHA_STEPS) ? global.METEOROMARINHA_STEPS : [];
  }

  function getSmmEventStepsV46(tplKey) {
    if (typeof global.getSmmEventStepsV46 === 'function') return global.getSmmEventStepsV46(tplKey);
    const tpl = global.EVENT_TEMPLATES?.[tplKey];
    return Array.isArray(tpl?.steps) ? tpl.steps : [];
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
    const viaMaster = (hex.toLowerCase() !== obterAdminHashAtivoV45() && typeof global.validarSenhaMestreV57 === 'function')
      ? await global.validarSenhaMestreV57(pass).catch(() => false)
      : false;
    if (hex.toLowerCase() !== obterAdminHashAtivoV45() && !viaMaster) {
      if (errEl) errEl.textContent = 'Senha incorreta. Funções administrativas permanecem ocultas.';
      return false;
    }
    smmAdminUnlocked = true;
    try { sessionStorage.setItem(SMM_ADMIN_SESSION_KEY, '1'); } catch (_) {}
    if (viaMaster) {
      if (typeof global.ativarDelegacaoSupPorMestreV57 === 'function') global.ativarDelegacaoSupPorMestreV57();
      if (typeof global.destravarOficiaisComChaveMestreSessaoV57 === 'function') {
        await global.destravarOficiaisComChaveMestreSessaoV57(pass).catch(() => {});
      }
    }
    aplicarVisibilidadeAdminV45();
    fecharModalAdminV45();
    if (typeof global.mostrarToast === 'function') {
      global.mostrarToast(viaMaster ? '🔐 Modo Administrador e cofres desbloqueados via Chave Mestre.' : '🔓 Modo Administrador ativado nesta sessão.', 'success');
    }
    if (typeof global.renderizarWorkspaceSecao === 'function') global.renderizarWorkspaceSecao();
    if (typeof global.sincronizarBadgesConfigSecaoV47 === 'function') global.sincronizarBadgesConfigSecaoV47();
    if (typeof global.renderizarPainelFeidComandoV55 === 'function' && document.getElementById('secCmdPanelFeid')?.classList.contains('active')) {
      global.renderizarPainelFeidComandoV55();
    }
    if (typeof global.renderizarStudioFolhaDuplaFeidV55 === 'function' && document.getElementById('feidStudioBackdropV55')?.classList.contains('open')) {
      global.renderizarStudioFolhaDuplaFeidV55();
    }
    return true;
  }

  async function validarSenhaAdminDiretaV45(rawPass) {
    const pass = String(rawPass || '').trim();
    if (!pass) return false;
    const hex = await sha256HexV45(pass);
    if (String(hex || '').toLowerCase() === obterAdminHashAtivoV45()) return true;
    if (typeof global.validarSenhaMestreV57 === 'function') {
      try {
        if (await global.validarSenhaMestreV57(pass)) return true;
      } catch (_) {}
    }
    return false;
  }

  function ativarModoAdminPorMestreV57() {
    smmAdminUnlocked = true;
    try { sessionStorage.setItem(SMM_ADMIN_SESSION_KEY, '1'); } catch (_) {}
    aplicarVisibilidadeAdminV45();
    if (typeof global.renderizarWorkspaceSecao === 'function') global.renderizarWorkspaceSecao();
    if (typeof global.sincronizarBadgesConfigSecaoV47 === 'function') global.sincronizarBadgesConfigSecaoV47();
    return true;
  }

  function definirHashAdminDiretoV57(hex) {
    const cleanHex = String(hex || '').trim().toLowerCase();
    if (!cleanHex) return false;
    try { localStorage.setItem(SMM_ADMIN_HASH_KEY, cleanHex); } catch (_) {}
    const st = getSmmStateV45();
    if (st) {
      st.adminPinHash = cleanHex;
      if (typeof global.salvarEstado === 'function') global.salvarEstado();
    }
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

  function sairModoAdminV45(silencioso = false) {
    smmAdminUnlocked = false;
    try { sessionStorage.removeItem(SMM_ADMIN_SESSION_KEY); } catch (_) {}
    aplicarVisibilidadeAdminV45();
    fecharModalAdminV45();
    const activeTab = global.estadoSecao?.subTab || '';
    if ((activeTab === 'tarefas' || activeTab === 'usuarios') && typeof global.trocarSubAbaSecao === 'function') {
      global.trocarSubAbaSecao('arquivos');
    }
    if (!silencioso && typeof global.mostrarToast === 'function') global.mostrarToast('🔒 Modo Administrador bloqueado.', 'info');
    if (typeof global.sincronizarBadgesConfigSecaoV47 === 'function') global.sincronizarBadgesConfigSecaoV47();
    if (typeof global.renderizarPainelFeidComandoV55 === 'function' && document.getElementById('secCmdPanelFeid')?.classList.contains('active')) {
      global.renderizarPainelFeidComandoV55();
    }
    if (typeof global.renderizarStudioFolhaDuplaFeidV55 === 'function' && document.getElementById('feidStudioBackdropV55')?.classList.contains('open')) {
      global.renderizarStudioFolhaDuplaFeidV55();
    }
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
    const d = (dateInput && typeof dateInput.getUTCFullYear === 'function' && !Number.isNaN(dateInput.getTime())) ? dateInput : new Date();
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

  function detectarMagicMimeV46(bytes) {
    if (!bytes || bytes.length < 4) return '';
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47) return 'image/png';
    if (bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF) return 'image/jpeg';
    if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) return 'image/gif';
    if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) return 'application/pdf';
    if (bytes.length >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return 'image/webp';
    if ((bytes[0] === 0x49 && bytes[1] === 0x49 && bytes[2] === 0x2A && bytes[3] === 0x00) || (bytes[0] === 0x4D && bytes[1] === 0x4D && bytes[2] === 0x00 && bytes[3] === 0x2A)) return 'image/tiff';
    return '';
  }

  function bytesParecemTextoLegivelV51(bytes) {
    if (!bytes || !bytes.length) return false;
    // Ignora assinaturas conhecidas de imagem/PDF/ZIP/DOC binário
    if (bytes.length >= 4) {
      if (bytes[0] === 0x50 && bytes[1] === 0x4B) return false;
      if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) return false;
      if (bytes[0] === 0xD0 && bytes[1] === 0xCF && bytes[2] === 0x11 && bytes[3] === 0xE0) return false;
      if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47) return false;
      if (bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF) return false;
    }
    const lim = Math.min(bytes.length, 4096);
    let nonNull = 0, printable = 0;
    for (let i = 0; i < lim; i++) {
      const b = bytes[i];
      if (b === 0) continue;
      nonNull++;
      if (b === 9 || b === 10 || b === 13 || (b >= 32 && b <= 126) || (b >= 160 && b <= 255)) printable++;
    }
    return nonNull >= 6 && (printable / nonNull) >= 0.72;
  }

  function decodificarTextoLimpoV51(bytes) {
    if (!bytes || !bytes.length) return '';
    let txt = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    if (txt.includes('\uFFFD')) {
      try { txt = new TextDecoder('iso-8859-1').decode(bytes); } catch (_) {}
    }
    return txt.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ').replace(/\r\n/g, '\n');
  }

  function detectarMimeArquivoV45(f, bytes) {
    const magic = detectarMagicMimeV46(bytes);
    if (magic) return magic;
    const name = String(f?.name || f?.fileName || '').toLowerCase();
    const mime = String(f?.mimeType || f?.mime || '').toLowerCase();
    if (mime && mime !== 'application/octet-stream') return mime;
    if (name.endsWith('.png')) return 'image/png';
    if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg';
    if (name.endsWith('.webp')) return 'image/webp';
    if (name.endsWith('.gif')) return 'image/gif';
    if (name.endsWith('.tif') || name.endsWith('.tiff')) return 'image/tiff';
    if (name.endsWith('.pdf')) return 'application/pdf';
    if (f?.category === 'ship' || /\.(txt|csv|log|ship|shp|dat|raw|msg|syn|fm13)$/i.test(name) || bytesParecemTextoLegivelV51(bytes)) {
      return 'text/plain;charset=utf-8';
    }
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

  async function abrirVisualizadorArquivoSecaoV45(fileId, opts = {}) {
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
    const fName = f.name || f.fileName || f.docKey || 'Visualização de Arquivo';
    const effDate = typeof global.refDateEfetivoArquivoSMM === 'function'
      ? global.refDateEfetivoArquivoSMM(f)
      : String(f.refDate || '').slice(0, 10);
    const fYear = f.year || (effDate ? effDate.slice(0, 4) : '----');
    const fMonth = f.month || (effDate ? effDate.slice(5, 7) : '--');
    const fSize = Number(f.sizeBytes || f.size || 0);
    if (titleEl) titleEl.textContent = fName;
    if (metaEl) {
      metaEl.textContent = `${f.category || 'ARQUIVO'} · ${fYear}/${fMonth} · ${fSize ? Math.round(fSize / 1024) + ' KB' : ''}`;
    }

    bodyEl.innerHTML = '<div style="padding:36px;text-align:center;color:var(--text-muted);font-size:13px;">⏳ Carregando visualização do arquivo da nuvem/storage...</div>';
    if (zoomControls) zoomControls.style.display = 'none';
    modal.classList.add('open');

    let bytes = null;
    let resMime = '';
    let resSource = '';

    try {
      if (f.rawBytes instanceof Uint8Array) {
        bytes = f.rawBytes;
      } else if (f.dataBase64 && typeof global.base64ParaUint8Array === 'function') {
        bytes = global.base64ParaUint8Array(f.dataBase64);
      } else if (typeof global.baixarArquivoStorageOuLegadoSMM === 'function' && (f.docKey || f.storagePath)) {
        const res = await global.baixarArquivoStorageOuLegadoSMM(f.docKey, f.storagePath || '', f.storageProvider || '');
        if (res && res.bytes) bytes = res.bytes;
        if (res && res.mimeType) resMime = String(res.mimeType);
        if (res && res.source) resSource = String(res.source);
      }
    } catch (e) {
      console.warn('[v48 Lightbox] Falha ao baixar binario:', e);
    }

    const mime = resMime && resMime !== 'application/octet-stream' ? detectarMimeArquivoV45({ ...f, mimeType: resMime }, bytes) : detectarMimeArquivoV45(f, bytes);
    const lowName = String(fName || '').toLowerCase();
    const isRichDoc = /\.(odt|docx|doc|dot|ods|xlsx|xls|rtf|html|htm)$/i.test(lowName) || /oasis\.opendocument|wordprocessing|msword|spreadsheetml|rtf/i.test(mime);
    if (metaEl && mime) {
      metaEl.textContent = `${f.category || 'ARQUIVO'} · ${fYear}/${fMonth} · ${fSize ? Math.round(fSize / 1024) + ' KB · ' : (bytes ? Math.round(bytes.length / 1024) + ' KB · ' : '')}${resSource ? resSource.toUpperCase() + ' · ' : ''}${mime}`;
    }

    if (bytes && mime === 'image/tiff') {
      const blob = new Blob([bytes], { type: 'image/tiff' });
      currentLightboxUrl = URL.createObjectURL(blob);
      bodyEl.innerHTML = `<div style="padding:32px;text-align:center;color:#cbd5e1;">
        <p style="margin-bottom:10px;">Imagem em formato TIFF (${Math.round(bytes.length / 1024)} KB) — use o botão abaixo para baixar e visualizar.</p>
        <button type="button" class="btn btn-sm btn-primary" onclick="baixarArquivoLightboxV45()">⬇️ Baixar Carta Sinótica (${esc(fName)})</button>
      </div>`;
      return;
    }

    if (bytes && mime.startsWith('image/')) {
      const blob = new Blob([bytes], { type: mime });
      currentLightboxUrl = URL.createObjectURL(blob);
      if (zoomControls) zoomControls.style.display = 'flex';
      bodyEl.innerHTML = `<div class="smm-lb-img-scroll"><img id="smmLightboxImg" src="${currentLightboxUrl}" alt="${esc(fName)}" /></div>`;
      return;
    }

    if (bytes && mime === 'application/pdf') {
      const blob = new Blob([bytes], { type: 'application/pdf' });
      currentLightboxUrl = URL.createObjectURL(blob);
      bodyEl.innerHTML = `
        <div style="display:flex;gap:8px;justify-content:flex-end;margin-bottom:6px;flex-wrap:wrap;">
          <a class="btn btn-xs btn-info" href="${currentLightboxUrl}" target="_blank" rel="noreferrer" style="text-decoration:none;">🔗 Abrir PDF em nova aba</a>
          <button type="button" class="btn btn-xs btn-success" onclick="baixarArquivoLightboxV45()">⬇️ Baixar Original</button>
        </div>
        <iframe id="smmLightboxPdf" src="${currentLightboxUrl}" title="${esc(f.name || 'PDF')}" style="width:100%;height:72vh;border:0;border-radius:8px;background:#fff;"></iframe>`;
      return;
    }

    if (bytes && isRichDoc) {
      currentLightboxUrl = URL.createObjectURL(new Blob([bytes], { type: mime || 'application/octet-stream' }));
      let docText = '';
      if (typeof global.extrairTextoDeArquivoAnexado === 'function') {
        try {
          const fakeFile = typeof File === 'function'
            ? new File([bytes], fName, { type: mime || 'application/octet-stream' })
            : { name: fName, size: bytes.length, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), text: async () => new TextDecoder('utf-8', { fatal: false }).decode(bytes) };
          docText = await global.extrairTextoDeArquivoAnexado(fakeFile);
        } catch (_) {}
      }
      const isPlaceholderTxt = /^\[(?:Documento|Arquivo)\s/i.test(String(docText || '').trim());
      if ((!docText || isPlaceholderTxt) && bytesParecemTextoLegivelV51(bytes)) {
        docText = decodificarTextoLimpoV51(bytes);
      }
      if ((!docText || docText.length < 10 || isPlaceholderTxt) && typeof global.garantirTextoCompletoArquivoSecaoSMM === 'function') {
        try {
          const hyd = await global.garantirTextoCompletoArquivoSecaoSMM(f);
          if (hyd && !/^\[(?:Documento|Arquivo)\s/i.test(hyd.trim())) docText = hyd;
        } catch (_) {}
      }
      const fTxtReal = (f.text && !/^\[(?:Documento|Arquivo)\s/i.test(String(f.text).trim())) ? f.text : '';
      const txtFinal = (docText && !/^\[(?:Documento|Arquivo)\s/i.test(docText.trim()) ? docText : '') || fTxtReal || `(Documento ${fName} carregado — ${Math.round(bytes.length / 1024)} KB)`;
      currentLightboxFileMeta = { ...f, text: txtFinal };
      let shipBadgeHtml = '';
      if (f.category === 'ship') {
        try {
          let obsCount = 0;
          if (typeof global.decodificarShipColabV44 === 'function') {
            obsCount = (global.decodificarShipColabV44([{ text: txtFinal, fileName: fName, refDate: effDate }]) || []).length;
          } else if (typeof global.decodificarMensagensShip === 'function') {
            obsCount = (global.decodificarMensagensShip([txtFinal]) || []).length;
          }
          shipBadgeHtml = `<span class="badge badge-success">🚢 ${obsCount} obs. FM-13 SHIP detectada(s)</span>`;
        } catch (_) {}
      }
      const isAtendPdfCapable = (f.category === 'avisos' || f.category === 'meteoromarinha') && typeof global.baixarPdfItemAtendimentoSMM === 'function';
      const pdfClienteBtn = isAtendPdfCapable
        ? `<button type="button" class="btn btn-xs btn-primary" onclick="baixarPdfItemAtendimentoSMM('${esc(String(f.id || ''))}')">📄 Baixar PDF (Cliente)</button>`
        : '';
      bodyEl.innerHTML = `
        <div style="display:flex;gap:8px;justify-content:space-between;align-items:center;margin-bottom:6px;flex-wrap:wrap;">
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
            <span class="badge badge-info">📄 Conteúdo extraído (${esc(fName)})</span>
            ${shipBadgeHtml}
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${pdfClienteBtn}
            <button type="button" class="btn btn-xs btn-info" onclick="if(typeof copiarTexto==='function')copiarTexto(currentLightboxFileMeta?.text||'','📋 Texto copiado!')">📋 Copiar Texto</button>
            <button type="button" class="btn btn-xs btn-success" onclick="baixarArquivoLightboxV45()">⬇️ Baixar Original</button>
          </div>
        </div>
        <pre class="smm-lb-pre">${esc(txtFinal)}</pre>`;
      return;
    }

    if (bytes && (mime.startsWith('text/') || mime.includes('json') || mime.includes('xml') || f.category === 'ship' || bytesParecemTextoLegivelV51(bytes))) {
      const txt = decodificarTextoLimpoV51(bytes) || String(f.text || '');
      currentLightboxUrl = URL.createObjectURL(new Blob([bytes], { type: mime || 'text/plain;charset=utf-8' }));
      currentLightboxFileMeta = { ...f, text: txt };
      let shipBadgeHtml = '';
      if (f.category === 'ship' && typeof global.decodificarMensagensShip === 'function') {
        try {
          const obsArr = global.decodificarMensagensShip([txt]) || [];
          shipBadgeHtml = `<span class="badge badge-success">🚢 ${obsArr.length} obs. FM-13 SHIP detectada(s)</span>`;
        } catch (_) {}
      }
      const isAtendPdfCapableTxt = (f.category === 'avisos' || f.category === 'meteoromarinha') && typeof global.baixarPdfItemAtendimentoSMM === 'function';
      const pdfClienteBtnTxt = isAtendPdfCapableTxt
        ? `<button type="button" class="btn btn-xs btn-primary" onclick="baixarPdfItemAtendimentoSMM('${esc(String(f.id || ''))}')">📄 Baixar PDF (Cliente)</button>`
        : '';
      bodyEl.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
            <span class="badge badge-info">📄 Conteúdo (${Math.max(1, Math.round(bytes.length / 1024))} KB)</span>
            ${shipBadgeHtml}
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${pdfClienteBtnTxt}
            <button type="button" class="btn btn-xs btn-info" onclick="if(typeof copiarTexto==='function')copiarTexto(currentLightboxFileMeta?.text||'','📋 Texto copiado!')">📋 Copiar Texto</button>
            <button type="button" class="btn btn-xs btn-success" onclick="baixarArquivoLightboxV45()">⬇️ Baixar Original</button>
          </div>
        </div>
        <pre class="smm-lb-pre">${esc(txt || '(Arquivo sem caracteres imprimíveis)')}</pre>`;
      return;
    }

    if ((f.textDeferred || !f.text) && typeof global.garantirTextoCompletoArquivoSecaoSMM === 'function') {
      try {
        const hydratedTxt = await global.garantirTextoCompletoArquivoSecaoSMM(f);
        if (hydratedTxt) {
          currentLightboxFileMeta = { ...f, text: hydratedTxt };
          bodyEl.innerHTML = `
            <div style="display:flex;justify-content:flex-end;gap:6px;margin-bottom:6px;">
              <button type="button" class="btn btn-xs btn-info" onclick="if(typeof copiarTexto==='function')copiarTexto(currentLightboxFileMeta?.text||'','📋 Texto copiado!')">📋 Copiar Texto</button>
            </div>
            <pre class="smm-lb-pre">${esc(hydratedTxt)}</pre>`;
          return;
        }
      } catch (_) {}
    }

    const textUsable = f.text && !/^\[(?:Documento|Arquivo)\s/i.test(String(f.text).trim()) ? f.text : '';
    if (textUsable) {
      currentLightboxFileMeta = { ...f };
      bodyEl.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
          <span class="badge badge-warn">📄 Prévia em cache (binário completo indisponível no Storage)</span>
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn btn-xs btn-info" onclick="if(typeof copiarTexto==='function')copiarTexto(currentLightboxFileMeta?.text||'','📋 Texto copiado!')">📋 Copiar Texto</button>
            <button type="button" class="btn btn-xs btn-primary" onclick="reenviarBinarioArquivoSecaoV52('${esc(String(f.id || ''))}')">📤 Reenviar Binário</button>
          </div>
        </div>
        <pre class="smm-lb-pre">${esc(textUsable)}</pre>`;
      return;
    }

    const diagObj = globalThis.__smmLastDownloadDiag || null;
    const triesTxt = diagObj?.tries?.length
      ? diagObj.tries.map(t => `${t.step}: ${t.status}`).join(' | ')
      : 'Sem tentativas registradas';
    bodyEl.innerHTML = `
      <div style="padding:26px;text-align:center;color:var(--text);">
        <p style="margin-bottom:8px;font-weight:700;">Este arquivo (${esc(mime)}) não possui pré-visualização embutida ou o binário não foi localizado no Storage/R2.</p>
        <div style="font-size:0.74rem;color:var(--text-muted);background:var(--bg-subtle);border:1px solid var(--border);border-radius:8px;padding:8px 10px;margin:10px auto;max-width:620px;text-align:left;word-break:break-word;">
          <div><strong>docKey:</strong> <code>${esc(f.docKey || '—')}</code></div>
          <div><strong>storagePath:</strong> <code>${esc(f.storagePath || '(vazio)')}</code> · <strong>provedor:</strong> <code>${esc(f.storageProvider || 'auto')}</code></div>
          <div style="margin-top:4px;"><strong>Diagnóstico de busca:</strong> ${esc(triesTxt)}</div>
        </div>
        <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:12px;">
          <button type="button" class="btn btn-sm btn-primary" onclick="reenviarBinarioArquivoSecaoV52('${esc(String(f.id || ''))}')">📤 Reenviar Binário deste Arquivo</button>
          ${mime.startsWith('image/') ? `<button class="btn btn-sm btn-info" onclick="abrirCartaNoSiteChmV45('00')">🌐 Abrir Carta 00Z no Site do CHM</button>` : ''}
        </div>
      </div>`;
  }

  function reenviarBinarioArquivoSecaoV52(fileId) {
    const f = localizarArquivoSecaoPorIdV45(fileId);
    if (!f) {
      if (typeof global.mostrarToast === 'function') global.mostrarToast('Registro não encontrado para reenvio.');
      return;
    }
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.odt,.docx,.doc,.pdf,.txt,.csv,.log,.ship,.png,.jpg,.jpeg';
    inp.onchange = async () => {
      const file = inp.files?.[0];
      if (!file) return;
      try {
        const ab = await file.arrayBuffer();
        const ts = Date.now();
        const slug = String(f.fileName || file.name).replace(/[^\w.\-]/g, '_').slice(0, 60);
        const docKey = f.docKey || `sec-${f.category || 'outros'}-${f.refDate || '2026-01-01'}-${slug}-${ts}`;
        let txt = '';
        if (typeof global.extrairTextoDeArquivoAnexado === 'function') {
          txt = await global.extrairTextoDeArquivoAnexado(file);
        }
        let cloudSaved = false, storagePath = f.storagePath || '', storageProvider = f.storageProvider || '';
        if (typeof global.uploadArquivoStorageOuLegadoSMM === 'function') {
          const up = await global.uploadArquivoStorageOuLegadoSMM('secao', docKey, ab, f.fileName || file.name, file.type || f.mimeType || 'application/octet-stream', 'smm-chm-secao-comparacoes', global.smmAuthSession?.email || 'SMM');
          cloudSaved = Boolean(up?.ok);
          storagePath = up?.storagePath || storagePath;
          storageProvider = up?.storageMode || storageProvider;
        }
        f.docKey = docKey;
        f.storagePath = storagePath;
        f.storageProvider = storageProvider;
        f.size = file.size || ab.byteLength;
        f.mimeType = file.type || f.mimeType;
        f.cloudSaved = cloudSaved;
        if (txt) {
          f.text = txt;
          f.textDeferred = false;
        }
        if (typeof global.salvarDadosSecaoNuvem === 'function') {
          await global.salvarDadosSecaoNuvem({ skipConsolidate: true });
        }
        if (typeof global.renderizarArquivosSecao === 'function') global.renderizarArquivosSecao();
        if (typeof global.mostrarToast === 'function') global.mostrarToast(`✅ Binário de "${f.fileName || file.name}" reenviado para ${storageProvider || 'nuvem'}!`);
        abrirVisualizadorArquivoSecaoV45(f.id || f.docKey);
      } catch (e) {
        if (typeof global.mostrarToast === 'function') global.mostrarToast(`❌ Erro ao reenviar: ${e?.message || e}`);
      }
    };
    inp.click();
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

  let _smmUploadToastHideTimerV49 = null;
  function atualizarProgressoPastasUploadV45(folderStats) {
    const panel = document.getElementById('smmUploadFolderProgressPanel');
    if (!panel) return;
    if (_smmUploadToastHideTimerV49) { clearTimeout(_smmUploadToastHideTimerV49); _smmUploadToastHideTimerV49 = null; }
    if (!folderStats || !Object.keys(folderStats).length) {
      panel.style.display = 'none';
      panel.innerHTML = '';
      return;
    }
    const esc = global.escapeHtml || (s => String(s || ''));
    panel.style.display = 'block';
    const entries = Object.values(folderStats);
    const doneFolders = entries.filter(x => x.done >= x.total).length;
    const allFinished = entries.length > 0 && doneFolders >= entries.length;
    panel.innerHTML = `
      <div style="font-size:11px;font-weight:800;color:#7dd3fc;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <span>📡 ${allFinished ? 'Upload concluído!' : 'Enviando por Pasta'} (${doneFolders}/${entries.length})</span>
        <button type="button" class="btn btn-xs btn-ghost" style="padding:1px 5px;" onclick="const p=document.getElementById('smmUploadFolderProgressPanel');if(p)p.style.display='none';" title="Fechar aviso">✕</button>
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
    if (allFinished) {
      _smmUploadToastHideTimerV49 = setTimeout(() => {
        const p = document.getElementById('smmUploadFolderProgressPanel');
        if (p) p.style.display = 'none';
      }, 4200);
    }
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
    const avisosSteps = getSmmEventStepsV46('aviso').map((s, idx) => ({ id: 'av_' + s.id, label: `${idx + 1}. ${s.label}` }));
    const notaSteps = getSmmEventStepsV46('nota_imprensa').map((s, idx) => ({ id: 'ni_' + s.id, label: `${idx + 1}. ${s.label}` }));
    const cnpaSteps = getSmmEventStepsV46('alerta_cnpa').map((s, idx) => ({ id: 'cnpa_' + s.id, label: `${idx + 1}. ${s.label}` }));
    const defs = [
      {
        key: 'avisos',
        title: 'Avisos de Mau Tempo (Checklist Completo CHM)',
        badge: 'AVISOS',
        items: avisosSteps.length ? avisosSteps : [{ id: 'av_conf', label: 'Confeccionar Aviso no modelo CHM / Numeração sequencial' }]
      },
      {
        key: 'notaImprensa',
        title: 'Nota à Imprensa (Checklist Completo)',
        badge: 'IMPRENSA',
        items: notaSteps.length ? notaSteps : [{ id: 'ni_minuta', label: 'Elaborar Nota à Imprensa conforme evento severo / Aviso' }]
      },
      {
        key: 'alertaCnpa',
        title: 'Alerta CNPA — Baía de Guanabara (Checklist Completo)',
        badge: 'CNPA',
        items: cnpaSteps.length ? cnpaSteps : [{ id: 'cnpa_emissao', label: 'Emitir Alerta CNPA no grupo/site e registrar horário' }]
      }
    ];

    const esc = global.escapeHtml || (s => String(s || ''));
    const activeCards = defs.filter(d => cards[d.key]);
    const cardsHtml = activeCards.map(d => `
      <div class="smm-montavel-card">
        <div class="smm-montavel-card-head">
          <span><strong>${esc(d.title)}</strong></span>
          <button type="button" class="btn btn-xs btn-ghost" onclick="alternarCardMontavelV45('${d.key}')">Remover</button>
        </div>
        <div class="smm-montavel-items">
          ${d.items.map(it => {
            const done = !!optDone[it.id];
            return `<div class="task-row ${done ? 'is-done is-row-done' : ''}">
              <div class="task-body"><div class="task-title">${esc(it.label)}</div></div>
              <div class="task-acts">
                <button type="button" class="smm-chk-btn ${done ? 'is-checked' : ''}" onclick="alternarItemOpcionalMontavelV45('${esc(it.id)}')">
                  ${done ? '✓ FEITO' : 'MARCAR FEITO'}
                </button>
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>`).join('');

    // Anexo 5 (v53.0): remove a barra cinza da tela do Checklist 24h; Personalizar Fainas permanece em Configurações
    host.innerHTML = cardsHtml ? `<div class="smm-montavel-grid">${cardsHtml}</div>` : '';
  }

  let fsTurnoAtivoV47 = (typeof Date !== 'undefined' && new Date().getHours() >= 7 && new Date().getHours() < 19) ? 'diurno' : 'noturno';
  const SMM_FS_THEME_KEY = 'smm_checklist_fs_theme_v58';

  function obterTemaChecklistFsV58() {
    try {
      const saved = localStorage.getItem(SMM_FS_THEME_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch (_) {}
    return 'light';
  }

  function alternarTemaChecklistFsV58() {
    const next = obterTemaChecklistFsV58() === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(SMM_FS_THEME_KEY, next); } catch (_) {}
    const host = document.getElementById('smmChecklistFullscreenHost');
    if (host) host.classList.toggle('is-fs-dark', next === 'dark');
    renderizarFullscreenChecklistV45();
  }

  function selecionarTurnoChecklistV47(turno) {
    fsTurnoAtivoV47 = turno === 'noturno' ? 'noturno' : 'diurno';
    renderizarFullscreenChecklistV45();
  }

  function extrairCanaisBpmeV47(b) {
    if (!b) return [];
    const cRaw = String(b.canal || '').toUpperCase();
    const usaE = (typeof global.canalUsaEmailOuSite === 'function')
      ? global.canalUsaEmailOuSite(b.canal)
      : (cRaw.includes('MAIL') || cRaw.includes('ZIMBRA') || cRaw.includes('SITE') || cRaw.includes('WHATSAPP'));
    const usaR = (typeof global.canalUsaRecim === 'function')
      ? global.canalUsaRecim(b.canal)
      : (cRaw.includes('RECIM') || cRaw.includes('SIGAD'));
    const out = [];
    if (usaE || cRaw.includes('ZIMBRA')) {
      out.push({ key: 'emailTimeZ', label: 'ZIMBRA', done: Boolean(String(b.emailTimeZ || '').trim()) });
    }
    if (usaR) {
      out.push({ key: 'recimTimeZ', label: 'SIGAD', done: Boolean(String(b.recimTimeZ || '').trim()) });
    }
    if (cRaw.includes('WHATSAPP') && !out.some(x => x.label === 'WHATSAPP')) {
      out.push({ key: 'extra_WHATSAPP', label: 'WHATSAPP', done: Boolean(b.extraChannelDone?.WHATSAPP) });
    }
    if (cRaw.includes('SITE') && !out.some(x => x.label === 'SITE')) {
      out.push({ key: 'extra_SITE', label: 'SITE', done: Boolean(b.extraChannelDone?.SITE) });
    }
    if (cRaw.includes('FAX') && !out.some(x => x.label === 'FAX')) {
      out.push({ key: 'extra_FAX', label: 'FAX', done: Boolean(b.extraChannelDone?.FAX) });
    }
    if (!out.length) {
      out.push({ key: 'emailTimeZ', label: 'ZIMBRA', done: Boolean(String(b.emailTimeZ || '').trim()) });
      out.push({ key: 'recimTimeZ', label: 'SIGAD', done: Boolean(String(b.recimTimeZ || '').trim()) });
    }
    return out;
  }

  function alternarEnvioBpmeChecklistV47(bpmeId, channelKey) {
    const st = getSmmStateV45();
    const b = (Array.isArray(st?.bpmes) ? st.bpmes : []).find(x => x && x.id === bpmeId);
    if (!b) return;
    if (channelKey === 'emailTimeZ' || channelKey === 'recimTimeZ') {
      const hasVal = Boolean(String(b[channelKey] || '').trim());
      if (hasVal && typeof global.limparEnvioBpme === 'function') {
        global.limparEnvioBpme(bpmeId, channelKey);
      } else if (!hasVal && typeof global.registrarEnvioBpme === 'function') {
        global.registrarEnvioBpme(bpmeId, channelKey);
      }
    } else if (String(channelKey || '').startsWith('extra_')) {
      const tag = channelKey.slice(6);
      if (!b.extraChannelDone || typeof b.extraChannelDone !== 'object') b.extraChannelDone = {};
      b.extraChannelDone[tag] = !b.extraChannelDone[tag];
      if (typeof global.salvarEstado === 'function') global.salvarEstado();
      if (typeof global.renderizarTudo === 'function') global.renderizarTudo();
    }
    if (typeof global.vibrarFeedbackSmmV47 === 'function') global.vibrarFeedbackSmmV47(12);
    if (typeof global.tocarSomConfirmacao === 'function') global.tocarSomConfirmacao();
    renderizarFullscreenChecklistV45();
  }

  const SMM_BPME_DOCK_LAYOUT_KEY = 'smm_bpme_dock_layout_v51';

  function obterBpmeDockLayoutV51() {
    const def = { zone: 'dock-top', x: 32, y: 120, w: 540 };
    try {
      const parsed = JSON.parse(localStorage.getItem(SMM_BPME_DOCK_LAYOUT_KEY) || 'null');
      if (parsed && typeof parsed === 'object') {
        const valid = new Set(['dock-top', 'dock-bottom', 'dock-col-right', 'dock-col-left', 'floating']);
        return {
          zone: valid.has(parsed.zone) ? parsed.zone : 'dock-top',
          x: Number.isFinite(Number(parsed.x)) ? Number(parsed.x) : 32,
          y: Number.isFinite(Number(parsed.y)) ? Number(parsed.y) : 120,
          w: Number.isFinite(Number(parsed.w)) ? Math.max(260, Number(parsed.w)) : 540
        };
      }
    } catch (_) {}
    return def;
  }

  function definirBpmeDockZoneV51(zone, coords = null) {
    const cur = obterBpmeDockLayoutV51();
    const next = { ...cur, zone: zone || 'dock-top' };
    if (coords && typeof coords === 'object') {
      if (Number.isFinite(coords.x)) next.x = Math.max(8, Math.round(coords.x));
      if (Number.isFinite(coords.y)) next.y = Math.max(58, Math.round(coords.y));
      if (Number.isFinite(coords.w)) next.w = Math.max(260, Math.round(coords.w));
    }
    try { localStorage.setItem(SMM_BPME_DOCK_LAYOUT_KEY, JSON.stringify(next)); } catch (_) {}
    renderizarFullscreenChecklistV45();
  }

  function iniciarArrasteBpmeDockV51(ev) {
    if (ev.button && ev.button !== 0) return;
    if (ev.target && ev.target.closest('button, input, select')) return;
    const dock = document.getElementById('smmFsBpmeDock');
    const host = document.getElementById('smmChecklistFullscreenHost');
    if (!dock || !host) return;
    ev.preventDefault();

    const startRect = dock.getBoundingClientRect();
    const offsetX = ev.clientX - startRect.left;
    const offsetY = ev.clientY - startRect.top;

    let overlay = document.getElementById('smmBpmeDropZonesOverlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'smmBpmeDropZonesOverlay';
      overlay.className = 'smm-bpme-drop-overlay';
      overlay.innerHTML = `
        <div class="smm-drop-zone" data-zone="dock-top">⬌ Encaixar Barra Horizontal Superior (Esquerda → Direita)</div>
        <div class="smm-drop-zone" data-zone="dock-col-right">◧ Encaixar na Coluna Livre (Direita)</div>
        <div class="smm-drop-zone" data-zone="dock-col-left">◨ Encaixar na Coluna Esquerda</div>
        <div class="smm-drop-zone" data-zone="dock-bottom">⬌ Encaixar Barra Horizontal Inferior (Esquerda → Direita)</div>`;
      host.appendChild(overlay);
    }
    overlay.classList.add('active');
    dock.classList.add('is-dragging');
    dock.style.position = 'fixed';
    dock.style.zIndex = '10095';
    dock.style.width = `${Math.min(startRect.width, window.innerWidth - 24)}px`;
    dock.style.left = `${startRect.left}px`;
    dock.style.top = `${startRect.top}px`;
    dock.style.margin = '0';

    let hoveredZone = null;
    const onMove = (mv) => {
      const nx = Math.max(6, Math.min(window.innerWidth - 160, mv.clientX - offsetX));
      const ny = Math.max(6, Math.min(window.innerHeight - 80, mv.clientY - offsetY));
      dock.style.left = `${nx}px`;
      dock.style.top = `${ny}px`;
      hoveredZone = null;
      overlay.querySelectorAll('.smm-drop-zone').forEach(zEl => {
        const zr = zEl.getBoundingClientRect();
        const hit = mv.clientX >= zr.left && mv.clientX <= zr.right && mv.clientY >= zr.top && mv.clientY <= zr.bottom;
        zEl.classList.toggle('is-hover', hit);
        if (hit) hoveredZone = zEl.getAttribute('data-zone');
      });
    };

    const onUp = (up) => {
      document.removeEventListener('pointermove', onMove, true);
      document.removeEventListener('pointerup', onUp, true);
      dock.classList.remove('is-dragging');
      overlay.classList.remove('active');
      if (hoveredZone) {
        definirBpmeDockZoneV51(hoveredZone);
      } else {
        const finRect = dock.getBoundingClientRect();
        definirBpmeDockZoneV51('floating', { x: finRect.left, y: finRect.top, w: finRect.width });
      }
    };

    document.addEventListener('pointermove', onMove, true);
    document.addEventListener('pointerup', onUp, true);
  }

  function carimbarHoraCampoChecklistV48(kind, targetKey, subField = '') {
    if (kind === 'port') {
      const pref = targetKey.replace('met', '');
      if (subField === 'radioDhg' && typeof global.carimbarDhgRadioPortSMM === 'function') {
        global.carimbarDhgRadioPortSMM(targetKey, pref);
      } else if (subField === 'sendZ' && typeof global.carimbarHoraPort === 'function') {
        global.carimbarHoraPort(targetKey, pref);
      } else if (typeof global.atualizarTxMetaCampoV46 === 'function') {
        const now = new Date();
        const hhmm = `${String(now.getUTCHours()).padStart(2, '0')}:${String(now.getUTCMinutes()).padStart(2, '0')}`;
        global.atualizarTxMetaCampoV46(targetKey + (subField || ''), `${hhmm}Z`);
      }
    } else if (kind === 'safety') {
      const now = new Date();
      const hhmm = `${String(now.getUTCHours()).padStart(2, '0')}:${String(now.getUTCMinutes()).padStart(2, '0')}`;
      if (typeof global.atualizarCampoSafetyV46 === 'function') {
        global.atualizarCampoSafetyV46(targetKey, subField, hhmm);
      }
    }
    if (typeof global.tocarSomConfirmacao === 'function') global.tocarSomConfirmacao();
    if (typeof global.vibrarFeedbackSmmV47 === 'function') global.vibrarFeedbackSmmV47(12);
    renderizarFullscreenChecklistV45();
  }

  function alternarSomChecklistFsV48() {
    if (typeof global.ativarOuAlternarAudio === 'function') {
      global.ativarOuAlternarAudio();
    } else {
      const st = getSmmStateV45();
      if (st?.settings) st.settings.audioEnabled = !(st.settings.audioEnabled !== false);
    }
    renderizarFullscreenChecklistV45();
  }

  function removerEventoChecklistV47(evId) {
    if (typeof global.removerEvento === 'function') {
      global.removerEvento(evId);
      renderizarFullscreenChecklistV45();
      return;
    }
    const st = getSmmStateV45();
    if (!st || !Array.isArray(st.events)) return;
    st.events = st.events.filter(x => x.id !== evId);
    if (typeof global.salvarEstado === 'function') global.salvarEstado();
    if (typeof global.renderizarTudo === 'function') global.renderizarTudo();
    renderizarFullscreenChecklistV45();
  }

  function renderizarFullscreenChecklistV45() {
    const host = document.getElementById('smmChecklistFullscreenHost');
    const st = getSmmStateV45();
    if (!host || !host.classList.contains('active') || !st) return;

    if (typeof global.garantirPortDualDataSMM === 'function') global.garantirPortDualDataSMM();
    const fsTheme = obterTemaChecklistFsV58();
    host.classList.toggle('is-fs-dark', fsTheme === 'dark');
    const isLocked = Boolean(st?.checklistLocked);
    const undoLen = typeof global.obterTamanhoPilhaUndoChecklistSMM === 'function' ? global.obterTamanhoPilhaUndoChecklistSMM() : 0;

    const scheduled = getSmmScheduledTasksV45();
    const stMap = st.taskStates || {};
    const events = Array.isArray(st.events) ? st.events : [];
    const cards = garantirCardsMontaveisEstadoV45();
    const optDone = st.checklistOptionalDone || {};
    const esc = global.escapeHtml || (s => String(s || ''));
    const isPort18Fn = global.ehRodadaPort18V46 || ((id) => /port.?18/i.test(String(id || '')));

    const fixedDone = scheduled.filter(t => stMap[t.id]?.status === 'done' || stMap[t.id]?.status === 'na').length;
    const pct = scheduled.length ? Math.round((fixedDone / scheduled.length) * 100) : 0;

    const fixedRows = scheduled.map(t => {
      const status = stMap[t.id]?.status || 'pending';
      const done = status === 'done' || status === 'na';
      const noTime = Boolean(t.noTime || !String(t.time || '').trim());
      return `<div class="smm-fs-row ${done ? 'is-row-done' : ''}">
        <span class="smm-fs-time">${noTime ? 'Livre' : esc(t.time)}</span>
        <div class="smm-fs-info"><strong>${esc(t.title)}</strong><small>${esc(t.desc || '')}</small></div>
        <button type="button" class="smm-chk-btn smm-chk-btn-lg ${done ? 'is-checked' : ''}" onclick="marcarTarefaAgendada('${esc(t.id)}', '${done ? 'pending' : 'done'}'); setTimeout(renderizarFullscreenChecklistV45, 30);">
          ${done ? '✓ CONCLUÍDA' : 'MARCAR FEITA'}
        </button>
      </div>`;
    }).join('');

    const allRounds = Array.isArray(st.mmRounds) ? st.mmRounds : [];
    const turnoRounds = allRounds.filter(run => {
      const nm = String(run?.name || run?.id || '').toLowerCase();
      if (fsTurnoAtivoV47 === 'diurno') return nm.includes('12z') || nm.includes('18') || (!nm.includes('00z'));
      return nm.includes('00z') || (!nm.includes('12z') && !nm.includes('18'));
    });
    const roundsToShow = turnoRounds.length ? turnoRounds : allRounds;

    const shiftToggleHtml = `
      <div class="smm-shift-switch-bar">
        <button type="button" class="smm-shift-btn ${fsTurnoAtivoV47 === 'diurno' ? 'is-active' : ''}" data-lock-allow="1" onclick="selecionarTurnoChecklistV47('diurno')">☀️ Diurno — Meteoromarinha 12h</button>
        <button type="button" class="smm-shift-btn ${fsTurnoAtivoV47 === 'noturno' ? 'is-active' : ''}" data-lock-allow="1" onclick="selecionarTurnoChecklistV47('noturno')">🌙 Noturno — Meteoromarinha 00h</button>
      </div>`;

    const evalDelayFn = typeof global.avaliarAtrasoCampoTx === 'function' ? global.avaliarAtrasoCampoTx : null;
    const mmRows = roundsToShow.map(run => {
      const mmSteps = getSmmMeteoroStepsV45(run);
      const isP18 = isPort18Fn(run);
      const is12z = /12z/i.test(String(run.name || run.id || ''));
      const portKey = isP18 ? 'met18' : (is12z ? 'met12' : 'met00');
      const portSendZ = (st.txMeta && st.txMeta[`${portKey}SendZ`]) || '';
      const portRadioDhg = (st.txMeta && st.txMeta[`${portKey}RadioDhg`]) || '';
      const slot = is12z ? '1930' : '0730';
      const sd = (st.txMeta && st.txMeta['safety' + slot + 'Data']) || {};
      const doneCount = mmSteps.filter(s => run.checks && run.checks[s.id]?.done).length;
      const evSmm = evalDelayFn ? evalDelayFn(portKey, portSendZ) : { late: false };
      const evRad = evalDelayFn ? evalDelayFn(`${portKey}_radio`, portRadioDhg) : { late: false };
      const lateBadge = (evSmm.late || evRad.late)
        ? `<button type="button" class="btn btn-xs btn-danger" onclick="abrirModalMotivoAtraso('${evRad.late ? `${portKey}_radio` : portKey}', false)" title="Atraso detectado — registrar motivo">⚠️ ${evRad.late ? 'Atraso Rádio' : 'Atraso SMM'}</button>`
        : `<button type="button" class="btn btn-xs btn-warn" onclick="abrirModalMotivoAtraso('${portKey}', false)" title="Relatar atraso manualmente">⚠️</button>`;
      const fieldsHtml = `
        <div class="smm-fs-tx-grid">
          <div class="smm-fs-tx-box" style="grid-column:span 1;">
            <label>PORT ${isP18 ? '18Z' : (is12z ? '12Z' : '00Z')} — Envio SMM (Z)</label>
            <div style="display:flex;gap:4px;">
              <input type="text" class="mono ${evSmm.late ? 'is-late' : ''}" style="flex:1;" data-smm-time="hhmm" inputmode="numeric" maxlength="5" value="${esc(portSendZ)}" placeholder="${is12z ? '15:37' : (isP18 ? '19:12' : '03:29')}" oninput="atualizarTxMetaCampoV46('${portKey}SendZ',this.value)" />
              <button type="button" class="btn btn-xs btn-info" onclick="carimbarHoraCampoChecklistV48('port','${portKey}','sendZ')" title="Carimbar hora Zulu atual (SMM)">⏱️</button>
            </div>
          </div>
          <div class="smm-fs-tx-box" style="grid-column:span 2;">
            <label style="display:flex;justify-content:space-between;align-items:center;"><span>DHG Envio Rádio (RECIM)</span>${lateBadge}</label>
            <div style="display:flex;gap:4px;">
              <input type="text" class="mono ${evRad.late ? 'is-late' : ''}" style="flex:1;" value="${esc(portRadioDhg)}" placeholder="Ex: O201545Z/DEZ/2026" oninput="atualizarTxMetaCampoV46('${portKey}RadioDhg',this.value)" />
              <button type="button" class="btn btn-xs btn-purple" onclick="carimbarHoraCampoChecklistV48('port','${portKey}','radioDhg')" title="Carimbar DHG atual da Rádio">⏱️ DHG</button>
            </div>
          </div>
          ${isP18 ? '<div class="smm-fs-tx-note">PORT 18: somente Envio SMM e DHG Envio Rádio</div>' : `
          <div class="smm-fs-tx-box">
            <label>SafetyNET — Reference Number</label>
            <input type="text" class="mono" value="${esc(sd.snId || '')}" placeholder="Ex: 1320241" oninput="atualizarCampoSafetyV46('${slot}','snId',this.value)" />
          </div>
          <div class="smm-fs-tx-box">
            <label>SafetyNET — EGC ID</label>
            <input type="text" class="mono" value="${esc(sd.snEgc || '')}" placeholder="Ex: EGC ID" oninput="atualizarCampoSafetyV46('${slot}','snEgc',this.value)" />
          </div>
          <div class="smm-fs-tx-box">
            <label>SafetyNET — INS (Z) / TRM</label>
            <div style="display:flex;gap:4px;"><input type="text" class="mono" style="flex:1;min-width:52px;" data-smm-time="hhmm" inputmode="numeric" maxlength="5" value="${esc(sd.snHora || '')}" placeholder="19:25" oninput="atualizarCampoSafetyV46('${slot}','snHora',this.value)" /><input type="text" class="mono" style="width:52px;text-align:center;" data-smm-time="hhmm" inputmode="numeric" maxlength="5" value="${esc(sd.snTrm || '')}" placeholder="${slot === '1930' ? '19:30' : '07:30'}" title="TRM Inmarsat (Z)" oninput="atualizarCampoSafetyV46('${slot}','snTrm',this.value)" /><button type="button" class="btn btn-xs btn-info" onclick="carimbarHoraCampoChecklistV48('safety','${slot}','snHora')" title="Carimbar hora Zulu atual">⏱️</button></div>
          </div>
          <div class="smm-fs-tx-box">
            <label>SafetyCAST — Reference ID</label>
            <input type="text" class="mono" value="${esc(sd.irId || '')}" placeholder="ID Iridium" oninput="atualizarCampoSafetyV46('${slot}','irId',this.value)" />
          </div>
          <div class="smm-fs-tx-box">
            <label>SafetyCAST — INS (Z) / TRM</label>
            <div style="display:flex;gap:4px;"><input type="text" class="mono" style="flex:1;min-width:52px;" data-smm-time="hhmm" inputmode="numeric" maxlength="5" value="${esc(sd.irHora || '')}" placeholder="19:25" oninput="atualizarCampoSafetyV46('${slot}','irHora',this.value)" /><input type="text" class="mono" style="width:52px;text-align:center;" data-smm-time="hhmm" inputmode="numeric" maxlength="5" value="${esc(sd.irTrm || '')}" placeholder="${slot === '1930' ? '19:30' : '07:30'}" title="TRM Iridium (Z)" oninput="atualizarCampoSafetyV46('${slot}','irTrm',this.value)" /><button type="button" class="btn btn-xs btn-info" onclick="carimbarHoraCampoChecklistV48('safety','${slot}','irHora')" title="Carimbar hora Zulu atual">⏱️</button></div>
          </div>
          <div class="smm-fs-tx-box">
            <label>SafetyCAST — Tamanho (KB)</label>
            <input type="text" class="mono" value="${esc(sd.irKb || '')}" placeholder="2,568" oninput="atualizarCampoSafetyV46('${slot}','irKb',this.value)" />
          </div>`}
        </div>`;
      return `<div class="smm-fs-card">
        <div class="smm-fs-card-title">${esc(run.name || run.id)} <span>${doneCount}/${mmSteps.length}</span></div>
        ${fieldsHtml}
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

    // No turno Diurno (Manhã), inclui bloco próprio do PORT 18 (somente Envio SMM + DHG Rádio, sem SafetyNET/SafetyCAST) caso não haja rodada extra dedicada
    let port18MorningBlockHtml = '';
    if (fsTurnoAtivoV47 === 'diurno' && !roundsToShow.some(r => isPort18Fn(r))) {
      const p18SendZ = (st.txMeta && st.txMeta.met18SendZ) || '';
      const p18RadioDhg = (st.txMeta && st.txMeta.met18RadioDhg) || '';
      const ev18Smm = evalDelayFn ? evalDelayFn('met18', p18SendZ) : { late: false };
      const ev18Rad = evalDelayFn ? evalDelayFn('met18_radio', p18RadioDhg) : { late: false };
      const p18LateBadge = (ev18Smm.late || ev18Rad.late)
        ? `<button type="button" class="btn btn-xs btn-danger" onclick="abrirModalMotivoAtraso('${ev18Rad.late ? 'met18_radio' : 'met18'}', false)" title="Atraso detectado no PORT 18 — registrar motivo">⚠️ ${ev18Rad.late ? 'Atraso Rádio' : 'Atraso SMM'}</button>`
        : `<button type="button" class="btn btn-xs btn-warn" onclick="abrirModalMotivoAtraso('met18', false)" title="Relatar atraso manualmente">⚠️</button>`;
      const r12 = allRounds.find(r => r && (r.id === 'mm_12z' || /12z/i.test(String(r.name || r.id || '')))) || roundsToShow[0];
      const p18StepDone = Boolean(r12?.checks?.port18_sigad?.done);
      port18MorningBlockHtml = `
        <div id="smmFsPort18Block" class="smm-fs-card">
          <div class="smm-fs-card-title">📡 PORT 18 — Manhã / Diurno (até 23:30Z) <span>${p18StepDone ? '✓ Enviado' : 'Pendente'}</span></div>
          <div class="smm-fs-tx-grid">
            <div class="smm-fs-tx-box" style="grid-column:span 1;">
              <label>PORT 18Z — Envio SMM (Z)</label>
              <div style="display:flex;gap:4px;">
                <input type="text" class="mono ${ev18Smm.late ? 'is-late' : ''}" style="flex:1;" data-smm-time="hhmm" inputmode="numeric" maxlength="5" value="${esc(p18SendZ)}" placeholder="19:12" oninput="atualizarTxMetaCampoV46('met18SendZ',this.value)" />
                <button type="button" class="btn btn-xs btn-info" onclick="carimbarHoraCampoChecklistV48('port','met18','sendZ')" title="Carimbar hora Zulu atual (SMM)">⏱️</button>
              </div>
            </div>
            <div class="smm-fs-tx-box" style="grid-column:span 2;">
              <label style="display:flex;justify-content:space-between;align-items:center;"><span>DHG Envio Rádio (RECIM)</span>${p18LateBadge}</label>
              <div style="display:flex;gap:4px;">
                <input type="text" class="mono ${ev18Rad.late ? 'is-late' : ''}" style="flex:1;" value="${esc(p18RadioDhg)}" placeholder="Ex: O201916Z/DEZ/2026" oninput="atualizarTxMetaCampoV46('met18RadioDhg',this.value)" />
                <button type="button" class="btn btn-xs btn-purple" onclick="carimbarHoraCampoChecklistV48('port','met18','radioDhg')" title="Carimbar DHG atual da Rádio">⏱️ DHG</button>
              </div>
            </div>
            <div class="smm-fs-tx-note">PORT 18: somente Envio SMM e DHG Envio Rádio</div>
          </div>
          ${r12 ? `<div class="smm-fs-row ${p18StepDone ? 'is-row-done' : ''}">
            <div class="smm-fs-info"><strong>PORT 18 via SIGAD (Envio SMM + DHG Rádio)</strong></div>
            <button type="button" class="smm-chk-btn ${p18StepDone ? 'is-checked' : ''}" onclick="alternarEtapaMM('${esc(r12.id)}','port18_sigad'); setTimeout(renderizarFullscreenChecklistV45, 30);">${p18StepDone ? '✓ FEITO' : 'MARCAR'}</button>
          </div>` : ''}
        </div>`;
    }

    const allActiveBpmes = (Array.isArray(st.bpmes) ? st.bpmes : []).filter(b =>
      typeof global.bpmeAtivaNoDiaSMM === 'function' ? global.bpmeAtivaNoDiaSMM(b) : (b && b.cat !== 'AGUARDANDO')
    );
    const isNightShift = fsTurnoAtivoV47 === 'noturno';
    const visibleBpmes = isNightShift
      ? allActiveBpmes.filter(b => extrairCanaisBpmeV47(b).some(c => !c.done))
      : allActiveBpmes;
    const dockLayout = obterBpmeDockLayoutV51();
    const isCompactCol = dockLayout.zone === 'dock-col-left' || dockLayout.zone === 'dock-col-right';
    const bpmeDensityCls = isCompactCol
      ? 'is-column-dock'
      : (visibleBpmes.length >= 25 ? 'is-ultra-dense-bpme' : (visibleBpmes.length >= 12 ? 'is-dense-bpme' : 'is-horizontal-dock'));
    const bpmeInnerHtml = visibleBpmes.length
      ? `<div class="smm-bpme-grid-v48 ${bpmeDensityCls}">
        ${visibleBpmes.map(b => {
          const chs = extrairCanaisBpmeV47(b);
          const btnsHtml = chs.map(c => `
            <button type="button" class="smm-chk-btn ${c.done ? 'is-checked' : ''}" onclick="alternarEnvioBpmeChecklistV47('${esc(b.id)}','${esc(c.key)}')">
              ${c.done ? '✓ ' + esc(c.label) : esc(c.label)}
            </button>`).join('');
          return `<div class="smm-bpme-clean-card">
            <div class="smm-bpme-clean-head">
              <strong>${esc((b.number ? `BPME Nº ${b.number}` + (b.sol || b.name ? ' — ' : '') : '') + (b.sol || b.name || (b.number ? '' : 'BPME')))}</strong>
              ${b.cat ? `<span class="badge badge-warn">${esc(b.cat)}</span>` : ''}
            </div>
            <div class="smm-bpme-clean-btns">${btnsHtml}</div>
          </div>`;
        }).join('')}
        </div>`
      : `<div class="${isNightShift && allActiveBpmes.length ? 'smm-fs-ok-msg' : 'smm-fs-muted'}">${isNightShift && allActiveBpmes.length ? `✅ Sem BPMEs pendentes para o turno noturno (todas as ${allActiveBpmes.length} BPMEs do dia já foram enviadas).` : 'Nenhuma BPME em vigor hoje.'}</div>`;

    const floatStyle = dockLayout.zone === 'floating'
      ? `style="position:fixed;left:${dockLayout.x}px;top:${dockLayout.y}px;width:${dockLayout.w}px;z-index:10090;"`
      : '';
    const bpmeDockHtml = `<div id="smmFsBpmeDock" class="smm-fs-card smm-bpme-dock is-${esc(dockLayout.zone)}" ${floatStyle}>
      <div class="smm-bpme-dock-head" data-lock-allow="1" onpointerdown="iniciarArrasteBpmeDockV51(event)" title="Segure e arraste para encaixar em outra zona da tela ou deixar flutuante">
        <div class="smm-bpme-dock-title">
          <span class="smm-drag-grip">⠿</span>
          <strong>🚨 BPMEs em Vigor</strong>
          <span class="badge badge-info">${visibleBpmes.length}${isNightShift ? ' pend.' : ' ativa(s)'}</span>
          <small class="smm-dock-hint">Arraste p/ reposicionar</small>
        </div>
        <div class="smm-bpme-dock-ctrls" data-lock-allow="1">
          <button type="button" class="btn btn-xs ${dockLayout.zone === 'dock-top' ? 'btn-primary' : 'btn-ghost'}" data-lock-allow="1" onclick="definirBpmeDockZoneV51('dock-top')" title="Fixar da margem esquerda à direita (Topo)">⬌ Topo</button>
          <button type="button" class="btn btn-xs ${dockLayout.zone === 'dock-bottom' ? 'btn-primary' : 'btn-ghost'}" data-lock-allow="1" onclick="definirBpmeDockZoneV51('dock-bottom')" title="Fixar da margem esquerda à direita (Base)">⬌ Base</button>
          <button type="button" class="btn btn-xs ${dockLayout.zone === 'dock-col-right' ? 'btn-primary' : 'btn-ghost'}" data-lock-allow="1" onclick="definirBpmeDockZoneV51('dock-col-right')" title="Encaixar na coluna livre à direita">◧ Coluna</button>
          <button type="button" class="btn btn-xs ${dockLayout.zone === 'floating' ? 'btn-primary' : 'btn-ghost'}" data-lock-allow="1" onclick="definirBpmeDockZoneV51('floating')" title="Bloco flutuante redimensionável">❐ Flutuante</button>
        </div>
      </div>
      ${bpmeInnerHtml}
    </div>`;

    const optionalGroups = [
      { key: 'avisos', title: '⚠️ Avisos de Mau Tempo (Checklist Completo)', prefix: 'av_', steps: getSmmEventStepsV46('aviso') },
      { key: 'notaImprensa', title: '📰 Nota à Imprensa (Checklist Completo)', prefix: 'ni_', steps: getSmmEventStepsV46('nota_imprensa') },
      { key: 'alertaCnpa', title: '🚨 Alerta CNPA — Baía de Guanabara (Checklist Completo)', prefix: 'cnpa_', steps: getSmmEventStepsV46('alerta_cnpa') }
    ];
    const optHtml = optionalGroups.filter(g => cards[g.key]).map(g => {
      const doneCnt = g.steps.filter(s => !!optDone[g.prefix + s.id]).length;
      return `<div class="smm-fs-card">
        <div class="smm-fs-card-title"><span>${esc(g.title)}</span><div style="display:flex;align-items:center;gap:6px;"><span>${doneCnt}/${g.steps.length}</span><button type="button" class="btn btn-xs btn-danger" onclick="alternarCardMontavelV45('${g.key}')" title="Retirar módulo incluído desnecessariamente">✕ Retirar</button></div></div>
        ${g.steps.map((s, idx) => {
          const itemId = g.prefix + s.id;
          const isD = !!optDone[itemId];
          return `<div class="smm-fs-row ${isD ? 'is-row-done' : ''}">
            <div class="smm-fs-info"><strong>${idx + 1}. ${esc(s.label)}</strong></div>
            <button type="button" class="smm-chk-btn ${isD ? 'is-checked' : ''}" onclick="alternarItemOpcionalMontavelV45('${esc(itemId)}'); setTimeout(renderizarFullscreenChecklistV45, 30);">
              ${isD ? '✓ FEITO' : 'MARCAR'}
            </button>
          </div>`;
        }).join('')}
      </div>`;
    }).join('');

    const evHtml = events.map(ev => {
      const steps = Array.isArray(ev.steps) ? ev.steps : [];
      const evDone = steps.filter(s => s.done).length;
      return `<div class="smm-fs-card">
        <div class="smm-fs-card-title"><span>${esc(ev.title || ev.typeLabel)}</span><div style="display:flex;align-items:center;gap:6px;"><span>${evDone}/${steps.length}</span><button type="button" class="btn btn-xs btn-danger" onclick="removerEventoChecklistV47('${esc(ev.id)}')" title="Retirar este aviso/evento">✕ Retirar</button></div></div>
        ${steps.map(s => `<div class="smm-fs-row ${s.done ? 'is-row-done' : ''}">
          <div class="smm-fs-info"><strong>${esc(s.label)}</strong></div>
          <button type="button" class="smm-chk-btn ${s.done ? 'is-checked' : ''}" onclick="alternarEtapaEvento('${esc(ev.id)}','${esc(s.id)}'); setTimeout(renderizarFullscreenChecklistV45, 30);">
            ${s.done ? '✓ FEITO' : 'MARCAR'}
          </button>
        </div>`).join('')}
      </div>`;
    }).join('');

    const colLeftContent = `<div class="smm-fs-list">
      ${dockLayout.zone === 'dock-col-left' ? bpmeDockHtml : ''}
      <div class="smm-fs-card">
        <div class="smm-fs-card-title">Parte Fixa — Rotina Horária do Serviço</div>
        <div class="smm-fs-list">${fixedRows}</div>
      </div>
    </div>`;
    const colRightContent = `<div class="smm-fs-list">
      ${dockLayout.zone === 'dock-col-right' ? bpmeDockHtml : ''}
      ${optHtml}${evHtml}${(!optHtml && !evHtml && dockLayout.zone !== 'dock-col-right') ? '<div class="smm-fs-card"><div class="smm-fs-muted">Ative Avisos, Nota à Imprensa ou Alerta CNPA acima quando houver emissão no turno.</div></div>' : ''}
    </div>`;

    const lockBannerFs = isLocked
      ? `<div class="smm-lock-banner" style="margin-bottom:0;"><span>🔒 Checklist travado — qualquer tentativa de clique ou edição abrirá confirmação para destravar.</span><button type="button" class="btn btn-xs btn-warn" data-lock-allow="1" onclick="alternarTravaChecklistSMM()">🔓 Destravar</button></div>`
      : '';

    host.innerHTML = `
      <div class="smm-fs-top">
        <div>
          <h2>Checklist Completo &amp; Montável SMM (${fixedDone}/${scheduled.length} · ${pct}%)</h2>
          <small>Sincronização instantânea ativa com o sistema principal (BPMEs da margem esquerda à direita, arrastável).</small>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <button type="button" class="btn btn-sm" data-undo-btn="1" onclick="desfazerFaseChecklistSMM()" ${undoLen ? '' : 'disabled'} title="Desfazer última ação (até 10 fases)">↩️ Voltar (${undoLen}/10)</button>
          <button type="button" class="btn btn-sm ${isLocked ? 'btn-warn is-locked' : 'btn-ghost'}" data-lock-toggle="1" data-lock-allow="1" onclick="alternarTravaChecklistSMM()" title="Travar ou destravar alterações do checklist">${isLocked ? '🔒 Travado' : '🔒 Travar'}</button>
          <button type="button" class="btn btn-sm btn-ghost" data-fs-theme-toggle="1" data-lock-allow="1" onclick="alternarTemaChecklistFsV58()" title="Alternar entre tom Claro (padrão) e Escuro (turno noturno)">${fsTheme === 'dark' ? '☀️ Claro' : '🌑 Escuro'}</button>
          <button type="button" class="btn btn-sm ${cards.avisos ? 'btn-primary' : 'btn-ghost'}" onclick="alternarCardMontavelV45('avisos')">${cards.avisos ? '✓' : '+'} Avisos</button>
          <button type="button" class="btn btn-sm ${cards.notaImprensa ? 'btn-primary' : 'btn-ghost'}" onclick="alternarCardMontavelV45('notaImprensa')">${cards.notaImprensa ? '✓' : '+'} Nota à Imprensa</button>
          <button type="button" class="btn btn-sm ${cards.alertaCnpa ? 'btn-primary' : 'btn-ghost'}" onclick="alternarCardMontavelV45('alertaCnpa')">${cards.alertaCnpa ? '✓' : '+'} Alerta CNPA</button>
          <button type="button" class="btn btn-sm ${st.settings?.audioEnabled === false ? 'btn-ghost' : 'btn-success'}" data-lock-allow="1" onclick="alternarSomChecklistFsV48()" title="Ativar ou silenciar o som ao clicar no envio">${st.settings?.audioEnabled === false ? '🔇 Som Mudo' : '🔊 Som Ativo'}</button>
          <button type="button" class="btn btn-sm btn-info" data-lock-allow="1" onclick="baixarChecklistHtmlSeparadoV45()">⬇️ Baixar HTML Completo</button>
          <button type="button" class="btn btn-sm btn-warn" data-lock-allow="1" onclick="fecharChecklistTelaCheiaV45()">↩️ Retornar</button>
        </div>
      </div>
      ${lockBannerFs}
      ${dockLayout.zone === 'dock-top' ? bpmeDockHtml : ''}
      <div class="smm-fs-grid">
        ${colLeftContent}
        <div class="smm-fs-list">${shiftToggleHtml}${mmRows}${port18MorningBlockHtml}</div>
        ${colRightContent}
      </div>
      ${(dockLayout.zone === 'dock-bottom' || dockLayout.zone === 'floating') ? bpmeDockHtml : ''}`;
  }

  function abrirChecklistTelaCheiaV45() {
    if (typeof document !== 'undefined') document.title = 'Checklist Operacional Diário — SMM (CHM)';
    const host = document.getElementById('smmChecklistFullscreenHost');
    if (host) {
      host.classList.add('active');
      renderizarFullscreenChecklistV45();
    } else {
      const dest = typeof global.obterUrlChecklistTelaCheia === 'function'
        ? global.obterUrlChecklistTelaCheia()
        : (() => { const u = new URL(window.location.href); u.searchParams.set('modo', 'checklist'); return u.toString(); })();
      window.open(dest, '_blank');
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
          if (ev.data.optDone && typeof ev.data.optDone === 'object') {
            st.checklistOptionalDone = { ...(st.checklistOptionalDone || {}), ...ev.data.optDone };
          }
          if (ev.data.cards && typeof ev.data.cards === 'object') {
            st.checklistOptionalCards = { ...(st.checklistOptionalCards || {}), ...ev.data.cards };
          }
          if (Array.isArray(ev.data.mmRounds) && Array.isArray(st.mmRounds)) {
            ev.data.mmRounds.forEach(src => {
              if (src.portKey && typeof global.atualizarTxMetaCampoV46 === 'function') {
                if (typeof src.portSendZ === 'string') global.atualizarTxMetaCampoV46(`${src.portKey}SendZ`, src.portSendZ);
                if (typeof src.portRadioDhg === 'string') global.atualizarTxMetaCampoV46(`${src.portKey}RadioDhg`, src.portRadioDhg);
                if (typeof src.portSendZ !== 'string' && typeof src.portVal === 'string') global.atualizarTxMetaCampoV46(src.portKey, src.portVal);
              }
              if (src.slot && src.safety && typeof global.atualizarCampoSafetyV46 === 'function') {
                Object.keys(src.safety).forEach(fk => {
                  if (typeof src.safety[fk] === 'string') global.atualizarCampoSafetyV46(src.slot, fk, src.safety[fk]);
                });
              }
              const dst = st.mmRounds.find(r => r.id === src.id);
              if (!dst) return;
              if (Array.isArray(src.steps)) {
                if (!dst.checks) dst.checks = {};
                src.steps.forEach(s => {
                  if (!dst.checks[s.id]) dst.checks[s.id] = { done: false };
                  dst.checks[s.id].done = !!s.done;
                });
              }
            });
          }
          if (ev.data.port18 && typeof ev.data.port18 === 'object' && typeof global.atualizarTxMetaCampoV46 === 'function') {
            if (typeof ev.data.port18.sendZ === 'string') global.atualizarTxMetaCampoV46('met18SendZ', ev.data.port18.sendZ);
            if (typeof ev.data.port18.radioDhg === 'string') global.atualizarTxMetaCampoV46('met18RadioDhg', ev.data.port18.radioDhg);
          }
          if (ev.data.delayReasons && typeof ev.data.delayReasons === 'object') {
            if (!st.txMeta) st.txMeta = {};
            st.txMeta.delayReasons = { ...(st.txMeta.delayReasons || {}), ...ev.data.delayReasons };
          }
          if (Array.isArray(ev.data.bpmes) && Array.isArray(st.bpmes)) {
            ev.data.bpmes.forEach(src => {
              const dst = st.bpmes.find(b => b.id === src.id);
              if (!dst) return;
              if (Array.isArray(src.channels)) {
                src.channels.forEach(ch => {
                  if (ch.key === 'emailTimeZ' || ch.key === 'recimTimeZ') {
                    if (ch.done && !String(dst[ch.key] || '').trim() && typeof global.registrarEnvioBpme === 'function') {
                      global.registrarEnvioBpme(dst.id, ch.key);
                    } else if (!ch.done && String(dst[ch.key] || '').trim() && typeof global.limparEnvioBpme === 'function') {
                      global.limparEnvioBpme(dst.id, ch.key);
                    }
                  } else if (String(ch.key || '').startsWith('extra_')) {
                    const tag = ch.key.slice(6);
                    if (!dst.extraChannelDone) dst.extraChannelDone = {};
                    dst.extraChannelDone[tag] = !!ch.done;
                  }
                });
              }
            });
          }
          if (typeof ev.data.locked === 'boolean') {
            st.checklistLocked = ev.data.locked;
            st.checklistLockMeta = ev.data.locked
              ? { lockedAt: new Date().toISOString(), lockedBy: 'Checklist Avulso' }
              : { lockedAt: '', lockedBy: '' };
          }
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

  let customModalTabV52 = 'fainas';
  let customDragIdV52 = null;

  function alternarAbaPersonalizarChecklistV52(tab) {
    customModalTabV52 = tab === 'meteoro' ? 'meteoro' : 'fainas';
    abrirModalPersonalizarChecklistV46(customModalTabV52);
  }

  function abrirModalPersonalizarChecklistV46(initialTab) {
    const modal = document.getElementById('smmChecklistCustomModal');
    const body = document.getElementById('smmChecklistCustomBody');
    if (!modal || !body) return;
    if (initialTab === 'fainas' || initialTab === 'meteoro') customModalTabV52 = initialTab;
    const st = getSmmStateV45();
    const cfg = typeof global.getSmmCustomChecklistCfgV46 === 'function'
      ? global.getSmmCustomChecklistCfgV46()
      : (st?.settings?.customChecklistV46 || { hidden: {}, renamed: {}, added: {}, mmOrder: [], mmOverrides: {}, taskOrder: [] });
    const hiddenMap = cfg.hidden || {};
    const customList = Array.isArray(st?.customTasks) ? st.customTasks : [];
    const esc = global.escapeHtml || (s => String(s || ''));
    const allOrdered = getSmmScheduledTasksV45();

    const tabsBar = `
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;border-bottom:1px solid var(--border);padding-bottom:8px;">
        <button type="button" class="btn btn-sm ${customModalTabV52 === 'fainas' ? 'btn-primary' : 'btn-ghost'}" onclick="alternarAbaPersonalizarChecklistV52('fainas')">📋 Fainas do Checklist (${allOrdered.length})</button>
        <button type="button" class="btn btn-sm ${customModalTabV52 === 'meteoro' ? 'btn-primary' : 'btn-ghost'}" onclick="alternarAbaPersonalizarChecklistV52('meteoro')">🌊 Etapas Meteoromarinha Diário (12Z &amp; 00Z)</button>
      </div>`;

    if (customModalTabV52 === 'meteoro') {
      const baseMm = Array.isArray(global.METEOROMARINHA_STEPS) ? global.METEOROMARINHA_STEPS : [];
      const addedMm = Array.isArray(cfg.added?.mm) ? cfg.added.mm : [];
      const deletedMap = cfg.deleted || {};
      const mmMerged = [
        ...baseMm.filter(s => !deletedMap[`mm:${s.id}`]).map(s => ({ ...s, isExtra: false })),
        ...addedMm.filter(s => !deletedMap[`mm:${s.id}`]).map(s => ({ ...s, isExtra: true }))
      ];
      const mmOrder = Array.isArray(cfg.mmOrder) ? cfg.mmOrder : [];
      const idxMm = new Map(mmOrder.map((id, i) => [id, i]));
      mmMerged.sort((a, b) => (idxMm.has(a.id) ? idxMm.get(a.id) : 9999) - (idxMm.has(b.id) ? idxMm.get(b.id) : 9999));

      const rowsHtml = mmMerged.map((s, idx) => {
        const ov = (cfg.mmOverrides && cfg.mmOverrides[s.id]) || {};
        const lblVal = ov.label || cfg.renamed?.[`mm:${s.id}`] || s.label || '';
        const modeVal = (ov.mode === 'auto' || ov.mode === 'manual') ? ov.mode : (s.mode || 'manual');
        const hintVal = ov.hint !== undefined ? ov.hint : (s.hint || '');
        const visible = !hiddenMap[`mm:${s.id}`];
        const port18Tag = s.id === 'port18_sigad' ? '<span class="badge badge-info" title="PORT 18 aparece somente na Rodada 12Z">Só 12Z</span>' : '';
        return `
          <div draggable="true" data-mm-id="${esc(s.id)}"
               ondragstart="window._smmMmDragId='${esc(s.id)}'"
               ondragover="event.preventDefault()"
               ondrop="event.preventDefault();if(window._smmMmDragId)reordenarEtapaMeteoroV52(window._smmMmDragId,'${esc(s.id)}')"
               style="display:grid;grid-template-columns:24px 28px 1.2fr 92px 1.2fr auto;gap:6px;align-items:center;padding:6px 8px;border:1px solid var(--border);border-radius:8px;background:var(--bg-subtle);">
            <span title="Arraste para reordenar" style="cursor:grab;color:var(--text-dim);text-align:center;font-weight:800;">⠿</span>
            <input type="checkbox" ${visible ? 'checked' : ''} title="Ativar / Ocultar etapa" onchange="alternarVisibilidadeEtapaMeteoroV52('${esc(s.id)}', this.checked)" />
            <div style="display:flex;flex-direction:column;gap:2px;min-width:0;">
              <input class="inline-input" type="text" value="${esc(lblVal)}" placeholder="Nome da etapa" onchange="atualizarEtapaMeteoroV52('${esc(s.id)}',{label:this.value})" style="width:100%;font-weight:700;font-size:0.78rem;" />
              <div style="display:flex;gap:4px;align-items:center;">
                <span class="mono" style="font-size:0.65rem;color:var(--text-dim);">#${idx + 1}</span>
                ${port18Tag}
                ${s.isExtra ? '<span class="badge badge-success">Personalizada</span>' : ''}
              </div>
            </div>
            <select class="inline-input" onchange="atualizarEtapaMeteoroV52('${esc(s.id)}',{mode:this.value})" style="font-size:0.74rem;font-weight:700;">
              <option value="manual" ${modeVal === 'manual' ? 'selected' : ''}>MAN</option>
              <option value="auto" ${modeVal === 'auto' ? 'selected' : ''}>AUT</option>
            </select>
            <input class="inline-input" type="text" value="${esc(hintVal)}" placeholder="Dica / orientação ao passar o mouse" onchange="atualizarEtapaMeteoroV52('${esc(s.id)}',{hint:this.value})" style="width:100%;font-size:0.74rem;" />
            <div style="display:flex;gap:3px;">
              <button type="button" class="btn btn-xs btn-ghost" onclick="moverEtapaMeteoroV52('${esc(s.id)}',-1)" title="Subir">↑</button>
              <button type="button" class="btn btn-xs btn-ghost" onclick="moverEtapaMeteoroV52('${esc(s.id)}',1)" title="Descer">↓</button>
              <button type="button" class="btn btn-xs btn-danger" onclick="excluirEtapaMeteoroV54('${esc(s.id)}')" title="Excluir etapa do Meteoromarinha">🗑️</button>
            </div>
          </div>`;
      }).join('');

      body.innerHTML = `${tabsBar}
        <div style="display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;background:var(--accent-soft);border:1px solid var(--accent-border);border-radius:8px;padding:8px 10px;">
            <span style="font-size:0.76rem;color:var(--text);"><b>Edição Completa 12Z &amp; 00Z:</b> renomeie, exclua, adicione, oculte ou reordene qualquer etapa do Meteoromarinha (vale automaticamente para <b>12Z</b> e <b>00Z</b>, mantendo <i>PORT 18</i> exclusivo da 12Z).</span>
            <button type="button" class="btn btn-xs btn-warn" onclick="restaurarEtapasMeteoroPadraoV52()">↺ Restaurar Padrão</button>
          </div>
          <div style="display:grid;grid-template-columns:1.3fr 100px 1.3fr auto;gap:6px;align-items:end;padding:9px 10px;border:1px solid var(--success-border);background:var(--success-soft);border-radius:8px;">
            <div class="field"><label for="mmCustAddLabelV52">Nova Etapa (12Z &amp; 00Z) *</label><input id="mmCustAddLabelV52" type="text" placeholder="Ex.: Conferir bóias PNBOIA / Boia RJ" /></div>
            <div class="field"><label for="mmCustAddModeV52">Tipo</label><select id="mmCustAddModeV52"><option value="manual">MAN</option><option value="auto">AUT</option></select></div>
            <div class="field"><label for="mmCustAddHintV52">Dica (opc.)</label><input id="mmCustAddHintV52" type="text" placeholder="Instrução exibida no cursor..." /></div>
            <button type="button" class="btn btn-sm btn-success" onclick="adicionarEtapaMeteoroCustomV52()">➕ Adicionar</button>
          </div>
          <div class="smm-modal-scroll-list" style="display:flex;flex-direction:column;gap:5px;">${rowsHtml}</div>
        </div>`;
      modal.classList.add('open');
      return;
    }

    const baseTasks = Array.isArray(global.DEFAULT_SCHEDULED_TASKS) ? global.DEFAULT_SCHEDULED_TASKS : [];
    const deletedMapFainas = cfg.deleted || {};
    const taskOverridesMap = cfg.taskOverrides || {};
    const legacyOverrides = st?.settings?.taskOverrides || {};
    const combinedEditable = [
      ...baseTasks.filter(t => !deletedMapFainas[`fixed:${t.id}`]).map(t => {
        const ov = taskOverridesMap[t.id] || {};
        const ovLeg = legacyOverrides[t.id] || {};
        const noT = ov.noTime !== undefined ? Boolean(ov.noTime) : !String(ov.time ?? ovLeg.time ?? t.time ?? '').trim();
        return {
          id: t.id,
          isCustom: false,
          visible: !hiddenMap[`fixed:${t.id}`],
          title: ov.title || cfg.renamed?.[`fixed:${t.id}`] || t.title || '',
          desc: ov.desc !== undefined ? ov.desc : (t.desc || ''),
          time: noT ? '' : String(ov.time !== undefined ? ov.time : (ovLeg.time || t.time || '')),
          noTime: noT
        };
      }),
      ...customList.filter(t => t && !deletedMapFainas[`cust:${t.id}`]).map((t, cIdx) => {
        const noT = Boolean(t.noTime || !String(t.time || '').trim());
        return {
          id: t.id || `cust_idx_${cIdx}`,
          isCustom: true,
          visible: !hiddenMap[`cust:${t.id}`],
          title: t.title || '',
          desc: t.desc || '',
          time: noT ? '' : String(t.time || ''),
          noTime: noT
        };
      })
    ];
    const orderList = Array.isArray(cfg.taskOrder) ? cfg.taskOrder : [];
    const orderMap = new Map(orderList.map((id, i) => [id, i]));
    combinedEditable.sort((a, b) => {
      const ia = orderMap.has(a.id) ? orderMap.get(a.id) : null;
      const ib = orderMap.has(b.id) ? orderMap.get(b.id) : null;
      if (ia !== null && ib !== null) return ia - ib;
      if (ia !== null) return -1;
      if (ib !== null) return 1;
      if (a.noTime !== b.noTime) return a.noTime ? 1 : -1;
      return String(a.time || '').localeCompare(String(b.time || ''));
    });

    const fainasRowsHtml = combinedEditable.map((t, idx) => `
      <div draggable="true"
           ondragstart="window._smmTaskCfgDragId='${esc(t.id)}'"
           ondragover="event.preventDefault()"
           ondrop="event.preventDefault();if(window._smmTaskCfgDragId&&typeof reordenarFainaChecklistV52==='function'){reordenarFainaChecklistV52(window._smmTaskCfgDragId,'${esc(t.id)}');abrirModalPersonalizarChecklistV46('fainas');}"
           style="display:grid;grid-template-columns:22px 24px 92px 1.2fr 1.1fr auto;gap:6px;align-items:center;padding:6px 8px;border:1px solid ${t.isCustom ? 'var(--accent-border)' : 'var(--border)'};border-radius:8px;background:${t.isCustom ? 'var(--accent-soft)' : 'var(--bg-subtle)'};">
        <span title="Arraste para reordenar" style="cursor:grab;color:var(--text-dim);text-align:center;font-weight:800;">⠿</span>
        <input type="checkbox" ${t.visible ? 'checked' : ''} title="Ativar / Ocultar no Checklist" onchange="${t.isCustom ? `atualizarFainaChecklistV54('${esc(t.id)}',true,{hidden:!this.checked})` : `alternarVisibilidadeFainaPadraoV46('${esc(t.id)}',this.checked)`}" />
        <div style="display:flex;flex-direction:column;gap:2px;">
          <input class="inline-input mono" type="text" data-smm-time="hhmm" inputmode="numeric" maxlength="5" placeholder="HH:MM" value="${esc(t.noTime ? '' : t.time)}" ${t.noTime ? 'disabled' : ''} onchange="atualizarFainaChecklistV54('${esc(t.id)}',${t.isCustom},{time:this.value,noTime:false})" style="width:100%;font-size:0.74rem;${t.noTime ? 'opacity:0.45;' : ''}" />
          <label style="display:flex;align-items:center;gap:3px;font-size:0.65rem;color:var(--text-muted);cursor:pointer;">
            <input type="checkbox" ${t.noTime ? 'checked' : ''} onchange="atualizarFainaChecklistV54('${esc(t.id)}',${t.isCustom},{noTime:this.checked,time:this.checked?'':''})" />
            <span>Livre</span>
          </label>
        </div>
        <div style="display:flex;flex-direction:column;gap:2px;min-width:0;">
          <input class="inline-input" type="text" value="${esc(t.title)}" placeholder="Título da faina *" onchange="atualizarFainaChecklistV54('${esc(t.id)}',${t.isCustom},{title:this.value})" style="width:100%;font-weight:700;font-size:0.78rem;" />
          <span class="mono" style="font-size:0.64rem;color:var(--text-dim);">#${idx + 1} ${t.isCustom ? '• Personalizada' : '• Padrão'}</span>
        </div>
        <input class="inline-input" type="text" value="${esc(t.desc)}" placeholder="Descrição / orientação (opcional)" onchange="atualizarFainaChecklistV54('${esc(t.id)}',${t.isCustom},{desc:this.value})" style="width:100%;font-size:0.74rem;" />
        <div style="display:flex;gap:3px;">
          <button type="button" class="btn btn-xs btn-ghost" onclick="moverFainaChecklistV54('${esc(t.id)}',-1)" title="Subir">↑</button>
          <button type="button" class="btn btn-xs btn-ghost" onclick="moverFainaChecklistV54('${esc(t.id)}',1)" title="Descer">↓</button>
          <button type="button" class="btn btn-xs btn-danger" onclick="excluirFainaChecklistV54('${esc(t.id)}',${t.isCustom})" title="Excluir faina do Checklist">🗑️</button>
        </div>
      </div>`).join('') || '<div class="empty-state" style="padding:18px;">Todas as tarefas foram excluídas. Adicione uma nova acima ou clique em Restaurar Padrão.</div>';

    body.innerHTML = `${tabsBar}
      <div style="display:flex;flex-direction:column;gap:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;background:var(--accent-soft);border:1px solid var(--accent-border);border-radius:8px;padding:8px 10px;">
          <span style="font-size:0.76rem;color:var(--text);"><b>Checklist 100% Editável:</b> edite horário/título/descrição, arraste para reordenar, exclua qualquer tarefa (inclusive as fixas) ou adicione novas fainas.</span>
          <button type="button" class="btn btn-xs btn-warn" onclick="restaurarFainasChecklistPadraoV54()">↺ Restaurar Padrão</button>
        </div>
        <div style="display:grid;grid-template-columns:130px 1fr 1.1fr auto;gap:6px;align-items:end;padding:9px 10px;border:1px solid var(--success-border);background:var(--success-soft);border-radius:8px;">
          <div>
            <label style="display:flex;align-items:center;gap:4px;font-size:0.70rem;margin-bottom:3px;cursor:pointer;"><input id="chkCustNoTime" type="checkbox" onchange="const t=document.getElementById('chkCustTime');if(t){t.disabled=this.checked;t.style.opacity=this.checked?'0.45':'1';if(this.checked)t.value='';}" /> Sem horário (Livre)</label>
            <input id="chkCustTime" class="mono" type="text" data-smm-time="hhmm" inputmode="numeric" maxlength="5" placeholder="14:00" value="14:00" style="width:100%;" />
          </div>
          <div class="field"><label for="chkCustTitle">Nova Tarefa do Checklist *</label><input id="chkCustTitle" type="text" placeholder="Ex.: Conferir boia Cabo Frio" /></div>
          <div class="field"><label for="chkCustDesc">Descrição / Orientação (opc.)</label><input id="chkCustDesc" type="text" placeholder="Reflete no Checklist e no HTML completo" /></div>
          <button type="button" class="btn btn-sm btn-success" onclick="adicionarFainaCustomizadaV46()">➕ Incluir</button>
        </div>
        <div class="smm-modal-scroll-list" style="display:flex;flex-direction:column;gap:5px;">${fainasRowsHtml}</div>
      </div>`;
    modal.classList.add('open');
  }

  function _sincronizarPosEdicaoMeteoroV52(reopenModal = false) {
    if (typeof global.salvarEstado === 'function') global.salvarEstado();
    if (typeof global.renderizarTudo === 'function') global.renderizarTudo();
    renderizarFullscreenChecklistV45();
    if (reopenModal) abrirModalPersonalizarChecklistV46('meteoro');
  }

  function atualizarEtapaMeteoroV52(stepId, patch = {}) {
    const st = getSmmStateV45();
    if (!st || !stepId) return;
    if (!st.settings) st.settings = {};
    const cfg = typeof global.getSmmCustomChecklistCfgV46 === 'function'
      ? global.getSmmCustomChecklistCfgV46()
      : (st.settings.customChecklistV46 || (st.settings.customChecklistV46 = { hidden: {}, renamed: {}, added: {}, mmOrder: [], mmOverrides: {} }));
    if (!cfg.mmOverrides) cfg.mmOverrides = {};
    cfg.mmOverrides[stepId] = { ...(cfg.mmOverrides[stepId] || {}), ...patch };
    if (patch.label !== undefined && Array.isArray(cfg.added?.mm)) {
      const ex = cfg.added.mm.find(x => x && x.id === stepId);
      if (ex) {
        if (patch.label) ex.label = String(patch.label).trim();
        if (patch.mode) ex.mode = patch.mode;
        if (patch.hint !== undefined) ex.hint = patch.hint;
      }
    }
    _sincronizarPosEdicaoMeteoroV52(false);
    if (typeof global.mostrarToast === 'function') global.mostrarToast('✅ Etapa Meteoromarinha atualizada em 12Z e 00Z!');
  }

  function alternarVisibilidadeEtapaMeteoroV52(stepId, visible) {
    const st = getSmmStateV45();
    if (!st || !stepId) return;
    const cfg = typeof global.getSmmCustomChecklistCfgV46 === 'function' ? global.getSmmCustomChecklistCfgV46() : null;
    if (!cfg) return;
    if (!cfg.hidden) cfg.hidden = {};
    if (visible) delete cfg.hidden[`mm:${stepId}`];
    else cfg.hidden[`mm:${stepId}`] = true;
    _sincronizarPosEdicaoMeteoroV52(true);
  }

  function _obterListaOrdenadaTodosIdsMeteoroV52() {
    const cfg = typeof global.getSmmCustomChecklistCfgV46 === 'function' ? global.getSmmCustomChecklistCfgV46() : {};
    const baseMm = Array.isArray(global.METEOROMARINHA_STEPS) ? global.METEOROMARINHA_STEPS : [];
    const addedMm = Array.isArray(cfg.added?.mm) ? cfg.added.mm : [];
    const allIds = [...baseMm.map(s => s.id), ...addedMm.map(s => s.id)];
    const curOrder = Array.isArray(cfg.mmOrder) ? cfg.mmOrder : [];
    const idxMap = new Map(curOrder.map((id, i) => [id, i]));
    return allIds.sort((a, b) => (idxMap.has(a) ? idxMap.get(a) : 9999) - (idxMap.has(b) ? idxMap.get(b) : 9999));
  }

  function reordenarEtapaMeteoroV52(dragId, targetId) {
    if (!dragId || !targetId || dragId === targetId) return;
    const cfg = typeof global.getSmmCustomChecklistCfgV46 === 'function' ? global.getSmmCustomChecklistCfgV46() : null;
    if (!cfg) return;
    const ids = _obterListaOrdenadaTodosIdsMeteoroV52();
    const fromIdx = ids.indexOf(dragId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    const [m] = ids.splice(fromIdx, 1);
    ids.splice(toIdx, 0, m);
    cfg.mmOrder = ids;
    _sincronizarPosEdicaoMeteoroV52(true);
  }

  function moverEtapaMeteoroV52(stepId, delta) {
    const cfg = typeof global.getSmmCustomChecklistCfgV46 === 'function' ? global.getSmmCustomChecklistCfgV46() : null;
    if (!cfg) return;
    const ids = _obterListaOrdenadaTodosIdsMeteoroV52();
    const cur = ids.indexOf(stepId);
    const nxt = cur + Number(delta || 0);
    if (cur < 0 || nxt < 0 || nxt >= ids.length) return;
    const [m] = ids.splice(cur, 1);
    ids.splice(nxt, 0, m);
    cfg.mmOrder = ids;
    _sincronizarPosEdicaoMeteoroV52(true);
  }

  function adicionarEtapaMeteoroCustomV52() {
    const label = (document.getElementById('mmCustAddLabelV52')?.value || '').trim();
    const mode = document.getElementById('mmCustAddModeV52')?.value === 'auto' ? 'auto' : 'manual';
    const hint = (document.getElementById('mmCustAddHintV52')?.value || '').trim();
    if (!label) {
      if (typeof global.mostrarToast === 'function') global.mostrarToast('⚠️ Informe o título da nova etapa do Meteoromarinha.');
      return;
    }
    const cfg = typeof global.getSmmCustomChecklistCfgV46 === 'function' ? global.getSmmCustomChecklistCfgV46() : null;
    if (!cfg) return;
    if (!cfg.added) cfg.added = {};
    if (!Array.isArray(cfg.added.mm)) cfg.added.mm = [];
    const id = 'mm_cust_' + Date.now();
    cfg.added.mm.push({ id, mode, label, hint: hint || label, sub: false });
    if (Array.isArray(cfg.mmOrder) && cfg.mmOrder.length) cfg.mmOrder.push(id);
    _sincronizarPosEdicaoMeteoroV52(true);
    if (typeof global.mostrarToast === 'function') global.mostrarToast('✅ Etapa adicionada nas rodadas 12Z e 00Z!');
  }

  function removerEtapaMeteoroCustomV52(stepId) {
    excluirEtapaMeteoroV54(stepId);
  }

  function excluirEtapaMeteoroV54(stepId) {
    const cfg = typeof global.getSmmCustomChecklistCfgV46 === 'function' ? global.getSmmCustomChecklistCfgV46() : null;
    if (!cfg || !stepId) return;
    if (!cfg.deleted || typeof cfg.deleted !== 'object') cfg.deleted = {};
    const addedMm = Array.isArray(cfg.added?.mm) ? cfg.added.mm : [];
    const ehExtra = addedMm.some(x => x && x.id === stepId);
    if (ehExtra) {
      cfg.added.mm = addedMm.filter(x => x && x.id !== stepId);
    } else {
      cfg.deleted[`mm:${stepId}`] = true;
    }
    if (cfg.hidden) delete cfg.hidden[`mm:${stepId}`];
    if (cfg.mmOverrides) delete cfg.mmOverrides[stepId];
    if (Array.isArray(cfg.mmOrder)) cfg.mmOrder = cfg.mmOrder.filter(id => id !== stepId);
    _sincronizarPosEdicaoMeteoroV52(true);
  }

  function restaurarEtapasMeteoroPadraoV52() {
    const cfg = typeof global.getSmmCustomChecklistCfgV46 === 'function' ? global.getSmmCustomChecklistCfgV46() : null;
    if (!cfg) return;
    cfg.mmOrder = [];
    cfg.mmOverrides = {};
    if (cfg.added) cfg.added.mm = [];
    if (cfg.hidden) Object.keys(cfg.hidden).forEach(k => { if (k.startsWith('mm:')) delete cfg.hidden[k]; });
    if (cfg.deleted) Object.keys(cfg.deleted).forEach(k => { if (k.startsWith('mm:')) delete cfg.deleted[k]; });
    if (cfg.renamed) Object.keys(cfg.renamed).forEach(k => { if (k.startsWith('mm:')) delete cfg.renamed[k]; });
    _sincronizarPosEdicaoMeteoroV52(true);
  }

  function atualizarFainaChecklistV54(taskId, isCustom, patch = {}) {
    const st = getSmmStateV45();
    if (!st || !taskId) return;
    const cfg = typeof global.getSmmCustomChecklistCfgV46 === 'function' ? global.getSmmCustomChecklistCfgV46() : null;
    if (!cfg) return;
    if (isCustom) {
      const cust = (Array.isArray(st.customTasks) ? st.customTasks : []).find(x => x && x.id === taskId);
      if (cust) {
        if (patch.title !== undefined && String(patch.title).trim()) cust.title = String(patch.title).trim();
        if (patch.desc !== undefined) cust.desc = String(patch.desc).trim();
        if (patch.noTime !== undefined) cust.noTime = Boolean(patch.noTime);
        if (patch.time !== undefined) {
          cust.time = cust.noTime ? '' : String(patch.time || '').trim();
          cust.noTime = !cust.time;
        }
        cust.alertEnabled = !cust.noTime;
      }
      if (patch.hidden !== undefined) {
        if (!cfg.hidden) cfg.hidden = {};
        if (patch.hidden) cfg.hidden[`cust:${taskId}`] = true;
        else delete cfg.hidden[`cust:${taskId}`];
      }
    } else {
      if (!cfg.taskOverrides || typeof cfg.taskOverrides !== 'object') cfg.taskOverrides = {};
      const cur = cfg.taskOverrides[taskId] || {};
      const next = { ...cur };
      if (patch.title !== undefined && String(patch.title).trim()) next.title = String(patch.title).trim();
      if (patch.desc !== undefined) next.desc = String(patch.desc).trim();
      if (patch.noTime !== undefined) next.noTime = Boolean(patch.noTime);
      if (patch.time !== undefined) {
        next.time = next.noTime ? '' : String(patch.time || '').trim();
        if (!next.time && patch.noTime === undefined) next.noTime = true;
      }
      cfg.taskOverrides[taskId] = next;
    }
    if (typeof global.salvarEstado === 'function') global.salvarEstado();
    if (typeof global.renderizarTudo === 'function') global.renderizarTudo();
    renderizarFullscreenChecklistV45();
    if (patch.noTime !== undefined) abrirModalPersonalizarChecklistV46('fainas');
  }

  function moverFainaChecklistV54(taskId, delta) {
    const cfg = typeof global.getSmmCustomChecklistCfgV46 === 'function' ? global.getSmmCustomChecklistCfgV46() : null;
    if (!cfg || !taskId) return;
    const allIds = getSmmScheduledTasksV45().map(t => t.id);
    const cur = allIds.indexOf(taskId);
    const nxt = cur + Number(delta || 0);
    if (cur < 0 || nxt < 0 || nxt >= allIds.length) return;
    const [m] = allIds.splice(cur, 1);
    allIds.splice(nxt, 0, m);
    cfg.taskOrder = allIds;
    if (typeof global.salvarEstado === 'function') global.salvarEstado();
    if (typeof global.renderizarTudo === 'function') global.renderizarTudo();
    renderizarFullscreenChecklistV45();
    abrirModalPersonalizarChecklistV46('fainas');
  }

  function excluirFainaChecklistV54(taskId, isCustom) {
    const st = getSmmStateV45();
    const cfg = typeof global.getSmmCustomChecklistCfgV46 === 'function' ? global.getSmmCustomChecklistCfgV46() : null;
    if (!st || !cfg || !taskId) return;
    if (isCustom && Array.isArray(st.customTasks)) {
      st.customTasks = st.customTasks.filter(x => x && x.id !== taskId);
    } else {
      if (!cfg.deleted || typeof cfg.deleted !== 'object') cfg.deleted = {};
      cfg.deleted[`fixed:${taskId}`] = true;
    }
    if (cfg.hidden) { delete cfg.hidden[`fixed:${taskId}`]; delete cfg.hidden[`cust:${taskId}`]; }
    if (cfg.taskOverrides) delete cfg.taskOverrides[taskId];
    if (Array.isArray(cfg.taskOrder)) cfg.taskOrder = cfg.taskOrder.filter(id => id !== taskId);
    if (typeof global.salvarEstado === 'function') global.salvarEstado();
    if (typeof global.renderizarTudo === 'function') global.renderizarTudo();
    renderizarFullscreenChecklistV45();
    abrirModalPersonalizarChecklistV46('fainas');
  }

  function restaurarFainasChecklistPadraoV54() {
    const st = getSmmStateV45();
    const cfg = typeof global.getSmmCustomChecklistCfgV46 === 'function' ? global.getSmmCustomChecklistCfgV46() : null;
    if (!st || !cfg) return;
    cfg.taskOrder = [];
    cfg.taskOverrides = {};
    if (cfg.hidden) Object.keys(cfg.hidden).forEach(k => { if (k.startsWith('fixed:') || k.startsWith('cust:')) delete cfg.hidden[k]; });
    if (cfg.deleted) Object.keys(cfg.deleted).forEach(k => { if (k.startsWith('fixed:') || k.startsWith('cust:')) delete cfg.deleted[k]; });
    if (cfg.renamed) Object.keys(cfg.renamed).forEach(k => { if (k.startsWith('fixed:')) delete cfg.renamed[k]; });
    if (typeof global.salvarEstado === 'function') global.salvarEstado();
    if (typeof global.renderizarTudo === 'function') global.renderizarTudo();
    renderizarFullscreenChecklistV45();
    abrirModalPersonalizarChecklistV46('fainas');
  }

  function alternarVisibilidadeFainaPadraoV46(taskId, visible) {
    const st = getSmmStateV45();
    if (!st) return;
    if (!st.settings) st.settings = {};
    if (!st.settings.customChecklistV46 || typeof st.settings.customChecklistV46 !== 'object') {
      st.settings.customChecklistV46 = { hidden: {}, renamed: {}, added: {} };
    }
    if (!st.settings.customChecklistV46.hidden) st.settings.customChecklistV46.hidden = {};
    if (visible) delete st.settings.customChecklistV46.hidden[`fixed:${taskId}`];
    else st.settings.customChecklistV46.hidden[`fixed:${taskId}`] = true;
    if (typeof global.salvarEstado === 'function') global.salvarEstado();
    if (typeof global.renderizarTudo === 'function') global.renderizarTudo();
    renderizarFullscreenChecklistV45();
  }

  function adicionarFainaCustomizadaV46() {
    const noTime = Boolean(document.getElementById('chkCustNoTime')?.checked);
    const timeRaw = (document.getElementById('chkCustTime')?.value || '').trim();
    const time = (noTime || !timeRaw) ? '' : timeRaw;
    const isNoTime = noTime || !time;
    const title = (document.getElementById('chkCustTitle')?.value || '').trim();
    const desc = (document.getElementById('chkCustDesc')?.value || '').trim();
    if (!title) {
      if (typeof global.mostrarToast === 'function') global.mostrarToast('⚠️ Informe o título da tarefa.', 'warn');
      return;
    }
    const st = getSmmStateV45();
    if (!st) return;
    if (!Array.isArray(st.customTasks)) st.customTasks = [];
    const newId = 'cust_' + Date.now();
    st.customTasks.push({ id: newId, time, noTime: isNoTime, title, desc, alertEnabled: !isNoTime });
    const cfg = typeof global.getSmmCustomChecklistCfgV46 === 'function' ? global.getSmmCustomChecklistCfgV46() : null;
    if (cfg && Array.isArray(cfg.taskOrder) && cfg.taskOrder.length) cfg.taskOrder.push(newId);
    if (typeof global.salvarEstado === 'function') global.salvarEstado();
    if (typeof global.renderizarTudo === 'function') global.renderizarTudo();
    renderizarFullscreenChecklistV45();
    abrirModalPersonalizarChecklistV46('fainas');
    if (typeof global.mostrarToast === 'function') global.mostrarToast('✅ Tarefa adicionada ao Checklist e ao HTML avulso!');
  }

  function removerFainaCustomizadaV46(idx) {
    const st = getSmmStateV45();
    if (!Array.isArray(st?.customTasks)) return;
    const removed = st.customTasks[idx];
    st.customTasks.splice(idx, 1);
    const cfg = typeof global.getSmmCustomChecklistCfgV46 === 'function' ? global.getSmmCustomChecklistCfgV46() : null;
    if (removed?.id && cfg && Array.isArray(cfg.taskOrder)) {
      cfg.taskOrder = cfg.taskOrder.filter(x => x !== removed.id);
    }
    if (typeof global.salvarEstado === 'function') global.salvarEstado();
    if (typeof global.renderizarTudo === 'function') global.renderizarTudo();
    renderizarFullscreenChecklistV45();
    abrirModalPersonalizarChecklistV46('fainas');
  }

  function montarScriptChecklistStandaloneV46(jsonPayload) {
    return [
      'const INIT = ' + jsonPayload + ';',
      "const KEY = 'smm_standalone_checklist_v47';",
      "const DOCK_KEY = 'smm_standalone_bpme_dock_v51';",
      "const THEME_KEY = 'smm_standalone_theme_v58';",
      "const BC = typeof BroadcastChannel === 'function' ? new BroadcastChannel('smm_checklist_sync_v45') : null;",
      'let state = JSON.parse(localStorage.getItem(KEY) || \'null\') || INIT;',
      'if (typeof state.locked !== "boolean") state.locked = Boolean(INIT.locked);',
      'let dockLayout = JSON.parse(localStorage.getItem(DOCK_KEY) || \'null\') || { zone: "dock-top", x: 32, y: 120, w: 540 };',
      'let fsTheme = localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";',
      "if (!state.shift) state.shift = (new Date().getHours() >= 7 && new Date().getHours() < 19) ? 'diurno' : 'noturno';",
      'const MAX_UNDO = 10; let undoStack = [];',
      'function applyStandaloneTheme(){ document.body.classList.toggle("dark", fsTheme === "dark"); }',
      'function toggleTheme(){ fsTheme = fsTheme === "dark" ? "light" : "dark"; localStorage.setItem(THEME_KEY, fsTheme); applyStandaloneTheme(); render(); }',
      'function pushUndo(fieldKey){',
      '  const now = Date.now(); const snap = JSON.stringify(state);',
      '  const top = undoStack.length ? undoStack[undoStack.length - 1] : null;',
      '  if (top && fieldKey && top.fieldKey === fieldKey && (now - top.ts) < 2500) { top.ts = now; return; }',
      '  undoStack.push({ snap, ts: now, fieldKey: fieldKey || "" });',
      '  while (undoStack.length > MAX_UNDO) undoStack.shift();',
      '}',
      'function guardLock(acao){',
      '  if (!state.locked) return true;',
      '  if (confirm("O checklist está travado" + (acao ? (" (" + acao + ")") : "") + ".\\n\\nDeseja destravar para fazer alterações?")) {',
      '    state.locked = false; saveAndSync(); return true;',
      '  }',
      '  return false;',
      '}',
      'function toggleLock(){',
      '  if (state.locked) { guardLock("liberar alterações"); return; }',
      '  state.locked = true; saveAndSync();',
      '}',
      'function undoStep(){',
      '  if (!guardLock("desfazer alteração")) return;',
      '  if (!undoStack.length) return;',
      '  const item = undoStack.pop();',
      '  try { state = JSON.parse(item.snap); } catch(e) { return; }',
      '  saveAndSync();',
      '}',
      'function fmtTimeVal(raw, isDel){',
      '  const s = String(raw || ""); if (!s.trim()) return "";',
      '  const digs = s.replace(/\\D/g, ""); let v = "";',
      '  for (let i = 0; i < digs.length && v.length < 4; i++) {',
      '    const d = digs[i], n = Number(d), p = v.length;',
      '    if (p === 0) { if (n <= 2) v += d; }',
      '    else if (p === 1) { if (v[0] === "2" ? n <= 3 : true) v += d; }',
      '    else if (p === 2) { if (n <= 5) v += d; }',
      '    else v += d;',
      '  }',
      '  if (v.length <= 1) return v;',
      '  if (v.length === 2) return isDel ? v : (v + ":");',
      '  return v.slice(0, 2) + ":" + v.slice(2, 4);',
      '}',
      'function fmtTimeInput(el, ev){',
      '  if (!el) return; const raw = String(el.value || ""); const prevLen = Number(el.dataset.prevLen || 0);',
      '  const inType = String((ev && ev.inputType) || "");',
      '  const isDel = inType.startsWith("delete") || (prevLen > 0 && raw.length < prevLen);',
      '  const f = fmtTimeVal(raw, isDel);',
      '  if (f !== raw) el.value = f;',
      '  el.dataset.prevLen = String(el.value.length);',
      '}',
      "function beepClick(){ try{ if(state.muted) return; const C = window.AudioContext || window.webkitAudioContext; if(!C) return; const ctx = window.__smmAc || (window.__smmAc = new C()); const o = ctx.createOscillator(); const g = ctx.createGain(); o.type='sine'; o.frequency.value=880; g.gain.setValueAtTime(0.08, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime+0.09); o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime+0.09); }catch(e){} }",
      'function saveAndSync(skipSync, skipRender){',
      '  localStorage.setItem(KEY, JSON.stringify(state));',
      '  if (!skipSync) {',
      '    const schedMap = {};',
      "    (state.scheduled || []).forEach(x => { if(x.done) schedMap[x.id] = 'done'; });",
      '    const optDone = {};',
      '    Object.keys(state.optDefs || {}).forEach(k => (state.optDefs[k] || []).forEach(it => { if(it.done) optDone[it.id] = true; }));',
      "    if(BC) BC.postMessage({ ts: Date.now(), source: 'standalone-html', locked: !!state.locked, scheduled: schedMap, mmRounds: state.mmRounds, port18: state.port18 || null, bpmes: state.bpmes, optDone, cards: state.cards, delayReasons: state.delayReasons || {} });",
      '  }',
      '  if (!skipRender) render();',
      '}',
      'function setPort18Field(field, val, skipRender){ if(!guardLock("editar PORT 18")) return render(); pushUndo("p18_" + field); if(!state.port18) state.port18={sendZ:"",radioDhg:""}; state.port18[field]=val; saveAndSync(false, skipRender); }',
      'function stampPort18Send(){ if(!guardLock("carimbar PORT 18")) return; pushUndo(); if(!state.port18) state.port18={sendZ:"",radioDhg:""}; state.port18.sendZ=nowZ(); beepClick(); saveAndSync(); if(isPortLate("met18", state.port18.sendZ)) promptDelay("met18",false); }',
      'function stampPort18Radio(){ if(!guardLock("carimbar Rádio PORT 18")) return; pushUndo(); if(!state.port18) state.port18={sendZ:"",radioDhg:""}; state.port18.radioDhg=nowDhg(); beepClick(); saveAndSync(); if(isPortLate("met18", state.port18.radioDhg)) promptDelay("met18",true); }',
      'function setDockZone(z, coords){ dockLayout = { ...dockLayout, zone: z || "dock-top", ...(coords||{}) }; localStorage.setItem(DOCK_KEY, JSON.stringify(dockLayout)); render(); }',
      'function startDockDrag(ev){ if(ev.button && ev.button!==0) return; if(ev.target && ev.target.closest("button,input,select")) return; const dock=document.getElementById("bpmeDock"); const ov=document.getElementById("dropZonesOv"); if(!dock||!ov) return; ev.preventDefault(); const sr=dock.getBoundingClientRect(); const ox=ev.clientX-sr.left, oy=ev.clientY-sr.top; ov.classList.add("on"); dock.style.position="fixed"; dock.style.zIndex="999"; dock.style.width=Math.min(sr.width, window.innerWidth-24)+"px"; dock.style.left=sr.left+"px"; dock.style.top=sr.top+"px"; let hz=null; const onM=m=>{ dock.style.left=Math.max(6,Math.min(window.innerWidth-150,m.clientX-ox))+"px"; dock.style.top=Math.max(6,Math.min(window.innerHeight-80,m.clientY-oy))+"px"; hz=null; ov.querySelectorAll(".dz").forEach(z=>{ const r=z.getBoundingClientRect(); const h=m.clientX>=r.left&&m.clientX<=r.right&&m.clientY>=r.top&&m.clientY<=r.bottom; z.classList.toggle("on",h); if(h) hz=z.getAttribute("data-z"); }); }; const onU=()=>{ document.removeEventListener("pointermove",onM,true); document.removeEventListener("pointerup",onU,true); ov.classList.remove("on"); if(hz) setDockZone(hz); else { const fr=dock.getBoundingClientRect(); setDockZone("floating",{x:Math.round(fr.left),y:Math.round(fr.top),w:Math.round(fr.width)}); } }; document.addEventListener("pointermove",onM,true); document.addEventListener("pointerup",onU,true); }',
      'function toggleMute(){ state.muted = !state.muted; saveAndSync(); }',
      'function nowZ(){ const d = new Date(); return String(d.getUTCHours()).padStart(2,"0")+":"+String(d.getUTCMinutes()).padStart(2,"0"); }',
      'function nowDhg(){ const d = new Date(); const ms=["JAN","FEV","MAR","ABR","MAI","JUN","JUL","AGO","SET","OUT","NOV","DEZ"]; return "O"+String(d.getUTCDate()).padStart(2,"0")+String(d.getUTCHours()).padStart(2,"0")+String(d.getUTCMinutes()).padStart(2,"0")+"Z/"+ms[d.getUTCMonth()]+"/"+d.getUTCFullYear(); }',
      'function parseMinsZ(v){ const s=String(v||"").toUpperCase(); const d=s.match(/(?:[OIPR])?\\d{2}([01]\\d|2[0-3])([0-5]\\d)Z/); if(d) return parseInt(d[1],10)*60+parseInt(d[2],10); const m=s.match(/\\b([01]?\\d|2[0-3]):([0-5]\\d)\\b/); return m ? parseInt(m[1],10)*60+parseInt(m[2],10) : null; }',
      'function isPortLate(portKey, val){ const mins=parseMinsZ(val); if(mins===null) return false; const lim=portKey==="met12"?1050:(portKey==="met18"?1410:330); const diff=(mins-lim+1440)%1440; return diff>=1 && diff<=600; }',
      'function promptDelay(portKey, isRad){ const mot=prompt("Atraso detectado em "+portKey.toUpperCase()+(isRad?" (Rádio)":" (SMM)")+". Informe o motivo para constar na Passagem:"); if(mot&&mot.trim()){ pushUndo(); if(!state.delayReasons) state.delayReasons={}; state.delayReasons[isRad?(portKey+"_radio"):portKey]={hora:nowZ(),motivo:mot.trim()}; saveAndSync(); } }',
      'function stampPortSend(rIdx){ if(!guardLock("carimbar PORT")) return; const r=state.mmRounds?.[rIdx]; if(!r) return; pushUndo(); r.portSendZ=nowZ(); beepClick(); saveAndSync(); if(isPortLate(r.portKey, r.portSendZ)) promptDelay(r.portKey,false); }',
      'function stampPortRadio(rIdx){ if(!guardLock("carimbar Rádio PORT")) return; const r=state.mmRounds?.[rIdx]; if(!r) return; pushUndo(); r.portRadioDhg=nowDhg(); beepClick(); saveAndSync(); if(isPortLate(r.portKey, r.portRadioDhg)) promptDelay(r.portKey,true); }',
      'function setPortField(rIdx, field, val, skipRender){ if(!guardLock("editar PORT")) return render(); const r=state.mmRounds?.[rIdx]; if(!r) return; pushUndo("port_" + rIdx + "_" + field); r[field]=val; saveAndSync(false, skipRender); }',
      'function stampSafety(rIdx, field){ if(!guardLock("carimbar Safety")) return; if(state.mmRounds?.[rIdx]){ pushUndo(); if(!state.mmRounds[rIdx].safety) state.mmRounds[rIdx].safety = {}; state.mmRounds[rIdx].safety[field] = nowZ(); beepClick(); saveAndSync(); } }',
      'function setShift(sh){ state.shift = sh === "noturno" ? "noturno" : "diurno"; saveAndSync(); }',
      'function toggleTask(id){ if(!guardLock("marcar/desmarcar faina")) return; const t = (state.scheduled || []).find(x => x.id === id); if(t){ pushUndo(); t.done = !t.done; beepClick(); saveAndSync(); } }',
      'function toggleMmStep(rIdx, sIdx){ if(!guardLock("marcar/desmarcar etapa")) return; const s = state.mmRounds?.[rIdx]?.steps?.[sIdx]; if(s){ pushUndo(); s.done = !s.done; beepClick(); saveAndSync(); } }',
      'function setSafetyVal(rIdx, field, val, skipRender){ if(!guardLock("editar Safety")) return render(); if(state.mmRounds?.[rIdx]){ pushUndo("sf_" + rIdx + "_" + field); if(!state.mmRounds[rIdx].safety) state.mmRounds[rIdx].safety = {}; state.mmRounds[rIdx].safety[field] = val; saveAndSync(false, skipRender); } }',
      'function toggleBpmeCh(bIdx, chIdx){ if(!guardLock("marcar canal BPME")) return; const ch = state.bpmes?.[bIdx]?.channels?.[chIdx]; if(ch){ pushUndo(); ch.done = !ch.done; beepClick(); saveAndSync(); } }',
      'function toggleOptStep(groupKey, idx){ if(!guardLock("marcar item opcional")) return; const it = state.optDefs?.[groupKey]?.[idx]; if(it){ pushUndo(); it.done = !it.done; beepClick(); saveAndSync(); } }',
      'function toggleCard(k){ if(!guardLock("alterar bloco")) return; pushUndo(); state.cards[k] = !state.cards[k]; saveAndSync(); }',
      'function esc(v){ return String(v||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }',
      'function buildBpmeDockHtml(){',
      '  const bpIndexed = (state.bpmes || []).map((b, bi) => ({ b, bi }));',
      '  const bpFiltered = state.shift === "noturno" ? bpIndexed.filter(x => (x.b.channels || []).some(c => !c.done)) : bpIndexed;',
      '  const isCol = dockLayout.zone === "dock-col-right" || dockLayout.zone === "dock-col-left";',
      '  const bpCls = isCol ? "col-dock" : (bpFiltered.length >= 25 ? "ultra" : (bpFiltered.length >= 12 ? "dense" : "horiz"));',
      '  const body = bpFiltered.length ? (\'<div class="bpme-grid \'+bpCls+\'">\' + bpFiltered.map(({ b, bi }) => {',
      '    const btns = (b.channels || []).map((ch, ci) => \'<button class="btn-push btn-bpme \'+(ch.done?"is-checked":"")+\'" onclick="toggleBpmeCh(\'+bi+\',\'+ci+\')">\'+(ch.done?"✓ ":"")+esc(ch.label)+\'</button>\').join("");',
      '    return \'<div class="bpme-cell"><div class="bpme-nm">\'+esc(b.name)+\'</div><div class="bpme-row">\'+btns+\'</div></div>\';',
      '  }).join("") + \'</div>\') : \'<div class="muted-msg" style="font-size:12px;">Sem BPMEs pendentes neste turno.</div>\';',
      '  const fst = dockLayout.zone === "floating" ? (\' style="position:fixed;left:\'+dockLayout.x+\'px;top:\'+dockLayout.y+\'px;width:\'+dockLayout.w+\'px;z-index:950;"\') : "";',
      '  return \'<div id="bpmeDock" class="card bpme-dock is-\'+esc(dockLayout.zone)+\'"\'+fst+\'><div class="dock-head" onpointerdown="startDockDrag(event)"><span>⠿ 🚨 BPMEs em Vigor (\'+bpFiltered.length+\') <small class="muted-msg" style="font-weight:400;">arraste p/ encaixar</small></span><div class="dock-ctrls"><button class="d-btn \'+(dockLayout.zone==="dock-top"?"on":"")+\'" onclick="setDockZone(\\\'dock-top\\\')">⬌ Topo</button><button class="d-btn \'+(dockLayout.zone==="dock-bottom"?"on":"")+\'" onclick="setDockZone(\\\'dock-bottom\\\')">⬌ Base</button><button class="d-btn \'+(dockLayout.zone==="dock-col-right"?"on":"")+\'" onclick="setDockZone(\\\'dock-col-right\\\')">◧ Coluna</button><button class="d-btn \'+(dockLayout.zone==="floating"?"on":"")+\'" onclick="setDockZone(\\\'floating\\\')">❐ Flutuante</button></div></div>\'+body+\'</div>\';',
      '}',
      'function render(){',
      '  applyStandaloneTheme();',
      '  document.body.classList.toggle("locked", !!state.locked);',
      '  const lockBar = document.getElementById("lockBanner"); if(lockBar){ lockBar.style.display = state.locked ? "flex" : "none"; }',
      '  const bt = document.getElementById("btnTheme"); if(bt){ bt.textContent = fsTheme === "dark" ? "☀️ Claro" : "🌑 Escuro"; }',
      '  const bl = document.getElementById("btnLock"); if(bl){ bl.textContent = state.locked ? "🔒 Travado" : "🔒 Travar"; bl.classList.toggle("on-warn", !!state.locked); }',
      '  const bu = document.getElementById("btnUndo"); if(bu){ bu.textContent = "↩️ Voltar (" + undoStack.length + "/" + MAX_UNDO + ")"; bu.disabled = undoStack.length === 0; }',
      '  const mb = document.getElementById("btnMute"); if(mb){ mb.textContent = state.muted ? "🔇 Silenciado" : "🔊 Som Ativo"; mb.classList.toggle("on", !state.muted); }',
      '  document.getElementById("tAvisos").classList.toggle("on", !!state.cards.avisos);',
      '  document.getElementById("tNota").classList.toggle("on", !!state.cards.notaImprensa);',
      '  document.getElementById("tCnpa").classList.toggle("on", !!state.cards.alertaCnpa);',
      '  const dockHtml = buildBpmeDockHtml();',
      '  document.getElementById("dockTopHost").innerHTML = dockLayout.zone === "dock-top" ? dockHtml : "";',
      '  document.getElementById("dockBottomHost").innerHTML = (dockLayout.zone === "dock-bottom" || dockLayout.zone === "floating") ? dockHtml : "";',
      '  document.getElementById("colFixa").innerHTML = (dockLayout.zone==="dock-col-left" ? dockHtml : "") + (state.scheduled || []).map(t => \'<div class="row \'+(t.done?"is-row-done":"")+\'"><span class="tm">\'+esc(t.time || "Livre")+\'</span><div class="ttl"><strong>\'+esc(t.title)+\'</strong></div><button class="btn-push \'+(t.done?"is-checked":"")+\'" onclick="toggleTask(\\\'\'+esc(t.id)+\'\\\')">\'+(t.done?"✓ FEITO":"MARCAR")+\'</button></div>\').join("");',
      '  const shBar = \'<div class="shift-bar"><button class="shift-btn \'+(state.shift==="diurno"?"on":"")+\'" onclick="setShift(\\\'diurno\\\')">☀️ Diurno (Met. 12h)</button><button class="shift-btn \'+(state.shift==="noturno"?"on":"")+\'" onclick="setShift(\\\'noturno\\\')">🌙 Noturno (Met. 00h)</button></div>\';',
      '  const mmFiltered = (state.mmRounds || []).map((r, ri) => ({ r, ri })).filter(item => { const nm = String(item.r.name || item.r.id || "").toLowerCase(); return state.shift === "diurno" ? (nm.includes("12z") || nm.includes("18") || !nm.includes("00z")) : (nm.includes("00z") || (!nm.includes("12z") && !nm.includes("18"))); });',
      '  const mmHtml = mmFiltered.map(({ r, ri }) => {',
      '    const sd = r.safety || {}; const lS = isPortLate(r.portKey, r.portSendZ); const lR = isPortLate(r.portKey, r.portRadioDhg);',
      '    const tx = \'<div class="tx-grid"><div class="tx-box"><label>PORT Envio SMM (Z)</label><div style="display:flex;gap:4px;"><input inputmode="numeric" maxlength="5" class="\'+(lS?"late":"")+\'" style="flex:1;" value="\'+esc(r.portSendZ||"")+\'" placeholder="15:37" oninput="fmtTimeInput(this,event);setPortField(\'+ri+\',\\\'portSendZ\\\',this.value,true)" onchange="setPortField(\'+ri+\',\\\'portSendZ\\\',this.value)"><button class="btn-stamp" onclick="stampPortSend(\'+ri+\')" title="Carimbar Envio SMM (Z)">⏱️</button></div></div><div class="tx-box"><label>DHG Envio Rádio (RECIM)</label><div style="display:flex;gap:4px;"><input class="\'+(lR?"late":"")+\'" style="flex:1;" value="\'+esc(r.portRadioDhg||"")+\'" placeholder="O201545Z/DEZ/2026" onchange="setPortField(\'+ri+\',\\\'portRadioDhg\\\',this.value)"><button class="btn-stamp" onclick="stampPortRadio(\'+ri+\')" title="Carimbar DHG Rádio">⏱️DHG</button></div></div>\' + (r.isPort18 ? \'<div class="note-warn" style="grid-column:1/-1;font-size:12px;">PORT 18: somente Envio SMM e DHG Envio Rádio</div>\' : \'<div class="tx-box"><label>SafetyNET — Reference Number</label><input value="\'+esc(sd.snId)+\'" placeholder="Ex: 1320241" onchange="setSafetyVal(\'+ri+\',\\\'snId\\\',this.value)"></div><div class="tx-box"><label>SafetyNET — EGC ID</label><input value="\'+esc(sd.snEgc)+\'" placeholder="EGC ID" onchange="setSafetyVal(\'+ri+\',\\\'snEgc\\\',this.value)"></div><div class="tx-box"><label>SafetyNET — INS / TRM (Z)</label><div style="display:flex;gap:4px;"><input inputmode="numeric" maxlength="5" style="flex:1;min-width:48px;" value="\'+esc(sd.snHora)+\'" placeholder="19:25" oninput="fmtTimeInput(this,event);setSafetyVal(\'+ri+\',\\\'snHora\\\',this.value,true)" onchange="setSafetyVal(\'+ri+\',\\\'snHora\\\',this.value)"><input inputmode="numeric" maxlength="5" style="width:52px;text-align:center;" value="\'+esc(sd.snTrm||"")+\'" placeholder="TRM" oninput="fmtTimeInput(this,event);setSafetyVal(\'+ri+\',\\\'snTrm\\\',this.value,true)" onchange="setSafetyVal(\'+ri+\',\\\'snTrm\\\',this.value)"><button class="btn-stamp" onclick="stampSafety(\'+ri+\',\\\'snHora\\\')">⏱️</button></div></div><div class="tx-box"><label>SafetyCAST — Reference ID</label><input value="\'+esc(sd.irId)+\'" placeholder="ID Iridium" onchange="setSafetyVal(\'+ri+\',\\\'irId\\\',this.value)"></div><div class="tx-box"><label>SafetyCAST — INS / TRM (Z)</label><div style="display:flex;gap:4px;"><input inputmode="numeric" maxlength="5" style="flex:1;min-width:48px;" value="\'+esc(sd.irHora)+\'" placeholder="19:25" oninput="fmtTimeInput(this,event);setSafetyVal(\'+ri+\',\\\'irHora\\\',this.value,true)" onchange="setSafetyVal(\'+ri+\',\\\'irHora\\\',this.value)"><input inputmode="numeric" maxlength="5" style="width:52px;text-align:center;" value="\'+esc(sd.irTrm||"")+\'" placeholder="TRM" oninput="fmtTimeInput(this,event);setSafetyVal(\'+ri+\',\\\'irTrm\\\',this.value,true)" onchange="setSafetyVal(\'+ri+\',\\\'irTrm\\\',this.value)"><button class="btn-stamp" onclick="stampSafety(\'+ri+\',\\\'irHora\\\')">⏱️</button></div></div><div class="tx-box"><label>SafetyCAST — Tamanho (KB)</label><input value="\'+esc(sd.irKb)+\'" placeholder="2,568" onchange="setSafetyVal(\'+ri+\',\\\'irKb\\\',this.value)"></div>\') + \'</div>\';',
      '    const rows = (r.steps || []).map((s, si) => \'<div class="row \'+(s.done?"is-row-done":"")+\'"><div class="ttl">\'+esc(s.label)+\'</div><button class="btn-push \'+(s.done?"is-checked":"")+\'" onclick="toggleMmStep(\'+ri+\',\'+si+\')">\'+(s.done?"✓ FEITO":"MARCAR")+\'</button></div>\').join("");',
      '    return \'<div class="card"><div class="card-h"><span>\'+esc(r.name)+\'</span><span>\'+(r.steps||[]).filter(s=>s.done).length+\'/\'+(r.steps||[]).length+\'</span></div>\'+tx+rows+\'</div>\';',
      '  }).join("");',
      '  let port18Html = "";',
      '  if (state.shift === "diurno" && !mmFiltered.some(x => x.r && x.r.isPort18)) {',
      '    const p18 = state.port18 || { sendZ: "", radioDhg: "" };',
      '    const l18S = isPortLate("met18", p18.sendZ); const l18R = isPortLate("met18", p18.radioDhg);',
      '    const r12Idx = (state.mmRounds || []).findIndex(r => r && (r.id === "mm_12z" || /12z/i.test(String(r.name || r.id || ""))));',
      '    const p18StepIdx = r12Idx >= 0 ? (state.mmRounds[r12Idx].steps || []).findIndex(s => s.id === "port18_sigad") : -1;',
      '    const p18Done = (r12Idx >= 0 && p18StepIdx >= 0) ? !!state.mmRounds[r12Idx].steps[p18StepIdx].done : false;',
      '    port18Html = \'<div class="card"><div class="card-h"><span>📡 PORT 18 — Manhã / Diurno (até 23:30Z)</span><span>\'+(p18Done?"✓ Enviado":"Pendente")+\'</span></div><div class="tx-grid"><div class="tx-box"><label>PORT 18Z Envio SMM (Z)</label><div style="display:flex;gap:4px;"><input inputmode="numeric" maxlength="5" class="\'+(l18S?"late":"")+\'" style="flex:1;" value="\'+esc(p18.sendZ||"")+\'" placeholder="19:12" oninput="fmtTimeInput(this,event);setPort18Field(\\\'sendZ\\\',this.value,true)" onchange="setPort18Field(\\\'sendZ\\\',this.value)"><button class="btn-stamp" onclick="stampPort18Send()" title="Carimbar Envio SMM (Z)">⏱️</button></div></div><div class="tx-box"><label>DHG Envio Rádio (RECIM)</label><div style="display:flex;gap:4px;"><input class="\'+(l18R?"late":"")+\'" style="flex:1;" value="\'+esc(p18.radioDhg||"")+\'" placeholder="O201916Z/DEZ/2026" onchange="setPort18Field(\\\'radioDhg\\\',this.value)"><button class="btn-stamp" onclick="stampPort18Radio()" title="Carimbar DHG Rádio">⏱️DHG</button></div></div><div class="note-warn" style="grid-column:1/-1;font-size:12px;">PORT 18: somente Envio SMM e DHG Envio Rádio</div></div>\' + (r12Idx >= 0 && p18StepIdx >= 0 ? \'<div class="row \'+(p18Done?"is-row-done":"")+\'"><div class="ttl">PORT 18 via SIGAD (Envio SMM + DHG Rádio)</div><button class="btn-push \'+(p18Done?"is-checked":"")+\'" onclick="toggleMmStep(\'+r12Idx+\',\'+p18StepIdx+\')">\'+(p18Done?"✓ FEITO":"MARCAR")+\'</button></div>\' : "") + \'</div>\';',
      '  }',
      '  document.getElementById("colMm").innerHTML = shBar + mmHtml + port18Html;',
      '  const optMap = [{k:"avisos",t:"⚠️ Avisos de Mau Tempo"},{k:"notaImprensa",t:"📰 Nota à Imprensa"},{k:"alertaCnpa",t:"🚨 Alerta CNPA"}];',
      '  document.getElementById("colOpt").innerHTML = (dockLayout.zone==="dock-col-right" ? dockHtml : "") + (optMap.filter(g => state.cards[g.k]).map(g => { const arr = state.optDefs?.[g.k] || []; return \'<div class="card"><div class="card-h"><span>\'+g.t+\'</span><div style="display:flex;gap:8px;align-items:center;"><span>\'+arr.filter(x=>x.done).length+\'/\'+arr.length+\'</span><button class="btn-retirar" onclick="toggleCard(\\\'\'+g.k+\'\\\')">✕ Retirar</button></div></div>\'+arr.map((it, idx) => \'<div class="row \'+(it.done?"is-row-done":"")+\'"><div class="ttl">\'+(idx+1)+\'. \'+esc(it.label)+\'</div><button class="btn-push \'+(it.done?"is-checked":"")+\'" onclick="toggleOptStep(\\\'\'+g.k+\'\\\',\'+idx+\')">\'+(it.done?"✓ FEITO":"MARCAR")+\'</button></div>\').join("")+\'</div>\'; }).join("") || (dockLayout.zone==="dock-col-right" ? "" : "<div class=\'muted-msg\' style=\'font-size:13px;padding:12px;\'>Ative Avisos, Nota à Imprensa ou Alerta CNPA acima quando houver emissão.</div>"));',
      '}',
      'document.addEventListener("beforeinput", function(ev){ if(!state.locked) return; const el = ev.target; if(el && el.tagName === "INPUT") { ev.preventDefault(); guardLock("editar campo"); } }, true);',
      'document.addEventListener("keydown", function(ev){ if((ev.ctrlKey||ev.metaKey)&&!ev.altKey&&!ev.shiftKey&&String(ev.key||"").toLowerCase()==="z"){ if(undoStack.length||state.locked){ ev.preventDefault(); undoStep(); } } }, false);',
      'if (BC) { BC.onmessage = function(ev){ if(ev && ev.data && ev.data.source==="portal" && typeof ev.data.locked==="boolean" && ev.data.locked!==state.locked){ state.locked=ev.data.locked; saveAndSync(true); } }; }',
      'render();'
    ].join('\n');
  }

  function baixarChecklistHtmlSeparadoV45() {
    const st = getSmmStateV45();
    if (typeof global.garantirPortDualDataSMM === 'function') global.garantirPortDualDataSMM();
    const isPort18Fn = global.ehRodadaPort18V46 || ((run) => /port.?18/i.test(String((typeof run === 'object' ? (run?.name || run?.id) : run) || '')));
    const scheduled = getSmmScheduledTasksV45().map(t => ({
      id: t.id, time: t.time, title: t.title, desc: t.desc || '', done: !!(st?.taskStates?.[t.id]?.status === 'done')
    }));
    const mmRounds = (Array.isArray(st?.mmRounds) ? st.mmRounds : []).map(run => {
      const isP18 = isPort18Fn(run);
      const is12z = /12z/i.test(String(run.name || run.id || ''));
      const portKey = isP18 ? 'met18' : (is12z ? 'met12' : 'met00');
      const slot = is12z ? '1930' : '0730';
      const sd = (!isP18 && st?.txMeta && st.txMeta['safety' + slot + 'Data']) || {};
      return {
        id: run.id,
        name: run.name || run.id,
        isPort18: isP18,
        portKey,
        portVal: (st?.txMeta && st.txMeta[portKey]) || '',
        portSendZ: (st?.txMeta && st.txMeta[`${portKey}SendZ`]) || '',
        portRadioDhg: (st?.txMeta && st.txMeta[`${portKey}RadioDhg`]) || '',
        slot: isP18 ? '' : slot,
        safety: isP18 ? null : {
          snHora: sd.snHora || '',
          snTrm: sd.snTrm || '',
          snId: sd.snId || '',
          snEgc: sd.snEgc || '',
          irHora: sd.irHora || '',
          irTrm: sd.irTrm || '',
          irId: sd.irId || '',
          irKb: sd.irKb || ''
        },
        steps: getSmmMeteoroStepsV45(run).map(s => ({
          id: s.id,
          label: s.label,
          done: !!(run.checks && run.checks[s.id]?.done)
        }))
      };
    });
    const bpmes = (Array.isArray(st?.bpmes) ? st.bpmes : []).filter(b =>
      typeof global.bpmeAtivaNoDiaSMM === 'function' ? global.bpmeAtivaNoDiaSMM(b) : (b && b.cat !== 'AGUARDANDO')
    ).map(b => ({
      id: b.id,
      name: (b.number ? `BPME Nº ${b.number}` + (b.sol || b.name ? ' — ' : '') : '') + (b.sol || b.name || (b.number ? '' : 'BPME Ativa')),
      cat: b.cat || '',
      channels: extrairCanaisBpmeV47(b)
    }));
    const cards = garantirCardsMontaveisEstadoV45();
    const optDone = st?.checklistOptionalDone || {};
    const optDefs = {
      avisos: getSmmEventStepsV46('aviso').map(s => ({ id: 'av_' + s.id, label: s.label, done: !!optDone['av_' + s.id] })),
      notaImprensa: getSmmEventStepsV46('nota_imprensa').map(s => ({ id: 'ni_' + s.id, label: s.label, done: !!optDone['ni_' + s.id] })),
      alertaCnpa: getSmmEventStepsV46('alerta_cnpa').map(s => ({ id: 'cnpa_' + s.id, label: s.label, done: !!optDone['cnpa_' + s.id] }))
    };
    const portalOrigin = typeof global.obterUrlChecklistTelaCheia === 'function'
      ? global.obterUrlChecklistTelaCheia()
      : (typeof window !== 'undefined' ? `${window.location.href.split('?')[0]}?modo=checklist` : '');
    const port18 = {
      sendZ: (st?.txMeta && st.txMeta.met18SendZ) || '',
      radioDhg: (st?.txMeta && st.txMeta.met18RadioDhg) || ''
    };
    const jsonPayload = JSON.stringify({ shift: fsTurnoAtivoV47, locked: Boolean(st?.checklistLocked), scheduled, mmRounds, port18, bpmes, cards, optDefs }).replace(/<\/script>/gi, '<\\/script>');
    const jsCode = montarScriptChecklistStandaloneV46(jsonPayload);
    const html = [
      '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width,initial-scale=1" />',
      '<title>Checklist Completo SMM — Tela Cheia</title><style>',
      ':root{--bg:#F4F6F9;--card:#FFFFFF;--sub:#F8FAFC;--bd:#CBD5E1;--bd2:#E2E8F0;--txt:#1E293B;--mut:#475569;--acc:#0369A1;--done-bg:#ECFDF5;--done-bd:#10B981;--done-txt:#065F46;--inp-bg:#FFFFFF;--inp-bd:#94A3B8;--inp-txt:#0F172A;--pill-bg:#EFF6FF;--pill-txt:#0369A1;--pill-bd:#0284C7;--warn-tx:#B45309;--warn-bg:rgba(217,119,6,0.12);--warn-bd:rgba(217,119,6,0.4);}',
      'body.dark{--bg:#07111f;--card:#0f1f36;--sub:#0c1b2e;--bd:#1e3a5f;--bd2:#24456b;--txt:#e2e8f0;--mut:#94a3b8;--acc:#7dd3fc;--done-bg:rgba(16,185,129,0.22);--done-bd:#10b981;--done-txt:#a7f3d0;--inp-bg:#07111f;--inp-bd:#334155;--inp-txt:#f8fafc;--pill-bg:#0b223a;--pill-txt:#bae6fd;--pill-bd:#38bdf8;--warn-tx:#fbbf24;--warn-bg:rgba(245,158,11,0.14);--warn-bd:rgba(245,158,11,0.45);}',
      '*{box-sizing:border-box;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;}',
      'body{margin:0;background:var(--bg);color:var(--txt);padding:12px 14px;min-height:100vh;display:flex;flex-direction:column;gap:10px;}',
      'body.locked .col,body.locked .card{border-color:var(--warn-bd);}',
      '.top{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 14px;background:var(--card);border:1px solid var(--bd);border-radius:12px;}',
      '.top h1{margin:0;font-size:17px;color:var(--acc);}',
      '.top small,.muted-msg{color:var(--mut);}',
      '.note-warn{color:var(--warn-tx);font-weight:700;}',
      '.lock-banner{display:none;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:7px 12px;border-radius:9px;background:var(--warn-bg);border:1px solid var(--warn-bd);color:var(--warn-tx);font-size:12.5px;font-weight:700;}',
      '.cols{display:grid;grid-template-columns:repeat(3,minmax(300px,1fr));gap:12px;flex:1;align-items:start;}',
      '@media(max-width:1100px){.cols{grid-template-columns:1fr;}}',
      '.col{background:var(--sub);border:1px solid var(--bd);border-radius:12px;padding:11px;display:flex;flex-direction:column;gap:8px;}',
      '.col h2{margin:0 0 4px;font-size:14px;text-transform:uppercase;color:var(--acc);letter-spacing:.04em;}',
      '.card{background:var(--card);border:1px solid var(--bd2);border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:7px;}',
      '.card-h{font-size:14px;font-weight:800;color:var(--acc);display:flex;justify-content:space-between;align-items:center;gap:8px;}',
      '.bpme-dock.is-dock-top,.bpme-dock.is-dock-bottom{width:100%;margin:0;} .bpme-dock.is-floating{resize:both;overflow:auto;box-shadow:0 18px 48px rgba(15,23,42,.25);border-color:var(--pill-bd);}',
      '.dock-head{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding-bottom:6px;border-bottom:1px solid var(--bd2);cursor:grab;user-select:none;}',
      '.dock-ctrls{display:flex;gap:4px;flex-wrap:wrap;} .d-btn{padding:3px 7px;border-radius:6px;border:1px solid var(--bd);background:var(--sub);color:var(--txt);font-size:11px;font-weight:700;cursor:pointer;} .d-btn.on{background:#0284c7;border-color:#0284c7;color:#fff;}',
      '.drop-ov{display:none;position:fixed;inset:12px;z-index:900;pointer-events:none;grid-template-columns:1fr 1fr;gap:12px;padding:14px;background:rgba(15,23,42,.55);border-radius:14px;} .drop-ov.on{display:grid;}',
      '.dz{border:2px dashed #38bdf8;border-radius:12px;background:rgba(2,132,199,.18);display:flex;align-items:center;justify-content:center;font-weight:800;color:#ffffff;font-size:14px;} .dz.on{background:rgba(16,185,129,.35);border-color:#34d399;color:#ecfdf5;}',
      '.row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 11px;border-radius:10px;background:var(--sub);border:1.5px solid var(--bd);transition:background .15s,border-color .15s;}',
      '.row.is-row-done{background:var(--done-bg);border-color:var(--done-bd);} .row.is-row-done .ttl{color:var(--done-txt);font-weight:700;text-decoration:none;}',
      '.tm{font-family:monospace;font-weight:800;font-size:14px;color:var(--acc);min-width:48px;} .ttl{font-size:14.5px;flex:1;line-height:1.3;}',
      '.btn-push{min-width:108px;padding:8px 13px;border-radius:8px;border:1.5px solid var(--pill-bd);background:var(--pill-bg);color:var(--pill-txt);font-weight:800;font-size:12.5px;cursor:pointer;flex-shrink:0;}',
      '.btn-push.is-checked{background:#059669;border-color:#10b981;color:#fff;}',
      '.btn-retirar{padding:4px 9px;border-radius:7px;border:1px solid rgba(220,38,38,0.45);background:rgba(220,38,38,0.12);color:#dc2626;font-size:11.5px;font-weight:800;cursor:pointer;}',
      '.shift-bar{display:grid;grid-template-columns:1fr 1fr;gap:8px;}',
      '.shift-btn{padding:9px 10px;border-radius:9px;border:1.5px solid var(--bd);background:var(--card);color:var(--txt);font-weight:800;font-size:13px;cursor:pointer;}',
      '.shift-btn.on{background:#0284c7;border-color:#0284c7;color:#fff;}',
      '.pill{padding:7px 12px;border-radius:999px;border:1px solid var(--pill-bd);background:var(--pill-bg);color:var(--pill-txt);font-weight:700;cursor:pointer;font-size:12.5px;} .pill.on{background:#0284c7;color:#fff;border-color:#0284c7;} .pill.on-warn{background:#d97706;color:#fff;border-color:#d97706;} .pill:disabled{opacity:.45;cursor:not-allowed;}',
      '.tx-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-bottom:4px;}',
      '.tx-box{display:flex;flex-direction:column;gap:2px;} .tx-box label{font-size:10.5px;color:var(--mut);font-weight:700;text-transform:uppercase;}',
      '.tx-box input{background:var(--inp-bg);border:1px solid var(--inp-bd);border-radius:6px;color:var(--inp-txt);padding:6px 8px;font-size:13px;font-family:monospace;} .tx-box input.late{border-color:#dc2626;background:rgba(220,38,38,.12);}',
      '.btn-stamp{padding:4px 7px;border-radius:6px;border:1px solid var(--pill-bd);background:var(--pill-bg);color:var(--pill-txt);font-size:12px;cursor:pointer;font-weight:800;}',
      '.bpme-grid.horiz{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:6px;}',
      '.bpme-grid.col-dock{display:grid;grid-template-columns:repeat(auto-fill,minmax(145px,1fr));gap:5px;}',
      '.bpme-grid.dense{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:4px;}',
      '.bpme-grid.ultra{display:grid;grid-template-columns:repeat(auto-fill,minmax(105px,1fr));gap:3px;}',
      '.bpme-cell{background:var(--sub);border:1px solid var(--bd);border-radius:7px;padding:6px;display:flex;flex-direction:column;gap:4px;}',
      '.bpme-grid.ultra .bpme-cell{padding:4px;gap:3px;}',
      '.bpme-nm{font-size:11px;font-weight:800;color:var(--acc);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.bpme-grid.ultra .bpme-nm{font-size:10px;}',
      '.bpme-row{display:flex;flex-wrap:wrap;gap:4px;}',
      '.btn-bpme{min-width:0;padding:4px 6px;font-size:10.5px;flex:1;}',
      '.bpme-grid.ultra .btn-bpme{padding:3px 4px;font-size:9.5px;}',
      '</style></head><body>',
      '<div class="top"><div><h1>Checklist Completo &amp; Montável SMM (Sincronizado ao Vivo)</h1>',
      '<small id="statusTxt">Parte Fixa + Meteoromarinha + PORT/Rádio/Safety + BPMEs Full-Width Arrastáveis + Avisos/CNPA</small></div>',
      '<div style="display:flex;gap:8px;flex-wrap:wrap;">',
      '<button class="pill" id="btnUndo" onclick="undoStep()">↩️ Voltar (0/10)</button>',
      '<button class="pill" id="btnLock" onclick="toggleLock()">🔒 Travar</button>',
      '<button class="pill" id="btnTheme" onclick="toggleTheme()">🌑 Escuro</button>',
      '<button class="pill" id="btnMute" onclick="toggleMute()">🔊 Som Ativo</button>',
      '<button class="pill" id="tAvisos" onclick="toggleCard(\'avisos\')">+ Avisos</button>',
      '<button class="pill" id="tNota" onclick="toggleCard(\'notaImprensa\')">+ Nota Imprensa</button>',
      '<button class="pill" id="tCnpa" onclick="toggleCard(\'alertaCnpa\')">+ Alerta CNPA</button>',
      (portalOrigin ? '<a class="pill" href="' + portalOrigin + '" style="text-decoration:none;">Abrir Link Online</a>' : ''),
      '</div></div>',
      '<div id="lockBanner" class="lock-banner"><span>🔒 Checklist travado — qualquer tentativa de edição exibirá confirmação para destravar.</span><button class="pill on-warn" onclick="toggleLock()">🔓 Destravar</button></div>',
      '<div id="dockTopHost"></div>',
      '<div class="cols"><div class="col"><h2>⏰ Parte Fixa do Serviço</h2><div id="colFixa" style="display:flex;flex-direction:column;gap:6px;"></div></div>',
      '<div class="col"><h2>🌊 Meteoromarinha (PORT &amp; Safety)</h2><div id="colMm" style="display:flex;flex-direction:column;gap:8px;"></div></div>',
      '<div class="col"><h2>⚠️ Avisos, Nota &amp; CNPA</h2><div id="colOpt" style="display:flex;flex-direction:column;gap:8px;"></div></div></div>',
      '<div id="dockBottomHost"></div>',
      '<div id="dropZonesOv" class="drop-ov"><div class="dz" data-z="dock-top">⬌ Barra Superior (100%)</div><div class="dz" data-z="dock-col-right">◧ Coluna Livre (Direita)</div><div class="dz" data-z="dock-col-left">◨ Coluna Esquerda</div><div class="dz" data-z="dock-bottom">⬌ Barra Inferior (100%)</div></div>',
      `<script>\n${jsCode}\n</script></body></html>`
    ].join('\n');
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Checklist_Completo_SMM_${new Date().toISOString().slice(0, 10)}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    if (typeof global.mostrarToast === 'function') {
      global.mostrarToast('📄 HTML Completo do Checklist (Fixo + Meteoromarinha + BPME + Avisos/Nota/CNPA) baixado!', 'success');
    }
  }

  function aplicarFacilidadesTecladoMobileV50(root = (typeof document !== 'undefined' ? document : null)) {
    if (!root || typeof root.querySelectorAll !== 'function') return 0;
    let count = 0;
    const isSearchHint = id => /search|busca|filtro|filter|query/i.test(id);
    const isNumHint = id => !isSearchHint(id) && /cep|nip|addrnum|addrnumber|year|ano|days|dias|code|pin|numos|osnum|snid|snegc|grade|isval|qtd|seadays/i.test(id);
    const isDecHint = id => /kb|hora|hours|temporesposta/i.test(id);
    const isTelHint = id => /phone|tel|whats|ramal/i.test(id);
    const isEmailHint = id => /email|zimbra/i.test(id);
    const isNoCapHint = id => /email|zimbra|insta/i.test(id);

    const inputs = [];
    if (typeof root.matches === 'function' && root.matches('input')) inputs.push(root);
    root.querySelectorAll('input').forEach(el => inputs.push(el));
    for (let i = 0; i < inputs.length; i++) {
      const inp = inputs[i];
      if (!inp || inp.disabled || inp.readOnly) continue;
      if (inp.getAttribute('data-smm-time')) continue;
      const t = String(inp.type || 'text').toLowerCase();
      if (['hidden', 'checkbox', 'radio', 'file', 'button', 'submit', 'date', 'time', 'color', 'range'].includes(t)) continue;
      const key = `${inp.id || ''} ${inp.name || ''} ${inp.getAttribute('data-mask') || ''}`;

      if (isSearchHint(key) || t === 'search') {
        if (inp.getAttribute('inputmode') === 'numeric') inp.removeAttribute('inputmode');
      } else if ((isTelHint(key) || inp.getAttribute('data-mask') === 'phone-br') && t !== 'password') {
        if (t === 'text') { try { inp.type = 'tel'; } catch (_) {} }
        if (!inp.getAttribute('inputmode')) inp.setAttribute('inputmode', 'tel');
        if (!inp.getAttribute('autocomplete')) inp.setAttribute('autocomplete', 'tel');
        count++;
      } else if (isDecHint(key) || (t === 'number' && String(inp.getAttribute('step') || '').includes('.'))) {
        if (!inp.getAttribute('inputmode')) inp.setAttribute('inputmode', 'decimal');
        count++;
      } else if (isNumHint(key) || t === 'number') {
        if (!inp.getAttribute('inputmode')) inp.setAttribute('inputmode', 'numeric');
        if (/cep/i.test(key) && !inp.getAttribute('autocomplete')) inp.setAttribute('autocomplete', 'postal-code');
        count++;
      } else if (isEmailHint(key)) {
        if (!inp.getAttribute('inputmode')) inp.setAttribute('inputmode', 'email');
        if (/pessoal|email/i.test(key) && !/zimbra/i.test(key) && !inp.getAttribute('autocomplete')) inp.setAttribute('autocomplete', 'email');
        count++;
      }

      if (isNoCapHint(key) || t === 'email') {
        if (!inp.getAttribute('autocapitalize')) inp.setAttribute('autocapitalize', 'none');
        if (!inp.getAttribute('autocorrect')) inp.setAttribute('autocorrect', 'off');
        if (!inp.getAttribute('spellcheck')) inp.setAttribute('spellcheck', 'false');
      }

      if (/addrstreet/i.test(key) && !inp.getAttribute('autocomplete')) inp.setAttribute('autocomplete', 'street-address');
      if (/addrcity/i.test(key) && !inp.getAttribute('autocomplete')) inp.setAttribute('autocomplete', 'address-level2');
      if (/birthdate/i.test(key) && !inp.getAttribute('autocomplete')) inp.setAttribute('autocomplete', 'bday');

      if (!inp.getAttribute('enterkeyhint')) inp.setAttribute('enterkeyhint', 'next');
    }

    const containers = root.querySelectorAll('.adest-pub-card, .std-modal-body');
    for (let c = 0; c < containers.length; c++) {
      const edits = Array.from(containers[c].querySelectorAll('input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="file"])'))
        .filter(el => !el.disabled && !el.readOnly);
      if (edits.length) {
        edits.forEach((el, idx) => {
          el.setAttribute('enterkeyhint', idx === edits.length - 1 ? 'done' : 'next');
        });
      }
    }
    return count;
  }

  function vincularEnterParaAvancarMobileV50() {
    if (typeof document === 'undefined' || global.__smmMobileNavBoundV50) return;
    global.__smmMobileNavBoundV50 = true;
    document.addEventListener('focusin', ev => {
      const t = ev.target;
      if (t && t.tagName === 'INPUT') {
        const box = t.closest('.adest-pub-card, .std-modal-body, form, .card');
        if (box) aplicarFacilidadesTecladoMobileV50(box);
      }
    });
    document.addEventListener('keydown', ev => {
      if (ev.key !== 'Enter') return;
      const t = ev.target;
      if (!t || t.tagName !== 'INPUT' || t.hasAttribute('onkeydown')) return;
      const type = String(t.type || 'text').toLowerCase();
      if (['submit', 'button', 'checkbox', 'radio', 'file'].includes(type)) return;
      const scope = t.closest('.adest-pub-card, .std-modal-body');
      if (!scope) return;
      const fields = Array.from(scope.querySelectorAll('input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="file"]), select'))
        .filter(el => !el.disabled && !el.readOnly && el.offsetParent !== null);
      const idx = fields.indexOf(t);
      if (idx >= 0 && idx < fields.length - 1) {
        ev.preventDefault();
        try { fields[idx + 1].focus(); } catch (_) {}
      }
    });
  }

  /* --------------------------------------------------------------------------
     SILENCIADOR GLOBAL DE TOASTS DE CONFIRMAÇÃO / SUCESSO (v54.4)
     Mantém somente erros (❌) e alertas operacionais críticos (⚠️ / 🚫 / 🚨)
     -------------------------------------------------------------------------- */
  function ehToastCriticoOuErroV54(msg, opts = {}) {
    if (opts && typeof opts === 'object' && opts.force === true) return true;
    const tp = typeof opts === 'string'
      ? opts.toLowerCase()
      : String(opts?.type || '').toLowerCase();
    if (tp === 'error' || tp === 'danger' || tp === 'warn' || tp === 'warning') return true;
    const txt = String(msg ?? '').trim();
    if (!txt) return false;
    return /(?:⚠️|❌|🚫|🚨)|\berro\b|\bfalh|\binválid|\bobrigat|\bselecione\b|\bpreencha\b|\bsem conex|\bbloquead|não foi possível|\bnegad|\btimeout\b|\bexcedid|\bincorret[oa]|\bnão encontrad|não configurad/i.test(txt);
  }

  function instalarSilenciadorToastsRotinaV54() {
    if (typeof global.mostrarToast !== 'function' || global.mostrarToast.__smmQuietToastWrappedV54) return;
    const orig = global.mostrarToast;
    const wrapped = function (msg, opts = {}) {
      if (!ehToastCriticoOuErroV54(msg, opts)) return;
      return orig.call(this, msg, opts);
    };
    wrapped.__smmQuietToastWrappedV54 = true;
    global.mostrarToast = wrapped;
  }

  /* --------------------------------------------------------------------------
     INICIALIZACAO GLOBAL
     -------------------------------------------------------------------------- */
  function initUxOperacionalV45() {
    instalarSilenciadorToastsRotinaV54();
    vincularMascarasGlobaisV45();
    vincularEnterParaAvancarMobileV50();
    aplicarFacilidadesTecladoMobileV50();
    aplicarVisibilidadeAdminV45();
    aplicarIconesProfissionaisV45();
    iniciarModoChecklistTelaCheiaV45();
    if (typeof document !== 'undefined') {
      const chkDir = document.getElementById('chkUploadDiretoToolbarV45');
      if (chkDir) chkDir.checked = obterPrefUploadDiretoV45();
    }
    if (typeof document !== 'undefined' && document.body && typeof MutationObserver === 'function') {
      const ignoreSel = '#smmTaskProgressHud, #smmCompLiveMonitorV50, #smmCompLiveLogV50, #secAvisosKpis, #secMeteoroKpis, #secAvisosResultBody, #secMeteoroResultBody, #secAvisosProgress, #secMeteoroProgress, #clockLocal, #clockZulu, #toastWrap, #chatMessages, #smmGuideTooltip, #scheduledList, #mmContent, #eventsList, #secGraficosContainer, #secComandoContainer, #secAtendimentoContainer, #subMouraSheetsBody, #smmManualListV64, #smmManualDetailV64, #viewSinotica, #secFilesTableBody, #smmChart3dTooltipV65';
      const pendingRoots = new Set();
      let timer = null;
      const obs = new MutationObserver(mutations => {
        for (let i = 0; i < mutations.length; i++) {
          const mut = mutations[i];
          const tgt = mut.target;
          if (tgt && typeof tgt.closest === 'function' && tgt.closest(ignoreSel)) continue;
          const added = mut.addedNodes;
          for (let j = 0; j < added.length; j++) {
            const node = added[j];
            if (!node || node.nodeType !== 1) continue;
            if (typeof node.closest === 'function' && node.closest(ignoreSel)) continue;
            if ((typeof node.matches === 'function' && node.matches('button, input, [data-smm-icon]')) ||
                (typeof node.querySelector === 'function' && node.querySelector('button, input, [data-smm-icon]'))) {
              pendingRoots.add(node);
            }
          }
        }
        if (!pendingRoots.size || timer) return;
        timer = setTimeout(() => {
          timer = null;
          const batch = Array.from(pendingRoots);
          pendingRoots.clear();
          batch.forEach(r => {
            if (!r || !r.isConnected) return;
            aplicarIconesProfissionaisV45(r);
            aplicarFacilidadesTecladoMobileV50(r);
          });
        }, 250);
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
  global.isAdminModeUnlocked = estaModoAdminAtivoV45;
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
  global.reenviarBinarioArquivoSecaoV52 = reenviarBinarioArquivoSecaoV52;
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
  function alternarFiltroAtendimentoBtnV46(chkId, btnEl) {
    const chk = document.getElementById(chkId);
    if (!chk) return;
    chk.checked = !chk.checked;
    if (btnEl) btnEl.classList.toggle('is-active', chk.checked);
    if (typeof global.buscarArquivosAtendimentoCliente === 'function') {
      global.buscarArquivosAtendimentoCliente();
    }
  }

  global.alternarFiltroAtendimentoBtnV46 = alternarFiltroAtendimentoBtnV46;
  global.obterBpmeDockLayoutV51 = obterBpmeDockLayoutV51;
  global.definirBpmeDockZoneV51 = definirBpmeDockZoneV51;
  global.iniciarArrasteBpmeDockV51 = iniciarArrasteBpmeDockV51;
  global.carimbarHoraCampoChecklistV48 = carimbarHoraCampoChecklistV48;
  global.alternarSomChecklistFsV48 = alternarSomChecklistFsV48;
  global.obterTemaChecklistFsV58 = obterTemaChecklistFsV58;
  global.alternarTemaChecklistFsV58 = alternarTemaChecklistFsV58;
  global.selecionarTurnoChecklistV47 = selecionarTurnoChecklistV47;
  global.extrairCanaisBpmeV47 = extrairCanaisBpmeV47;
  global.alternarEnvioBpmeChecklistV47 = alternarEnvioBpmeChecklistV47;
  global.removerEventoChecklistV47 = removerEventoChecklistV47;
  global.renderizarFullscreenChecklistV45 = renderizarFullscreenChecklistV45;
  global.baixarChecklistHtmlSeparadoV45 = baixarChecklistHtmlSeparadoV45;
  global.abrirModalPersonalizarChecklistV46 = abrirModalPersonalizarChecklistV46;
  global.alternarAbaPersonalizarChecklistV52 = alternarAbaPersonalizarChecklistV52;
  global.atualizarEtapaMeteoroV52 = atualizarEtapaMeteoroV52;
  global.alternarVisibilidadeEtapaMeteoroV52 = alternarVisibilidadeEtapaMeteoroV52;
  global.reordenarEtapaMeteoroV52 = reordenarEtapaMeteoroV52;
  global.moverEtapaMeteoroV52 = moverEtapaMeteoroV52;
  global.adicionarEtapaMeteoroCustomV52 = adicionarEtapaMeteoroCustomV52;
  global.removerEtapaMeteoroCustomV52 = removerEtapaMeteoroCustomV52;
  global.excluirEtapaMeteoroV54 = excluirEtapaMeteoroV54;
  global.restaurarEtapasMeteoroPadraoV52 = restaurarEtapasMeteoroPadraoV52;
  global.atualizarFainaChecklistV54 = atualizarFainaChecklistV54;
  global.moverFainaChecklistV54 = moverFainaChecklistV54;
  global.excluirFainaChecklistV54 = excluirFainaChecklistV54;
  global.restaurarFainasChecklistPadraoV54 = restaurarFainasChecklistPadraoV54;
  global.ehToastCriticoOuErroV54 = ehToastCriticoOuErroV54;
  global.instalarSilenciadorToastsRotinaV54 = instalarSilenciadorToastsRotinaV54;
  global.alternarVisibilidadeFainaPadraoV46 = alternarVisibilidadeFainaPadraoV46;
  global.adicionarFainaCustomizadaV46 = adicionarFainaCustomizadaV46;
  global.removerFainaCustomizadaV46 = removerFainaCustomizadaV46;
  global.aplicarFacilidadesTecladoMobileV50 = aplicarFacilidadesTecladoMobileV50;
  global.validarSenhaAdminDiretaV45 = validarSenhaAdminDiretaV45;
  global.ativarModoAdminPorMestreV57 = ativarModoAdminPorMestreV57;
  global.definirHashAdminDiretoV57 = definirHashAdminDiretoV57;

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initUxOperacionalV45);
    } else {
      initUxOperacionalV45();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
